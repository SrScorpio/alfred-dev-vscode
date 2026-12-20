# Changelog

Todos los cambios notables de este proyecto se documentan en este fichero.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/),
y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- El VSIX incluye el catálogo (`catalog/`: 12 agentes, skills de proceso, instrucciones y plantillas). Al activarse copia los agentes a `~/.copilot/agents` y ofrece **Alfred Dev: Instalar agentes** para repetirlo. Recargar la ventana los muestra en el selector del chat.
- Los prompts de `alfred` y `product-owner` registran cada historia en el tablero de Ralph cuando Ralph está activa, con label explícito `github:#N` y sin editar `prd.json` salvo autorización del maintainer.
- Contrato `tests/incident-template.test.js`: `incident-response` referencia la plantilla `docs/project/incidents/YYYY-MM-DD-slug.md`, que contiene responsable y fecha del postmortem. La skill apunta a esa plantilla para los criterios de éxito y los responsables de fase.
- `disable-model-invocation: true` en el frontmatter de `incident-response` y `pr-workflow`, en paridad con los originales de Claude. Su efecto en tiempo de ejecución no es verificable offline; aquí es paridad declarativa.

### Changed

- `docs/project/status.md` describe el ship 0.9.0. ISSUE-003 e ISSUE-005 del backlog local pasan a `completed`.
- ADR-004: el trabajo que cruza de repo se registra solo en alfred-dev-vscode.
- `modelProfile` se etiqueta como preferencia de interfaz (selector, Ajustes y README): preferencia de interfaz; no modifica los modelos de los agentes. Sin cambio de comportamiento ni de claves persistidas.
- Correcciones de documentación: la fila `lucius` del README refleja su cadena `Luna → Grok 4.6 → GLM`; README y `docs/vsix.md` declaran el catálogo real del VSIX (agentes, skills de proceso, instrucciones y plantillas; solo quedan fuera las skills de stack); el README declara la copia de instrucciones globales de este repo canónica para este port.

### Fixed

- El `Disposable` del TreeView de estado entra en `context.subscriptions` al registrarse, como el resto de la extensión.
- Paridad de `install.ps1` con `install.sh`: rama no interactiva (global, solo agentes + soporte) ante `-NonInteractive` o entrada redirigida, remedio en el aviso de duplicados y retirada del directorio `templates` vacío al desinstalar.

## [0.9.0] - 2026-10-03

### Added

- `alfred-dev.ralph.announceIdentity` announces the Alfred subagent to Ralph: agent, mention and preamble. It does not declare a provider or model.

### Changed

- Release version is 0.9.0. Development-only overrides pin `undici` 8.11.2 and `brace-expansion` 5.0.12. The release audit covers the packaged extension, which ships no npm dependencies.

### Fixed

- The chat model picker reads the models announced by the IDE.

## [0.8.1] - 2026-09-19

### Added

- Ralph bridge now exposes **Alfred Dev: Sincronizar issue con Ralph** when the
  active Ralph extension announces `ralph-suite.syncIssue`. The current Ralph
  working tree accepts GitHub issue numbers `1..999999`, statuses
  `todo|inprogress|blocked|completed` and an optional allowlisted workspace
  root. It maps only `github:#N` or `owner/repo#N`; `ISSUE-00N` is never
  inferred as GitHub `#N`.

### Changed

- The local Ralph sync contract writes only
  `.ralph/task-<id-local>-status`, honors `ralph-suite.prdPath` and does not
  modify `prd.json`.
- Ralph's multi-folder watchers, **Analyze Existing Project**, **Start New
  Project**, `scripts/run-tests.js` and `sendToChat` abort/timeout/listener
  cleanup are documented as working-tree changes.
- ADR-016 keeps parallel dispatch out of Alfred. The host does not issue N
  concurrent `runTask` calls; a future scheduler belongs to Ralph's runner.

### Fixed

## [0.8.0] - 2026-09-18

### Added

- Comando **Alfred Dev: Explorar memoria local** (`alfred-dev.memory.explore`):
  webview CSP/nonce sobre el KV cifrado existente. Lista claves y `updatedAt`
  (sin values en el HTML inicial), busca, revela una clave sanitizada y borra
  con confirmación. Exige workspace trust y `alfred-dev.memory.enabled`.
  `JsonMemoryStore` añade `list()` y `delete(key)`. MCP no expone tools nuevas.
- Paleta **Iniciar Flujo** con los ids estables del original Claude Code
  (`feature`, `quick`, `fix`, `spike`, `discuss`, `map-codebase`, `audit`,
  `uat`, `ship`, `lucius`) y prompts `@alfred` fijos. Sin Ralph ni memory-ui.
- Continuidad nativa: **Alfred Dev: Ver progreso**, **Pausar trabajo** y
  **Retomar trabajo** (`alfred-dev.progress`, `alfred-dev.pause`,
  `alfred-dev.retomar`). Prompts `@alfred` fijos; Progress y Retomar también
  en el TreeView.
- TreeView **Issues abiertas**: GET HTTPS público a
  `https://api.github.com/repos/{owner}/{repo}/issues?state=open&per_page=20`
  con `User-Agent: alfred-dev-vscode`, sin token, sin `gh` y sin Ralph.
  Parsea `origin` HTTPS/SSH, filtra `pull_request`, trunca títulos a 200
  caracteres y abre `html_url` con `alfred-dev.openGithubIssue` /
  `vscode.env.openExternal` (solo http/https). El GET tiene timeout de 8 s
  y no bloquea el snapshot. En Restricted Mode no hay GET; 404 o fallo de
  red muestran un error accionable y el snapshot local sigue.
- **Alfred Dev: Ajustes** (`alfred-dev.openSettings`): QuickPick que reutiliza
  el perfil de modelo, los toggles `alfred-dev.memory.enabled` y
  `alfred-dev.secretGuard.diagnostics` (alcance Global), el comando de
  instalar Secret Guard y **Explorar memoria local**. Sin settings nuevos.
- Comando **Alfred Dev: Comprobar actualización** (`alfred-dev.checkUpdate`):
  GET HTTPS a `https://api.github.com/repos/SrScorpio/alfred-dev-vscode/releases/latest`
  con `User-Agent: alfred-dev-vscode`, sin token y bajo demanda (no es
  telemetría). Compara `package.json` con el latest GitHub Release. Si
  coincide, informa que está al día; si hay otra versión, muestra local,
  remota y URL; si no hay releases o falla la red, error accionable (no
  Marketplace).

### Changed

- Puente Ralph: paleta `when` por capacidad (`setContext`); sin `extensionDependencies`.
  `runTask` lee `prd.json` (IDs `ISSUE-001`, setting `ralph-suite.prdPath`) y
  elige la carpeta multi-root que tiene el PRD. Ya no valida
  `.ralph/config.json`. `syncIssue` sigue oculto hasta que Ralph anuncie el
  comando (issue #3). Pareja: [ralph-suite#1](https://github.com/SrScorpio/ralph-suite/issues/1).

### Fixed

## [0.7.0] - 2026-09-15

### Added

- Correcciones de compatibilidad del parser para snapshots con viñetas,
  diagnóstico de snapshots malformados y errores accionables al abrir Copilot
  Chat.
- Comando **Borrar memoria local**: elimina el fichero cifrado y la clave de
  `SecretStorage` de este perfil tras confirmación. No es un wipe RGPD completo.
- MVP de Issue #2: memoria JSON local opt-in y lazy con límites, escritura
  atómica y sanitización; Secret Guard reutilizable con avisos al guardar y
  hook pre-commit instalable explícitamente; y galería visual con tres
  propuestas, CSP/nonce, catálogo fallback y confirmación antes de persistir.
- Provider MCP opcional de memoria con tools mínimas `put/get/search` y
  degradación explícita a comandos en versiones de VS Code sin la API; el
  Secret Guard inspecciona blobs staged y admite Git worktrees.
- MVP opcional de Issue #3A: detección y wrappers de Ralph Suite, validación
  segura de `.ralph/config.json`, asociaciones `ISSUE-123` y comando
  `syncIssue` condicionado a una capacidad anunciada, con workspace trust y
  resultados accionables. Ralph Suite 1.9.1 no publica esa capacidad. El
  paralelismo no se simula porque no existe API/scheduler público.
- Índice público de documentación, guía del catálogo, guía de la extensión
  VS Code y políticas de contribución y seguridad.
- TreeView nativo en la Activity Bar para leer el snapshot local
  `docs/project/status.md`, con límite de lectura de 64 KiB y campos visibles
  limitados a 200 caracteres.
- Comandos nativos para abrir `@alfred`, iniciar un flujo, refrescar el estado
  y seleccionar el perfil global `luna`, `terra` o `sol`.
- Empaquetado VSIX local con `npm run package` mediante `@vscode/vsce` 3.9.2,
  con una allowlist de runtime para el contenido distribuido.

### Fixed

- El socket Unix del canal one-shot de clave MCP queda `0o600` tras
  `listen`, no `0777 & ~umask`. En Windows se usa
  `listen({ path, exclusive: true })`; Node `net` no expone la DACL del
  named pipe sin FFI y no se finge ese control. Residual: el path sigue
  enumerable por el mismo usuario; en máquinas Windows compartidas Everyone
  puede seguir en la DACL por defecto.
- El listado MCP (`provideMcpServerDefinitions`) ya no abre el socket
  one-shot: VS Code lo llama con ansia para enumerar y el hijo aún no existe.
  `resolveMcpServerDefinition` ofrece la clave e inyecta
  `ALFRED_DEV_MEMORY_KEY_SOCKET` justo antes del spawn.
- `recycle` del provider MCP reutiliza el mismo handle de suscripción y no
  apila disposables zombies en `context.subscriptions` en cada wipe.
- `alfred-dev.memory.clear` recicla el provider MCP tras borrar fichero y
  clave: dispone el registro y, si el opt-in y el trust siguen activos, lo
  vuelve a registrar una sola vez. Un hijo ya arrancado no conserva la clave
  anterior en su entorno.
- La transitiva de desarrollo `js-yaml` pasa de 4.3.1 a 4.3.2 (`GHSA-2883-xcg3-v3hh`)
  con `npm audit fix` sin `--force`. `npm audit --audit-level=high` queda en
  `found 0 vulnerabilities` y el SBOM CycloneDX se regenera desde el lockfile.
- El proveedor de clave de memoria no cachea un rechazo de `SecretStorage` y
  reintenta en el siguiente acceso.
- `runTask` valida `.ralph/config.json` en un workspace de confianza antes de
  pedir el ID; una configuración inválida bloquea la ejecución.
- Los diagnósticos de Secret Guard no escanean documentos de más de 64 KiB.

### Changed

- La política de seguridad publica matriz de versiones soportadas (`0.7.0`,
  VS Code `^1.85.0`; aún no hay GitHub Releases hasta que el usuario
  confirme el tag), SLA de divulgación (acuse 24 h, análisis 72 h,
  corrección según severidad) y protocolo de incidentes NIS2 art. 23
  (alerta 24 h, notificación 72 h, informe final 1 mes), sin fingir
  conformidad jurídica ni capacidad 24/7.
- El hijo MCP ya no recibe `ALFRED_DEV_MEMORY_KEY` en el entorno. El padre
  entrega 32 bytes por un socket local de un solo uso
  (`ALFRED_DEV_MEMORY_KEY_SOCKET`) al resolver el arranque, no al listar, y
  cierra; el hijo borra esa variable tras leerla. Residual: el path del
  socket sigue enumerable por un proceso del mismo usuario durante la ventana
  de accept. En Unix el inode es `0o600`; en Windows no hay DACL explícita.
- El provider MCP de memoria reacciona a `alfred-dev.memory.enabled` durante la
  sesión: registra con trust y API, se libera al desactivar y evita el doble
  registro.
- El selector de modelos persiste `alfred-dev.modelProfile` como preferencia
  global de UI/coste y marca el perfil guardado al reabrirse; no reescribe los
  arrays `model` de los agentes.
- La memoria opt-in persiste ahora únicamente un sobre AES-256-GCM; la clave se
  custodia con VS Code `SecretStorage`, los formatos legados en claro se
  rechazan y el provider MCP reacciona una sola vez al concederse workspace
  trust.
- El bridge Ralph fija la identidad `ralph-suite.ralph-suite`, exige la
  capacidad exacta de cada acción y bloquea `runTask` antes de solicitar datos
  en un workspace no confiable. Ralph Suite 1.9.1 sigue sin API pública de
  `syncIssue` ni scheduler paralelo.
- La generación CycloneDX usa `@cyclonedx/cyclonedx-npm` 6.0.1 fijado como
  dependencia de desarrollo y el script reproducible `npm run sbom`.

## [0.6.5] - 2026-08-21

### Added

- Contrato `tests/compact-chat-progress.test.js` y script `npm test` para
  bloquear regresiones de la política de progreso compacto y de las
  excepciones de seguridad, integridad, coste y aprobación.
- Workflow GitHub Actions (`.github/workflows/ci.yml`) que ejecuta `npm test`
  y `npm run compile` en `push` y `pull_request`, con `permissions: contents: read`.

### Changed

- Política de progreso conversacional muy compacto (modo B): los agentes no
  narran búsquedas, lecturas, comandos ni microacciones; emiten como máximo
  una línea de estado ante un cambio relevante, bloqueo, decisión, riesgo o
  resultado; y conservan el detalle de informes, veredictos y gates.
- `alfred`, `qa-engineer` y `lucius` adaptan activación y notas exploratorias
  a esa política. Lucius mantiene confirmación explícita; las HARD-GATE de
  Alfred no se relajan.
- Lucius audita por defecto con `search` en VS Code. Codex CLI queda opcional
  y no bloquea la segunda opinión si el binario no está instalado.
- Las cadenas de modelos priorizan los nombres normalizados que expone Codex
  Bridge (`GPT 5.6 Terra`, `GPT 5.6 Luna` y `GPT 5.6 Sol`) con el vendor
  `(openai-codex)`.
- README ampliado con nota informativa sobre los bridges instalados y una guía
  para añadir proveedores adicionales, incluidos fallbacks opcionales de
  Claude al final de la cadena.
- Ownership de `status.md`: GitHub Issues + PRs son la fuente de verdad;
  `tech-writer` duplica el snapshot local; Alfred solo lee y verifica.
- Autopilot: Alfred deja de encadenar fases; `tech-writer` ya no handoffea a
  DevOps. `tech-writer` declara `execute` solo para leer GitHub. La
  delegación apunta al rol, no a un modelo.
- Catálogo de tools de Copilot: se sustituye el identificador inválido
  `terminal` por el tool set oficial `execute` (`execute/runInTerminal`).
- Issues y PRs usan GitHub MCP (`github/*`) como canal de VS Code; `gh`
  queda como fallback si el MCP no está disponible.
- Las instrucciones globales dejan de imponer convenciones PHP/WordPress.
  El estándar de cada plataforma sale de las skills instaladas (stack y
  proceso), no de una ruta del plugin.
- Política de coste: `alfred` pasa a Luna (orquestación frecuente);
  `senior-dev` permanece en Sol (escaladas raras); `architect` y QA en Terra.
- Diagramas de Alfred: fase 3 de feature es `junior-dev`; el fix arranca en
  junior-dev o senior-dev según dificultad.
- `plugin.json` publica como `SrScorpio`. Roadmap: 12 agentes. La vista de
  estado lee `Siguiente acción` y aclara que GitHub es la fuente de verdad.

### Removed

- `docs/` de este plugin (PRD/ADR/status de la prueba compact-chat). El estado
  del repo vive en GitHub Issues; las plantillas de docs vivas siguen en
  `templates/` para los proyectos destino.

## [0.6.4] - 2026-08-18

### Fixed

- Instalador no interactivo (CI): ya no llama al menú; instala agentes +
  instructions + templates sin preguntar.
- `alfred` y README: plantilla de `status.md` en rutas instaladas, no en el
  repo del plugin.
- Comentario de cabecera de `install.ps1` alineado con el de `install.sh`.

### Removed

- Stubs `memory`, `style-direction` y `sonarqube` de `skills/core/` (el
  instalador no las copiaba). La referencia Claude queda solo en
  `skills/source-claude/`.

## [0.6.3] - 2026-08-18

### Fixed

- Las instructions globales se instalan en `Code/User/instructions/`
  (donde VS Code las descubre), no en `User/prompts/`. El
  `templates/copilot-instructions.md` sigue siendo plantilla de
  `AGENTS.md` por proyecto: no se copia al perfil.

## [0.6.2] - 2026-08-18

### Changed

- El instalador es autónomo: al instalar se copian **instructions +
  templates** al perfil (`Code/User/prompts` y
  `~/.copilot/alfred-dev/templates/`) o al proyecto
  (`.github/instructions/` y `.github/alfred-dev/templates/`). Tras
  instalar no hace falta tener el repo abierto. Desinstalar los retira.
- Plantillas de ADR / STRIDE / compliance / SBOM también van en
  `skills/core/<skill>/references/` para que viajen con la skill.

## [0.6.1] - 2026-08-18

### Changed

- Las 8 skills de proceso de `skills/core/` están adaptadas a VS Code: sin
  `.claude/alfred-continuity.py`, sin MCP `alfred-memory`. Plantillas
  `templates/adr.md`, `threat-model.md`, `compliance.md` y `sbom.md`.
- El instalador (paquete Básicas) copia solo esas 8. `memory`,
  `style-direction` y `sonarqube` no se instalan (runtime Claude); referencia
  en `skills/source-claude/`.

## [0.6.0] - 2026-08-18

### Added

- **Paquetes de instalación** (menú, sin flags): Solo agentes / Básicas
  (agentes + 11 skills de proceso) / Completas (básicas + 30 skills de
  stack). Alcance global (`~/.copilot/skills/`) o por proyecto
  (`.github/skills/`).
- Catálogo `skills/stack/` (30, MIT, autor Jeffallan): lenguajes,
  frameworks e infra curados. No se copió el catálogo entero de Scolf
  (78): se excluyen skills propietarias y las que duplican un agente
  del equipo (`code-reviewer`, `security-reviewer`, `devops-engineer`...).
- `skills/` reorganizado en `core/` (proceso del original) y `stack/`.

## [0.5.2] - 2026-08-18

### Added

- Conservadas las 11 skills de proceso del original (`skills/`, fuente
  `686f6c61/alfred-dev`) para no perder el procedimiento: write-adr,
  threat-model, evaluate-dependency, compliance-check, sbom-generate,
  sync-project-docs, pr-workflow, style-direction, incident-response,
  sonarqube y memory. Aún no están activas en VS Code (formato Claude Code).
  Inventario y plan de port en `skills/README.md`. Las fases del flujo no
  dependen de ellas: viven en los agentes.

## [0.5.1] - 2026-08-18

### Changed

- Atribución reforzada al autor original: cabecera del README con nota
  destacada (repo `686f6c61/alfred-dev` + documentación en alfred-dev.com),
  sección de créditos extraída con desglose qué-viene-del-original /
  qué-añade-el-port, y LICENSE con doble línea de copyright (el original se
  conserva expresamente, como exige el MIT).

## [0.5.0] - 2026-08-18

### Changed

- **Instaladores reescritos como menú interactivo sencillo**, sin argumentos
  (`--plugin`, `--uninstall`, `-Plugin` eliminados). Opciones: 1) instalar a
  nivel usuario (global, `~/.copilot/agents/`), 2) instalar en un proyecto
  concreto (`.github/agents/` + instrucciones opcionales a
  `.github/instructions/`, con aviso de duplicados si hay global), 3)
  desinstalar (global o proyecto; solo retira los ficheros de este repo), 0)
  salir. Sin terminal interactiva (scripts/CI) instala global directamente.
- Eliminado el registro como plugin local del instalador (la vía plugin queda
  como instalación desde GitHub, documentada en el README).

## [0.4.2] - 2026-08-18

### Added

- Instrucciones globales, cierre de la revisión de la guía de 60 buenas
  prácticas: composición sobre herencia, SOLID/DRY donde reduzcan complejidad
  real (no dogma) y seguir el linter/formatter del proyecto cuando esté
  configurado. El resto de la guía ya estaba cubierto por global-instructions,
  los agentes o la plantilla por proyecto.

## [0.4.1] - 2026-08-18

### Added

- Instrucciones globales: nueva sección "Documentación del proyecto (fuente de
  verdad)" — el equipo se adapta a la convención de docs del proyecto
  (`plans/`, `docs/` u otra) en vez de crear estructuras paralelas; si hay
  conflicto, gana el proyecto salvo en seguridad. Incluye equivalencias
  habituales (`decisiones.md` ≈ ADRs, etc.).
- Instrucciones globales: magic numbers/strings prohibidos (constantes con
  nombre), excepciones específicas + logging estructurado (refuerza manejo de
  errores), checklist antes/después de mover código (callers, handlers inline,
  globales, fallos preexistentes documentados) y no eliminar ficheros ni ramas
  sin confirmación.
- Nueva plantilla `templates/copilot-instructions.md`: instrucciones por
  proyecto (leer primero, stack, innegociables, reglas de modularización,
  validación) para copiar como `AGENTS.md` en la raíz.
- `architect`: diseño para fallar con gracia en llamadas externas (timeouts,
  reintentos con backoff, fallback); patrones pesados solo con dependencias
  inestables demostradas.

## [0.4.0] - 2026-08-18

### Added

- **Memoria GitHub-first con fallback local**: el estado del trabajo vive en dos
  capas. (1) GitHub Issues + PRs como fuente de verdad colaborativa: convención
  de labels de estado (`story`, `backlog`, `in-progress`, `in-review`,
  `blocked`) gestionada por el equipo — junior-dev/senior-dev marcan `in-progress`
  al empezar e `in-review` al abrir PR; qa-engineer comenta su veredicto en la
  issue y la devuelve a `in-progress` si rechaza; el merge con `Closes #N`
  cierra el ciclo. Las gates pasadas quedan como comentarios: historial
  auditable que sobrevive a cualquier persona. (2) `docs/project/status.md`
  como snapshot local commiteado tras cada gate (fallback offline, sobrevive en
  cualquier remoto). Plantilla de referencia en `templates/status.md`.
- `alfred`: protocolo de arranque con memoria — reconstruye el estado real
  desde issues/PRs (`gh`) o desde `status.md` antes de proponer nada; «retoma»
  continúa el flujo donde estaba.

### Changed

- `product-owner`: las issues pasan de "espejo" a registro del estado del
  trabajo (el PRD sigue mandando el contenido); crea los labels si no existen.

## [0.3.0] - 2026-08-18

### Added

- **Flujo GitHub** repartido entre agentes existentes (sin agentes nuevos para
  ello): `product-owner` publica las historias del PRD como GitHub Issues (una
  por historia, con criterios Given/When/Then); `junior-dev` y `senior-dev`
  trabajan en ramas `feat/<slug>` / `fix/<slug>` y abren PR con `Closes #N`;
  `qa-engineer` revisa el PR como gate de calidad (request-changes /
  approve, CI rojo = rechazado); `devops-engineer` mantiene CI por PR y
  `main` protegida. El merge siempre lo decide el usuario. Las issues son
  espejo del PRD, no la fuente de verdad.
- Nuevo agente opcional `seo-specialist` (El Rastreador): auditoría de meta
  tags, datos estructurados JSON-LD, Core Web Vitals y rastreabilidad, con
  HARD-GATE de indexación. Solo se activa en proyectos con contenido web
  público (patrón selina). Modelo Luna.
- `qa-engineer`: revisión de pull requests como responsabilidad propia,
  validación de estándares del workspace en 6 categorías (documentación
  anti-bloat, estilo de trabajo, tecnología, calidad, seguridad,
  rendimiento) y checklist rápido por lenguaje (Python, TS/JS, Rust, Go).
- `architect`: filtro de sobre-ingeniería con señales de alerta explícitas
  (dependencia para 20 líneas, microservicios innecesarios, auth custom,
  etc.) y la pregunta "qué pasaría si NO se hace".
- Instrucciones globales: mandatos de comunicación senior (conclusión
  primero, candor radical con evidencia, declarar incertidumbre, alcance
  estricto, advertencia pre-operaciones destructivas).

### Changed

- `plugin.json`: versión 0.3.0, descripción actualizada (12 agentes, flujo
  GitHub) y URL del repositorio corregida a `SrScorpio/alfred-dev-vscode`
  (el origin real).
- README: sección "Flujo GitHub", seo-specialist en tablas de equipo y
  herramientas, Fase 2 del roadmap completada.
- Instaladores: mensajes actualizados a 12 agentes.

## [0.2.1] - 2026-08-18

### Changed

- Instaladores reescritos: la acción por defecto ahora copia los agentes a
  `~/.copilot/agents/` (carpeta oficial de usuario de Copilot, disponible en
  todos los proyectos). Nuevo modo `--uninstall` / `-Uninstall`. El registro
  como plugin local pasa a ser opcional (`--plugin` / `-Plugin`).
- README: sección de instalación reordenada (instalador → plugin desde
  GitHub → equipos → plugin local → copia manual).

## [0.2.0] - 2026-08-18

### Added

- Nuevo agente `junior-dev` (El Aprendiz): desarrollador del día a día con
  modelos baratos (Luna). Implementa historias del PRD, fixes acotados y
  refactors mecánicos con TDD estricto y protocolo de escalada (2 intentos
  máximo, luego escala a senior-dev con contexto).
- Handoffs de junior-dev: escalar a senior-dev y entregar a qa-engineer.
- Handoff de delegación en senior-dev hacia junior-dev.

### Changed

- `senior-dev` re-escalado: reservado a tareas MUY complicadas (bugs
  difíciles, refactors de riesgo) y a las escaladas de junior-dev. Modelo
  Sol (solo muy complicado, según política de coste).
- `alfred` actualizado: equipo de 9 de núcleo, junior-dev en subagentes y
  routing (implementación por defecto = junior-dev; senior-dev para lo
  difícil), nuevo handoff "Cambio acotado".
- `architect` entrega ahora el diseño a junior-dev por defecto (con
  instrucción de escalar a senior-dev si algo no encaja).
- Política de modelos GPT-primero documentada en README: Luna máximo
  posible, Terra complicado, Sol muy complicado; Grok 4.6 y GLM-5.3 como
  cadena alternativa tras openai-codex y copilot.

## [0.1.0] - 2026-08-18

### Added

- Plugin en formato Copilot para VS Code (`plugin.json`) con discovery de
  agentes desde `agents/`.
- Los 10 agentes del equipo Alfred Dev portados a custom agents de VS Code
  (`.agent.md`): `alfred`, `product-owner`, `selina`, `architect`,
  `senior-dev`, `security-officer`, `qa-engineer`, `tech-writer`,
  `devops-engineer` y `lucius`.
- Arrays `model` multi-proveedor con fallback automático en cada agente
  (Grok / GPT / GLM / copilot).
- Campo `agents` (subagentes) en `alfred`, `senior-dev` y `qa-engineer` para
  delegación en fases paralelas.
- Campo `handoffs` en los 10 agentes para encadenar las fases del flujo
  feature (producto → estilo → arquitectura → desarrollo → calidad →
  documentación → entrega) y los flujos fix / audit / ship.
- Instrucciones globales del workspace (`instructions/global-instructions.md.instructions.md`)
  con reglas de comunicación, anti-bloat, estilo, seguridad y rendimiento.
- Instaladores `install.sh` (macOS/Linux) y `install.ps1` (Windows).
- Port de origen: [alfred-dev](https://github.com/686f6c61/alfred-dev) 0.7.0
  (plugin de Claude Code). Los prompts se adaptaron eliminando dependencias
  del runtime de Claude (estado en `.claude/`, prefetch por hooks, MCP
  `alfred-memory`, `${CLAUDE_PLUGIN_ROOT}`) y sustituyéndolas por mecanismos
  nativos de VS Code (handoffs, subagentes, arrays de modelos).
