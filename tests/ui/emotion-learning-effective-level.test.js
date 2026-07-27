import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/app-classic.js', () => ({ AppState: { currentUser: null } }));
vi.mock('../../src/app/firebase.js', () => ({
  db: {}, doc: vi.fn(), collection: vi.fn(), query: vi.fn(), where: vi.fn(),
  getDoc: vi.fn(), getDocs: vi.fn(), setDoc: vi.fn(),
}));

import { buildStudentEmotionAccess } from '../../src/ui/emotion-learning/effective-level.js';
import { emotionsForLevel } from '../../src/data/emotion-catalog.js';

describe('student-specific emotion access', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the class level and carries only individually learned words', () => {
    const access = buildStudentEmotionAccess(1, 0, { '서운해': '2026-07-16' });
    expect(Number(access)).toBe(1);
    expect(access.learnedEmotionNames).toEqual(['서운해']);
  });

  it('still advances the numeric level after a whole level is completed', () => {
    const access = buildStudentEmotionAccess(1, 2, { '서운해': '2026-07-16' });
    expect(Number(access)).toBe(3);
    expect(access.learnedEmotionNames).toEqual(['서운해']);
  });

  // 준비 학습 중 잠금은 학급이 아니라 학생 단위다(2026-07-27 변경).
  // 아직 못 배운 학생만 잠기고, 다 배운 학생은 교사를 기다리지 않고 바로 열린다.
  it('준비 학습을 아직 못 마친 학생은 나침반이 잠긴다', () => {
    const notYet = buildStudentEmotionAccess(1, 0, { '행복해': '2026-07-16' }, 'level-one-preparing');
    expect(notYet.initialLearningRequired).toBe(true);
    expect(emotionsForLevel(notYet)).toEqual([]);
  });

  it('준비 학습을 마친 학생은 교사를 기다리지 않고 바로 나침반이 열린다', () => {
    const done = buildStudentEmotionAccess(1, 1, { '행복해': '2026-07-16' }, 'level-one-preparing');
    expect(done.initialLearningRequired).toBe(false);
    expect(Number(done)).toBe(1);
    expect(emotionsForLevel(done).map((emotion) => emotion.name)).toContain('행복해');
  });

  it('교사가 1단계를 시작하면 모든 학생의 나침반이 열린다', () => {
    const active = buildStudentEmotionAccess(1, 1, { '행복해': '2026-07-16' }, 'level-one-active');
    expect(active.initialLearningRequired).toBe(false);
    expect(Number(active)).toBe(1);
    expect(emotionsForLevel(active).map((emotion) => emotion.name)).toContain('행복해');

    const notYetActive = buildStudentEmotionAccess(1, 0, {}, 'level-one-active');
    expect(notYetActive.initialLearningRequired).toBe(false);
  });
});

// 학급이 4단계부터 시작하면 1~3단계는 배울 대상이 아니다(2026-07-27 확인).
// 순차 학습 규칙은 시작 단계 이후부터만 적용된다.
describe('학급 시작 단계', () => {
  it('시작 단계를 access에 실어 보낸다', () => {
    const access = buildStudentEmotionAccess(4, 0, {}, 'level-one-active', 4);
    expect(access.startLevel).toBe(4);
  });

  it('시작 단계가 없으면 1로 본다', () => {
    expect(buildStudentEmotionAccess(1, 0, {}, 'level-one-active').startLevel).toBe(1);
    expect(buildStudentEmotionAccess(1, 0, {}, 'level-one-active', 0).startLevel).toBe(1);
  });
});
