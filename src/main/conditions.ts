import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DEFINITION_VERSION, type EmotionId } from '@shared/emotion-definitions';
import { DEFAULT_CONDITIONS, type Conditions } from '@shared/state';

const EMOTIONS: EmotionId[] = ['joy', 'sadness', 'fear', 'disgust', 'anger'];
/** Definition versions this build can run. */
export const AVAILABLE_DEFINITION_VERSIONS = [DEFINITION_VERSION];

/**
 * Researcher conditions come from a JSON file (written with defaults if missing).
 * Unknown or mistyped fields are rejected rather than silently ignored.
 */
export function loadConditions(file: string): Conditions {
  if (!existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(DEFAULT_CONDITIONS, null, 2) + '\n');
    return { ...DEFAULT_CONDITIONS };
  }
  return parseConditions(JSON.parse(readFileSync(file, 'utf8')), file);
}

export function parseConditions(raw: Record<string, unknown>, source = 'conditions'): Conditions {
  const c: Conditions = { ...DEFAULT_CONDITIONS };
  const fail = (msg: string) => {
    throw new Error(`${source}: ${msg}`);
  };
  for (const [k, v] of Object.entries(raw)) {
    switch (k) {
      case 'definitionVersion':
        if (typeof v !== 'string' || !AVAILABLE_DEFINITION_VERSIONS.includes(v))
          fail(`definitionVersion must be one of ${AVAILABLE_DEFINITION_VERSIONS.join(', ')}`);
        c.definitionVersion = v as string;
        break;
      case 'personalizationEnabled':
      case 'autoAdvance':
      case 'showEvidenceChips':
        if (typeof v !== 'boolean') fail(`${k} must be true or false`);
        c[k] = v as boolean;
        break;
      case 'maxRounds':
        if (!Number.isInteger(v) || (v as number) < 1) fail('maxRounds must be a whole number of at least 1');
        c.maxRounds = v as number;
        break;
      case 'fixedNeutralSceneId':
        if (v !== null && typeof v !== 'string') fail('fixedNeutralSceneId must be a string or null');
        c.fixedNeutralSceneId = v as string | null;
        break;
      case 'allowedEmotions':
        if (!Array.isArray(v) || v.some((e) => !EMOTIONS.includes(e))) fail(`allowedEmotions must list only ${EMOTIONS.join(', ')}`);
        c.allowedEmotions = v as EmotionId[];
        break;
      default:
        fail(`unknown condition "${k}"`);
    }
  }
  return c;
}
