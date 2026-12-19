# MANUAL PROVEEDOR - SuitOrgPViaje

> **Para qué sirve este manual:** enseña al **planificador** (quien arma los viajes del grupo/familia y los comparte) a preparar itinerarios claros y comparables con la herramienta.
> **Audiencia:** frontend — usuario planificador con conocimientos básicos de navegador.
> **Versión:** 1.0 · **Última actualización:** 2026-11-12 · **Plataforma:** SuitOrgPViaje

---

## Para qué sirve este manual (detalle)

Herramienta interna de un solo usuario: aquí «proveedor» = la persona que prepara las opciones de viaje para los demás (familia, grupo, cliente interno). Cubre cómo armar itinerarios comparables y presentarlos. No cubre la lectura básica del viajero (`MANUAL_CLIENTE.md`) ni el mantenimiento del catálogo (`MANUAL_TECNICO.md`).

## 1. Bienvenida

- Arma itinerarios multi-destino en minutos con rangos de precio consistentes.
- Compara alternativas lado a lado antes de decidir (ruta larga vs. corta, con/sin regreso).
- Todo es estimado: sirve para decidir hacia dónde investigar, no para comprar.

## 2. Preparar un itinerario

1. Define la ruta en orden (ej. Guadalajara → Cancún → Madrid → Barcelona).
2. Agrega los destinos **en ese orden** y ajusta días por destino según el ritmo del grupo.
3. Decide con la casilla **Regresar al origen** si el viaje cierra donde empezó.
4. Revisa que cada destino tenga sentido con los días asignados (el resumen escala con los días).

## 3. Preparar comparativas

1. Guarda cada variante con un nombre claro (ej. «Europa 2027 — opción costa» vs «— opción interior»).
2. En **Comparar viajes** busca las diferencias de vuelos vs. estancia: casi siempre el cuello de botella está en los tramos largos.
3. Usa **Cargar** para retomar una variante y afinarla sin perder las demás.

## 4. Presentar las opciones

- Muestra la tabla de **Vuelos estimados** y el **Resumen** (traen USD + MXN).
- Deja claro siempre que los precios son **aproximados** y que nada está reservado.
- Las tarjetas por destino sirven como «menú» de decisiones: tour vs. plan por mi cuenta, nivel de hospedaje, etc.

## 5. Problemas frecuentes

| Problema | Causa probable | Qué hacer |
|---|---|---|
| Un viaje guardado ya no refleja el catálogo actual | El catálogo de precios se actualiza en el código | Recarga el viaje con **Cargar** para recalcular |
| La comparación no cuadra con días esperados | Días por destino distintos entre variantes | Revisa el campo «días» de cada tarjeta |

## 6. Diagrama de flujo

```text
[Planificador] → [ruta + días] → [opciones] → [guardar variantes] → [comparar] → [presentar decisión]
```

## Datos pendientes de validar

- [ ] Forma de compartir la comparativa hoy (captura / pantalla compartida) — no hay export en v1
