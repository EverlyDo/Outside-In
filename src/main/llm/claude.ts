import Anthropic from '@anthropic-ai/sdk';
import { situationText, type Provider, type ReactionRequest, type ReactionResult } from './provider';

export const CLAUDE_MODEL = 'claude-opus-5-5';

/** Default provider. Reads ANTHROPIC_API_KEY in main; the key is never sent to the renderer. */
export class ClaudeProvider implements Provider {
  readonly name = 'claude';
  readonly model = CLAUDE_MODEL;
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async react(req: ReactionRequest): Promise<ReactionResult> {
    const response = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: 4000,
      system: req.systemPrompt,
      messages: [{ role: 'user', content: situationText(req) }],
      // Short reaction lines: low effort keeps them quick.
      output_config: {
        effort: 'low',
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            properties: { line: { type: 'string' }, item: { type: 'string', enum: req.allowedItems } },
            required: ['line', 'item'],
            additionalProperties: false,
          },
        },
      },
      // A declined request is re-run on Anthropic's recommended fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    if (response.stop_reason === 'refusal') throw new Error('model refused the request');
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    const parsed = JSON.parse(text) as { line: string; item: string };
    return {
      text: parsed.line.trim(),
      definitionItem: req.allowedItems.includes(parsed.item) ? parsed.item : null,
    };
  }
}
