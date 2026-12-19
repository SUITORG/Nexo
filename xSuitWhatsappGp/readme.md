# SuitWhatsappGp

Publicador local para tu **WhatsApp personal** (no Business): toma fotos o videos de una carpeta, los publica en **un grupo** y en tus **Historias (Estados)**, según un **calendario de días específicos**, y mueve lo ya publicado a la carpeta `enviados`. Todo se maneja desde un **panel en tu PC**. **No responde mensajes.**

---

## Requisitos

- Windows con **Node.js 20 o superior**.
- Tu **WhatsApp personal** en el teléfono (para vincular por QR, igual que WhatsApp Web).

## Instalación

Las dependencias ya quedaron instaladas en esta carpeta. Si algún día mueves la carpeta a otra PC, abre PowerShell aquí y ejecuta:

```
npm install
```

## Uso diario

1. Inicia el programa: `npm start` (o doble clic en `iniciar.bat`).
2. Abre el panel: <http://localhost:3000>
3. **Primera vez:** aparece un **QR** en la terminal y en el panel. Escanéalo con tu WhatsApp: **Ajustes → Dispositivos vinculados → Vincular un dispositivo**. La sesión queda guardada; las próximas veces ya no pide QR.
4. En el panel:
   - **Grupo:** pulsa "Cargar grupos" y elige el tuyo (o escribe el nombre exacto / el ID).
   - **Carpeta:** deja tus fotos/videos en `media` (jpg, jpeg, png, webp, mp4 — hasta 16 MB, ajustable; si una foto pesa más, la app la reduce sola).
   - **Calendario (recurrencia):** agrega días (se repite cada semana), un intervalo (cada X horas/minutos) o fechas exactas. Activa el **modo automático**.
   - O pulsa **"Publicar ahora"** para publicar en el momento.
5. Cada archivo publicado se mueve solo a `media/enviados`. La bandeja se envía en orden: **primero el más antiguo pendiente**.

## Cómo funciona (resumen)

| Paso | Qué hace | Dónde se ve |
|------|----------|-------------|
| 1. Conexión | Vincula tu WhatsApp con QR; guarda la sesión en `auth/` | Terminal + panel |
| 2. Grupo | Busca el grupo por nombre o ID entre tus grupos | Panel |
| 3. Archivo | Toma el más antiguo pendiente de `media/` | Panel (contador "Pendientes") |
| 4. Publica | Envía al grupo y a Historias | Mensajes ✅ en terminal, panel e historial |
| 5. Enviados | Mueve el archivo a `media/enviados/` | Panel (historial) |
| 6. Errores | Siempre visibles: causa + qué hacer | Terminal, panel y `logs/errors.log` |

## Calendario y recurrencia (config.json)

Hay 3 formas de programar, combinables:

| Modo | Cuándo se repite | Ejemplo |
|------|------------------|---------|
| Días de la semana | Todas las semanas, esos días | lunes y jueves a las 18:00 |
| Intervalo | Todos los días, cada X minutos/horas | cada 4 horas desde las 08:00 |
| Fecha exacta | Una sola vez | 2026-12-24 a las 09:00 |

```json
"calendario": {
  "zonaHoraria": "America/Monterrey",
  "entradas": [
    { "dias": ["lunes", "jueves"], "horas": ["18:00"] },
    { "intervaloMinutos": 240, "inicio": "08:00" },
    { "fechas": ["2026-12-24"], "horas": ["09:00"] }
  ]
}
```

- Se puede editar desde el panel (recomendado) o directamente en `config.json`.
- Las publicaciones se disparan **dentro del minuto indicado**. Si el programa estaba apagado a esa hora, esa publicación no se recupera.
- Varias horas fijas: `"horas": ["09:00", "18:00"]`. Intervalo: `"intervaloMinutos": 120` = cada 2 horas.
- Un intervalo puede limitarse a ciertos días agregando también `"dias": ["lunes", "miércoles"]` a esa entrada.
- Las horas se interpretan en la zona horaria de tu PC (si necesitas otra, ajusta `"zonaHoraria"` dentro de `calendario` en config.json).

## Modo difusión (para listas de difusión)

WhatsApp no permite usar las "listas de difusión" desde la PC (viven solo en el teléfono). Este modo replica eso: envía tu foto/video **a cada destinatario como mensaje individual**, con pausas para cuidar tu cuenta.

- Se configura en el panel: sección **"2. ¿A dónde publicar?"** → elige **"Modo difusión"** → escribe a tus destinatarios **por nombre** (de tus contactos de WhatsApp), "Nombre: número", o solo el número — uno por línea → Guardar.
- Los envíos van **con pausas aleatorias (60–120 s por persona) y un descanso cada 10 envíos** — una publicación a mucha gente puede tardar; se hace sola en segundo plano.
- Se validan los números antes de enviar (los que no tienen WhatsApp se reportan al terminar).
- Si un nombre no se encuentra o hay varios iguales, la app lo dice claramente al publicar (no envía a medias). Botón "Sincronizar" para refrescar tus contactos.
- Consejos: úsalo con personas que te conocen (ideal: que te tengan guardado y puedan responderte); evita links raros; si usas texto, puedes poner varias variantes separadas por `||` y se van rotando.
- Tiempos ajustables en config.json: `pausaMinSeg`, `pausaMaxSeg`, `descansoCada`, `descansoMinSeg`, `descansoMaxSeg`.

## Comandos

```
npm start                     Panel + publicación automática (recomendado)
node index.js publicar-ya     Publica una foto/video ahora mismo
node index.js desconectar     Borra la sesión guardada (pedirá QR de nuevo)
node index.js ayuda           Muestra la ayuda
```

Opciones útiles de `publicar-ya`:

```
--grupo "Nombre"    --grupo-id ID    --archivo "ruta"    --carpeta "ruta"
--caption "texto"   --sin-estado     --solo-estado      --reciente   --aleatorio
```

## Carpetas importantes

| Carpeta | Para qué |
|---------|----------|
| `media/` | Aquí dejas tus fotos y videos |
| `media/enviados/` | Lo ya publicado (se llena solo) |
| `auth/` | Sesión de WhatsApp (**no la borres** salvo que quieras desconectar) |
| `logs/` | `app.log` y `errors.log` (todo error queda aquí) |
| `data/` | `historial.json` (historial de envíos) |
| `panel/` | Interfaz del panel local |

## Problemas comunes

| Problema | Solución |
|----------|----------|
| "No estás conectado a WhatsApp" | Escanea el QR en el panel o la terminal y espera a "Conectado" |
| El QR no aparece | Revisa la terminal; si hay error, mira `logs/errors.log` |
| El puerto 3000 está ocupado | `node index.js --puerto 3100` o cambia `panelPuerto` en config.json |
| "No hay fotos ni videos pendientes" | Coloca archivos en la carpeta `media` |
| Archivo muy pesado | Las fotos se reducen solas (hasta ~80 MB). Videos: límite 16 MB por defecto; ajusta `maxTamanoMB` en config.json |
| Cerré sesión desde el teléfono | El programa lo detecta, borra la sesión vencida y pide un QR nuevo |
| El Estado no lo ven todos | Agrega números manualmente en `contactosEstado` (config.json) |
| Quiero desconectar | Cierra el programa y ejecuta `node index.js desconectar` |

## Aviso importante

Este programa usa **Baileys**, una librería **no oficial** de WhatsApp. Automatizar una cuenta puede violar los términos de servicio de WhatsApp y existe riesgo de suspensión. Úsalo de forma moderada, para publicar en tu propio grupo y tus Historias. **Úsalo bajo tu responsabilidad.**
