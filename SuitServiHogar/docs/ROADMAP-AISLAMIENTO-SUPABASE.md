# ROADMAP-AISLAMIENTO-SUPABASE — SuitServiHogar

Fecha: 2026-11-24 · Responsable: Joel · Estado: planeado

**Modo:** entornos paralelos.

**Entorno actual:** TEST/SANDBOX, se conserva y sigue funcionando.
**Entorno nuevo:** PRODUCCIÓN, Supabase dedicado.

**Regla:** este roadmap no ejecuta cambios. En modo paralelo no se apaga ni se archiva la base actual. Toda migración o borrado requiere respaldo verificado y aprobación explícita.

| # | Paso | Estado | Evidencia | Responsable | Fecha |
|---|------|--------|-----------|-------------|-------|
| 1 | Inventariar tablas `sh_*`, Auth, Storage, Realtime, funciones y webhooks | pendiente | | | |
| 2 | Inventariar secretos por nombre y dependencias externas | pendiente | | | |
| 3 | Declarar el Supabase compartido actual como TEST/SANDBOX | pendiente | | | |
| 4 | Crear respaldo verificable antes de copiar datos | pendiente | | | |
| 5 | Crear el proyecto Supabase de PRODUCCIÓN | pendiente | | | |
| 6 | Migrar solo el esquema y los datos de SuitServiHogar | pendiente | | | |
| 7 | Separar Auth, Storage, Realtime y RLS de PROD | pendiente | | | |
| 8 | Crear perfiles de entorno TEST y PROD | pendiente | | | |
| 9 | Rotar claves y actualizar solo el entorno PROD | pendiente | | | |
| 10 | Reconfigurar Stripe, webhooks y redirects de PROD | pendiente | | | |
| 11 | Verificar que TEST siga funcionando con la base actual | pendiente | | | |
| 12 | Probar aislamiento, login, lectura/escritura y rollback de PROD | pendiente | | | |
| 13 | Cambiar solo la configuración de PROD; no la de TEST | pendiente | | | |
| 14 | Documentar la matriz de entornos y conservar el sandbox | pendiente | | | |

## Matriz de entornos

| Entorno | Supabase | Uso | Despliegue |
|---------|----------|-----|------------|
| TEST/SANDBOX | Proyecto compartido actual | Pruebas y desarrollo | Local `:3000` |
| PROD | Proyecto dedicado a definir | Clientes | Público con HTTPS |

## Bloqueos

- Definir el propietario y la región del nuevo proyecto Supabase.
- Definir fecha de copia y ventana de mantenimiento.
- Confirmar claves/redirects de Stripe y Supabase Auth para PROD.

## Notas

- El proyecto original **no se apaga**.
- No borrar tablas `sh_*` del proyecto compartido.
- No cambiar el `.env` de TEST para apuntar a PROD.
- No registrar valores de claves ni cadenas de conexión.
