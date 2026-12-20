# Extensión VS Code y VSIX

La extensión nativa añade una vista de estado y comandos de Alfred Dev a VS
Code. Requiere VS Code `^1.85.0` y GitHub Copilot Chat para las acciones que
abren el chat con `@alfred`.

## Uso

### Activity Bar y TreeView

1. Abre **Alfred Dev** en la Activity Bar.
2. En **Estado del Proyecto (status.md)** consulta el flujo, la fase, la gate
   pendiente y la siguiente acción del primer workspace abierto.
3. Usa las acciones del árbol para **Refrescar estado**, **Hablar con Alfred**,
   **Ver progreso**, **Retomar trabajo** o **Seleccionar perfil de modelo**.

La vista lee `docs/project/status.md` desde el primer workspace. Si el fichero
no existe, muestra que el estado vive en GitHub Issues; si no hay un workspace,
muestra que no hay ninguno abierto. El lector rechaza snapshots de más de 64
KiB y el parser limita cada campo visible a 200 caracteres. Si el workspace es
de confianza y `origin` apunta a GitHub, añade el grupo **Issues abiertas**
(hasta 20, sin PRs); un clic abre `html_url`. En Restricted Mode no hay GET.

### Paleta de comandos

Abre la Paleta de comandos y busca la categoría **Alfred Dev**:

| Comando | Resultado |
|---------|-----------|
| **Alfred Dev: Iniciar Flujo** | QuickPick con Feature, Quick, Fix, Spike, Discuss, Map codebase, Audit, UAT, Ship y Lucius. Abre el chat con un prompt `@alfred` fijo. Cancelar no abre el chat. |
| **Alfred Dev: Comprobar actualización** | Compara la versión local con el latest GitHub Release. Si coincide, está al día; si hay otra, muestra local, remota y URL. Si no hay releases o falla la red, error accionable (no Marketplace). |
| **Alfred Dev: Refrescar Estado** | Vuelve a leer y representar el snapshot local. |
| **Alfred Dev: Hablar con Alfred** | Abre el chat con `@alfred`. |
| **Alfred Dev: Ver progreso** | Abre el chat con un prompt `@alfred` para reconstruir el estado desde Issues/PRs y `docs/project/status.md`. No inventa estado ni consulta GitHub desde la extensión. |
| **Alfred Dev: Pausar trabajo** | Abre el chat con un prompt `@alfred` para dejar handoff en la issue in-progress o en el snapshot. No implementa código. |
| **Alfred Dev: Retomar trabajo** | Abre el chat con un prompt `@alfred` para continuar in-progress / in-review o el snapshot local. |
| **Alfred Dev: Ajustes** | QuickPick: perfil de modelo, toggle de memoria, toggle de diagnósticos Secret Guard, instalar Secret Guard y explorar memoria local. Reutiliza comandos y settings existentes. |
| **Alfred Dev: Seleccionar perfil de modelo** | Guarda el perfil elegido como ajuste global: preferencia de interfaz; no modifica los modelos de los agentes. |
| **Alfred Dev: Abrir galería visual** | Muestra tres propuestas locales y guarda la elegida tras confirmación explícita. |
| **Alfred Dev: Instalar Secret Guard pre-commit** | Instala voluntariamente el hook de detección de secretos del repositorio. |
| **Alfred Dev: Guardar/Consultar/Buscar memoria local** | Usa el backend local opt-in también cuando el runtime no ofrece la API MCP. |
| **Alfred Dev: Borrar memoria local** | Elimina el fichero cifrado y la clave de este perfil tras confirmación, y recicla el provider MCP. |
| **Alfred Dev: Explorar memoria local** | Webview CSP/nonce sobre el KV cifrado: lista claves y `updatedAt`, busca, muestra una clave escapada y borra con confirmación. Exige trust y opt-in. |
| **Alfred Dev: Abrir Kanban Ralph** | Solo en paleta si Ralph está activa y anuncia `openKanban`. |
| **Alfred Dev: Ejecutar tarea Ralph** | Solo si Ralph anuncia `runTask`. Trust + `prd.json` (multi-root) + QuickPick de IDs. |
| **Alfred Dev: Iniciar/Detener runner Ralph** | Solo si Ralph anuncia esos comandos. El runner exige el webview Kanban. |
| **Alfred Dev: Sincronizar issue con Ralph** | Visible solo cuando Ralph anuncia `ralph-suite.syncIssue`. Pide número de issue y estado, y delega en Ralph, que exige un label `github:#N` u `owner/repo#N` y escribe solo `.ralph/task-<id>-status`. |

## Perfil global de modelo

El ajuste `alfred-dev.modelProfile` acepta `luna`, `terra` o `sol` y tiene
`luna` como valor predeterminado. El comando **Alfred Dev: Seleccionar perfil
de modelo** lo guarda con alcance **global**, por lo que es una preferencia
de interfaz (de la instalación de VS Code, no de un agente o workspace
concreto); no modifica los modelos de los agentes.

Este selector es una referencia de coste y de uso para la interfaz. No
reescribe ni selecciona dinámicamente los arrays `model` del frontmatter de
los agentes: esos arrays siguen definiendo su propia prioridad y sus fallbacks.
Tampoco selecciona el modelo de Ralph Suite: Ralph lee
`ralph-suite.modelProfiles` y no consulta `alfred-dev.modelProfile`.

## Issue #2: memoria, secretos y galería

La memoria local se activa con `alfred-dev.memory.enabled` y permanece apagada
por defecto. Persiste un sobre JSON `version: 2` cifrado con AES-256-GCM, con
clave aleatoria custodiada por VS Code `SecretStorage` y nunca escrita en
`memory.json`. Mantiene escritura atómica, límite previo de 256 KiB y
sanitización de secretos; rechaza explícitamente el formato legado en claro. Si el
runtime expone `registerMcpServerDefinitionProvider`, registra un servidor MCP
stdio con `memory_put`, `memory_get` y `memory_search`; exige workspace trust,
reacciona a una concesión de confianza sin recarga, escucha
`alfred-dev.memory.enabled` para registrar o liberar el provider y evita el
doble registro. Un fallo al leer la clave no se cachea. El listado MCP
(`provideMcpServerDefinitions`) no abre el listener ni inyecta
`ALFRED_DEV_MEMORY_KEY_SOCKET`. En `resolveMcpServerDefinition`, justo antes
del spawn, el hijo recibe el path del JSON y el socket; la clave cruza por
IPC local de un solo uso (32 bytes, un accept, timeout corto). Tras
**Borrar memoria local** se dispone y, si sigue el opt-in con trust, se
vuelve a registrar el provider reutilizando el mismo handle de suscripción.
Residual: el path del socket es visible en el entorno del hijo durante el
arranque; VS Code no permite inyectar un descriptor. En Unix el inode
queda `0o600` (solo el uid del proceso). En Windows se usa
`listen({ path, exclusive: true })`; Node `net` no expone DACL nativa y
no se finge el control: named pipes de sesión de usuario no suelen ser
world-connectable entre sesiones, pero Everyone puede ser un problema en
máquinas compartidas. El proceso solo se
arranca al utilizarlo. VS Code `^1.85.0` sigue
soportado mediante los comandos equivalentes, incluido el borrado local,
cuando esa API no existe. El comando **Explorar memoria local** abre un
webview con la misma CSP que la galería (`default-src 'none'`, style/script
nonce, `img-src 'none'`, `localResourceRoots: []`). Lista metadatos (`list()`),
no vuelca values al HTML inicial, filtra por clave, revela con
`get`+sanitización y borra con confirmación. MCP no expone tools nuevas en
este corte. La memoria no usa red. Las llamadas de red propias de la extensión
son GETs públicos, sin token y sin telemetría: **Comprobar actualización** a
GitHub Releases y, al cargar o refrescar el TreeView en un workspace de
confianza, issues abiertas de `api.github.com/repos/{owner}/{repo}/issues`.

El diagnóstico de Secret Guard se ejecuta al guardar y solo avisa; omite
documentos de más de 64 KiB. El comando
de instalación añade un hook `pre-commit` gestionado; no puede bloquear de
forma universal todas las ediciones del editor. El hook inspecciona blobs del
índice con `git show :<path>`, usa argumentos sin shell y resuelve la ruta de
hooks mediante Git para admitir worktrees. La galería usa CSP estricta, nonce,
escape HTML y `localResourceRoots: []`; el catálogo local es opcional y el
fallback siempre ofrece tres propuestas. La instalación del hook y la
escritura confirmada de `docs/style-direction.md` requieren workspace trust.

## Issue #3A / #40: Ralph Suite

La integración es opcional y resuelve solo el ID canónico
`ralph-suite.ralph-suite`. No hay `extensionDependencies`. GitHub Issues/PRs
es la fuente colaborativa; `prd.json` es el backlog local de Ralph;
`.ralph/` es runtime. El puente exige workspace trust. `runTask` lee
`prd.json` (tamaño, IDs `ISSUE-*`, estados; setting `ralph-suite.prdPath`
sin traversal) y, en multi-root, la carpeta que tiene el PRD. Cada acción
exige la capacidad exacta; la paleta usa `when` por `setContext`. Nunca
ejecuta cuerpos de issues ni prompts. `syncIssue` delega en
`ralph-suite.syncIssue` con `githubIssueNumber` entero `1..999999` y `status`
`todo|inprogress|blocked|completed`. Alfred no envía `workspaceRoot`: en
multi-root Ralph resuelve la carpeta por su cuenta. Ralph solo reconoce labels
`github:#N` u `owner/repo#N`; no traduce `ISSUE-00N` a GitHub `#N`, no modifica
`prd.json` y escribe `.ralph/task-<id-local>-status`. El paralelismo permanece
fuera del alcance de Alfred según ADR-016. Contrato en Ralph:
[ralph-suite#1](https://github.com/SrScorpio/ralph-suite/issues/1).

## Desarrollo local

Desde la raíz del repositorio:

```bash
npm ci
npm test
npm run compile
npm run sbom
npm run package
```

`npm ci` instala las dependencias fijadas por el lockfile. `npm test` ejecuta
los contratos con `node:test` y compila antes mediante `pretest`. `npm run
compile` genera JavaScript en `out/`. `npm run package` crea el VSIX local con
`@vscode/vsce`; no publica nada en el Marketplace. `npm run sbom` regenera y
valida el CycloneDX reproducible con la herramienta local fijada en el lockfile.

## Contenido permitido del VSIX

`.vscodeignore` aplica una allowlist al paquete. El VSIX contiene:

- `out/**/*.js`, el runtime compilado de la extensión;
- `package.json`, el manifiesto de contribuciones de VS Code;
- `README.md`, la documentación principal;
- `LICENSE`, la licencia del proyecto;
- `catalog/**/*.md` y `catalog/**/*.json`, el catálogo que
  `scripts/stage-catalog.js` prepara en `vscode:prepublish` (12 agentes,
  skills de proceso de `skills/core/`, instrucciones y plantillas).

Quedan excluidos, entre otros, `src/`, `tests/`, `docs/`, `agents/`, `skills/`,
`instructions/`, `templates/`, `plugin.json`, los instaladores, los mapas de
fuente, `.github/`, `.vscode/` y `node_modules/`. Por eso el VSIX distribuye la
interfaz nativa, su runtime y el catálogo de proceso; solo las skills de
stack (`skills/stack/`) quedan fuera del VSIX y se instalan con los
instaladores del repo.
