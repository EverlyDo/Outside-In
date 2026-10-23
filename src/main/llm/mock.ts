import type { EmotionId } from '@shared/emotion-definitions';
import type { Provider, ReactionRequest, ReactionResult } from './provider';

/**
 * Deterministic offline provider for dev and tests. Same input, same line.
 * Lines turn one cited definition item into conversational placeholder dialogue.
 */
export class MockProvider implements Provider {
  readonly name = 'mock';
  readonly model = 'mock-1';

  async react(req: ReactionRequest): Promise<ReactionResult> {
    const seed = [...(req.eventText + (req.replyTo?.text ?? '') + (req.userLine ?? ''))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const reaction = CONVERSATIONAL_REACTIONS[req.emotionId];
    const item = req.allowedItems.includes(reaction.definitionItem)
      ? reaction.definitionItem
      : (req.allowedItems[0] ?? null);
    const lines = item === reaction.definitionItem
      ? reaction.lines
      : ['This is how I am seeing it right now.'];
    const line = lines[seed % lines.length];

    if (req.replyTo) return { text: `I hear you, ${req.replyTo.speaker}. ${line}`, definitionItem: item };
    if (req.userLine) return { text: `About what you said: ${line}`, definitionItem: item };
    return { text: line, definitionItem: item };
  }
}

const CONVERSATIONAL_REACTIONS: Record<EmotionId, { definitionItem: string; lines: string[] }> = {
  joy: {
    definitionItem: 'joy.function',
    lines: [
      'I want to hold onto what still feels good here.',
      'Maybe there is something in this moment worth appreciating.',
      'I can still see a little brightness in this.'
    ]
  },
  sadness: {
    definitionItem: 'sadness.identity.familyTheme',
    lines: [
      'This feels like something important was lost.',
      'I keep noticing what did not work out here.',
      'There is a real sense of loss in this for me.'
    ]
  },
  fear: {
    definitionItem: 'fear.appraisal.certainty',
    lines: [
      'I am not sure what happens next, and that worries me.',
      'There are too many unknowns here for me to relax.',
      'I keep wondering what could go wrong next.'
    ]
  },
  disgust: {
    definitionItem: 'disgust.identity.familyTheme',
    lines: [
      'Something about this feels deeply off to me.',
      'I want some distance from what happened here.',
      'This crosses a line for me.'
    ]
  },
  anger: {
    definitionItem: 'anger.appraisal.attribution',
    lines: [
      'It feels like someone caused this, and that is not okay.',
      'I keep coming back to who is responsible for this.',
      'Someone should have handled this differently.'
    ]
  }
};
