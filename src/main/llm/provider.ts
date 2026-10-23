/**
 * LLM provider seam. Lives in main: keys and models never reach the renderer.
 * A provider turns one fixed system prompt (buildSystemPrompt) plus one situation into one short line.
 */
import type { EmotionId } from '@shared/emotion-definitions';

export interface ReactionRequest {
  emotionId: EmotionId;
  /** Output of buildSystemPrompt(def, voice?), used as is. */
  systemPrompt: string;
  eventText: string;
  /** Set when this line responds to another emotion's line. */
  replyTo?: { speaker: string; text: string };
  /** Set when the user spoke to this emotion (ask one / speak to all). */
  userLine?: string;
  /** Definition item paths the line may cite, e.g. "fear.appraisal.certainty". */
  allowedItems: string[];
}

export interface ReactionResult {
  text: string;
  definitionItem: string | null;
}

export interface Provider {
  readonly name: string;
  readonly model: string;
  react(req: ReactionRequest): Promise<ReactionResult>;
}

/** The situation part of the request, shared by providers so the wording stays in one place. */
export function situationText(req: ReactionRequest): string {
  const L = [`The event the user wrote:\n"""${req.eventText}"""`];
  if (req.replyTo) L.push(`The ${req.replyTo.speaker} perspective just said: "${req.replyTo.text}"`);
  if (req.userLine) L.push(`The user says to you: "${req.userLine}"`);
  L.push('React in one or two short sentences, in your own voice.');
  L.push('Also name the one definition item your line draws on most.');
  return L.join('\n\n');
}
