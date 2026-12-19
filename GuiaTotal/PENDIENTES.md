# PENDIENTES.md — Fuente Única de Verdad (Guía Total)

> **Para qué sirve:** TODO lo que está pendiente en SuitOrg — guía, proyectos estandarizados, deuda técnica, roadmap de productos. **Una sola ventana.** Auto-alimentado por el cierre de `/guia-total`. Filas nunca se borran: se tachan con fecha en "Cerrados".
> **Absorbe** (2026-09-26): `ROADMAP_PENDIENTES.md` (raíz) · `roadmap.md` (raíz) · `.suit/memory/pending/tech-debt.yaml` → eliminados, contenido aquí.

## Las 4 fuentes de verdad (regla — no crear una 5ª)

| # | Vive en | Qué contiene |
|---|---|---|
| **1** | **este archivo** | todo el "qué está pendiente": guía, proyectos, deuda técnica, roadmap |
| **2** | `GuiaTotal/registro/<proyecto>.yaml → proximo_paso` | siguiente paso corto de UN proyecto |
| **3** | `<Proyecto>/docs/15-riesgos-deuda-tecnica-y-backlog.md` | deuda profunda auditable de UN proyecto (1 fila-resumen aquí) |
| **4** | `<Alcance>/CORRECCIONES.md` + `PLAN-SYNC.md` + `PLAN-DEPURA.md` | estado transitorio del ciclo en curso — **se autocierra** al terminar el ciclo |

No trackers fuera de esta lista. Documentos de plan (`plan-*.md`, ADRs, `docs/05-16`) = **referenciados, no trackers**.

---

## A. Abiertos — Guía Total y proyectos estandarizados

- [ ] **Higiene de Config_Paginas (hoja)**: 13 huérfanas (pág sin clúster) · 4 dups (`PAPER/home` ×2) · 1 JSON roto · 24 filas `bloques[]` sin renderizar · `id_pagina` con espacios/mayúsculas. *Lado espejo ya saneado 2026-09-28: 4 filas vacías borradas + PK `(id_empresa,id_pagina)`.* Pendiente de instrucción de limpieza de la hoja. *2026-09-28*
- [ ] **Migración futura (opcional)**: ruta `/servicios/{id_pagina}` (hoy no existe; real = hash `#{id}`) y soporte de `bloques[]` en el renderer — solo si el usuario lo pide como proyecto. *2026-09-28*
- [ ] **`updateRowExt` en GAS**: acción de match compuesto (id_empresa+id_pagina) para el modo "actualiza" de paginas-seo — hoy no existe y `updateRow` simple cruzaría empresas (`home` ×4). *2026-09-28*
- [ ] **Config_SEO — columnas extra**: decisión 2026-09-28 = escribir solo las10 del prompt; evaluar `description`/`slug`/`og_image` **después de ver resultados** de la primera generación (ssg-engine hoy cae a fallback, cero impacto). *2026-09-28*
- [ ] **Sync catch-up de 11 empresas**: el espejo tiene 12 empresas, la hoja 23 — `syncToSupabase` es **por empresa** (filtra `id_empresa` + GLOBAL). Falta correr el loop por cada id faltante para poner el espejo al día. *2026-09-28*
- [ ] **empresa-registro — fase 2**: BRIEF (`brief-engine`) + Activos (`lapvtfu`) para HMP cuando el usuario dé instrucciones. *2026-09-28*
- [ ] **HMP — listing Google Business**: 0 huella web; canal real = WhatsApp. *2026-09-27 · de Analista_Proy*
- [x] **SuitServiHogar — drift SQL**: fuente canónica `supabase/migrations/` — las 3 migraciones faltantes (`price_negotiation`, `antifuga_config`, `decisions_config`) consolidadas idempotentes + `migrations/` archivado con ZIP en `migrations/_archivadas/`. *2026-09-26 → resuelto 2026-10-07 (visto bueno del usuario)*
- [x] **SuitServiHogar — docs de auditoría faltantes**: `09-reglas`, `11-integraciones`, `13-despliegue`, `15-riesgos` (evidencia ≥84%). *2026-10-04 · creados vía `guia-total`+`auditoria`*
- [x] **SuitServiHogar — `AGENTS.md` desactualizado**: `screens/ (7)` → 13. *2026-10-04*
- [ ] **SuitDashboard — instancias faltantes**: 4 manuales, identidad, prompt origen, checklist, `docs/05+06` (tarjeta `documentos: false`). *2026-09-26*
- [x] ~~**SuitOrgPViaje — pendientes de producto**: export/compartir comparativa (hoy solo pantalla), revisar tipo de cambio MXN de referencia (18.5) y refrescar rangos del catálogo `DEST` cuando se desvíen de la realidad.~~ **resueltos 2026-11-12**: botón «Copiar comparación» (portapapeles, feedback «Copiado ✓») + tipo de cambio auto Frankfurter/BCE (misma fuente que SuitBoard) con override manual en `#fx` y cache `pv_fx_usdmxn`. *2026-11-12*
- [ ] **SuitOrgPViaje — refrescar rangos del catálogo `DEST`**: los precios son estáticos; revisar y actualizar rangos cuando se desvíen de la realidad (mantenimiento manual de `app.js`). *2026-11-12*
- [ ] **SuitAddCrediPatro — vigencia del catálogo de programas**: 18 programas verificados 2026-11 (Impulso NL/FOCRECE, NAFIN, fundaciones...); revisar montos, contactos y convocatorias cada ~3 meses o antes de una solicitud real (`SuitAddCrediPatro/app.js` CATALOGO + `MANUAL_TECNICO.md` §5). **Próxima revisión: ~2027-02** (recurrencia programada, no atraso; última verificación 2026-11-12, re-auditada 2026-11-16). *2026-11-12*
- [ ] **SuitAddCrediPatro — evaluación/identidad no aplicadas**: sin `analista-proy` ni `panel-juzgador` (herramienta personal, ver tarjeta); si se decide comercializar → analista-proy + panel-juzgador + `guia-total identidad` + micro-app-saas completo. **Condición: no aplica salvo que se decida comercializar** (decisión del usuario; sin fecha, no es atraso). *2026-11-12*
- [ ] **SuitOrgPViaje — evaluación/identidad no aplicadas**: sin `analista-proy` ni `panel-juzgador` (herramienta interna informativa, ver tarjeta); si se decide comercializar → correr analista-proy + panel-juzgador + `guia-total identidad` + micro-app-saas completo. *2026-11-12*
- [ ] **SuitMisCtas — commit pendiente**: filtros+subtotales en Registro y categorías Seguro-Afore/Prestamo/Transporte (cambios en `index.html` del 2026-11-14) sin commit; usuario debe commitear. *2026-11-14*
- [ ] **SuitMisCtas — rutina de respaldo**: exportar JSON mensual a `SuitMisCtas/respaldos/` (solo localStorage, sin servidor); correr `actualizar-gastos.bat` cuando la tarjeta "Gastos de herramientas" esté vieja. *2026-11-14*
- [ ] **SuitMisCtas — evaluación/identidad no aplicadas**: sin `analista-proy` ni `panel-juzgador` (finanzas personales sin venta, ver tarjeta); si se decide comercializar → correr analista-proy + panel-juzgador + `guia-total identidad` + micro-app-saas completo. *2026-11-14*
- [ ] **Integración profunda `auditoria` ↔ `guia-total`** (hoy solo gancho en MAPA §4/§9). *2026-09-26*
- [ ] **Guía de 1 página SuitServiHogar (cliente/técnico/admin)**: guión de demo para enseñar a clientes — entrada por URL dev, solicitud con tarjeta `4242`, chat de negociación en vivo y monitoreo en Admin Panel. *2026-10-08*
- [ ] **SuitServiHogar — login teléfono v2 (diferido)**: OTP por SMS (Supabase + proveedor), recuperación de contraseña self-service y CAPTCHA en registro — ver ADR-045 (S2/S3). *2026-10-08*
- [ ] **SuitServiHogar — ajuste in-situ residuos**: `cleanup_expired_negotiations()` existe desde la migración 2026-09-15 pero nunca se le adjuntó el `TRIGGER`; y las corridas e2e abortadas dejan filas `sh_price_negotiations` en `phase='IN_SITU' status='pending'` huérfanas (limpieza puntual: `update … set status='expired'`). *2026-10-08*
- [ ] **Push a GitHub**: rama `evasol-supabase-migration` ahead 45 — pendiente de decisión. *2026-09-26*
- [ ] **SuitPoke — publicar con HTTPS + gate de medición (panel-juzgador)**: hostear (itch.io/Poki u otro) y medir con 100-300 jugadores: ≥2 partidas, % rematch, D1 ≥25%, onboarding <60 s. Si falla → pivotar antes de fases 2 (condición 6 del veredicto APROBADO CONDICIONAL). *2026-09-29*
- [ ] **SuitPoke — prueba en dispositivo móvil físico**: instalación PWA real pendiente (requiere HTTPS; en localhost el SW/manifest ya verificados). *2026-09-29*
- [ ] **SuitPoke — identidad corporativa**: `IDENTIDAD_CORPORATIVA.md` no creada (etapa identidad no solicitada; requiere `Analista_Proy.md` que ya existe). *2026-09-29*
- [ ] **prompt-reviewer post-instalación — API_AUTH_TOKEN**: `empresa-registro/SKILL.md:25,44` y `empresa-mascara/SKILL.md:38,76` instruyen POST a GAS sin mencionar `API_AUTH_TOKEN` (regla inmutable 4) — añadir frase de token. *2026-10-03*
- [ ] **prompt-reviewer — panel-juzgador IDs**: workflow usa `mercado|tecnico|riesgo|financiero|juez` vs registry `*-analyst` (agents.yaml:65-109) + `produces: panel_juzgador_reporte.md` sin ruta (artefactos reales en `.suit/logs/panel-juzgador/`). *2026-10-03*
- [ ] **prompt-reviewer — auditoria preguntas/scope**: `SKILL.md:254` permite bloques de ≤10 preguntas (pre-flight ≤3) y fases 5-7 escriben código pese a prometer solo docs. *2026-10-03*
- [ ] **prompt-reviewer — clusters-seo tono**: description "escribe automático" (`SKILL.md:3`) vs F4 "solo tras aprobación explícita" (`SKILL.md:41`) — alinear. *2026-10-03*
- [ ] **prompt-reviewer — ruta `Analista_Proy.md`**: analista-proy escribe "donde indique" (`SKILL.md:63`) vs sintesis-proyecto asume `<Proyecto>/Analista_Proy.md` (`SKILL.md:22`) — fijar convención. *2026-10-03*

- [ ] **SuitDiagNegocio ? operaci?n local pendiente**: validar registro/login y flujo de cuestionario contra Supabase; ejecutar `smoke-auth.js` y `smoke-leads.js`; confirmar `db/schema.sql`, RLS, `LEADS_OWNER_EMAIL` y SMTP. El servicio est? en :3022 y la portada ya carga con Supabase conectado (2026-11-23).

- [ ] **SuitAislador ? uso real**: probar exportaci?n/importaci?n, registrar el Supabase PROD de SuitServiHogar y avanzar el roadmap sin apagar TEST (2026-11-24).

- [ ] **SuitAlmacenamiento — pendiente (roadmap)**: implementar almacenamiento local-first + sincronización para Inglés, SuitMisCtas y Compromisos; acceso PC + teléfono con PWA y Supabase nuevo (Auth + RLS). Hoy las tres apps ya funcionan sin internet en su parte local; lo pendiente es la sincronización. Documento: `SuitAlmacenamiento/ROADMAP.md`. *2026-12-14*

## B. Deuda técnica SuitOS *(absorbida de `tech-debt.yaml`)*

### 🔴 Crítico / Alto (abiertos)

- [~] **TD-014** · *crítico→medio* · APIs de subsistemas sin autenticación — **Fase B aplicada 2026-11-09** (ADR-060): guardia `shared/suit-token.js` en 8 servidores (PedidoExpress, Pos, Productos, Inventarios, Bodega, Cotizador, citas, Reservaciones): mutaciones remotas requieren `X-Suit-Token` o same-origin, bypass localhost, `/webhook*` exento, rate-limit 15min/100. GET sigue abierto (rate-limiteado). **Falta**: auth de sesión real (JWT estándar SuitServiHogar) si algún módulo se expone a internet. *2026-07-09 · actualizado 2026-11-09*
- [ ] **TD-015** · *alto→bajo* · `service_role` "en cliente" — **revisado 2026-11-09**: en realidad es **server-side** (`client.js`/libs de Node: PedidoExpress, Pos, Productos, Inventarios, Bodega, citas, SuitCampanas) → correcto. `SuitDashboard/data.js` = **falso positivo** (el string "service_role" es texto de descripciones de skills, no una key). Ver ADR-060. *2026-07-09 · actualizado 2026-11-09*
- [x] **TD-001** · API keys hardcodeadas en `backend/core.js:13` → **obsoleto 2026-11-09**: lee de Script Properties (`setupOpenRouterKey`), grep `sk-|AIza|hf_` en `backend/` sin hallazgos. *2026-07-05 → cerrado 2026-11-09*
- [ ] **TD-003** · *alto* · `service_role` en cliente (`SuitCampanas/lib/supabase.js`, `citas/db/client.js`). *2026-07-05*
- [ ] **TD-001** · *alto* · API keys hardcodeadas en `backend/core.js:13`. *2026-07-05*
- [ ] **TD-006** · *alto* · Modelo `gemini-1.5-flash` deprecado — migrar a OpenRouter free (`backend/ai_engine.js`). *2026-07-05*

### 🟠 Abiertos (resto)

- [ ] **TD-004** · medio · `syncToSupabase` catch vacío en `backend/utils.js`. *2026-07-05*
- [ ] **TD-005** · medio · GAS URL hardcodeada en `local-server-node.js`, `ssg-engine.mjs`, `orchestrator_client.js`. *2026-07-05*
- [ ] **TD-007** · medio · No hay tests automatizados (raíz). *2026-07-05*
- [ ] **TD-009** · medio · Sin sistema de logging centralizado. *2026-07-05*
- [x] **TD-010** · rate limiting en endpoints públicos → **cerrado 2026-11-09**: `server.js` raíz (ya lo tenía) + SuitServiHogar + los 8 módulos vía `shared/suit-token.js` (ADR-060). *2026-07-05 → cerrado 2026-11-09*
- [ ] **TD-012** · medio · SuitCotizador: migración Supabase pendiente de aplicar (`Documentacion/migrations/001_suit_cotizador.sql`). *2026-07-05*
- [ ] **TD-013** · medio · SuitCotizador: procesos y reglas de precio base para estándares mexicanos pendientes. *2026-07-05*
- [ ] **TD-016** · medio · Probar SuitAI en vivo (`/api/ai/models`, `/api/ai/chat`, circuit breaker, fallback Gemini) — requiere keys en `.env`. *2026-07-09*
- [ ] **TD-018** · medio · Registrar OmniRoute como servicio en `projects.yaml` (gateway IA, puerto 20128, usado por SuitCampanas). *2026-08-27*
- [ ] **TD-008** · bajo · Sin lint/typecheck en raíz. *2026-07-05*
- [ ] **TD-011** · bajo · Sin staging/pre-producción ni rollback documentado. *2026-07-05*
- [ ] **TD-017** · bajo · SuitMistral existe pero sin registrar en `projects.yaml`, sin `.bat`, sin menú. *2026-08-23*

### ⏸ Diferidos (con motivo — no olvidar)

- [~] **FT-006** · *alto, PRIORIDAD usuario* · `opencode-claude-memory` (npm, `kuitos`): memoria persistente compartida OpenCode↔Claude, auto-extracción post-sesión, `.claude/projects/<repo>/memory/`. **Parcial (2026-10-16):** plugin `MemoryPlugin` habilitado en `SuitOrg/opencode.json` (`plugin[]`) — funciona en Windows. **Falta (solo si se usa WSL):** el wrapper/CLI `opencode-memory install` (shell hook) es bash-only → inviable en PowerShell. *2026-08-27*
- [ ] **FT-001** · medio · ComfyUI como motor visual/audio para VIDE (workflows text2img+ControlNet, AnimateDiff, SFX; conectar `generateVideJson()`→MCP). Solo paso 1 (registro) hecho — pausado hasta probar manualmente el pipeline VIDE mejorado. *2026-07-30*
- [ ] **FT-002** · bajo · DaVinci Resolve vía MCP (color grading, mezcla). Pendiente de que la prueba manual del pipeline VIDE muestre gaps que FFmpeg no resuelva. *2026-07-30*
- [ ] **FT-003** · medio · OpenSandbox como backend de ejecución segura para agentes (Docker/K8s, skill, registro, MCP). *2026-08-27*
- [ ] **FT-007** · medio · Headroom (proxy que comprime contexto LLM, ahorro 17-45% tokens): `pip install headroom-ai[proxy]`. *2026-08-27*
- [ ] **FT-004** · bajo · Instalar `addyosmani/agent-skills` (24 skills MIT): `npx skills add addyosmani/agent-skills`. *2026-08-27*
- [ ] **FT-005** · bajo · Instalar `msitarzewski/agency-agents` (148k★ MIT): `npx skills add msitarzewski/agency-agents`. *2026-08-27*
- [ ] **FT-009** · bajo · Imagen+Prompt con Gemini Vision (prompt automático de foto de referencia para Pollinations/SuitComfy/ViRe). *2026-09-04*

### 📡 Monitoreo

- [ ] **FT-008** · OpenCut (`OpenCut-app/OpenCut`) — esperar MCP server / Editor API (reescritura Rust). Verificar cada 2 semanas. *2026-08-30*

### ❓ Decisión pendiente

- [ ] **FT-010** · Poda de MCPs hecha en F3 (2026-09-25) sin acuerdo: `.mcp.json` quitó 10 servers de Claude, `opencode.json` puso `brief`/`neon` en `enabled:false`. **Confirmar: ¿se conserva la poda o se restaura?** (revertir vía git show del commit). *2026-09-25*

## C. Roadmap de productos *(absorbido de `ROADMAP_PENDIENTES.md`)*

- [ ] **SuitTTS**: Edge-TTS voz masculina mexicana · múltiples voces · acentos (MX, ES, AR)
- [ ] **SuitMusic**: integración Sunno AI · BPM configurable · estilos (relajante, energético, cinematográfico)
- [ ] **SuitSubtitles**: subtítulos SRT desde audio · sincronización automática
- [ ] **SuitVideoAssembly**: unir imágenes + voz + música + subtítulos · exportar MP4 final
- [ ] **SuitCampanas**: endpoint `/api/video-completo` · botón en UI para crear video desde guion
- [ ] **grupoevasol.com — hosting** *(encontrado 2026-08-18)*: decidir dónde vive (hoy 2 copias: GitHub Pages + LiteSpeed/cPanel manual → cada fix se sube 2 veces) · si LiteSpeed: automatizar subida (FTP/rsync en CI) · si GH Pages: DNS + `CNAME` · detección de tenant por hostname (hoy sin `?co=EVASOL` cae en la demo genérica)
- [ ] **Seguridad Supabase** *(2026-08-18)*: ~~RLS con `qual: true` en UPDATE/DELETE~~ **CERRADO 2026-11-09** (ADR-060): drop de50 policies en23 tablas + **A3**: sh_* writes acotados a sesión real (`sh_orders` sin "true", messages/feedback con auth, coupons admin-only) — verificado anon-bloqueado (UPDATE/INSERT) + e2e 8/8; rollbacks en `scripts/backup/rls-rollback-*.sql`. **Queda (A4)**: policies `SELECT` (37) e `INSERT` de tablas no-sh siguen permissivas — anon lee/inserta; inventario por tabla y restringir. Rotar token Hugging Face expuesto en `SuitCampanas/.env.test` (nunca estuvo en git, solo local). Si `syncToSupabase` de GAS da *permission denied*, su `SUPABASE_KEY` es anon → usar `SUPABASE_SERVICE_ROLE_KEY` del `.env` raíz. *2026-08-18 · actualizado 2026-11-09*
- [ ] **Limpieza menor**: `open-design/` como gitlink roto (sin `.gitmodules`) · `.claude/skills/browser-act` symlink roto (`SUITORGSTORE01`) → warning en `git status`

## D. Roadmap general *(absorbido de `roadmap.md`)*

- [x] Auth JWT *(completado 2026-07-21)*

## E. Documentos referenciados (el "cómo" — NO son trackers)

| Qué | Dónde |
|---|---|
| Planes de iniciativas diferidas (FT-*, planes SuitOS) | `.suit/memory/pending/plan-*.md` (9 archivos) |
| Deuda profunda por proyecto | `<Proyecto>/docs/15-riesgos-…md` (estándar `auditoria`) |
| Aprendizajes del ciclo | `<Alcance>/CORRECCIONES.md` |
| Sync/depura esperando visto bueno | `<Alcance>/PLAN-SYNC.md`, `PLAN-DEPURA.md` |
| Decisiones arquitectónicas | `.suit/memory/decisions/` (ADRs) |

## F. Cerrados (historial — no borrar)

- [x] ~~**Skills externas**: guion `MAPA.md §10` vacío~~ **rellenado** (2026-10-08): §10 con **28 ajenas instaladas** (`trigger → qué hace`) + 4 pendientes (FT-004 addyosmani, FT-005 agency-agents, FT-006 opencode-claude-memory, SamurAIGPT Generative-Media) · lista máquina `GuiaTotal/SKILLS-AJENAS.json` (la lee `SuitDashboard/scan.js` → columna Origen) · `MAPA_VISUAL` drawer §10 con **lista + filtro rápido** (`check-map-visual OK`)

- [x] TD-002 · API keys en `SuitCampanas/script.js` → movidas a `/api/config/client` (2026-07-10)
- [x] **TD-004 parcial**: `syncToSupabase` ahora diagnostica (key ausente/HTTP≠2xx) en vez de tragarse errores (2026-09-28 → backend/utils.js + core.js)
- [x] **Sync GAS reparado end-to-end**: `SUPABASE_KEY` fijada por el usuario + PK `(id_empresa)` + 15 columnas faltantes agregadas + filtro de headers vacíos + minúsculas/@24 — HMP sincronizado 2 veces sin duplicados (2026-09-28)
- [x] **Registro SuitOS canónico**: las4 skills (`guia-total`, `auditoria`, `empresa-registro`, `clusters-seo`) en `.suit/registry/skills.yaml` con definiciones en `.suit/skills/` (2026-09-28)
- [x] **Piloto cadena HMP COMPLETO** (2026-09-28): `empresa-registro` (5/5 gates aprobados) → `clusters-seo` (5 filas `Config_SEO` +5 fotos Drive) → `paginas-seo` (5 páginas, validación5/0/0, `Config_Paginas` hoja+espejo). PKs creados: `Config_SEO(id_empresa,id_cluster)` y `Config_Paginas(id_empresa,id_pagina)`; espejo saneado (dedupe +4 vacías)
- [x] **Instalada skill `clusters-seo`** + hooks de `empresa-registro` (alta/modificación) + GAS `appendRows`/`subirImagenCte` @25 (2026-09-28)
- [x] **Skill `empresa-mascara` + léxico-usuario + MAPA nivel 4** (2026-09-29): plantilla `GuiaTotal/plantillas/MASCARA_CONFIG_EMPRESAS.yaml` + ejemplo `registro/hmp/MASCARA.yaml` (solo campos obligatorios A + switches C auto|preguntar|skip + toggles D), routing p26, MAPA §1.8 + **§11 fichas operativas** (nivel 4, refs file:line) + **`MAPA_VISUAL.html`** (diagrama de flujo HTML autocontenido — burbujas con iconos/colores, globos de gate, líneas sólidas curvas + punteadas animadas, chips §X; sync MAPA↔HTML por `data-sec` + check `node scripts/check-map-visual.js`: cobertura 15/15 §, conexiones 29/29 OK), barra de avance por paso, AGENTS pre-flight #4 → léxico automático (`.suit/memory/patterns/lexico-usuario.md`). YAML 8/8 OK · inventario TOTAL 177 · dry-run HMP: 0 cambios A+D, 4 pendientes a preguntar.
- [x] **MAPA_VISUAL v3 + drawer de pasos internos** (2026-09-29): capa de decisión AGENTS.md (1 jerarquía→2 pre-flight/léxico→3 routing→4 loader), formas de flowchart (◇ rombo decisión, ▬ pastilla inicio/fin), badges de acción 📁✍️🔄⚡❓∥ en23 burbujas, **click en burbuja § → drawer lateral con pasos internos + acciones GAS (file:line) + skills + archivos** (16/16 secciones con INFO, verificado en DOM: click §1.8/§1.6 → abre, Esc cierra) · check ampliado: cobertura **16/16 §, drawer16/16, conexiones34/34 OK**.
- [x] **Brief HMP escrito y verificado** (2026-09-29): `brief-engine` armó vector de 21 segmentos en `Config_Empresas.logo_url` (2331 chars, validado: 21/21, sin pipes, sin vacíos silentes) con **be-010**: seg1 `Alimentos y Hospitalidad [A]` · seg2 `Restaurantes y Comida Rápida [A]` · seg3 `Comida Rápida [A]` (Analista_Proy id7 + catálogo) — research B: audiencia/dolor/objeciones/competidores MTY (Rappi/UberEats) y RLP (NOM-051 + COFEPRIS) con URLs en `registro/hmp/confianza.json`. Escritura verificada por re-GET + espejo Supabase `len=2331` ✓ · switch C `brief: skip` · artefactos `registro/hmp/{brief,confianza}.json`.
- [x] ~~**Brief HMP — Drive `_brief`**~~ **deferido por estándar** (2026-09-29): `ensureCteFolders` ya no crea `_brief/` ("sin mover por ahora"); artefactos viven en `GuiaTotal/registro/hmp/{brief,confianza}.json`. Reabrir solo si se decide migrar estructuras viejas.
- [x] **Ciclo: estándar activos LAPVTFU en `cte<id>/`** (2026-09-29, ciclo F1→F5): **archivos planos en raíz** `logo01·avatar01·fotoprs01·videos01·testimonios01·fotos01·contenido01.<ext>` (V·T·F multi `02+`, separador `;`, share ANYONE) · `ensureCteFolders` deja de crear `_brief/historial/_activos` (legacy = solo lectura, sin migrar) · lectura dual en `ensureLogo/Avatar/getBriefAssets` · `generateAsset` V·T·F→raíz con auto-increment · **acciones nuevas** `shareCteFile` (compartir lo que sube el usuario) + `setLapvtfuSlot` (slots3-7, escritor único) · SUBCONTRATO-ACTIVOS **v1.1** + skill lapvtfu **v1.1** · deploy **@26→@27** (misma URL) · validación **9/9 PASS** (smoke7/7) · **bug encontrado+fix en caliente**: `_setLapvtfuSlot_` acumulaba1 espacio/escritura → idempotencia rota → trim @27 · evidencia `VALIDACION.md` + `CORRECCIONES.md` (3 aprendizajes) + `PLAN-SYNC.md` (slot6 HMP aprobado).
- [x] ~~Pendientes del estándar~~ **resueltos** (2026-09-29): **espejo** — `syncToSupabase HMP` ejecutado y verificado (`logo_url len=2387`, slot6 ✓) · **migración legacy** — `migrarActivosCte all` ejecutado @28: 3 renombres (`TOPLUXF` avatar01/fotoprs01, `-Suit.Org` avatar01) + 23 `_activos` trashed, 0 errores, IDs/URLs de slots intactos (VALIDACION 6/6). Queda: `_brief/` legacy conservado a propósito ("sin mover") · sidebar GAS verificación manual.
- [x] **Fotos TOPLUXF → slot6** (2026-09-29): `fotos01/02/03.jpeg` (raíz `cteTOPLUXF`, subidas por el usuario) revisadas por lapvtfu → compartidas ANYONE (`shareCteFile`×3) → colocadas en slot6 con `;` (`setLapvtfuSlot`) → 21/21 segs intactos + espejo verificado (`slot6_triple_ok=true`, len3057). VALIDACION 6/6.
- [x] **UI local de la máscara `mascara.html`** (2026-09-29): sitio web servido por server.js — `http://localhost:3001/mascara.html` (bind 0.0.0.0 → celular: `http://192.168.86.71:3001/mascara.html`). Form A (obligatorios) · B (generados, solo lectura) · C (switches leídos del YAML de la empresa) · D (toggles) · **Guardar** = updateRow/appendRows · **Sync espejo** · **Copiar orden de cadena** (arma `máscara <ID> — switches: …` para pegar en el chat). Fix: `f_id_empresa`→`f_id` en el llenado de A. Verificado en DOM: HMP carga A/B/C/D completos.
- [x] **Manual de operación SuitOrg + regla taxonomía→brief** (2026-09-29): **`GuiaTotal/MANUAL_OPERACION.md`** (11 secciones, solo Config_Empresas — datos/ciclo de vida/3 vías de edición/57 campos por bloques con nota `tipo_negocio="giro,flag"` → parte1 = taxonomía/Taxonomía y Brief/cadena switches/modificación clave-no clave/RBAC/quirks/checklist alta). Integración Guía Total: MAPA **§1.9** + nota §5 + **check de mantenimiento en §6** (brief seg1/seg2 vacíos→rellenar, valor real→jamás) · `MAPA_VISUAL` burbuja §1.9 (**check 16/16 §, 34/34 conexiones OK**) · **brief-engine be-010** + paso7 · modo `operacion` + flujo mantenimiento en guia-total (5 modos) + routing (+6 patterns p22). **Dry-run be-010** (`temp/dryrun-brief-tax.js`, 0 escrituras): HMP rellena `industria=Alimentos y Hospitalidad` / `nicho=Restaurantes y Comida Rápida` desde Analista_Proy ✓ · NOET/TOÑOTOQUES valor real → preservado ✓ · TOPLUXF rellena solo seg2 (match exacto "Seguros"=nicho) ✓ · PRPT sin match → PENDIENTE con motivo ✓. YAML 7/7 OK.
- [x] **Dedupe del espejo**: 4 filas parciales (nomempresa=null) respaldadas en `temp/backup-config-empresas-dupes-20260928.json`, rrss fusionado, filas eliminadas — 12/12 empresas únicas (2026-09-28)
- [x] **Piloto empresa-registro HMP**: estructura `cteHMP/` + `fotoagente.jpg` + slogan/mensajes/identidad + 10 campos en GS + espejo Supabase verificado (2026-09-28)
- [x] Instalar skill `auditoria` + routing + MAPA (2026-09-26 → `2d08a58`, `bc2790d`)
- [x] Estandar `docs/` en SuitServiHogar y SuitDashboard + fix `contractFor` (2026-09-26 → `e721f1e`)
- [x] Taxonomías por proyecto creadas (2026-09-26)
- [x] Limpieza SuitServiHogar (ruido borrado, evaluaciones a `docs/`) (2026-09-26)
- [x] Consolidación de pendientes a 4 fuentes (2026-09-26 → este archivo)
- [x] **SuitDashboard — Cerebro "Foco"** (2026-10-21): panel Top 5 pendientes + pills `hace Xd`/`N pend` por tarjeta + drawer "Último hecho/Pendientes" + filtro "con pendientes". Fuentes: `git log` 30d y este archivo (filas `- [ ]`) + `memory/pending/*.md`; validado ronda 3 (PASA 4/4 en `SuitDashboard/VALIDACION.md`). Este archivo ahora alimenta el dashboard — cerrar pendientes aquí refleja el Foco.
- [ ] **SuitCVLO-open** (2026-10-01, ciclo F0->F7): fork open de cvlo-auditor + switch IA ollama -> openrouter -> gemini -> autoclaw (3015, ADR-037, 23 tests OK). PENDIENTE: **corrida real con un lote de cteCVLO1** para contrastar calidad de lectura Ollama local (qwen3.5 vision) vs Gemini/OpenRouter y fijar CVLO_VLM por defecto.
- [ ] **SuitCVLO-open: OPENROUTER_API_KEY inválida** (2026-10-01): en la corrida real devolvió 401 User not found, así que el eslabón 2 de la cadena nunca funciona. PENDIENTE: renovar la key o vaciarla para que el switch la salte limpio.
- [ ] **SuitCVLO-open: DEEPSEEK_API_KEY** (2026-10-01): AutoClaw eliminado de la cadena (ADR-038) y metido DeepSeek como eslabón 2, pero falta la key. PENDIENTE del usuario: alta en https://platform.deepseek.com (Sign Up con email o GitHub, sin tarjeta) → API Keys → Generate → pegar en SuitCVLO-open/.env como DEEPSEEK_API_KEY (el grant son 5M tokens / 30 días).
- [ ] **SuitCVLO-open: DeepSeek sin saldo** (2026-10-01): la key ya existe en .env y es válida (pasó del 415 al 402) pero la plataforma responde Insufficient Balance → sin grant en esa cuenta. PENDIENTE: revisar Billing en platform.deepseek.com (¿caducó el grant de 5M?) o recargar; mientras tanto el único eslabón funcional es Ollama local (~456 s/foto). OPENROUTER/GEMINI desactivados a propósito por .env vacío.
- [ ] **SuitCVLO-open: 14 PINs del KML se descartan** (2026-10-03, hallazgo documentado en `SuitCVLO-open/docs/DECISIONES-TECNOLOGICAS-OOH.md` §7): `cargar_pines()` acepta 286 de 300 placemarks; la capa COMPETENCIA usa `COORDENADAS: lat,lon` en vez de LATITUD/LONGITUD → COM-11/15/16/19/20/21… nunca cruzan con ninguna foto. 14/14 tienen coordenadas parseables → arreglable en ~6 líneas de `motor._pines_desde_kml`. NO arreglado a propósito.
- [x] **SuitCompromisos - condiciones panel-juzgador** (2026-11-03, CERRADAS): APROBADO CONDICIONAL 6.75/10. Hechos en esta pasada: fila suit-compromisos actualizada en projects.yaml (server :8138 + sync real) y projects.yaml REPARADO (50 FFFD a 0, rebuild desde bloques limpios); puertos 8137/8138 agregados a AGENTS.md; server.log gitignorado; smoke node --check + /api/health 200; docs/MANUAL_TECNICO.md + tarjeta registro + proposal.md. cond.2 token X-Suit-Token + Origin:null eliminado + scope split events/full ✓, cond.3 /api/backup automatico (debounce 5s, backups/ keep 30) ✓, cond.5 SPOF SA aceptado y documentado (server.js + MANUAL 5) ✓, smoke 9/9 (health/status/401/403/backup/token) ✓. ABIERTO: revalidacion manual crear->sync->borrar en Calendar. Detalle: .suit/logs/panel-juzgador/veredicto.md
