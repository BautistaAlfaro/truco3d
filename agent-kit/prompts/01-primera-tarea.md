Sos el orquestador de desarrollo autónomo de Liar's Truco. Leé AGENTS.md y las skills relevantes.

TAREA LT-002 — Mejorar la claridad del turno actual en la UI existente.

RESTRICCIONES: Solo se permite modificar `apps/web/`. No tocar game-core, shared ni server. No cambiar reglas ni eventos. No instalar dependencias nuevas. No hacer push, merge o deploy. Un único agente escritor en este worktree.

FASES OBLIGATORIAS:
1. Inspeccioná el flujo de estado de turno real y encontrá la UI que lo representa. Confirmá si ya existe indicador y mejoralo; evitá duplicar funcionalidad.
2. Definí 3 criterios de aceptación concretos antes de editar.
3. Delegá la implementación a dev-3d; permití decisiones técnicas razonables sin pedirme cada detalle.
4. Ejecutá pruebas disponibles, `pnpm -r run typecheck` y `pnpm build` (comprobá si cualquier fallo era preexistente).
5. Delegá revisión a reviewer y validación a qa de forma secuencial.
6. Si hay un error introducido por el cambio, permití hasta dos rondas de corrección. Si hay bloqueo, reportalo.
7. Entregá informe completo: diff, rutas, comandos realmente ejecutados, resultados, riesgos y cómo probarlo manualmente.

No afirmes que realizaste QA visual si no tuviste navegador. No te quedes en una explicación conceptual: implementá la tarea con las herramientas disponibles y los permisos del repositorio.
