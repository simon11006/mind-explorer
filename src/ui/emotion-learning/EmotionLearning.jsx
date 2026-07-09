// 감정 학습하기 — 리액트 island (점진 도입 첫 사례).
// 현재 학급 단계(level)의 "다음 단계(+1)"에서 새로 등장하는 감정을 미리 배운다.
// 최고 단계면 전체 감정 복습 모드. 둘러보기 → 확인 퀴즈(5문항/80% 통과) → 결과(통과 시 기록 저장).
// 데이터는 카탈로그/콘텐츠/퀴즈 모듈에서 직접, 저장은 window.saveEmotionLearningProgress.
import React, { useEffect, useState } from 'react';
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../data/emotion-catalog.js';
import { getEmotionContent } from '../../data/emotion-content.js';
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from '../../data/emotion-quiz.js';
import { EmotionImage } from '../emotion-image/EmotionImage.jsx';
import './emotion-learning.css';

const CATEGORY_LABEL = { positive: '기분 좋은 감정', neutral: '이런저런 감정', negative: '힘든 감정' };

function EmotionCard({ emotion }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="el-card" style={{ '--el-accent': emotion.color }}>
      <div className="el-card-top">
        <EmotionImage emotion={emotion} className="el-emoji el-emotion-image" />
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

export function EmotionLearning({
  grade,
  level,
  student,
  completedLevel,
  onSaveProgress = (data) => (typeof window !== 'undefined' && typeof window.saveEmotionLearningProgress === 'function' && window.saveEmotionLearningProgress(data)),
}) {
  const currentLevel = Number.isFinite(level) ? level : getDefaultLevel(grade);
  const newOnes = nextLevelEmotions(currentLevel);
  const isReview = newOnes.length === 0;
  const alreadyDone = Number.isFinite(completedLevel) && completedLevel >= currentLevel;

  const [view, setView] = useState('browse');
  const [quiz, setQuiz] = useState([]);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [saved, setSaved] = useState(false);
  const resultCorrect = view === 'result' ? scoreQuiz(quiz, answers) : 0;
  const resultPassed = view === 'result' ? isQuizPassed(resultCorrect, quiz.length) : false;

  useEffect(() => {
    if (view !== 'result' || !resultPassed || saved || !student) return;
    setSaved(true);
    onSaveProgress?.({
      school: student.school, grade: student.grade, class: student.class,
      number: student.number, name: student.name,
      level: currentLevel, quizTotal: quiz.length, quizCorrect: resultCorrect,
    });
  }, [currentLevel, quiz.length, resultCorrect, resultPassed, saved, student, view]);

  function startQuiz() {
    const q = buildEmotionQuiz({ level: currentLevel });
    if (q.length === 0) return;
    setQuiz(q); setQi(0); setAnswers([]); setSaved(false); setView('quiz');
  }
  function pick(option) {
    const next = answers.slice(); next[qi] = option; setAnswers(next);
    if (qi + 1 < quiz.length) setQi(qi + 1);
    else setView('result');
  }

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
    const correct = resultCorrect;
    const passed = resultPassed;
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
