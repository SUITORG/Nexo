# 11 — Integraciones y contratos · SuitProspectos

> Auditoría: 2026-11-02 · Ver ADR-059 para la decisión de migración.

---

## 1. Google Places API (New)

### Contrato de solicitud

```
POST https://places.googleapis.com/v1/places:searchText
Content-Type: application/json
X-Goog-Api-Key: <GOOGLE_MAPS_API_KEY>
X-Goog-FieldMask: <lista abajo>
```

```json
{
  "textQuery": "<término> en <zona>, <ciudad>",
  "languageCode": "es",
  "maxResultCount": 20,
  "pageToken": "<solo en paginación>"
}
```

**Field mask actual** (definido en `FIELD_MASK`, `prospect.js`):

```
places.id, places.displayName, places.formattedAddress,
places.nationalPhoneNumber, places.internationalPhoneNumber,
places.websiteUri, places.rating, places.userRatingCount,
places.types, places.primaryTypeDisplayName, places.editorialSummary,
places.location, places.googleMapsUri, places.regularOpeningHours,
places.priceLevel, places.businessStatus, places.reviews,
nextPageToken
```

> Field mask = **qué se factura**. Pedir menos campos baja el SKU.

### Contrato de respuesta → mapeo interno

`fromNewPlace()` normaliza al shape legacy para no reescribir las heurísticas:

| Places API (New) | Shape interno (legacy) |
|---|---|
| `id` | `place_id` |
| `displayName.text` | `name` |
| `formattedAddress` | `formatted_address` |
| `nationalPhoneNumber` / `internationalPhoneNumber` | `formatted_phone_number` / `international_phone_number` |
| `websiteUri` | `website` |
| `userRatingCount` | `user_ratings_total` |
| `editorialSummary.text` | `editorial_summary.overview` |
| `location.{latitude,longitude}` | `location.{lat,lng}` |
| `googleMapsUri` | `url` |
| `regularOpeningHours` | `opening_hours` |
| `priceLevel` (`PRICE_LEVEL_*`) | `price_level` (1-4) |
| `reviews[].text` (string) | `reviews[].text` (string) |
| `primaryTypeDisplayName.text` | `primary_type` |

### Paginación

- `nextPageToken` en la respuesta → `pageToken` en la siguiente llamada.
- **Espera obligatoria ~2 s** antes de reusar el token.
- Tope: **3 páginas** por término.

### SKU, free caps y coste

| Campo pedido | SKU | Gratis/mes |
|---|---|---|
| Sin `reviews` ni `editorialSummary` | Places API Text Search **Pro** | **5.000** |
| Con `reviews` / `editorialSummary` | Places API Text Search **Enterprise** (+ Atmosphere) | **1.000** |

Estado actual: **se piden reviews** → SKU Enterprise → **1.000 llamadas gratis/mes**.
Con ~3 llamadas por corrida (1 por sinónimo) ≈ **300 corridas/mes gratis**. Volumen interno: $0.

> Free caps desde el **1-mar-2025** (reemplazan el crédito mensual de $200). Resets el día 1 de cada mes, medianoche PT.

### Límites y errores

| Condición | Comportamiento del módulo |
|---|---|
| HTTP ≥ 400 | lanza `Error` con `error.message` → `stderr` + `exit 1` |
| Sin `GOOGLE_MAPS_API_KEY` | mensaje claro + `exit 1` antes de llamar |
| Timeout 20 s | `req.destroy(Error)` → mismo manejo |
| `ZERO_RESULTS` | `places: []` → mensaje "No se encontraron resultados" y `exit 0` |

**Distinción explícita**: error de Google ≠ 0 resultados (antes eran indistinguibles).

### Estado de la API

- **Legacy**: cerrado a proyectos GCP nuevos desde **octubre 2026**; existentes siguen soportados.
- **New**: obligatorio para este módulo (no había key previa).

---

## 2. Supabase — catálogo de nichos

| | |
|---|---|
| **Tablas** | `industrias`, `nichos` |
| **Relación** | `nichos.industrias` (FK usada con `industrias!inner`) |
| **Filtro** | siempre `activo = true` |
| **Acceso** | `SUPABASE_SERVICE_ROLE_KEY` — **bypassa RLS** (riesgo conocido, tratado como secreto de alto nivel) |
| **Operaciones** | solo `SELECT` — sin escritura, sin soft delete, sin IDs secuenciales |

### Consultas

```js
// lista completa (para --list)
.from('industrias').select('*, nichos(*)').eq('activo', true).eq(...)

// lookup por slug (camino principal)
.from('nichos').select('*, industrias!inner(categoria)')
  .eq('valor', valor).eq('activo', true).maybeSingle()

// fallback por etiqueta humana (evita .or() de PostgREST por el escaping)
.from('nichos').select('*, industrias!inner(categoria)').eq('activo', true)
  → búsqueda por JS: etiqueta.toLowerCase() === entrada.toLowerCase()
```

**Campos usados de `nichos`**: `valor`, `etiqueta`, `sinonimos[]`, `especializaciones[]`, `activo`, `industrias.categoria`.

> Nota: `activo` se consulta con `.eq('activo', true)` (boolean) y funciona — a diferencia del caso conocido de Supabase donde llega como string `"true"` desde otras rutas.

---

## 3. Web del negocio (scrapeo de redes sociales)

| | |
|---|---|
| **Cuándo** | por cada lugar con `websiteUri` |
| **Qué** | regex sobre el HTML buscando facebook, instagram, twitter/x, tiktok, youtube, linkedin, whatsapp |
| **Timeout** | 10 s |
| **Redirects** | hasta 3 |
| **Fallo** | devuelve `{}` — **no bloquea** ni aborta la corrida |
| **Coste** | $0 (HTTP directo, sin API) |

---

## 4. Presupuesto y control de coste

| Mecanismo | Dónde |
|---|---|
| Field mask mínimo | `FIELD_MASK` — solo se factura lo pedido |
| `--limite N` (default 20) | tope de sitios analizados por corrida |
| Paginación ≤ 3 páginas/término | `searchAll()` |
| ≤ 5 términos de búsqueda | `searchTerms.slice(0, 5)` |
| Contador de llamadas | `llamadasGoogle`, impreso al final de cada corrida |
| Budget alert GCP a $1 | **recomendado, pendiente de configurar** (gratis) |

---

## 5. Salida

| Formato | Ruta | Detalle |
|---|---|---|
| Markdown | `SuitProspectos/reportes/<nombre>.md` | tabla + sección de detalles |
| CSV | `SuitProspectos/reportes/<nombre>.csv` | mismas 12 columnas, `\r\n`, todo entre comillas |

Ambos ignorados por git (`SuitProspectos/reportes/` en `.gitignore`) — el repo se publica entero en GH Pages.
