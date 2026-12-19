# SuitCarisma — Carisma 28

PWA de entrenamiento de comunicación, liderazgo y carisma en **28 días**, con sesiones de **9 minutos** (3 fases de 3 minutos). Se abre desde **SuitEntretenimiento** y funciona sin conexión después de la primera carga.

## Cómo abrir

- Con MASTER encendido: `http://127.0.0.1:8137/SuitCarisma/`
- O directamente: `C:\Users\rojo-\Downloads\SuitOrg\SuitCarisma\index.html`

La tarjeta **SuitCarisma** está dentro de SuitEntretenimiento → `../SuitCarisma/index.html`.

## Qué incluye

- **Dashboard:** 28 días en 4 semanas, racha, progreso y botón “Iniciar práctica de hoy (9 min)”.
- **Lección diaria:** temporizador de 9 minutos en 3 fases:
  1. Concepto y guion (qué NO decir / qué SÍ decir / frases modelo).
  2. Teleprompter con pausas de 2 segundos + grabadora de voz (MediaRecorder).
  3. Simulador de reto en frío con escenario aleatorio y cuenta regresiva de 30 s.
- **Botiquín de bolsillo:** generador de presentación de 15 s, rompehielos por contexto y frases de emergencia en español e inglés; textos locales, sin traductores externos.
- **Notas por día** y progreso en `localStorage` (clave `suitCarisma.v1`).
- **PWA:** manifest, service worker, iconos y caché offline.
- **Tema oscuro y claro.**
- **Exportar progreso** a JSON.

## Estructura

```
SuitCarisma/
├─ index.html
├─ styles.css
├─ data.js          # 28 días + semanas + herramientas
├─ app.js           # estado, timer, grabadora, retos, PWA
├─ manifest.webmanifest
├─ sw.js
├─ icons/
└─ README.md
```

## Cómo editar el contenido

Todo el contenido de los 28 días está en `data.js` dentro de `window.CARISMA_DATA`:

- `days`: cada día tiene `day`, `week`, `title`, `goal`, `concept`, `noSay`, `yesSay`, `phrases`, `challenges`, `key`, más sus traducciones al inglés `noSayEn`, `yesSayEn`, `phrasesEn`, `challengesEn` (mismo número de elementos, mostradas en letra muy pequeña bajo cada práctica).
- `weeks`: títulos y descripciones de las 4 semanas.
- `tools`: plantillas de presentación (ES/EN), rompehielos (ES/EN) y frases de emergencia (ES/EN).

Los `||` en `phrases` y `phrasesEn` se convierten en pausas de 2 segundos en el teleprompter. El botiquín también tiene su versión en inglés pequeña: `presentationTemplatesEn`, `icebreakersEn` y en cada grupo de `emergency` los campos `titleEn` y `phrasesEn`. Si cambias el contenido, sube la versión de `CACHE` en `sw.js` (`carisma28-v8` → `carisma28-v9`) para que el service worker actualice la caché.

## Cómo editar estilos

- Paleta y variables: `:root` y `[data-theme="light"]` en `styles.css`.
- Semanas y tarjetas: `.week`, `.day-card`, `.hero`, `.phase-content`.
- Móvil: media queries al final de `styles.css`.

## Verificación

- 28 días cargados (1–28, sin huecos), 4 semanas, 7 días por semana.
- Timer de 9:00, fases 3/3/3, auto-avance y pausa.
- Grabación de voz con permiso del navegador; si falla, muestra aviso y permite practicar sin grabar.
- Reto aleatorio con cuenta de 30 s.
- Progreso, racha, notas y tema persisten en `localStorage`.
- Service worker y manifest para uso offline.
- Revisado en escritorio y móvil (1280 px y 390 px) sin desbordamiento.

## Límites

- La grabación de voz no se guarda en `localStorage` (solo en memoria durante la sesión).
- La primera carga necesita internet o el archivo local; después el service worker permite abrir offline.
- No requiere cuenta ni servidor propio.
