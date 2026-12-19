# VALIDACIÓN — 2026-10-18 · chip «have» + índice de estructuras
- `npm run check`: OK (sintaxis JS, tags balanceados, 52 ids de SECTIONS).
- Navegador (Playwright, http://localhost:3013): 0 errores propios; único aviso: 404 de `/favicon.ico` (preexistente).
- `SEARCH_INDEX`: 853 entradas. «would have» → contr + cond; «had had» → contr; «would had» → contr (marca el error); «Past Perfect» → tenses.
- Chip «have: had / would have»: renderiza tabla de 7 filas, queda activo.
- such/so: tarjeta nueva en Palabras que se confunden; búsqueda de such, so much, such as, so that OK (SEARCH_INDEX 862).
- Captura a 390 px: `captura-390-have.png` — tabla del chip «have» fusionada a 3 columnas (Estructura · Tiempo | Significa · Pista | Ejemplo · Español); sin scroll horizontal (tabla 349 px = contenedor 349 px; página 375 ≤ 390).

# VALIDACIÓN — 2026-12-16 · `use / used to / be used to / get used to` (Part IV · Vocabulario → chip 10 · Palabras que se confunden)
- `npm run check`: OK (sintaxis JS, tags balanceados, 54 ids de SECTIONS).
- Tarjeta «use / used to / be used to / get used to» ampliada a 9 filas (use verbo, used to, negativa/pregunta, be/get/getting/got/have gotten used to, pasiva be used to + V(base)) con icono y gancho por fila; regla `D.usedToRule` ampliada.
- `SEARCH_INDEX`: ahora indexa el grupo de used to (9 entradas nuevas: «use (verbo)», «used to + V(base)», «be used to + sustantivo / -ing», etc.).
- Navegador (Playwright, http://127.0.0.1:3013): Part IV · Vocabulario → chip 10 activo; 0 errores propios (único 404 preexistente de `/favicon.ico`).
- Capturas: `captura-confuse-usedto-desktop.png` (escritorio 1280×900) y `captura-390-confuse-usedto.png` (390 px, sin scroll horizontal: tabla 319 px = contenedor 319 px; página 375 ≤ 390).

# VALIDACIÓN — 2026-12-16 · sección completa «Palabras que se confunden» con iconos, ganchos y reglas
- `npm run check`: OK (sintaxis JS, tags balanceados, 54 ids de SECTIONS).
- Pares de ortografía (`D.confusSpelling`, 16 filas): icono + gancho por fila; encabezado «Significado · Gancho».
- Grupos restantes de `D.confusTrios` (sometimes, mean to, such a/such/so, so/such en otros usos): iconos + ganchos en todas las filas (3+3+3+6) y `rule` por grupo; los 5 cards renderizan regla (used-to y such usan sus reglas existentes).
- `SEARCH_INDEX`: 932 entradas; 40 del chip `confuse` (16 pares + 24 filas de tríos).
- Navegador (Playwright, http://127.0.0.1:3013): Part IV · Vocabulario → chip 10 activo; 0 errores propios (único 404 preexistente de `/favicon.ico`).
- Capturas: `captura-confuse-pares-desktop.png`, `captura-confuse-grupos-desktop.png` (1280×900); `captura-390-confuse-pares.png`, `captura-390-confuse-grupos.png` (390 px; tablas 347 y 319 px = contenedores; página 375 ≤ 390, sin scroll horizontal).
- Skill creada: `.agents/skills/suitmidbdic-contenido/SKILL.md` (instalada con junctions `.claude/skills` y `.opencode/skills`; inventario regenerado).

# VALIDACIÓN — 2026-12-17 · nueva píldora «Verbos VEP / VP» (Part III · La oración, junto a Verbos multiuso)
- `npm run check`: OK (sintaxis JS, tags balanceados, 55 ids de SECTIONS).
- Nueva sección `vepvp` en Part III (chip 4, después de «Verbos multiuso»), datos en `D.vepvp` (20 verbos, empezando por AFFORD) con icono, IPA EE. UU., pronunciación aproximada, dos significados/interpretación, categoría VEP/VP/VEP + VP con explicación corta, nivel, frecuencia y gancho de memoria.
- Solo tabla de consulta (sin análisis individual ni práctica, por indicación del usuario); `D.vepvpNote` aclara que VEP/VP son etiquetas pedagógicas.
- `SEARCH_INDEX`: 20 entradas nuevas de `vepvp` (sección `vepvp`, con IPA); búsqueda «afford» devuelve vocab y vepvp.
- Navegador (Playwright, http://127.0.0.1:3013): Part III → chip «4 · Verbos VEP / VP» activo; 20 filas y 11 columnas correctas; 0 errores propios (único 404 preexistente de `/favicon.ico`).
- Capturas: `captura-vepvp-desktop.png` (1280×900) y `captura-vepvp-390.png` (390×844; tabla 1180 px con scroll horizontal dentro de `.tblwrap` de 347 px; página 375 px ≤ 390, sin scroll horizontal de página).
