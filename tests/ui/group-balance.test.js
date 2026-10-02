import { describe, it, expect } from 'vitest';
import {
  evenGroupSizes, composeBalancedGroups, describeGroups, buildFixedGroupInstructions, applyFixedGroups, groupingSignature, brokenPairs,
} from '../../src/ui/teacher-relationship/group-balance.js';
import { findGenderQuotaViolations, findLearningLevelQuotaViolations } from '../../src/ui/teacher-relationship/group-formation.js';

/*
 * AI에게 모둠 배치까지 맡겼더니(2026-10-03 처인초 4-1) '남녀 비율 고려'를 켰는데도 남학생만·
 * 여학생만 모인 모둠이 나오고, 같이 놀고 싶지 않다고 한 짝이 같은 모둠에 들어가고, 궁합 점수가
 * 96점과 33점으로 벌어졌다. 배치는 계산으로 확정하고 AI는 글만 쓰게 바꿨다.
 */

// 남 11명·여 6명 학급. 같은 성별끼리 강하게 뭉쳐 있고(동성 선호), 회피 짝이 몇 쌍 있다.
function makeClass() {
  const students = [];
  for (let i = 1; i <= 17; i += 1) {
    students.push({ id: i, name: `학생${i}`, gender: i <= 11 ? '남' : '여', learningLevel: ['상', '중상', '중', '중하', '하'][i % 5] });
  }
  const links = [];
  const mutual = (a, b, type = 'play') => { links.push({ source: a, target: b, type }, { source: b, target: a, type }); };
  // 남학생 무리
  mutual(1, 2); mutual(1, 3); mutual(2, 3); mutual(4, 5); mutual(4, 6); mutual(5, 6); mutual(7, 8); mutual(9, 10); mutual(10, 11);
  // 여학생 무리
  mutual(12, 13); mutual(12, 14); mutual(13, 14); mutual(15, 16); mutual(16, 17);
  // 성별을 넘는 선택 조금
  links.push({ source: 1, target: 12, type: 'study' }, { source: 15, target: 4, type: 'leader' });
  // 같이 놀고 싶지 않은 짝
  links.push({ source: 2, target: 7, type: 'avoid' }, { source: 13, target: 9, type: 'avoid' }, { source: 16, target: 5, type: 'avoid' }, { source: 8, target: 3, type: 'avoid' });
  return { students, links };
}

const asMembers = (groups) => groups.map((members) => ({ members }));
const scoresOf = (groups, links) => describeGroups(groups, links).map((g) => g.score);

describe('모둠 인원 나누기', () => {
  it('희망 인원으로 나누되 모둠끼리 1명 이내로만 다르다', () => {
    expect(evenGroupSizes(17, 4)).toEqual([5, 4, 4, 4]); // 예전엔 4·4·4·4·1 또는 AI가 4·4·4·3·2
    expect(evenGroupSizes(18, 4)).toEqual([4, 4, 4, 3, 3]);
    expect(evenGroupSizes(24, 4)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(evenGroupSizes(3, 4)).toEqual([3]);
    expect(evenGroupSizes(0, 4)).toEqual([]);
  });
});

describe('composeBalancedGroups', () => {
  it('모든 학생을 정확히 한 번씩 배치한다', () => {
    const { students, links } = makeClass();
    const groups = composeBalancedGroups(students, { groupSize: 4, links });
    expect(groups.map((g) => g.length)).toEqual([5, 4, 4, 4]);
    expect(groups.flat().map((s) => s.id).sort((a, b) => a - b)).toEqual(students.map((s) => s.id));
  });

  it("'남녀 비율 고려'를 켜면 한 성별만 모인 모둠이 없다", () => {
    const { students, links } = makeClass();
    const groups = composeBalancedGroups(students, { groupSize: 4, links, considerGender: true });
    expect(findGenderQuotaViolations(students, asMembers(groups))).toEqual([]);
    describeGroups(groups, links).forEach((group) => {
      expect(group.boys).toBeGreaterThan(0);
      expect(group.girls).toBeGreaterThan(0);
    });
  });

  it("'학습 수준 고려'를 켜면 수준이 모둠마다 고르게 나뉜다", () => {
    const { students, links } = makeClass();
    const groups = composeBalancedGroups(students, { groupSize: 4, links, considerGender: true, considerLearningLevel: true });
    expect(findLearningLevelQuotaViolations(students, asMembers(groups))).toEqual([]);
    expect(findGenderQuotaViolations(students, asMembers(groups))).toEqual([]);
  });

  it("'같이 놀고 싶지 않은 짝'은 서로 다른 모둠에 둔다", () => {
    const { students, links } = makeClass();
    for (const options of [{}, { considerGender: true }, { considerGender: true, considerLearningLevel: true }]) {
      const groups = composeBalancedGroups(students, { groupSize: 4, links, ...options });
      expect(describeGroups(groups, links).reduce((sum, g) => sum + g.avoidPairs, 0)).toBe(0);
    }
  });

  it('궁합 점수가 모둠끼리 크게 벌어지지 않는다(최고·최저 차 25점 이내)', () => {
    const { students, links } = makeClass();
    for (const options of [{}, { considerGender: true }]) {
      const scores = scoresOf(composeBalancedGroups(students, { groupSize: 4, links, ...options }), links);
      expect(Math.max(...scores) - Math.min(...scores)).toBeLessThanOrEqual(25);
    }
  });

  it('수동 배치한 학생은 지정한 모둠에서 움직이지 않는다', () => {
    const { students, links } = makeClass();
    const pins = [{ studentId: 2, groupNumber: 3 }, { studentId: 7, groupNumber: 3 }]; // 금지 짝이지만 교사가 지정
    const groups = composeBalancedGroups(students, { groupSize: 4, links, pins, considerGender: true });
    expect(groups[2].map((s) => s.id)).toEqual(expect.arrayContaining([2, 7]));
  });

  it('직접 지정한 모둠별 인원을 그대로 지킨다', () => {
    const { students, links } = makeClass();
    const groups = composeBalancedGroups(students, { groupSizes: [6, 6, 5], links });
    expect(groups.map((g) => g.length)).toEqual([6, 6, 5]);
  });

  it('같은 입력이면 항상 같은 결과다', () => {
    const { students, links } = makeClass();
    const ids = () => composeBalancedGroups(students, { groupSize: 4, links, considerGender: true }).map((g) => g.map((s) => s.id));
    expect(ids()).toEqual(ids());
  });
});

// '모둠 생성'을 다시 눌러도 똑같은 모둠만 나오던 문제(2026-10-02). 다시 만들 때는 이미 보여 준
// 배치를 빼고, 조건(옵션·금지 짝 분리)은 그대로 지키는 다른 배치를 고른다.
describe('재생성 — 조건을 지키는 다른 배치', () => {
  const options = { groupSize: 4, considerGender: true, considerLearningLevel: true };

  it('배치의 지문은 모둠 번호·학생 순서와 상관없다', () => {
    expect(groupingSignature([[{ id: 3 }, { id: 1 }], [{ id: 2 }, { id: 4 }]])).toBe(groupingSignature([[4, 2], [1, 3]]));
    expect(groupingSignature([[1, 2], [3, 4]])).not.toBe(groupingSignature([[1, 3], [2, 4]]));
  });

  it('다시 만들 때마다 앞서 보여 준 배치와 다른 배치가 나오고, 조건은 계속 지킨다', () => {
    const { students, links } = makeClass();
    const seen = [];
    let groups = composeBalancedGroups(students, { ...options, links });
    const first = describeGroups(groups, links);
    for (let round = 1; round <= 5; round += 1) {
      seen.unshift(groupingSignature(groups)); // 최근 것부터
      groups = composeBalancedGroups(students, { ...options, links, seed: 1000 + round, exclude: seen });
      expect(seen).not.toContain(groupingSignature(groups));
      // 두 학생만 맞바꾼 배치(갈라지는 짝이 많아야 7쌍)보다 더 많이 바뀐다
      expect(brokenPairs(groups, seen[0])).toBeGreaterThan(7);
      expect(groups.map((g) => g.length)).toEqual([5, 4, 4, 4]);
      expect(groups.flat().map((s) => s.id).sort((a, b) => a - b)).toEqual(students.map((s) => s.id));
      expect(findGenderQuotaViolations(students, asMembers(groups))).toEqual([]);
      expect(findLearningLevelQuotaViolations(students, asMembers(groups))).toEqual([]);
      const described = describeGroups(groups, links);
      expect(described.reduce((sum, g) => sum + g.avoidPairs, 0)).toBe(0);
      const scores = described.map((g) => g.score);
      expect(Math.max(...scores) - Math.min(...scores)).toBeLessThanOrEqual(25);
      // 가장 좋은 배치에서 평균 궁합이 크게 떨어지지 않는다
      const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
      expect(mean(scores)).toBeGreaterThanOrEqual(mean(first.map((g) => g.score)) - 8);
    }
  });

  it('갈라진 짝 세기: 같은 배치는 0, 두 학생을 맞바꾸면 그 둘의 옛 짝만큼', () => {
    const previous = groupingSignature([[1, 2, 3, 4], [5, 6, 7, 8]]);
    expect(brokenPairs([[4, 3, 2, 1], [8, 7, 6, 5]], previous)).toBe(0);
    expect(brokenPairs([[1, 2, 3, 5], [4, 6, 7, 8]], previous)).toBe(6);
  });

  it('씨앗이 다르면 처음부터 다른 배치가 나올 수 있고, 씨앗이 같으면 같은 배치다', () => {
    const { students, links } = makeClass();
    const sign = (seed) => groupingSignature(composeBalancedGroups(students, { ...options, links, seed }));
    expect(sign(7)).toBe(sign(7));
  });

  it('수동 배치한 학생은 재생성해도 지정한 모둠에 남는다', () => {
    const { students, links } = makeClass();
    const pins = [{ studentId: 1, groupNumber: 2 }, { studentId: 12, groupNumber: 2 }];
    const base = composeBalancedGroups(students, { ...options, links, pins });
    const again = composeBalancedGroups(students, { ...options, links, pins, seed: 5, exclude: [groupingSignature(base)] });
    expect(again[1].map((s) => s.id)).toEqual(expect.arrayContaining([1, 12]));
    expect(groupingSignature(again)).not.toBe(groupingSignature(base));
  });

  it('바꿀 여지가 없으면(모둠이 하나) 같은 배치를 그대로 돌려준다', () => {
    const students = [1, 2, 3].map((id) => ({ id, name: `학생${id}`, gender: '남' }));
    const base = composeBalancedGroups(students, { groupSize: 4, links: [] });
    const again = composeBalancedGroups(students, { groupSize: 4, links: [], seed: 3, exclude: [groupingSignature(base)] });
    expect(groupingSignature(again)).toBe(groupingSignature(base));
  });
});

describe('성격 궁합도 배치와 점수에 들어간다', () => {
  const P = (extraversion, agreeableness, neuroticism) => ({ extraversion, agreeableness, conscientiousness: 3, neuroticism, openness: 3 });

  it('학생에 성격돋보기 점수가 있으면 모둠 설명에 성격 궁합 점수가 나온다', () => {
    const students = [1, 2, 3, 4].map((id) => ({ id, name: `학생${id}`, gender: '남', personalityData: P(3, 4, 2) }));
    const [group] = describeGroups([students], []);
    expect(group.relationshipScore).toBe(50);
    expect(group.personalityScore).toBeGreaterThan(60);
    expect(group.score).toBe(Math.round(0.6 * 50 + 0.4 * group.personalityScore));
    expect(buildFixedGroupInstructions([students], { links: [] })).toMatch(/성격 궁합 \d+점/);
  });

  it('관계가 같다면, 예민한 학생들이 한 모둠에 몰리지 않게 나눈다', () => {
    // 서로 아무도 고르지 않은 8명: 4명은 다정·차분, 4명은 예민 — 2개 모둠
    const students = [];
    for (let id = 1; id <= 8; id += 1) students.push({ id, name: `학생${id}`, gender: '남', personalityData: id <= 4 ? P(3, 5, 1) : P(3, 2, 5) });
    const groups = composeBalancedGroups(students, { groupSize: 4, links: [] });
    const scores = describeGroups(groups, []).map((g) => g.score);
    expect(Math.abs(scores[0] - scores[1])).toBeLessThanOrEqual(3);
    groups.forEach((group) => expect(group.filter((s) => s.id > 4).length).toBe(2));
  });
});

describe('AI에게는 글만 쓰게 한다', () => {
  const { students, links } = makeClass();
  const fixed = composeBalancedGroups(students, { groupSize: 4, links, considerGender: true });

  it('프롬프트에 확정된 배치와 사실(궁합 점수·남녀 구성)을 적는다', () => {
    const text = buildFixedGroupInstructions(fixed, { links, considerGender: true });
    expect(text).toContain('절대 바꾸지 마세요');
    expect(text).toContain('1모둠:');
    expect(text).toMatch(/궁합 \d+점/);
    expect(text).toMatch(/남 \d명·여 \d명/);
    expect(text).toContain('남녀 비율을 모둠마다 고르게');
  });

  it('AI가 학생을 다른 모둠으로 옮겨 답해도 배치는 확정한 그대로다', () => {
    const shuffled = {
      overallStrategy: '전략',
      groups: [{ groupNumber: 1, members: students.slice(0, 9).map((s) => ({ studentId: s.id, studentName: s.name, role: '모둠장' })), groupCharacteristics: '엉뚱한 설명', teachingTips: ['팁'] }],
    };
    const result = applyFixedGroups(shuffled, fixed, { links });
    expect(result.groups.map((g) => g.members.map((m) => m.studentId))).toEqual(fixed.map((g) => g.map((s) => s.id)));
    expect(result.groups[0].groupCharacteristics).not.toBe('엉뚱한 설명'); // 다른 학생 이야기는 버린다
    expect(result.overallStrategy).toBe('전략');
  });

  it('AI가 배치를 그대로 돌려주면 역할·설명·지도 팁을 쓴다', () => {
    const faithful = {
      groups: fixed.map((group, i) => ({
        groupNumber: i + 1,
        members: group.map((s, k) => ({ studentId: s.id, studentName: s.name, role: k === 0 ? '모둠장' : '이상한역할' })),
        groupCharacteristics: `설명${i + 1}`,
        teachingTips: [`팁${i + 1}`],
      })),
    };
    const result = applyFixedGroups(faithful, fixed, { links, fallbackRoles: (members) => new Map(members.map((s) => [s.id, '기록자'])) });
    expect(result.groups[1].groupCharacteristics).toBe('설명2');
    expect(result.groups[1].teachingTips).toEqual(['팁2']);
    expect(result.groups[0].members[0].role).toBe('모둠장');
    expect(result.groups[0].members[1].role).toBe('기록자'); // 유효하지 않은 역할은 대체
  });
});
