# Manual de operación — SuitDiagNegocio

Para quien atiende el piloto: no hace falta tocar código.

## 1. Arrancar

Doble clic en `abrir.bat`. Hace tres cosas: libera el puerto 3022, abre el
servidor en su propia ventana y carga `http://localhost:3022`.

Si la ventana del servidor se cierra, el sitio deja de responder. Para detenerlo,
cierra esa ventana o pulsa `Ctrl+C`.

## 2. Configurar una vez

En el `.env` de la raíz de `SuitOrg`:

```
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-correo@gmail.com
SMTP_PASS=<contraseña de aplicación de Google>

LEADS_OWNER_EMAIL=tu-correo@gmail.com
```

- `SMTP_*` habilita el envío del informe. Sin esto, el botón de enviar avisa qué
  falta y no manda nada.
- `LEADS_OWNER_EMAIL` es la única cuenta que ve la bandeja de solicitudes.

## 3. Tu cuenta

Entra a `#/entrar` y crea tu cuenta con ese mismo correo. Después crea la empresa
desde `#/panel` (o convierte una solicitud, ver punto 5).

## 4. Diagnosticar una empresa

1. Comparte el **código de invitación** del panel con cada responsable.
2. Cada persona crea su cuenta, elige su rol en `#/unirse` y responde su área.
   El cuestionario se guarda solo; se puede cerrar y continuar después.
3. Cuando el equipo haya respondido, pulsa **Generar informe**. Se crea una
   versión nueva cada vez; nada se sobrescribe.
4. **Ver informe** abre el documento completo. Desde ahí puedes imprimirlo o
   enviarlo por correo a quien indiques.

Lo que no se declaró o no coincide entre roles aparece marcado como
*por confirmar*: no se inventa.

## 5. Solicitudes entrantes

La portada tiene un formulario público; lo que llega aparece en `#/leads`:

1. Revisa los datos y cambia el estado (`nuevo` → `contactado` → …).
2. **Convertir** crea la empresa con esos datos y te muestra el código de
   invitación para enviárselo al cliente. El lead pasa a `en_proceso`.

## 6. Si algo falla

| Síntoma | Causa | Qué hacer |
|---|---|---|
| «Correo no configurado» | falta `SMTP_HOST` | completar `.env` y reiniciar |
| «Define LEADS_OWNER_EMAIL» | falta esa variable | completar `.env` y reiniciar |
| «Esta sección es solo para el operador» | entraste con otra cuenta | usar la cuenta de `LEADS_OWNER_EMAIL` |
| «Todavía no hay respuestas» | nadie ha respondido | compartir el código de invitación |
| Puerto 3022 ocupado | otro proceso | `abrir.bat` lo cierra solo |

## 7. Datos

Todo está en Supabase, proyecto compartido, tablas `dn_*`. Las cuentas viven en
`auth.users`. Las solicitudes (`dn_leads`) guardan contacto y son independientes
de las respuestas del cuestionario.
