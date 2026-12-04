import { join } from 'node:path';
import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { PROMPT_VERSION } from '@shared/agents';
import { IPC, type AnswerRequest, type AppInfo, type AskEmotionRequest, type FeedbackRequest, type InterveneRequest, type SessionDraft, type SkipRequest } from '@shared/ipc';
import type { Conditions, Reflection } from '@shared/state';
import { loadConditions } from './conditions';
import { selectProvider } from './llm';
import { JsonlLogger } from './logger';
import { Orchestrator } from './orchestrator';
import { checkText } from './safety';
import { smokeCheck } from './smoke';

// The smoke test window runs unfocused, often behind other windows: keep it animating so checks see real frames.
if (process.env.OUTSIDE_IN_SMOKE) {
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
}

// Local folders by default; overridable for research setups and tests.
const logDir = () => process.env.OUTSIDE_IN_LOG_DIR ?? join(app.getPath('userData'), 'logs');
const conditionsPath = () => process.env.OUTSIDE_IN_CONDITIONS ?? join(app.getPath('userData'), 'conditions.json');

function registerIpc(conditions: Conditions): void {
  const { provider, note } = selectProvider();
  if (note) console.warn(`[outside-in] ${note}`);
  const logger = new JsonlLogger(logDir());
  let orchestrator: Orchestrator | null = null;
  const live = () => {
    if (!orchestrator) throw new Error('no session started');
    return orchestrator;
  };

  ipcMain.handle(IPC.getAppInfo, (): AppInfo => ({
    promptVersion: PROMPT_VERSION,
    platform: process.platform,
    provider: provider.name,
    model: provider.model,
    logPath: logger.path,
    conditions,
    providerNote: note,
  }));
  ipcMain.handle(IPC.startSession, (_e, draft: SessionDraft) => {
    orchestrator = new Orchestrator({ provider, conditions, check: checkText, log: logger });
    return orchestrator.startSession(draft);
  });
  ipcMain.handle(IPC.submitEvent, (_e, text: string) => live().submitEvent(text));
  ipcMain.handle(IPC.step, () => live().step());
  ipcMain.handle(IPC.intervene, (_e, req: InterveneRequest) => live().intervene(req));
  ipcMain.handle(IPC.answer, (_e, req: AnswerRequest) => live().answer(req));
  ipcMain.handle(IPC.skipQuestion, (_e, req: SkipRequest) => live().skipQuestion(req));
  ipcMain.handle(IPC.askEmotion, (_e, req: AskEmotionRequest) => live().askEmotion(req));
  ipcMain.handle(IPC.feedback, (_e, req: FeedbackRequest) => live().feedback(req));
  ipcMain.handle(IPC.setPaused, (_e, paused: boolean) => live().setPaused(paused));
  ipcMain.handle(IPC.setReflecting, (_e, open: boolean) => live().setReflecting(open));
  ipcMain.handle(IPC.saveReflection, (_e, r: Reflection) => live().saveReflection(r));
  ipcMain.handle(IPC.endSession, () => live().endSession());
  ipcMain.handle(IPC.closeSafety, () => live().closeSafety());
  ipcMain.handle(IPC.exportLog, () => live().exportLog());
}

function createWindow(): void {
  // The smoke test window never takes keyboard focus, so typing elsewhere cannot press its buttons.
  const smoke = !!process.env.OUTSIDE_IN_SMOKE;
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    title: 'Outside In',
    show: !smoke,
    focusable: !smoke,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // preload is bundled as CommonJS by electron-vite
      // The smoke window may sit behind other windows; keep it rendering so checks and screenshots are current.
      backgroundThrottling: !smoke,
    },
  });
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else win.loadFile(join(__dirname, '../renderer/index.html'));
  if (smoke) {
    win.showInactive();
    smokeCheck(win);
  }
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
