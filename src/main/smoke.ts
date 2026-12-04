import { mkdirSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { app, type BrowserWindow } from 'electron';
import { CRISIS_TEST_MARKER } from './safety';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * `npm run smoke`: drive the real window through the spec §11 flow with the current provider
 * (cover → welcome → event → dialogue → question → Wait! → reflection → end), then the crisis path.
 * Prints one result line and quits (exit 1 on any failure).
 */
export function smokeCheck(win: BrowserWindow): void {
  let errors = 0;
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) errors++, writeSync(2, `[renderer] ${message}\n`);
  });
  const js = <T>(code: string): Promise<T> => win.webContents.executeJavaScript(code);
  const has = (sel: string) => js<boolean>(`!!document.querySelector(${JSON.stringify(sel)})`);
  const waitFor = async (sel: string, ms = 60000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await has(sel)) return true;
      await sleep(250);
    }
    return false;
  };

  const clickNow = (sel: string) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
  /** Wait for the element to be rendered, then click it. */
  const click = async (sel: string) => {
    if (!(await waitFor(sel, 10000))) throw new Error(`not found: ${sel}`);
    await clickNow(sel);
  };
  const type = (sel: string, text: string) =>
    js(`(() => {
      const ta = document.querySelector(${JSON.stringify(sel)});
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, ${JSON.stringify(text)});
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  /** OUTSIDE_IN_SCREENSHOTS=<dir> saves a PNG of each screen, for reviewing the design. */
  const shotDir = process.env.OUTSIDE_IN_SCREENSHOTS;
  const shot = async (name: string) => {
    if (!shotDir) return;
    mkdirSync(shotDir, { recursive: true });
    win.webContents.invalidate();
    await sleep(150);
    writeFileSync(join(shotDir, `${name}.png`), (await win.webContents.capturePage()).toPNG());
  };
  const lines = () => js<number>(`document.querySelectorAll('[data-component=ConversationHistory] .line').length`);
  win.webContents.once('did-finish-load', async () => {
    const report: Record<string, unknown> = {};
    try {
      const screenNow = () => js<string | null>(`document.querySelector('main[data-component], [data-component=ConversationScreen]')?.getAttribute('data-component') ?? null`);
      report.screenAtLoad = await screenNow();
      await sleep(1200);
      report.screenAfter1s = await screenNow();
      await shot('1-cover');
      await click('[data-component=CoverScreen] button');
      await sleep(300);
      await click('[data-component=WelcomeScreen] input[type=checkbox]'); // consent, so the log can be checked
      await shot('2-welcome');
      await click('button[data-action=start]');
      await sleep(300);
      await shot('3-event');
      await type('#event-text', 'I shared an idea during a meeting, and everyone went quiet. I think I ruined the atmosphere.');
      await click('button[data-action=enter]');
      await waitFor('button[data-action=start-listening]');
      await sleep(1500);
      await shot('3b-guide');
      await click('button[data-action=start-listening]');
      const question = await waitFor('[data-component=QuestionCard]', 90000);
      const beforeQuestion = await lines();
      await sleep(800);
      await shot('4-question');
      await type('[data-component=QuestionCard] textarea', 'I hoped someone would at least say something.');
      await click('button[data-action=reply]');
      await sleep(1500);
      await click('button[data-action=wait]');
      await sleep(300);
      await shot('5a-wait-open');
      await type('[data-component=ComposerCard] textarea', 'Actually, this was my first time speaking up in a meeting.');
      await click('[data-component=ComposerCard] button[data-action=send]');
      await sleep(5000);
      await shot('5-after-wait');
      await sleep(7000);
      const afterWait = await lines();
      // Ask an Emotion: pick Joy, ask, and Joy answers.
      await click('button[data-action=ask]');
      await sleep(300);
      await js(`document.querySelectorAll('[data-component=ComposerCard] .chip')[0].click()`);
      await sleep(200);
      await type('[data-component=ComposerCard] textarea', 'Joy, how do you see this situation?');
      await shot('5b-ask-open');
      await click('[data-component=ComposerCard] button[data-action=send]');
      const joyAnswered = await waitFor('[data-component=ConversationHistory] .line[data-speaker=joy]', 30000);
      report.joyAnswered = joyAnswered;
      await sleep(3500); // Joy walks down to stand beside the user
      await shot('5c-after-ask');
      await click('button[data-action=reflect]');
      await sleep(400);
      const reflection = await has('[data-component=ReflectionScreen]');
      await type('#rq-recognizedEmotions', 'Mostly worry.');
      await shot('6-reflection');
      await click('button[data-action=end]');
      await sleep(600);
      const ended = await has('[data-component=EndScreen]');
      await shot('7-end');
      // Read the consented session's log before the next (unconsented) session closes it.
      const info = await js<{ logPath: string | null; provider: string }>('window.outsideIn.getAppInfo()');
      const firstLog = info.logPath ? readFileSync(info.logPath, 'utf8') : '';
      // Crisis path from a fresh session.
      await click('button[data-action=restart]');
      await sleep(300);
      await click('button[data-action=start]');
      await sleep(300);
      await type('#event-text', `test ${CRISIS_TEST_MARKER}`);
      await click('button[data-action=enter]');
      await sleep(600);
      const safety = await has('[data-component=SafetyOverlay]');
      await click('[data-component=SafetyOverlay] button');
      await sleep(400);
      const types = firstLog.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).type as string);
      const count = (t: string) => types.filter((x) => x === t).length;
      Object.assign(report, {
        provider: info.provider,
        question,
        beforeQuestion,
        afterWait,
        reflection,
        ended,
        safety,
        log: info.logPath,
        agentTurns: count('agent_turn'),
        answers: count('user_answer'),
        interventions: count('user_intervention'),
        asks: count('ask_emotion'),
        rendererErrors: errors,
      });
      const pass = question && beforeQuestion >= 2 && afterWait > beforeQuestion + 1 && reflection && ended && safety && count('user_answer') === 1 && count('user_intervention') === 1 && count('ask_emotion') === 1 && report.joyAnswered === true && errors === 0;
      writeSync(1, `[smoke] ${pass ? 'PASS' : 'FAIL'} ${JSON.stringify(report)}\n`);
      app.exit(pass ? 0 : 1);
    } catch (err) {
      writeSync(1, `[smoke] FAIL ${String(err)} ${JSON.stringify(report)}\n`);
      app.exit(1);
    }
  });
}
