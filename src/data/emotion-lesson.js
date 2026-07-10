/*
 * 하루 1단어 감정 미니 레슨(순수) — 초등 눈높이 커리큘럼(2026-07-10 사용자 피드백).
 * 근거: 소단위 학습(단어 1개) + 인출 연습(상황→단어 고르기) + 즉각 피드백 +
 * 간격 반복(이전에 배운 단어 복습 문항 1개) + 배운 직후 실제 사용(감정나침반 기록 CTA).
 *
 * buildWordLesson(): 배울 단어의 상황 문제 2개(+배운 단어가 있으면 복습 문제 1개).
 * 문항: { kind: 'situation'|'review', situation, answer, options(3개), meaning }
 */
import { MAX_LEVEL, emotionsForLevel } from './emotion-catalog.js';
import { getEmotionContent } from './emotion-content.js';

function randomShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 보기 3개: 정답 + 같은 단계 풀에서 오답 2개(부족하면 전체 카탈로그에서 보충).
function buildOptions(answer, level, shuffle) {
  const levelNames = emotionsForLevel(Math.min(level + 1, MAX_LEVEL)).map((e) => e.name);
  const allNames = emotionsForLevel(MAX_LEVEL).map((e) => e.name);
  const distractors = [];
  for (const name of shuffle(levelNames)) {
    if (name !== answer && distractors.length < 2) distractors.push(name);
  }
  for (const name of shuffle(allNames)) {
    if (name !== answer && !distractors.includes(name) && distractors.length < 2) distractors.push(name);
  }
  return shuffle([answer, ...distractors]);
}

export function buildWordLesson({ emotionName, level, learnedNames = [], shuffle = randomShuffle }) {
  const content = getEmotionContent(emotionName);
  const examples = content?.examples || [];
  if (!content || !content.meaning || examples.length === 0) return [];

  const questions = [];
  for (const situation of examples.slice(0, 2)) {
    questions.push({
      kind: 'situation',
      situation,
      answer: emotionName,
      options: buildOptions(emotionName, level, shuffle),
      meaning: content.meaning,
    });
  }
  // 예시가 1개뿐이면 뜻 자체를 상황처럼 출제해 2문항을 유지한다.
  if (questions.length === 1) {
    questions.push({
      kind: 'situation',
      situation: content.meaning,
      answer: emotionName,
      options: buildOptions(emotionName, level, shuffle),
      meaning: content.meaning,
    });
  }

  // 간격 반복: 이미 배운 단어 중 하나를 복습 문항으로.
  const reviewCandidates = shuffle(
    (learnedNames || []).filter((name) => {
      if (name === emotionName) return false;
      const c = getEmotionContent(name);
      return c && c.meaning && (c.examples || []).length > 0;
    }),
  );
  if (reviewCandidates.length > 0) {
    const name = reviewCandidates[0];
    const c = getEmotionContent(name);
    const situation = shuffle(c.examples)[0];
    questions.push({
      kind: 'review',
      situation,
      answer: name,
      options: buildOptions(name, level, shuffle),
      meaning: c.meaning,
    });
  }

  return questions;
}
