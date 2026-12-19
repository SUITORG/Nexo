# SuitAislador

Tablero local para separar los sistemas de prueba de sus entornos de producción.

## Abrir

No necesita un servidor propio:

`http://127.0.0.1:8137/SuitAislador/index.html`

También está enlazado desde **Varios**.

## Qué hace

- Registra cada sistema que quieres aislar.
- Genera un roadmap de **14 pasos** con modo **entornos paralelos** o **corte explícito**.
- Conserva TEST/SANDBOX mientras preparas PROD.
- Marca pasos como pendientes, en curso, hechos o bloqueados.
- Guarda notas y bloqueos.
- Exporta/importa todo el tablero como JSON.

## Datos

- Se guardan en `localStorage` (`suitaislador.v1`).
- No usa Supabase ni credenciales.
- No almacena claves, cadenas de conexión ni datos de clientes.
- Si borras los datos del navegador, se pierde el tablero; exporta un respaldo.

## Uso

1. Abre SuitAislador.
2. Agrega o edita un sistema.
3. Elige el modo.
4. Avanza el roadmap.
5. Exporta el JSON al terminar una sesión importante.

## Archivos

- `index.html`: estructura.
- `styles.css`: diseño.
- `suitaislador.js`: estado, roadmap, exportación e importación.

## Límites

SuitAislador **no ejecuta** la migración. Organiza el proceso y deja evidencia; la creación del Supabase de PROD, copia de datos y cambios de entorno se hacen aparte, con respaldo y autorización.
