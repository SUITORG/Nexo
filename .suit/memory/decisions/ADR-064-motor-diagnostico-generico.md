# ADR-064: Motor de diagnóstico genérico en SuitDiagNegocio

## Status
Accepted (2026-11-18)

## Context

`SuitDiagNegocio/motor-diagnostico.mjs` generaba el diagnóstico con contenido
literal del primer cliente ("Reformas Aranda"): las oportunidades, los veredictos
de seguridad y el roadmap estaban escritos a mano y sólo funcionaban para ese
sector. Además era un script top-level ligado a `process.argv` y al disco, así que
el servidor no podía reutilizarlo.

El cuestionario ya recoge, por área, flujo, herramientas, volumen mensual, tiempo
por unidad y cuello de botella, más cuatro respuestas de seguridad. Con eso se
puede derivar el diagnóstico sin inventar datos.

## Decision

Separar la lógica en `motor.js` (CommonJS, funciones puras) y dejar
`motor-diagnostico.mjs` como CLI delgado que lee archivos y escribe las fases.

Reglas deterministas, sin texto por sector:

- **Consolidación:** un dato declarado por varios roles y distinto entre ellos
  queda `por_confirmar` conservando el detalle por rol.
- **Ahorro:** `frecuencia_mes × tiempo_min / 60`. Sin ambos datos no se calcula.
- **Oportunidad por área:** tipo según las herramientas declaradas
  (estandarización / captura manual / integración); título y descripción citan el
  cuello de botella declarado.
- **Veredicto:** integración con respaldos no confirmados → "No se propone";
  cualquier brecha crítica o de riesgo → "Apta con condiciones"; sin brechas →
  "Apta".
- **Roadmap:** mes 1 seguridad + primera mejora, mes 2 siguientes por
  `impacto − dificultad`, mes 3 resto y reevaluaciones. Cada oportunidad aparece
  una sola vez.

El informe se persiste en `dn_reports` con versión incremental (`POST
/api/company/report`, solo admin/dirección); regenerar crea versión nueva, nunca
sobrescribe.

## Rationale

- Sin contenido heredado, el mismo motor sirve a cualquier sector.
- Todo dato del informe es trazable a una respuesta; lo ausente se marca
  `por_confirmar` en lugar de rellenarse con supuestos.
- Funciones puras = testeables sin Supabase ni disco (`smoke-motor.js`).

## Consequences

- El diagnóstico es más genérico y menos "consultor": pierde especificidad
  sectorial. Se compensa citando el lenguaje del cliente en cada oportunidad.
- Los veredictos dependen de que el cuestionario de seguridad se responda con
  honestidad; si falta, el sistema degrada a "por confirmar" / "Apta con
  condiciones" en vez de fallar.

## Alternatives Considered

- **Mantener el hardcode por sector:** no escala y obliga a editar código por
  cliente.
- **Delegar todo a un LLM:** no es reproducible ni auditable; se mantiene el
  enfoque híbrido (reglas deterministas, LLM solo redacta en F4).

## Related

- `SuitDiagNegocio/motor.js`, `SuitDiagNegocio/motor-diagnostico.mjs`
- `SuitDiagNegocio/server.js` (`POST /api/company/report`)
- `SuitDiagNegocio/smoke-motor.js`
