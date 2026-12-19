# ADR-065: Pipeline de solicitudes (SuitLead) con operador único

## Status
Accepted (2026-11-18)

## Context

El diagnóstico ya se puede completar y entregar, pero no había forma de captar al
cliente antes de que existiera su empresa. Se evaluaron tres alcances: inbound
(formulario público), outbound (importar prospectos y registrar intentos) y
registro manual de contactos.

Se eligió inbound porque el producto se vende por diagnóstico: el interesado deja
sus datos, el operador lo contacta y, si avanza, se crea la empresa con su código
de invitación. El outbound exigiría envío masivo, con riesgo de baneo, sin
beneficio claro para un piloto.

Problema de aislamiento: un lead existe antes de cualquier empresa, así que no
puede filtrarse por `id_empresa` como el resto del modelo. Y no puede quedar
visible para cualquier `admin`, porque los administradores de cada empresa cliente
verían los leads de los demás.

## Decision

- Tabla `dn_leads` (`LD-xxx`) sin políticas RLS: sólo se llega a ella con
  `service_role` a través de la API.
- Lectura y escritura limitadas a la cuenta indicada en `LEADS_OWNER_EMAIL`.
  Sin esa variable, el endpoint responde 503 explicando qué falta.
- `POST /api/leads` es público, con rate limit y detección de solicitud duplicada
  (mismo correo + empresa en estado `nuevo`/`contactado`).
- Convertir un lead crea `dn_companies` con `owner_id` del operador y **sin
  miembros**; el primer contacto que entre con el código elige su rol real
  (`direccion`) y administra el diagnóstico.
- Los avisos por correo son best-effort: si el SMTP falla, el lead ya quedó
  guardado y visible en la bandeja.

## Rationale

- El operador es una sola persona en el piloto; una variable de entorno resuelve
  el aislamiento con 6 líneas y sin tabla de roles nueva.
- No se guarda PII en `dn_answers` ni se mezcla con las respuestas; viven en
  `dn_leads`, que es exactamente la separación que ya exigía `doctor.mjs`.
- El formulario público no expone nada del panel ni requiere sesión.

## Consequences

- Cuando haya más de un operador habrá que migrar a `owner_user_id` por lead o a
  un rol de plataforma; `ponytail:` en `server.js` deja anotado ese techo.
- El operador no es miembro de las empresas convertidas: ve la empresa y el lead,
  pero no su equipo. Si se necesita seguimiento, habrá que añadir una vista por
  propiedad.

## Alternatives Considered

- **Leads globales visibles para todo `admin`:** filtra datos entre empresas
  cliente.
- **Asignar leads por código de referido en la URL:** complica el enlace público
  sin resolver nada mientras haya un solo operador.
- **Outbound con importación CSV:** más superficie (envío, rebotes, baneo) para
  la etapa actual.
