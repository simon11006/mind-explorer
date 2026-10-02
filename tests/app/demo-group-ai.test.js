import { describe, it, expect } from 'vitest';
import { demoAiText } from '../../src/app/demo/demo-ai.js';
import { parseFixedGroups } from '../../src/app/demo/demo-group-ai.js';
import { buildDemoDataset, DEMO_STUDENTS } from '../../src/app/demo/demo-seed.js';
import {
  composeBalancedGroups, buildFixedGroupInstructions, applyFixedGroups, describeGroups,
} from '../../src/ui/teacher-relationship/group-balance.js';
import { buildGroupFormationOutputContract } from '../../src/data/relationship-group-strategy.js';
import { findGenderQuotaViolations, findLearningLevelQuotaViolations } from '../../src/ui/teacher-relationship/group-formation.js';

/*
 * 체험 교실(20명: 남 10·여 10)에서 'AI 모둠 구성 추천'이 실제 앱과 같은 길로 동작하는지.
 * 배치는 계산(group-balance.js), 글은 체험용 예시 응답(demo-group-ai.js).
 */
const NOW = Date.parse('2026-10-03T03:00:00Z');
const db = buildDemoDataset({ now: NOW });

// 교사 화면이 만드는 것과 같은 모양의 학생·선택 자료(이번 달 검사 기준).
function demoClass() {
  const month = '2026-10';
  const numberByDocId = Object.fromEntries(Object.keys(db.students).map((id) => [id, db.students[id].number]));
  const students = Object.values(db.students).map((s) => ({ id: s.number, name: s.name, gender: s.gender, learningLevel: s.learningLevel }));
  const links = [];
  Object.values(db.relationshipResults).filter((r) => r.month === month).forEach((r) => {
    Object.entries(r.choices).forEach(([type, ids]) => {
      if (!Array.isArray(ids)) return;
      ids.forEach((id) => { if (numberByDocId[id]) links.push({ source: r.studentNumber, target: numberByDocId[id], type }); });
    });
  });
  return { students, links };
}

function generate(options) {
  const { students, links } = demoClass();
  const fixed = composeBalancedGroups(students, { groupSize: 4, links, ...options });
  const prompt = `모둠 구성\n${buildFixedGroupInstructions(fixed, { links, ...options })}\n${buildGroupFormationOutputContract({
    studentCount: students.length, groupSize: 4, groupSizes: fixed.map((g) => g.length), positiveCount: 1, avoidCount: 1, ...options,
  })}`;
  const result = applyFixedGroups(JSON.parse(demoAiText(prompt)), fixed, { links });
  return { students, links, fixed, prompt, result };
}

describe('체험 교실의 이번 달 교우관계 검사', () => {
  it('월초에도 검사일이 이번 달이다(조회월 목록은 검사일로, 자료 조회는 month로 한다)', () => {
    const kstMonthOf = (value) => new Date(new Date(value).getTime() + 9 * 3600e3).toISOString().slice(0, 7);
    Object.values(db.relationshipResults).forEach((r) => {
      expect(kstMonthOf(r.testDate)).toBe(r.month);
      expect(kstMonthOf(r.createdAt)).toBe(r.month);
    });
    expect(new Set(Object.values(db.relationshipResults).map((r) => r.month))).toEqual(new Set(['2026-10', '2026-09', '2026-03'])); // 이번 달·지난달·학년 초
  });
});

describe('체험 모드 모둠 구성', () => {
  it('프롬프트에 적힌 확정 배치를 그대로 읽는다', () => {
    const { fixed, prompt } = generate({ considerGender: true, considerLearningLevel: true });
    const parsed = parseFixedGroups(prompt);
    expect(parsed.map((g) => g.members.map((m) => m.studentId))).toEqual(fixed.map((g) => g.map((s) => s.id)));
    expect(parsed[0].genderText).toMatch(/남 \d+명·여 \d+명/);
  });

  it('예시 글이 실제 배치에 맞는다 — "(예시) …" 같은 엉뚱한 문장이 없다', () => {
    const { result, fixed } = generate({ considerGender: true });
    expect(result.groups).toHaveLength(fixed.length);
    expect(result.overallStrategy).toContain('남녀 비율');
    expect(result.overallStrategy.length).toBeGreaterThanOrEqual(180); // 화면이 기본 문구를 덧붙이지 않는 길이
    const text = JSON.stringify(result);
    expect(text).not.toContain('(예시)');
    result.groups.forEach((group) => {
      expect(group.members.map((m) => m.role)).toContain('모둠장');
      expect(group.teachingTips).toHaveLength(2);
    });
  });

  it('옵션을 켜면 그 조건을 지키고, 끄면 그 조건에 묶이지 않는다', () => {
    const { students, links } = demoClass();
    const asMembers = (groups) => groups.map((members) => ({ members }));
    const spread = (groups) => { const s = describeGroups(groups, links).map((g) => g.score); return Math.max(...s) - Math.min(...s); };

    const none = generate({}).fixed;
    const gender = generate({ considerGender: true }).fixed;
    const both = generate({ considerGender: true, considerLearningLevel: true }).fixed;

    // 켠 옵션은 반드시 지킨다
    expect(findGenderQuotaViolations(students, asMembers(gender))).toEqual([]);
    expect(findGenderQuotaViolations(students, asMembers(both))).toEqual([]);
    expect(findLearningLevelQuotaViolations(students, asMembers(both))).toEqual([]);
    describeGroups(gender, links).forEach((g) => { expect(g.boys).toBe(2); expect(g.girls).toBe(2); });

    // 옵션에 따라 실제로 다른 배치가 나온다
    const key = (groups) => JSON.stringify(groups.map((g) => g.map((s) => s.id).sort((a, b) => a - b)));
    expect(new Set([key(none), key(gender), key(both)]).size).toBe(3);

    // 어떤 옵션에서든 금지 짝은 없고, 궁합 점수 차는 크지 않다
    [none, gender, both].forEach((groups) => {
      expect(describeGroups(groups, links).reduce((sum, g) => sum + g.avoidPairs, 0)).toBe(0);
      expect(spread(groups)).toBeLessThanOrEqual(25);
    });
    expect(DEMO_STUDENTS).toHaveLength(20);
  });
});
