# Liar's Truco — Kit de desarrollo con agentes (OpenCode V2)

**Fecha de diseño:** 2026-11-14. **Estado:** plantillas propuestas; no instaladas en tu PC ni aplicadas a GitHub.

**Proyecto existente:** https://github.com/BautistaAlfaro/truco3d (privado)

Este kit agrega una capa de instrucciones, perfiles, skills y prompts al monorepo EXISTENTE. No es un clon del videojuego ni reemplaza su código. Antes de copiar, inspeccioná si tenés cambios locales no versionados.

## Orden exacto

1. Leer `docs/INSTALACION.md` y `docs/ROADMAP.md`.
2. Hacer backup/commit de tu estado local en una rama de experimentación.
3. Confirmar que `pnpm test`, `pnpm -r run typecheck` y `pnpm build` funcionan en tu máquina. Registrar fallas preexistentes.
4. Copiar `AGENTS.md`, `opencode.jsonc` y `.opencode/` a la raíz de `truco3d`. Comparar/mezclar; no reemplazar archivos existentes sin revisar.
5. Abrir OpenCode V2 en la raíz, conectar ChatGPT y OpenCode Go, elegir modelo real con `/models`.
6. Ejecutar `prompts/00-auditoria-solo-lectura.md` usando Plan o el orquestador; verificar su reporte.
7. Ejecutar `prompts/01-primera-tarea.md`, con una sola tarea y un único escritor.
8. Cuando el ciclo funcione, abrir Orca y crear sesiones/trabajos independientes para tareas paralelas.
9. Opcional: incorporar Engram y después Gentle AI; nunca instalar ambos paquetes de instrucciones sin revisar posibles conflictos.
10. Ejecutar el megaprompt `prompts/02-megaprompt-orquestador.md` en una rama/worktree de experimento cuando haya baseline confiable.

## Qué trae

- `AGENTS.md`: contrato compartido de arquitectura y seguridad.
- `opencode.jsonc`: permisos de OpenCode V2, conservadores pero prácticos.
- `.opencode/agents/`: orquestador y especialistas.
- `.opencode/skills/`: conocimiento reutilizable (reglas, realtime, R3F, QA, entregables y preservación).
- `prompts/`: auditoría, primera tarea, megaprompt y trabajo en worktrees.
- `docs/`: instrucciones, roadmap, elección de modelos, plantilla de entrega.
- `extras/.github/workflows/quality.yml`: CI opcional (no se activa hasta que la copies a `.github/workflows/`).

## Restricciones

- No asumas que los subagentes de OpenCode crean worktrees: normalmente comparten el directorio de la sesión. Parallelismo de escritura SOLO si Orca/Git asignan worktrees separados.
- No mezcles claves de API con cuentas de suscripción: ChatGPT puede autenticarse con `/connect`; Google AI Pro funciona con Gemini CLI, mientras que el proveedor Google en OpenCode puede requerir API/Vertex y facturación separada.
- No se hace `git push`, merge, deploy, cambios de secretos, operaciones destructivas ni migraciones sin aprobación.
- Los permisos del agente NO sustituyen a un sandbox de sistema operativo.
- No inventar que pasaron tests ni afirmar que se ejecutó una interfaz visual que no fue inspeccionada.

Documentación oficial: https://opencode.ai/docs/agents · https://opencode.ai/docs/permissions · https://opencode.ai/docs/skills · https://orca.dev/ · https://geminicli.com/docs/get-started/authentication/
