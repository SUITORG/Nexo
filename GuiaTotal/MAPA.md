# MAPA.md — Árbol vivo de la Guía Total

> **Para qué sirve:** mapa visual de cómo se invoca cada cosa de esta guía, qué lee, qué crea/actualiza, qué skills llama y qué corre en paralelo. **Se actualiza en cada pasada de `guia-total`** — no se reescribe desde cero.
> **Leyenda:** `📁 lee archivo` · `⚡ llama skill` · `✍️ crea archivo` · `🔄 actualiza archivo` · `❓ pregunta` · `∥ paralelo`
> **Regenerar/actualizar:** cualquier pasada de `/guia-total`; si el flujo ejecutado difiere de este mapa, corrige solo ese nodo.
> **Versión visual:** [`MAPA_VISUAL.html`](MAPA_VISUAL.html) — **diagrama de flujo HTML autocontenido**: burbujas con iconos y colores, globos (gates), líneas sólidas/curvas/punteadas animadas, chips §X. Abrir en navegador · validar sync con `node scripts/check-map-visual.js`.

---

## ═══ APERTURA DE TODA TAREA (descubrimiento + parametros — nodos comunes) ═══

```text
└── ⚡ descubrimiento  [antes de escribir/modificar/eliminar código o analizar una idea]
    ├── 📁 lee .suit/config/switches.yaml   (skill ⚡ parametros: decision_libre · nivel_preguntas · modo_descubrimiento)
    ├── 1. clasifica la solicitud (idea/cambio/bugfix/refactor/integración/automatización/datos/reportes)
    ├── 2. ❓ diagnóstico de 10 capacidades (config · archivos · filtros · cruce · reportes · dashboard ·
    │       respaldos · idempotencia · validación · seguridad) — ≤3 preguntas;
    │       decision_libre=true → 0 preguntas, supuestos documentados
    ├── 3. ⚡ micro-skills internas (solo las relevantes: configuración · archivos · filtros · cruce ·
    │       reportes · dashboard · respaldo · reprocesamiento · calidad)
    ├── 4. principio 20/80 — mínima solución verificable
    ├── 5. ✍️ entregable de 11 puntos → aprobación → recién entonces el flujo que toque
    │       (§1 idea · §4 construcción · §6 mantenimiento) → ↪ CIERRE
    ├── 🔄 nace un switch nuevo → ✍️ .suit/config/switches.yaml (skill parametros: cambiar switch ≠ código)
    └── 🔎 módulo/función nuevo → checklist "Recomendación de arranque" (skill parametros:
            constantes · rangos min/max · rutas · formatos fecha/hora · banderas · montos
            → `<modulo>/config.yaml` o switches.yaml según alcance)
```

---

## ═══ CIERRE DE TODA PASADA (nodo común — aplica a cualquier sección) ═══

> **Regla de oro:** sin evidencia no hay cierre. Evidencia válida = comando con OK · archivo leído/inspeccionado · captura · **bloqueo con nombre y causa**. Estado explícito en cada cierre: `✅ Cumplido` (con evidencia) · `❓ Te necesito` (falta UNA decisión tuya) · `⛔ Detenido` (límite de seguridad o permiso — no se rodea por otra vía). Mismo bloqueo 3 turnos seguidos → `⛔ Detenido` + fila PENDIENTES.

```text
└── ⚡ guia-total  [al terminar CUALQUIER pasada]
    ├── ✅ estado: Cumplido / ❓ Te necesito / ⛔ Detenido  (+ evidencia o bloqueo con causa)
    ├── ✍️ GuiaTotal/PENDIENTES.md   [todo lo que quedó abierto; filas nunca se borran → se tachan con fecha]
    ├── 🔄 GuiaTotal/MAPA.md         [solo si el flujo ejecutado DIFIERE del mapa (gatillo/skill/ramal nuevo)
    │                                 → corrige solo ese nodo; jamás reescribe el mapa completo]
    ├── 📊 GuiaTotal/MAPA_VISUAL.html  [si cambió la sección §X → node scripts/gen-mapa-info.js
    │                                    (regenera el drawer INFO desde MAPA.md — fuente única;
    │                                     si cambió el layout → actualiza su burbuja chip §X / data-sec)
    │                                    → node scripts/check-map-visual.js — debe dar OK]
    ├── 📇 .suit/memory/INDEX.md       [si se creó/modificó un ADR o entrada en memory/ →
    │                                    ⚡ node scripts/generate-adr-index.js (warnings = IDs duplicados/status]
    └── 📋 ≤3 líneas de cierre: qué se hizo · dónde quedó · próximo paso
```

---

## ═══ 1. IDEA / VALIDACIÓN ═══

**Triggers:** "proyecto nuevo", "tengo una idea", "¿vale la pena?", "investiga este nicho", "evaluar proyecto", "validar idea", "proyecto(s)" (soft-trigger: cualquier mención de proyecto(s) → priority 3 en routing, los intents específicos ganan), "documentar proyecto", "tengo un proyecto", `/guia-total [ruta]`

```text
└── ⚡ guia-total [ruta]
    ├── 📄 lee GuiaTotal/GUIA.md
    ├── ❓ "¿convive con Google Sheets / Config_Empresas?"
    │   ├── sí → 📁 lee Config_Empresas (Brief logo_url, db_engine, flags usa_*/modo)
    │   └── no → (ramal Sheets omitido por completo)
    ├── ⚡ analista-proy                    [si Analista_Proy.md no existe]
    │   └── ∥ 4 pilares de búsquedas web en paralelo → ✍️ Analista_Proy.md
    ├── ⚡ sintesis-proyecto                [si docs/SINTESIS_PROYECTO.md no existe]
    │   └── lee Analista_Proy.md → ✍️ <Proyecto>/docs/SINTESIS_PROYECTO.md (síntesis ejecutiva para el prototipo)
    ├── ✍️ crea <Proyecto>/docs/TAXONOMIA.md  (3 campos: Industria · Nicho · Especialización — match al catálogo)
    ├── ⚡ panel-juzgador                   [tras analista-proy; recomendación, no bloquea]
    │   ├── ✍️ persiste <Proyecto>/proposal.md (si la propuesta viene del chat, va a disco siempre)
    │   ├── ∥ agentes: mercado ∥ técnico ∥ riesgo ∥ financiero
    │   └── → ⚡ juez (serial) → ✍️ veredicto + condiciones
    ├── ✍️ crea GuiaTotal/registro/<proyecto>.yaml  (si falta)
    ├── ⚡ micro-app-saas                  [gate de forma + cobro; NO APTO si no hay ruta de cobro]
    │   ├── forma: micro-app · micro-saas · web-app · landing-leads · herramienta-interna · multi-tenant-gs
    │   ├── cobro: pago único · suscripción · por uso · setup+mes · licencia/white-label · ahorro interno
    │   └── ✍️ bloque `producto:` en la tarjeta + <Proyecto>/docs/FORMATO.md
    ├── ⚡ ideas-saas                     [pipeline por-corrida: idea → SaaS terminado]
    │   ├── 3 ideas 80/20 → panel-juzgador por idea (gate 7.5)
    │   ├── VERIFICADAS (default): analista-proy → sintesis → RE-JUEZ con evidencia (si cae <7.5 se para)
    │   ├── ganadora >= 7.5 → scaffold → promoción Suit<NombrePascal>/ (Express + python/ + 5 manuales) [ADR-048]
    │   ├── 4G go-to-market: BRIEF plantilla · landing+leads plantilla RUCP · activos Google Flow [ADR-051]
    │   ├── 4P producto terminado: CRUD /app + login PIN signup+recover + alertas + respaldo + favicon + 2 bats [ADR-054]
    │   │   (plantilla referencia: SuitContractRenew/ — fase_producto: 7 en tarjeta)
    │   └── <7.5 → solo informe SuitIdeasSaaS/<fecha>-evaluacion.md
    │   [monitoreo: estado.json vivo → panel web 8099 (abrir-panel.bat); /panel ejecuta órdenes encoladas]
    └── ↪ CIERRE DE TODA PASADA (sección superior: PENDIENTES + MAPA + 3 líneas)
```

## ═══ 1.5. ALTA DE EMPRESA (empresa-registro) ═══

**Skill canónica** · **Inicio de la cadena**: → `clusters-seo` → `paginas-seo`
**Triggers:** "empresa-registro", "alta de empresa", "modifica empresa", "actualiza empresa", "edita empresa", "registro id_empresa", "crea estructura drive", "llena config empresas", "registro semiautomatico", "nueva empresa en sheets", "onboardear empresa"

```text
└── ⚡ empresa-registro <ID>
    ├── 📁 GAS getAll → fila en Config_Empresas (si no existe → pedir alta, no inventar)
    ├── 📄 lee GuiaTotal/TAXONOMIA.md → clasifica giro (∥ ⚡ analista-proy si pide análisis)
    ├── ⚡ GAS ensureCteFolders → ✍️ Drive cte<id>/ (ídem, reutiliza si existe)
    ├── 📁 foto libre del giro → ⚡ GAS generateAsset fotoagente
    │   → ✍️ cte<id>/fotoagente.jpg en RAÍZ + share ANYONE
    ├── ⚡ landing-page-copywriter → slogan (sobreescribe) + mensaje1 + mensaje2
    ├── ⚡ guia-total identidad → ✍️ GuiaTotal/registro/<id>/IDENTIDAD_CORPORATIVA.md
    ├── ✍️ GAS updateRow → campos en Sheets (10 columnas)
    ├── ⚡ GAS syncToSupabase → espejo (fallback MCP si SUPABASE_KEY ausente → PENDIENTES)
    ├── ✍️ tarjeta GuiaTotal/registro/<id>.yaml
    ├── ⛓️ CADENA (tras alta confirmada): ⚡ clusters-seo <ID>  [vista previa → tu aprobación]
    │                                     → ⚡ paginas-seo <ID>  [mapa → tu aprobación]
    └── ↪ CIERRE DE TODA PASADA

[ MODO MODIFICACIÓN: datos clave (giro/servicios/cobertura) → updateRow + sync →
  ofrece regenerar ⚡ clusters-seo (→ paginas-seo) · datos no clave (tel/color/correo) →
  updateRow + sync → refresca wa/hex/mail en Config_SEO vía updateRow×id_cluster ]
[ Fase 2 opcional: brief-engine + lapvtfu — solo con instrucciones del usuario ]
```

## ═══ 1.6. CLÚSTERES SEO (clusters-seo) ═══

**Skill canónica** · **Depende de** `empresa-registro` (dispara tras ALTA o modificación de datos clave)
**Triggers:** "clústeres seo", "clusters seo", "genera clústeres", "9 clústeres", "seo geo", "aeo", "páginas temáticas seo"

```text
└── ⚡ clusters-seo <ID>
    ├── F1 📁 lee Config_Empresas[<ID>] ∥ Config_SEO existentes (dedupe por INTENCIÓN,
    │        legacy SEO-001/C1 intocado) ∥ Config_Paginas.id_cluster (54 ligas)
    ├── F2 ✍️ propuesta ≤9 clústeres → vista previa Markdown
    │        (intenciones: principal, segmento×2, problema, complementaria,
    │         comparación, post-venta, geo×2 — fusiona duplicados)
    ├── F3 ❓ preguntas solo si <95% certeza
    └── F4 [SOLO con aprobación]
        ├── 📁 foto libre → ⚡ GAS subirImagenCte → ✍️ cte<id>/imagenurl-{id_cluster}.jpg
        │        (share ANYONE; si falla → PENDIENTE_IMAGEN)
        ├── ✍️ GAS appendRows → Config_SEO (10 columnas, Sheets maestro)
        ├── ⚡ GAS syncToSupabase → espejo  [PK (id_empresa,id_cluster) = upsert idempotente]
        ├── 📋 checklist 10 puntos
        ├── ⛓️ CADENA: tras escritura confirmada → ofrécele ⚡ paginas-seo <ID>
        └── ↪ CIERRE DE TODA PASADA

[modificación no clave de empresa → refresca wa/hex/mail en filas existentes vía updateRow×id_cluster]
[solo EvaSol indexa — demos se generan igual con noindex (plan-seo)]
```

## ═══ 1.7. PÁGINAS SEO (paginas-seo) ═══

**Skill canónica** · **Cadena**: `empresa-registro` → `clusters-seo` → **`paginas-seo`** (o por separado)
**Triggers:** "páginas seo", "genera las páginas", "config paginas", "contenido de páginas", "páginas del clúster", "alimenta las páginas"

```text
└── ⚡ paginas-seo <ID>
    ├── F1 📁 Config_Empresas ∥ Config_SEO (clústeres=hub) ∥ Config_Paginas existentes
    │        reporta basura sin tocarla (huérfanas, dups, JSON roto, bloques[] legacy)
    ├── F2 ✍️ mapa editorial por clúster → ❓ gate 1 (aprobación humana)
    ├── F3 ✍️ redacción por página →3 campos JSON (patrón real):
    │        meta_json {title, description, keywords[ARRAY]} ·
    │        schema_json Service (columna + anidado en contenido_json) ·
    │        contenido_json PLANO {titulo, subtitulo, p_intro, texto,
    │        preguntas_frecuentes[], imagen_url heredado del clúster}
    │        ruta = #{id_pagina} (hash) · 300-500 palabras · copy conservador
    ├── F4 ✍️ validación (3 JSON parsean, dups, claims) → ❓ gate 2 (aprobación final)
    └── F5 [aprobado]
        ├── ✍️ GAS appendRows → Config_Paginas (6 columnas, GS maestro)
        ├── ⚡ syncToSupabase → espejo  [actualizaciones: solo modo "actualiza"]
        └── ↪ CIERRE DE TODA PASADA
```

**Ejemplo real (piloto):** `HMP` — 2026-09-28:5 clústeres +5 fotos Drive +5 páginas (validación F4 = 5/0/0,310-325 palabras, FAQ×4) · PKs creados en `Config_SEO` y `Config_Paginas` = sync idempotente · ruta preview `index.html?co=HMP#que-hacemos`.

## ═══ 1.8. MÁSCARA EMPRESA (empresa-mascara) ═══

**Skill canónica** · **Entrada de la cadena**: rellena SOLO los campos obligatorios de `Config_Empresas` (sin editar GS a mano) y desde ahí ordena la cadena por switches
**Triggers:** "máscara", "mascara empresa", "llenar máscara", "form empresa", "nueva máscara", "máscara auto total"

```text
└── ⚡ empresa-mascara <ID>
    ├── 🌐 UI local: mascara.html → http://localhost:3001/mascara.html (server estático)
    │        form A+B(lectura)+C(switches)+D · Guardar=updateRow · Sync=espejo ·
    │        "Copiar orden" → pega la orden en el chat (incluye tus switches)
    ├── F0 📄 GuiaTotal/plantillas/MASCARA_CONFIG_EMPRESAS.yaml
    │        → crea/lee GuiaTotal/registro/<id>/MASCARA.yaml
    │        bloques: A obligatorios · B generados · C switches · D toggles
    ├── [1/N] ✅ valida A + C — faltantes de A → pregunta (≤3, nunca inventar)
    │        "auto total <ID>" → todos los switches a auto
    ├── [2/N] ✍️ escribe Config_Empresas (SOLO A + D) → updateRow | appendRows (alta)
    ├── [3/N] ⚡ syncToSupabase → 📁 verifica espejo
    ├── [4..N] ▶ CADENA por switches (cada eslabón con su barra de avance):
    │        empresa_registro → ⚡ empresa-registro (drive+foto+copy+identidad)
    │        clusters → ⚡ clusters-seo · paginas → ⚡ paginas-seo
    │        brief → ⚡ brief-engine · activos → ⚡ lapvtfu
    │        auto = sin preguntar · preguntar (default) = preview + [s/n] · skip = no toca
    └── ✔ 100% ▓▓▓▓ → ✍️ tarjeta → ↪ CIERRE DE TODA PASADA

[switches solo en YAML — sin columnas nuevas · nunca DELETE ·
 alta=skip + fila ausente → solo avisar · barra: [▓▓░░] 30% · paso 2/7 — texto]
```

**Ejemplo vivo:** `GuiaTotal/registro/hmp/MASCARA.yaml` — bloques A/B/D con datos reales; C: `clusters`/`paginas` = skip (hechos), `brief`/`activos` = preguntar (pendientes).

## ═══ 1.9. MANUAL DE OPERACIÓN (suitorg-operacion) ═══

**Triggers:** "manual de operación", "manual operacion suitorg", "cómo configuro empresas", "como se configuran las empresas", "operar empresas"
**Archivo:** `GuiaTotal/MANUAL_OPERACION.md` (solo Config_Empresas — sin subproyectos)

```text
└── 📖 lee/actualiza GuiaTotal/MANUAL_OPERACION.md
    ├── 10 secciones: datos (maestro/espejo) · ciclo de vida · 3 formas de editar ·
    │   campos 57 por bloques (tipo_negocio = "giro,flag" → parte1 = taxonomía) ·
    │   Taxonomía y Brief · cadena con switches · modificación clave/no clave ·
    │   accesos RBAC · problemas conocidos · checklist alta
    ├── ⚖️ regla clave (§5 del manual): brief → segmentos 1 `industria` y 2 `nicho`
    │   con VALOR REAL → jamás se borran · vacíos/[PENDIENTE] → rellena con taxonomía
    │   detectada (Analista/docs-TAXONOMIA → fallback tipo_negocio.split(',')[0] al catálogo)
    └── 🔄 refresco: con cada pasada de guia-total/ciclo que toque configuración (§6)
```

## ═══ 1.10. BRIEF Y ACTIVOS (brief-engine + lapvtfu) ═══

**Eslabones de la cadena §1.8** (switches `brief` y `activos`) — también invocables sueltos.
**Triggers:** "genera el brief", "brief de la empresa", "activos", "lapvtfu", "7 activos", "logo y fotos"

```text
├── ⚡ brief-engine <ID>              → Brief 21 segmentos (semas A/B/C) en Config_Empresas.logo_url
│    ├── lee catálogos Supabase (industrias/nichos) + registro del tenant [solo lectura]
│    ├── llena/actualiza segmentos be-001..be-021 (industria, nicho, dolor, PBP, PM, objeciones…)
│    ├── ⚖️ seg1 `industria` y seg2 `nicho` con VALOR REAL → jamás se sobreescriben
│    └── vector `brief.parse` → logo_url · espejo Supabase
└── ⚡ lapvtfu <ID>                   → 7 activos en Drive cte<id>/ (raíz, nombres *01)
     ├── slots: los 7 del checklist LAPVTFU (segmento 10 del Brief)
     ├── MODO GENERACIÓN v1.2 (switch activos auto|preguntar): Fotos (Flow→ComfyUI→Gemini, hasta 6)
     │    + Videos (Flow→ComfyUI+FFmpeg→ViRe, 1-3 clips 9:16) + Testimonios (solo DEMO, marcados)
     │    Foto personal (slot 3) JAMÁS se genera · idempotente (existing = skip)
     ├── 📁 raíz cte<id>/ + share ANYONE · idempotente
     └── ✔ 7/7 slots → segmento 10 del Brief deja de estar [PENDIENTE]
```

[brief sin id_empresa → plantilla local GuiaTotal/plantillas/brief-cliente.md (productos Suit*, ADR-051) ·
 activos de producto propio → generate-asset.cjs del clone Flow · texto]

## ═══ 2. TAXONOMÍA ═══

**Triggers:** "taxonomía", "industrias y nichos", "actualiza taxonomía", `/guia-total taxonomia`

```text
└── ⚡ guia-total taxonomia
    ├── ∥ 📁 lee Supabase: industrias (22) ∥ nichos (85)
    ├── ✍️ crea/actualiza GuiaTotal/TAXONOMIA.md
    └── si falta un dato → 📁 INSERT en Supabase + ✍️ anota "insertado: fecha" en TAXONOMIA.md
```

## ═══ 3. IDENTIDAD CORPORATIVA ═══

**Triggers:** "misión y visión", "valores e impacto", "políticas de la empresa", "identidad corporativa", "página nosotros", `/guia-total identidad [ruta]`
**Requiere:** `Analista_Proy.md` (si no, corre antes el flujo IDEA)

```text
└── ⚡ guia-total identidad [ruta]
    ├── 📄 lee GuiaTotal/prompts/IDENTIDAD_CORPORATIVA.md  (motor: 8 secciones, no inventar, [PENDIENTE DE VALIDAR])
    ├── 📄 lee Analista_Proy.md + registro/<proyecto>.yaml
    ├── si convive_sheets: ∥ 📁 lee Config_Empresas (tono, industria)
    │   └── ⚡ brief-engine → 📁 catálogos Supabase   [solo si hay id_empresa; solo lectura]
    └── ✍️ crea/actualiza <Proyecto>/docs/IDENTIDAD_CORPORATIVA.md
```

## ═══ 4. CONSTRUCCIÓN ═══

**Triggers:** "arranca la construcción", "crea el contrato", "empezar a programar"

```text
└── ⚡ guia-total [ruta]
    ├── ⚡ viabilidad-operativa + ⚡ calidad-minima + ⚡ durabilidad + ⚡ micro-app-saas   [4 gates de pre-diseño, solo si es diseño nuevo → veredictos → requisitos al CONTRATO]
    ├── ⚡ ciclo (F0) → ✍️ CONTRATO.md   [si falta; usa Analista_Proy.md como insumo]
    ├── ⚡ ciclo (F1→F7) — serial: code → validación → commit por fase
    ├── ⚡ suit-calidad → sello de seguridad/calidad (verificación rápida si está vigente)
    ├── 🔄 node scripts/generate-index.js → 🔄 INDEX_FUNCIONES.md  [si cambian funciones]
    └── ∥ paralelo (independientes, si faltan):
        ├── ✍️ <Proyecto>/docs/CHECKLIST-LANZAMIENTO.md
        ├── ✍️ <Proyecto>/docs/MANUAL_*.md  (los 4)
        ├── ✍️ <Proyecto>/docs/PROMPT_ORIGEN.md  (desde plantilla)
        └── ⚡ auditoria  [si se pide docs de arquitectura → ✍️ <Proyecto>/docs/05-*, 06-*… según umbrales 25%/84%]
```

## ═══ 5. MANUALES ═══

**Triggers:** "crea los manuales", "manual del cliente", "manual del proveedor", "manual técnico", "manual de pruebas", "actualiza manuales", `/guia-total manuales [ruta]`
**Nota:** el **manual de operación de SuitOrg** (solo Config_Empresas) no es de proyecto — vive en §1.9 → `GuiaTotal/MANUAL_OPERACION.md`.

```text
└── ⚡ guia-total manuales [ruta]
    ├── 📁 lee <Proyecto>/ (código, README) + docs/ (CONTRATO.md, manuales)
    ├── 📄 lee GuiaTotal/templates/MANUAL_*.md
    ├── ∥ creación de los 5 base en paralelo (independientes):
    │   ├── ✍️ MANUAL_CLIENTE.md    frontend — quien solicita el servicio
    │   ├── ✍️ MANUAL_PROVEEDOR.md  frontend — quien presta el servicio
    │   ├── ✍️ MANUAL_TECNICO.md    backend — mantenimiento; incluye tabla "Resumen en corto" + requisitos de equipo
    │   ├── ✍️ MANUAL_PRUEBAS.md    modo test/dev — E2E sin dependencias reales
    │   └── ✍️ MANUAL_VENTAS.md     pitch, ICP, precios, objeciones, script
    ├── ➕ si el proyecto vende a clientes (tarjeta frontend.public: true):
    │   ├── ✍️ DEMO.md            guión de demo 5-10 min (dolor → vivo → número → siguiente paso)
    │   └── ✍️ INSTALACION.md     máquina nueva: requisitos, 4 pasos, checklist, actualizar/desinstalar
    ├── ⚡ procesos-visual → ✍️ docs/procesos/PROCESO_<ROL>.html  (mapa de flujo por rol, HTML+CSS autónomo desde el manual)
    └── actualización: serial — compara "Última actualización" vs git log de archivos UI/backend
                        → solo reescribe los manuales desactualizados
```

## ═══ 6. MANTENIMIENTO ═══

**Triggers:** "mejoras", "mejoras de proyecto X", "mejoras de X", "mantenimiento", "arregla", "refactorizar", "optimizar", "limpiar código", "brief incompleto", "taxonomía del brief" (→ ciclo directo, ya mapeado en routing.yaml), "modo de prueba local", "modo prueba", "qa.bat", "flujo-dev"

```text
└── ⚡ ciclo (F1-F7)
    ├── ⚡ suit-calidad → sello (verificación rápida si está vigente)
    ├── 🔄 CONTRATO.md / VALIDACION.md / CORRECCIONES.md
    ├── 📋 ⚡ pantalla-limpia  [si hay pantallas nuevas o "no se entiende/amontonado" →
    │        auditoría solo lectura (inventario → fichas → QUITAR/MOVER/RENOMBRAR → Pareto A/M/R)
    │        → ✍️ Veredicto-Pantallas-<Proyecto>.md + Pendientes.md
    │        → hallazgos → GuiaTotal/PENDIENTES.md o fixes directos en F1-F7]
    ├── 📄 si existe <Proyecto>/MEJORAS_<PROYECTO>.md (salida de §9 auditoria)
    │      → es el backlog de la pasada: lee los puntos pendientes,
    │        ejecútalos por fase → táchalos en GuiaTotal/PENDIENTES.md
    │        → actualiza registro/<proyecto>.yaml (proximo_paso)
    ├── ⚖️ brief de empresas: si seg1 `industria` / seg2 `nicho` están vacíos o [PENDIENTE]
    │      → poblar desde taxonomía (Analista/docs-TAXONOMIA → fallback tipo_negocio.split(',')[0]
    │        al catálogo) · con VALOR REAL → jamás sobreescribir  [MANUAL_OPERACION §5]
    ├── 📖 si cambió configuración de empresas → refrescar GuiaTotal/MANUAL_OPERACION.md
    ├── 🔬 QA local (SuitServiHogar): ⚡ modo-prueba → qa.bat (3 ventanas cliente/técnico/admin,
    │      mocks Stripe/fixer, candado PROD + badge MODO PRUEBA) + e2e flujo-dev
    └── si hay MANUAL_*.md + cambios UI/backend → ⚡ guia-total manuales  [refresco sugerido]
```

## ═══ 7. PROMPT ORIGEN ═══

**Triggers:** "actualiza el prompt origen", "prompt origen", `/guia-total origen [ruta]`

```text
└── ⚡ guia-total origen [ruta]
    ├── 📄 lee <Proyecto>/docs/PROMPT_ORIGEN.md  [si falta → ✍️ crea desde plantilla con cabecera]
    ├── 📄 lee GuiaTotal/prompts/PROMPT_ORIGEN.md + GUIA.md + registro/<proyecto>.yaml
    └── 🔄 actualiza <Proyecto>/docs/PROMPT_ORIGEN.md   [la plantilla solo cambia con la metodología]
```

## ═══ 8. ÍNDICE DE FUNCIONES ═══

**Triggers:** "refresca el índice", "indexa funciones"

```text
└── ⚡ node scripts/generate-index.js → 🔄 INDEX_FUNCIONES.md
```

## ═══ 9. AUDITORÍA DE ARQUITECTURA ═══

**Skill:** `auditoria` (`.agents/skills/auditoria/SKILL.md` · routing priority 26)
**Triggers:** "realiza auditoría", "auditoría", "auditoria", "audita arquitectura", "audita el sistema", "documenta el sistema", "diagrama c4", "crea el c4", "inventario del sistema", "brechas de arquitectura", "qué le falta al proyecto"

**Dónde entra (3 puertas):**
1. **Directa** — el usuario la invoca (cualquier momento, cualquier proyecto existente).
2. **Desde `guia-total`** — en etapa CONSTRUCCIÓN (nodo 4) para generar docs faltantes al nacer el proyecto.
3. **Desde el usuario vía guía** — cuando pide "qué le falta al proyecto" sin pasar por la guía.

```text
└── ⚡ auditoria [ruta]
    ├── 📄 lee guion: .agents/skills/auditoria/SKILL.md
    ├── Fase 0:   ✍️ Encargo (objetivo, alcance, riesgos) — reporte, no archivos
    ├── Fase 0.5: 📁 relee docs/ existentes, ADRs (.suit/memory/decisions), tarjeta,
    │             INDEX_FUNCIONES, git log   [no arranca de cero]
    ├── Fase 1:   📁 inspecciona código/config/esquema/CI → tabla de hallazgos con evidencia
    ├── 🔤 mojibake (Fase 1): node .agents/skills/mojibake/mojibake.js <alcance> → reporta/repair
    │             acentos rotos (UTF-8 leído como ANSI); también lo corre §6 ciclo Fase 3 (validación)
    ├── Umbrales de escritura:
    │   ├── < 25%  → solo reporte (sin tocar archivos)
    │   ├── ≥ 25%  → ✍️ crea <Proyecto>/docs/05-*,06-*,08-*,09-*,10-*… faltantes (PROBABLE)
    │   └── ≥ 84%  → 🔄 completa/actualiza docs existentes a VERIFICADO (sin preguntar)
    ├── 🔄 migra docs dispersos del proyecto → <Proyecto>/docs/  (git mv, sin referencias rotas)
    ├── ADR nuevo → ⚡ /suit-memory → ✍️ .suit/memory/decisions/ADR-NNN-*.md
    ├── Si piden "revisión ligera" (sin docs completos) → ✍️ <Proyecto>/MEJORAS_<PROYECTO>.md
    │      (solo hallazgos + estado → insumo directo de §6 ciclo: "mejoras de X")
    └── Entrega reporte de 8 secciones (Estado actual → Certeza) — N archivos vacíos, jamás
```

**Salida esperada por documento:** `Para qué sirve` en cabecera · evidencia `VERIFICADO/PROBABLE/DESCONOCIDO` con `file:line` o ruta · sin secretos.

**Ejemplo real (piloto):** `SuitServiHogar` — 2026-09-26:
`docs/05` (arquitectura, drift SQL detectado), `docs/06` (C1+C2 Mermaid), `docs/08` (modelo de datos con conteos vivos), `docs/10` (seguridad, 4 amenazas) · actualizó `05/06` tras evidencia nueva · migró `veredicto+eval_*` a `docs/` · borró ruido · creó `docs/TAXONOMIA.md` (3 campos) · quedó ~90% con 3 preguntas pendientes (drift, limpieza, migración) = **ejemplo de cómo la auditoría deja brechas listas para decidir**.

## ═══ 10. SKILLS EXTERNAS (por instalar / enlazar) ═══

> **Lista máquina:** `GuiaTotal/SKILLS-AJENAS.json` (la lee `SuitDashboard/scan.js` → columna *Origen=externa*). Al instalar una externa nueva: agregarla al JSON **y** aquí.

**Instaladas (28)** — `trigger → qué hace (lee → escribe)`:

```text
captions-overlay        → subtítulos sobre talking-head → clip ya editado (overlay)
changelog-video         → changelog .md → video 1080 square narrado
cut-the-curve           → diseñar transición/seam → composición con reglas de easing
embedded-captions       → subtítulos cinemáticos/VFX → clip local (matting incluido)
faceless-explainer      → texto/artículo → explicador sin cara (tipografía + gráficos)
figma                   → link de Figma → assets/frames importados en composición
general-video           → brief/archivo → video multi-escena HyperFrames
hyperframes             → petición de video/animación → proyecto HF (entrada obligatoria)
hyperframes-animation   → pedido de animación → reglas/adapters (GSAP, Lottie, Three…)
hyperframes-audio       → audio colocado → mezcla (fades, ducking, EQ) → track
hyperframes-cli         → build/render/debug → render MP4/cloud por CLI
hyperframes-core        → escribir composición → index.html con contrato de timing
hyperframes-creative    → dirección de arte → frame.md/design.md (paleta, beats)
hyperframes-keyframes   → cámara/zoom/reframe → keyframes seek-safe en composición
hyperframes-registry    → necesitar bloque/componente → hyperframes.json + wiring
last30days              → research "últimos 30 días" → informe con citas (Reddit/X/YouTube…)
media-use               → BGM/foto/logo/VO/correciones → archivo local + ledger
motion-doctrine         → componer transiciones → ley de movimiento + Seam Gate
motion-graphics         → gráfico corto animado (kinetic type, stat, logo) → MP4
music-to-video          → track de audio → video beat-sync → MP4
oversized-cursor        → escena con cursor → técnica house-style de cursor
pr-to-video             → PR/commit de GitHub → video explicador de cambios
product-launch-video    → URL/brief de producto → promo/demo → video
remotion-to-hyperframes → source Remotion (por pedido explícito) → composición HF
seam-craft              → armar master timeline → seams sin flash blanco
slideshow               → diapositivas/outline → deck navegable HTML
talking-head-recut      → clip existente → overlays gráficos sincronizados
video-shotcraft         → proyecto web/frontend → video producto cinematográfico → MP4
```

**Pendientes de instalar** (refs en `GuiaTotal/PENDIENTES.md`):

```text
FT-004 addyosmani/agent-skills (24 skills)        → npx skills add (al aprobar)
FT-005 msitarzewski/agency-agents (148k★)         → npx skills add (al aprobar)
FT-006 opencode-claude-memory                     → memoria cruzada CLI (al aprobar)
SamurAIGPT/Generative-Media-Skills                → plan en .suit/memory/pending/generative-media-skills.md
```

**Regla:** nunca instalar a ciegas — primero esta sección con trigger y acciones, luego instalación, luego JSON + inventario.

---

## ═══ 11. FICHAS OPERATIVAS (nivel 4 — solo cadena §1.5-1.8) ═══

> Detalle ejecutable por skill: acciones GAS con payload, tablas maestro/espejo + PK, verificación y quirks. Append-only: solo se añade ficha si nace un eslabón.

### Ficha · `empresa-mascara` (§1.8)

| Campo | Valor |
|---|---|
| Lee | `plantillas/MASCARA_CONFIG_EMPRESAS.yaml` + `registro/<id>/MASCARA.yaml` + `GET getAll?id_empresa=X` |
| Acciones GAS | `updateRow {table:"Config_Empresas", matchField:"id_empresa", updates:{A+D}}` · `appendRows {table, rows}` (alta) · `syncToSupabase {id_empresa}` |
| Despachos | `backend/core.js:388` (appendRows) · `:323` (sync) · `backend/utils.js:346` |
| Tablas | maestro GS `Config_Empresas` (57 cols) · espejo Supabase `Config_Empresas` (proj. `egyxgnlnzanxpqyuvmsg`) |
| Verifica | `select count(*) from "Config_Empresas" where id_empresa='X'` = 1 · re-GET getAll |
| Quirks | 404-transitorio del GAS → verificar antes de reintentar · sin columnas nuevas · nunca DELETE · `SUPABASE_KEY` ausente → fallback MCP + PENDIENTES |
| Cascada | switches C: `alta → empresa_registro → clusters → paginas → brief → activos` (`auto\|preguntar\|skip`) |

### Ficha · `empresa-registro` (§1.5)

| Campo | Valor |
|---|---|
| Acciones GAS | `ensureCteFolders {id_empresa}` idempotente · `generateAsset {tipo:"fotoagente", opts:{imageUrl}}` · `updateRow` (10 campos: foto/slogan/mensajes/misión…drive_folder_id) · `syncToSupabase` |
| Despachos | `backend/core.js:377` (ensureCteFolders, fn `:756`) · `:401`/fn `:810` (subirImagenCte_) |
| Drive | `cte<id>/` → `_brief`, `_activos+6`, `_share`; foto en RAÍZ con share ANYONE |
| Verifica | re-GET getAll + MCP `Config_Empresas` + tarjeta `registro/<id>.yaml` |
| Cascada | datos clave modificados → ofrece `clusters-seo`; no clave → refresca `wa/hex/mail` por `id_cluster` |

### Ficha · `clusters-seo` (§1.6)

| Campo | Valor |
|---|---|
| Acciones GAS | `appendRows {table:"Config_SEO", rows}` · `subirImagenCte {id_empresa, fileName, imageUrl, folder}` · `syncToSupabase` |
| Despachos | `backend/core.js:388` · `:401` (fn `:810`) |
| Tablas | maestro GS `Config_SEO` (10 cols) · espejo **PK `(id_empresa, id_cluster)`** = upsert idempotente |
| Drive | `cte<id>/imagenurl-{id_cluster}.jpg` share ANYONE (fallo → PENDIENTE_IMAGEN) |
| Verifica | `select count(*) from "Config_SEO" where id_empresa='X'` (≤9) · GET getAll Config_SEO |
| Reglas | id_cluster kebab descriptivo (nunca SEO-001) · legacy intocado · solo tras aprobación |

### Ficha · `paginas-seo` (§1.7)

| Campo | Valor |
|---|---|
| Acciones GAS | `appendRows {table:"Config_Paginas", rows}` · `syncToSupabase` |
| Despachos | `backend/core.js:388` · `:323` |
| Tablas | maestro GS `Config_Paginas` (6 cols) · espejo **PK `(id_empresa, id_pagina)`** (creada 2026-09-28, dedupe +4 vacías hecho) |
| Validación | 3 JSON parsean (`meta_json`, `schema_json`, `contenido_json` plano) · claims regex · 300-500 pal. |
| Verifica | `select count(*) from "Config_Paginas" where id_empresa='X'` · render `#{id_pagina}` en sitio |
| Reglas | schema Service en columna Y anidado · keywords como ARRAY · `bloques[]` jamás · sin Markdown en contenido |

---

## ═══ SUITCAMPANAS — ARQUITECTURA Y SERVICIOS (lane inferior) ═══

**Subproyecto** `SuitCampanas/` · puerto **8000** · **SPA única + API** (no Express, `http` nativo). No pertenece a la cadena §1.5-§1.8: es un módulo hermano que consume los mismos maestros (`Config_Empresas`, Supabase).
**Triggers:** "suitcampanas", "campañas", "cms de campañas", "abrir campanas", "producción multimedia", "media planner", "VIDE"

> **Cómo se ve en el visual:** en `MAPA_VISUAL.html` este bloque es el **lane inferior** (caja punteada turquesa, botón `🏢 Campañas` para mostrarlo/ocultarlo) con las 11 burbujas `§12.1`-`§12.11`. Las **aristas turquesa** son el flujo interno; las **naranjas punteadas** son el cruce con la raíz (maestros compartidos). Como las secciones son numéricas, su drawer **se genera** desde aquí — editar este texto y correr `node scripts/gen-mapa-info.js`.

## ═══ 12.1. SUITCAMPANAS ENTRADA (local-server-node.js) ═══

**Puerto 8000** · `npm start` · `SuitCampanas/package.json` lo declara como `main`

```text
└── 🖥️ SuitCampanas/local-server-node.js  [entrada única]
    ├── 📁 sirve estático: index.html · script.js · style.css
    │       path.join(__dirname, pathname === "/" ? "index.html" : pathname)
    ├── 🔌 API JSON: ~47 endpoints /api/* en el MISMO archivo
    │       ~5300 líneas · ~300 KB · sin router ni carpetas de módulos
    ├── 📁 arranque lazy desde la raíz → getAll (local-server-node.js:471)
    │       server.js:118 GET /api/ensure-campanas lo spawnea
    └── 📁 extras: mock-server.js (:3000) · local-server.py · iniciar.bat
```

## ═══ 12.2. SUITCAMPANAS FRONTEND (SPA) ═══

**Sin hash routing** · todo en 2 archivos · dispatch por `setWorkMode`

```text
└── 🧩 SuitCampanas/index.html + SuitCampanas/script.js
    ├── 📁 index.html (74 KB) · switch de modos en línea 62-71
    ├── 📁 script.js (279 KB) · dispatch setWorkMode (línea 2875)
    ├── 📁 9 modos: Ai · BD · BDPR (preview) · IMG · BDSMT (tendencias)
    │       BDPV (presentación video) · LP (landing) · ViRe · VIDE
    ├── 📁 paneles: Asistente IA · Producción Multimedia · ViRe · BDPV
    │       VIDE (sceneReview / videReview / mediaPlan = Brief→MediaPlanner)
    │       Historial · Consola de Logs · Google Drive manual
    └── 🔌 llama solo rutas relativas /api/* (mismo origen :8000) · sin Stripe
```

## ═══ 12.3. SUITCAMPANAS API (endpoints) ═══

**~47 rutas** · todas en `local-server-node.js` · respuestas JSON

```text
└── 🔌 SuitCampanas/local-server-node.js  [/api/*]
    ├── 📁 brief · history · config · ensure-campanas
    ├── 📁 imagen: /api/ai/image (Gemini) · /api/proxy-image (línea 3270)
    │       el proxy evita CORS contra stock externo
    ├── 📁 video: /api/vire-produce | vire-status | vire-result | vire-cancel
    ├── 📁 comfy: /api/comfy/*  → COMFY_WRAPPER_URL
    ├── 📁 VIDE interno: FFmpeg + music.py (línea 3552) + sfx.py (línea 3671)
    └── ⚡ syncToSupabase  → espejo con PK idempotente
```

## ═══ 12.4. SUITCAMPANAS BACKEND GAS ═══

**Hoja maestra** · archivo propio con `clasp` · `Config_Empresas` es el maestro multi-tenant

```text
└── 📈 SuitCampanas/backend.gs  [clasp]
    ├── 📁 ID_SHEET + SECRET_TOKEN · hoja principal 1uyy2hz…
    ├── 📁 GAS_URL hardcodeada → getAll (local-server-node.js:471)
    ├── 📁 acciones: getAll · history · config
    │       leen Config_Empresas y SMMC
    ├── 📁 Prompts_IA también viven en la hoja (prompts compartidos con la raíz)
    └── ⚡ syncToSupabase  → mismo espejo que la raíz (egyxgnlnzanxpqyuvmsg)
```

## ═══ 12.5. SUITCAMPANAS SUPABASE (espejo) ═══

**Alto riesgo** si se filtra la `service_role` · mismas tablas que la raíz

```text
└── ☁️ SuitCampanas/lib/supabase.js
    ├── 📁 anon key + supabaseAdmin con SERVICE_ROLE (línea 9-11)
    │       bypass de RLS → tratar como secreto
    ├── 📁 tablas: campanas · industrias · nichos · piezas_creativas
    │       planes_medios · Prompts_IA · recetas · video_* (4)
    ├── 📁 mismo proyecto que la raíz → el espejo es COMPARTIDO
    └── ⚡ syncToSupabase  → upsert merge-duplicates por PK
```

## ═══ 12.6. SUITCAMPANAS OMNIROUTE IA ═══

**Gateway local :20128** · prompts por ID desde la hoja `Prompts_IA`

```text
└── 🤖 OmniRoute :20128  [capa de IA]
    ├── 📁 SuitCampanas/models-config.js · toOmniRouteId
    │       model ID namespacing · SSE por defecto
    ├── 📁 fallback: OpenRouter directo si OmniRoute falla
    ├── 📁 Gemini SOLO en /api/ai/image (local-server-node.js:2882)
    ├── 📁 prompts por ID: CAMP-BRIEFMARKER · CAMP-MEDIAPLANNER
    │       CAMP-STYLEDIRECTOR  (loadPromptById)
    └── 📁 pipeline: Brief → MediaPlanner → BriefMarker → VIDE
```

## ═══ 12.7. SUITCAMPANAS IMAGEN Y STOCK ═══

**Cascada de fallback** · siempre devuelve algo (último recurso: color de marca)

```text
└── 🎨 imagen de campañas
    ├── 📁 1ª opción: Pollinations (image.pollinations.ai, línea 374) · Flux · gratis
    ├── 📁 2ª: Pexels → buscarImagenPexels (línea 35)
    ├── 📁 3ª: Unsplash
    ├── 📁 4ª: Wikimedia Commons
    ├── 📁 5ª: fondo sólido con el color de la marca
    └── 🔌 todas pasan por /api/proxy-image (evita CORS)
```

## ═══ 12.8. SUITCAMPANAS VIRE VIDEO ═══

**Hermano en el monorepo** · no duplicar: la raíz y SuitCampanas apuntan al MISMO ViRe

```text
└── 🎬 SuitVidGenRemotion (ViRe)  →  puerto 3004
    ├── 🔌 /api/vire-produce | vire-status | vire-result | vire-cancel
    │       local-server-node.js líneas 3986 y 4592
    ├── 📁 SuitCampanas hace spawn de ../SuitVidGenRemotion (ruta relativa)
    ├── 📁 usado por los modos ViRe y VIDE del frontend
    └── 📁 la raíz lo comparte → ver tabla de puertos AGENTS.md
```

## ═══ 12.9. SUITCAMPANAS COMFY Y MUSIC ═══

**Hermanos vivos requeridos** para el pipeline de video completo

```text
└── 🎵 motores locales de audio/imagen
    ├── 📁 SuitComfy → ComfyUI en :8188 · endpoints /api/comfy/*
    │       vía COMFY_WRAPPER_URL
    ├── 📁 SuitMusic → scripts/music.py (música) · scripts/sfx.py (efectos)
    │       invocados desde VIDE (líneas 3552 y 3671)
    ├── 📁 FFmpeg para corte/mux (módulo VIDE interno)
    └── 📁 referenciados por ruta relativa ../ desde SuitCampanas/
```

## ═══ 12.10. SUITCAMPANAS GENERADORES ═══

**Salen archivos al disco** · ojo con `reel-generator.js` (bug conocido)

```text
└── ⚙️ generadores de artefactos
    ├── 📁 SuitCampanas/lp-generator.js → ✍️ SuitCampanas/landings/lp_*.html
    ├── 📁 SuitCampanas/generators/reel-generator.js  [modo ViRe]
    │       ⚠️ bug conocido: generar() duplicado → stack overflow si se llama
    ├── 📁 SuitCampanas/generators/image-processor.js
    ├── 📁 bdpv-generator → proviene de ../PresentacionesVid (modo BDPV)
    └── 📁 quote-flow-poster → desde ../SuitComfy
```

## ═══ 12.11. SUITCAMPANAS PUENTE SUITORG ═══

**Lo que la ata a la raíz** · son estas 3 líneas naranjas del lane

```text
└── 🌉 puente SuitOrg raíz ↔ SuitCampanas
    ├── 📁 server.js:118 → GET /api/ensure-campanas spawnea el :8000 (lazy)
    ├── 📁 server.js:34 → scripts/brief-generate (brief generator de la raíz)
    ├── ⚡ brief-engine → SuitOrg/scripts/mcp/brief-server.js
    │       4 tools brief.* · escribe el vector en Config_Empresas.logo_url
    │       (la carpeta SuitCampanas/mcp/ está vacía — el archivo real es de la raíz)
    ├── 📁 SuitCampanas/opencode.json → MCPs con cwd = SuitOrg raíz:
    │       scripts/mcp-supabase.js · mcp-gsheets · comfyui-mcp (:8188) · Canva
    ├── 📁 SuitCampanas/.env hereda ../.env (línea 6)
    └── 📁 requiere hermanos vivos: ../PresentacionesVid · ../SuitComfy
            ../SuitVidGenRemotion · ../SuitMusic
```

---

## Mapa de dependencias entre skills

| Skill | Llama a | Alimenta a | Paralelo interno |
|---|---|---|---|
| `guia-total` | `descubrimiento`, `analista-proy`, `sintesis-proyecto`, `panel-juzgador`, `micro-app-saas`, `ciclo`, `suit-calidad`, `brief-engine`, `auditoria`, `empresa-registro` | registro, MAPA, manuales, identidad, origen | ver nodos `∥` |
| `empresa-registro` | `guia-total identidad`, `clusters-seo` → `paginas-seo` (cadena), GAS (`ensureCteFolders`/`updateRow`/`syncToSupabase`), `landing-page-copywriter` | tarjeta, `Config_Empresas` (GS), Drive `cte<id>`, espejo Supabase | identidad y copy secuenciales |
| `clusters-seo` | GAS (`appendRows`/`subirImagenCte`), `syncToSupabase` | ≤9 filas en `Config_SEO` + `imagenurl-*.jpg` en Drive → **alimenta a `paginas-seo`** | fotos ∥ por clúster |
| `paginas-seo` | GAS (`appendRows`), `syncToSupabase` | filas en `Config_Paginas` (3 JSON) — encadenada a clusters-seo | redacción serial por página |
| `empresa-mascara` | plantilla YAML + GAS (`updateRow`/`appendRows`/`syncToSupabase`) → cadena | fila `Config_Empresas` (solo A+D) + `registro/<id>/MASCARA.yaml` → **dispara la cadena** | barra de avance por paso |
| `analista-proy` | `sintesis-proyecto` (al cerrar) | `sintesis-proyecto`, `panel-juzgador`, `CONTRATO` (F0), tarjeta | 4 pilares ∥ |
| `sintesis-proyecto` | — | `<Proyecto>/docs/SINTESIS_PROYECTO.md` (diseño del prototipo) | — (lectura) |
| `panel-juzgador` | — | tarjeta (veredicto) | 4 agentes ∥ → juez serial |
| `ciclo` | `suit-calidad` | `CONTRATO`, `VALIDACION`, `CORRECCIONES` | fases seriales F0→F7 |
| `brief-engine` | catálogos Supabase | Brief en `logo_url` | sub-agentes A-D ∥ |
| `copywriter-meta` | — (usa brief existente si lo hay) | 5 copys Meta-compliant (gancho/cuerpo/CTA) + auditoría de copy/hooks → pauta FB/IG | 5 variaciones en paralelo |
| `auditoria` | `/suit-memory` (ADRs) | `<Proyecto>/docs/00-16` + tarjeta | reuso Fase 0.5 antes de inspeccionar |
| `descubrimiento` | `parametros` (lee switches en fase 0) | entregable de 11 puntos → código (§1/§4/§6) | preguntas ≤3 ∥ micro-skills según diagnóstico |
| `parametros` | `descubrimiento` (cap. 1 Configuración, en apertura) | `.suit/config/switches.yaml` (globales/puntuales) + checklist "Recomendación de arranque" → `<modulo>/config.yaml` | — (lectura/escritura YAML) |
| `pantalla-limpia` | — (invocable por otras skills: contrato de invocación) | `Veredicto-Pantallas-<Proyecto>.md` + `Pendientes.md` → PENDIENTES/ciclo (§6) | — (solo lectura, evidencia file:línea) |
| `viabilidad-operativa` | — | veredicto APTO/CON CONDICIONES/NO APTO (ágil, tiempo, consumo, ban, dependencias) → requisitos al CONTRATO (§4) | 5 preguntas, 1 página |
| `calidad-minima` | — | piso de calidad + checklist de rechazo anti-mediocre → requisitos al CONTRATO (§4) | gate 2/4 del pre-diseño |
| `durabilidad` | — | veredicto DURA/FRÁGIL + decisiones de diseño (conexión futura, confiabilidad, usabilidad) → requisitos al CONTRATO (§4) | gate 3/4 del pre-diseño |
| `micro-app-saas` | — | bloque `producto:` en la tarjeta + `FORMATO.md` (forma + ruta de cobro) → requisitos al CONTRATO (§4) | gate 4/4 del pre-diseño · 2-3 preguntas, 1 página |
| `procesos-visual` | `guia-total manuales` (gatillo) | `<Proyecto>/docs/procesos/PROCESO_<ROL>.html` (1 por rol, HTML+CSS autónomo) | 1 HTML por rol, serial |
| `ideas-saas` | `panel-juzgador`, `analista-proy`, `sintesis-proyecto` (2V), `micro-app-saas` (forma/cobro), plantillas landing-leads + brief-cliente, Google Flow MCP (activos) | `SuitIdeasSaaS/<fecha>-evaluacion.md` + **SaaS completo** `Suit<NombrePascal>/` (núcleo + CRUD/login + landing + brief + manuales + ADR) [ADR-048/051/053/054] | panel web 8099 monitorea en vivo |
| `modo-prueba` | `bat-launcher` (patrón qa.bat) | QA local SuitServiHogar: `VALIDACION` (V7-V9), `CORRECCIONES` | 3 ventanas de rol ∥ tras lista |

**Orden obligatorio:** `descubrimiento` **abre** toda tarea con código (nodo común, antes de §1/§4/§6) → `analista-proy` → `sintesis-proyecto` → `panel-juzgador` (los dos últimos consumen el primero; la síntesis alimenta el diseño del prototipo). **Cadena secuencial con gates**: `empresa-mascara` (entrada por formulario) → `empresa-registro` → `clusters-seo` → `paginas-seo` (cada eslabón espera aprobación salvo switch `auto`). `auditoria` es independiente: la llama `guia-total` o el usuario. `parametros` es transversal: cualquier skill puede leer/escribir switches, y recomienda **qué parametrizar al arrancar** un módulo (checklist "Recomendación de arranque" → `<modulo>/config.yaml` sin BD, enlazada desde `descubrimiento` cap. 1). El resto es independiente.

---

*Última actualización del mapa: 2026-10-09 (drawer **INFO generado desde MAPA.md** — `node scripts/gen-mapa-info.js` regenera el bloque `// @GEN:INFO` de `MAPA_VISUAL.html`; `check-map-visual.js` valida el check 1c y falla si está desincronizado — fuente única). 2026-10-09: skill `ideas-saas` añadida a §1 (pipeline por-corrida idea→panel-juzgador→scaffold MVP Python en `SuitIdeasSaaS/` si juez >= 7.5). 2026-10-09: skill `parametros` gana "Recomendación de arranque" (checklist qué parametrizar sin BD: constantes, rangos min/max, rutas, formatos fecha/hora, banderas, montos → `<modulo>/config.yaml`); nodo APERTURA + fila de dependencias enlazan con `descubrimiento` cap. 1. 2026-10-03: nodo común APERTURA (skills `descubrimiento` + `parametros`, entregable 11 puntos, ≤3 preguntas vía `decision_libre`, switches en `.suit/config/switches.yaml`); `pantalla-limpia` enlazada a §6 (auditoría UI solo lectura, burbuja `npl` + fila de dependencias); estados de cierre ✅/❓/⛔ con regla "sin evidencia no hay cierre"; enganches en guia-total Etapas + Flujo IDEA; burbuja `ndesc`.* 2026-10-10: `ideas-saas` Etapa 4 — promoción automática de la idea ganadora (>=7.5) a módulo Suit* (`Suit<NombrePascal>/`, Express + `python/`, ADR-048); `guia-total` gana **5º manual canónico `MANUAL_VENTAS.md`** (pitch, ICP, precios, objeciones, script); primer caso: `SuitReviewPulse` (puerto 3016, juez 7.8). * 2026-10-10b: corrida 2 del pipeline con Etapa 4 completa → `SuitContractRenew` (puerto 3017, juez 7.8, núcleo Python stdlib, ADR-049); scaffold intermedio omitido cuando Etapa 4 está activa (mismo resultado, menos trabajo). * 2026-10-10c: `SuitContractRenew` comercializado — `docs/BRIEF_CLIENTE.md` (21 segmentos, semáforos, LAPVTFU) + tarjeta `GuiaTotal/registro/suitcontractrenew.yaml`; landing `SuitContractRenew/landing/` (dark navy/teal) con `POST /api/leads` → Supabase `leads_contractrenew` (RLS, insert server-side con service role); hero generado con **Google Flow MCP** local (`opencode.json` → `mcp["google-flow"]`, clone en `C:\Users\rojo-\Downloads\google-flow-mcp` fuera del repo, ADR-050). * 2026-10-10d: `ideas-saas` gana modo **VERIFICADAS** (default): Etapa 2V `analista-proy` → `sintesis-proyecto` → re-juez con evidencia (gate 7.5, si baja se para y reporta) + Etapa 4G go-to-market automático (BRIEF plantilla, decisión datos config/Supabase/máscara, landing+leads desde `GuiaTotal/plantillas/landing-leads/`, activos Flow LAPVTFU) — ADR-051; `/ideas [--rapidas]` conserva modo rápido.* 2026-10-11: 1ª corrida **VERIFICADAS** completa (ciclo 2V+4G de ADR-051) → **SuitPawBook** (puerto 3018, re-juez 8.0, reservas con depósito groomers, landing+leads 4G, ADR-053); panel `SuitIdeasSaaS/panel.html` + `abrir-panel.bat` con botones Continuar/Responder POR CONFIRMAR/push y comando `/panel`; `copywriter-meta` (5 copys Meta + revisión, ADR-052).* 2026-10-11: skill `copywriter-meta` (GENERAR 5 copys Meta-compliant + REVISAR copy/hooks por demanda; compliance cero-baneo, tono humano, urgencia natural) en tabla de dependencias — ADR-052; panel de monitoreo `SuitIdeasSaaS/panel.html` + `abrir-panel.bat` (fases/log/herramientas, estado.json vivo). * 2026-10-12: `ideas-saas` gana **Etapa 4P** — producto terminado automático desde cada idea verificada: CRUD `/app` + login PIN (signup + recuperar por email) + alertas diarias + respaldo BD + favicon + `abrir.bat`/`cliente.bat` (plantilla: SuitContractRenew) — ADR-054; panel muestra `fase_producto` F0-F7 por proyecto; ContractRenew completado F7 (signup/cobros Stripe link). * 2026-10-12b: `lapvtfu` v1.2 — **Google Flow MCP** añadido a cascada de generación de activos (preferente, ADR-050/051): Fotos hasta 6 + Videos 1-3 clips 9:16 con Flow→ComfyUI→Gemini; SUBCONTRATO-ACTIVOS v1.2; cadena `máscara auto total` puede generar empresa completa con activos sin intervención manual. * 2026-10-12c: **SuitWhatsAppPub** (puerto 3019, ADR-055) — publicador WhatsApp personal con Baileys 7.x: panel local :3019 (QR, grupo, calendario America/Monterrey, Publicar ahora, historial), cola media → `media/enviados/`, `node index.js publicar-ya` con CLI flags; advertencia Baileys no-oficial en README.*

*2026-10-16: skill `micro-app-saas` (gate de forma + ruta de cobro) — **4º gate de pre-diseño**; nodo en §1 (Flujo IDEA paso 7) y §4; tarjeta con bloque `producto:` (formato + 6 modelos de cobro); `ideas-saas` Etapa 1/3 la consumen [ADR-056].*

*2026-11-01: skill `mojibake` (diagnostico/repair encoding UTF-8 vs ANSI) - nodo en §9 con enganche a `auditoria` Fase 1 y `ciclo` Fase 3; registry `.suit/skills/process/mojibake.yaml`; script `.agents/skills/mojibake/mojibake.js` (archivo o carpeta, `--fix` reversión CP1252 una capa).* *2026-11-12: `guia-total` gana **soft-trigger «proyectos»** — cualquier mención de proyecto(s) en el prompt carga la skill y aplica lo necesario según etapa (routing.yaml intent priority 3 + SKILL.md description + léxico); los intents específicos (feature/bugfix/panel/…) siguen ganando por prioridad. Documentado `SuitOrgPViaje/` (tarjeta `registro/suitorgpviaje.yaml` + CONTRATO + TAXONOMIA + 5 manuales + checklist + PROMPT_ORIGEN). *2026-11-12b: `guia-total` gana regla de cierre **«Sincronizar derivados»** (① `node SuitDashboard/scan.js` → contadores del dashboard, ② fila en `.suit/INDEX.md` §Projects, ③ fila en `AGENTS.md` §puertos solo si hay puerto) — tras crear 2 proyectos los contadores no se refrescaron; backfill aplicado (INDEX.md + data.js 55 proyectos). Documentado también `SuitAddCrediPatro/` (tarjeta + docs completos, ADR-063).* *2026-11-16: skill `ciclo` F7 (Cierre) gana el paso **«Refresca el dashboard»** — `node SuitDashboard/scan.js` regenera `SuitDashboard/data.js`, que es lo que lee la pestaña SuitDashboard de `MASTER.html:8137`; sin él el Master muestra contadores y pendientes viejos. Mismo criterio que la regla «Sincronizar derivados» de `guia-total` (§165), que antes era el único gatillo y no corría en el mantenimiento de ciclo. La actualización de tarjeta de F7 ahora incluye `etapa` (ese campo es el **% de avance** que dibuja la ficha: `operativa` 100 · `mantenimiento` 90 · `construccion` 60 · `demo` 40 · `registro` 20), además de `actualizado` y `proximo_paso`.*