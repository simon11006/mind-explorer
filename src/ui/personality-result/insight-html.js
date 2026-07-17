// PersonalityInsightPanel(하위요인 프로파일 + 응답 신뢰도)을 정적 HTML 문자열로 렌더.
// 교사용 보고서처럼 classic이 하나의 큰 HTML 문자열을 조립하는 화면에서, 같은 React
// 컴포넌트를 단일 출처로 재사용하기 위한 어댑터다(인쇄에도 그대로 포함된다).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PersonalityInsightPanel } from './PersonalityInsightPanel.jsx';
import { getPersonalityQuestionsForAnswerCount } from '../../data/personality-questions-bank.js';

export function buildPersonalityInsightHTML(answers) {
  if (!Array.isArray(answers) || answers.length === 0) return '';
  const questions = getPersonalityQuestionsForAnswerCount(answers.length);
  if (questions.length !== answers.length) return '';
  try {
    return renderToStaticMarkup(
      React.createElement(PersonalityInsightPanel, { answers, questions }),
    );
  } catch (error) {
    console.warn('buildPersonalityInsightHTML 렌더 실패:', error);
    return '';
  }
}
