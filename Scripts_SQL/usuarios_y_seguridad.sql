USE agroexportadora;

-- =========================================================
-- 1. CREACIÓN DE ROLES OPERATIVOS Y ADMINISTRATIVOS
-- =========================================================
CREATE ROLE IF NOT EXISTS 'rol_inspector_campo';
CREATE ROLE IF NOT EXISTS 'rol_operador_balanza';
CREATE ROLE IF NOT EXISTS 'rol_analista_calidad';
CREATE ROLE IF NOT EXISTS 'rol_logistica_expo';
CREATE ROLE IF NOT EXISTS 'rol_admin_bd';

-- =========================================================
-- 2. ASIGNACIÓN DE PRIVILEGIOS POR ROL (MÍNIMO PRIVILEGIO)
-- =========================================================

-- Inspector de Campo: consulta parcelas/lotes/certificaciones y registra tratamientos e inspecciones
GRANT SELECT, INSERT, UPDATE ON agroexportadora.parcela TO 'rol_inspector_campo';
GRANT SELECT, UPDATE ON agroexportadora.lote_agricola TO 'rol_inspector_campo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.tratamiento_fitosanitario TO 'rol_inspector_campo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.certificacion TO 'rol_inspector_campo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.acta_inspeccion TO 'rol_inspector_campo';
GRANT SELECT ON agroexportadora.producto TO 'rol_inspector_campo';
GRANT SELECT ON agroexportadora.productor TO 'rol_inspector_campo';
GRANT SELECT ON agroexportadora.vista_alerta_fitosanitaria TO 'rol_inspector_campo';
GRANT SELECT ON agroexportadora.vista_productor_parcela TO 'rol_inspector_campo';

-- Operador de Balanza: gestiona recepción, pesaje, tickets de acopio y jabas/bins
GRANT SELECT, INSERT, UPDATE ON agroexportadora.ticket_acopio TO 'rol_operador_balanza';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.jaba_bin TO 'rol_operador_balanza';
GRANT SELECT ON agroexportadora.lote_agricola TO 'rol_operador_balanza';
GRANT SELECT ON agroexportadora.productor TO 'rol_operador_balanza';
GRANT SELECT ON agroexportadora.parcela TO 'rol_operador_balanza';
GRANT SELECT ON agroexportadora.producto TO 'rol_operador_balanza';
GRANT SELECT ON agroexportadora.descarte TO 'rol_operador_balanza';

-- Analista de Calidad: registra descartes, revisa actas y audita calidad de acopio/lotes
GRANT SELECT, INSERT, UPDATE ON agroexportadora.descarte TO 'rol_analista_calidad';
GRANT SELECT, UPDATE ON agroexportadora.ticket_acopio TO 'rol_analista_calidad';
GRANT SELECT, UPDATE ON agroexportadora.lote_agricola TO 'rol_analista_calidad';
GRANT SELECT ON agroexportadora.acta_inspeccion TO 'rol_analista_calidad';
GRANT SELECT ON agroexportadora.tratamiento_fitosanitario TO 'rol_analista_calidad';
GRANT SELECT ON agroexportadora.vista_alerta_fitosanitaria TO 'rol_analista_calidad';

-- Logística y Comercio Exterior: gestiona cajas, pallets, contenedores y embarques
GRANT SELECT, INSERT, UPDATE ON agroexportadora.caja TO 'rol_logistica_expo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.pallet TO 'rol_logistica_expo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.contenedor_maritimo TO 'rol_logistica_expo';
GRANT SELECT, INSERT, UPDATE ON agroexportadora.embarque TO 'rol_logistica_expo';
GRANT SELECT ON agroexportadora.ticket_acopio TO 'rol_logistica_expo';
GRANT SELECT ON agroexportadora.lote_agricola TO 'rol_logistica_expo';
GRANT SELECT ON agroexportadora.vista_trazabilidad_exportacion TO 'rol_logistica_expo';

-- Administrador de Base de Datos: control total sobre el esquema agroexportadora
GRANT ALL PRIVILEGES ON agroexportadora.* TO 'rol_admin_bd' WITH GRANT OPTION;

-- =========================================================
-- 3. CREACIÓN DE USUARIOS Y ASIGNACIÓN DE ROLES POR DEFECTO
-- =========================================================
CREATE USER IF NOT EXISTS 'usr_inspector'@'%' IDENTIFIED BY 'Insp_CerroPrieto_2026!';
CREATE USER IF NOT EXISTS 'usr_balanza'@'%' IDENTIFIED BY 'Bal_CerroPrieto_2026!';
CREATE USER IF NOT EXISTS 'usr_calidad'@'%' IDENTIFIED BY 'Cal_CerroPrieto_2026!';
CREATE USER IF NOT EXISTS 'usr_logistica'@'%' IDENTIFIED BY 'Log_CerroPrieto_2026!';
CREATE USER IF NOT EXISTS 'usr_admin_acp'@'localhost' IDENTIFIED BY 'Adm_CerroPrieto_2026!';

GRANT 'rol_inspector_campo' TO 'usr_inspector'@'%';
GRANT 'rol_operador_balanza' TO 'usr_balanza'@'%';
GRANT 'rol_analista_calidad' TO 'usr_calidad'@'%';
GRANT 'rol_logistica_expo' TO 'usr_logistica'@'%';
GRANT 'rol_admin_bd' TO 'usr_admin_acp'@'localhost';

SET DEFAULT ROLE 'rol_inspector_campo' FOR 'usr_inspector'@'%';
SET DEFAULT ROLE 'rol_operador_balanza' FOR 'usr_balanza'@'%';
SET DEFAULT ROLE 'rol_analista_calidad' FOR 'usr_calidad'@'%';
SET DEFAULT ROLE 'rol_logistica_expo' FOR 'usr_logistica'@'%';
SET DEFAULT ROLE 'rol_admin_bd' FOR 'usr_admin_acp'@'localhost';

FLUSH PRIVILEGES;
