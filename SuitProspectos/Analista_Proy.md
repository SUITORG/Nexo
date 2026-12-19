# Analista_Proy — SuitProspectos

> Investigado: 2026-11-02 | Fuentes consultadas: 12

## Resumen ejecutivo

**Veredicto de viabilidad: MEDIA** — como herramienta interna de SuitOrg es apta (coste $0, catálogo de nichos en español que ningún competidor tiene); como producto para vender, el mercado está saturado con 10+ herramientas con free tier agresivo. El riesgo #1 es el **coste y la fragilidad de la API de Google**: hay casos documentados de facturas de $10K en 4 días, y el diferencial real (análisis de reseñas) depende de un campo que factura en el SKU más caro.

## Clasificación sugerida

- **Industria:** Sales Tech / Generación de leads B2B (software de prospección comercial). *Justificación: el producto transforma datos públicos de Google Maps en listas de contactos accionables para outreach — patrón propio de la categoría "lead generation / data enrichment".*
- **Nicho:** Prospección de **negocios locales** (local business lead gen) por industria + ciudad. *Justificación: todos los competidores del benchmark operan exactamente en este nicho ("niche + city" es la unidad de trabajo universal).*
- **Especialización:** **Análisis y priorización** (no extracción) de prospectos en **español / LatAm**: taxonomía curada de industrias-nichos-especializaciones + lectura de reseñas para decir *por qué* y *a quién* vender, no solo *a quién*.
- **Hipótesis inicial vs hallazgo:** la clasificación se **mantuvo**; lo que **cambió** fue el ángulo diferencial — la hipótesis inicial era "encontrar negocios" (mercado saturado, ver Pilar 2), la evidencia empuja a "analizar y priorizar" (hueco real, ver Pilar 4).

## Pilar 1 — Fundamentos expertos del sector

- **El pipeline mínimo es estándar y ya está definido por el mercado**: buscar por *industria + ciudad*, poner los campos en una tabla, y **exportar a CSV/Excel para CRM**. Ese es el 100% de las herramientas comparadas. *(BluTec Scout, 2026-10: "should do three things: find listings by industry and city, put the fields in a table, and let you export".)*
- **La API oficial es cara a escala y barata a bajo volumen.** Google reemplazó el crédito de $200/mes por *free usage caps* por SKU (Essentials 10K, Pro 5K, Enterprise 1K gratis/mes) el 1-mar-2025; el SKU de Text Search con `reviews` (Atmosphere) cae en Enterprise (1K/mes). *(developers.google.com `billing-and-pricing/march-2025`; mapsplatform.google.com blog 2025-03-06.)*
- **Legacy ya no es opción**: desde octubre 2026 Places API (Legacy) no puede habilitarse en proyectos GCP nuevos. Cualquier herramienta nueva debe usar Places API (New) con **field mask** para controlar el coste. *(developers.google.com `legacy/overview-legacy`, act. 2026-10-30; `legacy/migrate-overview`.)*
- **La filtración/qualificación es lo que convierte datos en leads.** El playbook de Outscraper es explícito: filtrar por *sin web*, *rating < 3.8*, *review count < 30* — y advierte que saltarse el filtrado es "por qué las tasas de conversión del outreach se quedan bajas aunque los datos sean buenos". *(outscraper.com, guía 2026-05-03.)*
- **Principio innegociable para este módulo**: sin field mask y sin tope por corrida, el coste no está acotado — y el riesgo de factura es real, no teórico (ver Pilar 3).

## Pilar 2 — Productos de éxito del sector

### Outscraper — referencia de la categoría
- Qué hace bien: extracción + enriquecimiento (email, redes, insights), export CSV/JSON/XLSX, pay-as-you-go.
- Patrón replicable: **campos de contacto son obligatorios** — su propia tabla de producto lista `email` y `social media profiles` junto a nombre/dirección/teléfono.
- Señal: Trustpilot/G2 con reviews mixtas — ver Pilar 3.

### MapSieve ($19/mo Pro, $49 Agency)
- Qué hace bien: no vende datos, vende **prioridad** — "scores each business on fixable weaknesses… no website, weak reviews, slow site, AI-invisibility" y entrega el motivo por el que pierden clientes.
- Patrón replicable: **el score es el producto**, los datos son la materia prima. Confirma que el hueco está en el *análisis*, no en la extracción.

### MapLead Pro (free 3 búsquedas / Pro $19.90) · MyLeadPilot (free 100 leads/día) · GLeads (extensión gratis, sin API key)
- Qué hacen bien: **cero fricción de entrada** y export CSV/Excel/JSON en todos.
- Patrón replicable: `--limite`/día y deduplicación anunciados como features de venta ("Smart Deduplication", "Place ID deduplication").

### Lobstr.io / Apify (para desarrolladores)
- Qué hacen bien: API + webhooks + integraciones Make/Zapier/n8n, 87 campos por lead.
- Patrón replicable: generan **una URL de búsqueda por zipcode** para sortear el techo de 60 resultados — equivalente a nuestra paginación + multi-término.

### Tabla comparativa

| | SuitProspectos | Outscraper | MapSieve | MapLead Pro | GLeads |
|---|---|---|---|---|---|
| Precio | **$0** (interno) | pay-as-you-go | $19-49/mo | $0 → $19.90/mo | gratis |
| Fuente | API oficial | scraping | scraping | scraping | extensión (sin key) |
| Export CSV | ✅ | ✅ | ✅ | ✅ | ✅ |
| Email del sitio | ❌ | ✅ | ✅ | ✅ | ❌ |
| Radio/filtro geo | ✅ | ✅ | — | — | — |
| Score / priorización | ✅ (presencia digital) | ❌ | ✅✅ | ❌ | ❌ |
| Análisis de reseñas | ✅ (resumen) | ❌ (datos crudos) | parcial | ❌ | ❌ |
| Taxonomía de nichos en español | ✅✅ | ❌ | ❌ | ❌ | ❌ |
| Dedupe por place_id | ✅ | ✅ | — | ✅ | ✅ |

## Pilar 3 — Necesidades reales de los usuarios

### Frustraciones frecuentes
- **La factura se dispara sin aviso.** Reddit r/webdev: *"HELP PLEASE!!! I got a bill close to $10k after working with the Google Maps API in 4 days"* — **1.2K upvotes, 654 comentarios**. Es el hilo con más engagement de toda la búsqueda.
- **Los datos "encontrados" no son utilizables.** Review de Outscraper citada por SalesForge: *"two searches returned 287 results but only 30 were unique and usable"* — **<10.5% útiles** en ese test. El dedupe no es un detalle, es el 90% del valor.
- **Coste por request se compone.** Un usuario reporta pasar de $900/mes a $99/mes al salir de la API por-request para batch de leads (Medium, 2026-06) — señal de que el modelo por-request duele justo en el volumen que un equipo de ventas necesita.
- **Límites diarios arbitrarios.** Quejas contra D7 Lead Finder (15 búsquedas/día en su plan de $44.99) — el usuario quiere volumen cuando arma campaña en varias ciudades.

### Lo que piden y no existe
- **Exportar sin pelear**: "No native data export (CSV, Excel, or otherwise) — you must build this yourself" es listado como limitación explícita de la API de Google *(leads-sniper.com)*. Cualquier tool que lo resuelve gana.
- **Saber a quién llamar primero**, no tener 2,000 filas. MapSieve y ProspectFlows cobran por el score, no por el dato.
- **Deduplicación confiable** como feature de venta (GLeads y MapLead Pro la anuncian).

### Quéjas de productos que fracasaron
- Outscraper: lentitud de API y poca profundidad de fuentes (SalesForge, 2026-08).
- Scrapers en general: se rompen cuando Google cambia la interfaz — coste oculto de mantenimiento *(Medium, 2026-06: "40–60 hours to build and test… every time Google changes their interface").*

## Pilar 4 — Tendencias, oportunidades y posicionamiento

### Tendencias actuales
- **De "scraper" a "prospecting engine"**: el discurso de venta ya no es "extrae datos" sino "escanea, puntúa y prioriza" (MapSieve, ProspectFlows).
- **Enriquecimiento de contacto como standard**: email del sitio + redes en la misma corrida.
- **IA-visible / GEO** como nuevo filtro de calificación: MapSieve añade "AI-visibility" — quién es citado por los asistentes de IA al preguntar "mejor X cerca de mí".
- **API oficial como ventaja de compliance**: MapLead/MapsToLead venden "official Google Places API — not scraping" como diferenciador legal.

### Huecos sin cubrir
1. **Español / taxonomía por industria**: todos los competidores usan keyword+ciudad crudos. SuitProspectos tiene `industrias → nichos → especializaciones` con sinónimos en Supabase — **ninguno de los 8 competidores comparados lo ofrece**.
2. **Lectura de reseñas, no volcado**: los demás exportan el texto crudo;SuitProspectos ya resume *puntos fuertes* y *público objetivo*.
3. **Coste predecible a volumen interno**: con free caps + field mask + `--limite`, el módulo corre gratis donde un competidor cobraría.

### Perfiles de usuario más interesantes
- **Agencia local de SEO/web design** que busca "negocios sin web" en su ciudad → el filtro de mayor conversión del sector.
- **Freelance / SDR** que arma 1 lista por cliente y semana → encaja con `--limite` y CSV.
- **Uso interno SuitOrg** (prospección propia) → el caso ya validado, sin dependencia de mercado externo.

### Ángulo diferencial recomendado
**No competir en extracción.** Posicionar como *analizador de prospectos en español*: taxonomía curada + score de presencia digital + resumen de reseñas → entregar una lista **corta y priorizada** con el motivo de contactar, no un volcado de 500 filas.

## Evidencia desconfirmatoria

*Obligatorio — los mejores argumentos en contra:*

1. **Mercado saturado y con free tier agresivo.** 8-10 herramientas directas comparadas, varias gratis (GLeads sin API key, MyLeadPilot 100 leads/día, MapLead 3 búsquedas). Diferenciarse en "encontrar negocios" es inviable.
2. **El coste de la API es el riesgo estructural.** Caso documentado de $10K en 4 días (Reddit, 1.2K upvotes). Sin budget alert y sin tope, un bug en bucle = factura real. El módulo ya tiene `--limite` + contador, pero **el budget alert de GCP sigue sin configurar**.
3. **El diferencial depende del campo más caro.** `reviews`/`editorialSummary` son SKU Enterprise (1.000 gratis/mes en vez de 5.000). Si Google lo recorta o el volumen crece, el diferencial se encarece.
4. **Riesgo de ToS**: Google restringe ciertos usos de bulk/caching de resultados de Places. Un producto comercial con reventa de estos datos tiene riesgo legal que un uso interno no tiene.
5. **Sin email extractor no se puede prometer "lista lista para outreach"** — y es exactamente lo que todos los competidores prometen. Mientras esté en backlog, la propuesta de valor queda a medias.
6. **La precisión del radio por mediana es una aproximación**, no el centro geocodificado — puede decepcionar a quien espera "3 km del centro de Monterrey".

## Veredicto

- **Viabilidad: MEDIA**
- **Riesgo #1:** coste/fragilidad de la API de Google (facturas inesperadas + campo `reviews` en el SKU más caro) — mitigable con budget alert + `--limite`, pero no eliminable.
- **Siguiente paso recomendado:** crear la key con Places API (New) + **budget alert a $1** (gratis), correr `node SuitProspectos/prospect.js --ciudad Monterrey --nicho restaurantes --radio 3 --limite 5` y verificar (a) que `reviews` llega en Text Search (New) y (b) el CSV se abre limpio. Coste de esa validación: $0 dentro de los free caps.

---

**Handoff:** veredicto *media* → `Analista_Proy.md` es insumo directo de la fase 0 del ciclo (creación de `CONTRATO.md`). Sugerencia: `/ciclo SuitProspectos`.
