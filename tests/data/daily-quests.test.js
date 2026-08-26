import { describe, it, expect } from 'vitest';
import { buildDailyQuests, buildTeacherMissionItems } from '../../src/data/daily-quests.js';

const TODAY = '2026-07-10';

describe('daily-quests: buildDailyQuests', () => {
  it('감정 기록이 없으면 미완료 퀘스트', () => {
    const quests = buildDailyQuests({ emotions: [], todayYmd: TODAY });
    const emotion = quests.find((q) => q.id === 'emotion-today');
    expect(emotion).toBeTruthy();
    expect(emotion.done).toBe(false);
    expect(emotion.moduleId).toBe('emotion');
    expect(emotion.xp).toBe(10);
  });

  it('교사 설정이 없으면 친구들의 고민 살펴보기를 기본으로 포함한다', () => {
    const quests = buildDailyQuests({ emotions: [], todayYmd: TODAY });
    expect(quests.find((quest) => quest.id === 'worry-friends')).toEqual(expect.objectContaining({
      moduleId: 'worry',
      title: '친구들의 고민 살펴보기',
      completion: 'daily-visit',
      xp: 3,
    }));
  });

  it('교사가 뺀 미션은 노출하지 않는다', () => {
    const quests = buildDailyQuests({ emotions: [], todayYmd: TODAY, questIds: ['emotion-today'] });
    expect(quests.map((quest) => quest.id)).toEqual(['emotion-today']);
  });

  it('교사가 전부 빼면(빈 배열) 오늘의 미션이 하나도 없다', () => {
    expect(buildDailyQuests({ emotions: [], todayYmd: TODAY, questIds: [] })).toEqual([]);
  });

  it('교사가 정한 순서대로 미션을 배열한다', () => {
    const quests = buildDailyQuests({
      emotions: [], todayYmd: TODAY, questIds: ['worry-friends', 'emotion-today'],
    });
    expect(quests.map((quest) => quest.id)).toEqual(['worry-friends', 'emotion-today']);
  });

  it('교사가 넣어도 런타임 조건을 못 채운 미션은 나오지 않는다', () => {
    const quests = buildDailyQuests({
      emotions: [], todayYmd: TODAY, classLevel: 8, learnedWords: {}, remainingWordCount: 0,
      questIds: ['emotion-learning', 'worry-friends'],
    });
    expect(quests.map((quest) => quest.id)).toEqual(['worry-friends']);
  });

  it('오늘 감정 기록이 있으면 완료', () => {
    const quests = buildDailyQuests({
      emotions: [{ date: '2026-07-09' }, { date: TODAY }],
      todayYmd: TODAY,
    });
    expect(quests.find((q) => q.id === 'emotion-today').done).toBe(true);
  });

  it('1단계 준비 학습 중에는 감정 기록보다 학습 미션만 보여준다', () => {
    const quests = buildDailyQuests({
      emotions: [], todayYmd: TODAY, classLevel: 1, learnedWords: {}, remainingWordCount: 10,
      emotionLocked: true,
    });
    expect(quests.find((q) => q.id === 'emotion-today')).toBeUndefined();
    expect(quests.find((q) => q.id === 'emotion-learning')).toBeTruthy();
  });

  it('학급 레벨이 없으면 학습 퀘스트 생략', () => {
    const quests = buildDailyQuests({ emotions: [], todayYmd: TODAY, classLevel: null });
    expect(quests.find((q) => q.id === 'emotion-learning')).toBeUndefined();
  });

  it('남은 단어가 있고 오늘 배운 게 없으면 학습 퀘스트 미완료', () => {
    const quests = buildDailyQuests({
      emotions: [],
      todayYmd: TODAY,
      classLevel: 3,
      learnedWords: { '기뻐': '2026-07-09' },
      remainingWordCount: 4,
    });
    const learning = quests.find((q) => q.id === 'emotion-learning');
    expect(learning.done).toBe(false);
    expect(learning.moduleId).toBe('emotion-learning');
    expect(learning.title).toContain('감정 단어 배우기');
    expect(learning.description).toContain('4개');
  });

  it('학습 미션 제목에 학생이 지금 배우는 단계를 표시한다', () => {
    const at3 = buildDailyQuests({
      emotions: [], todayYmd: TODAY, classLevel: 3, learnedWords: {}, remainingWordCount: 6,
    });
    expect(at3.find((q) => q.id === 'emotion-learning').title).toBe('감정 단어 배우기 (3단계)');

    // 학급이 3단계여도 1단계를 못 끝낸 학생에게는 1단계로 보인다(순차 학습).
    const at1 = buildDailyQuests({
      emotions: [], todayYmd: TODAY, classLevel: 1, learnedWords: {}, remainingWordCount: 10,
    });
    expect(at1.find((q) => q.id === 'emotion-learning').title).toBe('감정 단어 배우기 (1단계)');
  });

  // 2026-08-26 문의: 학생 화면은 완료(가운데 줄), 교사 화면은 미완료로 갈렸다.
  // 학생 쪽 완료 기준이 '오늘 1개라도 배웠는가'였기 때문 — 단계 기준으로 통일한다.
  it('오늘 단어를 배웠어도 단계에 남은 단어가 있으면 완료로 표시하지 않는다', () => {
    const quests = buildDailyQuests({
      emotions: [],
      todayYmd: TODAY,
      classLevel: 3,
      learnedWords: { '기뻐': TODAY },
      remainingWordCount: 3,
    });
    const learning = quests.find((q) => q.id === 'emotion-learning');
    expect(learning.done).toBe(false);
    // 오늘 배운 것도 헛되지 않게 진행 상황을 문구로 알려준다.
    expect(learning.description).toContain('오늘 1개');
    expect(learning.description).toContain('3개');
  });

  it('배울 단어가 없으면 학습 퀘스트를 아예 노출하지 않는다', () => {
    const quests = buildDailyQuests({
      emotions: [],
      todayYmd: TODAY,
      classLevel: 8,
      learnedWords: {},
      remainingWordCount: 0,
    });
    expect(quests.find((q) => q.id === 'emotion-learning')).toBeUndefined();
  });
});

describe('daily-quests: buildTeacherMissionItems', () => {
  const baseMission = {
    id: 'm1',
    testId: 'sct',
    message: '이번 주에 꼭 해보세요',
    startDate: '2026-07-08',
    dueDate: '2026-07-12',
  };

  it('마감이 지난 미션은 제외', () => {
    const items = buildTeacherMissionItems({
      missions: [{ ...baseMission, dueDate: '2026-07-09' }],
      tests: {},
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items).toHaveLength(0);
  });

  it('시작일 이후 검사 기록이 있으면 완료', () => {
    const items = buildTeacherMissionItems({
      missions: [baseMission],
      tests: { sct: [{ date: '2026-07-09' }] },
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items).toHaveLength(1);
    expect(items[0].done).toBe(true);
    expect(items[0].testId).toBe('sct');
  });

  it('시작일 이전 기록만 있으면 미완료', () => {
    const items = buildTeacherMissionItems({
      missions: [baseMission],
      tests: { sct: [{ date: '2026-07-01' }] },
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items[0].done).toBe(false);
  });

  it('emotion 미션은 emotions 기록으로 판정', () => {
    const items = buildTeacherMissionItems({
      missions: [{ ...baseMission, testId: 'emotion' }],
      tests: {},
      emotions: [{ date: '2026-07-09' }],
      todayYmd: TODAY,
    });
    expect(items[0].done).toBe(true);
  });

  it('relationship 미션은 월(YYYY-MM) 기준으로 판정', () => {
    const items = buildTeacherMissionItems({
      missions: [{ ...baseMission, testId: 'relationship' }],
      tests: { relationship: [{ month: '2026-07' }] },
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items[0].done).toBe(true);

    const notDone = buildTeacherMissionItems({
      missions: [{ ...baseMission, testId: 'relationship' }],
      tests: { relationship: [{ month: '2026-06' }] },
      emotions: [],
      todayYmd: TODAY,
    });
    expect(notDone[0].done).toBe(false);
  });

  it('미션 항목에 검사 카드 메타(제목/아이콘)와 디데이가 붙는다', () => {
    const items = buildTeacherMissionItems({
      missions: [baseMission],
      tests: {},
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items[0].title).toBe('생각 탐험수첩');
    expect(items[0].icon).toBe('📝');
    expect(items[0].daysLeft).toBe(2);
    expect(items[0].moduleId).toBe('sct');
  });

  it('알 수 없는 testId 미션은 제외(안전)', () => {
    const items = buildTeacherMissionItems({
      missions: [{ ...baseMission, testId: 'no-such-test' }],
      tests: {},
      emotions: [],
      todayYmd: TODAY,
    });
    expect(items).toHaveLength(0);
  });

  it('추천 사이트를 완료 판정 없는 외부 링크 활동으로 만든다', () => {
    const items = buildTeacherMissionItems({
      missions: [{
        id: 'link-1', type: 'link', title: '어린이과학관', url: 'https://example.com/',
        message: '수업 자료예요', dueDate: '2026-07-12',
      }],
      tests: {}, emotions: [], todayYmd: TODAY,
    });

    expect(items).toEqual([expect.objectContaining({
      id: 'link-1', type: 'link', title: '어린이과학관', url: 'https://example.com/',
      xp: 0, done: false, daysLeft: 2,
    })]);
  });
});
