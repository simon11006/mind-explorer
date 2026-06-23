import React from 'react';

/*
 * relationship-module.js still owns analysis, persistence, recommendations,
 * i18n post-processing, and legacy button callbacks. This island lets React
 * own #relationship-result while preserving the generated markup contract.
 */
export function RelationshipResultView({ html = '' }) {
  return (
    <div
      className="relationship-result-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

