# 04 — Inventario del sistema · SuitProspectos

> Auditoría: 2026-11-02 · Ruta: `SuitProspectos/` · Tipo: CLI (sin servidor, sin puerto)

## Qué es

CLI de prospección comercial: dado un **nicho** (catálogo Supabase) y una **ciudad**, busca establecimientos en Google Places, los analiza con heurísticas por keyword y escribe un reporte Markdown + CSV.

```
args CLI → Supabase (industrias/nichos) → Google Places API (New)
         → scrapeo de la web (redes sociales) → heurísticas → reportes/*.md + *.csv
```

## Tecnologías detectadas

| Componente | Tecnología | Evidencia |
|---|---|---|
| Runtime | Node.js (CommonJS, sin `"type": "module"`) | `package.json` |
| Código | 1 archivo, ~700 líneas | `prospect.js` |
| Dependencias | `@supabase/supabase-js`, `dotenv` | `package.json` → `dependencies` |
| Base de datos | Supabase (PostgREST) — solo lectura | `listIndustrias()`, `findNicho()` |
| API externa | Google Places API (New) | `searchText()` → `places:searchText` |
| HTTP propio | `https`/`http` de Node (sin axios/fetch) | `httpGet()`, `httpPost()` |
| Salida | Markdown + CSV escritos a mano | `fs.writeFileSync` |

## Servicios y variables de entorno

| Variable | Uso | Estado |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | Places API (New) | ❌ **no existe en ningún `.env`** — bloquea la corrida real |
| `SUPABASE_URL` | Catálogo de nichos | ✅ en `.env` raíz |
| `SUPABASE_SERVICE_ROLE_KEY` | Catálogo de nichos (bypassa RLS) | ✅ en `.env` raíz |

El script carga `.env` propio y, si no existe, cae al de la raíz (`prospect.js:8-14`).

## Puntos de entrada

| Comando | Qué hace |
|---|---|
| `node prospect.js --help` | Ayuda |
| `node prospect.js --list` | Lista industrias + nichos del catálogo |
| `node prospect.js --ciudad X --nicho Y [--radio N] [--zona Z] [--especializacion E] [--limite N] [--output N]` | Corrida completa |
| `node prospect.js --selftest` | Checks locales (sin red ni key) |

No hay servidor HTTP, no hay puerto, no hay `.bat` launcher — aplica la regla "CLI ≠ módulo con servicio".

## Dependencias externas en runtime

1. **Supabase** — tablas `industrias`, `nichos` (solo lectura, filtrado por `activo = true`).
2. **Google Places API (New)** — `places:searchText`.
3. **Web de cada negocio** — `GET` al `websiteUri` para extraer redes sociales (0 resultados si falla; no bloquea).

## Estado de calidad

| Área | Estado | Evidencia |
|---|---|---|
| Sintaxis | ✅ | `node --check prospect.js` |
| Checks automatizados | ✅ parcial | `--selftest` (formatCell, csvCell, haversine, median, filterByRadius, fromNewPlace) |
| Pruebas de integración | ❌ | no hay; requiere key real |
| Lint / typecheck | ❌ | no existen en el repo (regla conocida de SuitOrg) |
| Índice de funciones | ✅ | `INDEX_FUNCIONES.md` → `SuitProspectos/prospect.js` |
| Registro SuitOS | ✅ | `.suit/registry/projects.yaml` → `suit-prospectos` |
| Git | ⚠️ | carpeta **sin trackear** (`??`); renombrada desde `Prospectos/` sin commitear |
| Seguridad | ⚠️ | `reportes/` ahora gitignored; el repo se publica entero en GH Pages |

## Hallazgos de la auditoría (2026-11-02)

| # | Hallazgo | Evidencia | Estado |
|---|---|---|---|
| H1 | Sin `GOOGLE_MAPS_API_KEY` — el módulo no puede correr | prueba en vivo: exit 1 | abierto (Fase 0) |
| H2 | Endpoints Legacy incompatibles con proyecto GCP nuevo | ADR-059 | **resuelto** (migración a New) |
| H3 | `--radio` inoperante (`location=null`) | `prospect.js` viejo: `searchPlaces(q, null, radio)` | **resuelto** (haversine) |
| H4 | Sin dedupe ni paginación | tope duro de 20 | **resuelto** |
| H5 | `formatCell` no escapaba `\|` / saltos | rompía la tabla MD | **resuelto** |
| H6 | `httpGet` sin timeout ni redirects | cuelga con webs lentas | **resuelto** |
| H7 | Sin CSV (competencia lo da todos) | benchmark | **resuelto** |
| H8 | `AGENTS.md` apuntaba a `prospectos/` (carpeta real `SuitProspectos/`) | `AGENTS.md:213` | **resuelto** |
| H9 | No registrado en SuitOS registry | — | **resuelto** |
| H10 | `.suit/registry/models.yaml:34` apunta a un modelo inexistente | `opencode/deepseek-v4-flash-free` | abierto |
| H11 | 50 `U+FFFD` de encoding en `projects.yaml` (pre-existente) | bytes cp1252 crudos | abierto |

## Fuera de alcance (backlog)

- Extracción de **emails** del website (lo tiene toda la competencia del benchmark).
- Filtros de calificación por CLI (`--sin-web`, `--rating-min`) — el query de mayor conversión.
- Exportación a Google Sheets / CRM.
