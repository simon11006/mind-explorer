import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  todayKeyKST, toKSTDateKey, shiftDateKey, formatDateKoreanWithDay, dayWordFor,
} from '../../src/ui/teacher-today/date-keys.js';

// 실제 사용 환경(한국, UTC+9)과 같은 시간대에서 돌려야 옛 버그가 재현된다.
const originalTZ = process.env.TZ;
beforeAll(() => { process.env.TZ = 'Asia/Seoul'; });
afterAll(() => { process.env.TZ = originalTZ; });

describe('shiftDateKey', () => {
  it('다음 날로 정확히 하루 이동한다 (옛 코드는 한국 시간대에서 제자리였다)', () => {
    expect(shiftDateKey('2026-09-26', 1)).toBe('2026-09-27');
  });

  it('이전 날로 정확히 하루 이동한다 (옛 코드는 이틀씩 건너뛰었다)', () => {
    expect(shiftDateKey('2026-09-30', -1)).toBe('2026-09-29');
  });

  it('연속으로 옮겨도 모든 날짜를 빠짐없이 지난다', () => {
    const visited = [];
    let key = '2026-09-30';
    for (let i = 0; i < 5; i++) { key = shiftDateKey(key, -1); visited.push(key); }
    expect(visited).toEqual(['2026-09-29', '2026-09-28', '2026-09-27', '2026-09-26', '2026-09-25']);
  });

  it('월·연 경계와 윤년을 넘는다', () => {
    expect(shiftDateKey('2026-09-30', 1)).toBe('2026-10-01');
    expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDateKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDateKey('2027-02-28', 1)).toBe('2027-03-01');
  });
});

describe('todayKeyKST / toKSTDateKey', () => {
  it('UTC로는 전날이어도 한국 날짜를 돌려준다', () => {
    // 2026-09-30 00:30 KST = 2026-09-29 15:30 UTC
    const kstMidnightish = new Date('2026-09-29T15:30:00Z');
    expect(todayKeyKST(kstMidnightish)).toBe('2026-09-30');
  });

  it('한국 새벽에 들어온 상담 신청을 전날로 분류하지 않는다', () => {
    // 옛 코드는 toISOString()(UTC)로 잘라 '2026-09-29'가 됐다
    const firestoreLike = { toDate: () => new Date('2026-09-29T20:00:00Z') }; // 9/30 05:00 KST
    expect(toKSTDateKey(firestoreLike)).toBe('2026-09-30');
  });

  it('잘못된 값이면 빈 문자열', () => {
    expect(toKSTDateKey('not-a-date')).toBe('');
  });
});

describe('표시 문구', () => {
  it('요일을 붙인 한국어 날짜', () => {
    expect(formatDateKoreanWithDay('2026-09-28')).toBe('9월 28일 (월)');
    expect(formatDateKoreanWithDay('2026-09-30')).toBe('9월 30일 (수)');
  });

  it('오늘이면 "오늘", 아니면 날짜로 섹션 제목을 만든다', () => {
    expect(dayWordFor('2026-09-30', '2026-09-30')).toBe('오늘');
    expect(dayWordFor('2026-09-28', '2026-09-30')).toBe('9월 28일');
  });
});
