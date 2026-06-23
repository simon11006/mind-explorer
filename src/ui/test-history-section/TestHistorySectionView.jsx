import React from 'react';

/*
 * student-dashboard.js still owns Firestore queries, result navigation, date
 * formatting, and per-test branching. This island lets React own each generated
 * test-history section without changing the classic DOM contract.
 */
export function TestHistorySectionView({ html = '' }) {
  return (
    <div
      className="test-history-section-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

