import { describe, it, expect } from 'vitest';
import {
  getNameByNumber, replaceOOOInText, replaceOOOWithRealNames,
} from '../../src/data/relationship-name-replace.js';

const classmates = [
  { studentNumber: 3, name: '민수' },
  { studentNumber: 7, name: '지은' },
];

describe('getNameByNumber', () => {
  it('finds a classmate name by student number', () => {
    expect(getNameByNumber(7, classmates)).toBe('지은');
  });

  it('falls back to "N번" when no classmate matches', () => {
    expect(getNameByNumber(99, classmates)).toBe('99번');
  });
});

describe('replaceOOOInText', () => {
  it('returns falsy/non-string input unchanged', () => {
    expect(replaceOOOInText('', 7, classmates, '나')).toBe('');
    expect(replaceOOOInText(null, 7, classmates, '나')).toBeNull();
  });

  it('replaces "OOO(N번 ...)" patterns with the matching classmate name', () => {
    const result = replaceOOOInText('OOO(7번 학생)와 이야기해보세요.', 7, classmates, '나');
    expect(result).toContain('지은');
  });

  it('replaces a single OOO referring to the target friend (with 에게/한테/와/과)', () => {
    const result = replaceOOOInText('OOO에게 인사해보세요', 7, classmates, '나');
    expect(result).toContain('지은');
  });

  it('replaces a single OOO referring to the current student (no relational particle)', () => {
    const result = replaceOOOInText('OOO는 친절합니다', 7, classmates, '나자신');
    expect(result).toContain('나자신');
  });

  it('replaces two OOOs as [currentUser, targetFriend] in order', () => {
    const result = replaceOOOInText('OOO와 OOO는 친구입니다', 7, classmates, '나자신');
    expect(result).toContain('나자신');
    expect(result).toContain('지은');
  });

  it('replaces 3+ OOOs alternating current user / target friend', () => {
    const result = replaceOOOInText('OOO OOO OOO OOO', 7, classmates, '나자신');
    expect(result).toBe('나자신 지은 나자신 지은');
  });

  it('falls through to the target-name catch-all only when no sentence-level rule already replaced it', () => {
    // A lone "OOO" with no relational particle is treated as referring to the current
    // student by the sentence-level rule, so the final catch-all never sees a leftover OOO.
    expect(replaceOOOInText('OOO', 7, classmates, '나자신')).toBe('나자신');
    // No sentence splitting happens for text with no '.', '!', or '?' -- still hits the
    // same sentence-level branch since split() on no-delimiter text yields one "sentence".
    expect(replaceOOOInText('OOO에게', 7, classmates, '나자신')).toBe('지은에게');
  });
});

describe('replaceOOOWithRealNames', () => {
  it('returns falsy input unchanged', () => {
    expect(replaceOOOWithRealNames(null, classmates, '나')).toBeNull();
  });

  it('replaces OOO in the "new" recommendations array reason/approachTips fields', () => {
    const recommendations = {
      new: [
        { studentNumber: 7, reason: 'OOO에게 다가가보세요', approachTips: ['OOO와 놀아보세요'] },
      ],
    };
    const result = replaceOOOWithRealNames(recommendations, classmates, '나자신');
    expect(result.new[0].reason).toContain('지은');
    expect(result.new[0].approachTips[0]).toContain('지은');
  });

  it('ignores the disabled "existing" array branch (dead code preserved as-is)', () => {
    const recommendations = {
      existing: [{ studentNumber: 7, reason: 'OOO에게 다가가보세요' }],
    };
    const result = replaceOOOWithRealNames(recommendations, classmates, '나자신');
    expect(result.existing[0].reason).toBe('OOO에게 다가가보세요');
  });
});
