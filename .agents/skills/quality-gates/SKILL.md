---
name: quality-gates
description: Ejecutar y registrar las pruebas del monorepo Liar's Truco antes de declarar un cambio completo
---

# Quality gates

## Baseline desde la raíz
- `pnpm test`
- `pnpm -r run typecheck`
- `pnpm build`
- `git diff --check` (si hay permisos)

## Reglas
1. Registrar estado y rama antes de intervenir.
2. Testear el paquete afectado; para red, shared y gameplay correr los tres gates completos.
3. Si existían fallas previas, separarlas de las nuevas con evidencia del baseline.
4. Nunca editar tests para ocultar un bug o simplemente marcarlo verde.
5. No inventar que build, test o revisión visual pasaron.
6. Valorar secretos, exposición de manos, seña privada y reconexión como criterios obligatorios.
7. Reporte final PASA / FALLA / NO EJECUTADO y ruta del log si se guardó.
