import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getPersonalityQuestionsForAnswerCount } from '../../data/personality-questions-bank.js';
import { PersonalityInsightPanel } from './PersonalityInsightPanel.jsx';

/*
 * personality-module.js still owns the scoring, AI calls, persistence, and the
 * legacy inline callback contract. This component makes #personality-result a
 * React-owned result island while preserving the existing generated markup.
 *
 * 하위요인/신뢰도 패널은 classic이 만든 보고서 HTML의 "성격 특성 상세 분석"
 * (.personality-traits-detail) 바로 앞에 portal로 삽입한다 — classic 마크업은
 * 건드리지 않고, 답안 원자료가 없는(구버전 저장 결과 등) 경우에는 표시하지 않는다.
 */

// dangerouslySetInnerHTML 요소는 재렌더될 때마다 innerHTML을 다시 써서, 효과에서
// 수동으로 삽입한 insight slot이 지워진다. memo로 감싸 html이 같으면 재렌더 자체를
// 막아 slot이 보존되게 한다.
const ResultHtmlIsland = memo(function ResultHtmlIsland({ html, hostRef }) {
  return (
    <div
      ref={hostRef}
      className="personality-result-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

export function PersonalityResultView({ html = '' }) {
  const hostRef = useRef(null);
  const [insight, setInsight] = useState(null); // { slot, answers, questions }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const anchor = host.querySelector('.personality-traits-detail');
    const state = (typeof window !== 'undefined' && window.PersonalityModule) || {};
    const answers = Array.isArray(state.answers) ? state.answers : [];
    if (!anchor || answers.length === 0) {
      setInsight(null);
      return undefined;
    }
    const questions = Array.isArray(state.questions) && state.questions.length === answers.length
      ? state.questions
      : getPersonalityQuestionsForAnswerCount(answers.length);
    if (questions.length !== answers.length) {
      setInsight(null);
      return undefined;
    }
    const slot = document.createElement('div');
    slot.className = 'personality-insight-slot';
    anchor.parentNode.insertBefore(slot, anchor);
    setInsight({ slot, answers, questions });
    return () => {
      slot.remove();
      setInsight(null);
    };
  }, [html]);

  return (
    <>
      <ResultHtmlIsland html={html} hostRef={hostRef} />
      {insight && createPortal(
        <PersonalityInsightPanel answers={insight.answers} questions={insight.questions} />,
        insight.slot,
      )}
    </>
  );
}
