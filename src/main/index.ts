import { join } from 'node:path';
import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { assertNoWeakClaims, DEFINITION_VERSION, DEFINITIONS_V1 } from '@shared/emotion-definitions';
import { IPC, type AppInfo, type InterventionRequest, type SessionDraft, type TextCheckPoint } from '@shared/ipc';
import type { Conditions, Reflection } from '@shared/state';
import { loadConditions } from './conditions';
import { Engine } from './engine';
import { selectProvider } from './llm';
import { JsonlLogger } from './logger';
import { checkText } from './safety';
import { smokeCheck } from './smoke';

// Startup invariant: the fixed definition layer must hold no weak claims.
const weakClaims = assertNoWeakClaims();
if (weakClaims.length > 0) {
  console.error('[outside-in] assertNoWeakClaims failed:', weakClaims);
  app.exit(1);
}

// Local folders by default; overridable for research setups and tests.
const logDir = () => process.env.OUTSIDE_IN_LOG_DIR ?? join(app.getPath('userData'), 'logs');
const conditionsPath = () => process.env.OUTSIDE_IN_CONDITIONS ?? join(app.getPath('userData'), 'conditions.json');

function registerIpc(conditions: Conditions): void {
  const { provider, note } = selectProvider();
  if (note) console.warn(`[outside-in] ${note}`);
  const logger = new JsonlLogger(logDir());
  let engine: Engine | null = null;
  const live = () => {
    if (!engine) throw new Error('no session started');
    return engine;
  };

  ipcMain.handle(IPC.getAppInfo, (): AppInfo => ({
    definitionVersion: DEFINITION_VERSION,
    weakClaims,
    platform: process.platform,
    provider: provider.name,
    model: provider.model,
    logPath: logger.path,
    conditionsPath: conditionsPath(),
  }));
  ipcMain.handle(IPC.getDefinitions, () => DEFINITIONS_V1);
  ipcMain.handle(IPC.getConditions, () => conditions);
  ipcMain.handle(IPC.checkText, (_e, point: TextCheckPoint, text: string) => checkText(point, text));
  ipcMain.handle(IPC.startSession, (_e, draft: SessionDraft) => {
    engine = new Engine({ provider, conditions, check: checkText, log: logger });
    return engine.startSession(draft);
  });
  ipcMain.handle(IPC.submitEvent, (_e, text: string) => live().submitEvent(text));
  ipcMain.handle(IPC.nextMoment, () => live().nextMoment());
  ipcMain.handle(IPC.intervene, (_e, req: InterventionRequest) => live().intervene(req));
  ipcMain.handle(IPC.submitReflection, (_e, r: Reflection) => live().submitReflection(r));
  ipcMain.handle(IPC.closeSafety, () => live().closeSafety());
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Outside In',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // preload is bundled as CommonJS by electron-vite
    },
  });
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else win.loadFile(join(__dirname, '../renderer/index.html'));
  if (process.env.OUTSIDE_IN_SMOKE) smokeCheck(win, weakClaims.length);
}

app.whenReady().then(() => {
  let conditions: Conditions;
  try {
    conditions = loadConditions(conditionsPath());
  } catch (err) {
    // Research conditions must be valid; never run a session on a guessed configuration.
    dialog.showErrorBox('Outside In: invalid conditions file', String(err));
    app.exit(1);
    return;
  }
  registerIpc(conditions);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
