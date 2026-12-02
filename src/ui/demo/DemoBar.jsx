import React, { useState } from 'react';

/*
 * 체험 중 화면 아래에 떠 있는 표시줄. 기존 화면 레이아웃에는 끼어들지 않도록 떠 있는 형태로
 * 두고, 체험이라는 사실·역할 전환·안내 다시 보기·체험 끝내기를 한곳에 모은다.
 */
export function DemoBar({ role, aiStatus, onSwitchRole, onShowGuide, onExit }) {
  const [confirmingExit, setConfirmingExit] = useState(false);
  const isTeacher = role === 'teacher';

  return (
    <div className="mte-demo-bar" role="region" aria-label="체험 모드">
      <span className="mte-demo-bar__badge">체험 모드</span>
      <span className="mte-demo-bar__who">
        {isTeacher ? '🧑‍🏫 김하늘 선생님으로 둘러보는 중' : '🧒 이서연 학생으로 둘러보는 중'}
        <small> · 처인초등학교 · 이름과 기록은 모두 가상이에요</small>
      </span>
      {aiStatus ? <span className="mte-demo-bar__ai" role="status">{aiStatus}</span> : null}
      <span className="mte-demo-bar__actions">
        <button type="button" className="mte-demo-bar__btn mte-demo-bar__btn--primary" onClick={onSwitchRole}>
          {isTeacher ? '🧒 학생 화면으로' : '🧑‍🏫 선생님 화면으로'}
        </button>
        <button type="button" className="mte-demo-bar__btn" onClick={onShowGuide}>안내</button>
        {confirmingExit ? (
          <>
            <span className="mte-demo-bar__confirm">체험 기록이 모두 지워져요</span>
            <button type="button" className="mte-demo-bar__btn mte-demo-bar__btn--danger" onClick={onExit}>끝내기</button>
            <button type="button" className="mte-demo-bar__btn" onClick={() => setConfirmingExit(false)}>계속 체험</button>
          </>
        ) : (
          <button type="button" className="mte-demo-bar__btn" onClick={() => setConfirmingExit(true)}>체험 끝내기</button>
        )}
      </span>
    </div>
  );
}
