---
name: guia-total
description: "Guía total de proyecto: orquesta el ciclo de vida completo de un proyecto de software — validación de idea (analista-proy + panel-juzgador), taxonomía de mercado, identidad corporativa, construcción (ciclo), manuales del proyecto, prompt origen vivo y manual de operación de SuitOrg (Config_Empresas + regla taxonomía→brief). Úsala SIEMPRE que el usuario diga 'guia total', 'guia-total', 'proyecto nuevo', 'tengo una idea', '¿vale la pena este proyecto?', 'validar idea', 'crea los manuales', 'manual del cliente', 'manual del proveedor', 'manual técnico', 'manual de pruebas', 'manual de ventas', 'ventas.md', 'manual de operación', 'cómo configuro empresas', 'operar empresas', 'brief incompleto', 'taxonomía del brief', 'identidad corporativa', 'misión y visión', 'valores e impacto', 'políticas de la empresa', 'taxonomía', 'industrias y nichos', 'prompt origen', 'proyecto', 'proyectos', 'hablar de proyectos', 'documentar proyecto', 'documentación del proyecto', 'proyecto existente', 'tengo un proyecto', o pida llevar un proyecto por su etapa (idea → construcción → mantenimiento)."
license: MIT
compatibility: "Claude Code y opencode. Requiere git. Opcional: MCP de Supabase (taxonomía/brief) y acceso a Google Sheets/GAS (Config_Empresas)."
metadata:
  author: Roberto Padron
  version: "1.0"
---

# Guia-total — orquestador del ciclo de vida del proyecto

Guía operativa viva. La referencia de método está en `GuiaTotal/GUIA.md`; el mapa visual de flujos en `GuiaTotal/MAPA.md`. Esta skill **ejecuta** lo que esos documentos describen y los mantiene actualizados.

## Entradas

1. **Manual**: `/guia-total [ruta] [objetivo]` o uno de los modos: `taxonomia`, `identidad`, `manuales`, `origen`, `operacion`.
2. **Automática**: el usuario menciona un gatillo de la descripción (idea nueva, manuales, identidad, etapa de proyecto).

Si no hay cambios reales y no se pide un modo suelto, informa "sin acciones" y termina. No inventes trabajo.

## Paso 0 — Alcance

- Alcance = ruta indicada o carpeta actual; sube por padres hasta la raíz buscando contrato (`CONTRATO.md`, `PRM.md`) igual que `ciclo` (ver `.agents/skills/ciclo/references/alcance.md`).
- Declara: `Alcance: <ruta> · GuiaTotal: GuiaTotal/ · Instancia: <Proyecto>/docs/`.
- **Documentos de método** (uno solo, en `GuiaTotal/`): `GUIA.md`, `MAPA.md`, `TAXONOMIA.md` (catálogo maestro), `templates/`, `prompts/` (plantillas maestras), `registro/schema.md`.
- **Instancias por proyecto** (en `<Proyecto>/docs/`): `MANUAL_*.md`, `IDENTIDAD_CORPORATIVA.md`, `PROMPT_ORIGEN.md`, `TAXONOMIA.md` (3 campos), `CHECKLIST-LANZAMIENTO.md` y, si el proyecto los tiene, `CONTRATO.md`/demás docs 00-16; la tarjeta vive en `GuiaTotal/registro/<proyecto>.yaml`. Un proyecto nuevo recibe sus propias instancias; nunca copies la carpeta `GuiaTotal/` a un proyecto. **Nunca crear archivos vacíos** — solo con contenido real y solo si se requiere.

## Pregunta obligatoria en etapa IDEA

Antes de avanzar, pregunta una sola vez: **"¿Este proyecto va a convivir con Google Sheets / Config_Empresas?"**

- **Sí** → lee la fila del proyecto en `Config_Empresas` (artefactos: Brief en `logo_url` 21 segmentos, activos LAPVTFU, `db_engine`, flags `usa_*`/`modo`). Agenda `brief-engine` cuando toque construir.
- **No** → omite todo el ramal Sheets/Brief/Supabase de esta guía. No vuelvas a preguntar.

## Etapas

Determina la etapa leyendo los artefactos del alcance (no la adivines):

| Etapa | Señal | Acción |
|---|---|---|
| **Idea** | no hay código o hay solo un README/borrador | Ejecuta el flujo IDEA abajo |
| **Construcción** | hay código y falta `CONTRATO.md` o validación | F0-F7 vía `ciclo` + documentos faltantes |
| **Mantenimiento** | hay `CONTRATO.md` + `VALIDACION.md` recientes | `⚡ pantalla-limpia` (si hay UI nueva o "no se entiende": veredicto A/M/R solo lectura) + `ciclo` (F1-F7) + refresco de manuales si aplica |

**Gate previo (toda etapa con código):** `⚡ descubrimiento` → clasificación + diagnóstico de capacidades + entregable de 11 puntos antes de tocar código. Lee `.suit/config/switches.yaml` (skill `parametros`): `decision_libre=true` (defecto) → 0 preguntas, supuestos documentados; si no, ≤3 preguntas.

**4 gates de pre-diseño (antes de DISEÑAR cualquier proyecto/feature nueva):** `⚡ viabilidad-operativa` (¿es ágil?, ¿el tiempo vale la pena?, ¿cuánto consume?, ¿riesgo de ban?) + `⚡ calidad-minima` (¿merece existir?, piso de calidad anti-mediocre) + `⚡ durabilidad` (¿durará?, ¿se conecta después fácil?, ¿confiable/entendible?) + `⚡ micro-app-saas` (¿micro-app o micro-saas? ¿cómo se cobra? — gate duro: sin ruta de cobro → NO APTO, se para). Los 4 en ≤1 página c/u, veredictos APTO/PASA/DURA o sus versiones con condiciones; sus decisiones van como requisitos al CONTRATO.md. Se ejecutan juntas cuando hay que diseñar — no hace falta que el usuario las pida.

**Seguridad/calidad (automático):** al cerrar la Construcción o el Mantenimiento, `guia-total` invoca la skill `suit-calidad`. Si el proyecto ya tiene `security.grade >= 8` y revisión reciente (≤90 días), solo verificación rápida; si no, auditoría completa. El resultado se registra en `VALIDACION.md` y en la tarjeta del proyecto.

### Flujo IDEA

> **Si la empresa todavía no existe en `Config_Empresas` o hay que darla de alta/onboardear** → `⚡ empresa-registro` primero (estructura Drive `cte<id>`, fotoagente, copy, identidad, sync Supabase) y luego continúa este flujo.

1. `⚡ descubrimiento` → clasifica la idea + diagnóstico de capacidades + entregable de 11 puntos (fase 0 lee `switches.yaml`: `decision_libre=true` → supuestos documentados, sin preguntas).
2. `⚡ analista-proy` → `Analista_Proy.md` (si no existe; si existe y es reciente, reúsalo).
3. `⚡ sintesis-proyecto` → `<Proyecto>/docs/SINTESIS_PROYECTO.md` (si falta): síntesis ejecutiva de `Analista_Proy.md` para diseñar el prototipo (patrones, oportunidades, funcionalidades, perfiles, diferenciadores, conclusiones).
4. `✍️ crea <Proyecto>/docs/TAXONOMIA.md` (si falta) con **solo 3 campos**: Industria · Nicho · Especialización — los que clasifique el análisis, con match exacto al catálogo `GuiaTotal/TAXONOMIA.md`.
5. `⚡ panel-juzgador` → veredicto + recomendaciones (insumo: propuesta + `Analista_Proy.md`). **Si la propuesta viene solo del chat, persiste antes `<Proyecto>/proposal.md`** — el workflow lo exige en disco. **El veredicto no bloquea**: guárdalo en la tarjeta como recomendación.
6. `✍️ crea GuiaTotal/registro/<proyecto>.yaml` si falta (schema en `registro/schema.md`): etapa, veredicto, `convive_sheets`, taxonomía, próximo paso.
7. `⚡ micro-app-saas` → fija **forma** (micro-app / micro-saas / web-app / landing-leads / herramienta-interna / multi-tenant-gs) y **ruta de cobro** (6 modelos) en el bloque `producto:` de la tarjeta + `FORMATO.md`. Gate duro: sin ruta de cobro viable → `NO APTO`, se para.
8. Sugiere `identidad` y luego construcción. No construyas sin que el usuario lo pida.

### Flujo CONSTRUCCIÓN

1. Si es diseño nuevo (proyecto/feature que aún no existe): **4 gates de pre-diseño** (`⚡ viabilidad-operativa` + `⚡ calidad-minima` + `⚡ durabilidad` + `⚡ micro-app-saas` — ver "4 gates de pre-diseño" arriba) → veredictos y decisiones como requisitos al CONTRATO.md.
2. `⚡ ciclo` F0 → `CONTRATO.md` (usa `Analista_Proy.md` como insumo, igual que hace `ciclo`).
3. `⚡ ciclo` F1-F7 con commits por fase.
4. Si cambian funciones: `node scripts/generate-index.js` → `INDEX_FUNCIONES.md`.
5. En paralelo (independientes entre sí): crea `<Proyecto>/docs/CHECKLIST-LANZAMIENTO.md`, los 5 `<Proyecto>/docs/MANUAL_*.md` (+ `DEMO.md` e `INSTALACION.md` si el proyecto vende a clientes) y `<Proyecto>/docs/PROMPT_ORIGEN.md` si faltan.
6. Si el usuario pide documentación de arquitectura, o la guía requiere generar docs al nacer el proyecto: `⚡ auditoria` — esa skill decide qué crear según sus umbrales (≥25% → faltantes marcados `PROBABLE`; ≥84% → completar/actualizar). Nunca obligatorio.
7. `🔄 actualiza GuiaTotal/registro/<proyecto>.yaml` (etapa → construcción).
8. **Calidad:** al cerrar la construcción, ejecuta `suit-calidad` (o solo su verificación rápida si el sello está vigente) y registra el resultado en `VALIDACION.md` y en la tarjeta.

### Flujo MANTENIMIENTO

1. `⚡ ciclo` F1-F7 (no dupliques sus fases aquí).
2. Si el alcance tiene `MANUAL_*.md` (en `docs/`) y los cambios tocaron UI/backend: verifica fechas (manual vs último commit relevante) → si desactualizados, ejecuta el modo `manuales` o sugiere `/guia-total manuales`.
3. **⚖️ Brief × taxonomía**: si alguna empresa tiene el brief con `industria`/`nicho` vacíos o `[PENDIENTE]` → rellénalos desde la taxonomía (Analista/docs-TAXONOMIA → fallback `tipo_negocio.split(',')[0]` con match exacto al catálogo); **con valor real jamás se sobreescriben** (be-010, `MANUAL_OPERACION.md` §5).
4. Si cambió configuración de empresas/flags/campos → refresca `GuiaTotal/MANUAL_OPERACION.md` (MAPA §1.9).
5. **Calidad:** al cerrar, ejecuta `suit-calidad` (verificación rápida o completa según su gate) y actualiza `VALIDACION.md` y la tarjeta.

## Modos

### `guia-total taxonomia`

- `📁 lee` Supabase `industrias` + `nichos` (catálogos, MCP Supabase del proyecto backend).
- `✍️ crea/actualiza GuiaTotal/TAXONOMIA.md`: jerarquía industria → nicho → especializaciones, conteos, fecha de lectura.
- Si un dato necesario por el proyecto **no existe** en los catálogos: insértalo (adición, no destructivo) y anótalo en `TAXONOMIA.md` como `insertado: <fecha>`. No borres ni edites filas existentes.

### `guia-total identidad [ruta]`

Requiere `Analista_Proy.md` (si no existe, ejecuta antes el flujo IDEA o avisa).

1. `📁 lee GuiaTotal/prompts/IDENTIDAD_CORPORATIVA.md` — es el motor: respeta sus reglas (no inventar certificaciones/cifras/políticas, marcadores `[PENDIENTE DE VALIDAR]`, ≤1000 palabras, estructura de 8 secciones).
2. Rellena sus `[CAMPOS]` con: tarjeta del proyecto, `Analista_Proy.md`, `Config_Empresas` si `convive_sheets=sí`, o lo que el usuario aporte.
3. Si `convive_sheets` y hay `id_empresa`: `⚡ brief-engine` solo para taxonomía/tono (no escribas el Brief).
4. `✍️ crea/actualiza <Proyecto>/docs/IDENTIDAD_CORPORATIVA.md` (Misión, Visión, Valores, Impacto, Compromisos/Políticas).
   - **Anexo legal (obligatorio en esta plataforma)**: pídele al prompt sus Bloques A y B
     (aviso de privacidad LFPDPPP → `politicas_privacidad`; política de cookies →
     `politicas_cookies`). Si hay `id_empresa` y `convive_sheets`: escríbelos vía
     `empresa-registro` paso 7 (`updateRow`); no sobrescribas columnas ya llenas sin pedido.
5. Sección final obligatoria `## Datos pendientes de validar` (del prompt original).

### `guia-total manuales [ruta]`

- `📁 lee` código del proyecto, `CONTRATO.md`, `README*`.
- `📄 lee GuiaTotal/templates/MANUAL_*.md`.
- `✍️ crea` en `<Proyecto>/docs/` los 5, si faltan (independientes → créalos en orden, sin esperas entre ellos):
  - `MANUAL_CLIENTE.md` — frontend, quien solicita el servicio.
  - `MANUAL_PROVEEDOR.md` — frontend, quien presta el servicio.
  - `MANUAL_TECNICO.md` — backend, mantenimiento y configuración.
  - `MANUAL_PRUEBAS.md` — modo test/dev, E2E sin dependencias reales.
  - `MANUAL_VENTAS.md` (alias `ventas.md`) — pitch, ICP, precios, objeciones y script de cierre (plantilla libre si no hay `GuiaTotal/templates/MANUAL_VENTAS.md`; estructura: Producto · ICP · Pitch 60s · Precios · Objeciones · Script · Cierre · Qué NO prometer).
- **+2 condicionales (productos con clientes — tarjeta `frontend.public: true` o el proyecto vende a clientes):**
  - `DEMO.md` — guión de demostración para el cliente (5-10 min): abre con el dolor, muestra el producto en vivo, cierra con el número, siguiente paso, objeciones reusando VENTAS, qué NO hacer.
  - `INSTALACION.md` — plan de instalación en máquina nueva: requisitos de equipo, pasos (install, `.env`, arranque), checklist de verificación, actualización y desinstalación.
  - Plantillas de referencia: ver `SuitContractRenew/docs/{DEMO,INSTALACION}.md` (2026-10-11). Para proyectos internos/herramienta de config: se quedan en 5.
- El `MANUAL_TECNICO.md` siempre incluye: **tabla "Resumen en corto"** (tipo, frontend, BD, Sheets, config, cómo correrlo) + **requisitos de equipo** en §2 (plantilla `templates/MANUAL_TECNICO.md`).
- Cada manual lleva en cabecera `Para qué sirve este manual` y `Audiencia` (obligatorio).
- **Actualización**: si ya existen, compara `Última actualización` del manual contra `git log -1 --format=%cd -- <archivos relevantes>`; solo reescribe los manuales cuyo contenido quedó viejo. No regeneres los al día.
- **`⚡ procesos-visual`**: tras crear/actualizar manuales, genera o refresca los mapas de proceso de los roles afectados en `<Proyecto>/docs/procesos/PROCESO_<ROL>.html` (HTML+CSS autónomo desde el §Diagrama de Flujo del manual; plantilla `GuiaTotal/plantillas/proceso-rol.html`). Ejemplo piloto: `SuitServiHogar/docs/procesos/`.

### `guia-total origen [ruta]`

- Instancia: `<Proyecto>/docs/PROMPT_ORIGEN.md`. Si no existe, créala desde `GuiaTotal/prompts/PROMPT_ORIGEN.md` con cabecera `Generado desde: GuiaTotal/prompts/PROMPT_ORIGEN.md · <fecha>`.
- `guia-total origen` rellena/actualiza la **instancia del proyecto** con: GUIA.md + tarjeta + hechos nuevos del proyecto (qué es, para quién, decisiones, etapa).
- La **plantilla maestra** solo se modifica cuando cambia la metodología, no cuando cambia un proyecto.

### `guia-total operacion`

- Modo del **manual de operación de SuitOrg** (solo `Config_Empresas`, sin subproyectos): `GuiaTotal/MANUAL_OPERACION.md`.
- Gatillos: "manual de operación", "cómo configuro empresas", "operar empresas".
- `📁 lee` el manual + `Config_Empresas` (getAll) + MAPA §1.5-1.9; `✍️ actualiza` el manual con lo que difiera (campos nuevos, flags, flujos, quirks). Nunca lo reescribe completo si solo cambió una sección.
- Recuerda la regla §5: taxonomía → segmentos 1/2 del brief (valor real intacto).

## Archivos vivos

| Archivo | Ubicación | Quién lo escribe |
|---|---|---|
| `GUIA.md` | `GuiaTotal/` | solo método nuevo (usuario) |
| `PENDIENTES.md` | `GuiaTotal/` | esta skill — anota lo no resuelto al cerrar cada pasada; nunca borrar filas |
| `MAPA.md` | `GuiaTotal/` | **esta skill, en el cierre de cada pasada (solo si difiere)** |
| `TAXONOMIA.md` (catálogo maestro) | `GuiaTotal/` | modo `taxonomia` |
| `TAXONOMIA.md` (3 campos del proyecto) | `<Proyecto>/docs/` | flujo IDEA (tras `analista-proy`) |
| `templates/*` | `GuiaTotal/` | solo método nuevo |
| `registro/schema.md` + `registro/<proyecto>.yaml` | `GuiaTotal/` | esta skill |
| `MANUAL_*.md` | `<Proyecto>/docs/` | modo `manuales` / construcción |
| `procesos/PROCESO_*.html` | `<Proyecto>/docs/` | skill `procesos-visual` (tras manuales) |
| `IDENTIDAD_CORPORATIVA.md` | `<Proyecto>/docs/` | modo `identidad` |
| `PROMPT_ORIGEN.md` | `<Proyecto>/docs/` | modo `origen` |
| `MANUAL_OPERACION.md` | `GuiaTotal/` | modo `operacion` / mantenimiento (config empresas) |
| `docs/00-16*.md` (arquitectura, C4, reglas…) | `<Proyecto>/docs/` | skill `auditoria` (bajo sus umbrales) |

**Actualización del MAPA**: al terminar cada pasada, revisa si el flujo ejecutado difiere de `MAPA.md` (gatillos nuevos, skills nuevas, ramal añadido) → actualiza solo ese nodo. Nunca reescribas el MAPA completo desde cero.

## Skills externas

Si el usuario pide instalar/enlazar una skill no propia, añade su nodo a `MAPA.md` bajo `SKILLS EXTERNAS` con su trigger y acciones, en vez de integrarla a ciegas.

## Reglas

- Los manuales, identidad, prompt origen, taxonomía del proyecto y docs 00-16 viven **en `<Proyecto>/docs/`**; `GuiaTotal/` solo guarda método y plantillas. **Nunca crear archivos vacíos.**
- `id_empresa` en toda lectura/escritura multiempresa; `activo` se normaliza con `.toUpperCase().trim() === "TRUE"`.
- Escrituras a Supabase del catálogo de taxonomía: solo INSERT de faltantes, nunca UPDATE/DELETE.
- El veredicto de `panel-juzgador` recomienda, no decide: el usuario aprueba continuar.
- Si un paso requiere otra skill que no está instalada, dilo y sugiere cómo instalarla; no improvises su contenido.
- **Sincronizar derivados** (siempre que se cree/borre/renombrre un proyecto o skill): ① `node SuitDashboard/scan.js` (refresca `SuitDashboard/data.js` — contadores del dashboard: proyectos, skills, pendientes), ② fila nueva o de baja en `.suit/INDEX.md` §Projects (tabla manual: ID · Path · DB Engine · Puerto), ③ fila en `AGENTS.md` §puertos **solo si el módulo tiene puerto propio** (los estáticos no). Sin estos 3 pasos los contadores y el índice quedan desactualizados aunque el proyecto esté bien registrado.
- Al cierre de cada pasada: **estado explícito** (`✅ Cumplido` con evidencia · `❓ Te necesito` (falta UNA decisión) · `⛔ Detenido` (límite — no rodear)) + ≤3 líneas (qué se hizo, dónde quedó, próximo paso) **y anota en `GuiaTotal/PENDIENTES.md` todo lo que quedó abierto** (nunca borrar filas; tachar con fecha al cerrar). **Sin evidencia (comando OK, archivo leído, captura, bloqueo con causa) no se dice "listo".** Mismo bloqueo 3 turnos → ⛔ Detenido + PENDIENTES.
