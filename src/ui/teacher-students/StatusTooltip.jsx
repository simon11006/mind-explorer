import React from 'react';

// teacher/t-students-main.js의 showTooltip()/hideTooltip() React 이전.
export function StatusTooltip({ tooltip }) {
  if (!tooltip) return null;
  return (
    <div
      style={{
        position: 'fixed',
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        color: 'white',
        padding: '8px 12px',
        borderRadius: 4,
        fontSize: 14,
        zIndex: 99999,
        maxWidth: 300,
        wordWrap: 'break-word',
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        pointerEvents: 'none',
        left: tooltip.left,
        top: tooltip.top,
        transform: 'translateX(-50%)',
      }}
    >
      {tooltip.text}
    </div>
  );
}
