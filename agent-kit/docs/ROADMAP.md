# Roadmap por niveles — Liar's Truco con agentes

## Fase 0 — Baseline, 1 sesión
- Verificar repo real, rama, estado local, scripts, últimas decisiones del CHECKPOINT fechado.
- Ejecutar pnpm install/test/typecheck/build y registrar resultado. Tomar capturas del estado visual si posible.
- Exigir reproducibilidad antes de optimización estética.
**Salida:** baseline reproducible + riesgos conocidos.

## Fase 1 — Un agente autónomo, 1-2 sesiones
- Instalar OpenCode V2, conectar ChatGPT/OpenCode, cargar AGENTS/skills.
- Un solo objetivo pequeño: indicador de turno más legible o un elemento decorativo discreto en una zona del bar.
- Dejarlo explorar, implementar, probar, corregir y resumir SIN pedir asistencia sobre detalles ordinarios.
**Salida:** un diff y un reporte QA verificable; no requiere Orca.

## Fase 2 — Orquestador + subagentes, 2-3 sesiones
- Activar orchestrator, scout, implementador, reviewer, QA.
- Delegación secuencial dentro de un mismo worktree: scout -> dev -> QA -> reviewer.
- Comparar time-to-result y tasa de errores contra el método chat tradicional.
**Salida:** ciclo repetible para cualquier ticket pequeño.

## Fase 3 — Orca y worktrees, 2-3 sesiones
- Instalar Orca, registrar repo, crear worktree por tarea y asignar un escritor por worktree.
- Ejemplo A: ambiente del bar solo apps/web; B: tests Socket.io solo apps/server.
- Evitar cambiar packages/shared en paralelo; integrar de uno en uno y volver a correr gates.
**Salida:** dos tareas concurrentes sin conflictos de archivos y revisión separada.

## Fase 4 — Memoria y conocimiento, 1-2 sesiones
- Instalar Engram y probar recuperación controlada de decisiones no sensibles.
- Considerar Gentle AI con dry-run; revisar duplicados de skills y cambios en configuración.
- Registrar convenciones visuales, criterios de Done y anti-patrones propios.
**Salida:** nuevo agente entiende por qué se diseñó una solución sin arrastrar todo el chat.

## Fase 5 — Calidad avanzada y MCP, progresiva
- CI GitHub Actions en rama de experimentación.
- E2E navegador con Playwright si se justifica y tras aprobación de dependencias.
- MCP del navegador solo cuando hagan falta pruebas visuales. GitHub: preferir git local read-only al principio; tokens mínimos.
- Integrar nuevas APIs externas solo con costo y secretos controlados.
**Salida:** señal objetiva de calidad; menos supervisión manual.

## Fase 6 — Autonomía prolongada, solo con controles maduros
- Dividir objetivos grandes como Stage 8/9 en tickets independientes de menos de una jornada.
- Ejecutar en contenedor/usuario aislado, permisos mínimos, cuotas máximas, tiempo/pasos máximos y cortes por error.
- No habilitar autopush/autodeploy. Checkpoints y revisión humana entre trabajos.
**Salida:** agente trabaja en ciclos largos sin comprometer el repo ni la cuenta.

## Primer backlog sugerido (con límites)
1. Auditar de forma read-only la divergencia README/CHECKPOINT/realidad.
2. Implementar una mejora visual mínima y observable solo en apps/web (indicador del turno o zona de bar simple).
3. Incorporar pruebas de filtrado de señales privadas de socios solo si falta cobertura.
4. Diseñar Stage 8: Zonas A/B/C de ambiente en tickets separables, con rendimiento medido.
5. Iluminación dinámica con escenas comparables y fallback de rendimiento.
6. NPCs ambientales con estado desacoplado del gameplay.
7. Audio por buses con volúmenes y limpieza de listeners.

## Métricas de aprendizaje
- % tareas que terminan sin intervención intermedia.
- % que pasan tests y revisión al primer intento.
- Cantidad de aprobaciones requeridas (alto para permisos peligrosos, bajo para tareas rutinarias).
- Conflictos de Git por integrar worktrees.
- Consumo/cuota por tarea, tiempo de ciclo, bugs escapados y diffs revertidos.
