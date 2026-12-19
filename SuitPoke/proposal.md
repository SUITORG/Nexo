# Propuesta: SuitPoke — Juego de cartas PvP en navegador (PWA)

> **Reconstruido por ingeniería inversa** (2026-09-30) desde `SuitPoke/Analista_Proy.md`, `SuitPoke/docs/PROMPT_ORIGEN.md` y `.suit/logs/panel-juzgador/veredicto.md` — la propuesta original vino por chat en la sesión del 2026-09-29 y no se persistió. Los agentes del panel la evaluaron con este alcance.

## Nombre del Proyecto
**SuitPoke** — juego de cartas PvP estilo battler en navegador, jugable como PWA, sin instalar.

## Descripción
Juego de cartas coleccionables tipo battler para **2–4 jugadores** en tiempo real: salas online por **código de invitación** (compartir enlace → juega en segundos), oponentes **IA** cuando no hay amigos online, **sonido** WebAudio y **partidas de 2–5 min**. Emula las *mécánicas* del género (elementos, ventajas, partidas cortas) con arte, nombres y textos **100% originales** — sin marcas ni personajes de terceros. Instalable como PWA (manifest + service worker), con modo offline local/IA.

## Alcance
- **MVP (v1, techo ~80 h — condición del panel):** 1 mazo de ~20–30 cartas, 3–6 elementos con ventajas, salas por código (2–4 jugadores), 1 IA aceptable (jugadas 100% legales, dificultad ajustable), sonido básico, PWA offline. **Sin** progresión/colección/monetización en v1.
- **Fuera del alcance multi-tenant:** decisión explícita — sin `Config_Empresas`, sin `db_engine`, sin Supabase/Sheets. Estado de partida en memoria del servidor (se pierde al reiniciar).
- **Sin dependencias npm:** Node stdlib + vanilla JS.

## Justificación
- **Problema:** los card battlers en navegador con salas por código no tienen un caso de éxito medible (5–6 indies en itch.io con ~6 ratings), mientras el género mueve $2.8–3.7 mil M en apps y hay $11.8 mil M en juegos de navegador — hueco sin cubrir o demanda inexistente, solo comprobable con jugadores reales.
- **Oportunidad:** patrón "crea sala → comparte link → juega en 10 segundos" ya probado (cardgames.io, GameBuddies, PlayParty); juegos jugables en navegador convierten ~3× más que los que requieren descarga (44.8% vs 10%).
- **Costo de fallo bajo:** ~60–100 h in-house, operación ≈ $0/mes, sin deuda técnica. Objetivo declarado: **construir y validar**, no monetizar aún.
- **Riesgo #1 (aceptado):** retención sin masa crítica — el PvP por invitación necesita amigos simultáneos; los bots malos reducen rematch −80% (dato documentado de un battler cancelado).

## Stack Propuesto
- Frontend: **vanilla JS** (regla inmutable #7 SuitOrg), Canvas 2D, **PWA** (manifest + service worker + iconos 192/512)
- Backend: **Node stdlib** (sin frameworks, sin dependencias npm), puerto **3014**
- Networking: **SSE** (`text/event-stream`) — suficiente para turnos, cero dependencias, reconexión nativa
- Motor de reglas: compartido servidor/cliente (`js/motor.js`) — estado autoritativo en servidor
- Sonido: **WebAudio** API nativa (sin assets externos)
- Datos: **ninguno** (en memoria; exención multi-tenant documentada como condición 4 del panel)

## Puertos
- **3014:** SuitPoke (este proyecto — libre al momento de la propuesta)

## Estado Actual (tras reconstrucción, 2026-09-30)
- ✅ Panel juzgador ejecutado: **APROBADO CONDICIONAL 6.4/10** (tec 7.5, riesgo 6.5, mercado 5.5, fin 5.5) — `.suit/logs/panel-juzgador/`
- ✅ MVP construido y validado: Ronda 1 PASA 8/8 (`SuitPoke/VALIDACION.md`)
- ✅ Documentación completa: contrato, taxonomía, manuales, prompt origen, checklist
- ⬜ Pendientes: ADR exención multi-tenant, registro en `projects.yaml`, gate de medición (100–300 jugadores)
