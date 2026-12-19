---
name: temas-conversacion
description: Lista los temas tocados en la conversación activa con % de uso estimado, descripción de una línea y porcentajes de decisión (contexto consumido, temas abiertos, decisiones pendientes, verificación). Úsala cuando el usuario diga "temas de la conversación", "qué hemos tocado", "porcentaje de uso", "resumen de temas", "topic usage", "en qué se fue el contexto", "cuánto llevamos", "/temas" o pida un panorama antes de decidir qué sigue. Solo lee la conversación activa, no escribe archivos.
---

# Temas de la conversación

Produce un panorama de la conversación activa en 3 bloques. Sin herramientas, sin archivos: todo sale del hilo.

## 1. Tabla de temas

| # | Tema | % hilo | Qué fue (≤8 palabras) | Estado |
|---|---|---|---|---|

- **Tema**: unidad de trabajo con objetivo propio (una tarea, un bug, un módulo, una decisión). Agrupa micro-pasos; no listes cada comando.
- **% hilo**: proporción del volumen de la conversación. Base de cálculo = nº de mensajes del usuario + nº de llamadas a herramientas por tema. Redondea a enteros y **haz que sumen 100**. Declara la base en una línea bajo la tabla (`base: N mensajes + M tool calls`).
- **Estado**: `cerrado` · `abierto` · `bloqueado` · `descartado`.
- Ordena de mayor a menor %. Máximo 8 temas; agrupa el resto en `otros`.

## 2. Porcentajes para decidir

| Métrica | % | Qué decide |
|---|---|---|
| Contexto consumido (estimado) | — | ≥60% → compactar antes de seguir (regla SuitOS) |
| Temas cerrados | — | <50% → no abrir trabajo nuevo, cerrar primero |
| Decisiones pendientes | — | >0 → resolver antes de implementar |
| Trabajo verificado (probado/leído) | — | <100% → lo no verificado es riesgo, no hecho |
| Trabajo descartado | — | >20% → el encuadre inicial estaba mal; replantear |

- Calcula sobre los temas de la tabla, no sobre tokens reales. Si no puedes estimar el contexto consumido, escribe `n/d` en vez de inventar.
- Añade una sola métrica extra si el hilo lo justifica (ej. `% de código sin ejecutar`, `% de supuestos sin confirmar`).

## 3. Recomendación

Una línea: qué hacer a continuación y por qué, derivado de los porcentajes. Si hay un tema `abierto` con % alto, ese es el siguiente.

## Reglas

- No inventes temas que no aparecieron en el hilo. Si no hubo tema claro, dilo.
- Los % son estimaciones de reparto de atención, no telemetría. No los presentes como medición exacta.
- No repitas el detalle de lo hecho; para eso ya está la conversación. Esto es el mapa, no el relato.
- Si el usuario pide solo una cosa (ej. "solo el % de contexto"), entrega solo esa.
