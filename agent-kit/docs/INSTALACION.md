# Instalación, Windows / Linux / WSL

**En Windows:** podés trabajar nativamente con PowerShell; OpenCode suele dar una mejor experiencia terminal en WSL cuando las herramientas de Unix son necesarias. No mezcles clones y `node_modules` de Windows con WSL en la misma carpeta. La documentación actual de Gemini CLI recomienda Windows 11; si tu PC sigue en Windows 10, para Gemini CLI preferí Linux/WSL compatible y verificá sus requisitos.

## 0. Verificar herramientas

```bash
node -v
git --version
pnpm --version
```

Usá Node.js 22 LTS o una versión admitida por el proyecto y administrá pnpm con Corepack:

```bash
corepack enable
corepack prepare pnpm@10.18.0 --activate
```

## 1. Clonar SOLO si no lo tenés local

```bash
git clone https://github.com/BautistaAlfaro/truco3d.git
cd truco3d
pnpm install --frozen-lockfile
pnpm test
pnpm -r run typecheck
pnpm build
```

Si ya existe un clon local con trabajo sin subir, NO lo sustituyas. `git status` y backup primero.

## 2. Crear rama de laboratorio

```bash
git status
git switch -c chore/agent-setup
```

Copiá desde este kit a la raíz del repo: `AGENTS.md`, `opencode.jsonc`, carpeta `.opencode`. No copies `extras` salvo que decidas activar CI. Compará archivos preexistentes.

## 3. Instalar OpenCode V2

Documento: https://opencode.ai/docs/

```bash
npm install -g @opencode/cli
opencode --version
opencode
```

OpenCode V2 usa claves `permissions` (plural), `shell` y `subagent`; configs V1 de blogposts pueden fallar o tener otros significados.

Dentro del TUI:
- `/connect` -> OpenAI -> Sign in with ChatGPT (cuota Plus/Pro).
- `/connect` -> OpenCode Go -> clave que te entrega el portal del servicio que contrataste.
- `/models` -> comprobá los modelos REALMENTE disponibles; elegí uno en la sesión.

Los perfiles del kit **no fijan nombres de modelo**, así pueden heredar el modelo de la sesión sin romperse por IDs inexistentes. Luego asignales `model: proveedor/modelo` copiando literalmente el identificador que muestra `/models`.

## 4. Instalar Orca (en etapa multi-worktree)

Descarga oficial: https://orca.dev/
- Registrar el repositorio local.
- Detectar/seleccionar el agente CLI instalado (OpenCode, Codex, Gemini CLI según proceda).
- Crear una sesión/branch por tarea, preferentemente con worktree dedicado.
- No asignar dos escritores a la misma carpeta.
- Si usás Orca para lanzar OpenCode, verificá que use la misma ubicación, auth y versión que probaste en la terminal.

Orca es una interfaz de sesiones y worktrees. Su orquestación no reemplaza la política de tu AGENTS.md ni las pruebas.

## 5. Gemini opcional

Documentación: https://geminicli.com/docs/get-started/authentication/

```bash
npm install -g @google/gemini-cli
gemini
```

Elegí `Sign in with Google`, con tu cuenta Google AI Pro si la tenés. El plan personal se utiliza **dentro de Gemini CLI** según cuota y condiciones de Google. Para modelos de Google dentro de OpenCode `/connect`, verificá el método del proveedor; una API key de AI Studio es una credencial y cuota distinta de la suscripción.

## 6. Engram opcional, después del primer experimento

Instalación oficial: https://github.com/Gentleman-Programming/engram

```bash
engram setup opencode
```

Ejecutar solamente después de instalar Engram siguiendo las instrucciones de la release oficial y revisar los archivos que el setup modifique. Engram puede guardar memoria entre sesiones; no uses memoria para secretos.

## 7. Gentle AI opcional, después del primer experimento

Instalación oficial: https://github.com/Gentleman-Programming/gentle-ai
- Linux/macOS: consultar instalación oficial y versiones, no ejecutar scripts remotos sin revisarlos.
- Windows: la vía actual es `go install`, requiere Go reciente según release.

```bash
gentle-ai install --dry-run --agent opencode --scope workspace --preset minimal
```

Inspeccionar plan y cambios; recién entonces considerar la instalación real, preferentemente en otra rama. Gentle AI agrega assets administrados: **puede entrar en conflicto con el AGENTS.md y perfiles manuales del kit**. Elegí integrar/mezclar, no instalar indiscriminadamente. Gentle Shell no se instala en esta arquitectura inicial.

## 8. Verificación

- OpenCode abre en raíz del monorepo y ve `AGENTS.md`.
- `/models` muestra las credenciales conectadas.
- El perfil `orchestrator` aparece como primario.
- `reviewer`, `scout`, `dev-3d`, `dev-backend`, `dev-gameplay`, `qa` aparecen como subagentes.
- No se permite un push sin cambiar configuración o recibir aprobación explícita.
- `pnpm test`, `pnpm -r run typecheck`, `pnpm build` funcionan o registraste de forma precisa el baseline previo.

## Problemas comunes

- Perfil invisible: revisar nombre `.opencode/agents/*.md`, frontmatter y abrir OpenCode desde la raíz.
- Perfil heredó el mismo modelo: esperado. Para uno distinto, fijar `model` explícito con ID real de `/models`.
- El subagente no escribe: revisar `permissions` específicas del perfil, no otorgar `edit: *` global.
- Problemas de permisos: OpenCode V2 usa `permissions` arrays; no mezclar snippets antiguos V1.
- CLI de Gemini incompatible con tu OS: no forzar un entorno no soportado; usar Linux/WSL o dejar Gemini para fase posterior.
