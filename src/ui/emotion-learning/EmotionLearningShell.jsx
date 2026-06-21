import React from 'react';

export function EmotionLearningShell() {
  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
        <button className="btn btn-secondary" data-action="go-student-dashboard">돌아가기</button>
      </div>
      <div id="emotion-learning-mount" />
    </div>
  );
}
