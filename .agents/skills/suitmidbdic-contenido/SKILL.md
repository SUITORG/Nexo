---
name: suitmidbdic-contenido
description: "Modelo y flujo para ampliar o crear contenido en SuitMiDBdic (SuitDiccionario, dictionary.html, :3013): tarjetas por grupo con icono + gancho mental por fila, regla de contraste, IPA y ejemplos, más indexado en SEARCH_INDEX y validación local. Úsala cuando el usuario diga 'diccionario', 'SuitMiDBdic', 'SuitDiccionario', 'agrega/amplía una sección del diccionario', 'palabras que se confunden', 'iconos y ganchos', 'gancho de memoria', o pida trabajar una sección de la pestaña Diccionario de SuitOS."
license: MIT
compatibility: "Claude Code y opencode. Requiere Node (npm run check) y Playwright/Chrome DevTools para verificar el HTML en :3013."
metadata:
  author: Roberto Padron
  version: "1.0"
---

# SuitMiDBdic — contenido con iconos y ganchos

## Propósito

Ampliar o crear secciones de `SuitMiDBdic/dictionary.html` (un solo HTML+CSS+JS, sin build) manteniendo su estructura: datos en `const D={}` (`D.<clave>`), render en `build()` y helpers `showX`, búsqueda/glosario derivados de `SEARCH_INDEX`.

Modelo de referencia: tarjeta `use / used to / be used to / get used to` en la sección `confuse` (Part IV · Vocabulario → chip 10 · Palabras que se confunden).

## Contrato del subproyecto (leer antes de editar)

- Leer `SuitMiDBdic/CONTRATO.md`, `README.md` e `INDEX_FUNCIONES.md`.
- Un solo archivo de front: `dictionary.html`. Datos en `D.*`; lógica en el `<script>` final; sin frameworks ni build.
- **Invariantes:**
  1. `cd SuitMiDBdic && npm run check` debe pasar antes de dar por buena cualquier edición.
  2. Cada Part se sostiene sola: referencias cruzadas por **nombre de sección**, nunca por número global.
  3. `glossary` y búsqueda se alimentan de `SEARCH_INDEX` (`buildSearchIndex()`); no editar `GLOSSARY_ITEMS` a mano ni duplicar entradas.
  4. Cambios estructurales (nueva sección/chip, renumerar, mover, sistema transversal) → **plan escrito previo y aprobación**. Ampliar un chip/tarjeta existente es edición directa.
  5. Arreglos masivos por regex exigen auditoría semántica línea a línea.
  6. `check.js` es local a SuitMiDBdic; no promoverlo a reglas globales.
- No tocar `.wwebjs_auth/` ni el HTML legado `??-v33-FINAL-...html`.

## Modelo de contenido (iconos + ganchos)

Aplicar a cada fila/card de una sección de vocabulario o confusables:

1. **Grupo/tarjeta** (`D.confusTrios` u homólogo): `{t:"título del grupo", rule:"...", items:[...]}`.
   - `rule` es opcional: bloque amarillo `.rule` con la regla de contraste, excepción o variante regional (HTML permitido: `<b>`, `<i>`).
   - Si el grupo existente ya usa una regla global (`D.usedToRule`, `D.suchRule`), no romperla; el render cae al fallback.
2. **Fila** (`items`): tupla de 7 campos posicionales:
   `[forma, ipa, significado, ejemploEn, ejemploEs, icono, gancho]`
   - Los primeros 5 campos conservan el orden que ya consumen render/exWidget.
   - `icono` y `gancho` son **opcionales**: renderiza `condicional` para no romper filas viejas.
   - Tablas planas como `D.confusSpelling` usan el mismo formato de 7 campos pero sin `t`/`rule` por grupo.
3. **Icono**: un emoji por estructura/concepto; el mismo icono para la misma idea en toda la tarjeta; debe representar el significado (`🛠️ use`, `🕰️ used to`, `🛋️ be used to`, `🔄 get used to`, `⏳ getting used to`, `🏆 got used to`, `🏅 have gotten used to`, `🔪 pasiva`).
4. **Gancho mental**: frase corta en español (≈60–100 caracteres), con **palabra clave en mayúsculas** y una imagen/contraste que ayude a recordar la función gramatical; no sustituye la regla.
   - Buenos: `"USED TO mira hacia atrás: foto antigua, ya no es así."`, `"BE USED TO = ya estás cómodo/a; es un estado."`, `"AFFECT = verbo: afectar; EFFECT = sustantivo: el efecto."`
   - Evitar ganchos que inventen reglas absolutas o no distingan variantes.
5. **Calidad**: explicaciones en español, ejemplos en inglés natural (contexto cotidiano EE. UU.), IPA estadounidense consistente con la sección (en SuitMiDBdic el IPA es simplificado: `/juz/`, `/ˈjustə/`, etc.), traducciones naturales. Distinguir regla general vs. excepción vs. variante regional. No agregar filas incorrectas para “completar”.

## Render y búsqueda

- En `build()` de `confuse`, el renderer ya soporta `i[5]`/`i[6]` y `g.rule`:
  - icono antes de la forma: `<span class="confus-ico">…</span>`, gancho dentro de la celda de significado: `<span class="hook">🪝 …</span>`, regla al pie: `<div class="rule">${g.rule}</div>`.
  - Encabezado de columna `Significado · Gancho` aparece solo si algún item del grupo trae gancho.
  - CSS reutilizable: `.confus-ico`, `.hook`, `.rule` (paleta pastel del diccionario; no introducir otra paleta).
- En `buildSearchIndex()`: agregar las entradas nuevas con `add(forma, significado, "seccionId", chipFn, chipArg, ipa)`; para `confuse` se indexan `D.confusSpelling` y todos los grupos de `D.confusTrios`.
- El glosario A-Z se genera solo desde `SEARCH_INDEX`; no lo edites a mano.

## Flujo de trabajo (checklist)

```text
1. Leer CONTRATO.md, README.md, INDEX_FUNCIONES.md y el bloque de datos/render de la sección.
2. Confirmar ubicación: id en SECTIONS, Part en PARTS, número local del chip (orden de PARTS).
3. Editar datos D.*:
   - extender tuplas con icono + gancho (campos al final), añadir rule por grupo si aplica;
   - conservar los 5 campos existentes y coma final correcta.
4. Actualizar renderer si la sección no soportaba aún icono/gancho/rule (condicional para no romper filas viejas).
5. Actualizar buildSearchIndex() con las nuevas entradas (y sección id correcta).
6. Si cambian funciones/estructura del JS: actualizar INDEX_FUNCIONES.md.
7. cd SuitMiDBdic && npm run check  → debe decir "Todo OK".
8. Verificar en vivo con Playwright/Chrome DevTools en http://127.0.0.1:3013 (o levantar servidor con npm start / run.bat):
   - click en Part → chip de la sección; confirmar tarjeta, filas, iconos, ganchos y rule;
   - consola con 0 errores propios (404 de /favicon.ico es preexistente);
   - capturas escritorio (1280×900) y 390×844 sin scroll horizontal (comparar wrap/table widths).
9. Registrar evidencia en VALIDACION.md (fecha, sección/chip, check, búsqueda, capturas).
10. Commit por fase con formato del repo; no commitear sin pedido explícito.
```

## Plantilla de fila / grupo

```js
D.confusTrios=[
 {t:"grupo / contraste", rule:"<b>... </b> = ... vs. <b>... </b> = ...", items:[
   ["forma","/ipa/","significado","Example in English.","Traducción natural.","🛠️","GANCHO = ..."],
   // ...
 ]}
];
```

Group sin `rule` → renderer usa `D.usedToRule`/`D.suchRule` si aplica; para grupos nuevos, agregar `rule` explícita en el grupo.
