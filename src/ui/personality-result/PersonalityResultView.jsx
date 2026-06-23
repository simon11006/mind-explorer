import React from 'react';

/*
 * personality-module.js still owns the scoring, AI calls, persistence, and the
 * legacy inline callback contract. This component makes #personality-result a
 * React-owned result island while preserving the existing generated markup.
 */
export function PersonalityResultView({ html = '' }) {
  return (
    <div
      className="personality-result-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

