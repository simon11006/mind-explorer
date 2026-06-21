import React from 'react';

export function MealCheckScreen({
  onBack = () => window.showEmotionContent?.('counseling-options'),
  onChangeMealDate = (delta) => window.changeMealDate?.(delta),
} = {}) {
  return (
    <div id="meal-check-screen" className="module-content hidden">
      <div className="meal-header">
        <button className="back-btn" type="button" onClick={onBack}>
          <i className="bx bx-arrow-back" />
          <span>돌아가기</span>
        </button>
        <h2>🍽️ 오늘의 급식</h2>
        <p id="meal-school-subtitle">학교 급식 메뉴를 확인하세요</p>
      </div>

      <div className="meal-loading" id="meal-loading" style={{ display: 'none' }}>
        <div className="meal-spinner" />
        <p>급식 메뉴를 불러오고 있습니다...</p>
      </div>

      <div className="meal-date-nav" id="meal-date-nav" style={{ display: 'none' }}>
        <button className="meal-date-btn" type="button" onClick={() => onChangeMealDate(-1)}>
          <i className="bx bx-chevron-left" />
        </button>
        <span id="meal-date-label" />
        <button className="meal-date-btn" type="button" onClick={() => onChangeMealDate(1)}>
          <i className="bx bx-chevron-right" />
        </button>
      </div>

      <div className="meal-results" id="meal-results" style={{ display: 'none' }}>
        <div className="meal-header-with-school" id="meal-header-with-school" />
        <div className="meal-cards-container" id="meal-cards-container" />
        <div className="allergy-info-card" id="allergy-info-card" style={{ display: 'none' }}>
          <h4>알레르기 유발 식재료 번호</h4>
          <div className="allergy-grid" id="allergy-grid" />
        </div>
      </div>

      <div className="meal-no-data" id="meal-no-data" style={{ display: 'none' }}>
        <div className="no-data-icon">🍽️</div>
        <h3>급식 정보를 찾을 수 없습니다</h3>
        <p>주말이나 공휴일, 방학 기간에는 급식이 제공되지 않을 수 있습니다.</p>
      </div>
    </div>
  );
}
