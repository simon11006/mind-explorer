/*
 * 감정 단어 학습 진도(순수) — 학생별로 "어떤 단어를 언제 배웠는지"를 기록한다.
 * 기존 emotionLearningProgress(레벨 통과 기록, 교사 추적용)와 별개의 신규 저장소로,
 * 하루 1단어 미니 레슨 커리큘럼(2026-07-10 사용자 피드백)의 기반이 된다.
 * 문서 구조: { school, grade, class, studentNumber, studentName,
 *              words: { [감정이름]: 'YYYY-MM-DD' }, updatedAt }
 */

const san = (v) => String(v == null ? '' : v).replace(/[^a-zA-Z0-9가-힣]/g, '');

// classSettingsDocId/progressDocId와 동일한 정규화 규칙의 학생 단위 문서 id.
export function wordProgressDocId(school, grade, cls, number) {
  return `${san(school)}_${san(grade)}_${san(cls)}_${san(number)}`;
}

export function normalizeWordMap(words) {
  if (!words || typeof words !== 'object' || Array.isArray(words)) return {};
  const out = {};
  for (const [name, ymd] of Object.entries(words)) {
    if (typeof ymd === 'string' && ymd.length >= 10) out[name] = ymd;
  }
  return out;
}

export function learnedNames(words) {
  return Object.keys(normalizeWordMap(words));
}

export function wordsLearnedOn(words, ymd) {
  const map = normalizeWordMap(words);
  return Object.keys(map).filter((name) => map[name] === ymd);
}

// 풀(카탈로그 순서 유지) 중 아직 배우지 않은 첫 단어. 없으면 null.
export function nextWordToLearn(pool, words) {
  const map = normalizeWordMap(words);
  for (const emotion of pool || []) {
    if (emotion && emotion.name && !(emotion.name in map)) return emotion;
  }
  return null;
}

export function buildWordProgressPayload({ student, emotionName, ymd, now }) {
  return {
    school: student.school,
    grade: student.grade,
    class: student.class,
    studentNumber: student.number,
    studentName: student.name,
    words: { [emotionName]: ymd },
    updatedAt: now || new Date().toISOString(),
  };
}
