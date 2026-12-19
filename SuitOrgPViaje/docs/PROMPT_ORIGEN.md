# PROMPT ORIGEN - SuitOrgPViaje
> Generado desde: GuiaTotal/prompts/PROMPT_ORIGEN.md · 2026-11-12 · Versión: 1.0
> Actualizado por: /guia-total origen (última pasada: 2026-11-12)

---

## Instrucción base (bloque para copiar a una IA)

```text
[ROL Y CONTEXTO DEL PROYECTO]

Proyecto: SuitOrgPViaje — planeador de viajes informativo (módulo estático de SuitOS).
Origen: el usuario quería decidir rutas de viaje multi-destino (sin regresar al origen si no se quiere) con opciones y precios aproximados — tours, plan por mi cuenta, alimentos, hospedaje, transporte — y comparar viajes; nada de complejo, meramente informativo, compacto y entendible.
Etapa actual: construcción — módulo construido y probado (2026-11-12), documentado con guia-total; pendientes menores en GuiaTotal/PENDIENTES.md.

CONTEXTO DE DATOS
- Motor: ninguno externo — catálogos estáticos en app.js (AEROS 22 aeropuertos, DEST 14 destinos + GENERICO) + localStorage['pv_viajes_v1'].
- No usa Config_Empresas, no usa Supabase, no tiene servidor ni APIs.
- Artefactos vivos: docs/CONTRATO.md, docs/TAXONOMIA.md (3 campos), docs/MANUAL_*.md, docs/CHECKLIST-LANZAMIENTO.md, tarjeta GuiaTotal/registro/suitorgpviaje.yaml, ADR-062.

COMO TRABAJA EL DUEÑO (adaptar al dueño real del proyecto)
- Prefiere documentación en archivos .md con nombres cortos que se puedan consultar para recordar para qué sirve cada cosa.
- Necesita respuestas directas, sin rodeos, y ejemplos concretos antes que teoría.
- Pide desglose de solicitudes en archivos .md cuando el tema es grande.

REGLAS DEL PROYECTO (de docs/CONTRATO.md)
1. Meramente informativo: los precios son rangos aproximados de referencia — nunca cotización, reserva ni precio real.
2. Sin dependencias externas en runtime (sin CDN ni APIs): el catálogo vive en el código.
3. Vanilla JS (regla inmutable #7); node --check app.js tras cada edición.
4. Datos de viajes solo en localStorage del usuario — no se transmiten a ningún servidor.
5. noindex, nofollow mientras sea herramienta interna (regla EvaSol).
Límites: solo se modifica SuitOrgPViaje/**; no tocar Config_Empresas/GAS ni otros módulos (MASTER.html solo su botón).

AGENTES / SKILLS QUE AYUDAN A AVANZAR MÁS RÁPIDO
- guia-total — etapas y documentación del proyecto (esta instancia).
- ciclo — contrato por fase y commits al modificar código.
- Ver GuiaTotal/MAPA.md para el árbol completo de triggers.

QUÉ DOCUMENTAR CUANDO HAY CAMBIOS
- Actualizar esta instancia si cambió la etapa o las reglas.
- Actualizar manuales si cambió UI/cálculos (ver /guia-total manuales); precios del catálogo → MANUAL_TECNICO §5.
- Si se añaden ciudades/aeropuertos: actualizar docs/TAXONOMIA.md solo si cambia la clasificación.
```
