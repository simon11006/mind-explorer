// 감정 학습하기 확인 퀴즈(순수). 카탈로그/콘텐츠에서 상황형 객관식 문항을 만든다.
// 설계: docs/superpowers/specs/2026-06-16-emotion-learning-quiz-design.md
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
} from './emotion-catalog.js';
import { getEmotionContent } from './emotion-content.js';

// 기본 셔플: Fisher–Yates(원본 불변). 테스트는 결정적 셔플을 주입한다.
function randomShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 학습 대상 감정(정답 후보): 새 감정 + 그 coreOf 앵커. 복습 모드면 전체.
function askableEmotions(level) {
  const next = nextLevelEmotions(level);
  if (next.length === 0) return emotionsForLevel(MAX_LEVEL); // 복습 모드
  const byName = new Map(emotionsForLevel(MAX_LEVEL).map((e) => [e.name, e]));
  const out = [];
  const seen = new Set();
  for (const e of next) {
    if (!seen.has(e.name)) { out.push(e); seen.add(e.name); }
    if (e.coreOf && byName.has(e.coreOf) && !seen.has(e.coreOf)) {
      out.push(byName.get(e.coreOf)); seen.add(e.coreOf);
    }
  }
  return out;
}

// (감정, 상황) 조합 목록 — 콘텐츠 예시가 있는 감정만.
function situationPool(emotions) {
  const pool = [];
  for (const e of emotions) {
    const ex = getEmotionContent(e.name).examples || [];
    for (const s of ex) pool.push({ name: e.name, situation: s });
  }
  return pool;
}

// count개 문항 생성. 각 문항: 상황 + 정답(감정) + 보기 4개(정답 + 같은 단계 오답 3).
export function buildEmotionQuiz({ level, count = 5, shuffle = randomShuffle }) {
  const targets = askableEmotions(level);
  const pool = shuffle(situationPool(targets));
  const learnedNames = emotionsForLevel(level).map((e) => e.name);
  const questions = [];
  for (const item of pool) {
    if (questions.length >= count) break;
    const distractorPool = shuffle(learnedNames.filter((n) => n !== item.name));
    const options = shuffle([item.name, ...distractorPool.slice(0, 3)]);
    questions.push({ situation: item.situation, answer: item.name, options });
  }
  return questions;
}

// 채점: answers[i] === quiz[i].answer 인 개수.
export function scoreQuiz(quiz, answers) {
  let n = 0;
  for (let i = 0; i < quiz.length; i++) if (answers[i] === quiz[i].answer) n++;
  return n;
}

// 통과 판정: 정답률 80% 이상(문항 0개면 미통과).
export function isQuizPassed(correct, total) {
  if (!total || total <= 0) return false;
  return correct / total >= 0.8;
}
