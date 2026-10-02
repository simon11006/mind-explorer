import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

const { latestScoresByNumber, loadClassPersonalityScores } = await import('../../src/ui/teacher-relationships/class-personality.js');

// 모둠 궁합의 '성격 궁합'에 쓰는 학급 성격돋보기 점수 — 학생마다 가장 최근 검사만 쓴다.
describe('학급 성격돋보기 점수', () => {
  const docs = [
    { grade: '4', class: '1', studentNumber: 1, timestamp: '2026-03-12T00:00:00Z', scores: { extraversion: 2 } },
    { grade: '4', class: '1', studentNumber: 1, timestamp: '2026-09-30T00:00:00Z', scores: { extraversion: 4 } },
    { grade: 4, class: 1, studentNumber: '2', timestamp: '2026-09-03T00:00:00Z', scores: { extraversion: 3 } },
    { grade: '5', class: '1', studentNumber: 1, timestamp: '2026-09-30T00:00:00Z', scores: { extraversion: 5 } }, // 다른 학년
    { grade: '4', class: '1', studentNumber: 3, timestamp: '2026-09-30T00:00:00Z' }, // 점수 없음
  ];

  it('학생마다 최신 결과만, 같은 학년·반만 고른다(숫자/문자열 섞여 있어도)', () => {
    expect(latestScoresByNumber(docs, { grade: '4', class: '1' })).toEqual({
      1: { extraversion: 4 },
      2: { extraversion: 3 },
    });
  });

  it('학교 단위로 한 번만 조회한다. 학급 정보가 없으면 조회하지 않는다', async () => {
    const getDocs = vi.fn().mockResolvedValue({ forEach: (fn) => docs.forEach((d) => fn({ data: () => d })) });
    const deps = { db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs };
    const scores = await loadClassPersonalityScores({ school: '처인초', grade: '4', class: '1' }, deps);
    expect(Object.keys(scores)).toEqual(['1', '2']);
    expect(deps.where).toHaveBeenCalledWith('school', '==', '처인초');
    expect(getDocs).toHaveBeenCalledTimes(1);
    expect(await loadClassPersonalityScores(null, deps)).toEqual({});
    expect(getDocs).toHaveBeenCalledTimes(1);
  });
});
