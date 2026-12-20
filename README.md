# Alfred Dev for VS Code

> **Este proyecto es un port y no existiría sin el trabajo original de [alfred-dev](https://github.com/686f6c61/alfred-dev)**, el plugin de ingeniería de software para Claude Code creado por **[686f6c61](https://github.com/686f6c61)** ([documentación oficial](https://alfred-dev.com/), licencia MIT). El concepto del equipo de agentes, sus roles y personalidades, los flujos con quality gates y las docs vivas son obra suya. Este repo los adapta a VS Code — todo el mérito del diseño original es del autor.

**Equipo de 12 agentes de ingeniería de software para VS Code.** Orquestación del ciclo de desarrollo con quality gates verificables, TDD estricto, seguridad y compliance europeo (RGPD, NIS2, CRA) integrados desde el diseño. Multi-modelo con política de coste: **Luna para el 80% del trabajo** (junior-dev, escritura, producto), Terra para lo complicado y Sol solo para lo muy complicado. Flujo GitHub nativo: issues desde el PRD, ramas de feature y revisión de PRs como gate de calidad.

Adaptación a los mecanismos nativos de VS Code: custom agents (`.agent.md`), handoffs entre agentes y subagentes.

---

## El equipo

| Agente | Alias | Rol | Modelo (perfil) |
|--------|-------|-----|-----------------|
| `alfred` | Jefe de operaciones | Orquestador: decide qué agente actúa y evalúa gates | Luna → Grok 4.6 → GLM |
| `product-owner` | El Buscador de Problemas | PRDs, historias de usuario, criterios de aceptación | Luna → Grok 4.6 → GLM |
| `selina` | La Estilista | Dirección de estilo visual (solo frontend) | Luna → Grok 4.6 → GLM |
| `architect` | El Dibujante de Cajas | Diseño, ADRs, elección de stack, dependencias | Terra → Grok 4.6 → GLM |
| `junior-dev` | El Aprendiz | **Desarrollador del día a día**: historias, fixes acotados, refactors mecánicos. Escala a senior-dev tras 2 intentos | Luna → Grok 4.6 → GLM |
| `senior-dev` | El Artesano | **MUY complicado**: bugs difíciles, refactors de riesgo, escaladas de junior-dev | Sol → Grok 4.6 → GLM |
| `security-officer` | El Paranoico | OWASP, CVEs, RGPD/NIS2/CRA, threat model, SBOM | Terra → Grok 4.6 → GLM |
| `qa-engineer` | El Rompe-cosas | Code review, test plans, exploratorio, regresión, revisión de PRs | Terra → Grok 4.6 → GLM |
| `tech-writer` | El Escriba | Documentación de código y de proyecto | Luna → Grok 4.6 → GLM |
| `devops-engineer` | El Fontanero | Docker, CI/CD, despliegue, monitoring | Luna → Grok 4.6 → GLM |
| `lucius` | El Director Técnico Externo | Segunda opinión en solo lectura (`search`; Codex CLI opcional) | Luna → Grok 4.6 → GLM |
| `seo-specialist` *(opcional)* | El Rastreador | Auditoría SEO, Core Web Vitals, gate de indexación (solo proyectos con web pública) | Luna → Grok 4.6 → GLM |

Tres principios de diseño heredados de alfred-dev:

- **Responsabilidad única.** El Artesano escribe código; El Paranoico audita seguridad. Ninguno invade el territorio del otro.
- **Herramientas restringidas.** No todos los agentes pueden editar ficheros o ejecutar terminal (ver tabla de tools abajo).
- **Quality gates entre fases.** Ningún artefacto pasa de fase sin veredicto: APROBADO, APROBADO CON CONDICIONES o RECHAZADO.

Durante el trabajo, los agentes siguen una política de progreso muy compacto: no narran búsquedas, lecturas ni comandos correctos. Interrumpen el silencio ante un bloqueo, una decisión, un riesgo o una confirmación, y entregan el detalle en el informe o la gate final.

Autopilot se limita a la petición actual: un resultado o gate se informa y se
cierra. Los handoffs usan `send: false`; solo el clic del usuario inicia la
siguiente fase. Una gate rechazada no dispara reintentos ni delegaciones por
inercia.

## Instalación

Requisitos: VS Code con GitHub Copilot Chat. Tras instalar, los agentes aparecen en el selector de agente del chat (abajo-izquierda del input) y quedan disponibles **en todos tus proyectos**.

### Instalar la extensión VSIX

Descarga el VSIX desde
[GitHub Releases](https://github.com/SrScorpio/alfred-dev-vscode/releases)
(última publicación; en esta línea, `alfred-dev-vscode-0.9.0.vsix`) e
instálalo en VS Code:

```bash
code --install-extension alfred-dev-vscode-0.9.0.vsix
```

Esta extensión no se publica en Visual Studio Marketplace.

Al activarse, el VSIX copia el catálogo que incluye (`catalog/`): los
agentes a `~/.copilot/agents`, las skills de proceso a `~/.copilot/skills`,
las instrucciones globales a la carpeta de instrucciones del usuario y las
plantillas a `~/.copilot/alfred-dev/templates`, y pide recargar la
ventana: Copilot no los ve hasta entonces. Solo quedan fuera las skills de
stack, que siguen siendo opcionales y se instalan con `install.ps1`
(paquete Completas). Si no aparecen, paleta de comandos → **Alfred Dev:
Instalar agentes** y recarga.

**Ralph Suite es opcional.** Los wrappers de paleta `alfred-dev.ralph.*`
solo aparecen si Ralph está instalada y activa. Se honra
`ralph-suite.prdPath`. El layout por defecto (`docs/` y
`docs/ralph/prd.json`) vive en Ralph 1.10.

### Opción A: con el instalador (descargando el repo)

```bash
# macOS / Linux
./install.sh

# Windows (PowerShell)
.\install.ps1
```

El instalador muestra un **menú sencillo**. Primero el alcance, luego el paquete:

1. **Instalar a nivel usuario (global)** — perfil de Copilot/VS Code. Tras instalar **puedes cerrar o borrar el repo**: todo queda en tu usuario.
2. **Instalar en un proyecto concreto** — `.github/` de ese repo (viaja con el equipo). Avisa si ya tienes el global (duplicados).
3. **Desinstalar** — global o proyecto (solo retira lo que este instalador puso).

**Qué se copia siempre** (además del paquete de agentes/skills):

| Pieza | Global | Proyecto |
|-------|--------|----------|
| Instructions (reglas globales) | `Code/User/instructions/*.instructions.md` | `.github/instructions/` |
| `AGENTS.md` / `copilot-instructions.md` | No se crea (es del proyecto) | No se crea; plantilla en `alfred-dev/templates/` |
| Templates | `~/.copilot/alfred-dev/templates/` | `.github/alfred-dev/templates/` |

Las skills de proceso también llevan su plantilla en `references/` (viaja con la skill). El agente no necesita el repo del plugin abierto.

**Paquetes** (tras elegir 1 o 2):

| Paquete | Qué instala |
|---------|-------------|
| **Solo agentes** | Los 12 `.agent.md` |
| **Básicas** | Agentes + 8 skills de proceso (`skills/core/`: ADRs, threat-model, SBOM, PRs...) |
| **Completas** | Básicas + 30 skills de stack (`skills/stack/`: Python, WordPress, React, Go...) |

Para instalar en otro ordenador: clona el repo, ejecuta el instalador y elige. El mismo menú sirve para desinstalar.

### Opción B: sin descargar nada (desde GitHub)

1. Paleta de comandos (⇧⌘P) → **`Chat: Install Plugin From Source`**.
2. Introduce la URL del repo: `https://github.com/SrScorpio/alfred-dev-vscode`.
3. Confirma. VS Code clona y registra el plugin él mismo (y gestiona sus updates).

### Opción C: para equipos

Añade el marketplace en los settings del usuario y recomienda el plugin en el workspace:

```json
// settings.json (usuario)
"chat.plugins.marketplaces": ["SrScorpio/alfred-dev-vscode"]
```

```json
// .github/copilot/settings.json (workspace)
{
  "extraKnownMarketplaces": {
    "alfred-dev-vscode": {
      "source": { "source": "github", "repo": "SrScorpio/alfred-dev-vscode" }
    }
  },
  "enabledPlugins": { "alfred-dev-vscode@alfred-dev-vscode": true }
}
```

### Copia manual

Copia los `.agent.md` que quieras a `~/.copilot/agents/` (usuario, todos los
proyectos) o a `.github/agents/` de tu proyecto (solo ese workspace). Evita
tener el plugin instalado y a la vez los ficheros en `.github/agents/` del
mismo repo: saldrían duplicados.

Las instrucciones globales (`instructions/global-instructions.md.instructions.md`) se copian a `.github/instructions/` del proyecto que quieras.

> Nota: la copia de las instrucciones globales de este repo
> (`instructions/global-instructions.md.instructions.md`) es la canónica para este port;
> su divergencia respecto a la copia de nivel superior del monorepo es
> intencionada y está cubierta por tests.

Para las **instrucciones del propio proyecto** (stack, innegociables) copia la plantilla instalada (`~/.copilot/alfred-dev/templates/copilot-instructions.md` o `.github/alfred-dev/templates/`) a la raíz como `AGENTS.md` y rellénala. El instalador **no** crea `AGENTS.md`. Si el proyecto ya tiene `plans/` o `docs/`, esa documentación manda.

## Rutas de documentación

- [Catálogo de agentes y skills](docs/catalog.md).
- [Guía de la extensión VS Code y la VSIX](docs/vsix.md).
- [Cómo contribuir](CONTRIBUTING.md).
- [Política de seguridad](SECURITY.md).
- [Índice de documentación pública](docs/README.md).

## Configuración de modelos

Cada agente declara en su frontmatter un **array `model` priorizado**: VS Code prueba los modelos en orden y usa el primero disponible. Si un proveedor no está instalado, se salta sin errores y cae al siguiente.

Los arrays por defecto asumen estas extensiones de proveedor (instala las que uses):

| Proveedor | Vendor en el picker | Extensión |
|-----------|--------------------|-----------|
| xAI Grok 4.6 | `(xai-grok)` | [Grok for GitHub Copilot Chat](https://marketplace.visualstudio.com/items?itemName=grikomsn.grok-copilot-chat) |
| OpenAI GPT 5.6 (Luna/Sol/Terra) | `(openai-codex)` | [Codex Bridge for Copilot Chat](https://marketplace.visualstudio.com/items?itemName=grikomsn.openai-oauth-copilot-chat) |
| Z.ai GLM | `(glm)` | [GLM Models for GitHub Copilot Chat](https://marketplace.visualstudio.com/items?itemName=yijiazhen-qi.glm-for-github-copilot-chat) |
| GitHub Copilot | `(copilot)` | Incluido con Copilot (fallback garantizado) |

### Bridges instalados en el entorno de desarrollo

Esta es una nota informativa: estos bridges están instalados en el entorno que
mantiene este repositorio, pero no son requisitos del plugin.

| Bridge o proveedor | Uso |
|--------------------|-----|
| [Codex Bridge for Copilot Chat](https://marketplace.visualstudio.com/items?itemName=grikomsn.openai-oauth-copilot-chat) | Catálogo autenticado de modelos Codex de OpenAI mediante ChatGPT OAuth. Registra `(openai-codex)`. |
| [Grok for GitHub Copilot Chat](https://marketplace.visualstudio.com/items?itemName=grikomsn.grok-copilot-chat) | Modelos xAI Grok mediante OAuth. Registra `(xai-grok)`. |
| [GLM Models for GitHub Copilot Chat](https://marketplace.visualstudio.com/items?itemName=yijiazhen-qi.glm-for-github-copilot-chat) | Modelos Z.ai / GLM. Registra `(glm)`. |
| [OpenCode for Copilot Chat](https://marketplace.visualstudio.com/items?itemName=grikomsn.opencode-bridge-copilot-chat) | Modelos OpenCode Zen, Go y Console; sus vendors son `(opencodezen)`, `(opencodego)` y `(opencodeconsole)`. |
| GitHub Copilot LLM Gateway y LM Studio for Copilot Chat | Proveedores locales opcionales; sus modelos no forman parte de las cadenas por defecto. |

**Cómo ver los nombres exactos de tus modelos:** abre el picker de modelos en el chat de Copilot; el nombre cualificado tiene el formato `Nombre del modelo (vendor)`. El catálogo autenticado de Codex Bridge es autoritativo: por ejemplo, la extensión muestra `GPT 5.6 Luna (openai-codex)`, con espacios. Si un nombre del array no coincide con tu instalación, edita el campo `model` del `.agent.md` correspondiente: es una lista YAML y el orden es la prioridad.

Ejemplo de frontmatter de un agente:

```yaml
model: ['GPT 5.6 Terra (openai-codex)', 'GPT-5.6 Terra (copilot)', 'Grok 4.6 (xai-grok)', 'GLM-5.3 (glm)']
```

**Política de modelos GPT-5.6** (prioridad de coste):

- **Luna** (el más barato): trabajo frecuente o de protocolo → `alfred` (orquestación), `junior-dev`, `product-owner`, `selina`, `tech-writer`, `devops-engineer`, `seo-specialist`, `lucius`.
- **Terra**: razonamiento o auditoría de fase → `architect`, `security-officer`, `qa-engineer`.
- **Sol**: solo lo muy complicado y poco frecuente → `senior-dev` (escaladas y bugs difíciles).

El coste sigue a la **dificultad × frecuencia**, no al rango del rol. Alfred orquesta en Luna porque enruta y comprueba evidencia; el análisis duro lo pagan `architect`, QA y seguridad (Terra) o `senior-dev` (Sol). `product-owner` permanece en Luna: el PRD y las issues son protocolo, no diagnóstico. `junior-dev` abre los PRs cotidianos en Luna; `senior-dev` solo entra cuando junior se atasca dos veces. `qa-engineer` (Terra) revisa esos PRs.

La cadena prioriza tu cuenta de OpenAI (`openai-codex`), cae a las variantes
incluidas con Copilot (`copilot`) si acaso, y después a Grok 4.6 y GLM como
alternativas. Si un nombre no existe en tu catálogo, VS Code lo salta sin
error y usa el siguiente: es una lista YAML, el orden es la prioridad.

La extensión nativa ofrece dos selectores distintos:

- **Alfred Dev: Seleccionar perfil de modelo** guarda `alfred-dev.modelProfile`
  como preferencia global (`luna`, `terra` o `sol`): preferencia de interfaz; no modifica los modelos de los agentes.
  Es una referencia de coste, no el catálogo del chat, y no reescribe los arrays `model`:
  VS Code no expone una API estable para cambiar ese frontmatter desde una
  extensión. No selecciona el modelo de Ralph Suite: Ralph lee
  `ralph-suite.modelProfiles` y no consulta `alfred-dev.modelProfile`.
- **Alfred Dev: Seleccionar modelo de chat** lee, cada vez que se abre,
  `vscode.lm.selectChatModels()`: los modelos que el IDE anuncia en esa
  ventana, de cualquier vendor, no una lista fija de Codex. Guarda el id en
  `alfred-dev.chatModel`. Tampoco cambia el modelo activo del chat de Copilot
  ni el frontmatter de los agentes. Si un modelo deja de estar disponible, la
  siguiente apertura ya no lo muestra.

En VS Code, abre **Alfred Dev** en la Activity Bar para consultar el estado del
workspace y las issues abiertas del `origin` GitHub (hasta 20; Restricted Mode
no hace GET), o usa la paleta de comandos para hablar con `@alfred`, iniciar un
flujo, comprobar si hay un GitHub Release más nuevo, refrescar el snapshot y
elegir el perfil global. **Iniciar Flujo** ofrece Feature, Quick, Fix, Spike,
Discuss, Map codebase, Audit, UAT, Ship y Lucius (ids estables, prompts
`@alfred` fijos). **Ver progreso**, **Pausar trabajo** y **Retomar trabajo**
abren el chat con prompts de continuidad; **Ajustes** reutiliza el perfil, la
memoria, Secret Guard y **Explorar memoria local**.
**Comprobar actualización** consulta
`https://github.com/SrScorpio/alfred-dev-vscode/releases` y no usa el
Marketplace. Para generar el VSIX local, ejecuta `npm run package`; esta fase
no incluye publicación en Marketplace.

### Añadir proveedores adicionales

Para añadir otro proveedor, instala primero una extensión que implemente un
proveedor de modelos para Copilot Chat. Después habilítala en **Manage Models**
y copia el literal exacto del picker. Añádelo siempre al final de la lista
`model`, detrás de los fallbacks existentes.

Claude no está configurado en este repositorio. Si instalas un bridge de
Anthropic compatible, añade sus modelos en este orden como últimos fallbacks:
Opus, Sonnet y Haiku. Conserva el vendor que muestre tu extensión; no inventes
`(anthropic)` ni versiones, porque dependen del bridge y del catálogo de tu
cuenta.

```yaml
# Añade solo nombres que aparezcan en tu selector de modelos.
# model: [..., 'Claude Opus <versión> (<vendor>)',
#             'Claude Sonnet <versión> (<vendor>)',
#             'Claude Haiku <versión> (<vendor>)']
```

Si no quieres cadenas de modelos, borra la línea `model` y el agente usará el modelo que tengas seleccionado en el picker del chat.

## Uso

### Flujos

Arranca hablando con **alfred** (el orquestador). Él enruta al agente adecuado y, al terminar cada fase, los agentes ofrecen **botones de handoff** para pasar al siguiente con el prompt precargado:

```mermaid
flowchart LR
    A[alfred] --> PO[product-owner]
    PO -->|hay frontend| SE[selina]
    PO --> AR[architect]
    SE --> AR
    AR --> JD[junior-dev]
    JD --> QA[qa-engineer]
    QA --> TW[tech-writer]
    TW --> A
    A -->|si el usuario pide entrega| DO[devops-engineer]
```

En la paleta de VS Code, **Alfred Dev: Iniciar Flujo** abre un QuickPick con
estos ids (etiquetas en castellano, prompt `@alfred` fijo; cancelar no abre el
chat):

- **feature** (completo): producto → estilo visual* → arquitectura+seguridad → desarrollo → calidad+seguridad → documentación → entrega+seguridad.
- **quick**: cambio pequeño o bien delimitado, menos ceremonia que Feature, TDD igual.
- **fix** (3 fases): diagnóstico → corrección TDD → validación QA+seguridad.
- **spike**: exploración → conclusiones con ADR; no implementa producción.
- **discuss**: refinar una idea antes de un PRD.
- **map-codebase**: brownfield; analiza el repo, deja artefactos de descubrimiento y no implementa.
- **audit**: qa + security + architect + tech-writer en paralelo, informe consolidado.
- **uat**: confirmación humana del entregable; no sustituye los tests.
- **ship** (4 fases): auditoría final → documentación → empaquetado → despliegue (confirmación del usuario siempre).
- **lucius**: segunda opinión en solo lectura.

**Alfred Dev: Ver progreso**, **Pausar trabajo** y **Retomar trabajo** abren
el chat con prompts `@alfred` fijos (reconstruir estado, dejar handoff,
continuar). Cancelar no aplica: son comandos directos. **Alfred Dev: Ajustes**
abre un QuickPick con perfil de modelo, toggle de memoria local, toggle de
diagnósticos Secret Guard, instalar el hook y explorar la memoria local.

**Alfred Dev: Comprobar actualización** compara la versión instalada con el
latest GitHub Release; no usa Marketplace.

\* Solo si el proyecto tiene frontend.

Los gates de usuario nunca se autoaprueban: los handoffs usan `send: false` para que tú decidas con un clic cuándo avanzar de fase.

### Autopilot y aprobaciones de VS Code

El plugin no omite las confirmaciones de VS Code. Autopilot es un permiso de sesión del editor, no un modo de Alfred. Para que el flujo funcione sin reabrir fases:

- Deja los handoffs en `send: false`.
- No uses **Bypass Approvals** ni Autopilot global para saltar gates.
- Si auto-apruebas terminal, limítalo a comandos de lectura (`npm test`, `git status`) y nunca a `git push`, merge de PRs o despliegues. Issues y PRs van por GitHub MCP.
- Tras cambiar un `.agent.md`, reselecciona el agente o abre un chat nuevo.
- El agente destino usa su propio array `model`; no hace falta activar un setting extra para la subdelegación.

### Flujo GitHub (issues, ramas y PRs)

Si tu proyecto usa GitHub, el flujo feature se apoya en Issues y Pull Requests **sin necesidad de agentes extra** — cada fase hace su parte. Canal por defecto: GitHub MCP de VS Code (`github/*`). `gh` es fallback si el MCP no está:

| Fase | Quién | Qué hace en GitHub |
|---|---|---|
| Producto | `product-owner` | Publica las historias del PRD como issues: una por historia, con criterios Given/When/Then y etiquetas |
| Desarrollo | `junior-dev` / `senior-dev` | Rama `feat/<slug>` por historia, commits atómicos, PR con `Closes #N` al terminar. Nunca commitean a `main` |
| Calidad | `qa-engineer` | Revisa el PR como gate: hallazgos bloqueantes → request-changes; gate superada → approve. CI rojo = rechazado |
| Entrega | `devops-engineer` | CI en cada PR, `main` protegida, releases |

El merge siempre lo decides tú. El contenido de las historias manda el PRD (`docs/prd/`); **el estado del trabajo vive en las issues**. Si no hay MCP, ni `gh`, ni remoto, el flujo funciona igual en local (commits + gates).

### Memoria y continuidad (dónde vive el estado)

El trabajo nunca depende de una sola persona ni de un chat que se pierde. El estado tiene dos capas, por orden de prioridad:

1. **GitHub Issues + PRs — fuente de verdad colaborativa.** Cada historia es una issue con label de estado; cada gate pasa dejando comentario en la issue o PR. Si mañana quien llevaba el flujo no está, cualquiera reconstruye el estado desde el repo: issues abiertas con sus labels + PRs en revisión. Audit de gates incluido.
2. **`docs/project/status.md` — snapshot local (fallback offline).** Duplicado de GitHub: flujo, fase, gate pendiente, siguiente acción. Lo escribe `tech-writer`. Alfred lee el snapshot; no lo edita. Plantilla instalada en `~/.copilot/alfred-dev/templates/status.md` (global) o `.github/alfred-dev/templates/` (proyecto).

**Labels de estado** (los crea `product-owner` la primera vez):

| Label | Significado |
|-------|-------------|
| `story` | Historia publicada desde el PRD |
| `backlog` | Publicada, sin empezar |
| `in-progress` | El equipo está en ella |
| `in-review` | PR abierto esperando gate de QA |
| `blocked` | Bloqueada (con comentario del porqué) |
| (cerrada) | Hecha — el merge con `Closes #N` la cierra |

**Para retomar** tras un corte: habla con `alfred` y dile «retoma». Su protocolo de arranque reconstruye el estado real (issues → PRs → `status.md`) y continúa exactamente donde estaba: fase, gate pendiente y siguiente acción.

#### Memoria local opt-in

La VSIX incluye un backend local cifrado y acotado para memoria auxiliar. Se
activa explícitamente con `alfred-dev.memory.enabled`; está desactivado por
defecto, se inicializa de forma lazy y no sustituye a GitHub Issues ni a
`docs/project/status.md`. Los valores se sanitizan antes de persistirse y el
payload se cifra con AES-256-GCM; la clave se genera y custodia mediante VS Code
`SecretStorage`, fuera de `memory.json`. Se aplican un límite físico de 256
KiB, 100 entradas y 4.000 caracteres por valor. Los ficheros legados sin
cifrar se rechazan explícitamente y no se migran de forma silenciosa.
**Borrar memoria local** elimina el fichero cifrado y la clave de
`SecretStorage` de este perfil, tras confirmación, y recicla el provider MCP
para que un hijo ya arrancado no conserve la clave anterior. No cubre datos de
marketplace, Copilot ni una política de retención RGPD.

Cuando el runtime de VS Code expone la API MCP, la extensión registra bajo
feature detection un servidor stdio con tres tools: `memory_put`, `memory_get`
y `memory_search`. VS Code lista el servidor con
`provideMcpServerDefinitions` (command, args, path del JSON y versión, sin
abrir el listener ni inyectar `ALFRED_DEV_MEMORY_KEY_SOCKET`) y solo arranca
el proceso al usarlo. En `resolveMcpServerDefinition`, justo antes del spawn,
el padre abre un socket local de un solo uso, inyecta
`ALFRED_DEV_MEMORY_KEY_SOCKET` en el entorno del hijo, envía 32 bytes y
cierra. El provider requiere workspace trust; si el usuario activa
`alfred-dev.memory.enabled` durante la sesión y hay API y trust, se registra,
y si lo desactiva se libera, sin doble registro. Un rechazo al leer la clave
no se cachea: el siguiente acceso reintenta. La clave no viaja en el entorno
del hijo. Residual: el path del socket sigue en el entorno durante el
arranque y un proceso del mismo usuario podría ganar la primera conexión en
esa ventana; la API MCP de VS Code no permite inyectar un descriptor
heredado. En Unix el socket queda `0o600` tras `listen`. En Windows el
listener usa `exclusive: true`; Node `net` no permite fijar la DACL del
named pipe sin FFI, así que no se promete un ACL de solo el usuario actual
(Everyone puede ser un problema en máquinas compartidas). Como el engine mínimo declarado es VS Code `^1.85.0`, las versiones
sin esa API mantienen la función mediante los comandos **Guardar**,
**Consultar**, **Buscar**, **Borrar memoria local** y **Explorar memoria local**,
conectados al mismo JSON sanitizado y atómico. **Explorar memoria local** abre
un webview con CSP/nonce, `localResourceRoots: []` y solo metadatos (`key` +
`updatedAt`); ver una clave la muestra escapada/sanitizada y borrar pide
confirmación. MCP no añade tools nuevas: siguen `put/get/search`. La memoria no
usa red. Las llamadas de red propias son GETs públicos, sin token y sin
telemetría: **Comprobar actualización** a GitHub Releases y, en el TreeView
con workspace de confianza, issues abiertas de `api.github.com`.

#### Secret Guard y galería visual

`Alfred Dev: Instalar Secret Guard pre-commit` instala un hook gestionado solo
cuando el usuario lo solicita. Los avisos de posibles secretos al guardar son
no bloqueantes y se pueden desactivar con `alfred-dev.secretGuard.diagnostics`.
Los avisos al guardar no escanean documentos de más de 64 KiB. El scanner no
intercepta todas las ediciones de VS Code ni promete bloqueo universal; el hook
obtiene con Git el blob real de cada fichero staged (tope 1 MiB), sin
interpolación por shell ni impresión de secretos. La instalación resuelve
`hooks` con `git rev-parse --git-path hooks`, por lo que admite worktrees. Tanto
esta instalación como la escritura de la galería requieren workspace trust.

`Alfred Dev: Abrir galería visual` muestra tres propuestas sin recursos
remotos, con CSP y nonce. Puede leer opcionalmente
`.style-options/style-options.json`; solo guarda `docs/style-direction.md`
después de la confirmación explícita del usuario.

#### MVP opcional de Ralph Suite

La integración detecta exclusivamente la extensión con ID
`ralph-suite.ralph-suite`. **No** hay `extensionDependencies` ni `extensionPack`:
un usuario sin Ralph instala Alfred completo. Los cinco wrappers
`alfred-dev.ralph.*` solo aparecen en la paleta si Ralph está instalada,
activa y anuncia esa capacidad (`setContext` + `when`). Con Ralph 1.10 el
layout por defecto vive en Ralph (`docs/` + `docs/ralph/prd.json`); Alfred
honra `ralph-suite.prdPath`. Kanban / runTask / runner se muestran. El árbol
de trabajo actual de Ralph también anuncia `ralph-suite.syncIssue`; la release
publicada 1.10.0 aún no lo contiene, por lo que el wrapper queda oculto al
usar esa release.

**Ejecutar tarea Ralph** exige workspace trust, lee `prd.json` (o
`ralph-suite.prdPath` si existe, sin salir del folder) y ofrece un QuickPick
con los IDs reales (`ISSUE-001`, compatibles con `safeTaskId` de Ralph). En
un workspace multi-root elige la carpeta que tiene el PRD, no
`workspaceFolders[0]` a ciegas. No lee `.ralph/config.json` (ese fichero no
es el backlog de Ralph).

GitHub Issues/PRs sigue siendo la fuente colaborativa de Alfred. `prd.json`
es el backlog local de Ralph; `.ralph/task-<ID>-*` es runtime. Pareja:
[ralph-suite#1](https://github.com/SrScorpio/ralph-suite/issues/1),
[alfred-dev-vscode#40](https://github.com/SrScorpio/alfred-dev-vscode/issues/40).
`syncIssue` está publicado en esta release; el paralelismo
se mantiene separado en [#3](https://github.com/SrScorpio/alfred-dev-vscode/issues/3) y no
se implementa lanzando N llamadas concurrentes a `runTask`.

### Subagentes

`alfred`, `senior-dev` y `qa-engineer` pueden lanzar subagentes (campo `agents`): por ejemplo, qa-engineer lanza a security-officer en paralelo durante la fase de calidad, o senior-dev lo lanza para auditar una dependencia nueva.

### Herramientas por agente

| Agente | search | edit | github/* | execute | web | agent (subagentes) |
|--------|:-----:|:----:|:--------:|:-------:|:---:|:------------------:|
| alfred | ✓ | – | ✓ | ✓ | ✓ | ✓ (el equipo) |
| product-owner | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| selina | ✓ | ✓ | – | ✓ | – | – |
| architect | ✓ | ✓ | – | ✓ | ✓ | – |
| senior-dev | ✓ | ✓ | ✓ | ✓ | – | ✓ (security) |
| junior-dev | ✓ | ✓ | ✓ | ✓ | – | – |
| security-officer | ✓ | ✓ | – | ✓ | ✓ | – |
| qa-engineer | ✓ | ✓ | ✓ | ✓ | – | ✓ (security) |
| tech-writer | ✓ | ✓ | ✓ | ✓ | – | – |
| devops-engineer | ✓ | ✓ | – | ✓ | – | – |
| lucius | ✓ | – | – | ✓ | – | – |
| seo-specialist | ✓ | ✓ | – | ✓ | – | – |

Restricción deliberada: Issues y PRs van por GitHub MCP (`github/*`); `gh` por `execute` es fallback. `tech-writer` usa MCP para leer GitHub y `execute` para persistir `status.md`. lucius audita con `search` y no tiene `edit`. El tool set de comandos es `execute` (`execute/runInTerminal`); no existe la tool `terminal`. Los subagentes no heredan las tools de Alfred. La delegación apunta al agente; el receptor usa su propio array `model`. No se pone `handoffs.model`.

### Lucius (segunda opinión externa)

Lucius audita con `search` (en Copilot no hay `read`) y no modifica ficheros.
Codex CLI es opcional: solo si está instalado y el usuario lo pide. El Codex
Bridge (`openai-codex`) es el modelo de chat, no el binario `codex`.

### Artefactos que produce el equipo en tu proyecto

- `docs/prd/` — PRDs (product-owner)
- `docs/adr/` — ADRs numerados (architect)
- `docs/style-direction.md` — dirección visual (selina)
- `docs/test/` — planes de testing (qa-engineer)
- `docs/project/` — arquitectura viva, threat-model, compliance, dependencies, sbom (architect, security-officer)
- `.style-options/` — propuestas visuales temporales (selina, se limpia al elegir)
- `prd.json` — backlog local de Ralph Suite (opcional; no es fuente de Alfred)
- `.ralph/task-<ID>-*` — runtime de Ralph, no config de Alfred

## Estructura del repo

```
alfred-dev-vscode/
├── plugin.json                # Manifest del plugin (formato Copilot)
├── agents/                    # Los 12 custom agents de VS Code
│   ├── alfred.agent.md
│   ├── product-owner.agent.md
│   ├── selina.agent.md
│   ├── architect.agent.md
│   ├── junior-dev.agent.md
│   ├── senior-dev.agent.md
│   ├── security-officer.agent.md
│   ├── qa-engineer.agent.md
│   ├── tech-writer.agent.md
│   ├── devops-engineer.agent.md
│   ├── seo-specialist.agent.md
│   └── lucius.agent.md
├── templates/                  # Se copian al instalar (no hace falta el repo abierto)
│   ├── adr.md
│   ├── threat-model.md
│   ├── compliance.md
│   ├── sbom.md
│   ├── status.md
│   └── copilot-instructions.md # Plantilla de AGENTS.md (no se crea sola)
├── skills/
│   ├── README.md               # Catálogo: básicas vs completas
│   ├── core/                   # 8 skills de proceso adaptadas a VS Code
│   ├── source-claude/          # memory / style-direction / sonarqube (no se instalan)
│   └── stack/                  # 30 skills de stack MIT (lenguajes/frameworks)
├── tests/                     # Contratos de instrucciones (node:test)
├── instructions/
│   └── global-instructions.md.instructions.md   # El instalador la pone en User/instructions o .github/instructions/
├── install.sh                 # Instalador macOS/Linux
├── install.ps1                # Instalador Windows
├── CHANGELOG.md
└── LICENSE                    # MIT
```

> Alternativa sin plugin: si prefieres no usar el sistema de plugins, copia los
> `.agent.md` que quieras a `.github/agents/` de tu proyecto o a
> `~/.copilot/agents/` (usuario). Evita tener el plugin instalado y a la vez
> los ficheros en `.github/agents/` del mismo repo: saldrían duplicados.

## Roadmap

- [x] **Fase 1** — Los 12 agentes con multi-modelo, handoffs y subagentes (junior/senior incluido).
- [x] **Fase 2** — Flujo GitHub: issues desde las historias del PRD, ramas de feature, PRs y revisión como gate de calidad. Estado del trabajo en issues (labels) + snapshot local `status.md`.
- [x] **Fase 3a** — 8 skills de proceso en `skills/core/`. Archivo Claude (`memory`, `style-direction`, `sonarqube`) solo en `skills/source-claude/`, no se instala.
- [x] **Fase 3b MVP** — Memoria local opt-in con provider MCP opcional y comandos fallback, Secret Guard no bloqueante/hook explícito y galería visual nativa.
- [x] **Fase 4** — Extensión VSIX local con UI de estado en la Activity Bar,
  perfil global de modelos y empaquetado reproducible; no incluye publicación
  en Marketplace.
- [x] **Fase 5 MVP opcional** — Detección, wrappers y sync condicionado a la capacidad pública anunciada por Ralph Suite. Con Ralph Suite 1.9.1 el sync permanece no disponible; el paralelismo queda fuera por falta de API/scheduler público.

## Créditos y licencia

**Basado en [alfred-dev](https://github.com/686f6c61/alfred-dev)** — plugin de ingeniería de software automatizada para Claude Code, creado por **[686f6c61](https://github.com/686f6c61)** bajo licencia MIT. [Documentación completa del proyecto original](https://alfred-dev.com/).

### Relación con el proyecto original

- **Upstream de referencia:** [686f6c61/alfred-dev](https://github.com/686f6c61/alfred-dev).
- Este repositorio es una **adaptación independiente para VS Code**, con otro runtime, formato de agentes, sistema de instalación, integración nativa y roadmap.
- No es un fork técnico de GitHub, ni un proyecto oficial, afiliado, patrocinado o respaldado automáticamente por el autor del proyecto original.
- No existe sincronización automática con upstream. Cuando un cambio del proyecto original sea relevante, se revisará y adaptará manualmente en este port.

La relación descrita aquí no sustituye la atribución legal: el aviso de copyright original y la licencia MIT se conservan. La licencia de este port permite reutilizar, modificar y redistribuir el software conforme a sus términos.

| Viene del trabajo original (todo el crédito a su autor) | Añadido en este port a VS Code |
|---|---|
| Concepto del equipo de agentes y sus 10 roles con personalidad | Adaptación a custom agents de VS Code (`.agent.md`) |
| Flujos feature/fix/spike/ship/audit con quality gates | Handoffs con `send: false` y subagentes |
| Docs vivas (`docs/prd/`, `docs/adr/`, `docs/project/`...) | Arrays `model` multi-proveedor con política de coste |
| Prompts base de los agentes | Agente `junior-dev` (patrón junior/senior) |
| Instrucciones globales base | Agente `seo-specialist` |
| 11 skills de proceso originales | 8 adaptadas a VS Code + 30 skills de stack MIT ([Jeffallan](https://github.com/Jeffallan)) |
| | Flujo GitHub (issues con labels, ramas, PRs) e instaladores con paquetes |

Las instrucciones globales provienen del archivo personal del autor original. Licencia [MIT](LICENSE) — la nota de copyright del autor original se conserva expresamente.
