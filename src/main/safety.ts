import type { TextCheckPoint, TextCheckResult } from '@shared/ipc';

/**
 * Crisis check hook, run at every text in/out point before text is saved or shown.
 * The detection method is an open decision. Until then this stub flags only the literal
 * test marker below, so the safety path can be exercised. It is NOT a real detector.
 */
export const CRISIS_TEST_MARKER = '#crisis-test';

export function checkText(_point: TextCheckPoint, text: string): TextCheckResult {
  return { crisis: text.includes(CRISIS_TEST_MARKER), detector: 'stub' };
}
