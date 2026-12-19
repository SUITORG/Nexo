# CHECKLIST DE LANZAMIENTO - SuitOrgPViaje

> **Para qué sirve:** verifica antes de usar/desplegar que funcione, esté documentado y sea operable. Basado en `GuiaTotal/GUIA.md` §4 (adaptado a herramienta interna estática).
> **Audiencia:** quien aprueba el uso (dev + responsable del proyecto).
> **Versión:** 1.0 · **Fecha:** 2026-11-12

---

## Funcionalidad

- [x] Flujo completo de punta a punta probado (armar multi-destino, regreso opcional, guardar, comparar) — 2026-11-12
- [x] Ciudad fuera de catálogo probada (fallback genérico) — Praga, 2026-11-12
- [x] Fallos de servicios externos — N/A (no hay servicios externos)

## Seguridad

- [x] HTTPS/HTTP — N/A (estático local, sin red)
- [x] Sin secretos en código (el módulo no maneja credenciales)
- [x] Roles y permisos — N/A (un usuario, herramienta interna)
- [x] `id_empresa` — N/A (no es multiempresa)
- [x] Validación de entrada — entradas de texto acotadas (≤8 destinos, días 1–60, escape HTML en render)
- [x] Rate limiting — N/A (sin endpoints)

## Medición

- [x] Analytics/errores — N/A a propósito (herramienta interna sin telemetría; decisión documentada en ADR-062)

## Respaldo

- [x] Código respaldado vía git + `scripts/backup.sh`
- [x] Viajes guardados: sin respaldo (solo localStorage) — aceptado y documentado en `MANUAL_TECNICO.md` §7

## Documentación

- [x] `MANUAL_CLIENTE.md` actualizado (2026-11-12)
- [x] `MANUAL_PROVEEDOR.md` actualizado (2026-11-12)
- [x] `MANUAL_TECNICO.md` actualizado (2026-11-12)
- [x] `MANUAL_PRUEBAS.md` actualizado (2026-11-12)
- [x] `MANUAL_VENTAS.md` actualizado (2026-11-12)
- [x] `CONTRATO.md` al día (2026-11-12)
- [ ] `IDENTIDAD_CORPORATIVA.md` — no aplica (herramienta interna sin marca; si se comercializa, crear con `/guia-total identidad`)

## Legal (recolección de datos personales)

- [x] No recolecta datos personales (localStorage local, sin red) — N/A política de privacidad

---

**Aprobado:** (uso interno) · **Fecha:** 2026-11-12 · **Commit:** ADR-062 / registro suit-p-viaje
