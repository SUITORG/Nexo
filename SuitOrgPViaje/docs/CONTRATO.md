# CONTRATO - SuitOrgPViaje
Alcance: `SuitOrgPViaje/` · Contrato padre: ninguno (herramienta interna, no tenant) · Fecha: 2026-11-12

## Propósito
Planeador de viajes meramente informativo: a partir de origen + múltiples destinos (sin obligación de regresar al origen), muestra itinerario con estimados de vuelo por distancia y opciones por destino (tours, por mi cuenta, alimentos, hospedaje, transporte) con rangos de precio aproximados, y permite comparar varios viajes lado a lado. Pestaña «Proximo Viaje» de MASTER.html.

## Stack y ejecución
- Lenguaje / runtime: HTML + JavaScript vanilla (sin frameworks, sin build, sin servidor)
- Comandos: abrir `SuitOrgPViaje/index.html` (vía MASTER.html :8137 o file://) · sintaxis `node --check SuitOrgPViaje/app.js` · smoke manual (ver `MANUAL_PRUEBAS.md`)
- Variables de entorno requeridas: **ninguna**

## Datos y multi-inquilino
- Consume `Config_Empresas`: **no** (`id_empresa: null`, herramienta interna personal)
- Motor de datos: catálogos estáticos en `app.js` (`AEROS` 22 aeropuertos, `DEST` 14 destinos + `GENERICO`) + `localStorage['pv_viajes_v1']` (viajes guardados) y `localStorage['pv_fx_usdmxn']` (último tipo de cambio)
- Multi-tenant: N/A (un solo usuario, datos solo en su navegador)

## Límites
- Puede modificar: `SuitOrgPViaje/**`
- No debe tocar: nada fuera del alcance; no añadir APIs de booking/pagos ni frameworks
- Dependencias: `MASTER.html` (1 botón); registra en `.suit/registry/projects.yaml` y `GuiaTotal/registro/suitorgpviaje.yaml`

## Invariantes (no romper nunca)
1. **Meramente informativo**: los precios son rangos aproximados de referencia; nunca presentarlos como cotización, reserva ni precio real
2. Única llamada de red: tipo de cambio USD→MXN vía Frankfurter/BCE (`api.frankfurter.dev`, keyless — misma fuente que SuitBoard); fallback cache local → 18.5. Sin CDN ni APIs de booking/pagos
3. Vanilla JS (regla inmutable #7); `node --check app.js` tras cada edición
4. Datos de viajes solo en `localStorage` del usuario — no se transmiten a ningún servidor
5. `noindex, nofollow` mientras sea herramienta interna (regla EvaSol)

## Definición de terminado
- `node --check app.js` OK y smoke manual en navegador sin errores de consola
- Commit por fase y ADR si hay cambio arquitectónico

## Cambios
- 2026-11-12: contrato inicial (guia-total, etapa construcción) — verificado contra código: `index.html`, `app.js`; ADR-062
- 2026-11-12: +tipo de cambio auto (Frankfurter/BCE, editable manualmente) y botón «Copiar comparación» — invariantes #2 ajustado en consecuencia
