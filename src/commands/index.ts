/**
 * Registro de los comandos de la interfaz nativa de Alfred Dev.
 *
 * Conecta la paleta de comandos con el chat de Copilot, el TreeView y la
 * preferencia global de perfil. Depende de `StatusTreeProvider` y de la
 * definición de perfiles; `extension.ts` lo invoca durante la activación.
 *
 * @module commands/index
 */
import * as vscode from 'vscode';
import { existsSync } from 'fs';
import { StatusTreeProvider } from '../providers/statusTreeProvider';
import { getModelProfileItems } from './modelProfiles';
import type { ModelProfile } from './modelProfiles';
import { getAvailableModelItems, normalizeChatModels } from './availableModels';
import type { ChatModelInfo } from './availableModels';
import { openAlfredChat } from './chatCommand';
import { openGithubIssue } from './openGithubIssue';
import { runStartFlowCommand } from './startFlow';
import { runContinuityCommand } from './continuity';
import { runAjustesCommand } from './ajustes';
import { checkForUpdate, fetchLatestRelease } from './checkUpdate';
import { openStyleGallery } from '../gallery/styleGalleryPanel';
import { openMemoryUi } from '../memory/memoryUiPanel';
import { installSecretHook } from '../security/secretHook';
import {
  RalphBridge,
  findRalphWorkspaceRoot,
  selectRalphCommandRoot,
  ralphCommandContexts,
  readRalphPrd,
  resolveRalphSuiteExtension,
  runRalphTaskCommand,
  runSyncIssueCommand,
  runTrustedRalphAction,
} from '../integrations/ralph';
import type { AlfredStatus } from '../integrations/ralph';
import { getRalphIdentityDTO } from '../integrations/identity';
import { installUserCatalog } from '../agents/catalogInstaller';
import { clearLocalMemoryAndRecycleMcp, createMemoryCommandHandlers } from '../memory/memoryIntegration';
import type { MemoryStore, SecretStorageMemoryEncryptionKeyProvider } from '../memory/memoryStore';

/**
 * Registra los comandos de Alfred Dev y los añade a las suscripciones del contexto.
 *
 * @param context Contexto de la extensión donde se conservan las suscripciones.
 * @param statusProvider Proveedor cuyo estado puede refrescar la paleta.
 * @param memoryStore Almacén local opt-in usado por los comandos de memoria.
 * @param memoryPersistence Ruta y proveedor de clave para el borrado explícito.
 * @returns `void`.
 * @example `registerCommands(context, statusTreeProvider)` durante `activate`.
 */
export function registerCommands(
  context: vscode.ExtensionContext,
  statusProvider: StatusTreeProvider,
  memoryStore: MemoryStore,
  memoryPersistence: {
    filePath: string;
    keyProvider: SecretStorageMemoryEncryptionKeyProvider;
    recycleMemoryMcp?: () => void;
  },
) {
  const getWorkspaceRoot = (): string | undefined => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  const getRalphWorkspaceRoot = (): string | undefined => {
    const folders = (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.uri.fsPath);
    const configuredPath = vscode.workspace.getConfiguration('ralph-suite').get<string>('prdPath', 'docs/ralph/prd.json') ?? 'docs/ralph/prd.json';
    return selectRalphCommandRoot(folders, findRalphWorkspaceRoot(folders, configuredPath, existsSync));
  };
  const refreshRalphPalette = () => {
    const extension = resolveRalphSuiteExtension((extensionId) => {
      const found = vscode.extensions.getExtension(extensionId);
      return found ? {
        isActive: found.isActive,
        commands: getRalphCommandIds(found.packageJSON),
      } : undefined;
    });
    const contexts = ralphCommandContexts(extension);
    for (const [key, value] of Object.entries(contexts)) {
      void vscode.commands.executeCommand('setContext', key, value);
    }
  };
  refreshRalphPalette();
  context.subscriptions.push(
    vscode.extensions.onDidChange(refreshRalphPalette),
  );
  const openChatWithPrompt = (prompt?: string) => {
    void openAlfredChat(
      (command, chatPrompt) => vscode.commands.executeCommand(command, chatPrompt),
      (message) => vscode.window.showErrorMessage(message),
      prompt,
    );
  };
  const getRalphBridge = () => new RalphBridge(
    () => resolveRalphSuiteExtension((extensionId) => {
      const extension = vscode.extensions.getExtension(extensionId);
      return extension ? {
        isActive: extension.isActive,
        commands: getRalphCommandIds(extension.packageJSON),
      } : undefined;
    }),
    (command, ...args) => vscode.commands.executeCommand(command, ...args),
  );

  const installAgentsCommand = vscode.commands.registerCommand('alfred-dev.installAgents', async () => {
    try {
      const result = await installUserCatalog({
        extensionPath: context.extensionPath,
        version: String(context.extension.packageJSON.version ?? ''),
        force: true,
      });
      const choice = await vscode.window.showInformationMessage(
        result.agents > 0
          ? `Instalados ${result.agents} agentes, ${result.skills} skills y ${result.templates} plantillas. Recarga la ventana para verlos en el selector del chat.`
          : 'El VSIX no trae el catálogo de agentes. Reinstala la extensión o usa install.ps1 desde el repositorio.',
        result.agents > 0 ? 'Recargar ventana' : 'Cerrar',
      );
      if (choice === 'Recargar ventana') {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
      }
    } catch (error: unknown) {
      void vscode.window.showErrorMessage(
        error instanceof Error ? `No se pudieron instalar los agentes: ${error.message}` : 'No se pudieron instalar los agentes.',
      );
    }
  });
  const startFlowCommand = vscode.commands.registerCommand('alfred-dev.startFlow', async () => {
    await runStartFlowCommand({
      quickPick: (items) => vscode.window.showQuickPick(items, {
        placeHolder: 'Selecciona el flujo que deseas arrancar con Alfred Dev',
      }),
      openChat: (prompt) => {
        openChatWithPrompt(prompt);
      },
      showInformation: (message) => {
        void vscode.window.showInformationMessage(message);
      },
    });
  });
  const checkUpdateCommand = vscode.commands.registerCommand('alfred-dev.checkUpdate', async () => {
    const result = await checkForUpdate({
      currentVersion: String(context.extension.packageJSON.version ?? ''),
      fetchLatestRelease,
    });
    if (result.isError) {
      void vscode.window.showErrorMessage(result.message);
      return;
    }
    void vscode.window.showInformationMessage(result.message);
  });

  const refreshStatusCommand = vscode.commands.registerCommand('alfred-dev.refreshStatus', () => {
    refreshStatus({
      refresh: () => statusProvider.refresh(),
      showInformation: (message) => vscode.window.showInformationMessage(message),
    });
  });

  const openChatCommand = vscode.commands.registerCommand('alfred-dev.openChat', () => {
    openChatWithPrompt();
  });
  const openGithubIssueCommand = vscode.commands.registerCommand(
    'alfred-dev.openGithubIssue',
    async (target?: vscode.Uri | string) => {
      try {
        await openGithubIssue(target, (uri) => vscode.env.openExternal(vscode.Uri.parse(String(uri))));
      } catch (error: unknown) {
        vscode.window.showErrorMessage(
          error instanceof Error ? error.message : 'No se pudo abrir la issue de GitHub.',
        );
      }
    },
  );

  const progressCommand = vscode.commands.registerCommand('alfred-dev.progress', async () => {
    await runContinuityCommand({
      openChat: (prompt) => {
        openChatWithPrompt(prompt);
      },
    }, 'progress');
  });
  const pauseCommand = vscode.commands.registerCommand('alfred-dev.pause', async () => {
    await runContinuityCommand({
      openChat: (prompt) => {
        openChatWithPrompt(prompt);
      },
    }, 'pause');
  });
  const retomarCommand = vscode.commands.registerCommand('alfred-dev.retomar', async () => {
    await runContinuityCommand({
      openChat: (prompt) => {
        openChatWithPrompt(prompt);
      },
    }, 'retomar');
  });
  const openSettingsCommand = vscode.commands.registerCommand('alfred-dev.openSettings', async () => {
    await runAjustesCommand({
      quickPick: (items) => vscode.window.showQuickPick(items, {
        placeHolder: 'Selecciona un ajuste de Alfred Dev',
        title: 'Alfred Dev: Ajustes',
      }),
      getBoolean: (key, defaultValue) => readAlfredBooleanSetting(key, defaultValue),
      inspect: (key) => inspectAlfredBooleanSetting(key),
      updateBoolean: async (key, value, target) => {
        await updateAlfredBooleanSetting(key, value, target);
      },
      executeCommand: (command) => vscode.commands.executeCommand(command),
      showInformation: (message) => {
        void vscode.window.showInformationMessage(message);
      },
    });
  });

  const selectModelProfileCommand = vscode.commands.registerCommand('alfred-dev.selectModelProfile', async () => {
    const configuration = vscode.workspace.getConfiguration('alfred-dev');
    const selectedProfile = configuration.get<ModelProfile>('modelProfile', 'luna');
    const selected = await vscode.window.showQuickPick(getModelProfileItems(selectedProfile), {
      placeHolder: 'Selecciona el perfil de modelo para Alfred Dev (preferencia de interfaz; no modifica los modelos de los agentes)',
      title: 'Perfil de modelo (preferencia de interfaz)',
    });

    if (!selected) {
      return;
    }

    await configuration.update('modelProfile', selected.profile, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(
      `Perfil de modelo guardado: ${selected.label}. Preferencia de interfaz; no modifica los modelos de los agentes.`,
    );
  });

  const selectChatModelCommand = vscode.commands.registerCommand('alfred-dev.selectChatModel', async () => {
    let announced: ChatModelInfo[];
    try {
      const models = await vscode.lm.selectChatModels();
      announced = models.map((model) => ({
        id: model.id,
        name: model.name,
        vendor: model.vendor,
        family: model.family,
      }));
    } catch {
      vscode.window.showErrorMessage('No se pudo leer la lista de modelos del chat.');
      return;
    }

    const available = normalizeChatModels(announced);
    if (available.length === 0) {
      vscode.window.showInformationMessage('El chat no tiene modelos disponibles en esta ventana.');
      return;
    }

    const configuration = vscode.workspace.getConfiguration('alfred-dev');
    const selectedModelId = configuration.get<string>('chatModel');
    const selected = await vscode.window.showQuickPick(getAvailableModelItems(available, selectedModelId), {
      placeHolder: 'Modelos que el chat anuncia ahora. Se vuelve a leer al abrir.',
      title: 'Modelo de chat disponible',
      matchOnDescription: true,
      matchOnDetail: true,
    });

    if (!selected) {
      return;
    }

    await configuration.update('chatModel', selected.modelId, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(
      `Modelo de chat guardado: ${selected.label}. No cambia el modelo activo del chat de Copilot.`,
    );
  });

  const openStyleGalleryCommand = vscode.commands.registerCommand('alfred-dev.openStyleGallery', () => {
    void openStyleGallery(context).catch((error: unknown) => {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : 'No se pudo abrir la galería visual.');
    });
  });
  const installSecretHookCommand = vscode.commands.registerCommand('alfred-dev.installSecretHook', async () => {
    if (!vscode.workspace.isTrusted) {
      vscode.window.showErrorMessage('Secret Guard requiere un workspace de confianza para instalar el hook.');
      return;
    }
    const workspaceRoot = getWorkspaceRoot();
    if (!workspaceRoot) {
      vscode.window.showErrorMessage('Abre un workspace para instalar el Secret Guard.');
      return;
    }
    try {
      await installSecretHook(workspaceRoot);
      vscode.window.showInformationMessage('Secret Guard instalado para el pre-commit de este repositorio.');
    } catch (error: unknown) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : 'No se pudo instalar el Secret Guard.');
    }
  });
  const memoryHandlers = createMemoryCommandHandlers(memoryStore, {
    prompt: async (request) => {
      const key = await vscode.window.showInputBox({
        prompt: request === 'search' ? 'Texto que buscar en la memoria local' : 'Clave de memoria local',
        ignoreFocusOut: true,
      });
      if (!key) return undefined;
      if (request !== 'put') return { key };
      const value = await vscode.window.showInputBox({
        prompt: 'Contenido que guardar localmente',
        ignoreFocusOut: true,
      });
      return value === undefined ? undefined : { key, value };
    },
    showInformation: (message) => { void vscode.window.showInformationMessage(message); },
    showError: (message) => { void vscode.window.showErrorMessage(message); },
  }, () => vscode.workspace.isTrusted);
  const memoryPutCommand = vscode.commands.registerCommand('alfred-dev.memory.put', () => {
    void executeMemory(() => memoryHandlers.put());
  });
  const memoryGetCommand = vscode.commands.registerCommand('alfred-dev.memory.get', () => {
    void executeMemory(() => memoryHandlers.get());
  });
  const memorySearchCommand = vscode.commands.registerCommand('alfred-dev.memory.search', () => {
    void executeMemory(() => memoryHandlers.search());
  });
  const memoryExploreCommand = vscode.commands.registerCommand('alfred-dev.memory.explore', () => {
    void executeMemory(async () => {
      await openMemoryUi(
        context,
        memoryStore,
        vscode.workspace.isTrusted,
        await memoryStore.isEnabled(),
        { window: vscode.window },
      );
    });
  });
  const memoryClearCommand = vscode.commands.registerCommand('alfred-dev.memory.clear', async () => {
    if (!vscode.workspace.isTrusted) {
      vscode.window.showErrorMessage('La memoria local requiere un workspace de confianza.');
      return;
    }
    const confirmed = await vscode.window.showWarningMessage(
      'Esto borra la memoria local cifrada y su clave de este perfil. No se puede deshacer.',
      { modal: true },
      'Borrar memoria local',
    );
    if (confirmed !== 'Borrar memoria local') return;
    try {
      await clearLocalMemoryAndRecycleMcp(
        memoryPersistence.filePath,
        memoryPersistence.keyProvider,
        memoryPersistence.recycleMemoryMcp,
      );
      vscode.window.showInformationMessage('Memoria local y clave eliminadas de este perfil.');
    } catch (error: unknown) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : 'No se pudo borrar la memoria local.');
    }
  });
  const ralphOpenKanbanCommand = vscode.commands.registerCommand('alfred-dev.ralph.openKanban', () => {
    void runTrustedRalphAction({
      isTrusted: vscode.workspace.isTrusted,
      action: () => getRalphBridge().openKanban(),
      showError: (message) => { void vscode.window.showErrorMessage(message); },
    });
  });
  const ralphRunTaskCommand = vscode.commands.registerCommand('alfred-dev.ralph.runTask', () => {
    void runRalphTaskCommand({
      isTrusted: vscode.workspace.isTrusted,
      workspaceRoot: getRalphWorkspaceRoot(),
      prdPath: vscode.workspace.getConfiguration('ralph-suite').get<string>('prdPath', 'docs/ralph/prd.json') ?? 'docs/ralph/prd.json',
      readPrd: readRalphPrd,
      promptTaskId: async (issues) => {
        const selected = await vscode.window.showQuickPick(
          issues.map((issue) => ({
            label: issue.id,
            description: issue.status,
          })),
          { placeHolder: 'Selecciona una issue de prd.json' },
        );
        return selected?.label;
      },
      runTask: (taskId, workspaceRoot) => getRalphBridge().runTask(taskId, workspaceRoot),
      showError: (message) => { void vscode.window.showErrorMessage(message); },
    });
  });
  const ralphStartRunnerCommand = vscode.commands.registerCommand('alfred-dev.ralph.startRunner', () => {
    void runTrustedRalphAction({
      isTrusted: vscode.workspace.isTrusted,
      action: () => getRalphBridge().startRunner(),
      showError: (message) => { void vscode.window.showErrorMessage(message); },
    });
  });
  const ralphStopRunnerCommand = vscode.commands.registerCommand('alfred-dev.ralph.stopRunner', () => {
    void runTrustedRalphAction({
      isTrusted: vscode.workspace.isTrusted,
      action: () => getRalphBridge().stopRunner(),
      showError: (message) => { void vscode.window.showErrorMessage(message); },
    });
  });
  const ralphSyncIssueCommand = vscode.commands.registerCommand('alfred-dev.ralph.syncIssue', () => {
    const bridge = getRalphBridge();
    void runSyncIssueCommand({
      isTrusted: vscode.workspace.isTrusted,
      workspaceRoot: getRalphWorkspaceRoot(),
      promptIssueId: async () => vscode.window.showInputBox({
        prompt: 'Número de issue GitHub que sincronizar con Ralph',
        validateInput: (value) => /^[1-9]\d{0,5}$/.test(value) ? undefined : 'Introduce un número entre 1 y 999999.',
      }),
      promptStatus: async () => {
        const selected = await vscode.window.showQuickPick(
          ['backlog', 'in-progress', 'blocked', 'closed'],
          { placeHolder: 'Estado actual en GitHub (fuente de verdad)' },
        );
        return selected as AlfredStatus | undefined;
      },
      syncIssue: (issueId, status, workspaceRoot) => bridge.syncIssue(issueId, status, workspaceRoot),
      showInformation: (message) => { void vscode.window.showInformationMessage(message); },
      showError: (message) => { void vscode.window.showErrorMessage(message); },
    });
  });
  // Contrato de solo lectura: devuelve la identidad v1 a Ralph. No escribe
  // ficheros ni ajustes y no forma parte de la paleta (solo la invoca Ralph).
  const ralphAnnounceIdentityCommand = vscode.commands.registerCommand(
    'alfred-dev.ralph.announceIdentity',
    () => getRalphIdentityDTO(),
  );

  context.subscriptions.push(
    startFlowCommand,
    installAgentsCommand,
    checkUpdateCommand,
    refreshStatusCommand,
    openChatCommand,
    openGithubIssueCommand,
    progressCommand,
    pauseCommand,
    retomarCommand,
    openSettingsCommand,
    selectModelProfileCommand,
    selectChatModelCommand,
    openStyleGalleryCommand,
    installSecretHookCommand,
    memoryPutCommand,
    memoryGetCommand,
    memorySearchCommand,
    memoryExploreCommand,
    memoryClearCommand,
    ralphOpenKanbanCommand,
    ralphRunTaskCommand,
    ralphStartRunnerCommand,
    ralphStopRunnerCommand,
    ralphSyncIssueCommand,
    ralphAnnounceIdentityCommand,
  );
}

export interface RefreshStatusDeps {
  refresh: () => void;
  showInformation: (message: string) => unknown;
}

/**
 * Refresca el proveedor de estado del TreeView y confirma al usuario.
 *
 * Extraída del registro del comando para poder testear el comportamiento
 * (refrescar + avisar) sin VS Code.
 *
 * @param deps Adaptadores de refresco y de aviso al usuario.
 * @returns `void`.
 */
export function refreshStatus(deps: RefreshStatusDeps): void {
  deps.refresh();
  deps.showInformation('Estado de Alfred Dev actualizado.');
}

async function executeMemory(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error: unknown) {
    vscode.window.showErrorMessage(error instanceof Error ? error.message : 'No se pudo usar la memoria local.');
  }
}

function readAlfredBooleanSetting(key: string, defaultValue: boolean): boolean {
  if (key === 'alfred-dev.memory.enabled') {
    return vscode.workspace.getConfiguration('alfred-dev.memory').get<boolean>('enabled', defaultValue) ?? defaultValue;
  }
  if (key === 'alfred-dev.secretGuard.diagnostics') {
    return vscode.workspace.getConfiguration('alfred-dev').get<boolean>('secretGuard.diagnostics', defaultValue) ?? defaultValue;
  }
  return defaultValue;
}

function inspectAlfredBooleanSetting(key: string): { workspaceValue?: boolean } {
  if (key === 'alfred-dev.memory.enabled') {
    return {
      workspaceValue: vscode.workspace.getConfiguration('alfred-dev.memory').inspect<boolean>('enabled')?.workspaceValue,
    };
  }
  if (key === 'alfred-dev.secretGuard.diagnostics') {
    return {
      workspaceValue: vscode.workspace.getConfiguration('alfred-dev').inspect<boolean>('secretGuard.diagnostics')?.workspaceValue,
    };
  }
  return {};
}

async function updateAlfredBooleanSetting(
  key: string,
  value: boolean,
  target: 'Global' | 'Workspace',
): Promise<void> {
  const configurationTarget = target === 'Global'
    ? vscode.ConfigurationTarget.Global
    : vscode.ConfigurationTarget.Workspace;
  if (key === 'alfred-dev.memory.enabled') {
    await vscode.workspace.getConfiguration('alfred-dev.memory').update('enabled', value, configurationTarget);
    return;
  }
  if (key === 'alfred-dev.secretGuard.diagnostics') {
    await vscode.workspace.getConfiguration('alfred-dev').update('secretGuard.diagnostics', value, configurationTarget);
  }
}

function getRalphCommandIds(packageJson: unknown): string[] {
  if (typeof packageJson !== 'object' || packageJson === null) return [];
  const contributes = (packageJson as { contributes?: { commands?: unknown } }).contributes;
  if (!contributes || !Array.isArray(contributes.commands)) return [];
  return contributes.commands
    .filter((command) => typeof command === 'object' && command !== null
    && typeof (command as { command?: unknown }).command === 'string'
    && (command as { command: string }).command.startsWith('ralph-suite.'))
    .map((command) => (command as { command: string }).command);
}
