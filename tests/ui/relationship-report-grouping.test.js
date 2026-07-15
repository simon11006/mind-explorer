import { describe, expect, it } from 'vitest';
import { groupIncomingByStudent, categoryTagColor } from '../../src/ui/teacher-relationship/relationshipReportGrouping.js';

describe('groupIncomingByStudent', () => {
  it('groups repeated entries for the same student into one entry with a category list', () => {
    const incoming = [
      { fromName: '장이수', category: '신뢰' },
      { fromName: '장이수', category: '놀이' },
      { fromName: '윤하', category: '학업' },
    ];
    const result = groupIncomingByStudent(incoming);
    const jangIsu = result.find((r) => r.name === '장이수');
    expect(jangIsu.categories).toEqual([{ category: '신뢰', count: 1 }, { category: '놀이', count: 1 }]);
    expect(jangIsu.count).toBe(2);
  });

  it('collapses repeated selections of the same category into one entry with a count', () => {
    const incoming = [
      { fromName: '이효준', category: '리더십' },
      { fromName: '이효준', category: '리더십' },
      { fromName: '이효준', category: '리더십' },
      { fromName: '이효준', category: '놀이' },
    ];
    const result = groupIncomingByStudent(incoming);
    const leeHyojun = result.find((r) => r.name === '이효준');
    expect(leeHyojun.categories).toEqual([{ category: '리더십', count: 3 }, { category: '놀이', count: 1 }]);
    expect(leeHyojun.count).toBe(4);
  });

  it('sorts by selection count descending', () => {
    const incoming = [
      { fromName: '윤하', category: '학업' },
      { fromName: '장이수', category: '신뢰' },
      { fromName: '장이수', category: '놀이' },
      { fromName: '장이수', category: '지지' },
    ];
    const result = groupIncomingByStudent(incoming);
    expect(result.map((r) => r.name)).toEqual(['장이수', '윤하']);
  });

  it('returns an empty array for empty input', () => {
    expect(groupIncomingByStudent([])).toEqual([]);
    expect(groupIncomingByStudent(undefined)).toEqual([]);
  });
});

describe('categoryTagColor', () => {
  it('returns a distinct color for each known Korean category label', () => {
    const labels = ['신뢰', '학업', '리더십', '지지', '놀이'];
    const colors = labels.map((l) => categoryTagColor(l));
    colors.forEach((c) => {
      expect(c.bg).toBeTruthy();
      expect(c.text).toBeTruthy();
    });
    const uniqueBgs = new Set(colors.map((c) => c.bg));
    expect(uniqueBgs.size).toBe(labels.length);
  });

  it('returns a neutral fallback color for an unknown label', () => {
    const color = categoryTagColor('알수없음');
    expect(color.bg).toBeTruthy();
    expect(color.text).toBeTruthy();
  });
});
