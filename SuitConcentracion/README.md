# SuitConcentracion — Concentración

PWA de respiración guiada + sonidos binaurales/frecuencias generados en tiempo real con **Web Audio API**. Incluye imágenes locales por objetivo y funciona sin conexión después de la primera carga.

## Cómo abrir

- Con MASTER encendido: `http://127.0.0.1:8137/SuitConcentracion/`
- O directamente: `C:\Users\rojo-\Downloads\SuitOrg\SuitConcentracion\index.html`

La tarjeta **SuitConcentracion** está dentro de SuitEntretenimiento → `../SuitConcentracion/index.html`.

## Audio: sin MP3 externos

No se usan archivos MP3 ni música de terceros. El navegador genera:

- **Binaural:** dos osciladores (izquierdo/derecho) con diferencia de frecuencia (ej. 14 Hz, 40 Hz, 10 Hz, 2.5 Hz).
- **Frecuencia base:** 528 Hz, 432 Hz, 174 Hz, 320 Hz, 417 Hz.
- **Ruido rosa suave:** buffer de ruido filtrado en tiempo real.
- **Campana de fase:** tono suave con envolvente para cambios de fase (se puede silenciar).

Ventajas: no hay que descargar ni licenciar audio, el tono se ajusta al vuelo y la app pesa poco. Requiere audífonos para el efecto binaural.

## Protocolos incluidos

1. Suspiro fisiológico (Dr. Andrew Huberman).
2. Respiración cuadrada (Mark Divine / Navy SEALs), niveles 4/6/8 s.
3. Respiración 4-7-8 (Dr. Andrew Weil).
4. Coherencia cardíaca (HeartMath Institute), 5.5/5.5 s.
5. Respiración energizante (Wim Hof adaptada), con aviso de seguridad.
6. Respiración pélvica (salud pélvica y vitalidad).
7. Modo personalizado con sliders.

Cada protocolo tiene nivel **Principiante, Intermedio y Avanzado**. El modo personalizado permite elegir inhalar, sostener 1, exhalar, sostener 2 y ciclos.

## Objetivos e imágenes

- Concentración (Beta 14 Hz / Gamma 40 Hz, base 528 Hz).
- Relajación (Alpha 10 Hz, base 432 Hz).
- Sueño (Delta 2.5 Hz, base 174 Hz).
- Energía (Beta media 20 Hz, base 320 Hz).
- Equilibrio (Coherencia 10 Hz, base 432 Hz).
- Vitalidad (417 Hz + Theta 6 Hz).

Cada objetivo tiene una imagen local en `img/` y cambia el color de la interfaz.

## Educación

Botón **“Qué dicen los expertos”**: explica respiración nasal, nervio vago, pulsos binaurales, diferencia entre evidencia clínica y tradición holística, y aviso médico.

## Persistencia

`localStorage` (`suitConcentracion.v1`): sesiones, minutos, racha, tema, selección, ajustes de audio y modo personalizado. No requiere cuenta ni servidor.

## Estructura

```
SuitConcentracion/
├─ index.html
├─ styles.css
├─ data.js          # protocolos, niveles, audio, educación
├─ audio.js         # motor Web Audio (binaural, ruido, campana)
├─ app.js           # estado, temporizador, animación, UI
├─ manifest.webmanifest
├─ sw.js
├─ img/             # 6 imágenes de objetivo
├─ icons/
└─ README.md
```

## Cómo editar

- Protocolos, niveles, textos y presets: `data.js`.
- Motor de audio: `audio.js` (osciladores, ganancias, ruido).
- Temporizador/animación: `app.js` (`startSession`, `applyPhase`, `tick`).
- Colores y estilos: `styles.css` (`:root`, `--goal`).
- Si cambias contenido o assets, sube `CACHE` en `sw.js` (`concentracion-v1` → `v2`).

## Seguridad y límites

- Wim Hof: practicar sentado o acostado; nunca en el agua, manejando, de pie ni con condiciones cardiovasculares sin supervisión.
- Si te marea, falta el aire o sientes molestia, detente.
- Es una herramienta de bienestar; no sustituye consejo médico.
- El audio binaural requiere audífonos y un entorno seguro (no lo uses mientras conduces).
