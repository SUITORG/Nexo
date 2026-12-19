# MANUAL CLIENTE - SuitOrgPViaje

> **Para qué sirve este manual:** enseña al usuario (el viajero que consulta opciones) a usar el planeador: armar un itinerario multi-destino, ver opciones y precios aproximados, y comparar viajes guardados.
> **Audiencia:** frontend — usuario final sin conocimientos técnicos.
> **Versión:** 1.0 · **Última actualización:** 2026-11-12 · **Plataforma:** SuitOrgPViaje

---

## Para qué sirve este manual (detalle)

Cubre lo que el usuario ve y hace en la interfaz: armar el viaje, leer las opciones por destino, interpretar los precios y comparar viajes. No cubre mantenimiento técnico (eso está en `MANUAL_TECNICO.md`).

## 1. Bienvenida

- Planeador de viajes **informativo**: opciones y precios aproximados, **no reserva ni cobra nada**.
- Soporta viajes con **varios destinos seguidos**, con o sin regreso al origen.
- Por cada destino: tours, plan por mi cuenta, alimentos, hospedaje y transporte con rangos de precio.
- Estimado de vuelos por tramo y total por viaje (USD + MXN).

## 2. Pantalla de inicio

- **Encabezado:** nombre del viaje, botones **Guardar viaje** y **Nuevo**.
- **Armador:** origen, campo para agregar destinos, casilla «Regresar al origen».
- **Secciones:** Vuelos estimados → tarjetas por destino → Resumen estimado → Comparar viajes.

## 3. Flujo principal (armar un viaje)

1. Escribe el **origen** (con sugerencias de ciudades; puedes escribir cualquiera).
2. Escribe un **destino** y pulsa **+ Agregar** (o Enter). Repite por cada destino — el orden en que los agregas es el orden del viaje.
3. Si vas a regresar al origen, marca **Regresar al origen**.
4. En cada tarjeta de destino ajusta los **días** (por defecto 3).
5. Lee las opciones: cada renglón trae rango de precio (por tour / por día / por noche).

## 4. Interpretar los precios

- Todos los precios son **aproximados** (USD, con equivalente MXN).
- **Tipo de cambio:** el campo **USD→MXN** del encabezado se actualiza solo (fuente Frankfurter/BCE, mismo dato que SuitBoard); puedes escribir otro valor a mano y todo se recalcula. La fuente activa se muestra a su lado.
- **Vuelos:** estimado por distancia entre ciudades; si la ciudad no está en el catálogo muestra un rango genérico.
- **Resumen:** suma vuelos + estancia (comida+hospedaje+transporte por día, más tours).

## 5. Comparar viajes

1. Con el viaje armado, escribe un nombre y pulsa **Guardar viaje**.
2. Arma otro viaje y guárdalo también.
3. En **Comparar viajes** verás ambos lado a lado (ruta, vuelos, estancia, total).
4. **Copiar comparación** copia la tabla como texto al portapapeles (para pegarla en WhatsApp o donde quieras) — el botón confirma con «Copiado ✓».
5. **Cargar** trae un viaje guardado de vuelta al armador; **✕** lo elimina.

## 6. Problemas frecuentes

| Problema | Causa probable | Qué hacer |
|---|---|---|
| Aparece un precio «genérico» | La ciudad no está en el catálogo de aeropuertos | Es correcto; o elige una ciudad cercana del catálogo |
| Los viajes guardados desaparecieron | Se limpiaron datos del navegador | Usa «Nuevo» y arma de nuevo; no hay respaldo en la nube |
| El total cambió al cambiar días | El resumen usa días × costo diario | Ajusta los días de cada destino |

## 7. Diagrama de flujo

```text
[Usuario] → [origen + destinos + días] → [opciones por destino + vuelos] → [resumen] → [guardar] → [comparar]
```

## Datos pendientes de validar

- [ ] Ninguno (el tipo de cambio ya es automático y editable)
