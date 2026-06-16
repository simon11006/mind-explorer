# 감정 학습하기 확인 퀴즈 + 완료 기록 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline) 로 task 단위 실행. 각 step은 체크박스(`- [ ]`).

**Goal:** "감정 학습하기" island에 5문항 확인 퀴즈(80% 통과)를 추가하고, 통과 시 `emotionLearningProgress`에 기록해 교사가 학급/학생별 학습 완료를 확인한다.

**Architecture:** 순수 로직(퀴즈 빌더·채점·진행기록 헬퍼)은 `src/data/`에 두고 vitest로 TDD. Firestore 접근은 클래식 래퍼(`emotion-learning-progress.js`, `window.*`)가 담당(기존 `class-emotion-level.js` 패턴). 학생 UI는 React island(`EmotionLearning.jsx`) 내부 상태로 browse→quiz→result 전환, 저장은 `window.saveEmotionLearningProgress` 호출. 교사 화면은 기존 렌더 함수에 한 줄 보강.

**Tech Stack:** Vanilla JS(classic `<script>`) + React island(Vite) + Firebase Firestore + Vitest.

**검증 규칙(ROADMAP §4):** 코드 수정 후 `node tools/check-syntax.mjs`(클래식) + `npx vitest run` 필수. 기능 불변.

---

### Task 1: 퀴즈 빌더 + 채점 (순수)

**Files:**
- Create: `src/data/emotion-quiz.js`
- Test: `tests/data/emotion-quiz.test.js`

- [ ] **Step 1: 실패 테스트 작성**

```js
// tests/data/emotion-quiz.test.js
import { describe, it, expect } from 'vitest';
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from '../../src/data/emotion-quiz.js';
import { emotionsForLevel, nextLevelEmotions } from '../../src/data/emotion-catalog.js';

// 셔플 비활성(항등) — 결정적 검증용
const noShuffle = (arr) => arr.slice();

describe('buildEmotionQuiz', () => {
  it('학습 모드: 새 감정 + coreOf 앵커에서 최대 5문항 생성, 보기 4개', () => {
    const quiz = buildEmotionQuiz({ level: 3, shuffle: noShuffle, count: 5 });
    expect(quiz.length).toBeGreaterThan(0);
    expect(quiz.length).toBeLessThanOrEqual(5);
    for (const q of quiz) {
      expect(typeof q.situation).toBe('string');
      expect(q.situation.length).toBeGreaterThan(0);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.options).toContain(q.answer);       // 정답이 보기에 포함
      expect(new Set(q.options).size).toBe(q.options.length); // 보기 중복 없음
    }
  });

  it('정답은 학습 대상(새 감정 또는 그 coreOf 앵커)에서 나온다', () => {
    const level = 3;
    const newOnes = nextLevelEmotions(level).map((e) => e.name);
    const anchors = nextLevelEmotions(level).map((e) => e.coreOf).filter(Boolean);
    const allowed = new Set([...newOnes, ...anchors]);
    const quiz = buildEmotionQuiz({ level, shuffle: noShuffle, count: 5 });
    for (const q of quiz) expect(allowed.has(q.answer)).toBe(true);
  });

  it('오답 보기는 해당 단계에서 배운 감정에서 나온다', () => {
    const level = 3;
    const learned = new Set(emotionsForLevel(level).map((e) => e.name));
    const quiz = buildEmotionQuiz({ level, shuffle: noShuffle, count: 5 });
    for (const q of quiz) for (const o of q.options) expect(learned.has(o)).toBe(true);
  });

  it('복습 모드(최고 단계): 전체 감정에서 5문항', () => {
    const quiz = buildEmotionQuiz({ level: 8, shuffle: noShuffle, count: 5 });
    expect(quiz.length).toBe(5);
  });
});

describe('scoreQuiz / isQuizPassed', () => {
  it('정답 수를 센다', () => {
    const quiz = [
      { answer: 'A', options: ['A', 'B'] },
      { answer: 'B', options: ['A', 'B'] },
    ];
    expect(scoreQuiz(quiz, ['A', 'A'])).toBe(1);
    expect(scoreQuiz(quiz, ['A', 'B'])).toBe(2);
  });

  it('isQuizPassed: 80% 이상이면 통과', () => {
    expect(isQuizPassed(4, 5)).toBe(true);
    expect(isQuizPassed(3, 5)).toBe(false);
    expect(isQuizPassed(5, 5)).toBe(true);
    expect(isQuizPassed(0, 0)).toBe(false);
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run tests/data/emotion-quiz.test.js` → FAIL(모듈 없음).

- [ ] **Step 3: 구현**

```js
// src/data/emotion-quiz.js
// 감정 학습하기 확인 퀴즈(순수). 카탈로그/콘텐츠에서 상황형 객관식 문항을 만든다.
// 설계: docs/superpowers/specs/2026-06-16-emotion-learning-quiz-design.md
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
} from './emotion-catalog.js';
import { getEmotionContent } from './emotion-content.js';

const identity = (arr) => arr.slice();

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
export function buildEmotionQuiz({ level, count = 5, shuffle = identity }) {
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
```

- [ ] **Step 4: 통과 확인** — `npx vitest run tests/data/emotion-quiz.test.js` → PASS.

- [ ] **Step 5: 커밋**

```bash
git add src/data/emotion-quiz.js tests/data/emotion-quiz.test.js
git commit -m "feat(emotion-quiz): situational MCQ builder + scoring (pure, tested)"
```

---

### Task 2: 학습 진행 기록 헬퍼 (순수)

**Files:**
- Create: `src/data/emotion-learning-progress.js`
- Test: `tests/data/emotion-learning-progress.test.js`

- [ ] **Step 1: 실패 테스트 작성**

```js
// tests/data/emotion-learning-progress.test.js
import { describe, it, expect } from 'vitest';
import {
  progressDocId,
  buildProgressPayload,
  summarizeClassProgress,
  bestCompletedLevel,
} from '../../src/data/emotion-learning-progress.js';

describe('progressDocId', () => {
  it('학생키 + _L단계, 특수문자 제거', () => {
    expect(progressDocId('가람초', '3', '2반', 5, 3)).toBe('가람초_3_2반_5_L3');
    expect(progressDocId('A B', 1, 1, 7, 2)).toBe('AB_1_1_7_L2');
  });
});

describe('buildProgressPayload', () => {
  it('통과 기록 payload 생성(passed:true 고정)', () => {
    const p = buildProgressPayload({
      school: '가람초', grade: 3, class: '2반', number: 5, name: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, now: '2026-06-16T00:00:00.000Z',
    });
    expect(p).toMatchObject({
      school: '가람초', grade: 3, class: '2반',
      studentNumber: 5, studentName: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, passed: true,
      completedAt: '2026-06-16T00:00:00.000Z', updatedAt: '2026-06-16T00:00:00.000Z',
    });
  });
});

describe('summarizeClassProgress', () => {
  const docs = [
    { studentNumber: 1, studentName: '가', level: 3 },
    { studentNumber: 2, studentName: '나', level: 3 },
    { studentNumber: 3, studentName: '다', level: 2 },
  ];
  it('해당 단계 완료자 수와 이름', () => {
    const s = summarizeClassProgress(docs, 3);
    expect(s.completed).toBe(2);
    expect(s.names).toEqual(['가', '나']);
  });
  it('완료자 없으면 0/빈배열', () => {
    expect(summarizeClassProgress(docs, 5)).toEqual({ completed: 0, names: [] });
  });
});

describe('bestCompletedLevel', () => {
  it('passed 최고 단계와 그 점수', () => {
    const docs = [
      { level: 2, quizCorrect: 5, quizTotal: 5 },
      { level: 4, quizCorrect: 4, quizTotal: 5 },
      { level: 3, quizCorrect: 5, quizTotal: 5 },
    ];
    expect(bestCompletedLevel(docs)).toEqual({ level: 4, quizCorrect: 4, quizTotal: 5 });
  });
  it('기록 없으면 null', () => {
    expect(bestCompletedLevel([])).toBe(null);
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run tests/data/emotion-learning-progress.test.js` → FAIL.

- [ ] **Step 3: 구현**

```js
// src/data/emotion-learning-progress.js
// 감정 학습하기 완료 기록(순수). Firestore 접근은 클래식 래퍼(루트 emotion-learning-progress.js)에서.
// 설계: docs/superpowers/specs/2026-06-16-emotion-learning-quiz-design.md

const san = (v) => String(v == null ? '' : v).replace(/[^a-zA-Z0-9가-힣]/g, '');

// 문서 id: 학교_학년_반_번호_L단계 (classSettingsDocId와 동일한 정규화).
export function progressDocId(school, grade, cls, number, level) {
  return `${san(school)}_${san(grade)}_${san(cls)}_${san(number)}_L${parseInt(level, 10)}`;
}

// 통과 기록 payload. passed는 통과한 것만 저장하므로 항상 true.
export function buildProgressPayload({ school, grade, class: cls, number, name, level, quizTotal, quizCorrect, now }) {
  const ts = now || new Date().toISOString();
  return {
    school, grade, class: cls,
    studentNumber: number,
    studentName: name,
    level: parseInt(level, 10),
    quizTotal, quizCorrect,
    passed: true,
    completedAt: ts,
    updatedAt: ts,
  };
}

// 학급 문서들 중 해당 단계 완료자 수 + 이름.
export function summarizeClassProgress(docs, level) {
  const lvl = parseInt(level, 10);
  const done = (docs || []).filter((d) => parseInt(d.level, 10) === lvl);
  return { completed: done.length, names: done.map((d) => d.studentName) };
}

// 한 학생의 문서들 중 통과한 최고 단계와 그 점수(없으면 null).
export function bestCompletedLevel(docs) {
  let best = null;
  for (const d of docs || []) {
    const lvl = parseInt(d.level, 10);
    if (best === null || lvl > best.level) {
      best = { level: lvl, quizCorrect: d.quizCorrect, quizTotal: d.quizTotal };
    }
  }
  return best;
}
```

- [ ] **Step 4: 통과 확인** — `npx vitest run tests/data/emotion-learning-progress.test.js` → PASS.

- [ ] **Step 5: 커밋**

```bash
git add src/data/emotion-learning-progress.js tests/data/emotion-learning-progress.test.js
git commit -m "feat(emotion-progress): pure docId/payload/summary helpers (tested)"
```

---

### Task 3: 브리지 노출 + 클래식 Firestore 래퍼

**Files:**
- Modify: `src/data/index.js` (import + window.MaumData 노출)
- Create: `emotion-learning-progress.js` (루트, 클래식 `<script>`)
- Modify: `index.html:1693` 근처 (스크립트 태그 추가)

- [ ] **Step 1: 브리지에 순수 함수 노출** — `src/data/index.js` 의 import 블록과 `window.MaumData` 객체에 추가.

import 추가(파일 상단 import 그룹):
```js
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from './emotion-quiz.js';
import {
  progressDocId,
  buildProgressPayload,
  summarizeClassProgress,
  bestCompletedLevel,
} from './emotion-learning-progress.js';
```

`window.MaumData = Object.assign(...)` 객체에 추가(`getEmotionContent,` 다음 줄):
```js
  // 감정 학습 확인 퀴즈 + 완료 기록(순수)
  buildEmotionQuiz,
  scoreQuiz,
  isQuizPassed,
  progressDocId,
  buildProgressPayload,
  summarizeClassProgress,
  bestCompletedLevel,
```

- [ ] **Step 2: 클래식 Firestore 래퍼 작성** — `emotion-learning-progress.js`(루트):

```js
// 감정 학습하기 완료 기록 Firestore 읽기/쓰기 (클래식 스크립트).
// 순수 로직은 window.MaumData(progressDocId/buildProgressPayload/summarize/best)에서,
// Firestore 접근은 window.doc/getDoc/getDocs/setDoc/query/where(클래식 노출)로.
// 컬렉션: emotionLearningProgress. 학생=자기 학급 쓰기, 교사=자기 학급 읽기(보안 규칙 필요).

(function () {
  'use strict';
  var COLL = 'emotionLearningProgress';

  // 통과(>=80%) 시 1건 저장(merge). 실패 시 graceful(경고만).
  async function saveEmotionLearningProgress(args) {
    var md = window.MaumData;
    try {
      var payload = md.buildProgressPayload(args);
      var id = md.progressDocId(args.school, args.grade, args.class, args.number, args.level);
      var ref = window.doc(window.db, COLL, id);
      await window.setDoc(ref, payload, { merge: true });
      return true;
    } catch (e) {
      console.warn('감정 학습 기록 저장 실패:', e);
      return false;
    }
  }
  window.saveEmotionLearningProgress = saveEmotionLearningProgress;

  // 한 학생의 전 단계 기록(학생 본인 화면: 통과 단계 표시).
  async function getStudentEmotionLearningProgress(school, grade, cls, number) {
    try {
      var q = window.query(
        window.collection(window.db, COLL),
        window.where('school', '==', school),
        window.where('grade', '==', grade),
        window.where('class', '==', cls),
        window.where('studentNumber', '==', number)
      );
      var snap = await window.getDocs(q);
      var out = [];
      snap.forEach(function (d) { out.push(d.data()); });
      return out;
    } catch (e) {
      console.warn('학생 감정 학습 기록 조회 실패:', e);
      return [];
    }
  }
  window.getStudentEmotionLearningProgress = getStudentEmotionLearningProgress;

  // 학급 전체 기록(교사 화면: 학급 요약/학생 상세).
  async function getClassEmotionLearningProgress(school, grade, cls) {
    try {
      var q = window.query(
        window.collection(window.db, COLL),
        window.where('school', '==', school),
        window.where('grade', '==', grade),
        window.where('class', '==', cls)
      );
      var snap = await window.getDocs(q);
      var out = [];
      snap.forEach(function (d) { out.push(d.data()); });
      return out;
    } catch (e) {
      console.warn('학급 감정 학습 기록 조회 실패:', e);
      return [];
    }
  }
  window.getClassEmotionLearningProgress = getClassEmotionLearningProgress;
})();
```

- [ ] **Step 3: index.html 스크립트 태그 추가** — `class-emotion-level.js`(1693) 바로 다음 줄에:
```html
        <script src="emotion-learning-progress.js" defer></script>
```

- [ ] **Step 4: 검증** — `node tools/check-syntax.mjs` (PASS) + `npx vitest run` (전체 PASS).

- [ ] **Step 5: 커밋**

```bash
git add src/data/index.js emotion-learning-progress.js index.html
git commit -m "feat(emotion-progress): classic Firestore wrapper + bridge exposure"
```

---

### Task 4: React island 퀴즈 UI + 저장

**Files:**
- Modify: `src/ui/emotion-learning/EmotionLearning.jsx`
- Modify: `src/ui/emotion-learning/emotion-learning.css`
- Modify: `src/ui/emotion-learning/mount.js` (opts 그대로 전달 — 변경 불필요시 생략)
- Modify: `app.js:3135-3156` (완료 단계 조회 후 opts.completedLevel 전달)

- [ ] **Step 1: EmotionLearning.jsx — browse/quiz/result 상태 추가**

`EmotionLearning` 컴포넌트를 다음 흐름으로 확장한다(기존 카드 렌더는 browse 뷰로 유지):
- `view` 상태: `'browse' | 'quiz' | 'result'` (useState, 초기 'browse').
- props에 `completedLevel`(이미 통과한 최고 단계, 숫자 또는 null), `onSaved`(선택) 추가. `level`/`grade` 기존대로.
- browse 뷰: 기존 카드 그리드 + (이미 통과 시) "이 단계를 다 배웠어요 ✓" 배지 + 하단 「퀴즈 풀기」 버튼(onClick → 퀴즈 생성 후 view='quiz').
- 퀴즈 생성: `window.MaumData.buildEmotionQuiz({ level: currentLevel })` (셔플 기본). 빈 배열이면 버튼 비활성/숨김.
- quiz 뷰: 현재 문항 인덱스 상태(`qi`), 선택 답 배열(`answers`). 상황 문장 + 보기 버튼 4개. 선택 시 다음 문항, 마지막이면 채점 후 view='result'.
- result 뷰: `correct = window.MaumData.scoreQuiz(quiz, answers)`, `passed = window.MaumData.isQuizPassed(correct, quiz.length)`.
  - passed: 🎉 메시지 + `window.saveEmotionLearningProgress({...학생정보, level, quizTotal: quiz.length, quizCorrect: correct})` 호출(await, 실패해도 축하는 표시). 학생정보는 props로 전달받은 `student`(school/grade/class/number/name) 사용.
  - 미달: 격려 메시지 + 「다시 풀기」(새 퀴즈 생성, view='quiz') / 「카드 다시 보기」(view='browse'). **저장 안 함.**

전체 교체 코드:
```jsx
// src/ui/emotion-learning/EmotionLearning.jsx
import React, { useState } from 'react';
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../data/emotion-catalog.js';
import { getEmotionContent } from '../../data/emotion-content.js';
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from '../../data/emotion-quiz.js';
import './emotion-learning.css';

const CATEGORY_LABEL = { positive: '기분 좋은 감정', neutral: '이런저런 감정', negative: '힘든 감정' };

function EmotionCard({ emotion }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="el-card" style={{ '--el-accent': emotion.color }}>
      <div className="el-card-top">
        <span className="el-emoji" role="img" aria-label={emotion.name}>{emotion.icon}</span>
        <span className="el-name">{emotion.name}</span>
      </div>
      {emotion.coreOf && (<div className="el-anchor">‘{emotion.coreOf}’와 비슷한 마음</div>)}
      {content.meaning && <p className="el-meaning">{content.meaning}</p>}
      {content.examples && content.examples.length > 0 && (
        <>
          <p className="el-ex-label">이럴 때 느껴요</p>
          <ul className="el-ex-list">
            {content.examples.map((ex, i) => <li key={i}>{ex}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}

export function EmotionLearning({ grade, level, student, completedLevel }) {
  const currentLevel = Number.isFinite(level) ? level : getDefaultLevel(grade);
  const newOnes = nextLevelEmotions(currentLevel);
  const isReview = newOnes.length === 0;
  const alreadyDone = Number.isFinite(completedLevel) && completedLevel >= currentLevel;

  const [view, setView] = useState('browse');
  const [quiz, setQuiz] = useState([]);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [saved, setSaved] = useState(false);

  function startQuiz() {
    const q = buildEmotionQuiz({ level: currentLevel });
    if (q.length === 0) return;
    setQuiz(q); setQi(0); setAnswers([]); setSaved(false); setView('quiz');
  }
  function pick(option) {
    const next = answers.slice(); next[qi] = option; setAnswers(next);
    if (qi + 1 < quiz.length) setQi(qi + 1);
    else { setAnswers(next); setView('result'); }
  }

  // browse 뷰 본문(기존 렌더)
  function renderBrowse() {
    const cards = isReview
      ? (() => {
          const all = emotionsForLevel(MAX_LEVEL);
          const byCat = { positive: [], neutral: [], negative: [] };
          all.forEach((e) => { (byCat[e.category] || byCat.neutral).push(e); });
          return (
            <>
              {['positive', 'neutral', 'negative'].map((cat) => (
                byCat[cat].length > 0 && (
                  <div key={cat}>
                    <div className="el-section-title">{CATEGORY_LABEL[cat]}</div>
                    <div className="el-grid">{byCat[cat].map((e) => <EmotionCard key={e.name} emotion={e} />)}</div>
                  </div>
                )
              ))}
            </>
          );
        })()
      : <div className="el-grid">{newOnes.map((e) => <EmotionCard key={e.name} emotion={e} />)}</div>;
    return (
      <div className="el-root">
        <div className="el-header">
          <h2 className="el-title">{isReview ? '감정 복습' : '새로 배우는 감정'}</h2>
          <p className="el-subtitle">
            {isReview ? '지금까지 배운 감정을 다시 살펴봐요.'
              : `이번에 배울 감정 ${newOnes.length}개예요. 익히면 감정 나침반에서 고를 수 있어요!`}
          </p>
          {alreadyDone && <div className="el-done-badge">이 단계를 다 배웠어요 ✓</div>}
        </div>
        {cards}
        <div className="el-actions">
          <button className="el-quiz-btn" onClick={startQuiz}>퀴즈 풀기</button>
        </div>
      </div>
    );
  }

  function renderQuiz() {
    const q = quiz[qi];
    return (
      <div className="el-root">
        <div className="el-header">
          <h2 className="el-title">확인 퀴즈</h2>
          <p className="el-subtitle">{qi + 1} / {quiz.length}</p>
        </div>
        <div className="el-quiz-card">
          <p className="el-quiz-q">이럴 때 드는 마음은?</p>
          <p className="el-quiz-situation">“{q.situation}”</p>
          <div className="el-quiz-options">
            {q.options.map((o) => (
              <button key={o} className="el-quiz-option" onClick={() => pick(o)}>{o}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderResult() {
    const correct = scoreQuiz(quiz, answers);
    const passed = isQuizPassed(correct, quiz.length);
    if (passed && !saved && student) {
      setSaved(true);
      if (typeof window.saveEmotionLearningProgress === 'function') {
        window.saveEmotionLearningProgress({
          school: student.school, grade: student.grade, class: student.class,
          number: student.number, name: student.name,
          level: currentLevel, quizTotal: quiz.length, quizCorrect: correct,
        });
      }
    }
    return (
      <div className="el-root">
        <div className="el-header">
          <h2 className="el-title">{passed ? '🎉 다 배웠어요!' : '조금만 더!'}</h2>
          <p className="el-subtitle">{quiz.length}문제 중 {correct}개 맞혔어요.</p>
        </div>
        <div className="el-result-box">
          {passed
            ? <p>이번 단계 감정을 잘 익혔어요. 감정 나침반에서 골라보세요!</p>
            : <p>감정 카드를 조금 더 살펴보고 다시 풀어볼까요?</p>}
          <div className="el-actions">
            {!passed && <button className="el-quiz-btn" onClick={startQuiz}>다시 풀기</button>}
            <button className="el-quiz-btn el-quiz-btn--ghost" onClick={() => setView('browse')}>카드 다시 보기</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'quiz' && quiz.length > 0) return renderQuiz();
  if (view === 'result') return renderResult();
  return renderBrowse();
}
```

- [ ] **Step 2: CSS 추가** — `emotion-learning.css` 끝에:
```css
.el-actions { display: flex; gap: 10px; justify-content: center; margin-top: 18px; flex-wrap: wrap; }
.el-quiz-btn { background: #6a4ec2; color: #fff; border: none; border-radius: 999px; padding: 12px 28px; font-size: 1rem; font-weight: 700; cursor: pointer; }
.el-quiz-btn--ghost { background: #ede9f8; color: #6a4ec2; }
.el-done-badge { display: inline-block; margin-top: 8px; background: #e8f5e9; color: #2e7d32; border-radius: 999px; padding: 4px 14px; font-weight: 700; font-size: 0.9rem; }
.el-quiz-card { background: #fff; border-radius: 16px; padding: 22px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); max-width: 520px; margin: 0 auto; }
.el-quiz-q { color: #888; font-size: 0.95rem; margin: 0 0 6px; }
.el-quiz-situation { font-size: 1.25rem; font-weight: 700; margin: 0 0 18px; }
.el-quiz-options { display: grid; gap: 10px; }
.el-quiz-option { background: #f5f3fb; border: 2px solid transparent; border-radius: 12px; padding: 14px; font-size: 1.05rem; cursor: pointer; }
.el-quiz-option:hover { border-color: #6a4ec2; }
.el-result-box { text-align: center; max-width: 520px; margin: 0 auto; font-size: 1.1rem; }
```

- [ ] **Step 3: app.js — 완료 단계 조회 후 opts 전달** — `case 'emotion-learning':` 블록(app.js:3138~) 의 async 내부를 보강. level 조회 다음에 학생 기록 조회 + student/ completedLevel 전달:
```js
const u = (window.AppState && window.AppState.currentUser) || {};
let level = (window.MaumData && window.MaumData.getEmotionDefaultLevel)
    ? window.MaumData.getEmotionDefaultLevel(u.grade) : 1;
if (typeof window.getClassEmotionLevel === 'function') {
    level = await window.getClassEmotionLevel(u.school, u.grade, u.class);
}
let completedLevel = null;
try {
    if (typeof window.getStudentEmotionLearningProgress === 'function') {
        const recs = await window.getStudentEmotionLearningProgress(u.school, u.grade, u.class, u.number);
        const best = window.MaumData && window.MaumData.bestCompletedLevel
            ? window.MaumData.bestCompletedLevel(recs) : null;
        completedLevel = best ? best.level : null;
    }
} catch (e) { console.warn('감정 학습 완료 단계 조회 실패:', e); }
if (typeof window.mountEmotionLearning === 'function') {
    window.mountEmotionLearning('emotion-learning-mount', {
        grade: u.grade, level: level, completedLevel: completedLevel,
        student: { school: u.school, grade: u.grade, class: u.class, number: u.number, name: u.name },
    });
} else {
    console.error('mountEmotionLearning를 찾을 수 없습니다(데이터 계층 미로딩)');
}
```

- [ ] **Step 4: 검증** — `node tools/check-syntax.mjs`(app.js 포함 PASS) + `npx vitest run`(PASS) + `npm run build`(React island 번들 에러 없음).

- [ ] **Step 5: 커밋**

```bash
git add src/ui/emotion-learning/ app.js
git commit -m "feat(emotion-learning): confirm quiz flow (browse/quiz/result) + save on pass"
```

---

### Task 5: 교사 설정 — 학급 학습 완료 요약

**Files:**
- Modify: `teacher/t-main.js` (`renderEmotionLevelControl`, 3410~3460)

- [ ] **Step 1: 요약 조회 + 표시 추가** — `renderEmotionLevelControl` 내 `box.innerHTML = ...` 직후, 학급 진행 기록을 조회해 요약 줄을 덧붙인다(메인 렌더는 동기 유지, 요약은 비동기 append):
```js
// (box.innerHTML = promptHtml + `...`; 직후에 추가)
if (typeof window.getClassEmotionLearningProgress === 'function' && md.summarizeClassProgress) {
    window.getClassEmotionLearningProgress(info.school, info.grade, info.class)
        .then((docs) => {
            const sum = md.summarizeClassProgress(docs, level);
            const el = document.createElement('div');
            el.className = 'form-hint';
            el.style.marginTop = '10px';
            const names = sum.names.length ? ` (${sum.names.join(', ')})` : '';
            el.innerHTML = `📚 이번 단계 학습 완료: <strong>${sum.completed}명</strong>${names}`;
            box.appendChild(el);
        })
        .catch((e) => console.warn('학급 학습 완료 요약 조회 실패:', e));
}
```

- [ ] **Step 2: 검증** — `node tools/check-syntax.mjs` (t-main.js PASS) + `npx vitest run`.

- [ ] **Step 3: 커밋**

```bash
git add teacher/t-main.js
git commit -m "feat(teacher-settings): show per-class emotion-learning completion count"
```

---

### Task 6: 교사 학생 상세 — 개별 학습 현황

**Files:**
- Modify: `teacher/t-students-detail.js` (학생 상세 렌더 함수)

- [ ] **Step 1: 위치 확인** — `teacher/t-students-detail.js`에서 학생 개요(아바타/이름/학교) 카드를 렌더하는 함수(예: `showStudentDetail`/개요 카드 조립부)를 grep으로 찾는다: `grep -n "student-detail-overview-card\|student-detail-info-inline" teacher/t-students-detail.js`.

- [ ] **Step 2: 학습 현황 한 줄 추가** — 개요 카드가 DOM에 들어간 직후, 해당 학생의 기록을 조회해 한 줄 append. 학생 식별은 상세 화면이 이미 보유한 student 객체(school/grade/class/number) 사용:
```js
// 학생 상세 개요 카드를 렌더해 container에 넣은 직후(student = 현재 상세 학생 객체)
if (typeof window.getStudentEmotionLearningProgress === 'function'
    && window.MaumData && window.MaumData.bestCompletedLevel) {
    window.getStudentEmotionLearningProgress(student.school, student.grade, student.class, student.number)
        .then((recs) => {
            const best = window.MaumData.bestCompletedLevel(recs);
            const host = document.querySelector('.student-detail-overview-card');
            if (!host) return;
            const line = document.createElement('div');
            line.style.cssText = 'margin-top:8px;font-size:0.9rem;color:#555;';
            line.innerHTML = best
                ? `📚 감정 학습: 최고 완료 <strong>${best.level}단계</strong> (최근 퀴즈 ${best.quizCorrect}/${best.quizTotal})`
                : '📚 감정 학습: 아직 학습 기록 없음';
            host.appendChild(line);
        })
        .catch((e) => console.warn('학생 감정 학습 현황 조회 실패:', e));
}
```
> 구현 시 실제 student 변수명/개요 카드 렌더 시점에 맞춘다(상세 화면의 기존 패턴 따름). 셀렉터(`.student-detail-overview-card`)가 다르면 그 화면의 실제 컨테이너로 교체.

- [ ] **Step 3: 검증** — `node tools/check-syntax.mjs`(PASS) + `npx vitest run`.

- [ ] **Step 4: 커밋**

```bash
git add teacher/t-students-detail.js
git commit -m "feat(teacher-detail): show student emotion-learning completion line"
```

---

### Task 7: 최종 검증 + 문서/규칙 갱신

**Files:**
- Modify: `docs/superpowers/PROGRESS.md`, `ROADMAP.md`
- (참고) Firestore 보안 규칙: `emotionLearningProgress` 추가 안내(사용자 적용 항목)

- [ ] **Step 1: 전체 검증** — `node tools/check-syntax.mjs`(전체 PASS) + `npx vitest run`(전체 PASS) + `npm run build`(PASS) + `npm run dev`로 프리뷰: 학생 흐름(둘러보기→퀴즈→결과/저장) + 교사 설정 요약 렌더 확인(가능 범위).

- [ ] **Step 2: 보안 규칙 안내 문서화** — PROGRESS.md에 사용자 게이트로 기록:
  - `emotionLearningProgress`: 학생=자기 학급 문서 create/update, 교사=자기 학급 read 규칙 추가 필요.
  - 더미 학급으로 쓰기/조회 실증 후 `dist/` 배포.

- [ ] **Step 3: PROGRESS.md / ROADMAP.md 갱신** — 단계 A 선택항목(확인 퀴즈+완료 기록) 완료 기록, 남은 게이트(보안 규칙·실증) 명시.

- [ ] **Step 4: 커밋**

```bash
git add docs/superpowers/PROGRESS.md ROADMAP.md
git commit -m "docs(progress): emotion-learning quiz + completion done; security-rule gate noted"
```

---

## Self-Review (작성자 점검)

- **스펙 커버리지:** §3 학생 흐름→Task4 / §4 퀴즈 규칙→Task1 / §5 데이터·접근계층→Task2,3 / §6 교사 화면→Task5,6 / §8 검증·게이트→Task7. 누락 없음.
- **타입 일관성:** `buildEmotionQuiz({level,count,shuffle})`·`scoreQuiz(quiz,answers)`·`isQuizPassed(correct,total)`·`progressDocId(school,grade,cls,number,level)`·`buildProgressPayload({...,class:cls,...})`·`summarizeClassProgress(docs,level)`·`bestCompletedLevel(docs)` — Task 간 시그니처/필드명 일치(`studentNumber`/`studentName`/`level`/`quizTotal`/`quizCorrect`/`passed`).
- **플레이스홀더:** 순수 함수·UI·래퍼 모두 실제 코드 포함. Task6만 화면별 변수명 확인이 필요(grep step 명시).
- **YAGNI:** 틀린 시도 기록·게이미피케이션·문항 편집 UI 제외(스펙 §7).
