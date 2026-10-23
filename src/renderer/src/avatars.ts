/** Designer's avatar SVGs (assets/) and color tokens (design/design-system.css), keyed by emotion. */
import type { EmotionId } from '@shared/emotion-definitions';
import joy from '../../../assets/joy.svg';
import sadness from '../../../assets/sadness.svg';
import fear from '../../../assets/fear.svg';
import disgust from '../../../assets/disgust.svg';
import anger from '../../../assets/anger.svg';

export const AVATARS: Record<EmotionId, string> = { joy, sadness, fear, disgust, anger };

export const colorToken = (id: EmotionId) => `var(--color-${id})`;
