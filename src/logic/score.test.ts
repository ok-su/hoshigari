import { describe, expect, it } from 'vitest';
import { scoreFor } from './score';

describe('scoreFor', () => {
  it('消した数の 2 乗が得点になる', () => {
    expect(scoreFor(3)).toBe(9);
    expect(scoreFor(4)).toBe(16);
  });
});
