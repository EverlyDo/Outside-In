import { DEFINITIONS_V1 } from '@shared/emotion-definitions';
import type { Provider, ReactionRequest, ReactionResult } from './provider';

/**
 * Deterministic offline provider for dev and tests. Same input, same line.
 * Lines only restate the cited definition item, so the mock never adds claims.
 */
export class MockProvider implements Provider {
  readonly name = 'mock';
  readonly model = 'mock-1';

  async react(req: ReactionRequest): Promise<ReactionResult> {
    const def = DEFINITIONS_V1[req.emotionId];
    const seed = [...(req.eventText + (req.replyTo?.text ?? '') + (req.userLine ?? ''))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const item = req.allowedItems.length ? req.allowedItems[seed % req.allowedItems.length] : null;
    const value = item ? readItem(def, item) : def.function.value;
    const lead = req.replyTo ? `To ${req.replyTo.speaker}: ` : req.userLine ? 'You asked. ' : '';
    return { text: `${lead}[mock ${def.displayName}] ${value}`, definitionItem: item };
  }
}

/** Read the claim value at "emotion.layer.field" as text. */
function readItem(def: object, path: string): string {
  let node: unknown = def;
  for (const k of path.split('.').slice(1)) node = (node as Record<string, unknown>)?.[k];
  const value = (node as { value?: unknown })?.value;
  return Array.isArray(value) ? value.join(', ') : String(value);
}
