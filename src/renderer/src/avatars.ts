/** Designer's avatar SVGs (assets/) and color tokens (design/design-system.css), keyed by emotion. */
import type { EmotionId } from '@shared/emotion-definitions';
import joy from '../../../assets/joy.svg';
import sadness from '../../../assets/sadness.svg';
import fear from '../../../assets/fear.svg';
import disgust from '../../../assets/disgust.svg';
import anger from '../../../assets/anger.svg';

import user1 from '../../../assets/user1.svg';
import user2 from '../../../assets/user2.svg';
import user3 from '../../../assets/user3.svg';
import user4 from '../../../assets/user4.svg';

export const AVATARS: Record<EmotionId, string> = { joy, sadness, fear, disgust, anger };

export const USER_AVATARS: Record<string, string> = { user1, user2, user3, user4 };

export const colorToken = (id: EmotionId) => `var(--color-${id})`;
