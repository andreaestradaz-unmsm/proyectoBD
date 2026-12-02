# Sistema de Trazabilidad Agroexportadora y Auditoría de Acopio (ACP · Grupo 04)

Aplicación web Full-Stack conectada en vivo a **MySQL 8.0 (`agroexportadora`)** mediante **FastAPI + mysql-connector-python**, con cambio de usuario RBAC en tiempo real, visor interactivo de los 3 modelos de base de datos y laboratorio de triggers/procedimientos almacenados.

---

## 1. Requisitos Previos en MySQL 8.0
Antes de iniciar la web, asegúrate de tener tu servidor local **MySQL 8.0** encendido (`localhost:3306`) y haber ejecutado los scripts del proyecto en este orden:
1. `Exportacion_BD/agroexportadora_dump.sql` (crea las 15 tablas, datos semilla y 3 vistas en el esquema `agroexportadora`)
2. `Scripts_SQL/objetos_programacion.sql` (crea los 4 triggers, 2 funciones y 4 stored procedures)
3. `Scripts_SQL/usuarios_y_seguridad.sql` (crea los 5 roles RBAC y los 5 usuarios operativos)

---

## 2. Ejecución por Primera Vez (Paso a paso en PowerShell)

Abre una terminal en la carpeta raíz del proyecto (`ProyectoBD`) y ejecuta **una línea a la vez**:

### Paso 1: Crear el entorno virtual (`.venv`)
```powershell
python -m venv .venv
```

### Paso 2: Activar el entorno virtual
```powershell
.\.venv\Scripts\Activate.ps1
```
> *Nota:* Si PowerShell bloquea la ejecución del script por permisos, ejecuta una sola vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y vuelve a correr el comando de activación. Verás `(.venv)` al inicio de tu terminal.

### Paso 3: Instalar las dependencias del backend
```powershell
pip install -r backend\requirements.txt
```

### Paso 4: Crear el archivo de configuración `.env`
```powershell
Copy-Item backend\.env.example backend\.env
```
> *(Opcional)* Si tu usuario `root` tiene otra contraseña o usas otro puerto distinto de `3306`, edita `backend/.env`. Las 5 cuentas RBAC de `usuarios_y_seguridad.sql` ya vienen preconfiguradas.

### Paso 5: Levantar el servidor local
```powershell
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

### Paso 6: Abrir la aplicación
Ingresa desde tu navegador a: **`http://localhost:8000`**

---

## 3. Ejecuciones Siguientes (Cuando ya creaste `.venv`)

Cada vez que vuelvas a abrir el proyecto para practicar o exponer, solo necesitas 2 líneas:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Para detener el servidor en la terminal, presiona **`Ctrl + C`**.

---

## Estructura del Proyecto
- `backend/main.py` — API REST en FastAPI + conexión RBAC por usuario MySQL + captura de errores `SQLSTATE 45000` (Error `1644`) y `RBAC` (`1142` / `1370`).
- `backend/requirements.txt` — Dependencias del servidor Python.
- `backend/.env.example` — Plantilla de variables de conexión y credenciales RBAC.
- `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`, `frontend/Modelo_Conceptual.jpg` — Interfaz SaaS con Modo Cliente, Visor de Modelos (Conceptual, Lógico, Físico y Diccionario) y Panel Técnico DBA.
