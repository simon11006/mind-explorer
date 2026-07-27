import { describe, it, expect } from 'vitest';
import {
  XP_RULES,
  MAX_STUDENT_LEVEL,
  xpNeededForLevel,
  cumulativeXpForLevel,
  computeStudentXp,
  computeLevelInfo,
  LEVEL_BANDS,
  levelTitle,
} from '../../src/data/student-xp.js';

describe('student-xp: computeStudentXp', () => {
  it('빈 입력이면 0 XP', () => {
    expect(computeStudentXp({}).totalXp).toBe(0);
    expect(computeStudentXp({ emotions: [], tests: {}, learningProgress: [], badges: [] }).totalXp).toBe(0);
  });

  it('감정 기록 1일 = 10 XP', () => {
    const { totalXp, breakdown } = computeStudentXp({ emotions: [{ date: '2026-07-10' }] });
    expect(totalXp).toBe(XP_RULES.emotionRecord);
    expect(breakdown.emotions).toBe(10);
  });

  it('검사 완료 = 30 XP, 고민글 = 5 XP', () => {
    const tests = {
      sct: [{ id: 'a' }],
      htp: [{ id: 'b' }, { id: 'c' }],
      pitr: [],
      personality: [],
      relationship: [],
      kfd: [{ id: 'd' }],
      worry: [{ id: 'w1' }, { id: 'w2' }],
    };
    const { totalXp, breakdown } = computeStudentXp({ tests });
    // 검사 4건(sct1+htp2+kfd1) × 30 + 고민 2건 × 5
    expect(breakdown.tests).toBe(4 * XP_RULES.testComplete);
    expect(breakdown.worry).toBe(2 * XP_RULES.worryPost);
    expect(totalXp).toBe(120 + 10);
  });

  it('고민 방문·글·댓글·선택 댓글 XP를 각각 합산한다', () => {
    const { totalXp, breakdown } = computeStudentXp({
      studentId: 'student-1',
      worryPosts: [
        {
          authorId: 'student-1',
          comments: [
            { authorId: 'student-1', liked: false },
            { authorId: 'student-1', liked: true },
            { authorId: 'student-2', liked: true },
            { authorId: 'student-1', liked: true, isTeacher: true },
          ],
        },
        { authorId: 'student-2', comments: [] },
      ],
      dailyActivities: [
        { activity: 'worryVisit', date: '2026-07-17' },
        { activity: 'other', date: '2026-07-17' },
      ],
    });

    // 하드코딩 대신 규칙에서 계산한다 — 값이 바뀌어도 의도가 유지된다.
    const expected = {
      visits: XP_RULES.worryVisit,
      posts: XP_RULES.worryPost,
      comments: 2 * XP_RULES.worryComment,
      selectedComments: 1 * XP_RULES.worryCommentSelected,
      solved: 0,
    };
    expect(breakdown.worryDetails).toEqual({
      ...expected,
      total: Object.values(expected).reduce((sum, value) => sum + value, 0),
    });
    expect(totalXp).toBe(breakdown.worryDetails.total);
  });

  it('내가 쓴 고민을 해결됨으로 표시하면 XP를 준다(남의 글은 제외)', () => {
    const { breakdown } = computeStudentXp({
      studentId: 'student-1',
      worryPosts: [
        { authorId: 'student-1', solved: true, comments: [] },
        { authorId: 'student-1', solved: false, comments: [] },
        { authorId: 'student-2', solved: true, comments: [] },
      ],
    });
    expect(breakdown.worryDetails.solved).toBe(XP_RULES.worrySolved);
    expect(breakdown.worryDetails.posts).toBe(2 * XP_RULES.worryPost);
  });

  it('댓글 채택 보너스와 고민 해결은 각각 5XP다', () => {
    expect(XP_RULES.worryCommentSelected).toBe(5);
    expect(XP_RULES.worrySolved).toBe(5);
  });

  it('감정 학습 통과 = 25 XP, 배지 = 20 XP', () => {
    const { totalXp } = computeStudentXp({
      learningProgress: [{ level: 1, passed: true }, { level: 2, passed: true }],
      badges: [{ type: 'first-step' }],
    });
    expect(totalXp).toBe(2 * XP_RULES.learningLevelPassed + XP_RULES.badge);
  });

  it('배운 감정 단어 = 5 XP (맵/배열 모두 허용)', () => {
    expect(computeStudentXp({ learnedWords: { '기뻐': '2026-07-10', '슬퍼': '2026-07-09' } }).totalXp)
      .toBe(2 * XP_RULES.learnedWord);
    expect(computeStudentXp({ learnedWords: ['기뻐'] }).breakdown.words).toBe(XP_RULES.learnedWord);
  });

  it('통과하지 않은 학습 기록은 제외', () => {
    const { totalXp } = computeStudentXp({
      learningProgress: [{ level: 1, passed: false }, { level: 2 }],
    });
    expect(totalXp).toBe(0);
  });
});

describe('student-xp: 레벨 곡선', () => {
  it('레벨 n→n+1 필요 XP = 40 + (n-1)*20', () => {
    expect(xpNeededForLevel(1)).toBe(40);
    expect(xpNeededForLevel(2)).toBe(60);
    expect(xpNeededForLevel(5)).toBe(120);
  });

  it('누적 경계: L1=0, L2=40, L3=100, L4=180', () => {
    expect(cumulativeXpForLevel(1)).toBe(0);
    expect(cumulativeXpForLevel(2)).toBe(40);
    expect(cumulativeXpForLevel(3)).toBe(100);
    expect(cumulativeXpForLevel(4)).toBe(180);
  });

  it('computeLevelInfo 경계값', () => {
    expect(computeLevelInfo(0).level).toBe(1);
    expect(computeLevelInfo(39).level).toBe(1);
    expect(computeLevelInfo(40).level).toBe(2);
    expect(computeLevelInfo(99).level).toBe(2);
    expect(computeLevelInfo(100).level).toBe(3);
  });

  it('progressPercent와 xpInLevel/xpForNext', () => {
    const info = computeLevelInfo(70); // L2, 레벨 내 30/60
    expect(info.level).toBe(2);
    expect(info.xpInLevel).toBe(30);
    expect(info.xpForNext).toBe(60);
    expect(info.progressPercent).toBe(50);
  });

  it('최대 레벨 30에서 캡, progress 100%', () => {
    const info = computeLevelInfo(10 ** 9);
    expect(info.level).toBe(MAX_STUDENT_LEVEL);
    expect(info.progressPercent).toBe(100);
    expect(info.xpToNext).toBe(0);
  });

  it('음수/비정상 입력은 0으로 취급', () => {
    expect(computeLevelInfo(-5).level).toBe(1);
    expect(computeLevelInfo(NaN).level).toBe(1);
    expect(computeLevelInfo(undefined).level).toBe(1);
  });
});

describe('student-xp: 칭호', () => {
  it('밴드가 레벨 1부터 최대 레벨까지 빈틈없이 이어진다', () => {
    let next = 1;
    for (const band of LEVEL_BANDS) {
      expect(band.from).toBe(next);
      expect(band.to).toBeGreaterThanOrEqual(band.from);
      next = band.to + 1;
    }
    expect(next).toBeGreaterThan(MAX_STUDENT_LEVEL);
  });

  it('레벨별 마음 친구 (펫 진화 시스템)', () => {
    expect(levelTitle(1).title).toBe('마음알');
    expect(levelTitle(3).title).toBe('삐악이');
    expect(levelTitle(6).title).toBe('통통이');
    expect(levelTitle(9).title).toBe('파랑새');
    expect(levelTitle(12).title).toBe('지혜 부엉이');
    expect(levelTitle(16).title).toBe('하늘왕 독수리');
    expect(levelTitle(25).title).toBe('전설의 마음 드래곤');
  });

  it('computeLevelInfo가 title/icon/story/다음 진화를 포함한다', () => {
    const info = computeLevelInfo(0);
    expect(info.title).toBe('마음알');
    expect(typeof info.icon).toBe('string');
    expect(info.icon.length).toBeGreaterThan(0);
    expect(typeof info.story).toBe('string');
    expect(info.nextEvolution).toEqual({ level: 3, title: '삐악이', icon: '🐣' });

    const maxed = computeLevelInfo(10 ** 9);
    expect(maxed.nextEvolution).toBeNull();
  });
});
