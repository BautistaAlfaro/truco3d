---
name: Task Handoff
description: Preparar tareas pequeñas, handoffs entre worktrees y entregables verificables de equipos de agentes
---

# Handoffs entre agentes

Antes: escribir ticket con ID, objetivo, dueño, áreas autorizadas, dependencia de otras tareas, criterios de aceptación, rama/worktree asignado, comandos a ejecutar y riesgos.
Durante: informar bloqueos y cambios de alcance sin tomar archivos de otro escritor.
Después: entregar `git diff --stat`, lista de archivos, resumen de decisiones, pruebas ejecutadas con resultados, hallazgos del reviewer y pasos de prueba manual.
Para Orca: cada sesión usa su propio worktree. El orquestador de un worktree no controla automáticamente otras sesiones: compartir el ticket/handoff o usar orquestación explícita.
La integración entre worktrees requiere aprobación y gates posteriores.
