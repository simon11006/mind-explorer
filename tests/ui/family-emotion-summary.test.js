import { describe, it, expect } from 'vitest';
import { computeFamilyEmotionGroups } from '../../src/ui/teacher-today/family-emotion-summary.js';

describe('computeFamilyEmotionGroups', () => {
  it('감정명별 emotionGroups를 가족별로 묶고 FAMILY_ORDER 순으로 정렬한다', () => {
    const emotionGroups = {
      '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }],
      '행복해': [{ studentNumber: 2, studentName: '나', emotion: '행복해', intensity: 4 }],
    };
    const groups = computeFamilyEmotionGroups(emotionGroups);
    expect(groups.map((g) => g.family)).toEqual(['joy', 'sad']);
    expect(groups[0].count).toBe(1);
    expect(groups[0].records[0].studentName).toBe('나');
  });

  it('같은 가족의 여러 감정을 하나의 버킷으로 합친다', () => {
    const emotionGroups = {
      '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }],
      '외로워': [{ studentNumber: 2, studentName: '나', emotion: '외로워', intensity: 5 }],
    };
    const groups = computeFamilyEmotionGroups(emotionGroups);
    expect(groups).toHaveLength(1);
    expect(groups[0].family).toBe('sad');
    expect(groups[0].count).toBe(2);
  });

  it('빈 가족은 결과에서 생략한다', () => {
    expect(computeFamilyEmotionGroups({})).toEqual([]);
  });

  it('emotion-grid의 가족 제목/이모지/색 메타데이터를 그대로 담는다', () => {
    const groups = computeFamilyEmotionGroups({
      '행복해': [{ studentNumber: 1, studentName: '가', emotion: '행복해', intensity: 5 }],
    });
    expect(groups[0].title).toBe('기쁘고 신나는 마음');
    expect(groups[0].emoji).toBe('😊');
    expect(groups[0].color).toBe('#F59E0B');
  });

  it('emotionGroups가 없으면 빈 배열을 반환한다', () => {
    expect(computeFamilyEmotionGroups(undefined)).toEqual([]);
  });
});
