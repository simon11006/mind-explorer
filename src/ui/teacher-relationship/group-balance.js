/*
 * 모둠 배치를 계산으로 확정한다 — "누가 어느 모둠에 들어가는가"는 AI가 아니라 이 파일이 정한다.
 *
 * 2026-10-03 이전에는 AI(Gemini)에게 배치까지 맡겼다. 결과는 이랬다(처인초 4-1):
 *  - '남녀 비율 고려'를 켰는데 남학생만 4명, 여학생만 4명인 모둠이 나옴
 *  - '같이 놀고 싶지 않은 짝'이 같은 모둠에 들어감(구성 전략에는 "철저히 분리했다"고 씀)
 *  - 모둠 궁합 점수가 96점과 33점으로 크게 벌어짐
 * 언어 모델은 17명의 조건을 동시에 맞추는 계산을 잘하지 못하고, 어겨도 스스로 알지 못한다.
 * 그래서 배치는 여기서 계산하고, AI에게는 정해진 모둠의 역할·특징·지도 팁 글만 쓰게 한다.
 *
 * 우선순위(위가 먼저):
 *  1) 모둠 인원·수동 배치(교사가 지정한 것)
 *  2) 켜 둔 옵션: 남녀 비율, 학습 수준 — 모둠마다 고르게
 *  3) '같이 놀고 싶지 않은 짝'은 서로 다른 모둠
 *  4) 궁합 점수(관계 60% + 성격 40%, group-compatibility.js)를 모둠끼리 고르게(낮은 모둠을 끌어올리는 쪽으로)
 *
 * 재생성: 같은 조건이면 계산 결과가 늘 같아서, '모둠 생성'을 다시 눌러도 똑같은 모둠이 나왔다.
 * seed(난수 씨앗)와 exclude(이미 보여 준 배치, 최근 것부터)를 주면, 1)~3)을 가장 좋은 배치만큼
 * 지키면서 아직 보여 주지 않은 배치 가운데 궁합 균형이 비슷하게 좋고 직전 배치와 많이 다른 것을 고른다.
 */
import { createOptimalGroups, findGenderQuotaViolations, findLearningLevelQuotaViolations } from './group-formation.js';
import { buildLinkIndex, compatibilityFromIndex } from '../../data/group-compatibility.js';

// 희망 인원(groupSize)으로 전체를 나눌 때의 모둠별 인원. 모둠 수는 반올림으로 정하고
// 남는 학생은 앞 모둠부터 한 명씩 더한다 → 모든 모둠이 서로 1명 이내로만 다르다.
// (17명·4명 → 5·4·4·4.  예전 방식은 4·4·4·4·1처럼 마지막 모둠만 작아졌다.)
export function evenGroupSizes(studentCount, groupSize) {
  if (studentCount <= 0) return [];
  const size = Math.max(1, Number(groupSize) || 4);
  const groupCount = Math.max(1, Math.round(studentCount / size));
  const base = Math.floor(studentCount / groupCount);
  const extra = studentCount - base * groupCount;
  return Array.from({ length: groupCount }, (_, i) => base + (i < extra ? 1 : 0));
}

const idsOf = (group) => group.map((student) => student.id);

// 학생 객체에 붙어 있는 성격돋보기 점수(personalityData)를 번호별로 모은다.
const personalityOf = (students) => Object.fromEntries(
  (students || []).filter((student) => student?.personalityData).map((student) => [student.id, student.personalityData]),
);

function evaluate(groups, { students, index, considerGender, considerLearningLevel }) {
  const asMembers = groups.map((members) => ({ members }));
  const quotaViolations = (considerGender ? findGenderQuotaViolations(students, asMembers).length : 0)
    + (considerLearningLevel ? findLearningLevelQuotaViolations(students, asMembers).length : 0);
  let avoidPairs = 0;
  let unevenness = 0;
  let lowest = Infinity;
  let highest = -Infinity;
  groups.forEach((group) => {
    const result = compatibilityFromIndex(idsOf(group), index);
    avoidPairs += result.avoid;
    const score = result.exactScore ?? 50;
    lowest = Math.min(lowest, score);
    highest = Math.max(highest, score);
    // 100점에서 모자란 만큼을 제곱해 더한다 — 낮은 모둠일수록 크게 불리해지므로, 한 모둠을
    // 희생해 다른 모둠을 올리는 교환은 손해가 되고 낮은 모둠을 끌어올리는 교환이 이득이 된다.
    unevenness += (100 - score) ** 2;
  });
  // 최고·최저 모둠의 차이도 같은 단위로 더한다 — 친한 친구가 한 모둠에만 몰려 그 모둠만 90점대이고
  // 나머지는 60점대인 배치보다, 조금씩 나눠 가져 모두 70점대인 배치를 고르게 한다.
  if (groups.length > 1) unevenness += (highest - lowest) ** 2;
  return { quotaViolations, avoidPairs, unevenness };
}

// a가 b보다 나은가 — 우선순위 순서대로 비교한다.
function isBetter(a, b) {
  if (a.quotaViolations !== b.quotaViolations) return a.quotaViolations < b.quotaViolations;
  if (a.avoidPairs !== b.avoidPairs) return a.avoidPairs < b.avoidPairs;
  return a.unevenness < b.unevenness - 1e-9;
}

// 한 출발 배치에서, 두 학생을 맞바꿔 보며 가장 나아지는 교환을 고르기를 더 나아질 수 없을 때까지 되풀이한다.
function improveBySwapping(groups, context, pinned) {
  let current = evaluate(groups, context);
  for (let round = 0; round < 300; round += 1) {
    let best = null;
    for (let gi = 0; gi < groups.length; gi += 1) {
      for (let gj = gi + 1; gj < groups.length; gj += 1) {
        for (let ai = 0; ai < groups[gi].length; ai += 1) {
          if (pinned.has(groups[gi][ai].id)) continue;
          for (let bi = 0; bi < groups[gj].length; bi += 1) {
            if (pinned.has(groups[gj][bi].id)) continue;
            const a = groups[gi][ai];
            const b = groups[gj][bi];
            groups[gi][ai] = b;
            groups[gj][bi] = a;
            const candidate = evaluate(groups, context);
            groups[gi][ai] = a;
            groups[gj][bi] = b;
            if (isBetter(candidate, best ? best.result : current)) best = { gi, gj, ai, bi, result: candidate };
          }
        }
      }
    }
    if (!best) break;
    const { gi, gj, ai, bi } = best;
    [groups[gi][ai], groups[gj][bi]] = [groups[gj][bi], groups[gi][ai]];
    current = best.result;
  }
  return current;
}

// 맞바꾸기는 출발 배치에 따라 더 좋은 배치를 못 찾고 멈출 수 있다. 학생 순서를 돌려 가며
// 여러 출발 배치에서 시도하고 그중 가장 좋은 것을 고른다(순서가 정해져 있어 결과는 항상 같다).
const START_VARIANTS = 6;
// 재생성용: 무작위로 섞은 출발 배치 수. 아직 안 보여 준 배치가 안 나오면 EXTRA만큼 더 해 본다.
const RANDOM_STARTS = 6;
const EXTRA_RANDOM_STARTS = 8;

function seededRandom(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// 배치의 지문 — 모둠 번호·학생 순서와 상관없이 "누가 누구와 같은 모둠인가"가 같으면 같다.
// groups: [[학생 또는 학생 번호, …], …]
export function groupingSignature(groups) {
  return (groups || [])
    .map((group) => group.map((member) => String(member?.id ?? member)).sort().join(','))
    .filter(Boolean)
    .sort()
    .join('|');
}

// 출발 배치를 조금 흔든다 — 옵션(남녀·학습 수준) 목표 인원이 깨지지 않게 같은 범주끼리만 맞바꾼다.
function shake(groups, rand, pinned, { considerGender, considerLearningLevel }) {
  if (groups.length < 2) return;
  const swaps = Math.max(2, Math.round(groups.flat().length / 3));
  for (let done = 0, tries = 0; done < swaps && tries < swaps * 12; tries += 1) {
    const gi = Math.floor(rand() * groups.length);
    const gj = Math.floor(rand() * groups.length);
    if (gi === gj || !groups[gi].length || !groups[gj].length) continue;
    const ai = Math.floor(rand() * groups[gi].length);
    const bi = Math.floor(rand() * groups[gj].length);
    const a = groups[gi][ai];
    const b = groups[gj][bi];
    if (pinned.has(a.id) || pinned.has(b.id)) continue;
    if (considerGender && a.gender !== b.gender) continue;
    if (considerLearningLevel && a.learningLevel !== b.learningLevel) continue;
    groups[gi][ai] = b;
    groups[gj][bi] = a;
    done += 1;
  }
}

// 직전에 보여 준 배치에서 같은 모둠이던 두 학생 짝 가운데, 이 배치에서는 갈라진 짝의 수.
// 클수록 "눈에 띄게 다른" 배치다(두 학생만 맞바꾼 배치는 이 값이 작다).
export function brokenPairs(groups, previousSignature) {
  const groupOf = new Map();
  groups.forEach((group, i) => group.forEach((member) => groupOf.set(String(member?.id ?? member), i)));
  let broken = 0;
  String(previousSignature || '').split('|').filter(Boolean).forEach((group) => {
    const ids = group.split(',');
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        if (groupOf.get(ids[i]) !== groupOf.get(ids[j])) broken += 1;
      }
    }
  });
  return broken;
}

// 궁합 균형이 가장 좋은 배치와 이 정도까지만 차이 나면 "비슷하게 좋은" 배치로 본다.
const NEAR_BEST = 1.12;

const sameHardConditions = (a, b) => a.quotaViolations === b.quotaViolations && a.avoidPairs === b.avoidPairs;

// 마지막 수단: 가장 좋은 배치에서 두 학생만 맞바꿔, 조건(옵션·금지 짝)을 그대로 지키면서
// 아직 보여 주지 않은 배치를 만든다. 그런 맞바꿈이 없으면 null.
function nudgeToUnseen(best, context, pinned, excluded) {
  const groups = best.groups.map((group) => [...group]);
  let found = null;
  for (let gi = 0; gi < groups.length; gi += 1) {
    for (let gj = gi + 1; gj < groups.length; gj += 1) {
      for (let ai = 0; ai < groups[gi].length; ai += 1) {
        if (pinned.has(groups[gi][ai].id)) continue;
        for (let bi = 0; bi < groups[gj].length; bi += 1) {
          if (pinned.has(groups[gj][bi].id)) continue;
          const a = groups[gi][ai];
          const b = groups[gj][bi];
          groups[gi][ai] = b;
          groups[gj][bi] = a;
          const result = evaluate(groups, context);
          if (sameHardConditions(result, best.result) && !excluded.has(groupingSignature(groups))
            && (!found || result.unevenness < found.result.unevenness)) {
            found = { groups: groups.map((group) => [...group]), result };
          }
          groups[gi][ai] = a;
          groups[gj][bi] = b;
        }
      }
    }
  }
  return found;
}

/**
 * 학생들을 모둠으로 나눈다. 반환: [[학생, …], …] (모둠 번호 순).
 * students: { id, name, gender, learningLevel?, personalityData? }
 * seed·exclude를 주지 않으면 같은 입력에 항상 같은 결과(가장 좋은 배치)다.
 * seed: 난수 씨앗(재생성할 때마다 다른 값). exclude: 이미 보여 준 배치의 지문(groupingSignature) 목록.
 */
export function composeBalancedGroups(students, {
  groupSize = 4, groupSizes = null, considerGender = false, considerLearningLevel = false, links = [], pins = [],
  seed = null, exclude = [],
} = {}) {
  if (!Array.isArray(students) || students.length === 0) return [];
  const sizes = groupSizes || evenGroupSizes(students.length, groupSize);
  const context = { students, index: buildLinkIndex(links, personalityOf(students)), considerGender, considerLearningLevel };
  const pinned = new Set((pins || []).map((pin) => pin.studentId));

  const candidates = [];
  const tryStart = (ordered, rand = null) => {
    // 출발점: 옵션별 목표 인원을 지키며 한 자리씩 채우는 기존 알고리즘.
    const groups = createOptimalGroups(ordered, { groupSizes: sizes, considerGender, considerLearningLevel, links, pins })
      .map((group) => [...group.members]);
    if (rand) shake(groups, rand, pinned, context);
    const candidate = { groups, result: improveBySwapping(groups, context, pinned) };
    candidates.push(candidate);
    return candidate;
  };
  const bestOf = (list) => list.reduce((best, candidate) => (!best || isBetter(candidate.result, best.result) ? candidate : best), null);

  for (let variant = 0; variant < START_VARIANTS; variant += 1) {
    const offset = Math.floor((students.length * variant) / START_VARIANTS);
    tryStart([...students.slice(offset), ...students.slice(0, offset)]);
  }
  const excluded = new Set(exclude || []);
  if (seed == null && excluded.size === 0) return bestOf(candidates).groups;

  // 재생성: 무작위 출발 배치를 더해 후보를 넓히고, 조건을 가장 좋은 배치만큼 지키는 후보 가운데
  // 아직 보여 주지 않은 것 중 가장 좋은 것을 고른다.
  const rand = seededRandom(seed ?? 1);
  for (let i = 0; i < RANDOM_STARTS; i += 1) tryStart(shuffled(students, rand), rand);
  const unseen = () => {
    const best = bestOf(candidates);
    return candidates.filter((candidate) => sameHardConditions(candidate.result, best.result)
      && !excluded.has(groupingSignature(candidate.groups)));
  };
  for (let extra = 0; unseen().length === 0 && extra < EXTRA_RANDOM_STARTS; extra += 1) tryStart(shuffled(students, rand), rand);
  const pool = unseen();
  const best = bestOf(candidates);
  if (pool.length === 0) return (nudgeToUnseen(best, context, pinned, excluded) || best).groups;
  // 비슷하게 좋은 후보가 여럿이면 직전에 보여 준 배치와 가장 많이 달라진 것을 고른다
  // (두 학생만 바뀐 배치보다 모둠이 눈에 띄게 새로 짜인 배치).
  const latest = (exclude || [])[0];
  const near = pool.filter((candidate) => candidate.result.unevenness <= best.result.unevenness * NEAR_BEST);
  if (!latest || near.length === 0) return bestOf(pool).groups;
  return near.reduce((chosen, candidate) => {
    const gain = brokenPairs(candidate.groups, latest) - brokenPairs(chosen.groups, latest);
    return gain > 0 || (gain === 0 && isBetter(candidate.result, chosen.result)) ? candidate : chosen;
  }).groups;
}

// 확정한 배치의 요약 — AI에게 사실로 알려 주고(지어내지 않게), 화면 설명에도 쓴다.
export function describeGroups(groups, links) {
  const index = buildLinkIndex(links, personalityOf(groups.flat()));
  return groups.map((group, i) => {
    const result = compatibilityFromIndex(idsOf(group), index);
    const count = (key, value) => group.filter((student) => student[key] === value).length;
    return {
      groupNumber: i + 1,
      members: group,
      score: result.score,
      relationshipScore: result.relationshipScore,
      personalityScore: result.personalityScore,
      avoidPairs: result.avoid,
      mutualPairs: result.mutual,
      boys: count('gender', '남'),
      girls: count('gender', '여'),
    };
  });
}

// AI 프롬프트에 넣는 '확정된 모둠 배치'. AI는 이 배치를 바꾸지 않고 글만 쓴다.
export function buildFixedGroupInstructions(groups, { links = [], considerGender = false, considerLearningLevel = false } = {}) {
  const described = describeGroups(groups, links);
  const lines = described.map((group) => {
    const members = group.members.map((student) => {
      const level = considerLearningLevel && student.learningLevel ? `, 학습수준 ${student.learningLevel}` : '';
      return `${student.id}번 ${student.name}(${student.gender || '미지정'}${level})`;
    }).join(', ');
    const facts = [`궁합 ${group.score ?? '-'}점`, `서로 고른 짝 ${group.mutualPairs}쌍`];
    if (group.personalityScore != null) facts.push(`성격 궁합 ${group.personalityScore}점`);
    if (considerGender) facts.push(`남 ${group.boys}명·여 ${group.girls}명`);
    if (group.avoidPairs > 0) facts.push(`같이 놀고 싶지 않다고 한 짝 ${group.avoidPairs}쌍(분리할 수 없었음 — 지도 팁에 반영)`);
    return `- ${group.groupNumber}모둠: ${members} [${facts.join(', ')}]`;
  });
  const applied = [
    considerGender ? '남녀 비율을 모둠마다 고르게' : '',
    considerLearningLevel ? '학습 수준을 모둠마다 고르게' : '',
    "'같이 놀고 싶지 않은 짝'은 서로 다른 모둠으로",
    '모둠 궁합 점수가 모둠끼리 비슷하도록',
  ].filter(Boolean).join(', ');

  return `## ✅ 확정된 모둠 배치 (필수 — 절대 바꾸지 마세요)
모둠 배치는 이미 계산으로 확정했습니다(${applied}). 학생을 다른 모둠으로 옮기거나 모둠 수·인원을 바꾸지 마세요.
당신이 할 일은 아래 배치 그대로 groups를 출력하면서 각 학생의 role, 모둠별 groupCharacteristics와 teachingTips, 그리고 overallStrategy를 쓰는 것뿐입니다.
overallStrategy와 모둠 설명에는 아래 대괄호 안의 사실(궁합 점수, 남녀 구성 등)만 근거로 쓰고, 사실과 다른 내용(예: 분리하지 못한 짝을 "분리했다"고 쓰기)은 쓰지 마세요.
${lines.join('\n')}`;
}

const ROLES = ['모둠장', '발표자', '기록자', '도우미'];

/**
 * AI 응답(글)과 확정된 배치를 합친다. 배치는 항상 fixedGroups를 따른다.
 *  - 역할: AI가 그 학생에게 준 역할이 유효하면 쓰고, 아니면 fallbackRoles(group) → Map(학생 번호 → 역할).
 *  - 모둠 설명·지도 팁: AI가 그 모둠을 배치 그대로 돌려줬을 때만 쓴다(다른 학생 이야기가 섞이지 않게).
 */
export function applyFixedGroups(aiResult, fixedGroups, { links = [], fallbackRoles = () => new Map() } = {}) {
  const aiGroups = Array.isArray(aiResult?.groups) ? aiResult.groups : [];
  const aiRoleById = new Map();
  aiGroups.forEach((group) => (group.members || []).forEach((member) => {
    if (ROLES.includes(member?.role)) aiRoleById.set(String(member.studentId), member.role);
  }));
  const described = describeGroups(fixedGroups, links);

  const groups = described.map((group) => {
    const ids = group.members.map((student) => String(student.id)).sort();
    const aiGroup = aiGroups.find((candidate) => Number(candidate.groupNumber) === group.groupNumber);
    const aiIds = (aiGroup?.members || []).map((member) => String(member.studentId)).sort();
    const sameMembers = aiIds.length === ids.length && aiIds.every((id, i) => id === ids[i]);
    const fallback = fallbackRoles(group.members);
    const avoidNote = group.avoidPairs > 0 ? ` 같이 놀고 싶지 않다고 한 짝이 ${group.avoidPairs}쌍 있어 자리와 역할을 떨어뜨려 주세요.` : '';
    return {
      groupNumber: group.groupNumber,
      members: group.members.map((student) => ({
        studentId: student.id,
        studentName: student.name,
        role: aiRoleById.get(String(student.id)) || fallback.get(student.id) || '도우미',
      })),
      groupCharacteristics: sameMembers && aiGroup.groupCharacteristics
        ? aiGroup.groupCharacteristics
        : `${group.mutualPairs > 0 ? `서로 고른 짝이 ${group.mutualPairs}쌍 있어 편안하게 시작할 수 있는 모둠입니다` : '서로 고르지 않았던 친구들이 모여 새 관계를 만들 기회가 되는 모둠입니다'}(궁합 ${group.score ?? '-'}점).${avoidNote}`,
      teachingTips: sameMembers && Array.isArray(aiGroup.teachingTips) && aiGroup.teachingTips.length > 0
        ? aiGroup.teachingTips
        : ['첫 활동에서 역할을 분명히 정해 주세요.', '서로 고르지 않았던 친구와 짝 활동을 먼저 배치해 주세요.'],
    };
  });

  return { ...aiResult, groups };
}
