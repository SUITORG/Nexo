# PLAN-SYNC — SuitAislador

Fecha: 2026-11-24

## Delta

- Proyecto nuevo, sin datos de negocio.
- No hay migraciones ni cambios de esquema.
- No se ejecutó ninguna sincronización.

## Datos que administra

- Solo el tablero local `localStorage.suitaislador.v1`.
- Los roadmaps de cada sistema.
- Exportación/importación JSON como respaldo.

## Pendiente

- Definir si en el futuro el tablero se sincroniza con una base compartida.
- Si se sincroniza, decidir si será Supabase, Sheets o Neon y aplicar el proceso de aislamiento correspondiente.
- Mientras tanto, no hay escritura en bases de datos.

## Regla

No agregar datos de clientes, credenciales ni cadenas de conexión a este proyecto.
