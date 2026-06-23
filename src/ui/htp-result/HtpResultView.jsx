import React from 'react';

/*
 * htp-module.js still owns HTP analysis, drawing data, persistence, and all
 * post-render listeners. This component makes #htp-result a React-owned result
 * island while preserving the generated legacy markup contract.
 */
export function HtpResultView({ html = '' }) {
  return (
    <div
      className="htp-result-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

