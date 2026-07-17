import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getPersonalityQuestionsForAnswerCount } from '../../data/personality-questions-bank.js';
import { PersonalityInsightPanel } from '../personality-result/PersonalityInsightPanel.jsx';

/*
 * personality-module-classic.js's displayTeacherReport() still owns building the report
 * HTML string (AI free text mixed with markup) and mounts it here via
 * window.mountPersonalityTeacherReportView, following the same TeacherReportHtmlView
 * passthrough pattern used for other teacher reports. This wrapper additionally portals
 * the hub/facet + reliability panel (shared with the student report — PersonalityInsightPanel)
 * into the existing "2. 영역별 분석" section, using the .profile-grid class that section
 * already renders — no classic markup changes needed to add the anchor.
 */
const ReportHtmlIsland = memo(function ReportHtmlIsland({ html, hostRef }) {
  return (
    <div
      ref={hostRef}
      className="teacher-report-html"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

export function PersonalityTeacherReportView({ html = '', answers }) {
  const hostRef = useRef(null);
  const [insight, setInsight] = useState(null); // { slot, answers, questions }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const domainGrid = host.querySelector('.profile-grid');
    const anchorSection = domainGrid ? domainGrid.closest('.analysis-section') : null;
    const validAnswers = Array.isArray(answers) ? answers : [];
    if (!anchorSection || validAnswers.length === 0) {
      setInsight(null);
      return undefined;
    }
    const questions = getPersonalityQuestionsForAnswerCount(validAnswers.length);
    if (questions.length !== validAnswers.length) {
      setInsight(null);
      return undefined;
    }
    const slot = document.createElement('div');
    slot.className = 'personality-insight-slot';
    anchorSection.parentNode.insertBefore(slot, anchorSection.nextSibling);
    setInsight({ slot, answers: validAnswers, questions });
    return () => {
      slot.remove();
      setInsight(null);
    };
  }, [html, answers]);

  return (
    <>
      <ReportHtmlIsland html={html} hostRef={hostRef} />
      {insight && createPortal(
        <PersonalityInsightPanel answers={insight.answers} questions={insight.questions} />,
        insight.slot,
      )}
    </>
  );
}
