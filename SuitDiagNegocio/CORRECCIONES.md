# CORRECCIONES — SuitDiagNegocio

## 2026-11-23 — La app abría en blanco

**Síntoma:** `http://127.0.0.1:3022/` respondía 200, pero `#app` quedaba vacío y la consola decía `Falta /config.js — revisa SUPABASE_URL y SUPABASE_ANON_KEY`.

**Causa:** el servidor cargaba solo el `.env` de `SuitDiagNegocio/`, que no existe. Las claves están en el `.env` de la raíz de `SuitOrg`.

**Corrección:** `server.js` ahora carga primero el `.env` de la raíz y luego el `.env` local del proyecto con prioridad. Se reinició el servicio.

**Evidencia:** `/api/health` ahora devuelve `supabase: true` y `service_role: true`; la portada renderiza sin errores JS.

## 2026-11-23 — Servicio detenido

**Síntoma:** el puerto 3022 no aceptaba conexiones.

**Acción:** se levantó `SuitDiagNegocio` con `node server.js` desde su carpeta y se verificó el health.

**Nota:** si se reinicia la máquina, hay que levantarlo con `abrir.bat` o `node SuitDiagNegocio/server.js`; todavía no está agregado al arranque automático de MASTER.
