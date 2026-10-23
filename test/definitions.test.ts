import { describe, expect, it } from 'vitest';
import { assertNoWeakClaims, DEFINITION_VERSION } from '@shared/emotion-definitions';

describe('emotion definitions', () => {
  it('has no weak claims', () => {
    expect(assertNoWeakClaims()).toEqual([]);
  });
  it('is the pinned version', () => {
    expect(DEFINITION_VERSION).toBe('1.2.0');
  });
});
