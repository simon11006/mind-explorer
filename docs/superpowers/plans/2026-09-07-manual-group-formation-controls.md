# 모둠 구성 수동 배치 + 인원 지정 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 교우관계 탭 "AI 모둠 구성 추천"에서 (1) 특정 학생을 특정 모둠에 수동으로 미리 배치하고 AI/로컬 알고리즘이 나머지를 채우는 기능, (2) 모둠 수와 모둠별 인원을 직접 지정하는 기능을 추가한다. 두 기능은 동시에 사용 가능해야 한다.

**Architecture:** `createOptimalGroups`(순수 함수, `group-formation.js`)를 위치 인자에서 옵션 객체로 바꾸고 `groupSizes`/`pins`를 받도록 확장한다. 새 React 컴포넌트 `GroupFormationControls.jsx`가 이 값을 UI로 수집해 `manualConfig`로 넘기면, classic 함수(`generateGroupsWithAI` → `callGeminiForGroupFormation`)가 이를 AI 프롬프트의 "필수 조건" 섹션에 반영하고, AI 응답을 같은 기준으로 사후 검증(위반 시 재시도 → 그래도 실패하면 로컬 알고리즘 폴백)한다.

**Tech Stack:** React(함수 컴포넌트 + hooks), Vitest + @testing-library/react, 기존 classic(ESM) 브릿지 패턴.

**Spec:** `docs/superpowers/specs/2026-09-07-manual-group-formation-controls-design.md`

---

## 사전 확인 사항 (구현 시작 전 1회)

- `git status`로 작업 트리가 깨끗한지 확인한다. 더러우면 사용자에게 알리고 중단한다.
- `node tools/check-syntax.mjs`를 한 번 실행해 시작 시점 기준선이 깨끗한지 확인한다(275개+ 파일 통과).

---

## Task 1: `createOptimalGroups`를 옵션 객체 시그니처로 변경

**Files:**
- Modify: `src/ui/teacher-relationship/group-formation.js:226-295` (`createOptimalGroups` 함수 정의)
- Modify: `tests/ui/group-formation.test.js` (기존 13개 테스트의 호출부)

지금 시그니처는 `createOptimalGroups(students, groupSize, considerGender, considerLearningLevel = false, links = [])`다. 앞으로 `groupSizes`(명시적 모둠별 인원 배열)와 `pins`(수동 배치)를 추가로 받아야 하는데, 위치 인자를 더 늘리면 호출부가 읽기 어려워지므로 옵션 객체로 바꾼다.

- [ ] **Step 1: 기존 테스트 13개의 호출부를 옵션 객체 형태로 바꾼다(실패할 것을 예상하고 먼저 바꿈)**

`tests/ui/group-formation.test.js`에서 `createOptimalGroups(...)`를 호출하는 모든 자리(9곳: 25~120번째 줄 describe 블록, 142~148번째 줄 findGenderQuotaViolations 테스트 내부, 167~177번째 줄 학습수준 describe 블록)를 아래처럼 옵션 객체로 바꾼다. 정확히 이렇게 치환한다(각 파라미터 이름을 그대로 씀):

```js
// 예시 1 (25번째 줄 근처): createOptimalGroups(makeReportedRoster(), 4, true, false, links)
createOptimalGroups(makeReportedRoster(), { groupSize: 4, considerGender: true, links })

// 예시 2 (53번째 줄): createOptimalGroups(roster, 4, true, false, [])
createOptimalGroups(roster, { groupSize: 4, considerGender: true })

// 예시 3 (63번째 줄): createOptimalGroups(roster, 3, true, false, [])
createOptimalGroups(roster, { groupSize: 3, considerGender: true })

// 예시 4 (72번째 줄): createOptimalGroups(roster, 2, true, false, [])
createOptimalGroups(roster, { groupSize: 2, considerGender: true })

// 예시 5 (88번째 줄): createOptimalGroups(makeReportedRoster(), 4, false, false, links)
createOptimalGroups(makeReportedRoster(), { groupSize: 4, links })

// 예시 6 (97번째 줄): createOptimalGroups(roster, 4, false, false, links)
createOptimalGroups(roster, { groupSize: 4, links })

// 예시 7 (115번째 줄): createOptimalGroups(roster, 2, true, false, links)
createOptimalGroups(roster, { groupSize: 2, considerGender: true, links })

// 예시 8 (144번째 줄): createOptimalGroups(students, 4, true, false, [])
createOptimalGroups(students, { groupSize: 4, considerGender: true })

// 예시 9 (174번째 줄): createOptimalGroups(roster, 4, false, true, [])
createOptimalGroups(roster, { groupSize: 4, considerLearningLevel: true })
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: FAIL — `createOptimalGroups`가 아직 두 번째 인자를 숫자(groupSize)로 기대하므로 `groupSize`가 `undefined`가 되어 `numGroups`가 `NaN`이 되고 다수 테스트가 깨진다.

- [ ] **Step 3: `createOptimalGroups` 구현을 옵션 객체로 변경**

`src/ui/teacher-relationship/group-formation.js`의 226번째 줄부터 시작하는 함수 정의를:

```js
export function createOptimalGroups(students, groupSize, considerGender, considerLearningLevel = false, links = []) {
  const groups = [];
  const remainingStudents = [...students];
  const numGroups = Math.ceil(students.length / groupSize);
  if (numGroups === 0) return groups;

  const avoidLinks = links.filter(l => l.type === 'avoid');
  const positiveLinks = links.filter(l => l.type !== 'avoid');
  const leaderLinks = links.filter(l => l.type === 'leader');

  // 자리 배정 먼저: 모둠별 크기를 미리 확정하고(마지막 모둠만 나머지 인원), 성별·학습수준
  // 목표 인원을 그 크기 비례로 나눠둔다. 사람 채우기는 이 목표를 만족하는 후보들 중에서만
  // 관계·성격 점수로 고른다.
  const groupSizes = Array.from({ length: numGroups }, (_, i) => (
    i < numGroups - 1 ? groupSize : students.length - groupSize * (numGroups - 1)
  ));
  const genderQuotas = considerGender
    ? computeCategoryQuotas(students, genderOf, GENDER_CATEGORIES, groupSizes)
    : null;
  const levelQuotas = considerLearningLevel
    ? computeCategoryQuotas(students, learningLevelOf, LEARNING_LEVEL_CATEGORIES, groupSizes)
    : null;

  for (let i = 0; i < numGroups; i++) {
    const group = [];
    const targetSize = groupSizes[i];

    if (remainingStudents.length === 0) break;

    // 첫 번째 학생부터 목표 인원을 존중해야 한다 — 안 그러면 계획이 첫 자리부터 어긋난다
    // (예: 이 모둠의 여학생 목표가 0인데 리더십만 보고 여학생을 먼저 뽑아버리면, 이후
    // 자리들이 그 어긋남을 못 바로잡을 수도 있다). 그래서 모든 자리(첫 자리 포함)를 같은
    // 후보 풀 좁히기 절차를 거치게 하고, 그 안에서만 선택 기준(첫 자리=리더십, 이후=관계·
    // 성격 점수)을 다르게 적용한다.
    while (group.length < targetSize && remainingStudents.length > 0) {
      let candidatePool = remainingStudents;
      if (genderQuotas) candidatePool = applyCategoryQuota(candidatePool, group, genderQuotas[i], genderOf);
      if (levelQuotas) candidatePool = applyCategoryQuota(candidatePool, group, levelQuotas[i], learningLevelOf);

      let chosen;
      if (group.length === 0) {
        // 첫 번째 학생: 리더 지명 횟수 기준으로 선택
        const sortedByLeadership = [...candidatePool].sort((a, b) => {
          const aCount = leaderLinks.filter(l => l.target === a.id).length;
          const bCount = leaderLinks.filter(l => l.target === b.id).length;
          return bCount - aCount;
        });
        chosen = sortedByLeadership[0];
      } else {
        let bestScore = -Infinity;
        chosen = candidatePool[0];
        for (const candidate of candidatePool) {
          const s = scoreCandidateForGroup(candidate, group, { avoidLinks, positiveLinks });
          if (s > bestScore) {
            bestScore = s;
            chosen = candidate;
          }
        }
      }

      group.push(chosen);
      remainingStudents.splice(remainingStudents.indexOf(chosen), 1);
    }

    const groupAnalysis = analyzeGroup(group, positiveLinks);
    groups.push({ id: i + 1, members: group, analysis: groupAnalysis });
  }

  return groups;
}
```

로 통째로 바꾼다:

```js
export function createOptimalGroups(students, {
  groupSize = 4,
  considerGender = false,
  considerLearningLevel = false,
  links = [],
} = {}) {
  const groups = [];
  const remainingStudents = [...students];
  const numGroups = Math.ceil(students.length / groupSize);
  if (numGroups === 0) return groups;

  const avoidLinks = links.filter(l => l.type === 'avoid');
  const positiveLinks = links.filter(l => l.type !== 'avoid');
  const leaderLinks = links.filter(l => l.type === 'leader');

  // 자리 배정 먼저: 모둠별 크기를 미리 확정하고(마지막 모둠만 나머지 인원), 성별·학습수준
  // 목표 인원을 그 크기 비례로 나눠둔다. 사람 채우기는 이 목표를 만족하는 후보들 중에서만
  // 관계·성격 점수로 고른다.
  const groupSizes = Array.from({ length: numGroups }, (_, i) => (
    i < numGroups - 1 ? groupSize : students.length - groupSize * (numGroups - 1)
  ));
  const genderQuotas = considerGender
    ? computeCategoryQuotas(students, genderOf, GENDER_CATEGORIES, groupSizes)
    : null;
  const levelQuotas = considerLearningLevel
    ? computeCategoryQuotas(students, learningLevelOf, LEARNING_LEVEL_CATEGORIES, groupSizes)
    : null;

  for (let i = 0; i < numGroups; i++) {
    const group = [];
    const targetSize = groupSizes[i];

    if (remainingStudents.length === 0) break;

    // 첫 번째 학생부터 목표 인원을 존중해야 한다 — 안 그러면 계획이 첫 자리부터 어긋난다
    // (예: 이 모둠의 여학생 목표가 0인데 리더십만 보고 여학생을 먼저 뽑아버리면, 이후
    // 자리들이 그 어긋남을 못 바로잡을 수도 있다). 그래서 모든 자리(첫 자리 포함)를 같은
    // 후보 풀 좁히기 절차를 거치게 하고, 그 안에서만 선택 기준(첫 자리=리더십, 이후=관계·
    // 성격 점수)을 다르게 적용한다.
    while (group.length < targetSize && remainingStudents.length > 0) {
      let candidatePool = remainingStudents;
      if (genderQuotas) candidatePool = applyCategoryQuota(candidatePool, group, genderQuotas[i], genderOf);
      if (levelQuotas) candidatePool = applyCategoryQuota(candidatePool, group, levelQuotas[i], learningLevelOf);

      let chosen;
      if (group.length === 0) {
        // 첫 번째 학생: 리더 지명 횟수 기준으로 선택
        const sortedByLeadership = [...candidatePool].sort((a, b) => {
          const aCount = leaderLinks.filter(l => l.target === a.id).length;
          const bCount = leaderLinks.filter(l => l.target === b.id).length;
          return bCount - aCount;
        });
        chosen = sortedByLeadership[0];
      } else {
        let bestScore = -Infinity;
        chosen = candidatePool[0];
        for (const candidate of candidatePool) {
          const s = scoreCandidateForGroup(candidate, group, { avoidLinks, positiveLinks });
          if (s > bestScore) {
            bestScore = s;
            chosen = candidate;
          }
        }
      }

      group.push(chosen);
      remainingStudents.splice(remainingStudents.indexOf(chosen), 1);
    }

    const groupAnalysis = analyzeGroup(group, positiveLinks);
    groups.push({ id: i + 1, members: group, analysis: groupAnalysis });
  }

  return groups;
}
```

(이 시점에서는 로직 변경 없이 시그니처만 옵션 객체로 바뀐 상태 — `groupSizes`/`pins`는 Task 2에서 추가한다.)

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: PASS (13개 모두)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-relationship/group-formation.js tests/ui/group-formation.test.js
git commit -m "refactor: createOptimalGroups를 옵션 객체 시그니처로 변경"
```

---

## Task 2: `createOptimalGroups`에 `groupSizes`(모둠별 인원 지정)와 `pins`(수동 배치) 지원 추가

**Files:**
- Modify: `src/ui/teacher-relationship/group-formation.js` (`createOptimalGroups`)
- Modify: `tests/ui/group-formation.test.js` (신규 테스트 추가)

- [ ] **Step 1: 실패하는 테스트를 먼저 작성**

`tests/ui/group-formation.test.js`의 `describe('createOptimalGroups — 성별 균형 고려(자리 배정 먼저)', ...)` 블록이 끝나는 `});`(현재 121번째 줄) 바로 뒤에 새 describe 블록을 추가한다:

```js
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
});
```

이 파일 맨 위 import 줄(`import { describe, it, expect } from 'vitest';`)을 `import { describe, it, expect, vi } from 'vitest';`로 바꿔 `vi.spyOn`을 쓸 수 있게 한다.

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: FAIL — `groupSizes`/`pins` 옵션이 아직 무시되므로 `groupSize`가 `undefined`가 되어 다수 실패.

- [ ] **Step 3: `createOptimalGroups`에 `groupSizes`/`pins` 지원 구현**

`src/ui/teacher-relationship/group-formation.js`에서 Task 1로 만든 `createOptimalGroups` 전체를 아래로 교체한다:

```js
export function createOptimalGroups(students, {
  groupSize = 4,
  groupSizes = null,
  considerGender = false,
  considerLearningLevel = false,
  links = [],
  pins = [],
} = {}) {
  const groups = [];
  const remainingStudents = [...students];
  const numGroups = groupSizes ? groupSizes.length : Math.ceil(students.length / groupSize);
  if (numGroups === 0) return groups;

  const avoidLinks = links.filter(l => l.type === 'avoid');
  const positiveLinks = links.filter(l => l.type !== 'avoid');
  const leaderLinks = links.filter(l => l.type === 'leader');

  // 자리 배정 먼저: 모둠별 크기를 미리 확정하고(직접 지정했으면 그대로, 아니면 균등 계산),
  // 성별·학습수준 목표 인원을 그 크기 비례로 나눠둔다. 사람 채우기는 이 목표를 만족하는
  // 후보들 중에서만 관계·성격 점수로 고른다.
  const resolvedGroupSizes = groupSizes || Array.from({ length: numGroups }, (_, i) => (
    i < numGroups - 1 ? groupSize : students.length - groupSize * (numGroups - 1)
  ));
  const genderQuotas = considerGender
    ? computeCategoryQuotas(students, genderOf, GENDER_CATEGORIES, resolvedGroupSizes)
    : null;
  const levelQuotas = considerLearningLevel
    ? computeCategoryQuotas(students, learningLevelOf, LEARNING_LEVEL_CATEGORIES, resolvedGroupSizes)
    : null;

  // 수동 배치(pins)를 각 모둠에 먼저 채운다. 정원을 넘는 핀은 무시하고 경고만 남긴다
  // (정상 흐름에선 UI가 이미 막으므로 발생하지 않아야 하는 방어 코드).
  const byId = new Map(students.map(s => [s.id, s]));
  const groupArrays = Array.from({ length: numGroups }, () => []);
  pins.forEach(({ studentId, groupNumber }) => {
    const student = byId.get(studentId);
    const groupIndex = groupNumber - 1;
    if (!student || groupIndex < 0 || groupIndex >= numGroups) return;
    if (groupArrays[groupIndex].length >= resolvedGroupSizes[groupIndex]) {
      console.warn(`모둠 구성: ${groupNumber}모둠 정원을 넘는 핀은 무시합니다(학생 ${studentId}).`);
      return;
    }
    const idxInRemaining = remainingStudents.indexOf(student);
    if (idxInRemaining === -1) return; // 이미 배치됨(중복 핀 등)
    groupArrays[groupIndex].push(student);
    remainingStudents.splice(idxInRemaining, 1);
  });

  for (let i = 0; i < numGroups; i++) {
    const group = groupArrays[i];
    const targetSize = resolvedGroupSizes[i];

    if (remainingStudents.length === 0 && group.length === 0) continue;

    // 첫 번째 학생부터 목표 인원을 존중해야 한다 — 안 그러면 계획이 첫 자리부터 어긋난다
    // (예: 이 모둠의 여학생 목표가 0인데 리더십만 보고 여학생을 먼저 뽑아버리면, 이후
    // 자리들이 그 어긋남을 못 바로잡을 수도 있다). 그래서 모든 자리(첫 자리 포함)를 같은
    // 후보 풀 좁히기 절차를 거치게 하고, 그 안에서만 선택 기준(첫 자리=리더십, 이후=관계·
    // 성격 점수)을 다르게 적용한다. 핀으로 이미 채워진 모둠은 group.length가 0이 아니므로
    // 자동으로 "관계·성격 점수 기반 선택"으로 넘어간다 — 별도 분기 없이 "나머지는 알고리즘이
    // 채운다"가 그대로 재현된다.
    while (group.length < targetSize && remainingStudents.length > 0) {
      let candidatePool = remainingStudents;
      if (genderQuotas) candidatePool = applyCategoryQuota(candidatePool, group, genderQuotas[i], genderOf);
      if (levelQuotas) candidatePool = applyCategoryQuota(candidatePool, group, levelQuotas[i], learningLevelOf);

      let chosen;
      if (group.length === 0) {
        // 첫 번째 학생: 리더 지명 횟수 기준으로 선택
        const sortedByLeadership = [...candidatePool].sort((a, b) => {
          const aCount = leaderLinks.filter(l => l.target === a.id).length;
          const bCount = leaderLinks.filter(l => l.target === b.id).length;
          return bCount - aCount;
        });
        chosen = sortedByLeadership[0];
      } else {
        let bestScore = -Infinity;
        chosen = candidatePool[0];
        for (const candidate of candidatePool) {
          const s = scoreCandidateForGroup(candidate, group, { avoidLinks, positiveLinks });
          if (s > bestScore) {
            bestScore = s;
            chosen = candidate;
          }
        }
      }

      group.push(chosen);
      remainingStudents.splice(remainingStudents.indexOf(chosen), 1);
    }

    const groupAnalysis = analyzeGroup(group, positiveLinks);
    groups.push({ id: i + 1, members: group, analysis: groupAnalysis });
  }

  return groups;
}
```

- [ ] **Step 4: 전체 group-formation 테스트 통과 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: PASS (19개: 기존 13개 + 신규 6개)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-relationship/group-formation.js tests/ui/group-formation.test.js
git commit -m "feat: createOptimalGroups에 모둠별 인원 지정(groupSizes)과 수동 배치(pins) 추가"
```

---

## Task 3: AI 응답 사후 검증 함수 `findGroupSizeViolations`/`findPinViolations` 추가

**Files:**
- Modify: `src/ui/teacher-relationship/group-formation.js`
- Modify: `tests/ui/group-formation.test.js`

- [ ] **Step 1: 실패하는 테스트를 먼저 작성**

`tests/ui/group-formation.test.js`에서 `describe('findGenderQuotaViolations — AI가 만든 모둠 사후 검증', ...)` 블록이 끝나는 `});`(현재 165번째 줄 근처, Task 1/2 적용 후 줄 번호는 밀림 — "AI가 만든 모둠 사후 검증" describe의 닫는 줄을 찾아 그 바로 뒤에 추가) 뒤에 새 describe를 추가한다. import 줄도 `findGroupSizeViolations, findPinViolations`를 추가한다:

```js
import {
  createOptimalGroups, analyzeGroup, generateExpectedOutcome,
  findGenderQuotaViolations, findLearningLevelQuotaViolations,
  findGroupSizeViolations, findPinViolations,
} from '../../src/ui/teacher-relationship/group-formation.js';
```

```js
describe('findGroupSizeViolations / findPinViolations — 모둠별 인원·수동 배치 사후 검증', () => {
  it('AI가 지정된 모둠 크기를 어기면 위반으로 잡아낸다', () => {
    const groups = [
      { members: [{ studentId: 1 }, { studentId: 2 }, { studentId: 3 }] }, // 3명(목표 3) — 통과
      { members: [{ studentId: 4 }, { studentId: 5 }] }, // 2명(목표 5) — 위반
    ];
    const violations = findGroupSizeViolations(groups, [3, 5]);
    expect(violations).toEqual([{ groupIndex: 1, actual: 2, expected: 5 }]);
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
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: FAIL — `findGroupSizeViolations`/`findPinViolations`가 정의되지 않음(import 에러 또는 undefined 호출 에러).

- [ ] **Step 3: 두 함수 구현**

`src/ui/teacher-relationship/group-formation.js`에서 `export function findLearningLevelQuotaViolations(...)` 함수(현재 132~134번째 줄) 바로 뒤에 아래를 추가한다:

```js
// AI가 지정된 모둠별 정확한 인원수(groupSizes)를 어겼는지 검사한다. considerGender/
// considerLearningLevel 위반 검사와 같은 자리에서 같은 패턴으로 쓰인다 — 위반이 있으면
// 재시도 후 그래도 안 되면 로컬 알고리즘(createOptimalGroups, groupSizes 100% 보장)으로
// 폴백한다.
export function findGroupSizeViolations(groups, expectedGroupSizes) {
  const violations = [];
  expectedGroupSizes.forEach((expected, groupIndex) => {
    const actual = (groups[groupIndex]?.members || []).length;
    if (actual !== expected) violations.push({ groupIndex, actual, expected });
  });
  return violations;
}

// 수동 배치(pins)로 지정한 학생이 AI 응답에서 실제로 그 모둠 번호에 있는지 검사한다.
// groupNumber는 1-based(핀·groups 배열 모두 동일 규약). 학생을 아예 못 찾으면
// actualGroupNumber는 null이다.
export function findPinViolations(groups, pins, idOf = (m) => m.id) {
  const violations = [];
  pins.forEach(({ studentId, groupNumber }) => {
    let actualGroupNumber = null;
    groups.forEach((group, groupIndex) => {
      const found = (group.members || []).some((member) => idOf(member) === studentId);
      if (found) actualGroupNumber = groupIndex + 1;
    });
    if (actualGroupNumber !== groupNumber) {
      violations.push({ studentId, expectedGroupNumber: groupNumber, actualGroupNumber });
    }
  });
  return violations;
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/group-formation.test.js`
Expected: PASS (24개: 기존 19개 + 신규 5개)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-relationship/group-formation.js tests/ui/group-formation.test.js
git commit -m "feat: AI 모둠 결과의 모둠 크기·수동 배치 위반을 검증하는 함수 추가"
```

---

## Task 4: 프롬프트 빌더 — `buildManualPlacementInstructions` + `buildGroupFormationOutputContract` 확장

**Files:**
- Modify: `src/data/relationship-group-strategy.js`
- Modify: `tests/data/relationship-group-strategy.test.js`

- [ ] **Step 1: 실패하는 테스트를 먼저 작성**

`tests/data/relationship-group-strategy.test.js`의 import 줄을:

```js
import {
  buildGroupFormationFallbackStrategy,
  buildGroupFormationOutputContract,
  ensureDetailedGroupStrategy,
} from '../../src/data/relationship-group-strategy.js';
```

이걸로 바꾼다:

```js
import {
  buildGroupFormationFallbackStrategy,
  buildGroupFormationOutputContract,
  buildManualPlacementInstructions,
  ensureDetailedGroupStrategy,
} from '../../src/data/relationship-group-strategy.js';
```

파일 맨 끝(`describe` 블록이 끝나는 마지막 `});` 뒤)에 새 describe를 추가한다:

```js
describe('buildManualPlacementInstructions', () => {
  const students = [
    { id: 1, name: '권율' },
    { id: 2, name: '지우' },
  ];

  it('groupSizes가 있으면 모둠별 인원 표를 만든다', () => {
    const text = buildManualPlacementInstructions({ groupSizes: [3, 5, 4], pins: [], students });
    expect(text).toContain('모둠 인원 지정');
    expect(text).toContain('1모둠: 3명');
    expect(text).toContain('2모둠: 5명');
    expect(text).toContain('3모둠: 4명');
  });

  it('pins가 있으면 학생별 지정 모둠 목록을 만든다', () => {
    const text = buildManualPlacementInstructions({
      groupSizes: null,
      pins: [{ studentId: 1, groupNumber: 2 }],
      students,
    });
    expect(text).toContain('수동 배치');
    expect(text).toContain('1번 권율');
    expect(text).toContain('2모둠');
  });

  it('groupSizes와 pins가 모두 없으면 빈 문자열을 돌려준다', () => {
    expect(buildManualPlacementInstructions({ groupSizes: null, pins: [], students })).toBe('');
  });

  it('groupSizes와 pins가 함께 있으면 두 섹션 모두 포함한다', () => {
    const text = buildManualPlacementInstructions({
      groupSizes: [3, 3],
      pins: [{ studentId: 2, groupNumber: 1 }],
      students,
    });
    expect(text).toContain('모둠 인원 지정');
    expect(text).toContain('수동 배치');
    expect(text).toContain('2번 지우');
  });
});

describe('buildGroupFormationOutputContract — groupSizes 지정', () => {
  it('groupSizes가 있으면 정확한 인원수를 요구하고 groupSize±1 문구는 쓰지 않는다', () => {
    const contract = buildGroupFormationOutputContract({ ...CONTEXT, groupSizes: [3, 5, 4, 4] });
    expect(contract).toContain('정확히');
    expect(contract).not.toContain('나눈 나머지');
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run tests/data/relationship-group-strategy.test.js`
Expected: FAIL — `buildManualPlacementInstructions`가 없어서 import 에러.

- [ ] **Step 3: `buildManualPlacementInstructions` 추가 + `buildGroupFormationOutputContract` 확장**

`src/data/relationship-group-strategy.js`의 `buildGroupFormationOutputContract` 함수 전체(1~39번째 줄)를 아래로 교체한다:

```js
export function buildGroupFormationOutputContract({
  studentCount,
  groupSize,
  groupSizes = null,
  positiveCount,
  avoidCount,
  considerGender = false,
  considerLearningLevel = false,
}) {
  const expectedGroupCount = groupSizes ? groupSizes.length : Math.ceil(studentCount / groupSize);
  const optionText = [
    considerGender ? '성별 균형' : '',
    considerLearningLevel ? '학습수준 균형' : '',
  ].filter(Boolean).join('과 ') || '교우관계와 성격 특성';
  const sizeRuleText = groupSizes
    ? `각 모둠은 위 "모둠 인원 지정"에 명시된 인원수를 정확히 지켜서 구성하세요.`
    : `각 모둠은 가능한 한 ${groupSize}명으로 구성하되, 전체 학생 수를 ${groupSize}로 나눈 나머지가 있으면 일부 모둠은 ${groupSize + 1}명 또는 ${groupSize - 1}명으로 구성할 수 있습니다.`;

  return `
## 출력 규칙
- 다른 설명이나 마크다운 없이 유효한 JSON 객체 하나만 출력하세요.
- overallStrategy를 반드시 첫 번째 필드로 작성하세요.
- overallStrategy는 3~5문장, 250~450자로 작성하고 다음 내용을 모두 포함하세요: 긍정 관계 ${positiveCount}개를 분산·활용한 방식, 회피 관계 ${avoidCount}개의 분리 원칙, 성격 강점의 보완, 역할 운영 방식, 교사가 첫 활동에서 관찰할 지점.
- ${optionText}을 실제 배치에 어떻게 반영했는지 구체적으로 설명하세요. "균형 있게 구성했다" 같은 일반적인 한 문장으로 끝내지 마세요.
- members에는 studentId, studentName, role만 작성하세요. 학생별 reason이나 장문 설명은 작성하지 마세요.
- groupCharacteristics는 모둠별 1~2문장, teachingTips는 짧고 실행 가능한 문장 2개로 제한하세요.
- ${sizeRuleText}

{
  "overallStrategy": "구체적인 전체 모둠 구성 전략 3~5문장",
  "groups": [
    {
      "groupNumber": 1,
      "members": [
        { "studentId": 1, "studentName": "학생명", "role": "모둠장" }
      ],
      "groupCharacteristics": "관계와 성격 근거를 포함한 모둠 특징",
      "teachingTips": ["첫 번째 지도 팁", "두 번째 지도 팁"]
    }
  ]
}

전체 ${studentCount}명을 빠짐없이 정확히 한 번씩 배정하고, ${expectedGroupCount}개 모둠을 구성하세요. role은 "모둠장", "발표자", "기록자", "도우미" 중 하나만 사용하세요.`;
}

// 모둠별 인원(groupSizes)과 수동 배치(pins)를 프롬프트의 "필수 조건"에 넣을 문구로
// 만든다. 지난번 성별 균형이 "교육적 원칙"(권장 수준) 목록에만 있어서 AI가 관계 점수에
// 밀려 무시한 사례가 있었으므로(2026-09-07), 이 함수의 결과는 "🚨 필수 조건" 섹션
// 바로 뒤에 삽입해 최우선 규칙으로 다룬다. 두 값 다 없으면 빈 문자열(기존 프롬프트 그대로).
export function buildManualPlacementInstructions({ groupSizes, pins, students }) {
  const sections = [];

  if (groupSizes && groupSizes.length > 0) {
    const sizeLines = groupSizes.map((size, i) => `- ${i + 1}모둠: ${size}명`).join('\n');
    sections.push(`## 모둠 인원 지정 (필수)\n다음 모둠별 인원수를 정확히 지켜주세요:\n${sizeLines}`);
  }

  if (pins && pins.length > 0) {
    const byId = new Map(students.map(s => [s.id, s]));
    const pinLines = pins.map(({ studentId, groupNumber }) => {
      const student = byId.get(studentId);
      const label = student ? `${studentId}번 ${student.name}` : `${studentId}번`;
      return `- ${label} → ${groupNumber}모둠`;
    }).join('\n');
    sections.push(`## 수동 배치 (필수)\n다음 학생들은 반드시 지정된 모둠 번호에 배치해야 합니다:\n${pinLines}`);
  }

  return sections.join('\n\n');
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/data/relationship-group-strategy.test.js`
Expected: PASS (기존 3개 + 신규 5개 = 8개)

- [ ] **Step 5: 커밋**

```bash
git add src/data/relationship-group-strategy.js tests/data/relationship-group-strategy.test.js
git commit -m "feat: 프롬프트에 모둠 인원 지정·수동 배치 필수 조건 섹션 추가"
```

---

## Task 5: `relationship-classic.js` — `createOptimalGroups` 호출부 3곳을 옵션 객체로 갱신

**Files:**
- Modify: `src/ui/teacher-relationship/relationship-classic.js` (3곳)

Task 1에서 시그니처를 바꿨으므로, 이 함수를 호출하는 classic 쪽 3곳을 갱신해야 문법·런타임 모두 정상 동작한다(직접 단위테스트는 안 되는 classic 파일이라, 이 Task는 `node tools/check-syntax.mjs`로만 검증한다).

- [ ] **Step 1: `generateBasicGroups()` 안의 호출부 수정**

`grep -n "createOptimalGroups(" src/ui/teacher-relationship/relationship-classic.js`로 현재 줄 번호 3곳을 확인한다(Task 1~4를 거치며 줄 번호가 이동했을 수 있음). 아래 문자열을:

```js
    return createOptimalGroups(validStudents, groupSize, considerGender, considerLearningLevel, TeacherRelationship.sociogramData.links || []);
```

이걸로 바꾼다:

```js
    return createOptimalGroups(validStudents, {
        groupSize, considerGender, considerLearningLevel,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

- [ ] **Step 2: `generateAIFallbackGroups()` 안의 호출부 수정**

아래 문자열을:

```js
    const basicGroups = createOptimalGroups(students, groupSize, considerGender, considerLearningLevel, TeacherRelationship.sociogramData.links || []);
```

이걸로 바꾼다(Task 7에서 이 함수 자체를 더 크게 수정하므로, 여기서는 호출부만 우선 맞춘다):

```js
    const basicGroups = createOptimalGroups(students, {
        groupSize, considerGender, considerLearningLevel,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

- [ ] **Step 3: `generateGroups()` 안의 호출부 수정**

아래 문자열을:

```js
    const groups = createOptimalGroups(students, groupSize, considerGender, considerLearningLevel, TeacherRelationship.sociogramData.links || []);
```

이걸로 바꾼다:

```js
    const groups = createOptimalGroups(students, {
        groupSize, considerGender, considerLearningLevel,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

- [ ] **Step 4: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: `OK — N개 파일 문법 정상(sloppy)` (에러 없음)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-relationship/relationship-classic.js
git commit -m "fix: createOptimalGroups 호출부를 새 옵션 객체 시그니처에 맞춤"
```

---

## Task 6: `relationship-classic.js` — `manualConfig`(groupSizes/pins) 전체 흐름에 연결

**Files:**
- Modify: `src/ui/teacher-relationship/relationship-classic.js`

이 Task는 classic 파일 안에서 여러 함수를 함께 고치므로 한 번에 진행하되, 각 단계마다 `node tools/check-syntax.mjs`로 확인한다.

- [ ] **Step 1: import 줄에 새 함수 추가**

`import { createOptimalGroups, findGenderQuotaViolations, findLearningLevelQuotaViolations } from './group-formation.js';` 줄을 찾아 아래로 바꾼다:

```js
import {
    createOptimalGroups, findGenderQuotaViolations, findLearningLevelQuotaViolations,
    findGroupSizeViolations, findPinViolations,
} from './group-formation.js';
```

`import { buildGroupFormationFallbackStrategy, buildGroupFormationOutputContract, ensureDetailedGroupStrategy } from '../../data/relationship-group-strategy.js';` 줄(정확한 현재 형태는 파일에서 확인)을 아래로 바꾼다:

```js
import {
    buildGroupFormationFallbackStrategy,
    buildGroupFormationOutputContract,
    buildManualPlacementInstructions,
    ensureDetailedGroupStrategy,
} from '../../data/relationship-group-strategy.js';
```

- [ ] **Step 2: `generateGroupsWithAI`가 `manualConfig`를 받아 전달하도록 수정**

`async function generateGroupsWithAI(forceRefresh = false) {` 줄을 찾아 아래로 바꾼다:

```js
async function generateGroupsWithAI(forceRefresh = false, manualConfig = null) {
```

같은 함수 안에서 `const aiGroups = await callGeminiForGroupFormation();` 줄을:

```js
        const aiGroups = await callGeminiForGroupFormation(manualConfig);
```

로 바꾸고, 바로 아래 catch 블록의 `setTimeout(() => generateGroups(), 1000);` 줄을:

```js
        setTimeout(() => generateGroups(manualConfig), 1000);
```

로 바꾼다.

- [ ] **Step 3: `callGeminiForGroupFormation`이 `manualConfig`를 받아 groupSizes를 우선 사용하도록 수정**

`async function callGeminiForGroupFormation() {` 를:

```js
async function callGeminiForGroupFormation(manualConfig = null) {
```

로 바꾼다. 같은 함수 안에서:

```js
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
```

이 세 줄을 아래로 바꾼다:

```js
    const groupSizes = manualConfig?.groupSizes || null;
    const pins = manualConfig?.pins || [];
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
```

- [ ] **Step 4: 프롬프트에 필수 조건 섹션 뒤 수동 배치 안내 삽입 + groupSizes를 output contract에 전달**

프롬프트 문자열 안의 `**🚨 필수 조건 (절대 지켜야 함):**`로 시작하는 블록을 찾는다. 정확히 다음 4줄로 구성돼 있다:

```js
**🚨 필수 조건 (절대 지켜야 함):**
- 현재 학급에 등록된 전체 ${students.length}명의 학생이 모두 포함되어야 합니다 (한 명도 빠뜨리면 안 됩니다)
- 위에 제시된 학생 목록에 있는 학생들만 사용해야 합니다 (존재하지 않는 학생 번호를 임의로 생성하면 안 됩니다)
- 각 모둠은 가능한 한 ${groupSize}명으로 구성하되, 전체 학생 수를 ${groupSize}로 나눈 나머지가 있으면 일부 모둠은 ${groupSize + 1}명 또는 ${groupSize - 1}명으로 구성할 수 있습니다
- 모든 학생의 studentId와 studentName이 위에 제시된 정보와 정확히 일치해야 합니다
```

이 블록 전체를 아래로 바꾼다(모둠 인원 조건을 `groupSizes` 유무에 따라 분기하고, 그 뒤에 수동 배치 안내를 붙인다):

```js
**🚨 필수 조건 (절대 지켜야 함):**
- 현재 학급에 등록된 전체 ${students.length}명의 학생이 모두 포함되어야 합니다 (한 명도 빠뜨리면 안 됩니다)
- 위에 제시된 학생 목록에 있는 학생들만 사용해야 합니다 (존재하지 않는 학생 번호를 임의로 생성하면 안 됩니다)
- ${groupSizes ? '아래 "모둠 인원 지정"에 명시된 각 모둠의 인원수를 정확히 지켜야 합니다' : `각 모둠은 가능한 한 ${groupSize}명으로 구성하되, 전체 학생 수를 ${groupSize}로 나눈 나머지가 있으면 일부 모둠은 ${groupSize + 1}명 또는 ${groupSize - 1}명으로 구성할 수 있습니다`}
- 모든 학생의 studentId와 studentName이 위에 제시된 정보와 정확히 일치해야 합니다

${buildManualPlacementInstructions({ groupSizes, pins, students })}
```

- [ ] **Step 5: `buildGroupFormationOutputContract` 호출에 `groupSizes` 전달**

프롬프트 끝부분의 다음 코드를:

```js
${buildGroupFormationOutputContract({
    studentCount: students.length,
    groupSize,
    positiveCount: validLinks.filter(link => link.type !== 'avoid').length,
    avoidCount: validLinks.filter(link => link.type === 'avoid').length,
    considerGender,
    considerLearningLevel,
})}
```

이렇게 바꾼다:

```js
${buildGroupFormationOutputContract({
    studentCount: students.length,
    groupSize,
    groupSizes,
    positiveCount: validLinks.filter(link => link.type !== 'avoid').length,
    avoidCount: validLinks.filter(link => link.type === 'avoid').length,
    considerGender,
    considerLearningLevel,
})}
```

- [ ] **Step 6: 문법 검사(중간 확인)**

Run: `node tools/check-syntax.mjs`
Expected: 정상(에러 없음)

- [ ] **Step 7: AI 응답 검증 루프에 모둠 크기·수동 배치 위반 검사 추가**

기존 검증 루프에서 성별/학습수준 위반 검사 블록(`// 🔧 추가: 성별·학습수준 균형 목표 검증(2026-09-07)`로 시작)을 찾는다. 그 블록 바로 앞, `throw new Error(\`${duplicateStudents.length}명의 학생이 중복 배정되었습니다\`);` 다음 `}` 뒤에 아래를 삽입한다(성별/학습수준 검증보다 먼저 실행 — 모둠 크기가 애초에 틀리면 성별/학습수준 카운트 비교 자체가 무의미하므로):

```js
            // 🔧 추가: 모둠 인원/수동 배치 검증(2026-09-07) — groupSizes/pins가 지정된
            // 경우에만 검사한다(균등 모드는 기존처럼 ±1 오차를 허용).
            const sizeViolations = groupSizes ? findGroupSizeViolations(parsedResult.groups, groupSizes) : [];
            const pinViolations = pins.length > 0
                ? findPinViolations(parsedResult.groups, pins, (m) => m.studentId)
                : [];
            const placementViolations = [...sizeViolations, ...pinViolations];

            if (placementViolations.length > 0) {
                console.error('❌ 모둠 인원/수동 배치 조건을 어긴 결과:', placementViolations);

                if (validationRetryCount < maxValidationRetries) {
                    validationRetryCount++;
                    console.log(`🔄 모둠 인원/수동 배치 위반으로 인한 재시도 ${validationRetryCount}/${maxValidationRetries}`);

                    const sizeDetail = sizeViolations
                        .map(v => `${v.groupIndex + 1}번 모둠이 ${v.actual}명(정확히 ${v.expected}명이어야 함)`)
                        .join(', ');
                    const pinDetail = pinViolations
                        .map(v => `학생 ${v.studentId}번이 ${v.actualGroupNumber ?? '어디에도'} 배치됨(반드시 ${v.expectedGroupNumber}모둠이어야 함)`)
                        .join(', ');
                    const retryPrompt = prompt + `\n\n**⚠️ 중요 알림: 모둠 인원/수동 배치 조건을 어겼습니다. 반드시 지켜서 다시 배치해주세요.${sizeDetail ? ` 인원 조건: ${sizeDetail}.` : ''}${pinDetail ? ` 수동 배치 조건: ${pinDetail}.` : ''}**`;

                    try {
                        response = await callGeminiAPI(retryPrompt, {
                            maxOutputTokens: 8000,
                            maxRetries: 1,
                            temperature: 0.2,
                            responseMimeType: 'application/json',
                            thinkingBudget: 1024
                        });
                        continue; // while 루프 계속
                    } catch (retryError) {
                        console.warn('재시도 실패:', retryError.message);
                    }
                }

                // 재시도까지 다 써도 여전히 어긋나면, 모둠 인원/수동 배치가 100% 보장되는
                // 기본 알고리즘(createOptimalGroups)으로 전환한다.
                console.log('🔄 모둠 인원/수동 배치 미달로 기본 알고리즘으로 폴백');
                return await generateAIFallbackGroups(manualConfig);
            }
```

이 블록은 기존 성별/학습수준 검증 블록(`const balanceViolations = ...`) **바로 앞**에 와야 한다 — 모둠 인원부터 확인하고, 그다음 성별/학습수준을 확인하는 순서.

- [ ] **Step 8: 남은 3곳의 `generateAIFallbackGroups()` 호출부에 `manualConfig` 전달**

같은 함수(`callGeminiForGroupFormation`) 안에서 아래 두 곳:

```js
            // 기본 모둠 구성으로 폴백
            console.log('🔄 기본 알고리즘으로 폴백');
            return await generateAIFallbackGroups();
```

```js
    } catch (error) {
        console.log("AI 모둠 구성 중 복구 가능한 오류가 있어 기본 모둠 구성으로 전환합니다:", error.message);
        return await generateAIFallbackGroups();
    }
```

각각의 `generateAIFallbackGroups()`를 `generateAIFallbackGroups(manualConfig)`로 바꾼다(총 3곳: Step 7에서 추가한 것 포함).

- [ ] **Step 9: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: 정상(에러 없음)

- [ ] **Step 10: 커밋**

```bash
git add src/ui/teacher-relationship/relationship-classic.js
git commit -m "feat: AI 모둠 구성 프롬프트/검증에 모둠 인원 지정·수동 배치 반영"
```

---

## Task 7: `generateAIFallbackGroups`/`generateGroups` — `manualConfig` 지원 + 체크박스 ID 버그 수정

**Files:**
- Modify: `src/ui/teacher-relationship/relationship-classic.js`

`generateAIFallbackGroups()`와 `generateGroups()` 둘 다 학습수준 체크박스를 `consider-learning-level`(역할 분담 가이드 섹션의 체크박스 ID)로 잘못 읽고 있다 — 모둠 구성 섹션의 실제 체크박스는 `consider-group-learning-level`이다(`callGeminiForGroupFormation()`은 이미 올바르게 읽고 있음). 이번에 이 두 함수를 손대는 김에 같이 고친다.

- [ ] **Step 1: `generateAIFallbackGroups` 시그니처와 옵션 읽기 수정**

```js
async function generateAIFallbackGroups() {
    console.log('🔄 AI 폴백 모둠 구성 생성');
    
    // 🔧 추가: 소시오그램 데이터에서 전학간 학생 자동 제거
    await cleanupSociogramData();
    
    const allStudents = TeacherRelationship.sociogramData.nodes;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-learning-level')?.checked || false;
```

를 아래로 바꾼다:

```js
async function generateAIFallbackGroups(manualConfig = null) {
    console.log('🔄 AI 폴백 모둠 구성 생성');
    
    // 🔧 추가: 소시오그램 데이터에서 전학간 학생 자동 제거
    await cleanupSociogramData();
    
    const allStudents = TeacherRelationship.sociogramData.nodes;
    const groupSizes = manualConfig?.groupSizes || null;
    const pins = manualConfig?.pins || [];
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
```

- [ ] **Step 2: `createOptimalGroups` 호출에 `groupSizes`/`pins` 전달**

같은 함수 안의(Task 5에서 이미 옵션 객체로 바꿔 둔):

```js
    const basicGroups = createOptimalGroups(students, {
        groupSize, considerGender, considerLearningLevel,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

를 아래로 바꾼다:

```js
    const basicGroups = createOptimalGroups(students, {
        groupSize, groupSizes, considerGender, considerLearningLevel, pins,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

- [ ] **Step 3: `generateGroups` 시그니처와 옵션 읽기 수정**

```js
function generateGroups() {
    console.log('🏫 모둠 구성 생성 시작');
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
        console.warn('⚠️ 소시오그램 데이터 없음');
        return;
    }
    
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    const students = TeacherRelationship.sociogramData.nodes;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-learning-level')?.checked || false;
```

를 아래로 바꾼다:

```js
function generateGroups(manualConfig = null) {
    console.log('🏫 모둠 구성 생성 시작');
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
        console.warn('⚠️ 소시오그램 데이터 없음');
        return;
    }
    
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    const students = TeacherRelationship.sociogramData.nodes;
    const groupSizes = manualConfig?.groupSizes || null;
    const pins = manualConfig?.pins || [];
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
```

- [ ] **Step 4: `generateGroups`의 `createOptimalGroups` 호출에도 전달**

```js
    const groups = createOptimalGroups(students, {
        groupSize, considerGender, considerLearningLevel,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

를:

```js
    const groups = createOptimalGroups(students, {
        groupSize, groupSizes, considerGender, considerLearningLevel, pins,
        links: TeacherRelationship.sociogramData.links || [],
    });
```

로 바꾼다.

- [ ] **Step 5: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: 정상(에러 없음)

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-relationship/relationship-classic.js
git commit -m "fix: 모둠 구성 폴백 경로에 manualConfig 반영 + 학습수준 체크박스 ID 오타 수정"
```

---

## Task 8: `GroupFormationControls.jsx` — 신규 UI 컴포넌트

**Files:**
- Create: `src/ui/teacher-relationships/GroupFormationControls.jsx`
- Test: `tests/ui/group-formation-controls.rtl.test.jsx`

`TeacherRelationshipsView.jsx`의 기존 테스트(`tests/ui/teacher-relationships-view.test.jsx`)는 컴포넌트를 실제 렌더링하지 않고 `TeacherRelationshipsView({...})`를 순수 함수처럼 호출해 반환된 React 엘리먼트 트리를 직접 걷는 경량 방식이다(`useState` 등 훅이 있는 자식은 훅 규칙 위반으로 조용히 무시됨 — try/catch로 감싸져 있음). 이 새 컴포넌트는 `useState`를 쓰므로 그 방식으로는 상호작용을 검증할 수 없다 — `@testing-library/react`의 진짜 `render`/`fireEvent`를 쓰는 별도 RTL 테스트 파일로 검증한다(이 세션에서 이미 쓰인 `tests/ui/student-home.rtl.test.jsx`와 같은 패턴).

- [ ] **Step 1: 실패하는 테스트를 먼저 작성**

`tests/ui/group-formation-controls.rtl.test.jsx`를 새로 만든다:

```jsx
// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { GroupFormationControls } from '../../src/ui/teacher-relationships/GroupFormationControls.jsx';

const ROSTER = [
  { id: 1, name: '권율', gender: '여' },
  { id: 2, name: '지우', gender: '남' },
  { id: 3, name: '민지', gender: '여' },
  { id: 4, name: '서준', gender: '남' },
];

beforeEach(() => {
  window.TeacherRelationship = { sociogramData: { nodes: ROSTER, links: [] } };
});

afterEach(() => {
  cleanup();
  delete window.TeacherRelationship;
});

describe('GroupFormationControls', () => {
  it('기본 상태에서는 모둠 인원 select가 보이고 커스텀 인원 입력은 없다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    expect(document.getElementById('group-size')).toBeTruthy();
    expect(screen.queryByLabelText('모둠 수:')).toBeNull();
  });

  it('"모둠별 인원 직접 지정"을 켜면 select가 사라지고 모둠 수/인원 입력이 나타난다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    expect(document.getElementById('group-size')).toBeNull();
    expect(screen.getByLabelText('모둠 수:')).toBeTruthy();
  });

  it('배정 합계가 전체 학생 수와 다르면 생성이 막히고 에러가 보인다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    fireEvent.change(screen.getByLabelText('모둠 수:'), { target: { value: '2' } });
    // 기본값(모둠당 균등 배분)이 아니라 일부러 어긋나게 만든다.
    const sizeInputs = screen.getAllByLabelText(/\d모둠:/);
    fireEvent.change(sizeInputs[0], { target: { value: '1' } });
    fireEvent.change(sizeInputs[1], { target: { value: '1' } }); // 합계 2 ≠ 전체 4명

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));

    expect(onGenerate).not.toHaveBeenCalled();
    expect(screen.getByText(/배정 합계.*4명/)).toBeTruthy();
  });

  it('배정 합계가 맞으면 groupSizes와 함께 onGenerate가 호출된다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    fireEvent.change(screen.getByLabelText('모둠 수:'), { target: { value: '2' } });
    const sizeInputs = screen.getAllByLabelText(/\d모둠:/);
    fireEvent.change(sizeInputs[0], { target: { value: '1' } });
    fireEvent.change(sizeInputs[1], { target: { value: '3' } });

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));

    expect(onGenerate).toHaveBeenCalledWith(expect.objectContaining({ groupSizes: [1, 3], pins: [] }));
  });

  it('학생을 모둠에 지정하면 목록에 나타나고, 생성 시 pins로 전달된다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } }); // 3번 민지
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    expect(screen.getByText(/3번 민지.*2모둠/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));
    expect(onGenerate).toHaveBeenCalledWith(expect.objectContaining({
      pins: [{ studentId: 3, groupNumber: 2 }],
    }));
  });

  it('같은 학생을 다시 지정하면 이전 핀을 대체한다(중복 없음)', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    expect(screen.getAllByText(/3번 민지/)).toHaveLength(1);
    expect(screen.getByText(/3번 민지.*2모둠/)).toBeTruthy();
  });

  it('핀 삭제 버튼을 누르면 목록에서 사라진다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));
    expect(screen.getByText(/3번 민지/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(screen.queryByText(/3번 민지/)).toBeNull();
  });

  it('남녀 비율 고려/학습 수준 고려 체크박스는 여전히 기존 id로 렌더된다(classic이 DOM으로 읽음)', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    expect(document.getElementById('consider-gender')).toBeTruthy();
    expect(document.getElementById('consider-group-learning-level')).toBeTruthy();
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run tests/ui/group-formation-controls.rtl.test.jsx`
Expected: FAIL — 모듈 `../../src/ui/teacher-relationships/GroupFormationControls.jsx`가 아직 없음.

- [ ] **Step 3: `GroupFormationControls.jsx` 구현**

`src/ui/teacher-relationships/GroupFormationControls.jsx`를 새로 만든다:

```jsx
import React, { useState } from 'react';

// 교우관계 소시오그램 학생 목록 — app-classic import는 테스트 환경 부작용이 커서 피하고
// (TeacherRelationshipsView.jsx의 getTeacherClassInfo()와 같은 관례), window 전역을
// 직접 읽는다.
function getRosterStudents() {
  if (typeof window === 'undefined') return [];
  return window.TeacherRelationship?.sociogramData?.nodes || [];
}

function computeUniformGroupCount(studentCount, groupSize) {
  if (!studentCount || !groupSize) return 0;
  return Math.ceil(studentCount / groupSize);
}

function evenSplit(total, count) {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const remainder = total % count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

/**
 * "AI 모둠 구성 추천"의 옵션 컨트롤 — 기존 모둠 인원 select/성별·학습수준 체크박스에
 * (1) 모둠별 인원 직접 지정, (2) 학생 수동 배치(핀) 기능을 더한다.
 * "생성"을 누르면 onGenerate({ groupSizes, pins })를 호출한다 — groupSizes는 커스텀
 * 모드가 아니면 null(기존처럼 #group-size select 값을 classic이 직접 읽음).
 */
export function GroupFormationControls({ onGenerate = () => {} }) {
  const students = getRosterStudents();
  const studentCount = students.length;

  const [groupSize, setGroupSize] = useState(4);
  const [manualSizeMode, setManualSizeMode] = useState(false);
  const [groupCount, setGroupCount] = useState(4);
  const [perGroupSizes, setPerGroupSizes] = useState(evenSplit(studentCount, 4));
  const [pins, setPins] = useState([]);
  const [pinStudentDraft, setPinStudentDraft] = useState('');
  const [pinGroupDraft, setPinGroupDraft] = useState('1');
  const [error, setError] = useState(null);

  const effectiveGroupCount = manualSizeMode ? groupCount : computeUniformGroupCount(studentCount, groupSize);

  function handleToggleManualSize() {
    const next = !manualSizeMode;
    const nextGroupCount = next ? groupCount : computeUniformGroupCount(studentCount, groupSize);
    setManualSizeMode(next);
    if (next && perGroupSizes.length !== groupCount) {
      setPerGroupSizes(evenSplit(studentCount, groupCount));
    }
    // 모둠 수가 바뀌면(균등 모드로 되돌아가기 포함) 더는 유효하지 않은 모둠을 가리키는
    // 핀은 조용히 제거한다 — 존재하지 않는 모둠을 가리키는 핀이 남지 않게 한다.
    setPins((prev) => prev.filter((p) => p.groupNumber <= nextGroupCount));
  }

  function handleGroupCountChange(value) {
    const count = Math.max(1, parseInt(value, 10) || 1);
    setGroupCount(count);
    setPerGroupSizes(evenSplit(studentCount, count));
    setPins((prev) => prev.filter((p) => p.groupNumber <= count));
  }

  function handlePerGroupSizeChange(index, value) {
    const size = Math.max(0, parseInt(value, 10) || 0);
    setPerGroupSizes((prev) => prev.map((s, i) => (i === index ? size : s)));
  }

  const perGroupSizeTotal = manualSizeMode ? perGroupSizes.reduce((a, b) => a + b, 0) : studentCount;
  const sizeMismatch = manualSizeMode && perGroupSizeTotal !== studentCount;

  function handleAddPin() {
    const studentId = parseInt(pinStudentDraft, 10);
    const groupNumber = parseInt(pinGroupDraft, 10);
    if (!studentId || !groupNumber) return;

    const targetGroupSize = manualSizeMode ? perGroupSizes[groupNumber - 1] : groupSize;
    const currentPinsInGroup = pins.filter((p) => p.groupNumber === groupNumber && p.studentId !== studentId).length;
    if (targetGroupSize != null && currentPinsInGroup >= targetGroupSize) {
      setError(`${groupNumber}모둠 정원(${targetGroupSize}명)보다 지정된 학생이 많습니다.`);
      return;
    }

    setError(null);
    setPins((prev) => [...prev.filter((p) => p.studentId !== studentId), { studentId, groupNumber }]);
  }

  function handleRemovePin(studentId) {
    setPins((prev) => prev.filter((p) => p.studentId !== studentId));
  }

  function handleGenerate() {
    if (sizeMismatch) {
      setError(`배정 합계(${perGroupSizeTotal}명)가 전체 학생 수(${studentCount}명)와 다릅니다.`);
      return;
    }
    setError(null);
    onGenerate({
      groupSizes: manualSizeMode ? perGroupSizes : null,
      pins: pins.map((p) => ({ studentId: p.studentId, groupNumber: p.groupNumber })),
    });
  }

  const groupNumberOptions = Array.from({ length: effectiveGroupCount }, (_, i) => i + 1);

  return (
    <>
      <div className="group-controls">
        {!manualSizeMode && (
          <>
            <label htmlFor="group-size">모둠 인원:</label>
            <select id="group-size" value={groupSize} onChange={(e) => setGroupSize(parseInt(e.target.value, 10))}>
              <option value="3">3명</option>
              <option value="4">4명</option>
              <option value="5">5명</option>
              <option value="6">6명</option>
            </select>
          </>
        )}
        <label>
          <input type="checkbox" checked={manualSizeMode} onChange={handleToggleManualSize} />
          모둠별 인원 직접 지정
        </label>
        <label>
          <input type="checkbox" id="consider-gender" defaultChecked />
          남녀 비율 고려
        </label>
        <label>
          <input type="checkbox" id="consider-group-learning-level" defaultChecked />
          학습 수준 고려
        </label>
        <button className="btn btn-primary btn-sm" type="button" onClick={handleGenerate}>
          <i className="bx bx-refresh" /> 생성
        </button>
      </div>

      {manualSizeMode && (
        <div className="group-advanced-panel">
          <div className="group-size-inputs">
            <label htmlFor="manual-group-count">모둠 수:</label>
            <input
              id="manual-group-count"
              type="number"
              min="1"
              value={groupCount}
              onChange={(e) => handleGroupCountChange(e.target.value)}
            />
            {perGroupSizes.map((size, i) => (
              // eslint-disable-next-line react/no-array-index-key -- 모둠 번호 자체가 안정적인 키
              <label key={i} htmlFor={`manual-group-size-${i}`}>
                {i + 1}모둠:
                <input
                  id={`manual-group-size-${i}`}
                  type="number"
                  min="0"
                  value={size}
                  onChange={(e) => handlePerGroupSizeChange(i, e.target.value)}
                />
                명
              </label>
            ))}
            <span className={`group-size-total${sizeMismatch ? ' is-error' : ''}`}>
              배정 합계: {perGroupSizeTotal}명 / 전체 {studentCount}명
            </span>
          </div>
        </div>
      )}

      <div className="group-pin-panel">
        <div className="group-pin-form">
          <label htmlFor="manual-pin-student">학생 수동 배치:</label>
          <select
            id="manual-pin-student"
            value={pinStudentDraft}
            onChange={(e) => setPinStudentDraft(e.target.value)}
          >
            <option value="">학생 선택</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.id}번 {s.name}</option>
            ))}
          </select>
          <label htmlFor="manual-pin-group">배치할 모둠 번호</label>
          <select
            id="manual-pin-group"
            value={pinGroupDraft}
            onChange={(e) => setPinGroupDraft(e.target.value)}
          >
            {groupNumberOptions.map((n) => (
              <option key={n} value={n}>{n}모둠</option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddPin}>추가</button>
        </div>
        {pins.length > 0 && (
          <ul className="group-pin-list">
            {pins.map((p) => {
              const student = students.find((s) => s.id === p.studentId);
              return (
                <li key={p.studentId} className="group-pin-chip">
                  {p.studentId}번 {student?.name || ''} → {p.groupNumber}모둠
                  <button type="button" onClick={() => handleRemovePin(p.studentId)} aria-label="삭제">삭제</button>
                </li>
              );
            })}
          </ul>
        )}
        {error && <p className="group-error-text">{error}</p>}
      </div>
    </>
  );
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run tests/ui/group-formation-controls.rtl.test.jsx`
Expected: PASS (8개)

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-relationships/GroupFormationControls.jsx tests/ui/group-formation-controls.rtl.test.jsx
git commit -m "feat: 모둠 구성 수동 배치·모둠별 인원 지정 UI 컴포넌트 추가"
```

---

## Task 9: CSS — 새 컨트롤 스타일 추가

**Files:**
- Modify: `css/19-dashboards-t-relationship.css`

- [ ] **Step 1: 기존 `.group-controls` 규칙 뒤에 새 규칙 추가**

`css/19-dashboards-t-relationship.css`에서 아래 블록을 찾는다:

```css
#teacher-dashboard .group-controls .btn i {
    font-size: var(--mte-legacy-fs-0p875rem);
}

#teacher-dashboard .guide-container .guide-content {
```

이 두 규칙 사이(`.group-controls .btn i` 규칙이 끝나는 `}` 바로 뒤)에 아래 규칙들을 삽입한다:

```css

#teacher-dashboard .group-advanced-panel {
    margin-top: 10px;
    padding: 12px;
    border: 1px solid var(--mte-legacy-d1d5db);
    border-radius: 8px;
    background: #f9fafb;
}

#teacher-dashboard .group-size-inputs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
}

#teacher-dashboard .group-size-inputs label {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: var(--mte-legacy-fs-0p8rem);
    color: var(--mte-legacy-374151);
    white-space: nowrap;
}

#teacher-dashboard .group-size-inputs input[type="number"] {
    width: 56px;
    padding: 4px 6px;
    border: 1px solid var(--mte-legacy-d1d5db);
    border-radius: 4px;
}

#teacher-dashboard .group-size-total {
    font-size: var(--mte-legacy-fs-0p8rem);
    color: var(--mte-legacy-6b7280, #6b7280);
}

#teacher-dashboard .group-size-total.is-error {
    color: #dc2626;
    font-weight: 600;
}

#teacher-dashboard .group-pin-panel {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

#teacher-dashboard .group-pin-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

#teacher-dashboard .group-pin-form label {
    font-size: var(--mte-legacy-fs-0p8rem);
    color: var(--mte-legacy-374151);
    white-space: nowrap;
}

#teacher-dashboard .group-pin-form select {
    padding: 4px 8px;
    border: 1px solid var(--mte-legacy-d1d5db);
    border-radius: 4px;
    background: white;
    font-size: var(--mte-legacy-fs-0p8rem);
}

#teacher-dashboard .group-pin-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
}

#teacher-dashboard .group-pin-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: 999px;
    background: #eef2ff;
    color: #3730a3;
    font-size: var(--mte-legacy-fs-0p75rem);
}

#teacher-dashboard .group-pin-chip button {
    border: none;
    background: transparent;
    cursor: pointer;
    color: #3730a3;
    font-size: var(--mte-legacy-fs-0p7rem, 0.7rem);
    font-weight: 700;
    padding: 0;
}

#teacher-dashboard .group-error-text {
    margin: 0;
    color: #dc2626;
    font-size: var(--mte-legacy-fs-0p8rem);
}
```

- [ ] **Step 2: 문법/빌드 확인**

Run: `npm run build`
Expected: 빌드 성공(CSS 파싱 에러 없음)

- [ ] **Step 3: 커밋**

```bash
git add css/19-dashboards-t-relationship.css
git commit -m "style: 모둠 구성 수동 배치/인원 지정 컨트롤 스타일 추가"
```

---

## Task 10: `TeacherRelationshipsView.jsx`에 연결

**Files:**
- Modify: `src/ui/teacher-relationships/TeacherRelationshipsView.jsx`
- Modify: `tests/ui/teacher-relationships-view.test.jsx`

- [ ] **Step 1: import 추가**

`TeacherRelationshipsView.jsx` 맨 위:

```jsx
import React, { useEffect } from 'react';
import { RelationshipNetworkPanel } from './RelationshipNetworkPanel.jsx';
```

를:

```jsx
import React, { useEffect } from 'react';
import { RelationshipNetworkPanel } from './RelationshipNetworkPanel.jsx';
import { GroupFormationControls } from './GroupFormationControls.jsx';
```

로 바꾼다.

- [ ] **Step 2: `onGenerateGroups` 기본값이 `manualConfig`를 전달하도록 수정**

```jsx
  onGenerateGroups = () => window.generateGroupsWithAI?.(true),
```

를:

```jsx
  onGenerateGroups = (manualConfig) => window.generateGroupsWithAI?.(true, manualConfig),
```

로 바꾼다.

- [ ] **Step 3: 기존 인라인 컨트롤을 `GroupFormationControls`로 교체**

```jsx
                <div className="group-controls">
                  <label htmlFor="group-size">모둠 인원:</label>
                  <select id="group-size">
                    <option value="3">3명</option>
                    <option value="4">4명</option>
                    <option value="5">5명</option>
                    <option value="6">6명</option>
                  </select>
                  <label>
                    <input type="checkbox" id="consider-gender" defaultChecked />
                    남녀 비율 고려
                  </label>
                  <label>
                    <input type="checkbox" id="consider-group-learning-level" defaultChecked />
                    학습 수준 고려
                  </label>
                  <button className="btn btn-primary btn-sm" type="button" onClick={onGenerateGroups}>
                    <i className="bx bx-refresh" /> 생성
                  </button>
                </div>
```

를:

```jsx
                <GroupFormationControls onGenerate={onGenerateGroups} />
```

로 바꾼다.

- [ ] **Step 4: 기존 테스트 중 이제 성립하지 않는 두 개를 갱신**

`tests/ui/teacher-relationships-view.test.jsx`는 컴포넌트를 실제 렌더링하지 않고 순수 함수 호출 + 트리 순회로 검사하는데, `GroupFormationControls`는 `useState`를 쓰므로 그 방식으로는 내부(`group-size` select 등)를 들여다볼 수 없다(훅 위반이 조용히 무시됨). 아래 두 테스트를 "GroupFormationControls로 위임했는지"만 확인하도록 바꾼다.

`it('renders group-size select', ...)` 블록(80~85번째 줄 근처) 전체를:

```jsx
  it('renders group-size select', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    const groupSizeSelect = nodes.find(n => n.props?.id === 'group-size');
    expect(groupSizeSelect).toBeTruthy();
  });
```

이걸로 바꾼다:

```jsx
  it('renders GroupFormationControls wired to onGenerateGroups', () => {
    const onGenerateGroups = vi.fn();
    const tree = TeacherRelationshipsView({ onGenerateGroups });
    const nodes = flatten(tree);
    const controls = nodes.find(n => n.type?.name === 'GroupFormationControls');
    expect(controls).toBeTruthy();
    expect(controls.props.onGenerate).toBe(onGenerateGroups);
  });
```

앞서 이번 작업 전 세션에서 추가했던 `it('group-size select와 옵션 체크박스는 onChange로 자동 재생성하지 않는다...', ...)` 테스트 전체를 삭제한다(같은 내용을 Task 8의 `group-formation-controls.rtl.test.jsx`가 실제 렌더링으로 이미 더 정확하게 검증한다 — `group-size` select에 onChange가 없는지, 체크박스에도 없는지는 그 파일의 각 테스트가 `fireEvent`로 실제 상호작용을 검증하므로 이 얕은 트리 순회 테스트는 더 이상 필요 없다).

- [ ] **Step 5: 테스트 통과 확인**

Run: `npx vitest run tests/ui/teacher-relationships-view.test.jsx`
Expected: PASS (기존 10개에서 1개 삭제, 1개 교체 → 9개)

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-relationships/TeacherRelationshipsView.jsx tests/ui/teacher-relationships-view.test.jsx
git commit -m "feat: AI 모둠 구성 추천에 GroupFormationControls 연결"
```

---

## Task 11: 최종 검증

**Files:** 없음(검증만)

- [ ] **Step 1: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: `OK — N개 파일 문법 정상(sloppy)`

- [ ] **Step 2: 전체 테스트**

Run: `npx vitest run`
Expected: 전부 통과(단, `tests/ui/teacher-analysis-view.rtl.test.jsx`의 `shows the percentage and count when a personal bar segment is selected` 1건은 이번 작업과 무관한 기존 실패로 이미 확인됨 — `git stash`로 검증된 pre-existing 실패이므로 무시)

- [ ] **Step 3: 빌드**

Run: `npm run build`
Expected: 빌드 성공

- [ ] **Step 4: 브라우저 스모크 확인**

이미 실행 중인 `vite-dev` 프리뷰(`http://localhost:5199`)를 새로고침하고, 교사 계정으로 교우관계 탭 → "AI 모둠 구성 추천" 섹션까지 스크롤해 콘솔 에러 없이 로드되는지, "모둠별 인원 직접 지정" 체크박스를 켜면 모둠 수/인원 입력이 나타나는지, 학생 수동 배치 select에 실제 학급 학생 목록이 들어있는지 확인한다. **"생성" 버튼은 누르지 않는다** — 실제 Gemini API 호출 비용과 기존 저장된 결과 덮어쓰기가 발생하므로, 이 버튼을 눌러 끝까지 검증하는 건 사용자에게 먼저 확인받는다.

- [ ] **Step 5: 최종 정리 커밋(있다면)**

검증 중 자잘한 수정이 있었다면:

```bash
git add -A
git commit -m "chore: 모둠 구성 수동 배치/인원 지정 기능 최종 검증 정리"
```

---

## Self-Review 체크리스트 (계획 작성자가 직접 확인)

- **스펙 커버리지**: 스펙의 "1. UI"(Task 8, 10), "2. 프롬프트"(Task 4), "3. AI 응답 검증"(Task 3, Task 6 Step 7), "4. 로컬 알고리즘"(Task 1, 2), "5. 테스트 계획"(각 Task의 테스트 스텝) 모두 대응하는 Task가 있다. "범위 제외" 항목(드래그 재배치, 설정 영속화)은 어떤 Task에도 포함하지 않았다 — 의도대로.
- **플레이스홀더 스캔**: "TBD"/"TODO"/"add appropriate ~" 패턴 없음. 모든 코드 스텝에 완성된 코드가 포함됨.
- **타입/이름 일관성**: `manualConfig = { groupSizes, pins }` 모양이 UI(Task 8)→classic(Task 6, 7)→로컬 알고리즘(Task 2) 전체에서 동일하게 쓰인다. `pins`의 `groupNumber`는 1-based로 전 구간 통일(`findPinViolations`/`createOptimalGroups`/`buildManualPlacementInstructions`/UI 모두). `createOptimalGroups`의 옵션 이름(`groupSize`, `groupSizes`, `considerGender`, `considerLearningLevel`, `links`, `pins`)이 Task 1~2와 Task 5~7 호출부에서 동일하다.


