import React from 'react';

function EmotionPill({ emotion }) {
  return (
    <span style={{ background: '#f1eefc', borderRadius: 999, padding: '2px 10px', fontSize: '0.85rem' }}>
      {emotion.icon} {emotion.name}
    </span>
  );
}

export function TeacherEmotionLevelControl({
  level,
  max = 8,
  emotions = [],
  next = [],
  showPrompt = false,
  progressSummary = null,
  onAdjust,
  onRaisePrompt,
  onDismissPrompt,
}) {
  return (
    <>
      {showPrompt ? (
        <div style={{ marginBottom: 12, padding: '10px 12px', background: '#e8f5e9', borderLeft: '4px solid #43a047', borderRadius: 8 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>새 학기예요!</div>
          <div className="form-hint" style={{ marginBottom: 8 }}>
            감정 학습하기로 충분히 익혔다면 다음 단계로 올려보세요. 자동으로 오르지는 않아요.
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="button" onClick={onRaisePrompt}>한 단계 올리기</button>
            <button className="btn btn-secondary" type="button" onClick={onDismissPrompt}>이번 학기 그대로</button>
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
        <button className="btn btn-secondary" type="button" onClick={() => onAdjust?.(-1)} disabled={level <= 1}>내리기</button>
        <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
          현재 {level}단계 · 감정 {emotions.length}개
        </div>
        <button className="btn btn-primary" type="button" onClick={() => onAdjust?.(1)} disabled={level >= max}>올리기</button>
      </div>

      <div className="form-hint" style={{ marginBottom: 8 }}>
        감정 학습하기로 충분히 익힌 뒤 단계를 올리면 감정 나침반에 더 많은 감정이 보여요.
      </div>

      <div>
        <strong style={{ fontSize: '0.85rem' }}>지금 우리 반 감정</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {emotions.map((emotion) => <EmotionPill key={emotion.name} emotion={emotion} />)}
        </div>
      </div>

      {next.length ? (
        <div className="form-hint" style={{ marginTop: 10 }}>
          다음 단계에서 새로 배울 감정: {next.map((emotion) => emotion.name).join(', ')}
        </div>
      ) : (
        <div className="form-hint" style={{ marginTop: 10 }}>
          최고 단계예요. 모든 감정을 사용할 수 있어요.
        </div>
      )}

      {progressSummary ? (
        <div className="form-hint" style={{ marginTop: 10 }}>
          이번 단계 학습 완료: <strong>{progressSummary.completed}명</strong>
          {progressSummary.names?.length ? ` (${progressSummary.names.join(', ')})` : ''}
        </div>
      ) : null}
    </>
  );
}
