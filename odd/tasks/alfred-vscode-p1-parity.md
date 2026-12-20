# alfred-vscode-p1-parity — Cierre de remanentes P1 auditados

## Objetivo
Optimizar `alfred-dev-vscode` tomando `alfred-dev` (original Claude) y la capa superior (`agents/`, `skills/`) como referencia, cerrando solo los hallazgos que SIGUEN presentes en el HEAD actual tras la re-auditoría delta.

## Línea base verificada (antes de escribir código)
- `git fetch origin`: el repo estaba 36 commits por detrás; `git pull --ff-only` → HEAD `4bd9c83` (PR #58, version 0.9.0).
- Rama de trabajo: `optimize/vscode-p1-parity` creada desde ese HEAD. Árbol limpio. Identidad de commit (`user.name`/`user.email`) configurada y verificada.
- La auditoría original se hizo sobre `7f46037` (obsoleta): tests débiles y pérdida de contenido ya NO son P1 tal cual — están transformados upstream. No se implementa nada de la lista vieja sin revalidar.

## Alcance autorizado
Usuario: «crea los cambios que creas necesarios… todo en una nueva rama» (sobre el lote P1 revisado tras la actualización). Push/PR quedan fuera: decisión humana posterior.

## Fuera de alcance (diferido con razón)
- `activationEvents` explícitos: efecto no verificable offline; no se adivinan campos de API. Pendiente de verificación en VS Code real.
- Cableado real de `modelProfile` a los arrays `model`: decisión de producto mayor; en este lote se elimina el engaño etiquetándolo como preferencia solo-UI.
- Generación de `instructions/global-instructions` desde una única fuente cross-repo: en este lote solo se declara la copia del port como canónica para el port; el mecanismo de sync queda como tarea futura.
- Literal de versión duplicado en `src/extension.ts`: riesgo menor de deriva, sin cambio en este lote.

## Tareas
- [x] T1 — Tests residuales: comportamiento de `refreshStatus` (helper exportado con dependencias inyectadas, bajo el patrón de stub `Module._load` existente), casos borde de `startFlow` (rechazo del QuickPick y fallo de `openChat` propagan) y `tests/incident-template.test.js` nuevo. RED observado antes de los arreglos: 7 fallos (194/201).
- [x] T2 — `modelProfile` honesto: todos los textos de usuario tocables dentro de las superficies dicen ahora «preferencia de interfaz; no modifica los modelos de los agentes» (picker, Ajustes, README, `docs/vsix.md`). Comportamiento y claves persistidas intactos; el wording de `package.json` quedó fuera de las superficies del writer.
- [x] T3 — Paridad de contenido documental: `incident-response` referencia la plantilla y remite a ella los criterios/responsables (sigue condensada, 45 líneas); `disable-model-invocation: true` en `incident-response` y `pr-workflow`; fila `lucius` → `Luna → Grok 4.6 → GLM`; `docs/vsix.md` y README corregidos al contenido real del catálogo VSIX; copia de instrucciones del port declarada canónica para el port en README.
- [x] T4 — Correcciones de código: Disposable del TreeView registrado en `context.subscriptions`; `install.ps1` con rama no interactiva (`-NonInteractive` / `[Console]::IsInputRedirected`, espejo de `install.sh:209-214`), remedio en el aviso de duplicados y retirada del directorio `templates` vacío. PARCIAL: `install.ps1` quedó revisado estáticamente (diff revisado por el padre) pero no ejecutado — no hay `pwsh` en esta máquina.
- [x] T5 — Verificación y commit: `npm test` 201/201 en verde (writer en worktree limpio sin `odd/`; padre lo re-ejecutó en el árbol principal tras el commit `5b0b97b`), `npm run compile` limpio. Commits work-unit en la rama: `64b4497` (writer) y `5b0b97b` (padre: excluye `odd/` del VSIX — la allowlist `*` no cubre subdirectorios y el documento ODD sin versionar rompía `package-contract`).

## Resultado y evidencia
- Commits en `optimize/vscode-p1-parity` sobre `4bd9c83`: `64b4497` fix(vscode): cierra remanentes de auditoría P1… (13 ficheros, +285/−22) y `5b0b97b` fix(vscode): exclude odd/ working docs from the VSIX package.
- Tests: RED 194/201 → GREEN 201/201 (spot-check del padre: `npm test` re-ejecutado, 201 pass 0 fail). Compile: `tsc -p ./` sin errores.
- `install.ps1`: no ejecutado (sin `pwsh` en la máquina); pendiente de prueba en Windows/pwsh antes de release. No se declara verificado en ejecución.
- RDD: `gentle-ai` no está en PATH (`command not found` en `review mode status` y `review assess`) → assess no disponible, tratado como tier alto/no cerrado según protocolo. Mitigación: auto-verificación del writer (RED/GREEN + worktree limpio) más re-ejecución completa del padre. Sin lifecycle de review iniciado por esta vía.
- Diferido (sin cambio, con razón): `activationEvents` (no verificable offline), cableado real de `modelProfile`, generación cross-repo de instrucciones globales, literal de versión en `src/extension.ts`.
- Entrega: rama subida y PR creado por autorización del usuario — https://github.com/SrScorpio/alfred-dev-vscode/pull/65 (único PR, ~355 líneas ≤ presupuesto 400 de chained-pr). Merge: decisión humana.

## Ruta y límites
- Ruta: delegated direct — un único writer (T1–T5 tocan 10+ ficheros no triviales; dispara el writer trigger). Sin writers paralelos.
- Superficies permitidas: solo las enumeradas al writer dentro de `alfred-dev-vscode/`; nada en `alfred-dev/`, la capa superior, ni este documento (lo actualiza el padre).
- Presupuesto de entrega: forecast ~250–350 líneas autorales; estrategia `ask-on-risk` (defecto) si se supera el presupuesto de ~400.

## Criterios de aceptación
- Tests nuevos observados en rojo antes del arreglo y en verde después (test-first donde hay runner determinista).
- Ningún texto de usuario afirma que `modelProfile` aplica modelos a agentes.
- `install.ps1` alcanza paridad funcional con `install.sh` en fallback no interactivo, aviso y limpieza; diferencias restantes, declaradas.
- `git log` muestra el commit work-unit en `optimize/vscode-p1-parity`; árbol limpio tras el commit del padre que registra el hash.

## Espejo Engram
Guardado tras la implementación: proyecto `alfred-dev-vscode`, topic `odd/alfred-vscode-p1-parity/tasks`, observación 14 (snapshot con hashes, evidencia de tests y estado RDD). Este fichero sigue siendo la fuente local completa; el espejo es copia de recuperación.
