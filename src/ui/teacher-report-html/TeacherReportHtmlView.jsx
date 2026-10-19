import React from 'react';
import { isDemoMode } from '../../app/demo/demo-mode.js';
import { prepareDemoReportHtml } from '../demo/demo-report-html.js';

/*
 * Generic passthrough for teacher "full-screen report" bodies that classic JS
 * still builds as one big HTML string (AI-generated free text mixed with
 * markup, e.g. personality-module.js's displayTeacherReport()). Mirrors the
 * already-established pattern used by WorryGeneratedView/PersonalityResultView:
 * classic JS keeps owning data + string construction, React just owns the DOM
 * node it's written into so a raw innerHTML write never bypasses a React root.
 * Use this instead of recreating an entire report as JSX when the content is
 * mostly opaque AI text — a full JSX rewrite would risk diverging from the
 * "behavior never changes" rule, since these strings are interpolated as raw
 * HTML today (no escaping) and a careless JSX port could change that.
 */
export function TeacherReportHtmlView({ html = '' }) {
  return <div className="teacher-report-html" dangerouslySetInnerHTML={{ __html: prepareDemoReportHtml(html, isDemoMode()) }} />;
}
