USE agroexportadora;

/* ======================================================== */
/* 3. CARGA DE DATOS (INSERTS)                              */
/* ======================================================== */

-- 1. Insertar Productores
INSERT INTO productor (dni_ruc, nombre, telefono, tipo_asociacion, cuenta_bancaria) VALUES
('10765432101', 'Juan Pérez', '987654321', 'Cooperativa Agraria Norte', '0011-0111-0001'),
('10765432102', 'María Gómez', '987654322', 'Asociación Valle Verde', '0011-0111-0002'),
('10765432103', 'Carlos Ruiz', '987654323', 'Independiente', '0011-0111-0003'),
('10765432104', 'Ana Mendoza', '987654324', 'Cooperativa AgroSur', '0011-0111-0004'),
('10765432105', 'Luis Torres', '987654325', 'Asociación Valle Verde', '0011-0111-0005');

-- 2. Insertar Parcelas
INSERT INTO parcela (codigo_catastral, dni_ruc, coordenadas) VALUES
('PARC-001', '10765432101', 'Lat: -11.981, Long: -77.031'),
('PARC-002', '10765432102', 'Lat: -11.982, Long: -77.032'),
('PARC-003', '10765432103', 'Lat: -11.983, Long: -77.033'),
('PARC-004', '10765432104', 'Lat: -11.984, Long: -77.034'),
('PARC-005', '10765432105', 'Lat: -11.985, Long: -77.035');

-- 3. Insertar Productos
INSERT INTO producto (tipo, variedad) VALUES
('Fruta', 'Mango Kent'),
('Fruta', 'Mango Edward'),
('Fruta', 'Palta Hass'),
('Fruta', 'Arándano Biloxi'),
('Fruta', 'Uva Red Globe');

-- 4. Insertar Lotes Agrícolas
INSERT INTO lote_agricola (codigo_catastral, id_producto, cultivo, estado_fitosanitario, fecha_planificacion_cosecha) VALUES
('PARC-001', 1, 'Mango', 'Óptimo', '2026-12-15'),
('PARC-002', 3, 'Palta', 'En observación', '2026-11-20'),
('PARC-003', 4, 'Arándano', 'Óptimo', '2026-11-10'),
('PARC-004', 1, 'Mango', 'Tratamiento aplicado', '2026-12-20'),
('PARC-005', 5, 'Uva', 'Óptimo', '2027-01-05');

-- 5. Insertar Inspectores
INSERT INTO inspector (dni, nombre, especialidad, telefono) VALUES
('70123456', 'Roberto Sánchez', 'Control de Plagas', '999888771'),
('70123457', 'Elena Castro', 'Certificación Orgánica', '999888772'),
('70123458', 'Miguel Vargas', 'Calidad Frutícola', '999888773'),
('70123459', 'Carmen Rosa', 'Suelos y Riego', '999888774'),
('70123460', 'Jorge Luna', 'Trazabilidad', '999888775');

-- 6. Insertar Tratamientos fitosanitarios
INSERT INTO tratamiento_fitosanitario (id_lote, fecha_aplicacion_plaguicida, producto_quimico, periodo_carencia, fecha_liberacion_cosecha) VALUES
(1, '2026-10-10', 'Azufre mojable',  10, '2026-10-20'),
(3, '2026-10-25', 'Spinosad',        14, '2026-11-08'),
(2, '2026-11-05', 'Azoxistrobina',    7, '2026-11-12'),
(4, '2026-11-01', 'Clorpirifos',     15, '2026-11-16');

-- 7. Insertar Certificaciones
INSERT INTO certificacion (codigo_catastral, nombre, tipo, fecha_emision, fecha_caducidad) VALUES
('PARC-001', 'GlobalG.A.P.',  'Buenas Prácticas Agrícolas', '2026-01-15', '2027-01-15'),
('PARC-002', 'SENASA Perú',   'Sanitaria',                  '2026-02-10', '2027-02-10'),
('PARC-003', 'USDA Organic',  'Orgánica',                   '2026-03-05', '2027-03-05'),
('PARC-004', 'GlobalG.A.P.',  'Buenas Prácticas Agrícolas', '2026-04-20', '2027-04-20'),
('PARC-005', 'Rainforest Alliance', 'Sostenibilidad',       '2026-05-12', '2027-05-12');

-- 8. Insertar Actas de inspección
INSERT INTO acta_inspeccion (dni, id_lote, fecha_inspeccion, resultado, observaciones) VALUES
('70123456', 1, '2026-10-05', 'Aprobado',   'Sin presencia de plagas'),
('70123457', 3, '2026-10-20', 'Aprobado',   'Cumple requisitos orgánicos'),
('70123458', 2, '2026-11-02', 'Observado',  'Se recomienda segundo control en 7 días'),
('70123459', 4, '2026-11-03', 'Aprobado',   'Riego adecuado'),
('70123460', 5, '2026-11-04', 'Aprobado',   'Trazabilidad verificada');

-- 9. Insertar Descartes
INSERT INTO descarte (peso_descarte, causa, porcentaje_descarte) VALUES
(120.50, 'Daño mecánico en transporte', 2.41),
(95.00,  'Fruta sobremadura', 3.17),
(60.00,  'Calibre fuera de rango', 4.00),
(180.00, 'Manchas por sol', 3.13),
(75.25,  'Daño por insectos', 1.95);

-- 10. Insertar Tickets de acopio
INSERT INTO ticket_acopio (id_descarte, id_lote, fecha_recepcion, peso_bruto, tara, tarifa_kg, tipo_mercado, calibre_promedio, peso_neto_pagable, monto_pago) VALUES
(1, 1, '2026-10-28', 5200.00, 200.00,  2.50, 'Exportación', 52.00, 4879.50, 12198.75),
(2, 2, '2026-10-30', 3100.00, 100.00,  6.80, 'Exportación', 48.50, 2905.00, 19754.00),
(3, 3, '2026-11-02', 1560.00,  60.00, 14.00, 'Exportación', 16.00, 1440.00, 20160.00),
(4, 4, '2026-11-04', 6000.00, 250.00,  2.60, 'Exportación', 55.00, 5570.00, 14482.00),
(5, 5, '2026-11-06', 4000.00, 150.00,  4.20, 'Exportación', 22.00, 3774.75, 15853.95);

-- 11. Insertar Jabas / bines
INSERT INTO jaba_bin (id_ticket, peso) VALUES
(1, 20.00), (1, 20.00), (1, 19.50),
(2, 18.00), (2, 18.50),
(3,  5.00), (3,  5.00),
(4, 25.00), (4, 24.50),
(5, 10.00), (5, 10.00);

-- 12. Insertar Embarques
INSERT INTO embarque (fecha_entrega, fecha_salida, destino_pais) VALUES
('2026-11-10', '2026-11-15', 'Estados Unidos'),
('2026-11-12', '2026-11-20', 'Países Bajos');

-- 13. Insertar Contenedores marítimos
INSERT INTO contenedor_maritimo (id_embarque, puerto_salida, temperatura_reefer, puerto_destino, naviera) VALUES
(1, 'Callao', 5.00, 'Filadelfia', 'Maersk'),
(1, 'Callao', 3.50, 'Filadelfia', 'MSC'),
(2, 'Callao', 4.00, 'Róterdam',   'Hapag-Lloyd');

-- 14. Insertar Pallets
INSERT INTO pallet (id_contenedor, fecha_paletizado, codigo_trazabilidad) VALUES
(1, '2026-11-07', 'TRZ-PAL-0001'),
(1, '2026-11-07', 'TRZ-PAL-0002'),
(2, '2026-11-08', 'TRZ-PAL-0003'),
(3, '2026-11-08', 'TRZ-PAL-0004');

-- 15. Insertar Cajas
INSERT INTO caja (id_pallet, id_ticket, peso, tipo_empaque) VALUES
(1, 1, 4.00, 'Caja de cartón 4 kg'),
(1, 1, 4.00, 'Caja de cartón 4 kg'),
(1, 4, 4.00, 'Caja de cartón 4 kg'),
(2, 4, 4.00, 'Caja de cartón 4 kg'),
(3, 3, 1.00, 'Clamshell 125 g x 8'),
(3, 3, 1.00, 'Clamshell 125 g x 8'),
(4, 2, 4.00, 'Caja de cartón 4 kg'),
(4, 5, 8.00, 'Caja de cartón 8 kg');
