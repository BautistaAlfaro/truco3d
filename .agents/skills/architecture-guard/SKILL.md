---
name: architecture-guard
description: Evaluar impacto de cambios y preservar límites del monorepo antes de una tarea de desarrollo
---

# Protección de arquitectura

- No reconstruir Next.js, Socket.io, R3F ni motor de Truco porque el agente prefiera otra tecnología.
- Identificar productores y consumidores de DTO, Zod, Zustand y eventos.
- Separar cambio visual / comportamiento de UI / autoridad de servidor / lógica pura.
- Favorecer cambios reversibles en una sola capa y un solo worktree.
- Migraciones de arquitectura, nuevas dependencias, nuevos MCP con ejecución remota y cambios de configuración de producción requieren aprobación.
- Si una propuesta afecta más de dos capas, presentar el mapa de impacto y partirla en tickets secuenciales.
