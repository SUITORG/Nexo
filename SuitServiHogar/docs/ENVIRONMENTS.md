# ENVIRONMENTS — SuitServiHogar

Fecha: 2026-11-24

| Entorno | Supabase | Uso | App | Configuración |
|---------|----------|-----|-----|---------------|
| TEST/SANDBOX | Proyecto compartido actual | Pruebas, desarrollo y demos | Local `:3000` | Conserva el `.env` actual |
| PROD | Proyecto Supabase dedicado | Clientes reales | Público con HTTPS | `.env.production` con claves propias |

## Reglas

- TEST y PROD no comparten claves ni base de datos.
- El proyecto original no se apaga ni se archiva.
- El código puede ser el mismo; lo que cambia es el archivo de entorno y el despliegue.
- No guardar valores de claves en este documento.
- No cambiar el entorno de TEST para apuntar a PROD.

## Archivos que identifican el entorno

- `.env` / `.env.local` / `.env.production`: URL y claves de Supabase.
- `vite.config.ts`: proxy/API local.
- `server.js`: puerto y configuración del backend.
- `start.bat`: arranque local de TEST.
- `docs/ROADMAP-AISLAMIENTO-SUPABASE.md`: pasos de separación.
- `GuiaTotal`: una tarjeta con dos entornos si comparten código; dos tarjetas solo si serán despliegues independientes.
