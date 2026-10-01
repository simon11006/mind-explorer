import React, { useEffect } from 'react';
import { useKfdHistory } from './useKfdHistory.js';
import { AppState } from '../../app/app-classic.js';

/*
 * 검사 기록(#test-history) 탭 안에 독립적으로 마운트되는 KFD 전용 섹션.
 * classic loadTestHistory()가 채우는 sct/htp/personality/relationship 컬럼과 달리, 이
 * 컴포넌트는 useKfdHistory 훅으로 스스로 KFD 검사들을 조회한다.
 *
 * "결과 보기"는 다른 검사와 똑같이 전체 화면 결과지(#kfd-module의 결과 화면)를 연다.
 * 예전에는 이 카드 안의 작은 팝업으로만 띄워서, 다른 검사 결과지처럼 뜨지 않고
 * 소감도 볼 수 없었다(2026-10-02 수정). 결과 화면은 KfdModuleShell이 소유하며
 * window.showKfdResult(test)로 연다(PITR의 window.showPitrResult와 같은 규약).
 */

// 다른 검사 카드와 같은 날짜 표기(2026.09.29). 저장 값은 'YYYY-MM-DD'.
export function formatKfdCardDate(date) {
  return String(date || '').replace(/-/g, '.');
}

export function KfdHistoryCard() {
  const currentUser = AppState?.currentUser || null;
  const { loading, test, tests, count = 0 } = useKfdHistory(currentUser);
  const list = Array.isArray(tests) && tests.length ? tests : (test ? [test] : []);

  useEffect(() => {
    if (loading) return;
    const countElement = document.getElementById('kfd-total-count');
    if (!countElement) return;
    const suffix = countElement.dataset.countSuffix || '개';
    countElement.textContent = `${count}${suffix}`;
  }, [count, loading]);

  const openResult = (item) => {
    if (typeof window.showKfdResult === 'function') {
      window.showKfdResult(item);
    } else {
      alert('결과 화면을 준비하는 중입니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.');
    }
  };

  return (
    <>
      <div className="column-test-section-header">
        <h3 className="column-section-title">
          <span className="section-icon">🏠</span> 우리 가족 그림탐험 검사
        </h3>
        <p className="column-section-desc">우리 가족이 함께 무엇을 하는지 그리며 가족의 모습을 탐험해봐요.</p>
      </div>
      <div className="column-test-records-container kfd-history-records">
        {loading && (
          <p className="loading-text"><i className="bx bx-loader bx-spin" /> 우리 가족 그림탐험 검사 기록을 불러오는 중...</p>
        )}
        {!loading && list.length === 0 && (
          <div className="no-test-message">
            <div className="no-test-icon">🏠</div>
            <p>아직 완료한 우리 가족 그림탐험 검사가 없어요</p>
          </div>
        )}
        {!loading && list.length > 0 && (
          <div className="test-card-grid">
            {list.map((item, index) => (
              <div className="test-card" key={item.id || `${item.timestamp}-${index}`}>
                {index === 0 ? <div className="new-badge kfd-new-badge">NEW!</div> : null}
                <div className="test-card-header">
                  <div className="test-card-date">{formatKfdCardDate(item.date)}</div>
                  <div className="test-card-type">
                    <span className="test-icon">🏠</span> 우리 가족 그림탐험 검사
                  </div>
                </div>
                <div className="test-card-footer">
                  <div className="test-card-status">
                    <span className="status-icon">✓</span> 검사 완료!
                  </div>
                  <button type="button" className="test-card-btn" onClick={() => openResult(item)}>
                    결과 보기
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default KfdHistoryCard;
