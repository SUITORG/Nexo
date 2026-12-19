# CONTRATO — SuitDiagNegocio

Alcance: `SuitDiagNegocio/` · Contrato padre: ninguno · Fecha: 2026-11-23

## Propósito

Diagnóstico operativo para PyMEs: cada rol de la empresa responde su área, el motor consolida respuestas, marca contradicciones y genera un informe con mapa de procesos, oportunidades priorizadas, revisión de seguridad y plan a tres meses. Incluye captación inbound y bandeja de solicitudes para el operador.

## Stack y ejecución

- Runtime: Node.js + Express; frontend HTML/CSS/JS sin framework.
- Comandos:
  - Producción local: `node SuitDiagNegocio/server.js` o `SuitDiagNegocio\abrir.bat`.
  - Prueba de salud: `GET http://127.0.0.1:3022/api/health`.
  - Pruebas existentes: `node SuitDiagNegocio/smoke.js`, `node SuitDiagNegocio/smoke-auth.js`, `node SuitDiagNegocio/smoke-leads.js`.
- Variables requeridas (solo nombres): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PORT`, `LEADS_OWNER_EMAIL`, variables SMTP.
- Orden de carga: `.env` de la raíz del repo y, si existe, `.env` local del proyecto con prioridad.

## Datos y multi-inquilino

- Consume `Config_Empresas`: no verificado; el proyecto usa Supabase compartido con tablas `dn_*`.
- Motor: **SUPABASE**.
- Esquema/migración: `SuitDiagNegocio/db/schema.sql`.
- Aislamiento: RLS en tablas `dn_*`; `service_role` solo del lado servidor. Las altas de empresas y uniones por código pasan por el servidor.

## Límites

- Puede modificar: `SuitDiagNegocio/**`, su tarjeta en `GuiaTotal/registro/` y la tarjeta de Varios.
- No debe tocar: tablas de otros módulos, `.env` de otros proyectos, puertos ajenos.
- Dependencias: Supabase compartido; SMTP para correo real; no usa los datos de LibrosSuit, Álbum ni Códigos IA.

## Invariantes

1. No exponer `SUPABASE_SERVICE_ROLE_KEY` al navegador; `/config.js` solo entrega URL y anon key.
2. No permitir inserts directos del cliente en `dn_companies` o `dn_members`.
3. Mantener el puerto local `3022` y el aislamiento de tablas `dn_*`.
4. No ejecutar sincronización de datos sin visto bueno explícito.

## Definición de terminado

- `VALIDACION.md` en PASA con evidencia ejecutada.
- `/api/health` reporta `supabase: true` y `service_role: true`.
- La portada y el acceso cargan sin errores JavaScript.
- Pruebas de registro/login, cuestionario e informe ejecutadas contra Supabase antes de declarar producción.

## POR CONFIRMAR

- Si `db/schema.sql` ya está aplicado en el proyecto Supabase `egyxgnlnzanxpqyuvmsg`.
- Si `LEADS_OWNER_EMAIL` y SMTP están configurados para envío real.
- Formato de producto y ruta de cobro (gate micro-app-saas).
- Taxonomía industria/nicho/especialización.
- Si convive o no con `Config_Empresas`.

## Cambios

- 2026-11-23: contrato inicial creado desde README, código y registro existente. Sin inventar reglas de negocio.
