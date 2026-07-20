import React, { useEffect, useState } from 'react';
import { useKfdHistory } from './useKfdHistory.js';
import { KfdResultView } from '../kfd-result/KfdResultView.jsx';
import { AppState } from '../../app/app-classic.js';

/*
 * 검사 기록(#test-history) 탭 안에 독립적으로 마운트되는 KFD 전용 섹션.
 * classic loadTestHistory()가 채우는 sct/htp/personality/relationship 4개
 * 컬럼과 달리, 이 컴포넌트는 useKfdHistory 훅으로 스스로 최신 KFD 검사를
 * 조회하고 "결과 보기" 클릭 시 자체 모달에 KfdResultView를 띄운다.
 */
export function KfdHistoryCard() {
  const currentUser = AppState?.currentUser || null;
  const { loading, test, count = 0 } = useKfdHistory(currentUser);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (loading) return;
    const countElement = document.getElementById('kfd-total-count');
    if (!countElement) return;
    const suffix = countElement.dataset.countSuffix || '개';
    countElement.textContent = `${count}${suffix}`;
  }, [count, loading]);

  return (
    <>
      <div className="column-test-section-header">
        <div className="column-section-title">🏠 우리 가족 그림탐험</div>
        <p className="column-section-desc">우리 가족이 함께 무엇을 하는지 그리며 가족의 모습을 탐험해봐요.</p>
      </div>
      <div className="column-test-records-container kfd-history-records">
        {loading && (
          <p className="loading-text"><i className="bx bx-loader bx-spin" /> 우리 가족 그림탐험 검사 기록을 불러오는 중...</p>
        )}
        {!loading && !test && (
          <div className="no-test-message">
            <div className="no-test-icon">🏠</div>
            <p>아직 완료한 우리 가족 그림탐험 검사가 없어요</p>
          </div>
        )}
        {!loading && test && (
          <div className="test-card">
            <div className="test-card-header">
              <div className="test-card-date">{test.date || ''}</div>
              <div className="test-card-type">
                <span className="test-icon">🏠</span> 우리 가족 그림탐험 검사
              </div>
            </div>
            <div className="test-card-footer">
              <div className="test-card-status">
                <span className="status-icon">✓</span> 검사 완료!
              </div>
              <button
                type="button"
                className="test-card-btn"
                onClick={() => setShowResult(true)}
              >
                결과 보기
              </button>
            </div>
          </div>
        )}
      </div>

      {showResult && test && (
        <div
          className="modal-backdrop kfd-history-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowResult(false)}
        >
          <div
            className="modal-container kfd-history-modal-container"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="kfd-history-modal-close"
              aria-label="닫기"
              onClick={() => setShowResult(false)}
            >
              <i className="bx bx-x" />
            </button>
            <KfdResultView
              analysis={test.analysis}
              drawing={test.drawing}
              studentName={currentUser?.name || ''}
              date={test.date || ''}
            />
          </div>
        </div>
      )}
    </>
  );
}

export default KfdHistoryCard;
