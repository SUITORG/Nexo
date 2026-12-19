# CONTRATO — SuitAislador

Alcance: `SuitAislador/` · Contrato padre: `.suit/INDEX.md` · Fecha: 2026-11-24

## Propósito

Dar seguimiento a la separación de entornos de los sistemas SuitOrg: conservar el proyecto actual como TEST/SANDBOX y preparar un Supabase independiente para PROD, con un roadmap verificable por sistema.

## Stack y ejecución

- HTML/CSS/JavaScript estático, sin backend.
- Abrir con el servidor local de SuitOrg: `http://127.0.0.1:8137/SuitAislador/index.html`.
- Datos en `localStorage`; exportación/importación JSON.
- No requiere Supabase, MCP ni credenciales.

## Modelo de datos

`localStorage.suitaislador.v1`:

- `projects[]`: id, nombre, modo, estado, origen, destino, responsable, notas, fecha de creación.
- `steps{}`: estado por paso del roadmap.

## Invariantes

1. No guardar claves, tokens, cadenas de conexión ni datos de clientes.
2. El modo paralelo conserva el proyecto actual; no lo apaga ni lo archiva.
3. El modo corte solo se usa si el usuario lo pide explícitamente.
4. Eliminar un sistema del tablero no elimina ninguna base de datos.
5. Toda migración real requiere respaldo y aprobación fuera de esta app.

## Roadmap

- 14 pasos por sistema.
- Estados: pendiente, en curso, hecho, bloqueado.
- Modo paralelo: TEST se conserva, PROD se separa.
- Modo corte: incluye corte y archivo de la base anterior.

## Criterios de terminado

- La app abre sin backend.
- Se puede agregar, editar y eliminar un sistema.
- El roadmap de 14 pasos cambia según el modo.
- El avance persiste al recargar.
- Exportar/importar funciona.
- La app está enlazada desde Varios y registrada en Guía Total.
- `VALIDACION.md` en PASA.

## Fuera de alcance

- Crear proyectos Supabase.
- Copiar datos.
- Rotar claves.
- Cambiar `.env` o desplegar.
- Ejecutar el corte de producción.

## Cambios

- 2026-11-24: contrato inicial y app MVP.
