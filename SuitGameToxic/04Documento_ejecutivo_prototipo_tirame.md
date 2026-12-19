# Documento ejecutivo — Prototipo de app de roasts sociales consentidos

**Proyecto provisional:** Tírame  
**Plataforma inicial:** Android  
**Mercado objetivo:** Público hispanohablante adulto  
**Propósito:** Definir los hallazgos y decisiones de producto que deben orientar el diseño de un prototipo funcional para parejas y grupos de amigos.

## Resumen ejecutivo

La oportunidad no consiste en crear una red de insultos ni en amplificar conductas tóxicas. Consiste en diseñar un juego social de humor tipo *roast* —ingenioso, breve y consentido— que permita a parejas y grupos reírse de hábitos, anécdotas y manías compartidas sin cruzar límites personales.

El nicho actual está fragmentado. Las apps de pareja obtienen tracción mediante preguntas, intimidad y conversación; las apps de fiesta destacan por reglas simples, sesiones rápidas y retos; los juegos tipo *Quiplash* validan una fórmula especialmente relevante: prompt compartido, respuestas cortas, revelación teatral, voto del grupo y puntuación visible. Ninguna de estas categorías resuelve de forma completa la combinación de humor entre personas que se conocen, controles de consentimiento, votación social y progreso lúdico en español.

La recomendación para el MVP es lanzar salas privadas de 2 a 8 participantes, exclusivamente para adultos, con contenido editorial previamente moderado. El éxito debe medirse por diversión repetible, seguridad percibida y número de partidas completadas, no por tiempo de exposición a contenido hostil.

## Hallazgos relevantes

### El humor compartido puede unir; el humor agresivo puede deteriorar

La evidencia sobre relaciones y humor apunta a una diferencia esencial entre la risa compartida y la ridiculización. El humor afiliativo, centrado en construir cercanía y cohesión, es compatible con una experiencia de pareja o grupo positiva. El humor agresivo, especialmente cuando se percibe como ataque, incrementa el riesgo de rechazo, abandono y conflicto.

**Implicación de diseño:** La app debe premiar originalidad, referencia compartida y capacidad de hacer reír; no debe premiar intensidad de ataque, humillación ni exposición de vulnerabilidades.

### La simplicidad determina la participación

Los juegos de fiesta con mejor encaje reducen las reglas a una secuencia intuitiva: entrar, responder, votar, reír y repetir. La fricción técnica o cognitiva rompe el momento social. Por ello, una pantalla debe pedir una sola acción y cada ronda debe poder entenderse sin tutorial largo.

**Implicación de diseño:** Crear o entrar a una sala en menos de un minuto; una interacción dominante por pantalla; temporizadores cortos; resultado de ronda claramente explicado.

### Los usuarios rechazan interrupciones comerciales y cobros confusos

Las reseñas de apps comparables muestran un patrón constante: los anuncios entre turnos, los paywalls tempranos, las suscripciones semanales ambiguas, los problemas para cancelar y las compras que no se restauran reducen la confianza. En una actividad social presencial, un anuncio o pantalla de pago dentro de la partida corta la energía del grupo.

**Implicación de diseño:** Ningún anuncio entre respuesta, revelación y voto. Ofrecer un juego base suficientemente completo. Si se monetiza, hacerlo con packs temáticos de compra clara o un pase temporal de fiesta con vencimiento visible.

### El anonimato es incompatible con el posicionamiento seguro

Las plataformas de mensajería anónima han demostrado riesgos severos de acoso, confusión de origen de los mensajes, presión sobre menores y prácticas comerciales cuestionadas. Para un producto centrado en insultos humorísticos, añadir anonimato multiplicaría los riesgos de daño, moderación y reputación.

**Implicación de diseño:** Salas privadas, participantes identificables mediante alias visibles y sin feed público de ataques. El contenido compartible debe requerir aprobación y ocultar las respuestas privadas por defecto.

## Patrones comunes del sector

| Patrón | Por qué funciona | Aplicación en el prototipo |
|---|---|---|
| Rondas cortas | Mantienen energía y reducen la carga de aprender | Respuestas de 20–35 segundos y una partida de 10–15 minutos |
| Prompt simple | Permite que cualquiera participe sin habilidad previa | Frases para completar, situaciones absurdas, comparaciones o anécdotas inocuas |
| Voto social | Convierte a espectadores en participantes | Votar por “más ingenioso”, “me hizo reír” o “muy nuestro” |
| Contenido por packs | Aumenta variedad y permite personalización | Packs iniciales de Manías, Citas, Amigos, Roomies y Oficina |
| Progresión visible | Ofrece retorno sin complicar la sesión | Puntos por creatividad, insignias y niveles de humor |
| Resultado compartible | Facilita adquisición orgánica | Tarjeta de arquetipo final sin revelar insultos privados |
| Temas y tonos configurables | Reduce rechazo y mejora afinidad | Selector de intensidad y límites personales antes de jugar |

## Oportunidades detectadas

### Hueco entre apps románticas y party games

Las apps de pareja tienden a priorizar cuestionarios, intimidad o compatibilidad; los juegos de fiesta tienden a usar retos aleatorios, alcohol o preguntas genéricas. Existe un espacio para una experiencia en la que el material humorístico surge de la dinámica de personas que ya se conocen, pero se mantiene dentro de reglas claras de juego.

### Localización real para español

Los prompts genéricos traducidos suelen perder gracia, contexto o naturalidad. La app puede diferenciarse con escritura original en español neutro y paquetes regionalizados posteriormente para México, Colombia, España, Argentina y Caribe. Cada pack debe pasar revisión editorial y, cuando aplique, cultural.

### Compatibilidad de estilo, no evaluación psicológica

El resultado final puede ser divertido y viral si describe el estilo de juego de la pareja o grupo, por ejemplo: “Dúo de la réplica rápida”, “Escuadrón del caos organizado” o “Liga de las indirectas elegantes”. No debe prometer medir la calidad real de una relación ni presentar resultados como evaluación terapéutica.

### Seguridad como ventaja competitiva

El consentimiento no debe verse como una pantalla legal que el usuario ignora. Puede convertirse en una característica del juego: cada jugador activa temas a evitar, y el motor de contenido adapta los prompts. Esto permite mantener un tono picante sin depender de agresión real.

## Perfiles prioritarios

| Perfil | Necesidad principal | Situación de uso | Propuesta de valor |
|---|---|---|---|
| Parejas de 20–40 años | Diversión, conversación y novedad en casa | Cita nocturna, viaje o videollamada | Un juego breve que genera risas y temas sin sentirse como terapia |
| Grupo de amigos de 18+ | Animar una reunión y usar referencias internas | Casa, previa, cumpleaños o reunión informal | Respuestas creativas y votación social sin reglas complejas |
| Parejas a distancia | Crear un momento sincronizado | Videollamada o noche remota | Rondas simultáneas con revelaciones y resultado compartido |
| Anfitriones de reuniones | Evitar silencios y coordinar al grupo | Fiesta pequeña o comida | Sala rápida, QR y turnos que incluyen a todos |
| Creadores con comunidad privada | Dinámica participativa segura | Directos, Discord o eventos cerrados | Packs moderados y formato de voto con reglas reutilizables |

## Funcionalidades recomendadas para el MVP

### Núcleo de juego

- Crear sala privada o unirse mediante código corto, QR o enlace.
- Modo Pareja para 2 personas y modo Grupo para 3–8 personas.
- Registro mínimo: modo invitado o inicio de sesión ligero; alias visible y avatar opcional.
- Selector de intensidad: Suave, Picante y Caos controlado.
- Selector de límites personales: cuerpo, dinero, familia, trabajo, salud, ex parejas, religión, política, intimidad y otros temas sensibles.
- Biblioteca editorial inicial de 300–500 prompts categorizados por tono, tipo de grupo, dificultad y riesgo.
- Respuesta en tiempo limitado de 20–35 segundos.
- Revelación por turnos y votación sin poder votarse a uno mismo.
- Puntos por voto, diversidad de respuestas, participación y rachas de creatividad.
- Reacciones no hostiles: “Obra maestra”, “Muy nuestro”, “Me hizo reír” y “Meh”.
- Opción “Me pasé” para retirar una respuesta o expresar que un límite fue cruzado.
- Puntuación final, nivel y arquetipo lúdico de pareja/grupo.
- Tarjeta compartible de resultado, sin respuestas privadas por defecto.

### Seguridad y confianza

- Público inicial: mayores de 18 años.
- Sin anonimato dentro de la sala.
- Sin feed público ni descubrimiento de contenido entre desconocidos en la primera versión.
- Filtro automatizado previo a publicar para amenazas, odio, datos personales, violencia, autolesión, discriminación y acoso sexual.
- Reportar, bloquear, expulsar de sala y abandonar partida sin penalización.
- El anfitrión puede pausar, cambiar pack o expulsar a un participante.
- Flujo de reparación: ante “Me pasé”, retirar la tarjeta, evitar puntuarla y ofrecer un reto neutral o un autorroast del emisor.
- Política de contenido clara, visible y escrita en tono humano.

### Retención saludable

- Niveles basados en sesiones y variedad, no en horas de pantalla.
- Misiones de sesión: “Gana con tres temas distintos”, “Haz reír a todos”, “Completa una ronda sin repetir temática”.
- Packs desbloqueables por logros básicos.
- Historial privado de arquetipos, no archivo permanente de insultos.
- Eventos estacionales moderados: vacaciones, cumpleaños, San Valentín, reuniones de fin de año.

## Diferenciadores potenciales

### Roast consentido por diseño

La ventaja principal es convertir límites personales en parte de la mecánica. Cada participante decide lo que no quiere tocar y el contenido se adapta. Esto protege la experiencia y ofrece una diferencia clara frente a juegos genéricos de retos o mensajería anónima.

### Puntuación del ingenio, no de la crueldad

En lugar de preguntar quién fue más ofensivo, los votos se centran en creatividad y conexión con el contexto compartido. La puntuación puede ponderar originalidad, aprobación del grupo y ausencia de marcas de incomodidad.

### Resultado de afinidad cómica

La salida de la partida no es “son compatibles” o “no son compatibles”; es una lectura de su estilo lúdico. Ejemplos: “Pareja de remate veloz”, “Dúo de referencias internas”, “Comité del sarcasmo elegante” o “Grupo de caos amable”.

### Cultura hispana como producto, no traducción

Una base de contenido original, con regionalización progresiva, puede ser más difícil de replicar que un conjunto de funcionalidades. El tono debe ser natural, inclusivo y adaptable, evitando modismos que hagan que una parte del mercado se sienta fuera.

### Compartibilidad sin exposición

El contenido viral debe ser el resultado y la identidad colectiva, no el comentario que puede dañar a alguien. Las tarjetas de final de juego pueden incluir nivel, arquetipo, puntuación y una frase genérica aprobada por la sala.

## Posicionamiento y mensaje

**Propuesta de posicionamiento:**

> El juego de roasts inteligentes para reírte con tu pareja o tu grupo, nunca a costa de alguien.

Evitar presentar el producto como “comunidad tóxica” en stores, anuncios o onboarding. Aunque el lenguaje puede ser irreverente, el beneficio debe ser diversión compartida, salseo con reglas y creatividad social. Esta decisión mejora la confianza, reduce riesgos de moderación y facilita un posicionamiento apto para adultos que quieren humor sin hostilidad.

## Monetización recomendada

| Modalidad | Implementación recomendada | Motivo |
|---|---|---|
| Gratis | Salas privadas, tres packs, votos, resultado final y controles de límites | Permite validar el núcleo sin castigar la primera experiencia |
| Packs de pago | Temas específicos de compra única | Transparencia y percepción directa de valor |
| Pase de fiesta | Acceso completo durante 24 horas con precio y caducidad claros | Adecuado para reuniones puntuales |
| Suscripción mensual | Solo si aporta packs frecuentes, personalización avanzada y modo creador | Debe ser opcional y nunca necesaria para una partida básica |

No se recomienda una suscripción semanal agresiva, anuncios durante rondas, pruebas poco claras ni flujos que dificulten cancelar o restaurar compras.

## Métricas para validar el prototipo

| Área | Métrica | Señal positiva |
|---|---|---|
| Activación | Salas que completan al menos una partida | Alta proporción de salas creadas que llega a resultado final |
| Diversión | Rondas completadas por sala | Más de una ronda sin caída importante de participación |
| Repetición | Segunda partida dentro de la misma sesión | El grupo quiere continuar espontáneamente |
| Viralidad segura | Invitaciones enviadas y conversiones a sala | Los usuarios invitan a su círculo real |
| Seguridad | Tasa de “Me pasé”, reportes y abandonos | Baja y decreciente sin reducir participación |
| Retención | Retención de 1 y 7 días por modo | Repetición sostenible de parejas y grupos |
| Negocio | Conversión por pack y tasa de reembolso | Compra voluntaria con bajo nivel de soporte negativo |
| Calidad | Encuesta tras partida: diversión, comodidad y claridad | Usuarios que se sintieron incluidos, no solo entretenidos |

## Decisiones prácticas de prototipo

1. **Empezar con salas privadas, no comunidad pública.** Esto reduce moderación, permite probar el núcleo y protege la confianza inicial.
2. **Priorizar 300 prompts excelentes frente a miles de prompts mediocres.** La escritura editorial y la diversidad temática importan más que el volumen bruto.
3. **No utilizar IA generativa libre para producir insultos visibles en el MVP.** Puede usarse internamente para asistencia editorial, clasificación y propuestas revisadas, pero el contenido publicado debe estar moderado y controlado.
4. **Diseñar primero para móvil individual y sala compartida.** Cada jugador responde desde su dispositivo; un teléfono anfitrión o pantalla secundaria puede mostrar revelaciones si está disponible.
5. **Separar “picante” de “dañino”.** El usuario puede querer tensión cómica, no exposición de puntos vulnerables. La intensidad debe cambiar el tono de los prompts, no retirar las reglas de seguridad.
6. **Validar con sesiones observadas antes de construir multiplayer complejo.** Un prototipo navegable o web sencillo con grupos reales mostrará rápidamente si los prompts provocan risa, confusión o incomodidad.

## Hoja de ruta sugerida

### Fase 1 — Descubrimiento y prueba de contenido

- Entrevistar a 12–20 participantes: parejas, grupos de amigos y anfitriones de reuniones.
- Redactar 300–500 prompts y clasificarlos por tono, tema, regionalidad y riesgo.
- Probar los prompts en sesiones de 10–15 minutos, observando silencios, abandonos, risas, respuestas omitidas y marcas de incomodidad.
- Definir lista definitiva de temas bloqueables y reglas de moderación.

### Fase 2 — Prototipo funcional

- Construir creación de sala, unión por código, rondas, temporizador, voto y resultado final.
- Integrar el selector de intensidad, límites personales y retirada de contenido.
- Implementar analítica de juego y mecanismo de feedback posterior.
- Lanzar una beta Android cerrada con 100–300 adultos hispanohablantes.

### Fase 3 — Validación de repetición y negocio

- Comparar desempeño de modo Pareja y modo Grupo.
- Medir segunda partida, invitaciones y retención a 1 y 7 días.
- Probar dos o tres packs de pago con precios simples y restauración de compras.
- Iterar contenido según diversión, reportes y tasas de abandono.

### Fase 4 — Escalamiento controlado

- Añadir localización regional y packs de temporada.
- Considerar modo creador privado solo con plantillas, revisión y moderación.
- Evaluar comunidad pública únicamente si existen herramientas robustas de identidad, reportes, revisión, apelaciones y seguridad.

## Conclusión

El prototipo debe demostrar una idea concreta: que una pareja o grupo puede convertir sus referencias internas y pequeñas manías en una partida rápida, segura y repetible de humor creativo. La ventaja no está en permitir insultos sin límite; está en diseñar una experiencia donde el consentimiento, el ritmo y el ingenio hacen que el pique sea divertido para todas las personas presentes.

La prioridad de desarrollo debe ser: **seguridad y calidad de prompts → experiencia de ronda → salas privadas y sincronización → progresión y compartibilidad → monetización**. Si el producto logra que los jugadores se sientan incluidos, se rían y quieran invitar a su círculo cercano, habrá validado una propuesta diferenciada dentro del cruce entre juegos para parejas, party games y humor social en español.
