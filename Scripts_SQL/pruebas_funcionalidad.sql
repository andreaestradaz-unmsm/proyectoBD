USE agroexportadora;

/* ============================================================================
   BLOQUE A: PRUEBAS DE CÁLCULO AUTOMÁTICO Y FLUJOS VÁLIDOS (CASOS DE ÉXITO)
   ============================================================================ */

-- CASO 1: Cálculo automático de Fecha de Liberación de Cosecha
-- Prueba el Trigger: trg_calcular_fecha_liberacion
-- Escenario: Se aplica 'Abamectina' (carencia de 12 días) el '2026-12-01' al Lote 1.
-- Resultado esperado: El sistema ignora la fecha ingresada ('2026-01-01') y calcula '2026-12-13'.
INSERT INTO tratamiento_fitosanitario (
    id_lote, fecha_aplicacion_plaguicida, producto_quimico, periodo_carencia, fecha_liberacion_cosecha
)
VALUES (1, '2026-12-01', 'Abamectina', 12, '2026-01-01');

-- Verificación del Caso 1:
SELECT 
    id_tratamiento, 
    id_lote, 
    producto_quimico, 
    fecha_aplicacion_plaguicida, 
    periodo_carencia, 
    fecha_liberacion_cosecha AS fecha_calculada_automatica
FROM tratamiento_fitosanitario
WHERE id_lote = 1
ORDER BY id_tratamiento DESC LIMIT 1;


-- CASO 2: Inspección Pre-Cosecha Aprobada y Habilitación de Lote
-- Prueba el Procedimiento: sp_registrar_inspeccion_precosecha + trg_validar_habilitacion_cosecha
-- Escenario: El Lote 1 tiene certificación vigente hasta 2027, su carencia vence el '2026-12-13'
-- y su cosecha está planificada para el '2026-12-15'.
CALL sp_registrar_inspeccion_precosecha(
    '70123456', 
    1, 
    '2026-12-14', 
    'Aprobado', 
    'Inspección exitosa: carencia cumplida y certificación GlobalG.A.P. vigente.'
);

-- Verificación del Caso 2 (El estado debe haber cambiado a 'HABILITADO_PARA_COSECHA'):
SELECT id_lote, codigo_catastral, cultivo, estado_fitosanitario, fecha_planificacion_cosecha
FROM lote_agricola
WHERE id_lote = 1;


-- CASO 3: Recepción en Acopio y Liquidación Automática al Agricultor
-- Prueba el Procedimiento: sp_registrar_acopio_completo + trg_calcular_liquidacion_acopio
-- Escenario: Llegan 5,000 kg brutos, tara 200 kg, descarte 150 kg, tarifa S/ 4.20 por kg.
-- Resultado esperado: Peso Neto = 4,650.00 kg | Monto Pago = S/ 19,530.00 | Merma = 3.13%
CALL sp_registrar_acopio_completo(
    1,                  -- id_lote (ya habilitado en Caso 2)
    '2026-12-16',       -- fecha_recepcion
    5000.00,            -- peso_bruto
    200.00,             -- tara
    150.00,             -- peso_descarte
    'Golpe de sol y calibre menor', -- causa_descarte
    4.20,               -- tarifa_kg
    'Exportación',      -- tipo_mercado
    52.50               -- calibre_promedio
);

-- Verificación del Caso 3:
SELECT 
    ta.id_ticket,
    ta.peso_bruto,
    ta.tara,
    d.peso_descarte,
    d.porcentaje_descarte,
    ta.peso_neto_pagable AS peso_neto_calculado,
    ta.tarifa_kg,
    ta.monto_pago AS monto_calculado_soles
FROM ticket_acopio ta
JOIN descarte d ON ta.id_descarte = d.id_descarte
ORDER BY ta.id_ticket DESC LIMIT 1;


-- CASO 4: Generación de Pallet con Código Único GS1/QR y Consulta End-to-End
-- Prueba los Procedimientos: sp_generar_pallet_trazable y sp_rastrear_pallet_qr
SET @nuevo_codigo_qr = '';
CALL sp_generar_pallet_trazable(1, '2026-12-17', @nuevo_codigo_qr);

-- Verificamos el código generado:
SELECT @nuevo_codigo_qr AS Codigo_QR_Generado;

-- Asociamos una caja del último ticket creado al nuevo pallet para probar el rastreo completo:
INSERT INTO caja (id_pallet, id_ticket, peso, tipo_empaque)
VALUES (
    (SELECT MAX(id_pallet) FROM pallet),
    (SELECT MAX(id_ticket) FROM ticket_acopio),
    4.00,
    'Caja de cartón export 4 kg'
);

-- Ejecutamos la trazabilidad inversa desde el código QR del cliente extranjero hasta el agricultor:
CALL sp_rastrear_pallet_qr(@nuevo_codigo_qr);


/* ============================================================================
   BLOQUE B: PRUEBAS DE BLOQUEO Y ERRORES CONTROLADOS (TRIGGERS DE SEGURIDAD)
   Nota: Cada consulta siguiente DEBE fallar con Error 1644 (SQLSTATE 45000).
   ============================================================================ */

-- CASO ERROR 1: Intentar habilitar cosecha durante el Periodo de Carencia
-- Prueba el Trigger: trg_validar_habilitacion_cosecha
-- Escenario: El Lote 4 tiene aplicación de Clorpirifos cuya carencia vence el '2026-11-16',
-- pero intentamos adelantar su cosecha al '2026-11-10' y aprobarla.
UPDATE lote_agricola 
SET fecha_planificacion_cosecha = '2026-11-10' 
WHERE id_lote = 4;

-- [DISPARADOR DE ERROR ESPERADO]:
-- Mensaje esperado: "ERROR DE NEGOCIO: El lote aún se encuentra en periodo de carencia fitosanitaria."
CALL sp_registrar_inspeccion_precosecha(
    '70123459', 
    4, 
    '2026-11-09', 
    'Aprobado', 
    'Intento inválido de aprobación antes de cumplir periodo de carencia.'
);


-- CASO ERROR 2: Intentar habilitar cosecha con Certificación Vencida
-- Prueba el Trigger: trg_validar_habilitacion_cosecha
-- Escenario: La Parcela 'PARC-002' (Lote 2) tiene certificación SENASA que vence en '2027-02-10'.
-- Simulamos que la cosecha se planifica para el '2027-05-01' (cuando ya caducó).
UPDATE lote_agricola 
SET fecha_planificacion_cosecha = '2027-05-01' 
WHERE id_lote = 2;

-- Mensaje esperado: "ERROR DE NEGOCIO: No se puede habilitar la cosecha. La parcela tiene certificaciones vencidas..."
UPDATE lote_agricola 
SET estado_fitosanitario = 'HABILITADO_PARA_COSECHA' 
WHERE id_lote = 2;


-- CASO ERROR 3: Intentar recepcionar en Planta un Lote NO Habilitado
-- Prueba el Trigger: trg_validar_lote_en_acopio
-- Escenario: El Lote 4 sigue con estado 'Tratamiento aplicado' (no habilitado) e intenta ingresar fruta a balanza.
-- Mensaje esperado: "ERROR DE NEGOCIO: No se puede recepcionar fruta de un lote no habilitado para cosecha."
CALL sp_registrar_acopio_completo(
    4,                  -- id_lote NO habilitado
    '2026-11-12', 
    3000.00, 
    100.00, 
    50.00, 
    'Sin daños', 
    3.80, 
    'Exportación', 
    48.00
);


-- CASO ERROR 4: Intentar liquidar un Ticket con Peso Neto Negativo (Error de digitación en balanza)
-- Prueba el Trigger: trg_calcular_liquidacion_acopio
-- Escenario: Operador digita Peso Bruto = 500 kg, Tara = 400 kg y Descarte = 200 kg (Neto = -100 kg).
-- Mensaje esperado: "ERROR DE NEGOCIO: El peso neto pagable no puede ser negativo (revise tara y descarte)."
CALL sp_registrar_acopio_completo(
    1,                  -- id_lote habilitado
    '2026-12-18', 
    500.00,             -- peso_bruto
    400.00,             -- tara
    200.00,             -- peso_descarte (supera el peso disponible)
    'Error de pesaje', 
    4.00, 
    'Exportación', 
    50.00
);