# SuitDiagNegocio

Diagnóstico operativo para PyMEs: registro, cuestionario por rol, informe y entrega.
Piloto local en `http://localhost:3022`.

## Estado

| Fase | Estado |
|---|---|
| F0 Higiene | hecho |
| F1 Acceso (`SuitAcceso`) | hecho |
| F2 Cuestionario por rol | hecho (invitaciones por código + autoguardado) |
| F3 Motor genérico | hecho (`motor.js` sin contenido heredado) |
| F4 Informe + correo | hecho (falta SMTP en `.env` para envío real) |
| F5 Pipeline de contacto | hecho (falta `LEADS_OWNER_EMAIL` para activarlo) |

## Arranque

```bash
node SuitDiagNegocio/server.js
# o doble clic en abrir.bat
```

Operación diaria (configurar, invitar al equipo, generar y enviar el informe,
atender solicitudes): ver [`MANUAL_OPERACION.md`](MANUAL_OPERACION.md).

Toma `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` del `.env`
de la raíz. Un `.env` local en esta carpeta los sobrescribe.

## Base de datos

Aplicar una sola vez `db/schema.sql` en Supabase (`egyxgnlnzanxpqyuvmsg`).
Todo va con prefijo `dn_` y RLS activo; no toca tablas de otros módulos.

La alta de empresas y la unión por código pasan por el servidor (`service_role`),
así que `dn_companies` y `dn_members` no tienen política de INSERT para el cliente:
nadie puede añadirse a una empresa ajena desde el navegador.

## API

| Ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/auth/register` | público | crea la cuenta con `email_confirm: true` |
| `POST /api/company` | con sesión | crea empresa + membresía `admin` |
| `POST /api/join` | con sesión | une por código de 6 caracteres y rol elegido |
| `GET /api/company/members` | admin / dirección | equipo con avance de respuestas |
| `POST /api/company/report` | admin / dirección | calcula el diagnóstico y guarda una versión nueva |
| `POST /api/company/report/:id/send` | admin / dirección | envía el informe por correo y registra la entrega |
| `POST /api/leads` | público | solicitud de diagnóstico desde la portada |
| `GET /api/leads` | operador | bandeja de solicitudes |
| `PATCH /api/leads/:id` | operador | cambia estado o notas |
| `POST /api/leads/:id/convert` | operador | crea la empresa y devuelve su código |

## Solicitudes (SuitLead)

La portada tiene un formulario público. Cada solicitud entra a `dn_leads`
(`LD-xxx`) con estado `nuevo` y avisa por correo al operador si hay SMTP.

Sólo la cuenta indicada en `LEADS_OWNER_EMAIL` puede ver la bandeja (`#/leads`);
cualquier otra recibe 403. Es deliberado: la tabla no tiene políticas RLS, todo
pasa por la API con `service_role`.

«Convertir» crea la empresa con el nombre, sector y tamaño del lead, deja el
código de invitación a la vista y pasa el lead a `en_proceso`. La empresa nace
sin miembros: la primera persona que entre con el código elige `direccion` y
administra el diagnóstico.

```env
LEADS_OWNER_EMAIL=tu-correo@gmail.com
```

## Informe

`informe.mjs` renderiza el payload a HTML con sus propios estilos (`ESTILOS`), así
que el panel y el correo se ven igual sin duplicar CSS.

- `#/informe` muestra la última versión generada, con botón de imprimir/PDF.
- El envío usa `nodemailer` con las variables `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USER`, `SMTP_PASS` y opcional `SMTP_FROM` del `.env` de la raíz.
  Sin `SMTP_HOST` el endpoint responde 503 explicando qué falta; el panel lo
  muestra tal cual en vez de fallar en silencio.
- Cada envío queda en `dn_deliveries` (`ENT-xxx`) y marca el informe como
  `enviado`.

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-cuenta@gmail.com
SMTP_PASS=app-password-de-google
```

## Motor

`motor.js` es la lógica pura del diagnóstico (sin disco ni red):

```js
const { diagnosticar } = require('./motor');
const payload = diagnosticar({ empresa, sector, empleados, respuestas });
```

- `fase1` — mapa de procesos por área, consolidando respuestas; si dos roles
  declaran distinto, el dato queda `por_confirmar` con el detalle por rol.
- `fase2` — una oportunidad por área. Las horas salen de `frecuencia_mes ×
  tiempo_min`; sin datos no se inventan cifras.
- `fase3` — veredicto por oportunidad según el estado declarado de seguridad.
  Una integración con respaldos no confirmados no se propone.
- `fase4` — roadmap de 3 meses; cada oportunidad aparece exactamente una vez.

`motor-diagnostico.mjs` sigue sirviendo como CLI sobre archivos
`respuestas-*.json` y escribe `fase1..4.json` + `resumen.json`.

## Pantallas

| Hash | Vista |
|---|---|
| `#/` | portada |
| `#/entrar` | entrar / crear cuenta / recuperar |
| `#/unirse` | unirse con código de invitación |
| `#/panel` | empresa, código de invitación, avance y equipo |
| `#/cuestionario` | preguntas de tu rol, con autoguardado |
| `#/informe` | informe completo, imprimible y enviable por correo |
| `#/leads` | bandeja de solicitudes (solo el operador) |

Roles: `direccion` y `admin` responden las cuatro áreas y seguridad; `marketing`,
`ventas`, `operaciones` y `administracion` responden sólo su área.

## `SuitAcceso/`

Módulo de autenticación **compartido** en la raíz de `SuitOrg/SuitAcceso/`
(detalle y contrato de uso en su propio `README.md`):

- `supabase.js` — cliente a partir de `window.SUIT_CONFIG`
- `authService.js` — Google, correo+contraseña, registro, recuperación
- `loginView.js` — pantalla completa (entrar / crear / restablecer)
- `guards.js` — `requireUser`, `requireMember`
- `rls.sql` — plantilla de políticas por tabla

Se importa con rutas absolutas (`/SuitAcceso/authService.js`); `server.js` monta
`/SuitAcceso`, `/vendor/supabase` y `/config.js`.

## Qué no hace

No implementa, no cotiza y no inventa cifras: si un dato no fue declarado o los roles
no coinciden, el informe lo marca como `por confirmar`.
