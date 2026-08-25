import { describe, it, expect } from 'vitest';
import { firestoreToYM, firestoreToYMD, academicSemesterKey, currentYearMonth } from '../../src/data/dates.js';

// Firestore Timestamp 흉내: .toDate()가 JS Date를 반환
const ts = (y, mZeroBased, d) => ({ toDate: () => new Date(y, mZeroBased, d) });

describe('firestoreToYM (기존 gtGetMonthFromDate 동작 고정)', () => {
  it('falsy → 빈 문자열', () => {
    expect(firestoreToYM('')).toBe('');
    expect(firestoreToYM(null)).toBe('');
    expect(firestoreToYM(undefined)).toBe('');
  });
  it('문자열 → 앞 7글자(YYYY-MM)', () => {
    expect(firestoreToYM('2026-03-15')).toBe('2026-03');
    expect(firestoreToYM('2026-03')).toBe('2026-03');
  });
  it('Timestamp → YYYY-MM (월 1-base, zero-pad)', () => {
    expect(firestoreToYM(ts(2026, 2, 5))).toBe('2026-03');
    expect(firestoreToYM(ts(2026, 11, 31))).toBe('2026-12');
  });
  it('그 외(숫자 등) → 빈 문자열', () => {
    expect(firestoreToYM(123)).toBe('');
  });
});

describe('firestoreToYMD (인라인 YMD 포맷 고정)', () => {
  it('falsy → 빈 문자열', () => {
    expect(firestoreToYMD('')).toBe('');
    expect(firestoreToYMD(null)).toBe('');
  });
  it('문자열 → 그대로 반환(재포맷 안 함)', () => {
    expect(firestoreToYMD('2026-03-15')).toBe('2026-03-15');
    expect(firestoreToYMD('2026-3-1')).toBe('2026-3-1');
  });
  it('Timestamp → YYYY-MM-DD (zero-pad)', () => {
    expect(firestoreToYMD(ts(2026, 2, 5))).toBe('2026-03-05');
    expect(firestoreToYMD(ts(2026, 11, 9))).toBe('2026-12-09');
  });
  it('그 외 → 빈 문자열', () => {
    expect(firestoreToYMD(123)).toBe('');
  });
});

describe('academicSemesterKey (1학기 3~8월, 2학기 9~2월, 1·2월=직전 학년도 2학기)', () => {
  it('3~8월 → 그 해 1학기', () => {
    expect(academicSemesterKey(new Date(2026, 2, 1))).toBe('2026-1');  // 3월
    expect(academicSemesterKey(new Date(2026, 7, 31))).toBe('2026-1'); // 8월
  });
  it('9~12월 → 그 해 2학기', () => {
    expect(academicSemesterKey(new Date(2026, 8, 1))).toBe('2026-2');  // 9월
    expect(academicSemesterKey(new Date(2026, 11, 31))).toBe('2026-2');// 12월
  });
  it('1·2월 → 직전 학년도 2학기', () => {
    expect(academicSemesterKey(new Date(2027, 0, 15))).toBe('2026-2'); // 1월
    expect(academicSemesterKey(new Date(2027, 1, 28))).toBe('2026-2'); // 2월
  });
  it('잘못된 입력 → 빈 문자열', () => {
    expect(academicSemesterKey('nope')).toBe('');
  });
});

describe('currentYearMonth', () => {
  it('연-월(YYYY-MM)로 zero-pad 해 돌려준다', () => {
    expect(currentYearMonth(new Date(2026, 0, 5))).toBe('2026-01');
    expect(currentYearMonth(new Date(2026, 10, 20))).toBe('2026-11');
  });
  it('인자를 생략하면 지금 시각을 쓴다', () => {
    expect(currentYearMonth()).toBe(currentYearMonth(new Date()));
  });
});
