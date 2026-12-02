USE agroexportadora;

DELIMITER //

-- TRIGGERS
-- TRIGGER 1: Calcular automáticamente la fecha de liberación de cosecha
-- Regla: fecha_liberacion_cosecha = fecha_aplicacion_plaguicida + periodo_carencia (en días)
DROP TRIGGER IF EXISTS trg_calcular_fecha_liberacion //
CREATE TRIGGER trg_calcular_fecha_liberacion
BEFORE INSERT ON tratamiento_fitosanitario
FOR EACH ROW
BEGIN
    SET NEW.fecha_liberacion_cosecha = DATE_ADD(NEW.fecha_aplicacion_plaguicida, INTERVAL NEW.periodo_carencia DAY);
    
    -- Actualizamos el estado del lote para reflejar que tiene un tratamiento reciente
    UPDATE lote_agricola 
    SET estado_fitosanitario = 'Tratamiento aplicado'
    WHERE id_lote = NEW.id_lote;
END //

-- TRIGGER 2: Bloquear habilitación de cosecha si hay certificados vencidos o carencia activa
-- Regla: No se puede marcar como 'HABILITADO_PARA_COSECHA' si la parcela tiene certificaciones vencidas
-- o si la fecha planificada de cosecha es menor a la fecha de liberación de algún plaguicida.
DROP TRIGGER IF EXISTS trg_validar_habilitacion_cosecha //
CREATE TRIGGER trg_validar_habilitacion_cosecha
BEFORE UPDATE ON lote_agricola
FOR EACH ROW
BEGIN
    DECLARE v_cert_vencidas INT DEFAULT 0;
    DECLARE v_cert_vigentes INT DEFAULT 0;
    DECLARE v_max_liberacion DATE;

    IF NEW.estado_fitosanitario = 'HABILITADO_PARA_COSECHA' THEN
        
        SELECT COUNT(*) INTO v_cert_vigentes
        FROM certificacion
        WHERE codigo_catastral = NEW.codigo_catastral
          AND fecha_caducidad >= NEW.fecha_planificacion_cosecha;

        SELECT COUNT(*) INTO v_cert_vencidas
        FROM certificacion
        WHERE codigo_catastral = NEW.codigo_catastral
          AND fecha_caducidad < NEW.fecha_planificacion_cosecha;

        IF v_cert_vigentes = 0 OR v_cert_vencidas > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ERROR DE NEGOCIO: No se puede habilitar la cosecha. La parcela tiene certificaciones vencidas o carece de certificación vigente.';
        END IF;

        SELECT MAX(fecha_liberacion_cosecha) INTO v_max_liberacion
        FROM tratamiento_fitosanitario
        WHERE id_lote = NEW.id_lote;

        IF v_max_liberacion IS NOT NULL AND NEW.fecha_planificacion_cosecha < v_max_liberacion THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ERROR DE NEGOCIO: El lote aún se encuentra en periodo de carencia fitosanitaria.';
        END IF;

    END IF;
END //

-- TRIGGER 3: Calcular automáticamente el Peso Neto Pagable y Monto de Pago en Acopio
-- Regla: PesoNeto = PesoBruto - Tara - PesoDescarte | MontoPago = PesoNeto * TarifaKg
DROP TRIGGER IF EXISTS trg_calcular_liquidacion_acopio //
CREATE TRIGGER trg_calcular_liquidacion_acopio
BEFORE INSERT ON ticket_acopio
FOR EACH ROW
BEGIN
    DECLARE v_peso_descarte DECIMAL(10,2) DEFAULT 0.00;

 
    IF NEW.id_descarte IS NOT NULL THEN
        SELECT peso_descarte INTO v_peso_descarte
        FROM descarte
        WHERE id_descarte = NEW.id_descarte;
    END IF;

   
    SET NEW.peso_neto_pagable = NEW.peso_bruto - NEW.tara - v_peso_descarte;

    IF NEW.peso_neto_pagable < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'ERROR DE NEGOCIO: El peso neto pagable no puede ser negativo (revise tara y descarte).';
    END IF;

    SET NEW.monto_pago = ROUND(NEW.peso_neto_pagable * NEW.tarifa_kg, 2);
END //

-- TRIGGER 4: Bloquear recepción en acopio de lotes no habilitados
DROP TRIGGER IF EXISTS trg_validar_lote_en_acopio //
CREATE TRIGGER trg_validar_lote_en_acopio
BEFORE INSERT ON ticket_acopio
FOR EACH ROW
BEGIN
    DECLARE v_estado VARCHAR(50);

    SELECT estado_fitosanitario INTO v_estado
    FROM lote_agricola
    WHERE id_lote = NEW.id_lote;

    IF v_estado <> 'HABILITADO_PARA_COSECHA' AND v_estado <> 'Óptimo' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'ERROR DE NEGOCIO: No se puede recepcionar fruta de un lote no habilitado para cosecha.';
    END IF;
END //

FUNCIONES===================================================================== */

-- FUNCIÓN 1: Calcular el porcentaje de merma/descarte respecto al peso neto recibido
DROP FUNCTION IF EXISTS fn_porcentaje_merma //
CREATE FUNCTION fn_porcentaje_merma(p_peso_bruto DECIMAL(10,2), p_tara DECIMAL(10,2), p_descarte DECIMAL(10,2))
RETURNS DECIMAL(5,2)
DETERMINISTIC
BEGIN
    DECLARE v_peso_fruta DECIMAL(10,2);
    SET v_peso_fruta = p_peso_bruto - p_tara;
    
    IF v_peso_fruta <= 0 THEN
        RETURN 0.00;
    END IF;
    
    RETURN ROUND((p_descarte / v_peso_fruta) * 100, 2);
END //

-- FUNCIÓN 2: Verificar si un lote está apto para cosechar en una fecha dada (Devuelve 1 o 0)
DROP FUNCTION IF EXISTS fn_es_lote_apto //
CREATE FUNCTION fn_es_lote_apto(p_id_lote INT, p_fecha_consulta DATE)
RETURNS TINYINT(1)
READS SQL DATA
BEGIN
    DECLARE v_max_liberacion DATE;
    
    SELECT MAX(fecha_liberacion_cosecha) INTO v_max_liberacion
    FROM tratamiento_fitosanitario
    WHERE id_lote = p_id_lote;
    
    IF v_max_liberacion IS NULL OR p_fecha_consulta >= v_max_liberacion THEN
        RETURN 1;
    ELSE
        RETURN 0;
    END IF;
END //


PROCEDIMIENTOS====================================================================== */

-- PROCEDIMIENTO 1: Registrar Acta de Inspección Pre-Cosecha y actualizar estado del lote
DROP PROCEDURE IF EXISTS sp_registrar_inspeccion_precosecha //
CREATE PROCEDURE sp_registrar_inspeccion_precosecha(
    IN p_dni_inspector CHAR(8),
    IN p_id_lote INT,
    IN p_fecha_inspeccion DATE,
    IN p_resultado VARCHAR(50),
    IN p_observaciones VARCHAR(250)
)
BEGIN
    -- Insertar el acta de inspección
    INSERT INTO acta_inspeccion (dni, id_lote, fecha_inspeccion, resultado, observaciones)
    VALUES (p_dni_inspector, p_id_lote, p_fecha_inspeccion, p_resultado, p_observaciones);

    -- Si el resultado es 'Aprobado', intentar habilitar el lote (disparará trg_validar_habilitacion_cosecha)
    IF p_resultado = 'Aprobado' THEN
        UPDATE lote_agricola
        SET estado_fitosanitario = 'HABILITADO_PARA_COSECHA'
        WHERE id_lote = p_id_lote;
    ELSE
        UPDATE lote_agricola
        SET estado_fitosanitario = 'Bloqueado / Observado'
        WHERE id_lote = p_id_lote;
    END IF;
END //

-- PROCEDIMIENTO 2: Registrar Recepción en Acopio con Descarte en una sola transacción
DROP PROCEDURE IF EXISTS sp_registrar_acopio_completo //
CREATE PROCEDURE sp_registrar_acopio_completo(
    IN p_id_lote INT,
    IN p_fecha_recepcion DATE,
    IN p_peso_bruto DECIMAL(10,2),
    IN p_tara DECIMAL(10,2),
    IN p_peso_descarte DECIMAL(10,2),
    IN p_causa_descarte VARCHAR(150),
    IN p_tarifa_kg DECIMAL(5,2),
    IN p_tipo_mercado VARCHAR(50),
    IN p_calibre_promedio DECIMAL(5,2)
)
BEGIN
    DECLARE v_id_descarte INT;
    DECLARE v_porcentaje DECIMAL(5,2);


    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
        -- 1. Calcular porcentaje y registrar el descarte
        SET v_porcentaje = fn_porcentaje_merma(p_peso_bruto, p_tara, p_peso_descarte);

        INSERT INTO descarte (peso_descarte, causa, porcentaje_descarte)
        VALUES (p_peso_descarte, p_causa_descarte, v_porcentaje);

        SET v_id_descarte = LAST_INSERT_ID();

        -- 2. Registrar el ticket de acopio (trg_calcular_liquidacion_acopio calculará peso neto y monto)
        INSERT INTO ticket_acopio (
            id_descarte, id_lote, fecha_recepcion, peso_bruto, tara, 
            tarifa_kg, tipo_mercado, calibre_promedio, peso_neto_pagable, monto_pago
        )
        VALUES (
            v_id_descarte, p_id_lote, p_fecha_recepcion, p_peso_bruto, p_tara,
            p_tarifa_kg, p_tipo_mercado, p_calibre_promedio, 0.00, 0.00
        );
    COMMIT;
END //

-- PROCEDIMIENTO 3: Crear Pallet generando automáticamente su Código Único de Trazabilidad (GS1/QR)
DROP PROCEDURE IF EXISTS sp_generar_pallet_trazable //
CREATE PROCEDURE sp_generar_pallet_trazable(
    IN p_id_contenedor INT,
    IN p_fecha_paletizado DATE,
    OUT p_codigo_generado VARCHAR(50)
)
BEGIN
    DECLARE v_siguiente_id INT;

    -- Obtener el próximo ID estimado para armar el código único
    SELECT IFNULL(MAX(id_pallet), 0) + 1 INTO v_siguiente_id FROM pallet;

   
    SET p_codigo_generado = CONCAT('GS1-ACP-', DATE_FORMAT(p_fecha_paletizado, '%Y%m%d'), '-', LPAD(v_siguiente_id, 5, '0'));

    INSERT INTO pallet (id_contenedor, fecha_paletizado, codigo_trazabilidad)
    VALUES (p_id_contenedor, p_fecha_paletizado, p_codigo_generado);
END //

-- PROCEDIMIENTO 4: Consulta End-to-End de Trazabilidad por Código QR de Pallet
DROP PROCEDURE IF EXISTS sp_rastrear_pallet_qr //
CREATE PROCEDURE sp_rastrear_pallet_qr(
    IN p_codigo_trazabilidad VARCHAR(50)
)
BEGIN
    SELECT DISTINCT
        pal.codigo_trazabilidad AS Codigo_QR_Pallet,
        pal.fecha_paletizado AS Fecha_Empaque,
        cm.id_contenedor AS Contenedor_Reefer,
        cm.naviera AS Naviera,
        cm.puerto_salida AS Puerto_Salida,
        cm.puerto_destino AS Puerto_Destino,
        emb.destino_pais AS Pais_Destino,
        ta.id_ticket AS Ticket_Acopio,
        ta.fecha_recepcion AS Fecha_Acopio,
        la.id_lote AS Lote_Origen,
        pr.tipo AS Producto,
        pr.variedad AS Variedad,
        par.codigo_catastral AS Parcela_Catastral,
        par.coordenadas AS Coordenadas_No_Deforestacion,
        prod.dni_ruc AS DNI_RUC_Productor,
        prod.nombre AS Productor_Origen,
        prod.tipo_asociacion AS Cooperativa_Asociacion
    FROM pallet pal
    INNER JOIN contenedor_maritimo cm ON pal.id_contenedor = cm.id_contenedor
    INNER JOIN embarque emb ON cm.id_embarque = emb.id_embarque
    INNER JOIN caja cj ON pal.id_pallet = cj.id_pallet
    INNER JOIN ticket_acopio ta ON cj.id_ticket = ta.id_ticket
    INNER JOIN lote_agricola la ON ta.id_lote = la.id_lote
    INNER JOIN producto pr ON la.id_producto = pr.id_producto
    INNER JOIN parcela par ON la.codigo_catastral = par.codigo_catastral
    INNER JOIN productor prod ON par.dni_ruc = prod.dni_ruc
    WHERE pal.codigo_trazabilidad = p_codigo_trazabilidad;
END //

DELIMITER ;