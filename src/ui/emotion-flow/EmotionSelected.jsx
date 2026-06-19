import React from 'react';

export function EmotionSelected({ iconId, textId, text, icon = '🙂' }) {
  return (
    <div className="emotion-selected">
      <div id={iconId} className="emotion-large-icon">{icon}</div>
      <p id={textId}>{text}</p>
    </div>
  );
}
