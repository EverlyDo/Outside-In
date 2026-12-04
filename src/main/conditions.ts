import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EMOTION_IDS, type EmotionId } from '@shared/emotion-definitions';
import { DEFAULT_CONDITIONS, type Conditions } from '@shared/state';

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
  const raw = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  const { migrated, legacyKeys } = migrateLegacyConditions(raw);
  if (legacyKeys.length > 0) {
    // A file from the staged-rounds version (before spec v2). Keep a copy, then rewrite it in the new format.
    const backup = join(dirname(file), 'conditions.v1-backup.json');
    copyFileSync(file, backup);
    const c = parseConditions(migrated, file);
    writeFileSync(file, JSON.stringify(c, null, 2) + '\n');
    console.warn(`[outside-in] ${file}: migrated from the previous version (dropped ${legacyKeys.join(', ')}); original saved as ${backup}`);
    return c;
  }
  return parseConditions(raw, file);
}

/** Fields of the previous (staged-rounds) conditions format. They have no meaning in spec v2. */
export const LEGACY_CONDITION_KEYS = ['definitionVersion', 'personalizationEnabled', 'maxRounds', 'autoAdvance', 'showEvidenceChips', 'fixedNeutralSceneId'];

/** Drop the previous version's fields; every other field is kept for strict validation. */
export function migrateLegacyConditions(raw: Record<string, unknown>): { migrated: Record<string, unknown>; legacyKeys: string[] } {
  const legacyKeys = Object.keys(raw).filter((k) => LEGACY_CONDITION_KEYS.includes(k));
  const migrated = Object.fromEntries(Object.entries(raw).filter(([k]) => !LEGACY_CONDITION_KEYS.includes(k)));
  return { migrated, legacyKeys };
}

const COUNTS = ['maxInitialActive', 'maxActive', 'firstQuestionAfter', 'maxAgentTurnsWithoutUser', 'suggestReflectionAfter', 'maxConsecutiveTurns'] as const;

export function parseConditions(raw: Record<string, unknown>, source = 'conditions'): Conditions {
  const c: Conditions = { ...DEFAULT_CONDITIONS, allowedEmotions: [...DEFAULT_CONDITIONS.allowedEmotions] };
  const fail = (msg: string): never => {
    throw new Error(`${source}: ${msg}`);
  };
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'allowedEmotions') {
      if (!Array.isArray(v) || v.length === 0 || v.some((e) => !EMOTION_IDS.includes(e))) fail(`allowedEmotions must list one or more of ${EMOTION_IDS.join(', ')}`);
      c.allowedEmotions = v as EmotionId[];
    } else if ((COUNTS as readonly string[]).includes(k)) {
      if (!Number.isInteger(v) || (v as number) < 1) fail(`${k} must be a whole number of at least 1`);
      c[k as (typeof COUNTS)[number]] = v as number;
    } else {
      fail(`unknown condition "${k}"`);
    }
  }
  if (c.maxInitialActive > 3) fail('maxInitialActive must be at most 3 (spec: 1 to 3 emotions start the conversation)');
  if (c.maxActive < c.maxInitialActive) fail('maxActive must be at least maxInitialActive');
  return c;
}
