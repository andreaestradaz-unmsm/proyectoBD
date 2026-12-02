/* ==========================================================================
   Agrícola Cerro Prieto S.A. (ACP) — Frontend SaaS + DBA Studio
   Conectado en vivo a FastAPI + MySQL 8.0 (agroexportadora)
   ========================================================================== */

const STATE = {
  activeProfile: 'usr_admin_acp',
  activeModule: 'cliente',
  activeModelTab: 'conceptual',
  activeDbaTab: 'lab',
  semaforoRows: [],
  semaforoFilter: 'ALL',
  productoresRows: [],
  currentPalletTraces: [],
  selectedTraceIdx: 0,
  dbaMeta: { tables: [], views: [] },
  currentTableRows: [],
  currentTableCols: [],
  currentTableName: 'productor',
  mermaidRendered: { logico: false, fisico: false },
  panZoomControllers: {},
};

/* --------------------------------------------------------------------------
   1. DIAGRAMA MERMAID: MODELO LÓGICO (Extraído de Modelo_Logico.ldm)
   -------------------------------------------------------------------------- */
const MERMAID_LOGICO = `erDiagram
    Productor ||--|{ Parcela : "posee (0,1 a 1,n)"
    Parcela ||--|{ Certificacion : "requiere (0,1 a 1,n)"
    Parcela ||--|{ Lote_Agricola : "genera (0,1 a 1,n)"
    Producto ||--|{ Lote_Agricola : "corresponde a (0,1 a 1,n)"
    Lote_Agricola ||--|{ Tratamiento_Fitosanitario : "recibe (1,1 a 1,n)"
    Lote_Agricola ||--|{ Acta_Inspeccion : "tiene (0,1 a 1,n)"
    Inspector ||--|{ Acta_Inspeccion : "emite (0,1 a 1,n)"
    Lote_Agricola ||--|{ Ticket_Acopio : "origina (1,1 a 1,n)"
    Descarte ||--|{ Ticket_Acopio : "registra (0,1 a 1,n)"
    Ticket_Acopio ||--|{ Jaba_Bin : "incluye (0,1 a 1,n)"
    Ticket_Acopio ||--|{ Caja : "produce (1,1 a 1,n)"
    Pallet ||--|{ Caja : "agrupa (0,1 a 1,n)"
    Contenedor_Maritimo ||--|{ Pallet : "contiene (0,1 a 1,n)"
    Embarque ||--|{ Contenedor_Maritimo : "corresponde a (0,1 a 1,n)"

    Productor {
        VA15 dni_ruc PK
        VA50 nombre
        A9 telefono
        VA50 tipo_asociacion
        A50 cuenta_bancaria
    }
    Parcela {
        VA50 codigo_catastral PK
        VA15 dni_ruc FK
        A6 ubigueo
        VA100 sector_agricola
        DC10_2 area_hectareas
        TXT coordenadas
    }
    Certificacion {
        I id_certificacion PK
        VA50 codigo_catastral FK
        VA100 nombre
        VA50 tipo
        D fecha_emision
        D fecha_caducidad
    }
    Producto {
        I id_producto PK
        VA50 tipo
        VA50 variedad
    }
    Lote_Agricola {
        I id_lote PK
        VA50 codigo_catastral FK
        I id_producto FK
        VA50 cultivo
        D fecha_siembra
        I edad_plantas
        DC10_2 rendimiento_estimado
        VA50 estado_fitosanitario
        D fecha_planificacion_cosecha
    }
    Tratamiento_Fitosanitario {
        I id_Tratamiento PK
        I id_lote FK
        D fecha_aplicacion_plaguicida
        VA100 producto_quimico
        I periodo_carencia
        D fecha_liberacion_cosecha
    }
    Inspector {
        A8 dni PK
        VA100 nombre
        VA50 especialidad
        A9 telefono
    }
    Acta_Inspeccion {
        SI id_acta PK
        A8 dni FK
        I id_lote FK
        D fecha_inspeccion
        VA50 resultado
        VA250 observaciones
    }
    Descarte {
        I id_descarte PK
        DC10_2 peso_descarte
        VA150 causa
        DC5_2 porcentaje_descarte
    }
    Ticket_Acopio {
        I id_ticket PK
        I id_descarte FK
        I id_lote FK
        D fecha_recepcion
        DC10_2 peso_bruto
        DC10_2 tara
        MN5_2 tarifa_kg
        VA50 tipo_mercado
        DC5_2 calibre_promedio
        DC10_2 peso_neto_pagable
        MN10_2 monto_pago
    }
    Jaba_Bin {
        I id_jaba PK
        I id_ticket FK
        DC8_2 peso
    }
    Embarque {
        I id_embarque PK
        D fecha_entrega
        D fecha_salida
        VA100 destino_pais
    }
    Contenedor_Maritimo {
        I id_contenedor PK
        I id_embarque FK
        VA50 puerto_salida
        DC5_2 temperatura_reefer
        VA50 puerto_destino
        VA50 naviera
    }
    Pallet {
        I id_pallet PK
        I id_contenedor FK
        D fecha_paletizado
        VA50 codigo_trazabilidad
    }
    Caja {
        I id_caja PK
        I id_pallet FK
        I id_ticket FK
        DC8_2 peso
        VA50 tipo_empaque
    }`;

/* --------------------------------------------------------------------------
   2. DIAGRAMA MERMAID: MODELO FÍSICO MYSQL 8.0 (Modelo_Fisico.pdm + Dump)
   -------------------------------------------------------------------------- */
const MERMAID_FISICO = `erDiagram
    productor ||--o{ parcela : "fk_parcela_productor"
    parcela ||--o{ certificacion : "fk_certificacion_parcela"
    parcela ||--o{ lote_agricola : "fk_lote_parcela"
    producto ||--o{ lote_agricola : "fk_lote_producto"
    lote_agricola ||--o{ tratamiento_fitosanitario : "fk_tratamiento_lote"
    lote_agricola ||--o{ acta_inspeccion : "fk_acta_lote"
    inspector ||--o{ acta_inspeccion : "fk_acta_inspector"
    descarte ||--o{ ticket_acopio : "fk_ticket_descarte"
    lote_agricola ||--o{ ticket_acopio : "fk_ticket_lote"
    ticket_acopio ||--o{ jaba_bin : "fk_jaba_ticket"
    ticket_acopio ||--o{ caja : "fk_caja_ticket"
    pallet ||--o{ caja : "fk_caja_pallet"
    contenedor_maritimo ||--o{ pallet : "fk_pallet_contenedor"
    embarque ||--o{ contenedor_maritimo : "fk_contenedor_embarque"

    productor {
        varchar_15 dni_ruc PK
        varchar_50 nombre
        char_9 telefono
        varchar_50 tipo_asociacion
        varchar_50 cuenta_bancaria
    }
    parcela {
        varchar_50 codigo_catastral PK
        varchar_15 dni_ruc FK
        char_6 ubigeo
        varchar_100 sector_agricola
        decimal_10_2 area_hectareas
        text coordenadas
    }
    certificacion {
        int_unsigned id_certificacion PK
        varchar_50 codigo_catastral FK
        varchar_100 nombre
        varchar_50 tipo
        date fecha_emision
        date fecha_caducidad
    }
    producto {
        int_unsigned id_producto PK
        varchar_50 tipo
        varchar_50 variedad
    }
    lote_agricola {
        int_unsigned id_lote PK
        varchar_50 codigo_catastral FK
        int_unsigned id_producto FK
        varchar_50 cultivo
        date fecha_siembra
        int_unsigned edad_plantas
        decimal_10_2 rendimiento_estimado
        varchar_50 estado_fitosanitario
        date fecha_planificacion_cosecha
    }
    tratamiento_fitosanitario {
        int_unsigned id_tratamiento PK
        int_unsigned id_lote FK
        date fecha_aplicacion_plaguicida
        varchar_100 producto_quimico
        int_unsigned periodo_carencia
        date fecha_liberacion_cosecha
    }
    inspector {
        char_8 dni PK
        varchar_100 nombre
        varchar_50 especialidad
        char_9 telefono
    }
    acta_inspeccion {
        int_unsigned id_acta PK
        char_8 dni FK
        int_unsigned id_lote FK
        date fecha_inspeccion
        varchar_50 resultado
        varchar_250 observaciones
    }
    descarte {
        int_unsigned id_descarte PK
        decimal_10_2 peso_descarte
        varchar_150 causa
        decimal_5_2 porcentaje_descarte
    }
    ticket_acopio {
        int_unsigned id_ticket PK
        int_unsigned id_descarte FK
        int_unsigned id_lote FK
        date fecha_recepcion
        decimal_10_2 peso_bruto
        decimal_10_2 tara
        decimal_5_2 tarifa_kg
        varchar_50 tipo_mercado
        decimal_5_2 calibre_promedio
        decimal_10_2 peso_neto_pagable
        decimal_10_2 monto_pago
    }
    jaba_bin {
        int_unsigned id_jaba PK
        int_unsigned id_ticket FK
        decimal_8_2 peso
    }
    embarque {
        int_unsigned id_embarque PK
        date fecha_entrega
        date fecha_salida
        varchar_100 destino_pais
    }
    contenedor_maritimo {
        int_unsigned id_contenedor PK
        int_unsigned id_embarque FK
        varchar_50 puerto_salida
        decimal_5_2 temperatura_reefer
        varchar_50 puerto_destino
        varchar_50 naviera
    }
    pallet {
        int_unsigned id_pallet PK
        int_unsigned id_contenedor FK
        date fecha_paletizado
        varchar_50 codigo_trazabilidad UK
    }
    caja {
        int_unsigned id_caja PK
        int_unsigned id_pallet FK
        int_unsigned id_ticket FK
        decimal_8_2 peso
        varchar_50 tipo_empaque
    }`;

/* --------------------------------------------------------------------------
   3. DICCIONARIO DE DATOS COMPLETO (Tablas 1 a 15 de Informe_Técnico_G04.pdf)
   -------------------------------------------------------------------------- */
const DATA_DICTIONARY = [
  {
    num: 1, table: 'productor', domain: 'CAMPO', domainLabel: 'Padrón y Campo',
    note: 'Almacena el padrón de pequeños y medianos agricultores independientes o asociados a cooperativas.',
    columns: [
      ['dni_ruc', 'VARCHAR(15)', 'PK, NOT NULL', 'Documento Nacional de Identidad (8 dígitos) o RUC (11 dígitos) del productor.'],
      ['nombre', 'VARCHAR(50)', 'NOT NULL', 'Nombre completo o razón social del agricultor.'],
      ['telefono', 'CHAR(9)', 'NULL', 'Número telefónico de contacto móvil.'],
      ['tipo_asociacion', 'VARCHAR(50)', 'NOT NULL', 'Modalidad de participación (Independiente, Cooperativa o Asociación).'],
      ['cuenta_bancaria', 'VARCHAR(50)', 'NOT NULL', 'Número de cuenta o CCI para el abono de liquidaciones de cosecha.'],
    ],
  },
  {
    num: 2, table: 'parcela', domain: 'CAMPO', domainLabel: 'Padrón y Campo',
    note: 'Registra los predios agrícolas georreferenciados vinculados a cada productor para garantizar trazabilidad y no deforestación.',
    columns: [
      ['codigo_catastral', 'VARCHAR(50)', 'PK, NOT NULL', 'Identificador oficial SUNARP/catastral único de la parcela.'],
      ['dni_ruc', 'VARCHAR(15)', 'FK (productor)', 'Referencia al propietario en la tabla productor.'],
      ['ubigeo', 'CHAR(6)', 'NOT NULL', 'Código INEI de ubicación geográfica (departamento, provincia, distrito).'],
      ['sector_agricola', 'VARCHAR(100)', 'NOT NULL', 'Valle o sector rural donde se ubica el predio.'],
      ['area_hectareas', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>0)', 'Extensión superficial total de la parcela expresada en hectáreas.'],
      ['coordenadas', 'TEXT', 'NOT NULL', 'Polígono geoespacial (WKT/GeoJSON) que delimita el perímetro de cultivo.'],
    ],
  },
  {
    num: 3, table: 'certificacion', domain: 'CAMPO', domainLabel: 'Padrón y Campo',
    note: 'Controla los certificados de calidad, sanidad y sostenibilidad vigentes por parcela.',
    columns: [
      ['id_certificacion', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador único del registro de certificación.'],
      ['codigo_catastral', 'VARCHAR(50)', 'FK (parcela)', 'Parcela a la que pertenece el certificado.'],
      ['nombre', 'VARCHAR(100)', 'NOT NULL', 'Denominación del estándar (GlobalG.A.P., SENASA, USDA Organic, Rainforest).'],
      ['tipo', 'VARCHAR(50)', 'NOT NULL', 'Categoría normativa (Sanitaria, Orgánica, Buenas Prácticas, Sostenibilidad).'],
      ['fecha_emision', 'DATE', 'NOT NULL', 'Fecha de otorgamiento del certificado.'],
      ['fecha_caducidad', 'DATE', 'NOT NULL, CHECK (>=emision)', 'Fecha límite de vigencia de la certificación.'],
    ],
  },
  {
    num: 4, table: 'producto', domain: 'CAMPO', domainLabel: 'Padrón y Campo',
    note: 'Catálogo maestro de especies y variedades frutales exportadas por Agrícola Cerro Prieto.',
    columns: [
      ['id_producto', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador único del producto agrícola.'],
      ['tipo', 'VARCHAR(50)', 'NOT NULL', 'Categoría general del producto (p. ej., Fruta, Hortaliza).'],
      ['variedad', 'VARCHAR(50)', 'NOT NULL', 'Variedad comercial específica (Mango Kent, Palta Hass, Arándano Biloxi).'],
    ],
  },
  {
    num: 5, table: 'lote_agricola', domain: 'SANIDAD', domainLabel: 'Control Fitosanitario',
    note: 'Subdivisiones productivas dentro de una parcela donde se gestiona una campaña específica de cultivo.',
    columns: [
      ['id_lote', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador correlativo único del lote de cultivo.'],
      ['codigo_catastral', 'VARCHAR(50)', 'FK (parcela)', 'Parcela donde se ubica el lote.'],
      ['id_producto', 'INT UNSIGNED', 'FK (producto)', 'Especie/variedad sembrada en el lote.'],
      ['cultivo', 'VARCHAR(50)', 'NOT NULL', 'Nombre común del cultivo activo en campaña.'],
      ['fecha_siembra', 'DATE', 'NOT NULL', 'Fecha de instalación o poda de inicio de campaña.'],
      ['edad_plantas', 'INT UNSIGNED', 'NOT NULL', 'Antigüedad del cultivo medida en años.'],
      ['rendimiento_estimado', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>0)', 'Proyección de cosecha esperada en toneladas métricas (TM).'],
      ['estado_fitosanitario', 'VARCHAR(50)', 'NOT NULL, DEFAULT', 'Estado sanitario (HABILITADO_PARA_COSECHA, Tratamiento aplicado, Bloqueado).'],
      ['fecha_planificacion_cosecha', 'DATE', 'NOT NULL', 'Fecha programada para iniciar la recolección del lote.'],
    ],
  },
  {
    num: 6, table: 'tratamiento_fitosanitario', domain: 'SANIDAD', domainLabel: 'Control Fitosanitario',
    note: 'Historial de aplicaciones de agroquímicos y cálculo automático del periodo de carencia obligatorio.',
    columns: [
      ['id_tratamiento', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador único de la aplicación fitosanitaria.'],
      ['id_lote', 'INT UNSIGNED', 'FK (lote_agricola)', 'Lote agrícola tratado.'],
      ['fecha_aplicacion_plaguicida', 'DATE', 'NOT NULL', 'Fecha en la que se aplicó el producto químico.'],
      ['producto_quimico', 'VARCHAR(100)', 'NOT NULL', 'Nombre comercial o principio activo del agroquímico utilizado.'],
      ['periodo_carencia', 'INT UNSIGNED', 'NOT NULL', 'Número de días de espera obligatorios tras la aplicación.'],
      ['fecha_liberacion_cosecha', 'DATE', 'NOT NULL, CHECK (>=aplicacion)', 'Fecha mínima segura para cosechar (calculada por trigger).'],
    ],
  },
  {
    num: 7, table: 'inspector', domain: 'SANIDAD', domainLabel: 'Control Fitosanitario',
    note: 'Registro del personal técnico autorizado para realizar auditorías y evaluaciones pre-cosecha en campo.',
    columns: [
      ['dni', 'CHAR(8)', 'PK, NOT NULL', 'Documento Nacional de Identidad del inspector.'],
      ['nombre', 'VARCHAR(100)', 'NOT NULL', 'Nombres y apellidos del especialista de campo.'],
      ['especialidad', 'VARCHAR(50)', 'NOT NULL', 'Área técnica de competencia (Control de Plagas, Orgánico, Calidad, Trazabilidad).'],
      ['telefono', 'CHAR(9)', 'NOT NULL', 'Teléfono móvil asignado para operaciones en campo.'],
    ],
  },
  {
    num: 8, table: 'acta_inspeccion', domain: 'SANIDAD', domainLabel: 'Control Fitosanitario',
    note: 'Documentos oficiales emitidos tras las visitas de verificación sanitaria pre-cosecha en cada lote.',
    columns: [
      ['id_acta', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Número correlativo del acta de inspección.'],
      ['dni', 'CHAR(8)', 'FK (inspector)', 'Inspector responsable de la evaluación.'],
      ['id_lote', 'INT UNSIGNED', 'FK (lote_agricola)', 'Lote auditado en campo.'],
      ['fecha_inspeccion', 'DATE', 'NOT NULL', 'Fecha en que se efectuó la visita en campo.'],
      ['resultado', 'VARCHAR(50)', 'NOT NULL, CHECK IN (...)', 'Dictamen técnico (Aprobado, Observado, Rechazado).'],
      ['observaciones', 'VARCHAR(250)', 'NULL', 'Hallazgos, recomendaciones o motivos de observación/rechazo.'],
    ],
  },
  {
    num: 9, table: 'descarte', domain: 'ACOPIO', domainLabel: 'Acopio y Calidad',
    note: 'Registra el resultado de la evaluación de calidad en mesa de selección y los motivos de merma de fruta.',
    columns: [
      ['id_descarte', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador único de la evaluación de descarte.'],
      ['peso_descarte', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>=0)', 'Peso total (kg) de fruta rechazada en mesa de selección.'],
      ['causa', 'VARCHAR(150)', 'NOT NULL', 'Motivo principal del descarte (daño mecánico, sobremadurez, plaga, calibre).'],
      ['porcentaje_descarte', 'DECIMAL(5,2)', 'NOT NULL, CHECK (0..100)', 'Proporción porcentual de merma respecto al lote recepcionado.'],
    ],
  },
  {
    num: 10, table: 'ticket_acopio', domain: 'ACOPIO', domainLabel: 'Acopio y Calidad',
    note: 'Comprobante central de recepción en balanza que vincula la cosecha del campo con la liquidación económica del productor.',
    columns: [
      ['id_ticket', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Número único de ticket de recepción en planta.'],
      ['id_descarte', 'INT UNSIGNED', 'FK (descarte)', 'Registro de merma asociado al ticket.'],
      ['id_lote', 'INT UNSIGNED', 'FK (lote_agricola)', 'Lote agrícola de procedencia de la fruta.'],
      ['fecha_recepcion', 'DATE', 'NOT NULL', 'Fecha de ingreso del transporte a la balanza de planta.'],
      ['peso_bruto', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>=tara)', 'Peso total registrado en balanza (fruta + jabas/bines) en kg.'],
      ['tara', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>=0)', 'Peso de las jabas o bines vacíos en kg.'],
      ['tarifa_kg', 'DECIMAL(5,2)', 'NOT NULL, CHECK (>0)', 'Precio pactado por kilogramo neto según calidad y mercado.'],
      ['tipo_mercado', 'VARCHAR(50)', 'NOT NULL', 'Destino comercial asignado (Exportación o Mercado Nacional).'],
      ['calibre_promedio', 'DECIMAL(5,2)', 'NULL, CHECK (>=0)', 'Tamaño o peso unitario promedio de la muestra evaluada.'],
      ['peso_neto_pagable', 'DECIMAL(10,2)', 'NULL, CHECK (>=0)', 'Peso líquido a liquidar (peso_bruto - tara - peso_descarte).'],
      ['monto_pago', 'DECIMAL(10,2)', 'NOT NULL, CHECK (>=0)', 'Importe económico total a pagar al agricultor (peso_neto_pagable * tarifa_kg).'],
    ],
  },
  {
    num: 11, table: 'jaba_bin', domain: 'ACOPIO', domainLabel: 'Acopio y Calidad',
    note: 'Detalle individual de los contenedores plásticos de cosecha ingresados bajo un mismo ticket de acopio.',
    columns: [
      ['id_jaba', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador correlativo de la jaba o bin pesada.'],
      ['id_ticket', 'INT UNSIGNED', 'FK (ticket_acopio)', 'Ticket de acopio al que pertenece la unidad.'],
      ['peso', 'DECIMAL(8,2)', 'NOT NULL, CHECK (>=0)', 'Peso bruto individual registrado para la unidad de transporte (kg).'],
    ],
  },
  {
    num: 12, table: 'embarque', domain: 'EXPO', domainLabel: 'Empaque y Exportación',
    note: 'Gestiona las operaciones de despacho marítimo internacional hacia los puertos de destino.',
    columns: [
      ['id_embarque', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador único del expediente de exportación.'],
      ['fecha_entrega', 'DATE', 'NOT NULL', 'Fecha de entrega de carga consolidada en terminal portuario.'],
      ['fecha_salida', 'DATE', 'NOT NULL, CHECK (>=entrega)', 'Fecha efectiva de zarpe del buque (ETD).'],
      ['destino_pais', 'VARCHAR(100)', 'NOT NULL', 'País importador de destino final.'],
    ],
  },
  {
    num: 13, table: 'contenedor_maritimo', domain: 'EXPO', domainLabel: 'Empaque y Exportación',
    note: 'Registra las unidades refrigeradas (reefers) asignadas a cada embarque y sus parámetros de cadena de frío.',
    columns: [
      ['id_contenedor', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador interno del contenedor marítimo.'],
      ['id_embarque', 'INT UNSIGNED', 'FK (embarque)', 'Embarque al que está asignado.'],
      ['puerto_salida', 'VARCHAR(50)', 'NOT NULL', 'Terminal portuario peruano de origen (Callao, Chancay).'],
      ['temperatura_reefer', 'DECIMAL(5,2)', 'NOT NULL, CHECK (-30..30)', 'Temperatura controlada de refrigeración en grados Celsius (°C).'],
      ['puerto_destino', 'VARCHAR(50)', 'NOT NULL', 'Puerto extranjero de descarga (Filadelfia, Róterdam).'],
      ['naviera', 'VARCHAR(50)', 'NOT NULL', 'Línea naviera responsable del transporte marítimo.'],
    ],
  },
  {
    num: 14, table: 'pallet', domain: 'EXPO', domainLabel: 'Empaque y Exportación',
    note: 'Agrupación logística de cajas de exportación identificadas mediante código único de trazabilidad QR/GS1-128.',
    columns: [
      ['id_pallet', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador numérico interno del pallet.'],
      ['id_contenedor', 'INT UNSIGNED', 'FK (contenedor_maritimo)', 'Contenedor marítimo en el que se estiba.'],
      ['fecha_paletizado', 'DATE', 'NOT NULL', 'Fecha de armado y etiquetado del pallet en planta.'],
      ['codigo_trazabilidad', 'VARCHAR(50)', 'UNIQUE, NOT NULL', 'Código único GS1-128 / QR impreso para rastreo internacional.'],
    ],
  },
  {
    num: 15, table: 'caja', domain: 'EXPO', domainLabel: 'Empaque y Exportación',
    note: 'Unidad mínima de empaque comercial que conecta el pallet exportado con el ticket de acopio de origen.',
    columns: [
      ['id_caja', 'INT UNSIGNED', 'PK, AUTO_INCREMENT', 'Identificador correlativo de la caja empacada.'],
      ['id_pallet', 'INT UNSIGNED', 'FK (pallet)', 'Pallet donde se consolida la caja.'],
      ['id_ticket', 'INT UNSIGNED', 'FK (ticket_acopio)', 'Ticket de acopio del cual proviene la fruta empacada.'],
      ['peso', 'DECIMAL(8,2)', 'NOT NULL, CHECK (>=0)', 'Peso neto empacado por caja en kilogramos.'],
      ['tipo_empaque', 'VARCHAR(50)', 'NOT NULL', 'Formato de presentación comercial (Caja de cartón 4 kg, Clamshell).'],
    ],
  },
];

/* --------------------------------------------------------------------------
   4. CLIENTE HTTP CON CABECERA RBAC Y MANEJO DE ERRORES DE NEGOCIO MYSQL
   -------------------------------------------------------------------------- */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(val, decimals = 2) {
  if (val === null || val === undefined || isNaN(Number(val))) return '—';
  return Number(val).toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

async function apiFetch(path, options = {}, { silentAlert = false } = {}) {
  const headers = Object.assign(
    {
      'Content-Type': 'application/json',
      'X-DB-Profile': STATE.activeProfile,
    },
    options.headers || {}
  );
  const resp = await fetch(path, { ...options, headers });
  let data = {};
  try {
    data = await resp.json();
  } catch (_) {
    data = { ok: false, error_type: 'HTTP_ERROR', title: 'Error de red', message: resp.statusText };
  }

  if (!resp.ok || data.ok === false) {
    if (!silentAlert) {
      showGlobalAlert(data);
    }
    const err = new Error(data.message || 'Error en consulta MySQL');
    err.payload = data;
    err.status = resp.status;
    throw err;
  }
  return data;
}

/* --------------------------------------------------------------------------
   5. SISTEMA VISUAL DE ALERTAS (SQLSTATE 45000, RBAC 1142/1370, ÉXITOS)
   -------------------------------------------------------------------------- */
function showGlobalAlert(payload) {
  const wrap = document.getElementById('global-alert-wrapper');
  const box = document.getElementById('global-alert-box');
  const icon = document.getElementById('global-alert-icon');
  const badge = document.getElementById('global-alert-badge');
  const title = document.getElementById('global-alert-title');
  const msg = document.getElementById('global-alert-message');
  const hint = document.getElementById('global-alert-hint');
  const sqlEl = document.getElementById('global-alert-sql');

  const type = payload.error_type || 'INFO';

  // Resetear clases base
  box.className = 'alert-animate rounded-2xl p-4 sm:p-5 border shadow-lg flex items-start justify-between gap-4 ';

  if (type === 'BUSINESS_RULE') {
    box.className += 'bg-rose-50 border-rose-300 text-rose-950';
    icon.className = 'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-rose-600 text-white';
    icon.innerHTML = `<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`;
    badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider font-mono-code bg-rose-600 text-white';
    badge.textContent = `SQLSTATE ${payload.sqlstate || '45000'} · ERROR MYSQL ${payload.errno || 1644}`;
  } else if (type === 'RBAC_DENIED') {
    box.className += 'bg-amber-50 border-amber-300 text-amber-950';
    icon.className = 'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-amber-600 text-white';
    icon.innerHTML = `<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>`;
    badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider font-mono-code bg-amber-600 text-white';
    badge.textContent = `RBAC MÍNIMO PRIVILEGIO · ERROR MYSQL ${payload.errno || 1142}`;
  } else if (type === 'SUCCESS') {
    box.className += 'bg-emerald-50 border-emerald-300 text-emerald-950';
    icon.className = 'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-emerald-600 text-white';
    icon.innerHTML = `<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
    badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider font-mono-code bg-emerald-600 text-white';
    badge.textContent = payload.badge || 'TRANSACCIÓN MYSQL EXITOSA';
  } else {
    box.className += 'bg-slate-100 border-slate-300 text-slate-900';
    icon.className = 'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-slate-800 text-white';
    icon.innerHTML = `<svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
    badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider font-mono-code bg-slate-800 text-white';
    badge.textContent = `MYSQL ${payload.errno ? 'ERROR ' + payload.errno : 'AVISO'}`;
  }

  title.textContent = payload.title || 'Respuesta del Motor MySQL 8.0';
  msg.textContent = payload.message || '';

  if (payload.friendly_hint) {
    hint.textContent = payload.friendly_hint;
    hint.classList.remove('hidden');
  } else {
    hint.classList.add('hidden');
  }

  if (payload.sql_context) {
    sqlEl.textContent = payload.sql_context;
    sqlEl.classList.remove('hidden');
  } else {
    sqlEl.classList.add('hidden');
  }

  wrap.classList.remove('hidden');
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideGlobalAlert() {
  document.getElementById('global-alert-wrapper').classList.add('hidden');
}

/* --------------------------------------------------------------------------
   6. SALUD DE CONEXIÓN Y SELECTOR DE USUARIO RBAC
   -------------------------------------------------------------------------- */
async function refreshHealth() {
  const dot = document.getElementById('db-status-dot');
  const txt = document.getElementById('db-status-text');
  const roleBadge = document.getElementById('active-role-badge');
  const roleDesc = document.getElementById('active-role-desc');
  const whoami = document.getElementById('active-mysql-whoami');

  try {
    const data = await apiFetch('/api/health', {}, { silentAlert: true });
    dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]';
    txt.textContent = `MySQL ${data.mysql_version} · En línea`;
    roleBadge.textContent = data.profile.role;
    roleDesc.textContent = data.profile.description;
    whoami.textContent = `USER: ${data.current_user} | ROLE: ${data.current_role || 'DEFAULT'} | DB: ${data.database}`;
    return true;
  } catch (err) {
    dot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500';
    txt.textContent = 'Sin conexión con usuario seleccionado';
    if (err.payload) {
      roleBadge.textContent = err.payload.db_role || STATE.activeProfile;
      roleDesc.textContent = err.payload.friendly_hint || err.payload.message || 'Verifica conexión MySQL';
      showGlobalAlert(err.payload);
    }
    return false;
  }
}

/* --------------------------------------------------------------------------
   7. MÓDULO 1: MODO CLIENTE / OPERACIÓN FÁCIL
   -------------------------------------------------------------------------- */
async function loadClientKpis() {
  try {
    const data = await apiFetch('/api/client/kpis', {}, { silentAlert: true });
    const m = data.metrics || {};
    const setKpi = (id, val, fmtFn) => {
      const el = document.getElementById(id);
      if (val === null || val === undefined) {
        el.innerHTML = `<span class="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Restringido RBAC</span>`;
      } else {
        el.textContent = fmtFn ? fmtFn(val) : val;
      }
    };
    setKpi('kpi-productores', m.productores, (v) => v);
    setKpi('kpi-hectareas', m.hectareas, (v) => `${fmtNum(v, 2)} ha`);
    setKpi('kpi-lotes', m.lotes_habilitados, (v) => v);
    setKpi('kpi-peso-neto', m.peso_neto_total, (v) => `${fmtNum(v, 1)} kg`);
    setKpi('kpi-monto', m.monto_liquidado, (v) => `S/ ${fmtNum(v, 2)}`);
    setKpi('kpi-pallets', m.pallets_exportados, (v) => v);
  } catch (_) {}
}

async function loadPalletChips() {
  const container = document.getElementById('pallet-quick-chips');
  try {
    const data = await apiFetch('/api/client/pallets', {}, { silentAlert: true });
    if (!data.rows || !data.rows.length) {
      container.innerHTML = `<span class="text-xs text-slate-400">Sin pallets registrados</span>`;
      return;
    }
    container.innerHTML = data.rows
      .map(
        (p) => `
        <button type="button" data-chip-qr="${escapeHtml(p.codigo_trazabilidad)}"
          class="chip-pallet px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-mono-code font-semibold transition">
          ${escapeHtml(p.codigo_trazabilidad)}
        </button>`
      )
      .join('');

    container.querySelectorAll('.chip-pallet').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-chip-qr');
        document.getElementById('input-pallet-qr').value = code;
        rastrearPallet(code);
      });
    });
  } catch (err) {
    container.innerHTML = `<span class="text-xs text-amber-700">Lectura de tabla pallet restringida para el rol actual (${STATE.activeProfile})</span>`;
  }
}

async function rastrearPallet(codigo) {
  const timelineEl = document.getElementById('pallet-timeline-container');
  const tabsEl = document.getElementById('pallet-origins-tabs');
  if (!codigo || !codigo.trim()) return;

  timelineEl.innerHTML = `<div class="py-8 text-center text-sm text-slate-500">Consultando trazabilidad end-to-end en MySQL...</div>`;
  tabsEl.classList.add('hidden');

  try {
    const data = await apiFetch(`/api/client/rastrear-pallet/${encodeURIComponent(codigo.trim())}`);
    STATE.currentPalletTraces = data.traces || [];
    STATE.selectedTraceIdx = 0;

    if (STATE.currentPalletTraces.length > 1) {
      renderPalletOriginTabs();
    }
    renderPalletTimeline(STATE.currentPalletTraces[0]);
  } catch (err) {
    const p = err.payload || {};
    timelineEl.innerHTML = `
      <div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
        <p class="font-bold">${escapeHtml(p.title || 'No se pudo completar el rastreo')}</p>
        <p>${escapeHtml(p.message || err.message)}</p>
      </div>`;
  }
}

function renderPalletOriginTabs() {
  const tabsEl = document.getElementById('pallet-origins-tabs');
  tabsEl.classList.remove('hidden');
  tabsEl.innerHTML = `
    <div class="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
      <span class="text-xs font-bold text-emerald-900">Pallet consolidado (${STATE.currentPalletTraces.length} lotes/tickets de origen):</span>
      ${STATE.currentPalletTraces
        .map(
          (t, idx) => `
          <button type="button" data-trace-idx="${idx}"
            class="trace-origin-tab px-2.5 py-1 rounded-lg text-xs font-bold transition ${
              idx === STATE.selectedTraceIdx
                ? 'bg-forest-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-emerald-100'
            }">
            Origen #${idx + 1} · Ticket #${escapeHtml(t.Ticket_Acopio)} (${escapeHtml(t.Productor_Origen)})
          </button>`
        )
        .join('')}
    </div>`;

  tabsEl.querySelectorAll('.trace-origin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      STATE.selectedTraceIdx = Number(btn.getAttribute('data-trace-idx'));
      renderPalletOriginTabs();
      renderPalletTimeline(STATE.currentPalletTraces[STATE.selectedTraceIdx]);
    });
  });
}

function renderPalletTimeline(t) {
  const timelineEl = document.getElementById('pallet-timeline-container');
  if (!t) return;

  const tempStr =
    t.Temperatura_Reefer !== undefined && t.Temperatura_Reefer !== null
      ? `${fmtNum(t.Temperatura_Reefer, 1)} °C`
      : 'Cadena de frío controlada';

  const steps = [
    {
      step: '1. Productor de Origen',
      badge: `DNI/RUC: ${escapeHtml(t.DNI_RUC_Productor)}`,
      title: escapeHtml(t.Productor_Origen),
      detail: `Modalidad / Organización: ${escapeHtml(t.Cooperativa_Asociacion)}`,
    },
    {
      step: '2. Parcela Catastral y Georreferenciación',
      badge: escapeHtml(t.Parcela_Catastral),
      title: 'Predio Validado Libre de Deforestación',
      detail: `Polígono WKT: ${escapeHtml(t.Coordenadas_No_Deforestacion)}`,
      monoDetail: true,
    },
    {
      step: '3. Lote Agrícola y Variedad Exportable',
      badge: `Lote #${escapeHtml(t.Lote_Origen)}`,
      title: `${escapeHtml(t.Producto)} · Variedad ${escapeHtml(t.Variedad)}`,
      detail: 'Trazabilidad fitosanitaria verificada desde campo.',
    },
    {
      step: '4. Recepción y Ticket de Acopio en Planta',
      badge: `Ticket #${escapeHtml(t.Ticket_Acopio)}`,
      title: `Fecha de Recepción: ${escapeHtml(t.Fecha_Acopio)}`,
      detail:
        t.Peso_Neto_Pagable !== undefined
          ? `Peso Neto Pagable: ${fmtNum(t.Peso_Neto_Pagable, 2)} kg · Liquidado: S/ ${fmtNum(t.Monto_Liquidado, 2)}`
          : 'Pesaje auditado en balanza industrial ACP.',
    },
    {
      step: '5. Empaque y Paletizado GS1-128 / QR',
      badge: escapeHtml(t.Codigo_QR_Pallet),
      title: `Fecha de Paletizado: ${escapeHtml(t.Fecha_Empaque)}`,
      detail: 'Etiquetado único internacional para rastreo directo e inverso.',
    },
    {
      step: '6. Contenedor Marítimo Refrigerado (Reefer)',
      badge: `Contenedor #${escapeHtml(t.Contenedor_Reefer)} · ${tempStr}`,
      title: `Naviera ${escapeHtml(t.Naviera)} (${escapeHtml(t.Puerto_Salida)} → ${escapeHtml(t.Puerto_Destino)})`,
      detail: `Set-point cadena de frío: ${tempStr}`,
    },
    {
      step: '7. Embarque Internacional y País Destino',
      badge: t.Id_Embarque ? `Embarque #${escapeHtml(t.Id_Embarque)}` : 'Despacho Marítimo',
      title: `Destino Final: ${escapeHtml(t.Pais_Destino)}`,
      detail: t.Fecha_Zarpe
        ? `Entrega en terminal: ${escapeHtml(t.Fecha_Entrega_Puerto)} · Zarpe (ETD): ${escapeHtml(t.Fecha_Zarpe)}`
        : `Puerto de descarga: ${escapeHtml(t.Puerto_Destino)}`,
    },
  ];

  timelineEl.innerHTML = `
    <div class="space-y-4">
      ${steps
        .map(
          (s, idx) => `
        <div class="trace-step flex items-start gap-3.5">
          <div class="trace-connector"></div>
          <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm z-10">
            0${idx + 1}
          </div>
          <div class="flex-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 hover:border-emerald-300 transition">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-800">${s.step}</span>
              <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono-code text-[11px] font-semibold text-slate-700">${s.badge}</span>
            </div>
            <p class="text-sm font-extrabold text-slate-900 mt-1">${s.title}</p>
            <p class="text-xs text-slate-600 mt-0.5 ${s.monoDetail ? 'font-mono-code text-[11px] break-all' : ''}">${s.detail}</p>
          </div>
        </div>`
        )
        .join('')}
    </div>`;
}

async function loadLotesOpciones() {
  const sel = document.getElementById('acopio-id-lote');
  try {
    const data = await apiFetch('/api/client/lotes-opciones', {}, { silentAlert: true });
    if (!data.rows || !data.rows.length) {
      sel.innerHTML = `<option value="1">Lote #1</option>`;
      return;
    }
    sel.innerHTML = data.rows
      .map(
        (l) => `
        <option value="${l.id_lote}">
          Lote #${l.id_lote} · ${escapeHtml(l.codigo_catastral)} · ${escapeHtml(l.variedad || l.cultivo)} [${escapeHtml(l.estado_fitosanitario)}]
        </option>`
      )
      .join('');
  } catch (_) {
    sel.innerHTML = `
      <option value="1">Lote #1 (PARC-001)</option>
      <option value="2">Lote #2 (PARC-002)</option>
      <option value="3">Lote #3 (PARC-003)</option>
      <option value="4">Lote #4 (PARC-004)</option>
      <option value="5">Lote #5 (PARC-005)</option>`;
  }
}

async function handleAcopioSubmit(ev) {
  ev.preventDefault();
  const resultBox = document.getElementById('acopio-ticket-result');
  const payload = {
    id_lote: Number(document.getElementById('acopio-id-lote').value),
    fecha_recepcion: document.getElementById('acopio-fecha').value,
    peso_bruto: Number(document.getElementById('acopio-bruto').value),
    tara: Number(document.getElementById('acopio-tara').value),
    peso_descarte: Number(document.getElementById('acopio-descarte').value),
    causa_descarte: document.getElementById('acopio-causa').value.trim(),
    tarifa_kg: Number(document.getElementById('acopio-tarifa').value),
    tipo_mercado: document.getElementById('acopio-mercado').value,
    calibre_promedio: Number(document.getElementById('acopio-calibre').value || 0),
  };

  try {
    const data = await apiFetch('/api/client/acopio', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const tk = data.ticket || {};
    resultBox.classList.remove('hidden');
    resultBox.innerHTML = `
      <div class="alert-animate p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3">
        <div class="flex items-center justify-between border-b border-emerald-200 pb-2">
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Comprobante Oficial Liquidado en MySQL</span>
            <h4 class="text-base font-extrabold text-forest-950 font-mono-code">TICKET #${tk.id_ticket} · Lote #${tk.id_lote} (${escapeHtml(tk.codigo_catastral || '')})</h4>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">LIQUIDADO</span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="p-2.5 rounded-xl bg-white border border-emerald-200">
            <p class="text-[10px] uppercase font-bold text-slate-500">% Merma (Función)</p>
            <p class="text-sm font-extrabold text-amber-700 font-mono-code">${fmtNum(tk.porcentaje_descarte, 2)}%</p>
          </div>
          <div class="p-2.5 rounded-xl bg-white border border-emerald-200">
            <p class="text-[10px] uppercase font-bold text-slate-500">Peso Neto Pagable</p>
            <p class="text-sm font-extrabold text-slate-900 font-mono-code">${fmtNum(tk.peso_neto_pagable, 2)} kg</p>
          </div>
          <div class="p-2.5 rounded-xl bg-white border border-emerald-200">
            <p class="text-[10px] uppercase font-bold text-slate-500">Monto Total Pago</p>
            <p class="text-sm font-extrabold text-emerald-700 font-mono-code">S/ ${fmtNum(tk.monto_pago, 2)}</p>
          </div>
        </div>
        <p class="text-[11px] text-emerald-900">
          Descarte registrado (#${tk.id_descarte}): <strong>${fmtNum(tk.peso_descarte, 2)} kg</strong> — ${escapeHtml(tk.causa)}
        </p>
      </div>`;

    showGlobalAlert({
      error_type: 'SUCCESS',
      badge: 'SP + TRIGGERS EJECUTADOS',
      title: `Ticket de Acopio #${tk.id_ticket} generado exitosamente`,
      message: `Peso Neto Pagable: ${fmtNum(tk.peso_neto_pagable, 2)} kg | Merma: ${fmtNum(tk.porcentaje_descarte, 2)}% | Monto a Pagar: S/ ${fmtNum(tk.monto_pago, 2)}`,
      sql_context: data.sql,
    });
    loadClientKpis();
  } catch (_) {
    // showGlobalAlert ya mostró el error exacto de MySQL (45000 o RBAC)
  }
}

async function loadSemaforoFitosanitario() {
  const grid = document.getElementById('semaforo-cards-grid');
  try {
    const data = await apiFetch('/api/client/semaforo-fitosanitario', {}, { silentAlert: true });
    STATE.semaforoRows = data.rows || [];
    renderSemaforoCards();
  } catch (err) {
    const p = err.payload || {};
    grid.innerHTML = `
      <div class="col-span-full p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
        <strong>Vista restringida para ${escapeHtml(STATE.activeProfile)}:</strong> ${escapeHtml(p.message || err.message)}
      </div>`;
  }
}

function renderSemaforoCards() {
  const grid = document.getElementById('semaforo-cards-grid');
  const filtered = STATE.semaforoRows.filter((r) => {
    const isApto = String(r.estado_liberacion || '').toLowerCase().includes('apto');
    if (STATE.semaforoFilter === 'APTO') return isApto;
    if (STATE.semaforoFilter === 'RESTRINGIDO') return !isApto;
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="col-span-full py-6 text-center text-sm text-slate-400">No hay registros en este estado fitosanitario.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((r) => {
      const isApto = String(r.estado_liberacion || '').toLowerCase().includes('apto');
      return `
      <div class="p-4 rounded-2xl border-2 transition ${
        isApto
          ? 'bg-emerald-50/45 border-emerald-300 hover:border-emerald-400'
          : 'bg-rose-50/50 border-rose-300 hover:border-rose-400'
      }">
        <div class="flex items-center justify-between gap-2 mb-2.5">
          <span class="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-mono-code text-xs font-bold text-slate-800">
            Lote #${escapeHtml(r.id_lote)} · ${escapeHtml(r.codigo_catastral)}
          </span>
          <div class="flex items-center gap-2">
            <span class="${isApto ? 'dot-semaforo-green' : 'dot-semaforo-red'}"></span>
            <span class="text-[11px] font-extrabold uppercase ${isApto ? 'text-emerald-800' : 'text-rose-800'}">
              ${isApto ? 'APTO COSECHA' : 'EN CARENCIA'}
            </span>
          </div>
        </div>
        <h3 class="text-base font-extrabold text-slate-900">${escapeHtml(r.producto)}</h3>
        <p class="text-xs text-slate-600 mt-1">
          Químico aplicado: <strong class="text-slate-900">${escapeHtml(r.producto_quimico)}</strong>
        </p>
        <div class="mt-3 pt-2.5 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span class="text-[10px] uppercase text-slate-500 block font-semibold">Aplicación (${r.periodo_carencia}d)</span>
            <span class="font-mono-code font-bold text-slate-800">${escapeHtml(r.fecha_aplicacion_plaguicida)}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase text-slate-500 block font-semibold">Fecha Liberación</span>
            <span class="font-mono-code font-bold ${isApto ? 'text-emerald-700' : 'text-rose-700'}">${escapeHtml(r.fecha_liberacion_cosecha)}</span>
          </div>
        </div>
      </div>`;
    })
    .join('');
}

async function loadDirectorioProductores() {
  const grid = document.getElementById('productores-cards-grid');
  try {
    const data = await apiFetch('/api/client/productores-parcelas', {}, { silentAlert: true });
    STATE.productoresRows = data.rows || [];
    renderDirectorioProductores();
  } catch (err) {
    const p = err.payload || {};
    grid.innerHTML = `
      <div class="col-span-full p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
        <strong>Acceso restringido en vista_productor_parcela para ${escapeHtml(STATE.activeProfile)}:</strong> ${escapeHtml(p.message || err.message)}
      </div>`;
  }
}

function renderDirectorioProductores() {
  const grid = document.getElementById('productores-cards-grid');
  const q = (document.getElementById('input-search-productores').value || '').trim().toLowerCase();

  const rows = STATE.productoresRows.filter((r) => {
    if (!q) return true;
    return Object.values(r).some((v) => String(v || '').toLowerCase().includes(q));
  });

  if (!rows.length) {
    grid.innerHTML = `<div class="col-span-full py-6 text-center text-sm text-slate-400">No se encontraron productores o parcelas con ese criterio.</div>`;
    return;
  }

  grid.innerHTML = rows
    .map(
      (r) => `
      <div class="acp-card acp-card-hover p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">${escapeHtml(r.nombre_productor)}</h3>
            <p class="text-xs font-mono-code text-slate-500">DNI/RUC: ${escapeHtml(r.dni_ruc)}</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
            ${escapeHtml(r.parcela_asignada)}
          </span>
        </div>

        <div class="flex flex-wrap gap-1.5 text-xs">
          <span class="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
            ${escapeHtml(r.tipo_asociacion)}
          </span>
          <span class="px-2.5 py-0.5 rounded-md bg-emerald-100/70 text-emerald-900 font-mono-code font-bold">
            ${fmtNum(r.area_hectareas, 2)} ha
          </span>
          <span class="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono-code">
            Ubigeo ${escapeHtml(r.ubigeo)}
          </span>
        </div>

        <p class="text-xs text-slate-700 font-medium">
          Sector: <strong>${escapeHtml(r.sector_agricola)}</strong>
        </p>

        <details class="text-xs bg-slate-50 rounded-lg p-2 border border-slate-200">
          <summary class="cursor-pointer font-semibold text-emerald-800">Ver polígono geoespacial WKT</summary>
          <p class="mt-1.5 font-mono-code text-[11px] text-slate-600 break-all">${escapeHtml(r.coordenadas)}</p>
        </details>
      </div>`
    )
    .join('');
}

/* --------------------------------------------------------------------------
   8. MÓDULO 2: VISOR DE ARQUITECTURA, PAN/ZOOM, MERMAID Y DICCIONARIO
   -------------------------------------------------------------------------- */
function createPanZoom(viewportId, initialScale = 0.85) {
  const viewport = document.getElementById(viewportId);
  if (!viewport) return null;
  const stage = viewport.querySelector('.panzoom-stage');
  const scaleLabel = document.getElementById(`${viewportId}-scale`);

  const st = {
    scale: initialScale,
    x: 20,
    y: 16,
    dragging: false,
    startX: 0,
    startY: 0,
  };

  function apply() {
    stage.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.scale})`;
    if (scaleLabel) {
      scaleLabel.textContent = `${Math.round(st.scale * 100)}%`;
    }
  }

  viewport.addEventListener('mousedown', (e) => {
    st.dragging = true;
    st.startX = e.clientX - st.x;
    st.startY = e.clientY - st.y;
  });

  window.addEventListener('mousemove', (e) => {
    if (!st.dragging) return;
    st.x = e.clientX - st.startX;
    st.y = e.clientY - st.startY;
    apply();
  });

  window.addEventListener('mouseup', () => {
    st.dragging = false;
  });

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextScale = Math.min(3.2, Math.max(0.25, st.scale * factor));
      const rect = viewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      st.x = mx - ((mx - st.x) * nextScale) / st.scale;
      st.y = my - ((my - st.y) * nextScale) / st.scale;
      st.scale = nextScale;
      apply();
    },
    { passive: false }
  );

  apply();

  return {
    zoomIn() {
      st.scale = Math.min(3.2, st.scale * 1.18);
      apply();
    },
    zoomOut() {
      st.scale = Math.max(0.25, st.scale / 1.18);
      apply();
    },
    reset() {
      st.scale = initialScale;
      st.x = 20;
      st.y = 16;
      apply();
    },
    fullscreen() {
      if (!document.fullscreenElement) {
        viewport.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    },
  };
}

async function ensureMermaidDiagram(kind) {
  if (STATE.mermaidRendered[kind]) return;
  const stageId = kind === 'logico' ? 'mermaid-logico-stage' : 'mermaid-fisico-stage';
  const stageEl = document.getElementById(stageId);
  const definition = kind === 'logico' ? MERMAID_LOGICO : MERMAID_FISICO;

  if (window.mermaid) {
    try {
      const renderId = `svg_mermaid_${kind}_${Date.now()}`;
      const { svg } = await window.mermaid.render(renderId, definition);
      stageEl.innerHTML = svg;
      STATE.mermaidRendered[kind] = true;
      return;
    } catch (err) {
      stageEl.innerHTML = `<pre class="p-4 bg-white rounded-xl border text-xs font-mono-code">${escapeHtml(definition)}</pre>`;
    }
  } else {
    stageEl.innerHTML = `<pre class="p-4 bg-white rounded-xl border text-xs font-mono-code">${escapeHtml(definition)}</pre>`;
  }
}

function renderPhysicalSpecsCards() {
  const grid = document.getElementById('physical-specs-grid');
  grid.innerHTML = `
    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
      <h4 class="text-sm font-extrabold text-forest-900">Índices Estratégicos B-Tree (11)</h4>
      <ul class="space-y-1 text-xs font-mono-code text-slate-700">
        <li>• idx_certificacion_codigo_catastral (certificacion)</li>
        <li>• idx_lote_codigo_catastral (lote_agricola)</li>
        <li>• idx_lote_producto (lote_agricola)</li>
        <li>• idx_tratamiento_lote (tratamiento_fitosanitario)</li>
        <li>• idx_acta_lote (acta_inspeccion)</li>
        <li>• idx_ticket_lote (ticket_acopio)</li>
        <li>• idx_contenedor_embarque (contenedor_maritimo)</li>
        <li>• idx_pallet_contenedor (pallet)</li>
        <li>• idx_pallet_trazabilidad + UNIQUE (pallet)</li>
        <li>• idx_caja_pallet & idx_caja_ticket (caja)</li>
      </ul>
    </div>

    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
      <h4 class="text-sm font-extrabold text-forest-900">Restricciones de Dominio CHECK</h4>
      <ul class="space-y-1 text-xs font-mono-code text-slate-700">
        <li>• chk_parcela_area: area_hectareas &gt; 0</li>
        <li>• chk_fecha_caducidad: caducidad &gt;= emision</li>
        <li>• chk_lote_rendimiento: rendimiento_estimado &gt; 0</li>
        <li>• chk_fecha_liberacion_cosecha: liberacion &gt;= aplicacion</li>
        <li>• acta_inspeccion_chk_1: Aprobado | Observado | Rechazado</li>
        <li>• chk_porcentaje_descarte: BETWEEN 0 AND 100</li>
        <li>• chk_peso_bruto_tara: peso_bruto &gt;= tara</li>
        <li>• contenedor_maritimo_chk_1: temp BETWEEN -30 AND 30</li>
        <li>• chk_fecha_salida: fecha_salida &gt;= fecha_entrega</li>
      </ul>
    </div>

    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
      <h4 class="text-sm font-extrabold text-forest-900">Objetos Programables y Vistas</h4>
      <ul class="space-y-1 text-xs font-mono-code text-slate-700">
        <li>• <strong>Vistas (3):</strong> vista_productor_parcela, vista_alerta_fitosanitaria, vista_trazabilidad_exportacion</li>
        <li>• <strong>Triggers (4):</strong> trg_calcular_fecha_liberacion, trg_validar_habilitacion_cosecha, trg_calcular_liquidacion_acopio, trg_validar_lote_en_acopio</li>
        <li>• <strong>Funciones (2):</strong> fn_porcentaje_merma, fn_es_lote_apto</li>
        <li>• <strong>SPs (4):</strong> sp_registrar_inspeccion_precosecha, sp_registrar_acopio_completo, sp_generar_pallet_trazable, sp_rastrear_pallet_qr</li>
      </ul>
    </div>`;
}

function renderDataDictionary() {
  const container = document.getElementById('dictionary-accordions');
  const q = (document.getElementById('input-search-dict').value || '').trim().toLowerCase();
  const dom = document.getElementById('select-dict-domain').value;

  const filtered = DATA_DICTIONARY.filter((item) => {
    if (dom !== 'ALL' && item.domain !== dom) return false;
    if (!q) return true;
    if (item.table.toLowerCase().includes(q) || item.note.toLowerCase().includes(q)) return true;
    return item.columns.some((col) => col.some((cell) => cell.toLowerCase().includes(q)));
  });

  if (!filtered.length) {
    container.innerHTML = `<div class="py-8 text-center text-sm text-slate-400">No se encontraron tablas o columnas que coincidan con el filtro.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (t, idx) => `
      <details class="dict-accordion group rounded-2xl border border-slate-200 bg-white overflow-hidden" ${idx < 2 || q ? 'open' : ''}>
        <summary class="cursor-pointer px-4 py-3.5 bg-slate-50 hover:bg-emerald-50/50 flex flex-wrap items-center justify-between gap-2 list-none">
          <div class="flex items-center gap-3">
            <span class="w-7 h-7 rounded-lg bg-forest-900 text-white text-xs font-bold flex items-center justify-center">
              ${t.num}
            </span>
            <div>
              <span class="font-mono-code text-sm font-extrabold text-slate-900">${t.table}</span>
              <span class="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">${t.domainLabel}</span>
              <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(t.note)}</p>
            </div>
          </div>
          <span class="text-xs font-semibold text-emerald-700">${t.columns.length} columnas ▾</span>
        </summary>
        <div class="overflow-x-auto border-t border-slate-200">
          <table class="acp-table">
            <thead>
              <tr>
                <th>Columna</th>
                <th>Tipo de Dato</th>
                <th>Restricciones</th>
                <th>Descripción Funcional</th>
              </tr>
            </thead>
            <tbody>
              ${t.columns
                .map(
                  (c) => `
                <tr>
                  <td class="font-mono-code font-bold text-slate-900">${escapeHtml(c[0])}</td>
                  <td class="font-mono-code text-xs text-emerald-800">${escapeHtml(c[1])}</td>
                  <td><span class="px-2 py-0.5 rounded bg-slate-100 font-mono-code text-[11px] font-semibold text-slate-700">${escapeHtml(c[2])}</span></td>
                  <td>${escapeHtml(c[3])}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </details>`
    )
    .join('');
}

/* --------------------------------------------------------------------------
   9. MÓDULO 3: PANEL TÉCNICO / MODO DBA
   -------------------------------------------------------------------------- */
async function runTestLabCase(caseId) {
  const consoleOut = document.getElementById('lab-console-output');
  const consoleMeta = document.getElementById('lab-console-meta');

  consoleMeta.textContent = `Ejecutando ${caseId} como ${STATE.activeProfile}...`;
  consoleOut.innerHTML = `<p class="text-emerald-300">Enviando transacción al motor MySQL 8.0...</p>`;

  try {
    const data = await apiFetch(`/api/dba/test-lab/${caseId}`, { method: 'POST' });
    consoleMeta.textContent = `OK · Usuario: ${data.db_user} · Tiempo: ${data.elapsed_ms} ms`;

    let tableHtml = '';
    if (data.rows && data.rows.length) {
      const cols = Object.keys(data.rows[0]);
      tableHtml = `
        <div class="overflow-x-auto rounded-xl border border-slate-700 mt-2">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-800 text-emerald-300">
              <tr>${cols.map((c) => `<th class="px-3 py-2 border-b border-slate-700">${escapeHtml(c)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${data.rows
                .map(
                  (r) =>
                    `<tr class="border-b border-slate-800">${cols
                      .map((c) => `<td class="px-3 py-2 text-slate-200">${escapeHtml(r[c])}</td>`)
                      .join('')}</tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`;
    }

    consoleOut.innerHTML = `
      <div class="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 space-y-2">
        <p class="text-emerald-300 font-bold text-sm">✓ ${escapeHtml(data.title)}</p>
        <p class="text-slate-200">${escapeHtml(data.summary)}</p>
        <pre class="p-2.5 rounded-lg bg-black/50 text-emerald-200 overflow-x-auto">${escapeHtml(data.sql)}</pre>
        ${tableHtml}
      </div>`;

    showGlobalAlert({
      error_type: 'SUCCESS',
      badge: `CASO ${caseId.toUpperCase()} EXITOSO`,
      title: data.title,
      message: data.summary,
    });

    // Refrescar datos vivos del cliente tras insertar pruebas
    loadClientKpis();
    loadPalletChips();
    loadSemaforoFitosanitario();
    loadLotesOpciones();
  } catch (err) {
    const p = err.payload || {};
    consoleMeta.textContent = `BLOQUEADO POR MYSQL · Error ${p.errno || ''} (SQLSTATE ${p.sqlstate || ''})`;
    consoleOut.innerHTML = `
      <div class="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/60 space-y-2">
        <p class="text-rose-300 font-bold text-sm">⛔ ${escapeHtml(p.title || 'Operación Bloqueada por Trigger MySQL')}</p>
        <p class="text-white font-bold text-sm">${escapeHtml(p.message || err.message)}</p>
        <p class="text-rose-200/80">Código MySQL: ${escapeHtml(p.errno)} | SQLSTATE: ${escapeHtml(p.sqlstate)} | Usuario: ${escapeHtml(p.db_user)}</p>
        ${p.sql_context ? `<pre class="p-2.5 rounded-lg bg-black/50 text-rose-200 overflow-x-auto">${escapeHtml(p.sql_context)}</pre>` : ''}
      </div>`;
  }
}

async function loadDbaMetadata() {
  const sel = document.getElementById('dba-table-select');
  try {
    const data = await apiFetch('/api/dba/tables', {}, { silentAlert: true });
    STATE.dbaMeta = data;

    const tableOpts = (data.tables || [])
      .map(
        (t) =>
          `<option value="${t.name}">[TABLA] ${t.name} ${
            t.accessible ? `(${t.row_count} filas)` : '🔒 Restringida RBAC'
          }</option>`
      )
      .join('');

    const viewOpts = (data.views || [])
      .map(
        (v) =>
          `<option value="${v.name}">[VISTA] ${v.name} ${
            v.accessible ? `(${v.row_count} filas)` : '🔒 Restringida RBAC'
          }</option>`
      )
      .join('');

    sel.innerHTML = `
      <optgroup label="15 Tablas Base (3FN)">${tableOpts}</optgroup>
      <optgroup label="3 Vistas Operativas">${viewOpts}</optgroup>`;

    if (STATE.currentTableName) {
      sel.value = STATE.currentTableName;
    }
    buildDynamicInsertForm(sel.value);
  } catch (_) {}
}

function buildDynamicInsertForm(tableName) {
  const nameLabel = document.getElementById('dba-insert-table-name');
  const fieldsGrid = document.getElementById('dba-insert-fields');
  const toggleBtn = document.getElementById('btn-toggle-insert-drawer');

  const tableObj = (STATE.dbaMeta.tables || []).find((t) => t.name === tableName);
  if (!tableObj) {
    // Es una vista: deshabilitar INSERT
    toggleBtn.classList.add('hidden');
    document.getElementById('dba-insert-panel').classList.add('hidden');
    return;
  }

  toggleBtn.classList.remove('hidden');
  nameLabel.textContent = tableName;

  const editableCols = (tableObj.columns || []).filter((c) => !c.auto);
  fieldsGrid.innerHTML = editableCols
    .map((c) => {
      const isDate = String(c.type).toLowerCase().includes('date');
      const isNum = /int|decimal|float|double/i.test(c.type);
      const inputType = isDate ? 'date' : isNum ? 'number' : 'text';
      const stepAttr = /decimal/i.test(c.type) ? 'step="0.01"' : '';
      return `
        <div>
          <label class="block text-xs font-bold text-slate-800 mb-1">
            <span class="font-mono-code">${escapeHtml(c.name)}</span>
            ${!c.nullable ? '<span class="text-rose-600">*</span>' : ''}
            <span class="text-[10px] font-mono-code font-normal text-slate-500">(${escapeHtml(c.type)})</span>
          </label>
          <input
            type="${inputType}"
            ${stepAttr}
            name="${escapeHtml(c.name)}"
            data-placeholder="${escapeHtml(c.placeholder || '')}"
            placeholder="${escapeHtml(c.placeholder || (c.nullable ? 'NULL opcional' : 'Requerido'))}"
            ${!c.nullable ? 'required' : ''}
            class="dba-dyn-input w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono-code focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>`;
    })
    .join('');
}

async function querySelectedDbaTable() {
  const sel = document.getElementById('dba-table-select');
  const tableName = sel.value || 'productor';
  STATE.currentTableName = tableName;
  buildDynamicInsertForm(tableName);

  const sqlPreview = document.getElementById('dba-sql-preview');
  const stats = document.getElementById('dba-query-stats');
  const wrap = document.getElementById('dba-table-results-wrap');

  sqlPreview.textContent = `SELECT * FROM \`${tableName}\` LIMIT 200;`;
  wrap.innerHTML = `<div class="p-8 text-center text-sm text-slate-400">Consultando ${escapeHtml(tableName)} en MySQL...</div>`;

  try {
    const data = await apiFetch(`/api/dba/table/${encodeURIComponent(tableName)}`);
    STATE.currentTableRows = data.rows || [];
    STATE.currentTableCols = data.columns || [];
    stats.textContent = `${data.count} filas · ${data.elapsed_ms} ms · ${data.db_user}`;
    renderExplorerRows();
  } catch (err) {
    const p = err.payload || {};
    stats.textContent = `Acceso bloqueado (${p.errno || 'Error'})`;
    wrap.innerHTML = `
      <div class="p-6 bg-amber-50 text-amber-950 text-xs space-y-1">
        <p class="font-extrabold text-sm">🔒 ${escapeHtml(p.title || 'Consulta bloqueada')}</p>
        <p class="font-mono-code">${escapeHtml(p.message || err.message)}</p>
      </div>`;
  }
}

function renderExplorerRows() {
  const wrap = document.getElementById('dba-table-results-wrap');
  const q = (document.getElementById('dba-table-filter').value || '').trim().toLowerCase();

  const rows = STATE.currentTableRows.filter((r) => {
    if (!q) return true;
    return Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q));
  });

  if (!STATE.currentTableCols.length || !rows.length) {
    wrap.innerHTML = `<div class="p-8 text-center text-sm text-slate-400">Sin registros que mostrar.</div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="acp-table">
      <thead>
        <tr>${STATE.currentTableCols.map((c) => `<th class="font-mono-code">${escapeHtml(c)}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r) => `
          <tr>
            ${STATE.currentTableCols
              .map((c) => `<td class="font-mono-code text-xs max-w-xs truncate" title="${escapeHtml(r[c])}">${escapeHtml(r[c] ?? 'NULL')}</td>`)
              .join('')}
          </tr>`
          )
          .join('')}
      </tbody>
    </table>`;
}

async function handleDynamicInsertSubmit(ev) {
  ev.preventDefault();
  const tableName = STATE.currentTableName;
  const inputs = document.querySelectorAll('#dba-insert-fields .dba-dyn-input');
  const values = {};
  inputs.forEach((inp) => {
    values[inp.name] = inp.value;
  });

  try {
    const data = await apiFetch(`/api/dba/table/${encodeURIComponent(tableName)}`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    });
    showGlobalAlert({
      error_type: 'SUCCESS',
      badge: 'INSERT EJECUTADO EN MYSQL',
      title: data.message,
      message: `Usuario: ${data.db_user} (${data.db_role})`,
      sql_context: data.sql,
    });
    document.getElementById('dba-insert-panel').classList.add('hidden');
    await loadDbaMetadata();
    await querySelectedDbaTable();
    loadClientKpis();
  } catch (_) {}
}

async function loadRbacMatrix() {
  const tbody = document.getElementById('rbac-matrix-tbody');
  const grantsEl = document.getElementById('rbac-live-grants');

  try {
    const data = await apiFetch('/api/dba/rbac-matrix', {}, { silentAlert: true });
    const activeRole = data.active_role;

    const rolesOrder = [
      'rol_inspector_campo',
      'rol_operador_balanza',
      'rol_analista_calidad',
      'rol_logistica_expo',
      'rol_admin_bd',
    ];

    const renderPermBadge = (perm) => {
      if (!perm || perm === '—') {
        return `<span class="text-xs text-slate-300 font-mono-code">SIN ACCESO</span>`;
      }
      if (perm.includes('ALL')) {
        return `<span class="px-2 py-0.5 rounded bg-forest-900 text-white font-mono-code text-[11px] font-bold">${escapeHtml(perm)}</span>`;
      }
      if (perm.includes('INSERT')) {
        return `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 font-mono-code text-[11px] font-bold">${escapeHtml(perm)}</span>`;
      }
      if (perm.includes('UPDATE')) {
        return `<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-300 font-mono-code text-[11px] font-bold">${escapeHtml(perm)}</span>`;
      }
      return `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 font-mono-code text-[11px] font-semibold">${escapeHtml(perm)}</span>`;
    };

    tbody.innerHTML = (data.matrix || [])
      .map(
        (row) => `
        <tr>
          <td class="font-mono-code font-bold text-slate-900">${escapeHtml(row.object)}</td>
          <td>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
              row.kind === 'Vista' ? 'bg-indigo-50 text-indigo-800' : 'bg-slate-100 text-slate-700'
            }">${escapeHtml(row.kind)}</span>
          </td>
          ${rolesOrder
            .map(
              (rKey) => `
            <td class="${activeRole === rKey ? 'rbac-active-col' : ''}">
              ${renderPermBadge(row[rKey])}
            </td>`
            )
            .join('')}
        </tr>`
      )
      .join('');

    grantsEl.textContent =
      data.live_grants && data.live_grants.length
        ? data.live_grants.join('\n')
        : 'Sin información SHOW GRANTS disponible para la sesión actual.';
  } catch (_) {}
}

/* --------------------------------------------------------------------------
   10. NAVEGACIÓN DE PESTAÑAS E INICIALIZACIÓN INTEGRAL
   -------------------------------------------------------------------------- */
function switchMainModule(moduleName) {
  STATE.activeModule = moduleName;
  document.querySelectorAll('.main-nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-module') === moduleName);
  });

  ['cliente', 'modelos', 'dba'].forEach((m) => {
    document.getElementById(`module-${m}`).classList.toggle('hidden', m !== moduleName);
  });

  if (moduleName === 'modelos') {
    switchModelSubtab(STATE.activeModelTab);
  } else if (moduleName === 'dba') {
    loadDbaMetadata().then(() => {
      if (STATE.activeDbaTab === 'explorer') querySelectedDbaTable();
    });
    loadRbacMatrix();
  }
}

async function switchModelSubtab(tab) {
  STATE.activeModelTab = tab;
  document.querySelectorAll('#modelos-subtabs .subtab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-model-tab') === tab);
  });

  ['conceptual', 'logico', 'fisico', 'diccionario'].forEach((t) => {
    document.getElementById(`model-pane-${t}`).classList.toggle('hidden', t !== tab);
  });

  if (tab === 'logico') {
    await ensureMermaidDiagram('logico');
    if (!STATE.panZoomControllers['pz-logico']) {
      STATE.panZoomControllers['pz-logico'] = createPanZoom('pz-logico', 0.85);
    }
  } else if (tab === 'fisico') {
    await ensureMermaidDiagram('fisico');
    if (!STATE.panZoomControllers['pz-fisico']) {
      STATE.panZoomControllers['pz-fisico'] = createPanZoom('pz-fisico', 0.85);
    }
  }
}

function switchDbaSubtab(tab) {
  STATE.activeDbaTab = tab;
  document.querySelectorAll('#dba-subtabs .subtab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-dba-tab') === tab);
  });

  ['lab', 'explorer', 'rbac'].forEach((t) => {
    document.getElementById(`dba-pane-${t}`).classList.toggle('hidden', t !== tab);
  });

  if (tab === 'explorer') {
    loadDbaMetadata().then(() => querySelectedDbaTable());
  } else if (tab === 'rbac') {
    loadRbacMatrix();
  }
}

async function refreshAllLiveViews() {
  const connected = await refreshHealth();
  if (!connected) return;

  await Promise.all([
    loadClientKpis(),
    loadPalletChips(),
    loadLotesOpciones(),
    loadSemaforoFitosanitario(),
    loadDirectorioProductores(),
  ]);

  const currentCode = document.getElementById('input-pallet-qr').value;
  if (currentCode) {
    rastrearPallet(currentCode);
  }

  if (STATE.activeModule === 'dba') {
    await loadDbaMetadata();
    if (STATE.activeDbaTab === 'explorer') await querySelectedDbaTable();
    if (STATE.activeDbaTab === 'rbac') await loadRbacMatrix();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar Mermaid
  if (window.mermaid) {
    window.mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        primaryColor: '#ecfdf5',
        primaryTextColor: '#064e3b',
        primaryBorderColor: '#059669',
        lineColor: '#047857',
        secondaryColor: '#f8fafc',
        tertiaryColor: '#ffffff',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      },
      er: {
        useMaxWidth: false,
        layoutDirection: 'TB',
      },
    });
  }

  // Inicializar Pan/Zoom del Modelo Conceptual y Diccionario
  STATE.panZoomControllers['pz-conceptual'] = createPanZoom('pz-conceptual', 0.72);
  renderPhysicalSpecsCards();
  renderDataDictionary();

  // Botones de control Pan/Zoom
  document.querySelectorAll('[data-pz-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-pz-target');
      const action = btn.getAttribute('data-pz-action');
      const ctrl = STATE.panZoomControllers[target];
      if (!ctrl) return;
      if (action === 'in') ctrl.zoomIn();
      if (action === 'out') ctrl.zoomOut();
      if (action === 'reset') ctrl.reset();
      if (action === 'fullscreen') ctrl.fullscreen();
    });
  });

  // Navegación principal
  document.querySelectorAll('.main-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchMainModule(btn.getAttribute('data-module')));
  });

  // Sub-pestañas Arquitectura
  document.querySelectorAll('#modelos-subtabs .subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchModelSubtab(btn.getAttribute('data-model-tab')));
  });

  // Sub-pestañas DBA
  document.querySelectorAll('#dba-subtabs .subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchDbaSubtab(btn.getAttribute('data-dba-tab')));
  });

  // Cerrar alerta global
  document.getElementById('btn-close-alert').addEventListener('click', hideGlobalAlert);

  // Cambio de usuario RBAC en la barra superior
  const profileSelect = document.getElementById('rbac-profile-select');
  profileSelect.addEventListener('change', async () => {
    STATE.activeProfile = profileSelect.value;
    hideGlobalAlert();
    await refreshAllLiveViews();
  });

  // Clic en cabeceras de la Matriz RBAC para cambiar de perfil rápido
  document.querySelectorAll('[data-switch-profile]').forEach((th) => {
    th.addEventListener('click', async () => {
      const prof = th.getAttribute('data-switch-profile');
      profileSelect.value = prof;
      STATE.activeProfile = prof;
      hideGlobalAlert();
      await refreshAllLiveViews();
    });
  });

  // Botón refrescar global
  document.getElementById('btn-refresh-all').addEventListener('click', refreshAllLiveViews);

  // Rastreador de Pallet QR
  document.getElementById('form-rastrear-pallet').addEventListener('submit', (e) => {
    e.preventDefault();
    rastrearPallet(document.getElementById('input-pallet-qr').value);
  });

  // Formulario de Acopio
  document.getElementById('form-acopio').addEventListener('submit', handleAcopioSubmit);

  // Filtros Semáforo Fitosanitario
  document.querySelectorAll('#semaforo-filters .subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#semaforo-filters .subtab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.semaforoFilter = btn.getAttribute('data-sem-filter');
      renderSemaforoCards();
    });
  });

  // Buscador en vivo Productores
  document.getElementById('input-search-productores').addEventListener('input', renderDirectorioProductores);

  // Filtros Diccionario de Datos
  document.getElementById('input-search-dict').addEventListener('input', renderDataDictionary);
  document.getElementById('select-dict-domain').addEventListener('change', renderDataDictionary);
  document.getElementById('btn-dict-expand-all').addEventListener('click', () => {
    document.querySelectorAll('.dict-accordion').forEach((d) => d.setAttribute('open', 'open'));
  });
  document.getElementById('btn-dict-collapse-all').addEventListener('click', () => {
    document.querySelectorAll('.dict-accordion').forEach((d) => d.removeAttribute('open'));
  });

  // Botones Laboratorio de Pruebas DBA
  document.querySelectorAll('.btn-run-lab').forEach((btn) => {
    btn.addEventListener('click', () => runTestLabCase(btn.getAttribute('data-lab-case')));
  });

  document.getElementById('btn-reset-demo').addEventListener('click', () => runTestLabCase('reset_demo'));

  // Sincronizar Scripts SQL (objetos_programacion.sql + usuarios_y_seguridad.sql)
  document.getElementById('btn-sync-sql').addEventListener('click', async () => {
    try {
      const data = await apiFetch('/api/dba/bootstrap-sql', {
        method: 'POST',
        body: JSON.stringify({ load_dump: false, load_objects: true, load_security: true }),
      });
      showGlobalAlert({
        error_type: 'SUCCESS',
        badge: 'SCRIPTS SINCRONIZADOS',
        title: data.message,
        message: `Archivos aplicados: ${(data.executed_files || []).join(', ')}`,
      });
      await refreshAllLiveViews();
    } catch (_) {}
  });

  // Explorador de Tablas DBA
  document.getElementById('dba-table-select').addEventListener('change', querySelectedDbaTable);
  document.getElementById('btn-dba-reload-table').addEventListener('click', querySelectedDbaTable);
  document.getElementById('dba-table-filter').addEventListener('input', renderExplorerRows);

  document.getElementById('btn-toggle-insert-drawer').addEventListener('click', () => {
    document.getElementById('dba-insert-panel').classList.toggle('hidden');
  });
  document.getElementById('btn-cancel-insert').addEventListener('click', () => {
    document.getElementById('dba-insert-panel').classList.add('hidden');
  });
  document.getElementById('btn-autofill-insert').addEventListener('click', () => {
    document.querySelectorAll('#dba-insert-fields .dba-dyn-input').forEach((inp) => {
      const ph = inp.getAttribute('data-placeholder');
      if (ph) inp.value = ph;
    });
  });
  document.getElementById('form-dba-dynamic-insert').addEventListener('submit', handleDynamicInsertSubmit);

  // Carga inicial al abrir http://localhost:8000
  refreshAllLiveViews();
});
