/** Designer's avatar SVGs (assets/) and color tokens (design/design-system.css), keyed by emotion. */
import type { EmotionId } from "@shared/emotion-definitions";
import joy from "../../../assets/joy.svg";
import sadness from "../../../assets/sadness.svg";
import fear from "../../../assets/fear.svg";
import disgust from "../../../assets/disgust.svg";
import anger from "../../../assets/anger.svg";

export const AVATARS: Record<EmotionId, string> = {
  joy,
  sadness,
  fear,
  disgust,
  anger,
};

/** Every assets/userN.svg, in number order: adding user7.svg makes it selectable with no code change. */
const userFiles = import.meta.glob<string>("../../../assets/user*.svg", { eager: true, import: "default" });
const userNumber = (path: string) => Number(path.match(/user(\d+)\.svg$/)?.[1]);

export const USER_AVATARS: Record<string, string> = Object.fromEntries(
  Object.keys(userFiles)
    .sort((a, b) => userNumber(a) - userNumber(b))
    .map((path) => [`user${userNumber(path)}`, userFiles[path]]),
);

export const colorToken = (id: EmotionId) => `var(--color-${id})`;

/** Same values as the --color-* tokens, for the Pixi canvas. */
export const EMOTION_HEX: Record<EmotionId, number> = {
  joy: 0xffca04,
  sadness: 0x2c5cc2,
  fear: 0x824cae,
  disgust: 0x4b8f33,
  anger: 0xe22417,
};
