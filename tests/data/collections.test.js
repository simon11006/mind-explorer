import { describe, it, expect } from 'vitest';
import { testCollections, getCollection } from '../../src/data/collections.js';

// Firestore Timestamp 흉내
const ts = (y, mZeroBased, d) => ({ toDate: () => new Date(y, mZeroBased, d) });

describe('testCollections (검사별 스키마 어댑터 — gtFetch*에서 검증된 사실 고정)', () => {
  it('검사 등록 id/collection이 코드에서 확인된 값과 일치한다', () => {
    const byId = Object.fromEntries(testCollections.map(c => [c.id, c.collection]));
    expect(byId).toEqual({
      emotion: 'emotions',
      sct: 'sct_tests',
      htp: 'htp_tests',
      pitr: 'pitr_tests',
      personality: 'personalityResults',
      relationship: 'relationshipResults',
      worry: 'worryPosts',
      kfd: 'kfd_tests',
    });
  });

  it('getCollection은 id로 어댑터를 찾는다 (없으면 undefined)', () => {
    expect(getCollection('sct').collection).toBe('sct_tests');
    expect(getCollection('없는검사')).toBeUndefined();
  });

  describe('getSchool — 학교 필드 위치 차이 흡수', () => {
    it('emotion/relationship/worry: 최상위 school', () => {
      for (const id of ['emotion', 'relationship', 'worry']) {
        expect(getCollection(id).getSchool({ school: 'S초' })).toBe('S초');
      }
    });
    it('sct/htp/pitr: student.school', () => {
      for (const id of ['sct', 'htp', 'pitr']) {
        expect(getCollection(id).getSchool({ student: { school: 'S초' } })).toBe('S초');
        expect(getCollection(id).getSchool({})).toBeUndefined();
      }
    });
    it('personality: school 우선, 없으면 student.school (gtFetchPersonalityTests의 OR 조건)', () => {
      const p = getCollection('personality');
      expect(p.getSchool({ school: 'A초' })).toBe('A초');
      expect(p.getSchool({ student: { school: 'B초' } })).toBe('B초');
      expect(p.getSchool({})).toBeUndefined();
    });
  });

  describe('getYMD — 날짜 필드/형식 차이 흡수 (YYYY-MM-DD 또는 빈문자열)', () => {
    it('emotion: date 문자열 그대로', () => {
      expect(getCollection('emotion').getYMD({ date: '2026-03-15' })).toBe('2026-03-15');
      expect(getCollection('emotion').getYMD({})).toBe('');
    });
    it('sct/htp/pitr: date 우선, 없으면 createdAt — Timestamp는 YMD로, 문자열은 그대로', () => {
      for (const id of ['sct', 'htp', 'pitr']) {
        const g = getCollection(id).getYMD;
        expect(g({ date: '2026-03-15' })).toBe('2026-03-15');
        expect(g({ createdAt: ts(2026, 2, 5) })).toBe('2026-03-05');
        expect(g({ date: ts(2026, 11, 9) })).toBe('2026-12-09');
        expect(g({})).toBe('');
      }
    });
    it('personality: 날짜는 timestamp(ISO 문자열)에 저장됨(저장 코드 확인) → 앞 10글자 YMD', () => {
      const g = getCollection('personality');
      expect(g.getYMD({ timestamp: '2026-03-15T09:30:00.000Z' })).toBe('2026-03-15');
      expect(g.getYM({ timestamp: '2026-03-15T09:30:00.000Z' })).toBe('2026-03');
      // date/createdAt이 있으면 우선(과거 호환)
      expect(g.getYMD({ date: '2026-04-01', timestamp: '2026-03-15T09:30:00.000Z' })).toBe('2026-04-01');
      expect(g.getYMD({})).toBe('');
    });
    it('worry: createdAt(Timestamp→YMD/문자열) 우선, 없으면 date (gtFetchWorries의 분기 순서)', () => {
      const g = getCollection('worry').getYMD;
      expect(g({ createdAt: ts(2026, 2, 5) })).toBe('2026-03-05');
      expect(g({ createdAt: '2026-03-15' })).toBe('2026-03-15');
      expect(g({ date: '2026-04-01' })).toBe('2026-04-01');
      expect(g({})).toBe('');
    });
    it('relationship: month(YYYY-MM) 기반 → getYM 제공, getYMD는 빈문자열(일 단위 날짜 없음)', () => {
      const r = getCollection('relationship');
      expect(r.getYM({ month: '2026-03' })).toBe('2026-03');
      expect(r.getYM({})).toBe('');
      expect(r.getYMD({ month: '2026-03' })).toBe('');
    });
  });

  it('모든 어댑터의 getYM은 getYMD의 앞 7글자와 일치한다(relationship 제외 — month 필드 직접 사용)', () => {
    for (const c of testCollections) {
      if (c.id === 'relationship') continue;
      expect(c.getYM({ date: '2026-03-15' })).toBe(c.getYMD({ date: '2026-03-15' }).substring(0, 7));
    }
  });
});
