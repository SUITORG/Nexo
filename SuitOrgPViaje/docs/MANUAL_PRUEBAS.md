# MANUAL DE PRUEBAS - SuitOrgPViaje

> **Para qué sirve este manual:** explica cómo validar el módulo antes de subir cambios: sintaxis + recorrido E2E manual en navegador, sin servicios externos (no hay).
> **Audiencia:** desarrollador del proyecto que valida cambios antes de subirlos.
> **Versión:** 1.0 · **Última actualización:** 2026-11-12 · **Plataforma:** SuitOrgPViaje

---

## Para qué sirve este manual (detalle)

Cubre el entorno de validación. El módulo es estático y sin servicios externos, así que «modo pruebas» = el módulo mismo + smoke manual. No cubre uso cotidiano (`MANUAL_CLIENTE.md`) ni mantenimiento (`MANUAL_TECNICO.md`).

## 1. Qué es el modo de pruebas

No hay flag de modo dev: no hay nada que mockear (sin APIs, sin pagos, sin auth). La validación es sintaxis + recorrido manual.

## 2. Activación rápida

```bash
node --check SuitOrgPViaje/app.js
```

1. Abrir `SuitOrgPViaje/index.html` (vía MASTER o un `python -m http.server` temporal).
2. Abrir DevTools → consola (debe estar vacía).

## 3. Qué se mockea y qué no

| Servicio | En modo pruebas | En producción |
|---|---|---|
| APIs externas | no existen | no existen |
| Persistencia | `localStorage` del navegador de prueba | `localStorage` del usuario |
| Precios | catálogo estático (los mismos siempre) | idéntico |

## 4. Datos de prueba

Ninguno especial. Si se necesita estado limpio: DevTools → Application → Local Storage → borrar `pv_viajes_v1`.

## 5. Recorrido E2E completo

```text
[Abrir] → [armar GDL→Cancún→Madrid→Barcelona + regresar] → [ver 4 tramos] → [ajustar días] → [guardar] → [armar 2.º viaje] → [comparar] → [cargar/eliminar]
```

Pasos y resultados esperados:
1. Estado inicial: chip «Cancún», tramo Guadalajara→Cancún ≈ 1,709 km, **US$160–290**.
2. Agregar «Madrid» y «Barcelona», marcar «Regresar al origen» → 4 tramos (el último Barcelona→Guadalajara).
3. Cambiar días de un destino → cambia Estancia y Total del Resumen.
4. Guardar «Europa 2027» → aparece en Comparar con su ruta y totales.
5. Agregar «Praga» (fuera de catálogo) → opciones genéricas y vuelo «genérico» US$250–700.
6. Botón **✕** en chip quita destino; **Nuevo** limpia el armador.
7. FX: el campo USD→MXN muestra la tasa del día con fuente «Frankfurter (BCE) fecha» (offline → cache o 18.5). Editarlo a 17.5 → los MXN del Resumen cambian.
8. **Copiar comparación** → el botón cambia a «Copiado ✓» y el texto del portapapeles incluye todos los viajes + tipo de cambio.

## 6. Criterios de pasada

- [ ] `node --check app.js` → OK
- [ ] Consola sin errores ni warnings en todo el recorrido
- [ ] Tramo GDL→Cancún muestra 1,709 km y rango US$160–290 (fórmula intacta)
- [ ] Guardar → la fila aparece en Comparar; recargar la página → el viaje persiste
- [ ] FX automático carga tasa real (o fallback sin errores); override manual recalcula MXN
- [ ] Copiar comparación da feedback «Copiado ✓» y copia el texto completo

## 7. Problemas frecuentes del modo pruebas

| Problema | Causa | Solución |
|---|---|---|
| file:// bloqueado en Playwright | política del navegador automatizado | servir con `python -m http.server` temporal |
| Totales distintos entre máquinas | no hay — todo es determinista | verificar que no se editó `MXN` ni la fórmula |

## Datos pendientes de validar

- [ ] Ninguno
