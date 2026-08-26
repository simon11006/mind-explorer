import { describe, it, expect } from 'vitest';
import {
  progressDocId,
  buildProgressPayload,
  summarizeClassProgressByLevel,
  summarizeClassProgressWithRoster,
  summarizeClassProgress,
  bestCompletedLevel,
} from '../../src/data/emotion-learning-progress.js';

describe('progressDocId', () => {
  it('학생키 + _L단계, 특수문자 제거', () => {
    expect(progressDocId('가람초', '3', '2반', 5, 3)).toBe('가람초_3_2반_5_L3');
    expect(progressDocId('A B', 1, 1, 7, 2)).toBe('AB_1_1_7_L2');
  });
});

describe('buildProgressPayload', () => {
  it('통과 기록 payload 생성(passed:true 고정)', () => {
    const p = buildProgressPayload({
      school: '가람초', grade: 3, class: '2반', number: 5, name: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, now: '2026-06-16T00:00:00.000Z',
    });
    expect(p).toMatchObject({
      school: '가람초', grade: 3, class: '2반',
      studentNumber: 5, studentName: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, passed: true,
      completedAt: '2026-06-16T00:00:00.000Z', updatedAt: '2026-06-16T00:00:00.000Z',
    });
  });
});

describe('summarizeClassProgress', () => {
  const docs = [
    { studentNumber: 1, studentName: '가', level: 3 },
    { studentNumber: 2, studentName: '나', level: 3 },
    { studentNumber: 3, studentName: '다', level: 2 },
  ];
  it('해당 단계 완료자 수와 이름', () => {
    const s = summarizeClassProgress(docs, 3);
    expect(s.completed).toBe(2);
    expect(s.names).toEqual(['가', '나']);
  });
  it('완료자 없으면 0/빈배열', () => {
    expect(summarizeClassProgress(docs, 5)).toEqual({ completed: 0, names: [] });
  });
});

describe('bestCompletedLevel', () => {
  it('passed 최고 단계와 그 점수', () => {
    const docs = [
      { level: 2, quizCorrect: 5, quizTotal: 5 },
      { level: 4, quizCorrect: 4, quizTotal: 5 },
      { level: 3, quizCorrect: 5, quizTotal: 5 },
    ];
    expect(bestCompletedLevel(docs)).toEqual({ level: 4, quizCorrect: 4, quizTotal: 5 });
  });
  it('기록 없으면 null', () => {
    expect(bestCompletedLevel([])).toBe(null);
  });
});

// 교사가 다음 단계를 열기 전에 "누가 아직 못 마쳤는지" 확인하려면 완료자보다 미완료자가
// 필요하다(2026-07-27 요청). 순차 학습이라 미완료 학생은 다음 단계로 못 넘어간다.
describe('summarizeClassProgressWithRoster', () => {
  const roster = [
    { number: 1, name: '권율' },
    { number: 2, name: '지우' },
    { number: 3, name: '하진' },
  ];

  it('명단과 대조해 완료·미완료를 나눈다', () => {
    const result = summarizeClassProgressWithRoster(roster, [{ studentNumber: '1', level: 1 }], 1);
    expect(result.total).toBe(3);
    expect(result.completed).toBe(1);
    expect(result.pendingCount).toBe(2);
    expect(result.pendingStudents.map((s) => s.name)).toEqual(['지우', '하진']);
    expect(result.allDone).toBe(false);
  });

  it('상위 단계를 통과한 학생은 하위 단계도 마친 것으로 센다', () => {
    const result = summarizeClassProgressWithRoster(roster, [
      { studentNumber: '1', level: 1 },
      { studentNumber: '2', level: 3 },
    ], 1);
    expect(result.completed).toBe(2);
    expect(result.pendingStudents.map((s) => s.name)).toEqual(['하진']);
  });

  it('모두 마치면 allDone이 참이 된다', () => {
    const docs = roster.map((s) => ({ studentNumber: String(s.number), level: 2 }));
    const result = summarizeClassProgressWithRoster(roster, docs, 2);
    expect(result.allDone).toBe(true);
    expect(result.pendingCount).toBe(0);
  });

  it('번호 순으로 정렬하고 빈 입력도 안전하게 다룬다', () => {
    const shuffled = [{ number: 3, name: '하진' }, { number: 1, name: '권율' }];
    expect(summarizeClassProgressWithRoster(shuffled, [], 1).pendingStudents.map((s) => s.name))
      .toEqual(['권율', '하진']);
    expect(summarizeClassProgressWithRoster(null, null, 1).total).toBe(0);
    expect(summarizeClassProgressWithRoster([], [], 1).allDone).toBe(false);
  });
});

// 학급이 3단계여도 1단계에서 막힌 학생이 섞여 있다 — 누구를 어디부터 챙길지 보이려면
// 학생이 지금 배우고 있는 단계별로 갈라야 한다(2026-08-25 요청).
describe('summarizeClassProgressByLevel', () => {
  const roster = [
    { number: 1, name: '권율' },   // 통과 없음 → 1단계 학습 중
    { number: 2, name: '지우' },   // 1단계 통과 → 2단계 학습 중
    { number: 3, name: '하진' },   // 2단계 통과 → 3단계 학습 중
    { number: 4, name: '서연' },   // 3단계 통과 → 완료
  ];
  const docs = [
    { studentNumber: '2', level: 1 },
    { studentNumber: '3', level: 2 },
    { studentNumber: '4', level: 3 },
  ];

  it('학생을 자기가 배우고 있는 단계 한 곳에만 넣는다', () => {
    const result = summarizeClassProgressByLevel(roster, docs, { startLevel: 1, currentLevel: 3 });
    expect(result.levels.map((entry) => [entry.level, entry.pendingStudents.map((s) => s.name)]))
      .toEqual([[1, ['권율']], [2, ['지우']], [3, ['하진']]]);
    expect(result.doneStudents.map((s) => s.name)).toEqual(['서연']);
    expect(result.total).toBe(4);
    expect(result.doneCount).toBe(1);
    expect(result.allDone).toBe(false);
  });

  it('중복 기록이 있어도 통과한 최고 단계를 기준으로 삼는다', () => {
    const result = summarizeClassProgressByLevel(
      [{ number: 1, name: '권율' }],
      [{ studentNumber: '1', level: 1 }, { studentNumber: '1', level: 2 }],
      { startLevel: 1, currentLevel: 3 },
    );
    expect(result.levels.find((entry) => entry.level === 3).pendingStudents.map((s) => s.name))
      .toEqual(['권율']);
  });

  it('시작 단계 아래는 아예 세지 않는다', () => {
    const result = summarizeClassProgressByLevel(
      [{ number: 1, name: '권율' }],
      [],
      { startLevel: 4, currentLevel: 5 },
    );
    expect(result.levels.map((entry) => entry.level)).toEqual([4, 5]);
    expect(result.levels[0].pendingStudents.map((s) => s.name)).toEqual(['권율']);
  });

  it('반 전체가 마치면 allDone이 참이 된다', () => {
    const docs2 = roster.map((s) => ({ studentNumber: String(s.number), level: 3 }));
    const result = summarizeClassProgressByLevel(roster, docs2, { startLevel: 1, currentLevel: 3 });
    expect(result.allDone).toBe(true);
    expect(result.levels.every((entry) => entry.pendingCount === 0)).toBe(true);
  });

  // 2026-08-26 문의: 교사 화면은 "다 마쳤나"만 보여줘서, 오늘 열심히 배운 학생도
  // 이름만 덩그러니 미완료 명단에 남았다. 어디까지 왔는지 함께 보여준다.
  it('단어 진도를 주면 미완료 학생마다 몇 개까지 배웠는지 함께 알려준다', () => {
    const result = summarizeClassProgressByLevel(
      [{ number: 1, name: '권율' }],
      [],
      {
        startLevel: 1,
        currentLevel: 1,
        wordDocs: [{ studentNumber: 1, words: { '행복해': '2026-08-26', '기대돼': '2026-08-26' } }],
      },
    );
    const pending = result.levels[0].pendingStudents[0];
    expect(pending.learnedCount).toBe(2);
    expect(pending.wordTotal).toBe(10); // 1단계 단어 수
  });

  it('단어 진도가 없으면 학습 개수를 붙이지 않는다', () => {
    const result = summarizeClassProgressByLevel([{ number: 1, name: '권율' }], [], { currentLevel: 1 });
    expect(result.levels[0].pendingStudents[0].learnedCount).toBeNull();
  });

  it('번호 순 정렬과 빈 입력을 안전하게 다룬다', () => {
    const shuffled = [{ number: 3, name: '하진' }, { number: 1, name: '권율' }];
    const result = summarizeClassProgressByLevel(shuffled, [], { startLevel: 1, currentLevel: 1 });
    expect(result.levels[0].pendingStudents.map((s) => s.name)).toEqual(['권율', '하진']);
    expect(summarizeClassProgressByLevel(null, null, {}).total).toBe(0);
    expect(summarizeClassProgressByLevel([], [], {}).allDone).toBe(false);
  });
});
