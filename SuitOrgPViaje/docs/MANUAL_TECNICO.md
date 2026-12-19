# MANUAL TÉCNICO - SuitOrgPViaje

> **Para qué sirve este manual:** documenta cómo está construido el módulo, cómo se ejecuta, cómo se actualiza el catálogo de precios y cómo se diagnostica. 
> **Audiencia:** backend — desarrollador o administrador técnico del proyecto.
> **Versión:** 1.0 · **Última actualización:** 2026-11-12 · **Stack:** HTML+JS vanilla · **Puerto(s):** ninguno (estático)

---

## Para qué sirve este manual (detalle)

Manual de mantenimiento y configuración: arquitectura, datos, actualización del catálogo y recuperación. No cubre el uso de la interfaz (`MANUAL_CLIENTE.md` / `MANUAL_PROVEEDOR.md`) ni solo pruebas (`MANUAL_PRUEBAS.md`).

## Resumen en corto (tabla técnica)

| Aspecto | Qué es |
|---|---|
| **Alcance** | Carpeta `SuitOrgPViaje/` — módulo independiente (no SPA) |
| **Tipo** | Aplicación web estática local (herramienta interna) |
| **Frontend** | HTML + JS vanilla (`index.html` + `app.js`), estilo RUCP oscuro |
| **Backend** | Ninguno (sin servidor, sin APIs) |
| **Base de datos** | `localStorage['pv_viajes_v1']` (viajes guardados) + catálogos estáticos en `app.js` |
| **¿Google Sheets?** | no |
| **Configuración** | Ninguna — todo en el código (`AEROS`, `DEST`, `GENERICO`, `MXN`) |
| **Para correrlo** | MASTER.html → pestaña «Proximo Viaje» (o abrir `index.html` directo) |

## 1. Arquitectura general

```text
[MASTER.html iframe] → [index.html] → [app.js] → [localStorage del navegador]
                                     ↘ [catálogos AEROS/DEST/GENERICO (en código)]
                                     ↘ [api.frankfurter.dev — solo tipo de cambio USD→MXN]
```

- `index.html`: layout y estilos; `app.js`: datos + lógica + render (funciones puras de cálculo: `haversine`, `estVuelo`, `totales`, `totalesDe`).
- Vuelo estimado: distancia haversine entre coordenadas de `AEROS` → rango `(45 + km·0.07) – (95 + km·0.115)` USD, redondeado a decenas. Sin datos de aeropuerto → rango genérico `US$250–700`.
- Conversión MXN: `cargarFX()` en `app.js` consulta `https://api.frankfurter.dev/v1/latest?base=USD&symbols=MXN` (keyless, CORS `*`, misma fuente que SuitBoard). Fallback: `localStorage['pv_fx_usdmxn']` → 18.5. El campo `#fx` del encabezado permite override manual (fuente «manual»).

## 2. Stack y ejecución

- **Requisitos de equipo:** cualquier SO con navegador moderno · sin Node en runtime (Node solo para validar sintaxis)
- Comandos: sintaxis `node --check SuitOrgPViaje/app.js` · servir: el panel MASTER (:8137) ya lo sirve · sin build ni dependencias
- Puertos: ninguno propio

## 3. Variables de entorno

Ninguna. **Nunca** meter secretos en este módulo (no tiene red).

## 4. Datos y esquema

- `AEROS`: ciudad normalizada (minúsculas sin acentos) → `{n, lat, lon}` — 22 aeropuertos.
- `DEST`: ciudad → `{tours, libre, comida, hospedaje, transporte}`; cada opción = `[nombre, lowUSD, highUSD]`.
- `GENERICO`: fallback para ciudades fuera de catálogo.
- `localStorage['pv_viajes_v1']`: `[{nombre, origen, destinos[], regresar, dias{}}]`.
- `localStorage['pv_fx_usdmxn']`: último tipo de cambio USD→MXN (cache offline).

## 5. Configuración / actualización del catálogo

- **Actualizar precios:** editar los rangos en `DEST` (o `GENERICO`) en `app.js`.
- **Agregar ciudad:** añadir entrada en `AEROS` (con lat/lon) y, si hay opciones propias, en `DEST`.
- **Tipo de cambio:** automático (Frankfurter/BCE al cargar); override manual en el campo del encabezado o editando el fallback `18.5` en `app.js`.
- Tras editar: `node --check app.js` + smoke manual (ver `MANUAL_PRUEBAS.md`).

## 6. Despliegue

- Commit a `main` (el panel MASTER lo sirve desde el repo). Sin pipeline propio.

## 7. Backups y restauración

- Los viajes guardados viven solo en el navegador del usuario: **sin respaldo servidor**. La pérdida de datos del navegador los borra (asumido y aceptado para herramienta interna).
- El código/catálogo se respalda con git (y `scripts/backup.sh` del repo).

## 8. Logs, monitoreo y alertas

- Sin logs. Diagnóstico: consola del navegador (no debe haber errores JS).

## 9. Problemas frecuentes (operación)

| Síntoma | Causa probable | Acción |
|---|---|---|
| La página sale vacía en MASTER | Error JS tras una edición | `node --check app.js` y revisar consola |
| Precios «genéricos» en ciudad conocida | Falta la ciudad en `AEROS` o typo en el nombre | Añadir/normalizar entrada en `AEROS` |
| Comparación vacía tras recargar | `localStorage` limpiado o JSON corrupto | Se reinicia vacío; revisar `pv_viajes_v1` en DevTools |

## Datos pendientes de validar

- [ ] Ninguno operativo; pendiente de producto (export de comparativas) en `GuiaTotal/PENDIENTES.md`
