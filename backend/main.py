from __future__ import annotations

import os
import re
import time
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List, Optional

import mysql.connector
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Rutas del proyecto y carga de variables de entorno (.env)
# ---------------------------------------------------------------------------
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
FRONTEND_DIR = PROJECT_ROOT / "frontend"

# Carga backend/.env o .env en la raíz si existen (con valores por defecto seguros)
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(PROJECT_ROOT / ".env")

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_NAME = os.getenv("DB_NAME", "agroexportadora")
DB_DEFAULT_PROFILE = os.getenv("DB_DEFAULT_PROFILE", "usr_admin_acp")

# Perfiles reales definidos en Scripts_SQL/usuarios_y_seguridad.sql
RBAC_PROFILES: Dict[str, Dict[str, str]] = {
    "usr_admin_acp": {
        "user": "usr_admin_acp",
        "password": os.getenv("USR_ADMIN_ACP_PASS", "Adm_CerroPrieto_2026!"),
        "role": "rol_admin_bd",
        "label": "usr_admin_acp · Administrador BD",
        "badge": "ALL PRIVILEGES",
        "area": "Administración TI / DBA",
        "description": "Control total sobre las 15 tablas, vistas, triggers, funciones y procedimientos de agroexportadora.",
    },
    "usr_inspector": {
        "user": "usr_inspector",
        "password": os.getenv("USR_INSPECTOR_PASS", "Insp_CerroPrieto_2026!"),
        "role": "rol_inspector_campo",
        "label": "usr_inspector · Inspector de Campo",
        "badge": "CAMPO & SANIDAD",
        "area": "Campo y Sanidad Agrícola",
        "description": "Consulta padrón/lotes/alertas y registra parcelas, certificaciones, tratamientos e inspecciones.",
    },
    "usr_balanza": {
        "user": "usr_balanza",
        "password": os.getenv("USR_BALANZA_PASS", "Bal_CerroPrieto_2026!"),
        "role": "rol_operador_balanza",
        "label": "usr_balanza · Operador de Balanza",
        "badge": "ACOPIO & PESAJE",
        "area": "Recepción y Balanza de Planta",
        "description": "Gestiona tickets de acopio y jabas/bines; solo lectura en lotes, productores, parcelas y descartes.",
    },
    "usr_calidad": {
        "user": "usr_calidad",
        "password": os.getenv("USR_CALIDAD_PASS", "Cal_CerroPrieto_2026!"),
        "role": "rol_analista_calidad",
        "label": "usr_calidad · Analista de Calidad",
        "badge": "CALIDAD & MERMAS",
        "area": "Aseguramiento de la Calidad",
        "description": "Registra descartes, actualiza tickets/lotes y audita actas, tratamientos y alertas fitosanitarias.",
    },
    "usr_logistica": {
        "user": "usr_logistica",
        "password": os.getenv("USR_LOGISTICA_PASS", "Log_CerroPrieto_2026!"),
        "role": "rol_logistica_expo",
        "label": "usr_logistica · Logística y Expo",
        "badge": "PACKING & EXPO",
        "area": "Empaque y Comercio Exterior",
        "description": "Gestiona cajas, pallets QR, contenedores reefer y embarques; consulta trazabilidad de exportación.",
    },
    "env_root": {
        "user": os.getenv("DB_ROOT_USER", "root"),
        "password": os.getenv("DB_ROOT_PASSWORD", "root"),
        "role": "SUPERUSER / ROOT",
        "label": f"{os.getenv('DB_ROOT_USER', 'root')} · Cuenta .env (Respaldo)",
        "badge": "ROOT LOCAL",
        "area": "Motor MySQL Local",
        "description": "Conexión directa mediante DB_ROOT_USER / DB_ROOT_PASSWORD definida en .env.",
    },
}

# Lista blanca estricta de tablas y vistas oficiales del esquema agroexportadora
OFFICIAL_TABLES: List[str] = [
    "productor",
    "parcela",
    "certificacion",
    "producto",
    "lote_agricola",
    "tratamiento_fitosanitario",
    "inspector",
    "acta_inspeccion",
    "descarte",
    "ticket_acopio",
    "jaba_bin",
    "embarque",
    "contenedor_maritimo",
    "pallet",
    "caja",
]

OFFICIAL_VIEWS: List[str] = [
    "vista_productor_parcela",
    "vista_alerta_fitosanitaria",
    "vista_trazabilidad_exportacion",
]

ALLOWED_RELATIONS = set(OFFICIAL_TABLES + OFFICIAL_VIEWS)

# Metadatos estáticos de columnas de respaldo (útil cuando un rol RBAC no puede leer todas las tablas)
STATIC_TABLE_COLUMNS: Dict[str, List[Dict[str, Any]]] = {
    "productor": [
        {"name": "dni_ruc", "type": "varchar(15)", "nullable": False, "key": "PRI", "auto": False, "placeholder": "10765432109"},
        {"name": "nombre", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Rosa Huamán"},
        {"name": "telefono", "type": "char(9)", "nullable": True, "key": "", "auto": False, "placeholder": "987111222"},
        {"name": "tipo_asociacion", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Cooperativa Agraria Norte"},
        {"name": "cuenta_bancaria", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "0011-0111-0099"},
    ],
    "parcela": [
        {"name": "codigo_catastral", "type": "varchar(50)", "nullable": False, "key": "PRI", "auto": False, "placeholder": "PARC-006"},
        {"name": "dni_ruc", "type": "varchar(15)", "nullable": True, "key": "MUL", "auto": False, "placeholder": "10765432101"},
        {"name": "ubigeo", "type": "char(6)", "nullable": False, "key": "", "auto": False, "placeholder": "140112"},
        {"name": "sector_agricola", "type": "varchar(100)", "nullable": False, "key": "", "auto": False, "placeholder": "Sector Chepén Alto"},
        {"name": "area_hectareas", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "9.50"},
        {"name": "coordenadas", "type": "text", "nullable": False, "key": "", "auto": False, "placeholder": "POLYGON((-79.42 -7.22, -79.41 -7.22, -79.41 -7.23, -79.42 -7.23, -79.42 -7.22))"},
    ],
    "certificacion": [
        {"name": "id_certificacion", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "codigo_catastral", "type": "varchar(50)", "nullable": True, "key": "MUL", "auto": False, "placeholder": "PARC-001"},
        {"name": "nombre", "type": "varchar(100)", "nullable": False, "key": "", "auto": False, "placeholder": "GlobalG.A.P."},
        {"name": "tipo", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Buenas Prácticas Agrícolas"},
        {"name": "fecha_emision", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-06-01"},
        {"name": "fecha_caducidad", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2027-06-01"},
    ],
    "producto": [
        {"name": "id_producto", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "tipo", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Fruta"},
        {"name": "variedad", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Arándano Ventura"},
    ],
    "lote_agricola": [
        {"name": "id_lote", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "codigo_catastral", "type": "varchar(50)", "nullable": True, "key": "MUL", "auto": False, "placeholder": "PARC-001"},
        {"name": "id_producto", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "cultivo", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Mango"},
        {"name": "fecha_siembra", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2022-05-10"},
        {"name": "edad_plantas", "type": "int unsigned", "nullable": False, "key": "", "auto": False, "placeholder": "4"},
        {"name": "rendimiento_estimado", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "120.00"},
        {"name": "estado_fitosanitario", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "En evaluación"},
        {"name": "fecha_planificacion_cosecha", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-28"},
    ],
    "tratamiento_fitosanitario": [
        {"name": "id_tratamiento", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_lote", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "fecha_aplicacion_plaguicida", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-01"},
        {"name": "producto_quimico", "type": "varchar(100)", "nullable": False, "key": "", "auto": False, "placeholder": "Azufre mojable"},
        {"name": "periodo_carencia", "type": "int unsigned", "nullable": False, "key": "", "auto": False, "placeholder": "10"},
        {"name": "fecha_liberacion_cosecha", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-11"},
    ],
    "inspector": [
        {"name": "dni", "type": "char(8)", "nullable": False, "key": "PRI", "auto": False, "placeholder": "70123499"},
        {"name": "nombre", "type": "varchar(100)", "nullable": False, "key": "", "auto": False, "placeholder": "Lucía Paredes"},
        {"name": "especialidad", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Calidad Frutícola"},
        {"name": "telefono", "type": "char(9)", "nullable": False, "key": "", "auto": False, "placeholder": "999111222"},
    ],
    "acta_inspeccion": [
        {"name": "id_acta", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "dni", "type": "char(8)", "nullable": True, "key": "MUL", "auto": False, "placeholder": "70123456"},
        {"name": "id_lote", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "fecha_inspeccion", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-14"},
        {"name": "resultado", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Aprobado"},
        {"name": "observaciones", "type": "varchar(250)", "nullable": True, "key": "", "auto": False, "placeholder": "Lote apto según auditoría de campo"},
    ],
    "descarte": [
        {"name": "id_descarte", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "peso_descarte", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "85.00"},
        {"name": "causa", "type": "varchar(150)", "nullable": False, "key": "", "auto": False, "placeholder": "Calibre menor de exportación"},
        {"name": "porcentaje_descarte", "type": "decimal(5,2)", "nullable": False, "key": "", "auto": False, "placeholder": "2.50"},
    ],
    "ticket_acopio": [
        {"name": "id_ticket", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_descarte", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "id_lote", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "fecha_recepcion", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-16"},
        {"name": "peso_bruto", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "4500.00"},
        {"name": "tara", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "180.00"},
        {"name": "tarifa_kg", "type": "decimal(5,2)", "nullable": False, "key": "", "auto": False, "placeholder": "3.80"},
        {"name": "tipo_mercado", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Exportación"},
        {"name": "calibre_promedio", "type": "decimal(5,2)", "nullable": True, "key": "", "auto": False, "placeholder": "50.00"},
        {"name": "peso_neto_pagable", "type": "decimal(10,2)", "nullable": True, "key": "", "auto": False, "placeholder": "0.00"},
        {"name": "monto_pago", "type": "decimal(10,2)", "nullable": False, "key": "", "auto": False, "placeholder": "0.00"},
    ],
    "jaba_bin": [
        {"name": "id_jaba", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_ticket", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "peso", "type": "decimal(8,2)", "nullable": False, "key": "", "auto": False, "placeholder": "20.00"},
    ],
    "embarque": [
        {"name": "id_embarque", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "fecha_entrega", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-20"},
        {"name": "fecha_salida", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-24"},
        {"name": "destino_pais", "type": "varchar(100)", "nullable": False, "key": "", "auto": False, "placeholder": "España"},
    ],
    "contenedor_maritimo": [
        {"name": "id_contenedor", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_embarque", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "puerto_salida", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Chancay"},
        {"name": "temperatura_reefer", "type": "decimal(5,2)", "nullable": False, "key": "", "auto": False, "placeholder": "4.50"},
        {"name": "puerto_destino", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Algeciras"},
        {"name": "naviera", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Maersk"},
    ],
    "pallet": [
        {"name": "id_pallet", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_contenedor", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "fecha_paletizado", "type": "date", "nullable": False, "key": "", "auto": False, "placeholder": "2026-12-18"},
        {"name": "codigo_trazabilidad", "type": "varchar(50)", "nullable": False, "key": "UNI", "auto": False, "placeholder": "TRZ-PAL-0099"},
    ],
    "caja": [
        {"name": "id_caja", "type": "int unsigned", "nullable": False, "key": "PRI", "auto": True},
        {"name": "id_pallet", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "id_ticket", "type": "int unsigned", "nullable": True, "key": "MUL", "auto": False, "placeholder": "1"},
        {"name": "peso", "type": "decimal(8,2)", "nullable": False, "key": "", "auto": False, "placeholder": "4.00"},
        {"name": "tipo_empaque", "type": "varchar(50)", "nullable": False, "key": "", "auto": False, "placeholder": "Caja de cartón 4 kg"},
    ],
}

# Matriz oficial RBAC extraída fielmente de Scripts_SQL/usuarios_y_seguridad.sql
RBAC_MATRIX_DATA: List[Dict[str, Any]] = [
    {"object": "productor", "kind": "Tabla", "rol_inspector_campo": "SELECT", "rol_operador_balanza": "SELECT", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "parcela", "kind": "Tabla", "rol_inspector_campo": "SELECT, INSERT, UPDATE", "rol_operador_balanza": "SELECT", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "certificacion", "kind": "Tabla", "rol_inspector_campo": "SELECT, INSERT, UPDATE", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "producto", "kind": "Tabla", "rol_inspector_campo": "SELECT", "rol_operador_balanza": "SELECT", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "lote_agricola", "kind": "Tabla", "rol_inspector_campo": "SELECT, UPDATE", "rol_operador_balanza": "SELECT", "rol_analista_calidad": "SELECT, UPDATE", "rol_logistica_expo": "SELECT", "rol_admin_bd": "ALL + GRANT"},
    {"object": "tratamiento_fitosanitario", "kind": "Tabla", "rol_inspector_campo": "SELECT, INSERT, UPDATE", "rol_operador_balanza": "—", "rol_analista_calidad": "SELECT", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "inspector", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "acta_inspeccion", "kind": "Tabla", "rol_inspector_campo": "SELECT, INSERT, UPDATE", "rol_operador_balanza": "—", "rol_analista_calidad": "SELECT", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "descarte", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "SELECT", "rol_analista_calidad": "SELECT, INSERT, UPDATE", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "ticket_acopio", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "SELECT, INSERT, UPDATE", "rol_analista_calidad": "SELECT, UPDATE", "rol_logistica_expo": "SELECT", "rol_admin_bd": "ALL + GRANT"},
    {"object": "jaba_bin", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "SELECT, INSERT, UPDATE", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "embarque", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "SELECT, INSERT, UPDATE", "rol_admin_bd": "ALL + GRANT"},
    {"object": "contenedor_maritimo", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "SELECT, INSERT, UPDATE", "rol_admin_bd": "ALL + GRANT"},
    {"object": "pallet", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "SELECT, INSERT, UPDATE", "rol_admin_bd": "ALL + GRANT"},
    {"object": "caja", "kind": "Tabla", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "SELECT, INSERT, UPDATE", "rol_admin_bd": "ALL + GRANT"},
    {"object": "vista_productor_parcela", "kind": "Vista", "rol_inspector_campo": "SELECT", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "vista_alerta_fitosanitaria", "kind": "Vista", "rol_inspector_campo": "SELECT", "rol_operador_balanza": "—", "rol_analista_calidad": "SELECT", "rol_logistica_expo": "—", "rol_admin_bd": "ALL + GRANT"},
    {"object": "vista_trazabilidad_exportacion", "kind": "Vista", "rol_inspector_campo": "—", "rol_operador_balanza": "—", "rol_analista_calidad": "—", "rol_logistica_expo": "SELECT", "rol_admin_bd": "ALL + GRANT"},
]

# ---------------------------------------------------------------------------
# Inicialización FastAPI
# ---------------------------------------------------------------------------
app = FastAPI(
    title="ACP · Sistema de Trazabilidad Agroexportadora y Auditoría de Acopio",
    description="API REST conectada en vivo a MySQL 8.0 (agroexportadora) con RBAC real y captura de Triggers SQLSTATE 45000.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Utilidades de serialización, conexión y manejo estructurado de errores SQL
# ---------------------------------------------------------------------------
def serialize_val(val: Any) -> Any:
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (date, datetime)):
        return val.isoformat()
    if isinstance(val, (bytes, bytearray)):
        return val.decode("utf-8", errors="replace")
    return val


def serialize_rows(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [{k: serialize_val(v) for k, v in row.items()} for row in rows]


def resolve_profile(profile_key: Optional[str]) -> Dict[str, str]:
    key = (profile_key or DB_DEFAULT_PROFILE).strip()
    if key not in RBAC_PROFILES:
        key = DB_DEFAULT_PROFILE if DB_DEFAULT_PROFILE in RBAC_PROFILES else "usr_admin_acp"
    data = dict(RBAC_PROFILES[key])
    data["key"] = key
    return data


def get_db_connection(profile_key: Optional[str] = None, database: Optional[str] = DB_NAME):
    prof = resolve_profile(profile_key)
    conn_kwargs: Dict[str, Any] = {
        "host": DB_HOST,
        "port": DB_PORT,
        "user": prof["user"],
        "password": prof["password"],
        "charset": "utf8mb4",
        "use_unicode": True,
        "connection_timeout": 6,
        "autocommit": False,
    }
    if database:
        conn_kwargs["database"] = database
    return mysql.connector.connect(**conn_kwargs), prof


def mysql_error_response(err: mysql.connector.Error, profile: Dict[str, str], sql_context: str = "") -> JSONResponse:
    errno = getattr(err, "errno", None)
    sqlstate = getattr(err, "sqlstate", None) or ""
    raw_msg = getattr(err, "msg", None) or str(err)

    # 1) Regla de negocio controlada por TRIGGER (SIGNAL SQLSTATE '45000' / Error 1644)
    if sqlstate == "45000" or errno == 1644:
        return JSONResponse(
            status_code=422,
            content={
                "ok": False,
                "error_type": "BUSINESS_RULE",
                "title": " Operación Bloqueada por Trigger de Regla de Negocio",
                "errno": errno or 1644,
                "sqlstate": sqlstate or "45000",
                "message": raw_msg,
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    # 2) Privilegios insuficientes RBAC (Mínimo Privilegio en acción)
    if errno in (1142, 1143, 1227, 1370, 1044):
        return JSONResponse(
            status_code=403,
            content={
                "ok": False,
                "error_type": "RBAC_DENIED",
                "title": f"Acceso Denegado por Política RBAC ({profile['role']})",
                "errno": errno,
                "sqlstate": sqlstate,
                "message": raw_msg,
                "friendly_hint": (
                    f"El usuario MySQL '{profile['user']}' con rol '{profile['role']}' no posee privilegios "
                    "para ejecutar esta operación según usuarios_y_seguridad.sql."
                ),
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    # 3) Violación de restricción CHECK (MySQL 8.0 Error 3819)
    if errno == 3819:
        return JSONResponse(
            status_code=400,
            content={
                "ok": False,
                "error_type": "CHECK_CONSTRAINT",
                "title": "Restricción de Dominio CHECK Violada en MySQL 8.0",
                "errno": errno,
                "sqlstate": sqlstate,
                "message": raw_msg,
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    # 4) Integridad referencial (FK) o Unicidad (UNIQUE)
    if errno in (1062, 1451, 1452):
        return JSONResponse(
            status_code=400,
            content={
                "ok": False,
                "error_type": "INTEGRITY_CONSTRAINT",
                "title": "Restricción de Integridad Relacional (PK / UNIQUE / FK)",
                "errno": errno,
                "sqlstate": sqlstate,
                "message": raw_msg,
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    # 5) Objeto faltante (ej. aún no ejecutaron objetos_programacion.sql)
    if errno == 1305:
        return JSONResponse(
            status_code=500,
            content={
                "ok": False,
                "error_type": "MISSING_ROUTINE",
                "title": "Procedimiento o Función No Encontrado en MySQL",
                "errno": errno,
                "sqlstate": sqlstate,
                "message": raw_msg,
                "friendly_hint": (
                    "Ejecuta Scripts_SQL/objetos_programacion.sql en MySQL o usa el botón "
                    "'Sincronizar Scripts SQL' en el Panel DBA."
                ),
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    # 6) Error de conexión o autenticación en MySQL
    if errno in (1045, 1049, 2003, 2005):
        return JSONResponse(
            status_code=503,
            content={
                "ok": False,
                "error_type": "DB_CONNECTION",
                "title": "No se pudo autenticar o conectar con MySQL 8.0",
                "errno": errno,
                "sqlstate": sqlstate,
                "message": raw_msg,
                "friendly_hint": (
                    "Verifica que el servicio MySQL 8.0 esté activo en localhost:3306, que exista la BD "
                    "'agroexportadora' y que hayas ejecutado usuarios_y_seguridad.sql (o selecciona la cuenta root/.env)."
                ),
                "db_user": profile["user"],
                "db_role": profile["role"],
                "sql_context": sql_context,
            },
        )

    return JSONResponse(
        status_code=400,
        content={
            "ok": False,
            "error_type": "SQL_ERROR",
            "title": "Error devuelto por MySQL",
            "errno": errno,
            "sqlstate": sqlstate,
            "message": raw_msg,
            "db_user": profile["user"],
            "db_role": profile["role"],
            "sql_context": sql_context,
        },
    )


# ---------------------------------------------------------------------------
# Modelos Pydantic de entrada
# ---------------------------------------------------------------------------
class AcopioCreateRequest(BaseModel):
    id_lote: int = Field(..., gt=0)
    fecha_recepcion: str
    peso_bruto: float
    tara: float
    peso_descarte: float
    causa_descarte: str = Field(..., min_length=2, max_length=150)
    tarifa_kg: float
    tipo_mercado: str = Field(default="Exportación", max_length=50)
    calibre_promedio: float = Field(default=50.0)


class DynamicInsertRequest(BaseModel):
    values: Dict[str, Any]


class BootstrapRequest(BaseModel):
    admin_user: Optional[str] = None
    admin_password: Optional[str] = None
    load_dump: bool = False
    load_objects: bool = True
    load_security: bool = True


# ---------------------------------------------------------------------------
# Endpoints Generales: Perfiles RBAC y Salud de Conexión
# ---------------------------------------------------------------------------
@app.get("/api/profiles")
def list_profiles():
    items = []
    for key, val in RBAC_PROFILES.items():
        items.append(
            {
                "key": key,
                "user": val["user"],
                "role": val["role"],
                "label": val["label"],
                "badge": val["badge"],
                "area": val["area"],
                "description": val["description"],
            }
        )
    return {"ok": True, "default_profile": DB_DEFAULT_PROFILE, "profiles": items}


@app.get("/api/health")
def check_health(x_db_profile: Optional[str] = Header(default=None)):
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT VERSION() AS mysql_version, CURRENT_USER() AS current_user_mysql, "
            "CURRENT_ROLE() AS current_role_mysql, DATABASE() AS db_name"
        )
        info = cur.fetchone() or {}

        # Conteo rápido de objetos en INFORMATION_SCHEMA según visibilidad del usuario actual
        cur.execute(
            "SELECT COUNT(*) AS total FROM information_schema.tables "
            "WHERE table_schema = %s AND table_type = 'BASE TABLE'",
            (DB_NAME,),
        )
        tables_visible = (cur.fetchone() or {}).get("total", 0)

        cur.execute(
            "SELECT COUNT(*) AS total FROM information_schema.views WHERE table_schema = %s",
            (DB_NAME,),
        )
        views_visible = (cur.fetchone() or {}).get("total", 0)

        cur.execute(
            "SELECT COUNT(*) AS total FROM information_schema.triggers WHERE trigger_schema = %s",
            (DB_NAME,),
        )
        triggers_visible = (cur.fetchone() or {}).get("total", 0)

        cur.execute(
            "SELECT COUNT(*) AS total FROM information_schema.routines WHERE routine_schema = %s",
            (DB_NAME,),
        )
        routines_visible = (cur.fetchone() or {}).get("total", 0)

        return {
            "ok": True,
            "connected": True,
            "host": f"{DB_HOST}:{DB_PORT}",
            "database": info.get("db_name") or DB_NAME,
            "mysql_version": info.get("mysql_version"),
            "current_user": info.get("current_user_mysql"),
            "current_role": info.get("current_role_mysql"),
            "profile": {
                "key": prof["key"],
                "user": prof["user"],
                "role": prof["role"],
                "label": prof["label"],
                "badge": prof["badge"],
                "area": prof["area"],
                "description": prof["description"],
            },
            "objects_visible": {
                "tables": tables_visible,
                "views": views_visible,
                "triggers": triggers_visible,
                "routines": routines_visible,
            },
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, "SELECT VERSION(), CURRENT_USER(), CURRENT_ROLE()")
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------------------------------------------------------------------
# MÓDULO 1: Modo Cliente / Operación Fácil
# ---------------------------------------------------------------------------
@app.get("/api/client/kpis")
def client_kpis(x_db_profile: Optional[str] = Header(default=None)):
    conn = None
    prof = resolve_profile(x_db_profile)
    metrics: Dict[str, Any] = {
        "productores": None,
        "hectareas": None,
        "lotes_habilitados": None,
        "peso_neto_total": None,
        "monto_liquidado": None,
        "pallets_exportados": None,
    }
    queries = {
        "productores": "SELECT COUNT(*) AS val FROM productor",
        "hectareas": "SELECT IFNULL(SUM(area_hectareas), 0) AS val FROM parcela",
        "lotes_habilitados": (
            "SELECT COUNT(*) AS val FROM lote_agricola "
            "WHERE estado_fitosanitario IN ('HABILITADO_PARA_COSECHA', 'Óptimo')"
        ),
        "peso_neto_total": "SELECT IFNULL(SUM(peso_neto_pagable), 0) AS val FROM ticket_acopio",
        "monto_liquidado": "SELECT IFNULL(SUM(monto_pago), 0) AS val FROM ticket_acopio",
        "pallets_exportados": "SELECT COUNT(*) AS val FROM pallet",
    }
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        restricted_count = 0
        for key, sql in queries.items():
            try:
                cur.execute(sql)
                row = cur.fetchone()
                metrics[key] = serialize_val(row["val"]) if row else 0
            except mysql.connector.Error:
                restricted_count += 1
                metrics[key] = None
        return {
            "ok": True,
            "profile": prof["user"],
            "role": prof["role"],
            "restricted_metrics": restricted_count,
            "metrics": metrics,
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, "KPIs Operativos")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/client/pallets")
def list_pallets(x_db_profile: Optional[str] = Header(default=None)):
    sql_joined = """
        SELECT p.id_pallet, p.codigo_trazabilidad, p.fecha_paletizado,
               c.id_contenedor, c.naviera, c.temperatura_reefer,
               c.puerto_salida, c.puerto_destino, e.destino_pais
        FROM pallet p
        LEFT JOIN contenedor_maritimo c ON p.id_contenedor = c.id_contenedor
        LEFT JOIN embarque e ON c.id_embarque = e.id_embarque
        ORDER BY p.id_pallet ASC
    """
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        cur.execute(sql_joined)
        rows = serialize_rows(cur.fetchall())
        return {"ok": True, "count": len(rows), "rows": rows, "sql": sql_joined.strip()}
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, "SELECT ... FROM pallet")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/client/rastrear-pallet/{codigo}")
def rastrear_pallet_qr(codigo: str, x_db_profile: Optional[str] = Header(default=None)):
    codigo_clean = codigo.strip()
    sql_ctx = f"CALL sp_rastrear_pallet_qr('{codigo_clean}');"
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)

        # Ejecución real del Stored Procedure oficial
        cur.callproc("sp_rastrear_pallet_qr", [codigo_clean])
        traces: List[Dict[str, Any]] = []
        for result in cur.stored_results():
            traces.extend(serialize_rows(result.fetchall()))

        if not traces:
            return JSONResponse(
                status_code=404,
                content={
                    "ok": False,
                    "error_type": "NOT_FOUND",
                    "title": "Código de Pallet No Encontrado o Sin Cajas Consolidables",
                    "message": (
                        f"No se encontraron registros end-to-end para el código '{codigo_clean}'. "
                        "Verifica que el pallet exista y tenga al menos una caja vinculada a un ticket de acopio."
                    ),
                    "sql_context": sql_ctx,
                },
            )

        # Enriquecemos con temperatura_reefer y fechas de embarque si el rol tiene lectura
        for item in traces:
            cont_id = item.get("Contenedor_Reefer")
            ticket_id = item.get("Ticket_Acopio")
            if cont_id:
                try:
                    cur.execute(
                        """
                        SELECT cm.temperatura_reefer, emb.id_embarque, emb.fecha_entrega, emb.fecha_salida
                        FROM contenedor_maritimo cm
                        LEFT JOIN embarque emb ON cm.id_embarque = emb.id_embarque
                        WHERE cm.id_contenedor = %s
                        """,
                        (cont_id,),
                    )
                    extra_cm = cur.fetchone()
                    if extra_cm:
                        item["Temperatura_Reefer"] = serialize_val(extra_cm.get("temperatura_reefer"))
                        item["Id_Embarque"] = serialize_val(extra_cm.get("id_embarque"))
                        item["Fecha_Entrega_Puerto"] = serialize_val(extra_cm.get("fecha_entrega"))
                        item["Fecha_Zarpe"] = serialize_val(extra_cm.get("fecha_salida"))
                except mysql.connector.Error:
                    pass

            if ticket_id:
                try:
                    cur.execute(
                        "SELECT peso_neto_pagable, monto_pago, calibre_promedio FROM ticket_acopio WHERE id_ticket = %s",
                        (ticket_id,),
                    )
                    extra_ta = cur.fetchone()
                    if extra_ta:
                        item["Peso_Neto_Pagable"] = serialize_val(extra_ta.get("peso_neto_pagable"))
                        item["Monto_Liquidado"] = serialize_val(extra_ta.get("monto_pago"))
                        item["Calibre_Promedio"] = serialize_val(extra_ta.get("calibre_promedio"))
                except mysql.connector.Error:
                    pass

        return {
            "ok": True,
            "codigo": codigo_clean,
            "sql": sql_ctx,
            "total_origenes": len(traces),
            "traces": traces,
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, sql_ctx)
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/client/semaforo-fitosanitario")
def semaforo_fitosanitario(x_db_profile: Optional[str] = Header(default=None)):
    sql = "SELECT * FROM vista_alerta_fitosanitaria ORDER BY fecha_liberacion_cosecha DESC, id_lote ASC"
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        cur.execute(sql)
        rows = serialize_rows(cur.fetchall())
        return {"ok": True, "sql": sql, "count": len(rows), "rows": rows}
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, sql)
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/client/productores-parcelas")
def directorio_productores_parcelas(
    q: Optional[str] = Query(default=None),
    x_db_profile: Optional[str] = Header(default=None),
):
    sql = "SELECT * FROM vista_productor_parcela ORDER BY parcela_asignada ASC"
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        cur.execute(sql)
        rows = serialize_rows(cur.fetchall())
        if q and q.strip():
            term = q.strip().lower()
            rows = [
                r
                for r in rows
                if any(term in str(v or "").lower() for v in r.values())
            ]
        return {"ok": True, "sql": sql, "count": len(rows), "rows": rows}
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, sql)
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/client/lotes-opciones")
def lotes_opciones(x_db_profile: Optional[str] = Header(default=None)):
    sql = """
        SELECT l.id_lote, l.codigo_catastral, l.cultivo, l.estado_fitosanitario,
               l.fecha_planificacion_cosecha, p.variedad
        FROM lote_agricola l
        LEFT JOIN producto p ON l.id_producto = p.id_producto
        ORDER BY l.id_lote ASC
    """
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute(sql)
        except mysql.connector.Error:
            cur.execute(
                "SELECT id_lote, codigo_catastral, cultivo, estado_fitosanitario, "
                "fecha_planificacion_cosecha FROM lote_agricola ORDER BY id_lote ASC"
            )
        rows = serialize_rows(cur.fetchall())
        return {"ok": True, "rows": rows}
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, "SELECT ... FROM lote_agricola")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/client/acopio")
def registrar_acopio(payload: AcopioCreateRequest, x_db_profile: Optional[str] = Header(default=None)):
    sql_ctx = (
        f"CALL sp_registrar_acopio_completo({payload.id_lote}, '{payload.fecha_recepcion}', "
        f"{payload.peso_bruto}, {payload.tara}, {payload.peso_descarte}, "
        f"'{payload.causa_descarte}', {payload.tarifa_kg}, '{payload.tipo_mercado}', {payload.calibre_promedio});"
    )
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)

        cur.callproc(
            "sp_registrar_acopio_completo",
            [
                payload.id_lote,
                payload.fecha_recepcion,
                payload.peso_bruto,
                payload.tara,
                payload.peso_descarte,
                payload.causa_descarte,
                payload.tarifa_kg,
                payload.tipo_mercado,
                payload.calibre_promedio,
            ],
        )
        for _ in cur.stored_results():
            pass
        conn.commit()

        # Consultar el ticket recién liquidado con sus cálculos automáticos de MySQL
        cur.execute(
            """
            SELECT ta.id_ticket, ta.id_lote, ta.fecha_recepcion, ta.peso_bruto, ta.tara,
                   d.id_descarte, d.peso_descarte, d.causa, d.porcentaje_descarte,
                   ta.peso_neto_pagable, ta.tarifa_kg, ta.monto_pago,
                   ta.tipo_mercado, ta.calibre_promedio,
                   la.codigo_catastral, la.cultivo
            FROM ticket_acopio ta
            JOIN descarte d ON ta.id_descarte = d.id_descarte
            LEFT JOIN lote_agricola la ON ta.id_lote = la.id_lote
            ORDER BY ta.id_ticket DESC
            LIMIT 1
            """
        )
        ticket = cur.fetchone()
        return {
            "ok": True,
            "message": "Ticket de acopio registrado y liquidado automáticamente en MySQL.",
            "sql": sql_ctx,
            "ticket": serialize_rows([ticket])[0] if ticket else None,
        }
    except mysql.connector.Error as err:
        if conn and conn.is_connected():
            conn.rollback()
        return mysql_error_response(err, prof, sql_ctx)
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------------------------------------------------------------------
# MÓDULO 3: Panel Técnico / Modo DBA (Explorador, Laboratorio y Seguridad RBAC)
# ---------------------------------------------------------------------------
@app.get("/api/dba/tables")
def list_dba_tables(x_db_profile: Optional[str] = Header(default=None)):
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)

        tables_meta = []
        for tname in OFFICIAL_TABLES:
            accessible = True
            row_count: Optional[int] = None
            try:
                cur.execute(f"SELECT COUNT(*) AS c FROM `{tname}`")
                row_count = (cur.fetchone() or {}).get("c", 0)
            except mysql.connector.Error:
                accessible = False

            cols = STATIC_TABLE_COLUMNS.get(tname, [])
            try:
                cur.execute(f"SHOW COLUMNS FROM `{tname}`")
                live_cols = cur.fetchall()
                if live_cols:
                    static_by_name = {c["name"]: c for c in cols}
                    cols = [
                        {
                            "name": c["Field"],
                            "type": c["Type"],
                            "nullable": c["Null"] == "YES",
                            "key": c["Key"] or "",
                            "default": serialize_val(c["Default"]),
                            "auto": "auto_increment" in (c["Extra"] or "").lower(),
                            "placeholder": static_by_name.get(c["Field"], {}).get("placeholder", ""),
                        }
                        for c in live_cols
                    ]
            except mysql.connector.Error:
                pass

            tables_meta.append(
                {
                    "name": tname,
                    "kind": "TABLE",
                    "accessible": accessible,
                    "row_count": row_count,
                    "columns": cols,
                }
            )

        views_meta = []
        for vname in OFFICIAL_VIEWS:
            accessible = True
            row_count = None
            try:
                cur.execute(f"SELECT COUNT(*) AS c FROM `{vname}`")
                row_count = (cur.fetchone() or {}).get("c", 0)
            except mysql.connector.Error:
                accessible = False
            views_meta.append(
                {
                    "name": vname,
                    "kind": "VIEW",
                    "accessible": accessible,
                    "row_count": row_count,
                }
            )

        return {
            "ok": True,
            "profile": prof["user"],
            "role": prof["role"],
            "tables": tables_meta,
            "views": views_meta,
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, "Metadata de tablas DBA")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/dba/table/{table_name}")
def query_table_live(
    table_name: str,
    limit: int = Query(default=200, ge=1, le=1000),
    x_db_profile: Optional[str] = Header(default=None),
):
    if table_name not in ALLOWED_RELATIONS:
        raise HTTPException(status_code=400, detail=f"Objeto '{table_name}' no permitido.")

    sql = f"SELECT * FROM `{table_name}` LIMIT {int(limit)}"
    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        t0 = time.perf_counter()
        cur.execute(sql)
        rows = serialize_rows(cur.fetchall())
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        col_names = list(cur.column_names) if cur.column_names else (list(rows[0].keys()) if rows else [])

        return {
            "ok": True,
            "table": table_name,
            "is_view": table_name in OFFICIAL_VIEWS,
            "sql": sql,
            "elapsed_ms": elapsed_ms,
            "columns": col_names,
            "count": len(rows),
            "rows": rows,
            "db_user": prof["user"],
            "db_role": prof["role"],
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, prof, sql)
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/dba/table/{table_name}")
def insert_table_live(
    table_name: str,
    payload: DynamicInsertRequest,
    x_db_profile: Optional[str] = Header(default=None),
):
    if table_name not in OFFICIAL_TABLES:
        raise HTTPException(status_code=400, detail=f"Tabla '{table_name}' inválida o de solo lectura.")

    valid_col_defs = STATIC_TABLE_COLUMNS.get(table_name, [])
    valid_names = {c["name"] for c in valid_col_defs if not c.get("auto")}

    clean_cols: List[str] = []
    clean_vals: List[Any] = []
    for k, v in payload.values.items():
        if k not in valid_names:
            continue
        if v is None or (isinstance(v, str) and v.strip() == ""):
            clean_cols.append(k)
            clean_vals.append(None)
        else:
            clean_cols.append(k)
            clean_vals.append(v)

    if not clean_cols:
        raise HTTPException(status_code=400, detail="No se enviaron columnas válidas para insertar.")

    cols_sql = ", ".join(f"`{c}`" for c in clean_cols)
    placeholders = ", ".join(["%s"] * len(clean_cols))
    sql = f"INSERT INTO `{table_name}` ({cols_sql}) VALUES ({placeholders})"
    preview_vals = ", ".join(repr(v) if v is not None else "NULL" for v in clean_vals)
    sql_display = f"INSERT INTO {table_name} ({', '.join(clean_cols)}) VALUES ({preview_vals});"

    conn = None
    prof = resolve_profile(x_db_profile)
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)
        cur.execute(sql, clean_vals)
        inserted_id = cur.lastrowid
        conn.commit()
        return {
            "ok": True,
            "message": f"Registro insertado correctamente en '{table_name}'.",
            "last_insert_id": inserted_id,
            "sql": sql_display,
            "db_user": prof["user"],
            "db_role": prof["role"],
        }
    except mysql.connector.Error as err:
        if conn and conn.is_connected():
            conn.rollback()
        return mysql_error_response(err, prof, sql_display)
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/dba/rbac-matrix")
def get_rbac_matrix(x_db_profile: Optional[str] = Header(default=None)):
    prof = resolve_profile(x_db_profile)
    live_grants: List[str] = []
    conn = None
    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor()
        cur.execute("SHOW GRANTS")
        live_grants = [row[0] for row in cur.fetchall()]
    except mysql.connector.Error:
        live_grants = []
    finally:
        if conn and conn.is_connected():
            conn.close()

    return {
        "ok": True,
        "active_profile": prof["key"],
        "active_user": prof["user"],
        "active_role": prof["role"],
        "live_grants": live_grants,
        "matrix": RBAC_MATRIX_DATA,
    }


# ---------------------------------------------------------------------------
# Laboratorio de Pruebas en 1 Clic (Scripts_SQL/pruebas_funcionalidad.sql)
# ---------------------------------------------------------------------------
@app.post("/api/dba/test-lab/{case_id}")
def execute_test_lab_case(case_id: str, x_db_profile: Optional[str] = Header(default=None)):
    conn = None
    prof = resolve_profile(x_db_profile)
    t0 = time.perf_counter()

    try:
        conn, prof = get_db_connection(x_db_profile)
        cur = conn.cursor(dictionary=True)

        # =====================================================================
        # BLOQUE A: CASOS DE ÉXITO (CÁLCULO AUTOMÁTICO Y FLUJOS VÁLIDOS)
        # =====================================================================
        if case_id == "exito_1":
            sql_script = (
                "INSERT INTO tratamiento_fitosanitario (\n"
                "    id_lote, fecha_aplicacion_plaguicida, producto_quimico, periodo_carencia, fecha_liberacion_cosecha\n"
                ") VALUES (1, '2026-12-01', 'Abamectina', 12, '2026-01-01');"
            )
            cur.execute(
                """
                INSERT INTO tratamiento_fitosanitario (
                    id_lote, fecha_aplicacion_plaguicida, producto_quimico, periodo_carencia, fecha_liberacion_cosecha
                ) VALUES (1, '2026-12-01', 'Abamectina', 12, '2026-01-01')
                """
            )
            conn.commit()
            cur.execute(
                """
                SELECT id_tratamiento, id_lote, producto_quimico, fecha_aplicacion_plaguicida,
                       periodo_carencia, fecha_liberacion_cosecha AS fecha_calculada_automatica
                FROM tratamiento_fitosanitario
                WHERE id_lote = 1
                ORDER BY id_tratamiento DESC LIMIT 1
                """
            )
            rows = serialize_rows(cur.fetchall())
            return {
                "ok": True,
                "block": "EXITO",
                "case_id": case_id,
                "title": "Caso 1 · Cálculo automático de Fecha de Liberación (trg_calcular_fecha_liberacion)",
                "summary": (
                    "Se envió fecha errónea '2026-01-01', pero el trigger BEFORE INSERT calculó automáticamente "
                    "'2026-12-13' (2026-12-01 + 12 días) y actualizó el Lote 1 a 'Tratamiento aplicado'."
                ),
                "sql": sql_script,
                "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
                "db_user": prof["user"],
                "rows": rows,
            }

        if case_id == "exito_2":
            sql_script = (
                "CALL sp_registrar_inspeccion_precosecha(\n"
                "    '70123456', 1, '2026-12-14', 'Aprobado',\n"
                "    'Inspección exitosa: carencia cumplida y certificación GlobalG.A.P. vigente.'\n"
                ");"
            )
            # Asegurar fecha planificada original del Lote 1 ('2026-12-15')
            cur.execute("UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-12-15' WHERE id_lote = 1")
            cur.callproc(
                "sp_registrar_inspeccion_precosecha",
                [
                    "70123456",
                    1,
                    "2026-12-14",
                    "Aprobado",
                    "Inspección exitosa: carencia cumplida y certificación GlobalG.A.P. vigente.",
                ],
            )
            for _ in cur.stored_results():
                pass
            conn.commit()
            cur.execute(
                """
                SELECT id_lote, codigo_catastral, cultivo, estado_fitosanitario, fecha_planificacion_cosecha
                FROM lote_agricola WHERE id_lote = 1
                """
            )
            rows = serialize_rows(cur.fetchall())
            return {
                "ok": True,
                "block": "EXITO",
                "case_id": case_id,
                "title": "Caso 2 · Inspección Pre-Cosecha Aprobada y Habilitación (sp_registrar_inspeccion_precosecha)",
                "summary": (
                    "El procedimiento registró el acta de inspección y el trigger trg_validar_habilitacion_cosecha "
                    "validó certificación GlobalG.A.P. vigente + fin de carencia, pasando el Lote 1 a 'HABILITADO_PARA_COSECHA'."
                ),
                "sql": sql_script,
                "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
                "db_user": prof["user"],
                "rows": rows,
            }

        if case_id == "exito_3":
            sql_script = (
                "CALL sp_registrar_acopio_completo(\n"
                "    1, '2026-12-16', 5000.00, 200.00, 150.00,\n"
                "    'Golpe de sol y calibre menor', 4.20, 'Exportación', 52.50\n"
                ");"
            )
            # Garantizar que el Lote 1 esté habilitado si el usuario ejecutó Caso 1 y saltó Caso 2
            cur.execute("SELECT estado_fitosanitario FROM lote_agricola WHERE id_lote = 1")
            st = (cur.fetchone() or {}).get("estado_fitosanitario")
            if st not in ("HABILITADO_PARA_COSECHA", "Óptimo"):
                cur.execute(
                    "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-12-15', "
                    "estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 1"
                )

            cur.callproc(
                "sp_registrar_acopio_completo",
                [1, "2026-12-16", 5000.00, 200.00, 150.00, "Golpe de sol y calibre menor", 4.20, "Exportación", 52.50],
            )
            for _ in cur.stored_results():
                pass
            conn.commit()
            cur.execute(
                """
                SELECT ta.id_ticket, ta.peso_bruto, ta.tara, d.peso_descarte,
                       d.porcentaje_descarte, ta.peso_neto_pagable AS peso_neto_calculado,
                       ta.tarifa_kg, ta.monto_pago AS monto_calculado_soles
                FROM ticket_acopio ta
                JOIN descarte d ON ta.id_descarte = d.id_descarte
                ORDER BY ta.id_ticket DESC LIMIT 1
                """
            )
            rows = serialize_rows(cur.fetchall())
            return {
                "ok": True,
                "block": "EXITO",
                "case_id": case_id,
                "title": "Caso 3 · Recepción y Liquidación Automática en Balanza (sp_registrar_acopio_completo)",
                "summary": (
                    "Transacción completada: fn_porcentaje_merma calculó 3.13% de merma, y trg_calcular_liquidacion_acopio "
                    "liquidó Peso Neto = 4,650.00 kg y Monto a Pagar = S/ 19,530.00."
                ),
                "sql": sql_script,
                "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
                "db_user": prof["user"],
                "rows": rows,
            }

        if case_id == "exito_4":
            sql_script = (
                "SET @nuevo_codigo_qr = '';\n"
                "CALL sp_generar_pallet_trazable(1, '2026-12-17', @nuevo_codigo_qr);\n"
                "INSERT INTO caja (id_pallet, id_ticket, peso, tipo_empaque)\n"
                "VALUES ((SELECT MAX(id_pallet) FROM pallet), (SELECT MAX(id_ticket) FROM ticket_acopio), 4.00, 'Caja de cartón export 4 kg');\n"
                "CALL sp_rastrear_pallet_qr(@nuevo_codigo_qr);"
            )
            out_res = cur.callproc("sp_generar_pallet_trazable", [1, "2026-12-17", ""])
            nuevo_qr = out_res[2]
            cur.execute("SELECT MAX(id_pallet) AS max_pal FROM pallet")
            max_pal = (cur.fetchone() or {}).get("max_pal")
            cur.execute("SELECT MAX(id_ticket) AS max_tic FROM ticket_acopio")
            max_tic = (cur.fetchone() or {}).get("max_tic")

            cur.execute(
                "INSERT INTO caja (id_pallet, id_ticket, peso, tipo_empaque) VALUES (%s, %s, 4.00, 'Caja de cartón export 4 kg')",
                (max_pal, max_tic),
            )
            conn.commit()

            cur.callproc("sp_rastrear_pallet_qr", [nuevo_qr])
            rows = []
            for rset in cur.stored_results():
                rows.extend(serialize_rows(rset.fetchall()))

            return {
                "ok": True,
                "block": "EXITO",
                "case_id": case_id,
                "title": f"Caso 4 · Generación de Pallet GS1/QR ({nuevo_qr}) y Rastreo End-to-End",
                "summary": (
                    f"Se generó automáticamente el código '{nuevo_qr}', se consolidó una caja de exportación "
                    "y se verificó la trazabilidad inversa completa hasta la parcela y productor."
                ),
                "generated_qr": nuevo_qr,
                "sql": sql_script,
                "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
                "db_user": prof["user"],
                "rows": rows,
            }

        # =====================================================================
        # BLOQUE B: PRUEBAS DE BLOQUEO CONTROLADO (TRIGGERS SQLSTATE 45000)
        # =====================================================================
        if case_id == "error_1":
            sql_script = (
                "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-11-10' WHERE id_lote = 4;\n"
                "CALL sp_registrar_inspeccion_precosecha(\n"
                "    '70123459', 4, '2026-11-09', 'Aprobado',\n"
                "    'Intento inválido de aprobación antes de cumplir periodo de carencia.'\n"
                ");"
            )
            try:
                cur.execute("UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-11-10' WHERE id_lote = 4")
                cur.callproc(
                    "sp_registrar_inspeccion_precosecha",
                    [
                        "70123459",
                        4,
                        "2026-11-09",
                        "Aprobado",
                        "Intento inválido de aprobación antes de cumplir periodo de carencia.",
                    ],
                )
                conn.commit()
            except mysql.connector.Error as trigger_err:
                conn.rollback()
                return mysql_error_response(trigger_err, prof, sql_script)

        if case_id == "error_2":
            sql_script = (
                "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2027-05-01' WHERE id_lote = 2;\n"
                "UPDATE lote_agricola SET estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 2;"
            )
            try:
                cur.execute("UPDATE lote_agricola SET fecha_planificacion_cosecha = '2027-05-01' WHERE id_lote = 2")
                cur.execute("UPDATE lote_agricola SET estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 2")
                conn.commit()
            except mysql.connector.Error as trigger_err:
                conn.rollback()
                return mysql_error_response(trigger_err, prof, sql_script)

        if case_id == "error_3":
            sql_script = (
                "-- Precondición: Lote 4 en estado 'Tratamiento aplicado' (no habilitado)\n"
                "CALL sp_registrar_acopio_completo(\n"
                "    4, '2026-11-12', 3000.00, 100.00, 50.00, 'Sin daños', 3.80, 'Exportación', 48.00\n"
                ");"
            )
            # Asegurar precondición exacta de pruebas_funcionalidad.sql (línea 139): Lote 4 en 'Tratamiento aplicado'
            cur.execute("UPDATE lote_agricola SET estado_fitosanitario = 'Tratamiento aplicado' WHERE id_lote = 4")
            conn.commit()
            try:
                cur.callproc(
                    "sp_registrar_acopio_completo",
                    [4, "2026-11-12", 3000.00, 100.00, 50.00, "Sin daños", 3.80, "Exportación", 48.00],
                )
                conn.commit()
            except mysql.connector.Error as trigger_err:
                conn.rollback()
                return mysql_error_response(trigger_err, prof, sql_script)

        if case_id == "error_4":
            sql_script = (
                "CALL sp_registrar_acopio_completo(\n"
                "    1, '2026-12-18', 500.00, 400.00, 200.00,\n"
                "    'Error de pesaje', 4.00, 'Exportación', 50.00\n"
                ");"
            )
            # Garantizar Lote 1 habilitado para probar específicamente trg_calcular_liquidacion_acopio (Peso Neto = -100 kg)
            cur.execute("SELECT estado_fitosanitario FROM lote_agricola WHERE id_lote = 1")
            st1 = (cur.fetchone() or {}).get("estado_fitosanitario")
            if st1 not in ("HABILITADO_PARA_COSECHA", "Óptimo"):
                cur.execute(
                    "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-12-15', "
                    "estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 1"
                )
                conn.commit()

            try:
                cur.callproc(
                    "sp_registrar_acopio_completo",
                    [1, "2026-12-18", 500.00, 400.00, 200.00, "Error de pesaje", 4.00, "Exportación", 50.00],
                )
                conn.commit()
            except mysql.connector.Error as trigger_err:
                conn.rollback()
                return mysql_error_response(trigger_err, prof, sql_script)

        if case_id == "reset_demo":
            sql_script = "Restauración de estados base en lotes 1, 2 y 4 y limpieza de registros temporales de prueba."
            cur.execute(
                "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-12-15', "
                "estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 1"
            )
            cur.execute(
                "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-11-20', "
                "estado_fitosanitario = 'HABILITADO_PARA_COSECHA' WHERE id_lote = 2"
            )
            cur.execute(
                "UPDATE lote_agricola SET fecha_planificacion_cosecha = '2026-12-20', "
                "estado_fitosanitario = 'Tratamiento aplicado' WHERE id_lote = 4"
            )
            conn.commit()
            return {
                "ok": True,
                "block": "RESET",
                "case_id": case_id,
                "title": "Estado de Lotes Restaurado para Demostración",
                "summary": "Se restauraron las fechas de cosecha originales de los lotes 1, 2 y 4 para repetir cualquier prueba en vivo.",
                "sql": sql_script,
                "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
                "db_user": prof["user"],
                "rows": [],
            }

        raise HTTPException(status_code=404, detail=f"Caso de prueba '{case_id}' no reconocido.")

    except mysql.connector.Error as err:
        if conn and conn.is_connected():
            conn.rollback()
        return mysql_error_response(err, prof, f"Laboratorio: {case_id}")
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------------------------------------------------------------------
# Utilidad DBA: Sincronizar objetos_programacion.sql y usuarios_y_seguridad.sql
# ---------------------------------------------------------------------------
def _split_sql_script(content: str) -> List[str]:
    """Divide scripts SQL que usan DELIMITER // (triggers, funciones y SPs) en sentencias ejecutables."""
    lines = content.splitlines()
    delimiter = ";"
    statements: List[str] = []
    buffer: List[str] = []

    for raw_line in lines:
        stripped = raw_line.strip()
        if not buffer and (not stripped or stripped.startswith("--")):
            continue
        if stripped.upper().startswith("DELIMITER "):
            delimiter = stripped.split(None, 1)[1].strip()
            continue

        if delimiter == ";":
            # Ignorar comentarios de línea sueltos
            if stripped.startswith("--"):
                continue
            buffer.append(raw_line)
            joined = "\n".join(buffer).strip()
            if joined.endswith(";"):
                stmt = joined[:-1].strip()
                if stmt:
                    statements.append(stmt)
                buffer = []
        else:
            if stripped.endswith(delimiter):
                line_without_delim = raw_line[: raw_line.rfind(delimiter)]
                buffer.append(line_without_delim)
                stmt = "\n".join(buffer).strip()
                if stmt:
                    statements.append(stmt)
                buffer = []
            else:
                buffer.append(raw_line)

    tail = "\n".join(buffer).strip()
    if tail:
        statements.append(tail)

    # Limpiar bloques de comentario estándar /* ... */ preservando directivas MySQL /*! ... */
    cleaned: List[str] = []
    for st in statements:
        st_no_block = re.sub(r"/\*(?!\!).*?\*/", "", st, flags=re.DOTALL).strip()
        if st_no_block:
            cleaned.append(st_no_block)
    return cleaned


@app.post("/api/dba/bootstrap-sql")
def bootstrap_sql_scripts(
    req: BootstrapRequest,
    x_db_profile: Optional[str] = Header(default=None),
):
    """Permite cargar en 1 clic agroexportadora_dump.sql, objetos_programacion.sql y usuarios_y_seguridad.sql."""
    prof = resolve_profile(x_db_profile)
    user = req.admin_user or os.getenv("DB_ROOT_USER") or prof["user"]
    password = req.admin_password if req.admin_password is not None else (
        os.getenv("DB_ROOT_PASSWORD") if req.admin_user or user == os.getenv("DB_ROOT_USER") else prof["password"]
    )

    conn = None
    executed_files: List[str] = []
    try:
        conn = mysql.connector.connect(
            host=DB_HOST,
            port=DB_PORT,
            user=user,
            password=password,
            charset="utf8mb4",
            autocommit=True,
        )
        cur = conn.cursor()
        cur.execute(f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci")
        cur.execute(f"USE `{DB_NAME}`")

        if req.load_dump:
            dump_path = PROJECT_ROOT / "Exportacion_BD" / "agroexportadora_dump.sql"
            if dump_path.exists():
                dump_text = dump_path.read_text(encoding="utf-8")
                for stmt in _split_sql_script(dump_text):
                    cur.execute(stmt)
                executed_files.append("Exportacion_BD/agroexportadora_dump.sql")

        if req.load_objects:
            obj_path = PROJECT_ROOT / "Scripts_SQL" / "objetos_programacion.sql"
            if obj_path.exists():
                obj_text = obj_path.read_text(encoding="utf-8")
                for stmt in _split_sql_script(obj_text):
                    if stmt.upper().startswith("USE "):
                        continue
                    cur.execute(stmt)
                executed_files.append("Scripts_SQL/objetos_programacion.sql")

        if req.load_security:
            sec_path = PROJECT_ROOT / "Scripts_SQL" / "usuarios_y_seguridad.sql"
            if sec_path.exists():
                sec_text = sec_path.read_text(encoding="utf-8")
                for stmt in _split_sql_script(sec_text):
                    if stmt.upper().startswith("USE "):
                        continue
                    cur.execute(stmt)
                executed_files.append("Scripts_SQL/usuarios_y_seguridad.sql")

        return {
            "ok": True,
            "message": "Scripts SQL sincronizados exitosamente en MySQL 8.0.",
            "executed_files": executed_files,
            "admin_user": user,
        }
    except mysql.connector.Error as err:
        return mysql_error_response(err, {"user": user, "role": "ADMIN/BOOTSTRAP"}, "Sincronización de Scripts SQL")
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------------------------------------------------------------------
# Montaje de Archivos Estáticos del Frontend en la raíz (http://localhost:8000)
# ---------------------------------------------------------------------------
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
