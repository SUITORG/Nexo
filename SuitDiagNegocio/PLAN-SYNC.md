# PLAN-SYNC — SuitDiagNegocio

Fecha: 2026-11-23

## Delta detectado

- No hay cambios de esquema ni migraciones en esta ronda.
- El proyecto usa Supabase con tablas `dn_*`; el esquema declarado está en `SuitDiagNegocio/db/schema.sql`.
- No se escribieron filas ni se sincronizaron datos.

## Pendiente de confirmar

- Verificar en Supabase que `db/schema.sql` ya esté aplicado.
- Confirmar que las políticas RLS de `dn_companies`, `dn_members`, `dn_answers`, `dn_reports` y `dn_leads` estén activas.
- Configurar `LEADS_OWNER_EMAIL` y SMTP si se quiere activar el envío real de informes.

## Regla

No ejecutar sincronización ni cambios de esquema sin visto bueno explícito del usuario.
