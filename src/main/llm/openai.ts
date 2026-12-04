import OpenAI from 'openai';
import { EMOTION_IDS } from '@shared/emotion-definitions';
import {
  directorUserText,
  speakUserText,
  type DirectorDecision,
  type DirectorRequest,
  type Provider,
  type SpeakRequest,
  type SpeakResult,
} from './provider';

export const OPENAI_MODEL = 'gpt-4o-mini';

const strings = { type: 'array', items: { type: 'string' } } as const;

const DIRECTOR_SCHEMA = {
  type: 'object',
  properties: {
    activeEmotions: { type: 'array', items: { type: 'string', enum: [...EMOTION_IDS] } },
    speaker: { type: 'string', enum: [...EMOTION_IDS] },
    target: { type: 'string', enum: ['user', 'all', ...EMOTION_IDS] },
    action: { type: 'string', enum: ['share', 'respond', 'ask', 'pause'] },
    intent: { type: 'string' },
    awaitUserResponse: { type: 'boolean' },
    endorsed: strings,
    rejected: strings,
    openQuestions: strings,
    resolvedQuestions: strings,
    suggestReflection: { type: 'boolean' },
    reason: { type: 'string' },
  },
  required: [
    'activeEmotions',
    'speaker',
    'target',
    'action',
    'intent',
    'awaitUserResponse',
    'endorsed',
    'rejected',
    'openQuestions',
    'resolvedQuestions',
    'suggestReflection',
    'reason',
  ],
  additionalProperties: false,
};

const LINE_SCHEMA = {
  type: 'object',
  properties: { message: { type: 'string' } },
  required: ['message'],
  additionalProperties: false,
};

/** Reads OPENAI_API_KEY in main; the key is never sent to the renderer. */
export class OpenAIProvider implements Provider {
  readonly name = 'openai';
  readonly model: string;
  private readonly client: OpenAI;

  constructor(apiKey: string, model = process.env.OUTSIDE_IN_MODEL || OPENAI_MODEL) {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async direct(req: DirectorRequest): Promise<DirectorDecision> {
    return this.json<DirectorDecision>('director_decision', DIRECTOR_SCHEMA, req.systemPrompt, directorUserText(req), 600, 0.4);
  }

  async speak(req: SpeakRequest): Promise<SpeakResult> {
    const out = await this.json<{ message: string }>('emotion_line', LINE_SCHEMA, req.systemPrompt, speakUserText(req), 200, 0.8);
    const text = out.message?.trim();
    if (!text) throw new Error('OpenAI returned an empty line');
    return { text };
  }

  private async json<T>(name: string, schema: object, system: string, user: string, maxTokens: number, temperature: number): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: maxTokens,
      temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_schema', json_schema: { name, strict: true, schema: schema as Record<string, unknown> } },
    });
    const choice = response.choices[0];
    if (!choice) throw new Error('OpenAI returned no choices');
    if (choice.message.refusal) throw new Error(`OpenAI refused the request: ${choice.message.refusal}`);
    const content = choice.message.content;
    if (!content) throw new Error('OpenAI returned an empty response');
    return JSON.parse(content) as T;
  }
}
