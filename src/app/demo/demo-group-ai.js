/*
 * 체험 모드: 'AI 모둠 구성 추천'의 AI 응답.
 *
 * 모둠 배치는 앱이 계산으로 확정해 프롬프트에 적어 준다("확정된 모둠 배치", group-balance.js).
 * 실제 AI는 그 배치에 대한 역할·모둠 설명·지도 팁·구성 전략을 쓴다. 체험에는 AI가 없으므로
 * 프롬프트에 적힌 배치와 사실(궁합 점수, 남녀 구성)을 읽어 그 내용에 맞는 예시 글을 만든다.
 * (일반 틀 채우기는 "(예시) 어려운 순간에도…" 같은 엉뚱한 문장을 넣고, 모둠도 한 개만 돌려줬다.)
 */

const ROLE_ORDER = ['모둠장', '발표자', '기록자', '도우미'];

// "- 1모둠: 4번 최하윤(여, 학습수준 상), 12번 오수아(여) [궁합 67점, 서로 고른 짝 0쌍, 남 2명·여 2명]"
export function parseFixedGroups(prompt) {
  const groups = [];
  const lineRe = /^- (\d+)모둠: (.+?) \[(.+)\]$/gm;
  let match;
  while ((match = lineRe.exec(String(prompt || ''))) !== null) {
    const members = [...match[2].matchAll(/(\d+)번 ([^(,]+)\(([^)]*)\)/g)].map((m) => ({
      studentId: Number(m[1]),
      studentName: m[2].trim(),
      gender: m[3].split(',')[0].trim(),
    }));
    const facts = match[3];
    groups.push({
      groupNumber: Number(match[1]),
      members,
      score: Number(facts.match(/궁합 (\d+)점/)?.[1] ?? NaN),
      mutualPairs: Number(facts.match(/서로 고른 짝 (\d+)쌍/)?.[1] ?? 0),
      avoidPairs: Number(facts.match(/같이 놀고 싶지 않다고 한 짝 (\d+)쌍/)?.[1] ?? 0),
      genderText: facts.match(/남 \d+명·여 \d+명/)?.[0] || '',
    });
  }
  return groups;
}

function characteristicsOf(group) {
  const leader = group.members[0]?.studentName || '모둠장';
  const tie = group.mutualPairs > 0
    ? `서로 고른 짝이 ${group.mutualPairs}쌍 있어 편안하게 시작할 수 있고`
    : '서로 고르지 않았던 친구들이 모여 새 관계를 만들 기회가 되며';
  const gender = group.genderText ? ` ${group.genderText}으로 구성했습니다.` : '';
  const avoid = group.avoidPairs > 0 ? ' 같이 놀고 싶지 않다고 한 짝이 있어 자리와 역할을 떨어뜨려 주세요.' : '';
  return `${tie}, ${leader} 학생이 의견을 모으는 역할을 맡습니다.${gender}${avoid}`;
}

function tipsOf(group) {
  return [
    group.mutualPairs > 0
      ? '친한 짝끼리만 이야기하지 않도록 발표 순서를 돌아가며 정해 주세요.'
      : '첫 활동은 서로를 알아 가는 짧은 짝 활동으로 시작해 주세요.',
    '역할을 분명히 알려 주고, 활동이 끝나면 서로 잘한 점을 한 가지씩 말하게 해 주세요.',
  ];
}

// 모둠 구성 프롬프트면 예시 응답(JSON 문자열), 아니면 null.
export function demoGroupFormationText(prompt, template) {
  if (!template || !Array.isArray(template.groups) || !('overallStrategy' in template)) return null;
  const fixed = parseFixedGroups(prompt);
  if (fixed.length === 0) return null;

  const text = String(prompt);
  const options = [
    text.includes('남녀 비율을 모둠마다 고르게') ? '남녀 비율' : '',
    text.includes('학습 수준을 모둠마다 고르게') ? '학습 수준' : '',
  ].filter(Boolean);
  const scores = fixed.map((group) => group.score).filter(Number.isFinite);
  const totalAvoid = fixed.reduce((sum, group) => sum + group.avoidPairs, 0);
  const studentCount = fixed.reduce((sum, group) => sum + group.members.length, 0);

  const overallStrategy = [
    `전체 ${studentCount}명을 ${fixed.length}개 모둠으로 나눴습니다.`,
    options.length ? `선택한 옵션(${options.join('·')})에 따라 모둠마다 고르게 배치했습니다.` : '교우관계와 성격 특성을 기준으로 배치했습니다.',
    totalAvoid === 0
      ? "'같이 놀고 싶지 않은 친구'로 고른 짝은 모두 서로 다른 모둠에 두었습니다."
      : `'같이 놀고 싶지 않은 친구'로 고른 짝 가운데 ${totalAvoid}쌍은 다른 조건 때문에 분리하지 못해 지도 팁에 적었습니다.`,
    scores.length ? `모둠 궁합 점수는 ${Math.min(...scores)}~${Math.max(...scores)}점으로, 한 모둠에만 친한 친구가 몰리지 않게 맞췄습니다.` : '',
    '첫 활동에서는 모둠장이 의견을 모으고 발표자·기록자·도우미가 역할을 나누는지 살펴보고, 어색해하는 학생이 있으면 짝 활동부터 시작해 주세요.',
    '(체험 모드 예시 글입니다. 실제 사용 시에는 AI가 학생들의 성격과 관계를 근거로 더 자세히 씁니다.)',
  ].filter(Boolean).join(' ');

  return JSON.stringify({
    overallStrategy,
    groups: fixed.map((group) => ({
      groupNumber: group.groupNumber,
      members: group.members.map((member, i) => ({
        studentId: member.studentId,
        studentName: member.studentName,
        role: ROLE_ORDER[Math.min(i, ROLE_ORDER.length - 1)],
      })),
      groupCharacteristics: characteristicsOf(group),
      teachingTips: tipsOf(group),
    })),
  });
}
