// 배지 자격 판정 순수 함수. student-dashboard.js의 checkAllBadges()가 갖고 있던 "어떤 배지를
// 부여 대상으로 체크할지" 목록 계산 로직을 그대로 옮긴 것이다. Firestore 쓰기(updateStudentBadges
// 호출)는 호출부가 그대로 소유한다 — 여기는 순수 계산만 한다.
//
// 버그 수정(2026-06-24): emotionCounts 키가 '긍금해'(오타)로 돼 있어 curiosity-finder 배지가
// 실제 카탈로그 감정명 '궁금해'(src/data/emotion-catalog.js)로는 한 번도 부여되지 않았다.
// '궁금해'로 고침 — 이건 동작을 바꾸는 의도적 버그 수정이다(순수 추출 리팩터가 아님).

export function computeQualifiedBadgeTypes({ emotions, consecutiveDays }) {
  const badgesToCheck = [];

  if (emotions.length >= 1) {
    badgesToCheck.push('first-step');
  }

  const totalDays = emotions.length;
  const dayMilestones = [10, 20, 40, 60, 80, 100, 150];
  const dayBadgeTypes = [
    'total-10-days', 'total-20-days', 'total-40-days', 'total-60-days',
    'total-80-days', 'total-100-days', 'total-150-days',
  ];
  dayMilestones.forEach((milestone, index) => {
    if (totalDays >= milestone) {
      badgesToCheck.push(dayBadgeTypes[index]);
    }
  });

  if (consecutiveDays >= 3) badgesToCheck.push('consecutive-3-days');
  if (consecutiveDays >= 5) badgesToCheck.push('consecutive-5-days');
  if (consecutiveDays >= 10) badgesToCheck.push('consecutive-10-days');

  const recordedEmotions = new Set(emotions.map((e) => e.emotion));
  if (recordedEmotions.size >= 6) badgesToCheck.push('emotion-explorer');
  if (recordedEmotions.size >= 9) badgesToCheck.push('emotion-diversity');

  const emotionCounts = {};
  emotions.forEach((e) => {
    emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
  });

  if (emotionCounts['행복해'] >= 15) badgesToCheck.push('happy-master');
  if (emotionCounts['편안해'] >= 10) badgesToCheck.push('calm-master');
  if (emotionCounts['기대돼'] >= 10) badgesToCheck.push('excited-expert');
  if (emotionCounts['지루해'] >= 5) badgesToCheck.push('boredom-overcome');
  if (emotionCounts['궁금해'] >= 8) badgesToCheck.push('curiosity-finder');
  if (emotionCounts['피곤해'] >= 5) badgesToCheck.push('rest-needed');
  if (emotionCounts['슬퍼'] >= 5) badgesToCheck.push('sadness-understanding');
  if (emotionCounts['화가 나'] >= 5) badgesToCheck.push('anger-control');
  if (emotionCounts['걱정돼'] >= 5) badgesToCheck.push('worry-release');

  return [...new Set(badgesToCheck)];
}
