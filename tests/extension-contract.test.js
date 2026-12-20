const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repositoryRoot = path.resolve(__dirname, '..');

function readRepositoryFile(relativePath) {
  return fs.readFileSync(path.join(repositoryRoot, relativePath), 'utf8');
}

test('declara comandos de chat y selección de perfil de modelo', () => {
  const packageJson = JSON.parse(readRepositoryFile('package.json'));
  const commands = packageJson.contributes.commands;

  assert.ok(commands.some((command) => command.command === 'alfred-dev.startFlow'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.checkUpdate'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.progress'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.pause'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.retomar'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.openSettings'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.openChat'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.openGithubIssue'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.selectChatModel'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.selectModelProfile'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.openStyleGallery'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.installSecretHook'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.memory.put'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.memory.get'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.memory.search'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.memory.clear'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.memory.explore'));
  assert.equal(
    commands.find((command) => command.command === 'alfred-dev.memory.explore')?.title,
    'Alfred Dev: Explorar memoria local',
  );
  assert.ok(commands.some((command) => command.command === 'alfred-dev.installAgents'));
  assert.equal(
    commands.find((command) => command.command === 'alfred-dev.installAgents')?.title,
    'Alfred Dev: Instalar agentes',
  );
  assert.ok(commands.some((command) => command.command === 'alfred-dev.ralph.openKanban'));
  assert.ok(commands.some((command) => command.command === 'alfred-dev.ralph.syncIssue'));
  assert.equal(packageJson.extensionDependencies, undefined);
  assert.equal(packageJson.extensionPack, undefined);
  const palette = packageJson.contributes.menus?.commandPalette ?? [];
  for (const command of [
    'alfred-dev.ralph.openKanban',
    'alfred-dev.ralph.runTask',
    'alfred-dev.ralph.startRunner',
    'alfred-dev.ralph.stopRunner',
    'alfred-dev.ralph.syncIssue',
  ]) {
    assert.equal(palette.find((entry) => entry.command === command)?.when, command);
  }
  assert.equal(
    palette.find((entry) => entry.command === 'alfred-dev.ralph.announceIdentity')?.when,
    'false',
    'announceIdentity no es de paleta: solo lo invoca Ralph',
  );
  assert.deepEqual(packageJson.contributes.mcpServerDefinitionProviders, [{
    id: 'alfred-dev.memory',
    label: 'Alfred Dev Memory',
  }]);
  assert.equal(packageJson.contributes.configuration.properties['alfred-dev.modelProfile'].default, 'luna');
  assert.equal(packageJson.contributes.configuration.properties['alfred-dev.chatModel'].default, '');
  assert.equal(packageJson.contributes.configuration.properties['alfred-dev.chatModel'].enum, undefined);
  assert.equal(packageJson.contributes.configuration.properties['alfred-dev.memory.enabled'].default, false);
  assert.deepEqual(
    packageJson.contributes.configuration.properties['alfred-dev.modelProfile'].enum,
    ['luna', 'terra', 'sol'],
  );
});

test('protege escrituras de galería y Secret Guard con workspace trust', () => {
  const commands = readRepositoryFile('src/commands/index.ts');
  const gallery = readRepositoryFile('src/gallery/styleGalleryPanel.ts');

  assert.match(commands, /installSecretHookCommand[\s\S]*?workspace\.isTrusted[\s\S]*?installSecretHook\(/);
  assert.match(gallery, /workspace\.isTrusted[\s\S]*?loadStyleOptions\(/);
});

test('el explorador de memoria exige trust, opt-in y CSP estricta sin tools MCP nuevas', () => {
  const panel = readRepositoryFile('src/memory/memoryUiPanel.ts');
  const html = readRepositoryFile('src/memory/memoryUi.ts');
  const mcp = readRepositoryFile('src/memory/memoryMcpServer.ts');

  assert.match(panel, /!isTrusted/);
  assert.match(panel, /!isEnabled/);
  assert.match(panel, /localResourceRoots:\s*\[\]/);
  assert.match(panel, /showWarningMessage/);
  assert.match(html, /default-src 'none'/);
  assert.match(html, /style-src 'nonce-/);
  assert.match(html, /script-src 'nonce-/);
  assert.match(html, /img-src 'none'/);
  assert.match(html, /escapeHtml/);
  assert.match(mcp, /memory_put/);
  assert.match(mcp, /memory_get/);
  assert.match(mcp, /memory_search/);
  assert.doesNotMatch(mcp, /memory_list|memory_delete/);
});

test('cablea la memoria configurada a MCP con feature detection y comandos fallback', () => {
  const extension = readRepositoryFile('src/extension.ts');
  const commands = readRepositoryFile('src/commands/index.ts');

  assert.match(extension, /registerMemoryMcpProviderOnTrust\(/);
  assert.match(extension, /onDidGrantWorkspaceTrust/);
  assert.match(extension, /onDidChangeConfiguration/);
  assert.match(extension, /affectsConfiguration\('alfred-dev\.memory\.enabled'\)/);
  assert.match(extension, /registerSecretDiagnosticsOnChange\(/);
  assert.match(extension, /affectsConfiguration\('alfred-dev\.secretGuard\.diagnostics'\)/);
  assert.match(extension, /SecretStorageMemoryEncryptionKeyProvider\(context\.secrets\)/);
  assert.match(extension, /registerMcpServerDefinitionProvider/);
  assert.match(extension, /McpStdioServerDefinition/);
  assert.match(extension, /optionalMcpApi\?\.registerMcpServerDefinitionProvider/);
  assert.match(extension, /ALFRED_DEV_MEMORY_KEY_SOCKET|createMemoryMcpChildEnvironment/);
  assert.match(extension, /\.recycle\(/);
  const memoryIntegration = readRepositoryFile('src/memory/memoryIntegration.ts');
  assert.match(memoryIntegration, /provideMcpServerDefinitions/);
  assert.match(memoryIntegration, /resolveMcpServerDefinition/);
  assert.doesNotMatch(extension, /ALFRED_DEV_MEMORY_KEY:/);
  assert.match(commands, /runStartFlowCommand\(/);
  assert.match(commands, /runContinuityCommand\(/);
  assert.match(commands, /runAjustesCommand\(/);
  assert.match(commands, /alfred-dev\.progress/);
  assert.match(commands, /alfred-dev\.pause/);
  assert.match(commands, /alfred-dev\.retomar/);
  assert.match(commands, /alfred-dev\.openSettings/);
  assert.match(commands, /alfred-dev\.checkUpdate/);
  assert.match(commands, /checkForUpdate\(/);
  assert.match(commands, /createMemoryCommandHandlers\(/);
  assert.match(commands, /alfred-dev\.memory\.(?:put|get|search|clear|explore)/);
  assert.match(commands, /openMemoryUi\(/);
  assert.match(commands, /clearLocalMemoryAndRecycleMcp\(/);
  assert.match(commands, /recycleMemoryMcp/);
  assert.match(commands, /readRalphPrd/);
  assert.match(commands, /runRalphTaskCommand\([\s\S]*?readPrd:\s*readRalphPrd/);
  assert.match(commands, /findRalphWorkspaceRoot/);
  assert.match(commands, /setContext/);
  assert.match(commands, /ralphCommandContexts/);
});

test('los diagnósticos de secretos limitan el tamaño antes de escanear', () => {
  const diagnostics = readRepositoryFile('src/security/diagnostics.ts');
  const scanner = readRepositoryFile('src/security/secretScanner.ts');

  assert.match(scanner, /MAX_SECRET_DIAGNOSTICS_BYTES = 64 \* 1024/);
  assert.match(diagnostics, /scanSecretsBounded\(/);
  assert.doesNotMatch(diagnostics, /scanSecrets\(/);
});

test('el VSIX excluye fuentes, tests, dependencias y skills de stack', () => {
  const vscodeignore = readRepositoryFile('.vscodeignore');

  assert.match(vscodeignore, /^src\//m);
  assert.match(vscodeignore, /^tests\//m);
  assert.match(vscodeignore, /^node_modules\//m);
  assert.match(vscodeignore, /^skills\//m);
  assert.match(vscodeignore, /^agents\//m);
  assert.match(vscodeignore, /^instructions\//m);
  assert.match(vscodeignore, /^templates\//m);
  assert.match(vscodeignore, /^docs\//m);
  assert.match(vscodeignore, /^\.vscode\//m);
  assert.match(vscodeignore, /^\.github\//m);
  assert.match(vscodeignore, /^\*-out\/$/m);
  assert.match(vscodeignore, /^\*\*\/\*\.map$/m);
  assert.match(vscodeignore, /^\*\*\/\*\.ts$/m);
  assert.match(vscodeignore, /^!out\/\*\*\/\*\.js$/m);
  assert.doesNotMatch(vscodeignore, /^!out\/\*\*$/m);
  assert.doesNotMatch(vscodeignore, /^out\//m);
});

test('el proveedor carga status.md de forma asíncrona', () => {
  const provider = readRepositoryFile('src/providers/statusTreeProvider.ts');

  assert.match(provider, /async getChildren\(/);
  assert.doesNotMatch(provider, /existsSync|readFileSync/);
});

test('el TreeView expone acciones Progress y Retomar con los comandos nuevos', () => {
  const provider = readRepositoryFile('src/providers/statusTreeProvider.ts');

  assert.match(provider, /alfred-dev\.progress/);
  assert.match(provider, /alfred-dev\.retomar/);
  assert.match(provider, /alfred-dev\.refreshStatus/);
  assert.match(provider, /alfred-dev\.openChat/);
  assert.match(provider, /alfred-dev\.selectModelProfile/);
});

test('el TreeView lista issues abiertas del origin GitHub sin token ni gh', () => {
  const provider = readRepositoryFile('src/providers/statusTreeProvider.ts');
  const remote = readRepositoryFile('src/providers/githubRemote.ts');

  const commands = readRepositoryFile('src/commands/index.ts');
  const openIssue = readRepositoryFile('src/commands/openGithubIssue.ts');

  assert.match(provider, /listWorkspaceGithubIssues\(/);
  assert.match(provider, /githubIssueTreeEntries\(/);
  assert.match(provider, /isTrusted/);
  assert.match(provider, /getRemoteUrl/);
  assert.doesNotMatch(provider, /Promise\.allSettled/);
  assert.match(provider, /ensureIssuesLoaded/);
  assert.match(provider, /issueItemsByWorkspace/);
  assert.match(provider, /Uri\.parse/);
  assert.match(commands, /alfred-dev\.openGithubIssue/);
  assert.match(openIssue, /openExternal/);
  assert.match(remote, /parseOriginUrl\(/);
  assert.match(remote, /fetchOpenIssues\(/);
  assert.match(remote, /AbortSignal\.timeout/);
  assert.match(remote, /api\.github\.com\/repos\/\$\{repo\.owner\}\/\$\{repo\.repo\}\/issues\?state=open&per_page=/);
  assert.match(remote, /alfred-dev-vscode/);
  assert.match(remote, /User-Agent/);
  assert.match(remote, /application\/vnd.github\+json/);
  assert.match(remote, /command:\s*'alfred-dev\.openGithubIssue'/);
  assert.match(remote, /execFile/);
  assert.match(remote, /shell:\s*false/);
  assert.match(remote, /MAX_STATUS_FIELD_LENGTH/);
  assert.match(remote, /pull_request/);
  assert.doesNotMatch(remote, /Authorization|gh /);
  assert.doesNotMatch(remote, /command:\s*'vscode\.open'/);
  assert.doesNotMatch(provider, /ralph|syncIssue/i);
});

test('SECURITY.md publica versiones soportadas y plazos de 24/72 h', () => {
  const security = readRepositoryFile('SECURITY.md');
  const incidents = readRepositoryFile('docs/project/incidents/README.md');

  assert.match(security, /versiones soportadas/i);
  assert.match(security, /24/);
  assert.match(security, /72/);
  assert.match(security, /0\.8\.0/);
  assert.doesNotMatch(security, /0\.6\.5/);
  assert.match(security, /\^1\.85\.0/);
  assert.match(security, /NIS2/);
  assert.match(incidents, /YYYY-MM-DD-<slug>/);
});

test('refreshStatus refresca el proveedor de estado y avisa al usuario', () => {
  const Module = require('node:module');
  const vscodeStub = {
    EventEmitter: class {
      constructor() {
        this.listeners = [];
        this.event = (listener) => {
          this.listeners.push(listener);
          return { dispose() {} };
        };
      }
      fire(value) {
        this.listeners.forEach((listener) => listener(value));
      }
    },
    TreeItem: class {},
    TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
    ThemeIcon: class {},
    Uri: {
      parse: (value) => ({ fsPath: value, toString: () => value }),
      file: (value) => ({ fsPath: value }),
    },
    window: {
      showInformationMessage: async () => {},
      showErrorMessage: async () => {},
      showQuickPick: async () => {},
      showInputBox: async () => {},
      showWarningMessage: async () => {},
      registerTreeDataProvider: () => ({ dispose() {} }),
      createOutputChannel: () => ({ appendLine() {}, show() {}, dispose() {} }),
    },
    workspace: {
      workspaceFolders: [],
      isTrusted: true,
      getConfiguration: () => ({
        get: (_key, defaultValue) => defaultValue,
        update: async () => {},
        inspect: () => ({}),
      }),
      onDidChangeConfiguration: () => ({ dispose() {} }),
      onDidGrantWorkspaceTrust: () => ({ dispose() {} }),
    },
    commands: {
      registerCommand: () => ({ dispose() {} }),
      executeCommand: async () => {},
    },
    extensions: {
      getExtension: () => undefined,
      onDidChange: () => ({ dispose() {} }),
    },
    env: { openExternal: async () => {} },
    lm: { selectChatModels: async () => [] },
    ConfigurationTarget: { Global: 1, Workspace: 2 },
    MarkdownString: class {},
    DiagnosticSeverity: { Error: 0, Warning: 1 },
  };
  const originalLoad = Module._load;
  Module._load = function mockVscode(request, parent, isMain) {
    if (request === 'vscode') {
      return vscodeStub;
    }
    return originalLoad.call(this, request, parent, isMain);
  };
  let commandsModule;
  try {
    commandsModule = require('../out/commands/index.js');
  } finally {
    Module._load = originalLoad;
  }

  assert.equal(typeof commandsModule.refreshStatus, 'function');

  const calls = [];
  commandsModule.refreshStatus({
    refresh: () => {
      calls.push('refresh');
    },
    showInformation: (message) => {
      calls.push(message);
    },
  });

  assert.deepEqual(calls, ['refresh', 'Estado de Alfred Dev actualizado.']);
});

test('el perfil de modelo se etiqueta como preferencia de interfaz sin efecto en agentes', () => {
  const commands = readRepositoryFile('src/commands/index.ts');
  const ajustes = readRepositoryFile('src/commands/ajustes.ts');
  const readme = readRepositoryFile('README.md');

  assert.match(commands, /preferencia de interfaz; no modifica los modelos de los agentes/);
  assert.match(ajustes, /preferencia de interfaz/);
  assert.match(ajustes, /no modifica los modelos de los agentes/);
  assert.match(readme, /preferencia de interfaz; no modifica los modelos de los agentes/);
});

test('incident-response y pr-workflow desactivan la invocación por modelo como en Claude', () => {
  assert.match(
    readRepositoryFile('skills/core/incident-response/SKILL.md'),
    /^disable-model-invocation:\s*true$/m,
  );
  assert.match(
    readRepositoryFile('skills/core/pr-workflow/SKILL.md'),
    /^disable-model-invocation:\s*true$/m,
  );
});

test('el Disposable del TreeView entra en context.subscriptions', () => {
  const extension = readRepositoryFile('src/extension.ts');

  assert.match(
    extension,
    /context\.subscriptions\.push\([\s\S]*?registerTreeDataProvider\('alfred-dev-status'/,
  );
});

test('README y docs/vsix.md declaran el catálogo real del VSIX y la copia canónica', () => {
  const readme = readRepositoryFile('README.md');
  const vsix = readRepositoryFile('docs/vsix.md');

  assert.match(readme, /`lucius`.*Luna → Grok 4\.6 → GLM/);
  assert.doesNotMatch(readme, /El VSIX instala los agentes solo\./);
  assert.match(readme, /canónica para este port/);
  assert.match(vsix, /catalog\//);
  assert.match(vsix, /stage-catalog\.js/);
  assert.doesNotMatch(vsix, /contiene únicamente:/);
});
