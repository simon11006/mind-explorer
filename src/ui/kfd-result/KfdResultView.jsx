import React from 'react';

/*
 * KFD 학생용 결과 화면. 그림은 이미 캔버스/업로드 단계에서 그레이스케일로
 * 정규화되었으므로 여기서는 CSS 필터를 추가로 걸지 않고 원본 dataURL을 그대로 보여준다
 * (색채 재해석을 막기 위해 무채색 전제를 결과 화면까지 그대로 유지).
 */
export function KfdResultView({ analysis = {}, drawing = '', studentName = '' }) {
  const {
    greeting = '',
    familyStrengths = [],
    heartMessage = '',
    familyActivity = '',
    cheerMessage = '',
  } = analysis || {};

  return (
    <div className="kfd-result-view">
      <div className="kfd-result-card kfd-result-greeting">
        <p>{greeting}</p>
      </div>

      <div className="kfd-result-card kfd-result-drawing-card">
        <img
          className="kfd-result-drawing"
          src={drawing}
          alt={`${studentName || '학생'}이(가) 그린 우리 가족 그림`}
        />
      </div>

      <div className="kfd-result-card">
        <h3>우리 가족의 좋은 점</h3>
        <ul className="kfd-result-strengths">
          {(familyStrengths || []).map((strength, index) => (
            <li key={index}>{strength}</li>
          ))}
        </ul>
      </div>

      <div className="kfd-result-card">
        <h3>내 마음 이야기</h3>
        <p>{heartMessage}</p>
      </div>

      <div className="kfd-result-card">
        <h3>가족과 함께 해보면 좋을 활동</h3>
        <p>{familyActivity}</p>
      </div>

      <div className="kfd-result-card kfd-result-cheer">
        <p>{cheerMessage}</p>
      </div>
    </div>
  );
}

export default KfdResultView;
