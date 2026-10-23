import type { EmotionDefinition } from '@shared/emotion-definitions';

/** Paths of every non null claim in a definition, e.g. "fear.appraisal.certainty". */
export function definitionItems(def: EmotionDefinition): string[] {
  const out: string[] = [];
  const walk = (path: string, node: unknown) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return;
    const n = node as Record<string, unknown>;
    if ('tier' in n && 'sources' in n) return void out.push(path);
    for (const [k, v] of Object.entries(n)) walk(`${path}.${k}`, v);
  };
  walk(def.id, def);
  return out;
}
