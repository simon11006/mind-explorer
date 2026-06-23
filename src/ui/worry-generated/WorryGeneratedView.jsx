import React from 'react';

/*
 * worry-module.js still owns board state, persistence, reactions, comments,
 * and edit flows. This island lets React own the generated write/detail
 * screens while preserving the existing DOM contract for classic callbacks.
 */
export function WorryGeneratedView({ html = '' }) {
  return (
    <div
      className="worry-generated-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

