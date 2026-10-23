import { writeSync } from 'node:fs';
import { join } from 'node:path';
import { app, BrowserWindow, ipcMain } from 'electron';
import { assertNoWeakClaims, DEFINITION_VERSION, DEFINITIONS_V1 } from '@shared/emotion-definitions';
import { IPC, type AppInfo, type TextCheckPoint, type TextCheckResult } from '@shared/ipc';

// Startup invariant: the fixed definition layer must hold no weak claims.
const weakClaims = assertNoWeakClaims();
if (weakClaims.length > 0) {
  console.error('[outside-in] assertNoWeakClaims failed:', weakClaims);
  app.exit(1);
}

function registerIpc(): void {
  ipcMain.handle(IPC.getAppInfo, (): AppInfo => ({
    definitionVersion: DEFINITION_VERSION,
    weakClaims,
    platform: process.platform,
  }));
  ipcMain.handle(IPC.getDefinitions, () => DEFINITIONS_V1);
  // Crisis check hook. Detection method is an open decision; stub never flags.
  ipcMain.handle(IPC.checkText, (_e, _point: TextCheckPoint, _text: string): TextCheckResult => ({
    crisis: false,
    detector: 'stub',
  }));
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
  if (process.env.OUTSIDE_IN_SMOKE) smokeCheck(win);
}

/** `npm run smoke`: open the window, confirm the stubs mounted, print the result and quit. */
function smokeCheck(win: BrowserWindow): void {
  let errors = 0;
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) errors++, writeSync(2, `[renderer] ${message}\n`);
  });
  win.webContents.once('did-finish-load', async () => {
    await new Promise((r) => setTimeout(r, 1500));
    const list = `[...document.querySelectorAll('[data-component]')].map((n) => n.dataset.component)`;
    const onboarding: string[] = await win.webContents.executeJavaScript(list);
    const avatars: number = await win.webContents.executeJavaScript(
      `[...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth > 0).length`,
    );
    const cssLoaded: boolean = await win.webContents.executeJavaScript(
      `getComputedStyle(document.documentElement).getPropertyValue('--color-joy').trim() !== ''`,
    );
    // Go past onboarding, open the researcher panel, to mount the main screen stubs.
    await win.webContents.executeJavaScript(`document.querySelector('[data-component=OnboardingFlow] button').click()`);
    await new Promise((r) => setTimeout(r, 1000));
    const main: string[] = await win.webContents.executeJavaScript(list);
    await win.webContents.executeJavaScript(`document.querySelector('[data-component=ResearcherPanel] button').click()`);
    await new Promise((r) => setTimeout(r, 500));
    const found = [...new Set([...onboarding, ...main, ...(await win.webContents.executeJavaScript(list))])];
    // Synchronous write: app.exit() can drop buffered console output.
    writeSync(1, `[smoke] window open, weakClaims=${weakClaims.length}, components=${found.join(',')}, avatars=${avatars}, designCss=${cssLoaded}, rendererErrors=${errors}\n`);
    app.exit(found.length > 0 && errors === 0 ? 0 : 1);
  });
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
