// 감정 학습하기 — 하루 1단어 미니 레슨 커리큘럼 (2026-07-10 사용자 피드백으로 재설계).
//
// 초등 학습 원리: ① 소단위(한 번에 1단어) ② 인출 연습(상황→단어 고르기, 문제당 즉각 피드백)
// ③ 간격 반복(이전에 배운 단어 복습 문항 1개) ④ 배운 즉시 사용(감정나침반 기록 CTA).
// 흐름: 오늘의 단어 만나기 → 연습 3문제(내 단어 2 + 복습 1) → 배움 저장(+5 XP) →
//       다음 단어 or 나침반 CTA. 한 레벨의 단어를 전부 배우면 레벨 통과 기록(교사 추적 유지)
//       → effective-level 래퍼가 감정나침반에서 그 단어들을 열어준다.
//
// classic(app-classic.js)이 넘기는 props 계약 유지: { grade, level, completedLevel, student, onSaveProgress }.
// level은 effective-level 래퍼를 거친 값(학급 레벨과 학생 통과 레벨의 최대)이다.
import React, { useEffect, useMemo, useState } from 'react';
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../data/emotion-catalog.js';
import { getEmotionContent } from '../../data/emotion-content.js';
import { buildWordLesson } from '../../data/emotion-lesson.js';
import {
  normalizeWordMap,
  learnedNames,
  wordsLearnedOn,
  nextWordToLearn,
} from '../../data/emotion-word-progress.js';
import {
  fetchStudentWordProgress,
  saveLearnedWord,
} from '../../data/emotion-word-progress-repository.js';
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import { XP_RULES } from '../../data/student-xp.js';
import { EmotionImage } from '../emotion-image/EmotionImage.jsx';
import './emotion-learning.css';

const fsDeps = { db, doc, getDoc, setDoc };

function todayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function defaultLoadWords(student) {
  return fetchStudentWordProgress(student, fsDeps);
}

function defaultSaveWord({ student, emotionName, ymd }) {
  return saveLearnedWord({ student, emotionName, ymd }, fsDeps);
}

function defaultOpenCompass() {
  if (typeof window !== 'undefined' && typeof window.openModule === 'function') {
    window.openModule('emotion');
  }
}

function WordCard({ emotion, retry }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="el-card el-card-hero" style={{ '--el-accent': emotion.color }}>
      {retry ? <div className="el-retry-note">카드를 다시 읽고 한 번 더 도전해요 💪</div> : null}
      <div className="el-card-top">
        <EmotionImage emotion={emotion} className="el-emoji el-emotion-image" />
        <span className="el-name">{emotion.name}</span>
      </div>
      {emotion.coreOf && <div className="el-anchor">‘{emotion.coreOf}’와 비슷한 마음</div>}
      {content?.meaning && <p className="el-meaning">{content.meaning}</p>}
      {content?.examples?.length > 0 && (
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

export function EmotionLearning({
  grade,
  level,
  completedLevel,
  student,
  onSaveProgress = (data) => (typeof window !== 'undefined' && typeof window.saveEmotionLearningProgress === 'function' && window.saveEmotionLearningProgress(data)),
  loadWords = defaultLoadWords,
  saveWord = defaultSaveWord,
  onOpenCompass = defaultOpenCompass,
}) {
  const baseLevel = Number.isFinite(parseInt(level, 10)) ? parseInt(level, 10) : getDefaultLevel(grade);
  // level prop이 이미 effective지만, 래퍼가 없어도 통과 기록으로 스스로 전진하도록 방어적으로 한 번 더.
  const effectiveLevel = Math.min(
    MAX_LEVEL,
    Math.max(baseLevel, Number.isFinite(completedLevel) ? completedLevel + 1 : 1),
  );
  const pool = useMemo(() => nextLevelEmotions(effectiveLevel), [effectiveLevel]);
  const isMaxed = pool.length === 0;

  const [words, setWords] = useState(null); // null = 로딩
  const [view, setView] = useState('loading');
  const [word, setWord] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState(null);
  const [wrongOwn, setWrongOwn] = useState(false);
  const [retry, setRetry] = useState(false);
  const [justLeveled, setJustLeveled] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      let map = {};
      try {
        if (student?.school) map = normalizeWordMap(await loadWords(student));
      } catch (e) {
        console.warn('감정 단어 진도 조회 실패(빈 진도로 진행):', e);
      }
      if (!alive) return;
      setWords(map);
      if (isMaxed) {
        setView('review');
        return;
      }
      const next = nextWordToLearn(pool, map);
      if (next) {
        setWord(next);
        setView('meet');
      } else {
        // 풀은 있는데 전부 배운 상태(통과 기록 저장 전 재진입 등) → 레벨 완료 화면.
        setView('levelup');
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const learnedTodayCount = words ? wordsLearnedOn(words, todayYmd()).length : 0;
  const learnedInPool = words ? pool.filter((e) => e.name in words).length : 0;

  function startPractice(targetWord = word) {
    const qs = buildWordLesson({
      emotionName: targetWord.name,
      level: effectiveLevel,
      learnedNames: learnedNames(words),
    });
    if (qs.length === 0) {
      // 콘텐츠가 없는 단어는 만나기만으로 학습 처리(안전).
      finishWord(targetWord);
      return;
    }
    setQuestions(qs);
    setQi(0);
    setPicked(null);
    setWrongOwn(false);
    setView('practice');
  }

  async function finishWord(targetWord) {
    const ymd = todayYmd();
    const newWords = { ...(words || {}), [targetWord.name]: ymd };
    setWords(newWords);
    try {
      if (student?.school) await saveWord({ student, emotionName: targetWord.name, ymd });
    } catch (e) {
      console.error('감정 단어 학습 저장 실패:', e);
    }

    const remaining = nextWordToLearn(pool, newWords);
    if (!remaining) {
      // 이 레벨의 단어를 모두 학습 → 레벨 통과 기록(교사 추적/나침반 해금).
      setJustLeveled(true);
      if (student?.school && !(Number.isFinite(completedLevel) && completedLevel >= effectiveLevel)) {
        try {
          await onSaveProgress?.({
            school: student.school, grade: student.grade, class: student.class,
            number: student.number, name: student.name,
            level: effectiveLevel, quizTotal: pool.length, quizCorrect: pool.length,
          });
        } catch (e) {
          console.error('감정 학습 레벨 기록 실패:', e);
        }
      }
      setView('levelup');
    } else {
      setView('learned');
    }
  }

  function pick(option) {
    if (picked !== null) return;
    setPicked(option);
    const q = questions[qi];
    if (option !== q.answer && q.kind !== 'review') setWrongOwn(true);
  }

  function advance() {
    if (qi + 1 < questions.length) {
      setQi(qi + 1);
      setPicked(null);
      return;
    }
    if (wrongOwn) {
      setRetry(true);
      setView('meet');
      return;
    }
    setRetry(false);
    finishWord(word);
  }

  function nextWord() {
    const next = nextWordToLearn(pool, words);
    if (!next) { setView('levelup'); return; }
    setWord(next);
    setRetry(false);
    setView('meet');
  }

  /* ---------- 화면들 ---------- */

  if (view === 'loading') {
    return (
      <div className="el-root">
        <div className="el-header"><h2 className="el-title">오늘의 감정 단어</h2>
          <p className="el-subtitle">학습 준비 중...</p></div>
      </div>
    );
  }

  if (view === 'meet' && word) {
    return (
      <div className="el-root el-root-narrow">
        <div className="el-header">
          <h2 className="el-title">오늘의 감정 단어</h2>
          <p className="el-subtitle">
            레벨 {Math.min(effectiveLevel + 1, MAX_LEVEL)} 단어 {pool.length}개 중 {Math.min(learnedInPool + 1, pool.length)}번째
            {learnedTodayCount > 0 ? ` · 오늘 ${learnedTodayCount}개째!` : ''}
          </p>
          <div className="el-progress-dots" aria-hidden="true">
            {pool.map((e) => (
              <span key={e.name} className={`el-dot${words && e.name in words ? ' is-done' : ''}${e.name === word.name ? ' is-now' : ''}`} />
            ))}
          </div>
        </div>
        <WordCard emotion={word} retry={retry} />
        <div className="el-actions">
          <button className="el-quiz-btn" onClick={() => startPractice()}>연습 문제 풀기 (3문제)</button>
        </div>
      </div>
    );
  }

  if (view === 'practice' && questions.length > 0) {
    const q = questions[qi];
    const isCorrect = picked !== null && picked === q.answer;
    return (
      <div className="el-root el-root-narrow">
        <div className="el-header">
          <h2 className="el-title">{q.kind === 'review' ? '복습 문제' : `‘${word.name}’ 연습`}</h2>
          <p className="el-subtitle">{qi + 1} / {questions.length}</p>
        </div>
        <div className="el-quiz-card">
          <p className="el-quiz-q">이럴 때 드는 마음은?</p>
          <p className="el-quiz-situation">“{q.situation}”</p>
          <div className="el-quiz-options">
            {q.options.map((o) => {
              let cls = 'el-quiz-option';
              if (picked !== null) {
                if (o === q.answer) cls += ' is-answer';
                else if (o === picked) cls += ' is-wrong';
                else cls += ' is-dim';
              }
              return (
                <button key={o} className={cls} disabled={picked !== null} onClick={() => pick(o)}>{o}</button>
              );
            })}
          </div>
          {picked !== null && (
            <div className={`el-feedback${isCorrect ? ' is-correct' : ''}`}>
              <p className="el-feedback-head">{isCorrect ? '🎉 딩동댕! 정답이에요' : `아쉬워요! 정답은 ‘${q.answer}’`}</p>
              <p className="el-feedback-body">‘{q.answer}’ — {q.meaning}</p>
              <button className="el-quiz-btn" onClick={advance}>
                {qi + 1 < questions.length ? '다음 문제' : '결과 보기'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'learned' && word) {
    return (
      <div className="el-root el-root-narrow">
        <div className="el-celebrate">
          <div className="el-celebrate-icon">🌟</div>
          <h2 className="el-title">‘{word.name}’를 배웠어요!</h2>
          <p className="el-subtitle">+{XP_RULES.learnedWord} XP · 오늘 배운 단어 {learnedTodayCount}개</p>
          <p className="el-cta-copy">배운 단어는 감정 나침반에서 바로 써볼 수 있어요.</p>
          <div className="el-actions el-actions-col">
            <button className="el-quiz-btn" onClick={onOpenCompass}>🧭 오늘 기분, 이 단어로 기록해볼까?</button>
            <button className="el-quiz-btn el-quiz-btn--ghost" onClick={nextWord}>한 단어 더 배우기</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'levelup') {
    const unlockedLevel = Math.min(effectiveLevel + 1, MAX_LEVEL);
    return (
      <div className="el-root el-root-narrow">
        <div className="el-celebrate">
          <div className="el-celebrate-icon">🏆</div>
          <h2 className="el-title">레벨 {unlockedLevel} 단어를 모두 배웠어요!</h2>
          {justLeveled && <p className="el-subtitle">감정 단어 {pool.length}개 완성 · 보너스 +{XP_RULES.learningLevelPassed} XP</p>}
          <p className="el-cta-copy">이제 감정 나침반에서 이 단어들을 고를 수 있어요.</p>
          <div className="el-actions el-actions-col">
            <button className="el-quiz-btn" onClick={onOpenCompass}>🧭 나침반에서 새 단어 써보기</button>
          </div>
        </div>
      </div>
    );
  }

  // review: 최고 레벨까지 모두 배운 상태 — 카드 복습 + CTA.
  const all = emotionsForLevel(MAX_LEVEL);
  const byCat = { positive: [], neutral: [], negative: [] };
  all.forEach((e) => { (byCat[e.category] || byCat.neutral).push(e); });
  const CATEGORY_LABEL = { positive: '기분 좋은 감정', neutral: '이런저런 감정', negative: '힘든 감정' };
  return (
    <div className="el-root">
      <div className="el-header">
        <h2 className="el-title">감정 단어 사전</h2>
        <p className="el-subtitle">모든 단어를 다 배웠어요! 다시 살펴보며 마음을 더 잘 표현해봐요.</p>
        <div className="el-actions">
          <button className="el-quiz-btn" onClick={onOpenCompass}>🧭 오늘 기분 기록하러 가기</button>
        </div>
      </div>
      {['positive', 'neutral', 'negative'].map((cat) => (
        byCat[cat].length > 0 && (
          <div key={cat}>
            <div className="el-section-title">{CATEGORY_LABEL[cat]}</div>
            <div className="el-grid">{byCat[cat].map((e) => <WordCard key={e.name} emotion={e} />)}</div>
          </div>
        )
      ))}
    </div>
  );
}
