# VALIDACION — SuitDiagNegocio

Fecha: 2026-11-23 · Contrato: `SuitDiagNegocio/docs/CONTRATO.md` · Ronda: 1

| ID | Verifica | Comando o acción | Resultado observado | Veredicto |
|----|----------|------------------|---------------------|-----------|
| V1 | Servicio responde en el puerto correcto | `GET http://127.0.0.1:3022/api/health` | `{ ok: true, modulo: "SuitDiagNegocio", puerto: 3022, supabase: true, service_role: true }` | PASA |
| V2 | Portada renderiza con configuración de Supabase | Playwright `http://127.0.0.1:3022/` | Título correcto; `#app` con contenido; `SUIT_CONFIG` con URL y anon key; 0 errores JS | PASA |
| V3 | Carga del `.env` raíz como respaldo | Arranque desde `SuitDiagNegocio/` sin `.env` local | `/api/health` ya reporta Supabase conectado | PASA |
| V4 | Enlace de Varios apunta al servicio correcto | Revisión de `Varios/index.html` | `href="http://127.0.0.1:3022/"` | PASA |
| V5 | Sintaxis del servidor | `node --check SuitDiagNegocio/server.js` | Sin errores | PASA |
| V6 | Bot?n Volver al men? anterior | Playwright: clic en `Volver` desde `:3022` | Llega a `Varios/index.html` y muestra SuitDiagNegocio | PASA |

## Evidencia

- V1: salida real del endpoint después de reiniciar el servicio.
- V2: captura `suitdiagnegocio-funcionando.png`; la app muestra la portada, no el estado “Falta /config.js”.
- V3: el proceso se inició desde `SuitDiagNegocio/` y cargó el `.env` de la raíz.
- V4: la tarjeta independiente de Varios quedó enlazada al puerto 3022.

## GAPs (no verificable ahora)

- Registro/login real contra Supabase: no se creó una cuenta de prueba.
- `smoke-auth.js`, `smoke-leads.js` y envío SMTP: no ejecutados en esta ronda.
- Esquema `db/schema.sql` aplicado en Supabase: no verificado desde este equipo.
- Flujo completo de cuestionario/informe: no recorrido con datos reales.

## Veredicto global

**PASA CONDICIONAL** — el servicio abre y está configurado, pero faltan pruebas autenticadas y confirmar el esquema/SMTP antes de considerarlo operativo.
