// 2026-09-07 교사 피드백: 여학생 6명/남학생 11명 학급에서 4인 모둠 구성 + "성별 균형 고려"
// 체크 시 여학생 4명이 한 모둠에 전부 몰리는 사례가 있었다.
//
// 재설계("자리 배정 먼저, 사람 채우기는 그다음"): 성별·학습수준은 모둠을 채우기 전에 전체
// 모둠에 걸쳐 최대 나머지법(largest remainder)으로 목표 인원을 미리 정해두고, 회피 관계
// 회피·긍정 관계 활용·성격 균형은 그 목표를 만족하는 후보들 중에서만 고른다. createOptimalGroups가
// relationship-classic.js에서 이 파일로 옮겨오며 함께 고친 로직을 검증한다.
import { describe, it, expect, vi } from 'vitest';
import {
  createOptimalGroups, analyzeGroup, generateExpectedOutcome,
  findGenderQuotaViolations, findLearningLevelQuotaViolations,
  findGroupSizeViolations, findGroupRoleViolations, findPinViolations,
} from '../../src/ui/teacher-relationship/group-formation.js';

function makeStudent(id, gender, extra = {}) {
  return { id, name: `학생${id}`, gender, ...extra };
}

// 보고된 상황 그대로 재현: 여학생 6명(1~6), 남학생 11명(7~17), 4인 모둠.
function makeReportedRoster() {
  const girls = Array.from({ length: 6 }, (_, i) => makeStudent(i + 1, '여'));
  const boys = Array.from({ length: 11 }, (_, i) => makeStudent(i + 7, '남'));
  return [...girls, ...boys];
}

describe('createOptimalGroups — 성별 균형 고려(자리 배정 먼저)', () => {
  it('여6/남11, 4인 모둠에서 한 모둠에 여학생이 몰리지 않고 고르게 퍼진다(보고된 버그 재현)', () => {
    // 같은 성별끼리 강하게 뭉치는 우정 관계(동종선호)를 시뮬레이션 — 여학생 1~4가
    // study/play/trust/support 4개 카테고리로 서로 전부 연결(버그 재현의 핵심 조건).
    const links = [];
    const girlClique = [1, 2, 3, 4];
    const types = ['study', 'play', 'trust', 'support'];
    for (let i = 0; i < girlClique.length; i++) {
      for (let j = i + 1; j < girlClique.length; j++) {
        types.forEach((type) => links.push({ source: girlClique[i], target: girlClique[j], type }));
      }
    }

    const groups = createOptimalGroups(makeReportedRoster(), { groupSize: 4, considerGender: true, links });
    const femaleCounts = groups.map((g) => g.members.filter((m) => m.gender === '여').length);

    // 여학생 6명이 관계 점수(친구 무리)에 안 밀리고 전체 모둠에 걸쳐 퍼져야 한다 —
    // 보고된 버그처럼 한 모둠에 4명이 몰리는 일이 다시는 없어야 한다.
    expect(femaleCounts.reduce((a, b) => a + b, 0)).toBe(6);
    femaleCounts.forEach((count) => expect(count).toBeLessThanOrEqual(2));
    // 각 모둠은 정확히 4명(마지막만 1명)이어야 한다 — 성별·인원수 목표를 같이 맞추면서도
    // 자리를 비우거나 넘치지 않아야 한다(2026-09-07 재설계의 핵심: 카테고리별 목표를
    // 독립적으로 반올림하면 모둠별 합이 어긋날 수 있었던 문제).
    expect(groups.map((g) => g.members.length)).toEqual([4, 4, 4, 4, 1]);
  });

  it('모든 학생이 정확히 한 번씩만 배정된다', () => {
    const roster = makeReportedRoster();
    const groups = createOptimalGroups(roster, { groupSize: 4, considerGender: true });
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual(roster.map((s) => s.id).sort((a, b) => a - b));
  });

  it('성별 미지정 학생은 목표 인원 계산에서 제외되고 정상 배정된다', () => {
    const roster = [
      makeStudent(1, '여'), makeStudent(2, '여'), makeStudent(3, '여'),
      makeStudent(4, undefined), makeStudent(5, '남'), makeStudent(6, '남'),
    ];
    const groups = createOptimalGroups(roster, { groupSize: 3, considerGender: true });
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('성별 목표 합이 모둠 크기와 딱 맞아떨어지지 않는 비율에서도 빈 자리 없이 채운다', () => {
    // 여1+남3을 2인 모둠 2개로 — 목표 인원(여/남)을 그룹별로 정확히 맞춰도(합계가 모둠
    // 크기와 항상 일치하도록) 첫 학생 선택까지 목표를 존중해야 자리가 안 어긋난다.
    const roster = [makeStudent(1, '여'), makeStudent(2, '남'), makeStudent(3, '남'), makeStudent(4, '남')];
    const groups = createOptimalGroups(roster, { groupSize: 2, considerGender: true });
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual([1, 2, 3, 4]);
    expect(groups.map((g) => g.members.length)).toEqual([2, 2]);
  });

  it('considerGender가 꺼져 있으면 성별 목표를 적용하지 않는다', () => {
    const links = [];
    const girlClique = [1, 2, 3, 4];
    ['study', 'play', 'trust', 'support'].forEach((type) => {
      for (let i = 0; i < girlClique.length; i++) {
        for (let j = i + 1; j < girlClique.length; j++) {
          links.push({ source: girlClique[i], target: girlClique[j], type });
        }
      }
    });
    const groups = createOptimalGroups(makeReportedRoster(), { groupSize: 4, links });
    // 성별 고려를 껐으니 강한 우정 관계에 이끌려 여학생 1~4가 그대로 한 모둠에 몰려야 한다.
    const firstGroupFemales = groups[0].members.filter((m) => m.gender === '여').length;
    expect(firstGroupFemales).toBe(4);
  });

  it('회피 관계가 있는 두 학생은 같은 모둠에 배정되지 않는다', () => {
    const roster = Array.from({ length: 8 }, (_, i) => makeStudent(i + 1, i % 2 === 0 ? '남' : '여'));
    const links = [{ source: 1, target: 2, type: 'avoid' }];
    const groups = createOptimalGroups(roster, { groupSize: 4, links });
    for (const group of groups) {
      const ids = group.members.map((m) => m.id);
      if (ids.includes(1)) expect(ids).not.toContain(2);
    }
  });

  it('첫 번째 학생(리더십 기준)도 목표 인원을 존중한다', () => {
    // 여1+남3, 2인 모둠 2개 — 1모둠의 여학생 목표는 0이어야 한다(전체 여학생 1명은 남학생
    // 3명과 짝지어 한 모둠에만 들어가야 자연스러운 배분). 리더십만 보고 뽑으면(여학생을
    // 리더로 지명하는 관계가 있으면) 첫 자리부터 목표를 어길 수 있었다.
    const roster = [makeStudent(1, '여'), makeStudent(2, '남'), makeStudent(3, '남'), makeStudent(4, '남')];
    // 학생1(여)이 리더로 가장 많이 지명됨 — 리더십 순위만 보면 1모둠 첫 자리에 뽑히기 쉽다.
    const links = [
      { source: 2, target: 1, type: 'leader' },
      { source: 3, target: 1, type: 'leader' },
      { source: 4, target: 1, type: 'leader' },
    ];
    const groups = createOptimalGroups(roster, { groupSize: 2, considerGender: true, links });
    const femaleCounts = groups.map((g) => g.members.filter((m) => m.gender === '여').length);
    // 1모둠의 여학생 목표는 0명 — 리더십 1위라도 그 자리엔 못 들어간다(2모둠에 배정돼야 함).
    expect(femaleCounts).toEqual([0, 1]);
    expect(groups.map((g) => g.members.length)).toEqual([2, 2]);
  });
});

describe('createOptimalGroups — 모둠별 인원 직접 지정 + 수동 배치', () => {
  it('groupSizes를 지정하면 그 배열 그대로 모둠 크기가 정해진다(1모둠 3명, 2모둠 5명...)', () => {
    const roster = Array.from({ length: 16 }, (_, i) => makeStudent(i + 1, i % 2 === 0 ? '남' : '여'));
    const groups = createOptimalGroups(roster, { groupSizes: [3, 5, 4, 4] });
    expect(groups.map((g) => g.members.length)).toEqual([3, 5, 4, 4]);
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual(roster.map((s) => s.id).sort((a, b) => a - b));
  });

  it('groupSizes 지정 시에도 성별 목표 인원이 그 크기 비례로 계산된다', () => {
    const roster = [
      ...Array.from({ length: 6 }, (_, i) => makeStudent(i + 1, '여')),
      ...Array.from({ length: 11 }, (_, i) => makeStudent(i + 7, '남')),
    ];
    const groups = createOptimalGroups(roster, { groupSizes: [3, 5, 4, 5], considerGender: true });
    expect(groups.map((g) => g.members.length)).toEqual([3, 5, 4, 5]);
    const femaleTotal = groups.reduce((sum, g) => sum + g.members.filter((m) => m.gender === '여').length, 0);
    expect(femaleTotal).toBe(6);
  });

  it('pins로 지정한 학생은 강한 우정 관계에도 불구하고 지정된 모둠에 배치된다', () => {
    // 학생1(여)을 2모둠에 강제 배치. 학생1은 학생2와 강한 관계(4개 링크)가 있어
    // 안 그러면 같은 모둠(1모둠)으로 뽑히기 쉽다.
    const roster = Array.from({ length: 8 }, (_, i) => makeStudent(i + 1, i % 2 === 0 ? '남' : '여'));
    const links = [
      { source: 1, target: 2, type: 'study' },
      { source: 1, target: 2, type: 'play' },
      { source: 1, target: 2, type: 'trust' },
      { source: 1, target: 2, type: 'support' },
    ];
    const groups = createOptimalGroups(roster, {
      groupSizes: [4, 4],
      links,
      pins: [{ studentId: 1, groupNumber: 2 }],
    });
    const group2Ids = groups[1].members.map((m) => m.id);
    expect(group2Ids).toContain(1);
    const group1Ids = groups[0].members.map((m) => m.id);
    expect(group1Ids).not.toContain(1);
  });

  it('pins로 채워지지 않은 나머지 자리는 기존 알고리즘(관계·성격 점수)으로 채운다', () => {
    const roster = Array.from({ length: 4 }, (_, i) => makeStudent(i + 1, '남'));
    const links = [{ source: 3, target: 4, type: 'study' }, { source: 3, target: 4, type: 'play' }];
    // 1번을 1모둠에 고정. 나머지 2,3,4번은 알고리즘이 채우는데, 3-4번이 강하게
    // 연결돼 있으므로 같은 모둠에 배치돼야 한다(1모둠엔 이미 1명 있으니 2모둠에 함께).
    const groups = createOptimalGroups(roster, {
      groupSizes: [2, 2],
      links,
      pins: [{ studentId: 1, groupNumber: 1 }],
    });
    const group2Ids = groups[1].members.map((m) => m.id).sort();
    expect(group2Ids).toEqual([3, 4]);
  });

  it('모든 학생이 정확히 한 번씩만 배정된다(pins + groupSizes 동시 사용)', () => {
    const roster = Array.from({ length: 10 }, (_, i) => makeStudent(i + 1, i % 2 === 0 ? '남' : '여'));
    const groups = createOptimalGroups(roster, {
      groupSizes: [4, 3, 3],
      considerGender: true,
      pins: [{ studentId: 1, groupNumber: 3 }, { studentId: 2, groupNumber: 3 }],
    });
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual(roster.map((s) => s.id).sort((a, b) => a - b));
    expect(groups.map((g) => g.members.length)).toEqual([4, 3, 3]);
  });

  it('모둠 정원을 넘는 핀은 무시하고 경고만 남긴다(크래시하지 않음)', () => {
    const roster = Array.from({ length: 4 }, (_, i) => makeStudent(i + 1, '남'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const groups = createOptimalGroups(roster, {
      groupSizes: [1, 3],
      pins: [{ studentId: 1, groupNumber: 1 }, { studentId: 2, groupNumber: 1 }], // 1모둠 정원 1명인데 2명 핀
    });
    expect(groups[0].members).toHaveLength(1);
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual([1, 2, 3, 4]); // 초과분(2번)은 다른 모둠으로 정상 배정
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  // 2026-09-07 코드 리뷰에서 발견: groupSizes 합계가 실제 학생 수와 다르면(예: 뒤늦게
  // cleanupSociogramData()가 전학생을 빼서 UI가 검증한 시점과 실제 인원이 달라짐) 학생이
  // 조용히 사라졌다 — 경고를 남기고, 배정 못 한 학생은 마지막 모둠에 추가해야 한다.
  it('groupSizes 합계가 실제 학생 수보다 적으면 경고하고 남은 학생을 마지막 모둠에 추가한다', () => {
    const roster = Array.from({ length: 5 }, (_, i) => makeStudent(i + 1, '남'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const groups = createOptimalGroups(roster, { groupSizes: [2, 2] }); // 합계 4 < 5
    const assignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort((a, b) => a - b);
    expect(assignedIds).toEqual([1, 2, 3, 4, 5]); // 아무도 사라지지 않음
    expect(groups[groups.length - 1].members.length).toBeGreaterThan(2); // 마지막 모둠이 흡수
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('groupSizes 합계가 실제 학생 수보다 많으면 경고한다(모자란 만큼은 못 채움)', () => {
    const roster = Array.from({ length: 5 }, (_, i) => makeStudent(i + 1, '남'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createOptimalGroups(roster, { groupSizes: [3, 4] }); // 합계 7 > 5
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

// 2026-09-07 코드 리뷰에서 발견: AI(Gemini) 응답의 groups 배열 순서가 groupNumber 순이라는
// 보장이 없다 — 배열 위치가 아니라 각 모둠의 groupNumber 필드로 대조해야 한다.
describe('findGroupSizeViolations / findPinViolations — groupNumber가 배열 순서와 다를 때', () => {
  it('groups 배열이 뒤섞여 있어도 groupNumber로 올바르게 대조한다(모둠 크기)', () => {
    // 배열 순서는 [2번, 1번]이지만 각자 groupNumber로 정체가 드러난다.
    const groups = [
      { groupNumber: 2, members: [{ studentId: 3 }, { studentId: 4 }] }, // 목표 5인데 2명 — 위반
      { groupNumber: 1, members: [{ studentId: 1 }, { studentId: 2 }, { studentId: 5 }] }, // 목표 3 — 통과
    ];
    const violations = findGroupSizeViolations(groups, [3, 5]);
    expect(violations).toEqual([{ groupIndex: 1, actual: 2, expected: 5 }]);
  });

  it('groups 배열이 뒤섞여 있어도 groupNumber로 올바르게 대조한다(수동 배치)', () => {
    const groups = [
      { groupNumber: 2, members: [{ studentId: 3 }] },
      { groupNumber: 1, members: [{ studentId: 1 }, { studentId: 2 }] },
    ];
    // 2번 학생은 실제로 1번 모둠(배열상 두 번째 항목)에 있다 — 배열 위치(0)가 아니라
    // groupNumber(1)로 판정해야 "위반 없음"이 맞다.
    const violations = findPinViolations(groups, [{ studentId: 2, groupNumber: 1 }], (m) => m.studentId);
    expect(violations).toEqual([]);
  });
});

// 2026-09-07: 로컬 알고리즘(createOptimalGroups)은 목표 인원을 못 넘게 강제하지만, AI(Gemini)가
// 직접 모둠을 짜는 경로는 프롬프트로 "성별 균형을 고려하라"고 부탁만 할 뿐이라 관계 점수가
// 강하면 무시될 수 있다 — 실제로 여학생 6명 중 4명이 한 모둠에 몰린 사례가 나왔다(교사 제보
// 스크린샷). AI 결과도 이 함수들로 사후 검증해 같은 기준을 강제한다.
describe('findGenderQuotaViolations — AI가 만든 모둠 사후 검증', () => {
  it('보고된 스크린샷과 같은 분포(2모둠에 여학생 4명 몰림)를 위반으로 잡아낸다', () => {
    const students = makeReportedRoster(); // 여 1~6, 남 7~17
    // 실제 스크린샷 그대로: 1모둠(전원 남), 2모둠(전원 여 4명), 3모둠(전원 남 5명), 4모둠(여2+남2)
    const groups = [
      { members: [11, 16, 12, 8].map((id) => ({ studentId: id })) }, // 전원 남
      { members: [2, 3, 4, 5].map((id) => ({ studentId: id })) }, // 전원 여(4명 — 보고된 문제)
      { members: [10, 14, 17, 9, 15].map((id) => ({ studentId: id })) }, // 전원 남(5명)
      { members: [1, 6, 7, 13].map((id) => ({ studentId: id })) }, // 여2 + 남2
    ];
    const violations = findGenderQuotaViolations(students, groups, (m) => m.studentId);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.some((v) => v.groupIndex === 1 && v.category === '여' && v.actual === 4)).toBe(true);
  });

  it('목표 인원을 지킨 모둠 구성은 위반이 없다', () => {
    const students = makeReportedRoster();
    const groups = createOptimalGroups(students, { groupSize: 4, considerGender: true }).map((g) => ({
      members: g.members.map((m) => ({ studentId: m.id })),
    }));
    const violations = findGenderQuotaViolations(students, groups, (m) => m.studentId);
    expect(violations).toEqual([]);
  });

  it('considerLearningLevel 검증도 같은 방식으로 목표 초과를 잡아낸다', () => {
    const students = [
      ...Array.from({ length: 6 }, (_, i) => makeStudent(i + 1, '남', { learningLevel: '상' })),
      ...Array.from({ length: 6 }, (_, i) => makeStudent(i + 7, '여', { learningLevel: '하' })),
    ];
    // "상" 6명을 한 모둠에 다 몰아넣은 상황(목표는 그룹당 2명).
    const groups = [
      { members: [1, 2, 3, 4].map((id) => ({ studentId: id })) },
      { members: [5, 6, 7, 8].map((id) => ({ studentId: id })) },
      { members: [9, 10, 11, 12].map((id) => ({ studentId: id })) },
    ];
    const violations = findLearningLevelQuotaViolations(students, groups, (m) => m.studentId);
    expect(violations.some((v) => v.groupIndex === 0 && v.category === '상')).toBe(true);
  });
});

describe('findGroupSizeViolations / findPinViolations — 모둠별 인원·수동 배치 사후 검증', () => {
  it('AI가 지정된 모둠 크기를 어기면 위반으로 잡아낸다', () => {
    const groups = [
      { members: [{ studentId: 1 }, { studentId: 2 }, { studentId: 3 }] }, // 3명(목표 3) — 통과
      { members: [{ studentId: 4 }, { studentId: 5 }] }, // 2명(목표 5) — 위반
    ];
    const violations = findGroupSizeViolations(groups, [3, 5]);
    expect(violations).toEqual([{ groupIndex: 1, actual: 2, expected: 5 }]);
  });

  it('지정한 모둠 수보다 많은 여분 모둠도 위반으로 잡아낸다', () => {
    const groups = [
      { groupNumber: 1, members: [{ studentId: 1 }, { studentId: 2 }] },
      { groupNumber: 2, members: [{ studentId: 3 }, { studentId: 4 }] },
      { groupNumber: 3, members: [{ studentId: 5 }] },
    ];
    expect(findGroupSizeViolations(groups, [2, 2])).toContainEqual({ groupIndex: 2, actual: 1, expected: 0 });
  });

  it('모둠 크기가 목표와 정확히 같으면 위반이 없다', () => {
    const groups = [
      { members: [{ studentId: 1 }, { studentId: 2 }] },
      { members: [{ studentId: 3 }, { studentId: 4 }, { studentId: 5 }] },
    ];
    expect(findGroupSizeViolations(groups, [2, 3])).toEqual([]);
  });

  it('핀으로 지정한 학생이 AI 응답에서 다른 모둠에 배정됐으면 위반으로 잡아낸다', () => {
    const groups = [
      { members: [{ studentId: 1 }, { studentId: 2 }] },
      { members: [{ studentId: 3 }, { studentId: 4 }] },
    ];
    const pins = [{ studentId: 3, groupNumber: 1 }]; // 3번은 1모둠(index 0)이어야 하는데 2모둠(index 1)에 있음
    const violations = findPinViolations(groups, pins, (m) => m.studentId);
    expect(violations).toEqual([{ studentId: 3, expectedGroupNumber: 1, actualGroupNumber: 2 }]);
  });

  it('핀 학생이 응답에서 아예 누락됐으면 actualGroupNumber는 null이다', () => {
    const groups = [{ members: [{ studentId: 1 }] }];
    const pins = [{ studentId: 99, groupNumber: 1 }];
    const violations = findPinViolations(groups, pins, (m) => m.studentId);
    expect(violations).toEqual([{ studentId: 99, expectedGroupNumber: 1, actualGroupNumber: null }]);
  });

  it('모든 핀이 지정된 모둠에 있으면 위반이 없다', () => {
    const groups = [
      { members: [{ studentId: 1 }, { studentId: 2 }] },
      { members: [{ studentId: 3 }] },
    ];
    const pins = [{ studentId: 1, groupNumber: 1 }, { studentId: 3, groupNumber: 2 }];
    expect(findPinViolations(groups, pins, (m) => m.studentId)).toEqual([]);
  });

  it('AI가 한 모둠의 역할을 모두 도우미로 주면 위반으로 잡아낸다', () => {
    const groups = [{
      members: [1, 2, 3, 4].map((studentId) => ({ studentId, role: '도우미' })),
    }];
    expect(findGroupRoleViolations(groups)).toEqual([
      { groupIndex: 0, role: '모둠장', actual: 0, expected: 1 },
      { groupIndex: 0, role: '발표자', actual: 0, expected: 1 },
      { groupIndex: 0, role: '기록자', actual: 0, expected: 1 },
    ]);
  });
});

describe('createOptimalGroups — 학습수준 균형 고려', () => {
  it('한 수준(예: "상")의 학생이 여러 모둠에 걸쳐 고르게 퍼진다', () => {
    // "상" 6명 + "하" 6명, 4인 모둠 3개 — "상" 목표는 [2,2,2]가 되어야 한다.
    const roster = [
      ...Array.from({ length: 6 }, (_, i) => makeStudent(i + 1, '남', { learningLevel: '상' })),
      ...Array.from({ length: 6 }, (_, i) => makeStudent(i + 7, '여', { learningLevel: '하' })),
    ];
    const groups = createOptimalGroups(roster, { groupSize: 4, considerLearningLevel: true });
    const topLevelCounts = groups.map((g) => g.members.filter((m) => m.learningLevel === '상').length);
    expect(topLevelCounts).toEqual([2, 2, 2]);
  });
});

describe('analyzeGroup / generateExpectedOutcome', () => {
  it('내부 연결·성별·학습수준 분포를 계산한다', () => {
    const members = [
      { id: 1, gender: '여', learningLevel: '상' },
      { id: 2, gender: '남', learningLevel: '하' },
    ];
    const positiveLinks = [{ source: 1, target: 2, type: 'play' }];
    const result = analyzeGroup(members, positiveLinks);
    expect(result.internalConnections).toBe(1);
    expect(result.maleCount).toBe(1);
    expect(result.femaleCount).toBe(1);
    expect(typeof result.expectedOutcome).toBe('string');
  });

  it('균형 점수 구간별로 다른 문구를 돌려준다', () => {
    expect(generateExpectedOutcome(90)).toContain('🌟');
    expect(generateExpectedOutcome(65)).toContain('👍');
    expect(generateExpectedOutcome(45)).toContain('⚠️');
    expect(generateExpectedOutcome(10)).toContain('🔧');
  });
});
