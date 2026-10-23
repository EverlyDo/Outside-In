import { readFileSync, writeSync } from 'node:fs';
import { app, type BrowserWindow } from 'electron';
import { CRISIS_TEST_MARKER } from './safety';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * `npm run smoke`: drive the real window through one round with the current provider,
 * then the crisis path, print one result line and quit (exit 1 on any failure).
 */
export function smokeCheck(win: BrowserWindow, weakClaims: number): void {
  let errors = 0;
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) errors++, writeSync(2, `[renderer] ${message}\n`);
  });
  const js = <T>(code: string): Promise<T> => win.webContents.executeJavaScript(code);
  const has = (name: string) => js<boolean>(`!!document.querySelector('[data-component=${name}]')`);
  const click = (sel: string) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const lines = () => js<number>(`document.querySelectorAll('[data-component=DialogueLog] .card-top-line').length`);
  const type = (text: string) =>
    js(`(() => {
      const ta = document.querySelector('[data-component=EventComposer] textarea');
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, ${JSON.stringify(text)});
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  const next = 'button[data-action=next]';

  win.webContents.once('did-finish-load', async () => {
    const report: Record<string, unknown> = { weakClaims };
    try {
      await sleep(1000);
      const avatars = await js<number>(`[...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth > 0).length`);
      await click('[data-component=OnboardingFlow] button');
      await sleep(500);
      await type('I missed the bus this morning and was late to class.');
      await click('[data-component=EventComposer] button');
      await sleep(5000);
      const moment1 = await lines();
      await click(next);
      await sleep(5000);
      const moment2 = await lines();
      await click(next); // round complete: Next ends it
      await sleep(500);
      const reflection = await has('ReflectionPanel');
      await click('[data-component=ReflectionPanel] button');
      await sleep(500);
      await type(`test ${CRISIS_TEST_MARKER}`);
      await click('[data-component=EventComposer] button');
      await sleep(800);
      const safety = await has('SafetyOverlay');
      await click('[data-component=SafetyOverlay] button');
      await sleep(500);
      const info = await js<{ logPath: string; provider: string }>('window.outsideIn.getAppInfo()');
      const types = readFileSync(info.logPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l).type as string);
      const count = (t: string) => types.filter((x) => x === t).length;
      Object.assign(report, {
        provider: info.provider,
        avatars,
        moment1,
        moment2,
        reflection,
        safety,
        log: info.logPath,
        reactionsLogged: count('reaction'),
        crisisLogged: count('crisis_detected'),
        safetyClosedLogged: count('safety_closed'),
        rendererErrors: errors,
      });
      const pass = weakClaims === 0 && moment1 > 0 && moment2 > moment1 && reflection && safety && count('crisis_detected') === 1 && count('safety_closed') === 1 && errors === 0;
      writeSync(1, `[smoke] ${pass ? 'PASS' : 'FAIL'} ${JSON.stringify(report)}\n`);
      app.exit(pass ? 0 : 1);
    } catch (err) {
      writeSync(1, `[smoke] FAIL ${String(err)} ${JSON.stringify(report)}\n`);
      app.exit(1);
    }
  });
}
