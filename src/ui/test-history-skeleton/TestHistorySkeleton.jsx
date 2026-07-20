import React from 'react';
import { KfdHistoryCard } from '../kfd-history/KfdHistoryCard.jsx';

/*
 * student-dashboard.js의 loadTestHistory()가 #test-history에 매번 새로 만들던
 * "two-column-test-history-container" 정적 골격(헤더/4종 요약카운트/4개 컬럼 placeholder)을
 * React로 옮긴 셸. #sct-history/#htp-history/#personality-history/#relationship-history
 * 내부의 실제 검사기록 카드 목록은 여전히 loadTestHistory()가 Firestore에서 가져와
 * getElementById로 직접 innerHTML을 채운다(StudentProfileShell과 동일한 패턴) — 이 컴포넌트는
 * 그 자식 컨테이너들을 "비워둔 채" 제공하는 역할만 한다.
 *
 * KFD(가족동적화)는 예외다 — student-dashboard-classic.js의 loadTestHistory()는
 * sct/htp/personality/relationship 4종을 하드코딩한 클래식 파일이라 새 타입을 위해
 * 코드를 추가할 수 없다(클래식 래칫, ROADMAP §3). 대신 KfdHistoryCard가 이 셸 안에서
 * 완전히 독립적으로(자체 Firestore 조회 + 자체 결과 모달) 렌더된다 — classic의
 * loadTestHistory()는 이 섹션의 존재를 전혀 모른 채로 그대로 동작한다.
 */
export function TestHistorySkeleton({
  myTestRecordsLabel = '나의 검사 기록',
  itemsCountSuffix = '개',
  sct = { summaryTitle: '생각 탐험수첩', loading: '생각 탐험수첩 검사 기록을 불러오는 중...' },
  htp = { summaryTitle: '마음 그림여행', loading: '마음 그림여행 검사 기록을 불러오는 중...' },
  pitr = { summaryTitle: '비 내리는 날 내 마음 탐험', loading: '비 내리는 날 내 마음 탐험 검사 기록을 불러오는 중...' },
  kfd = { summaryTitle: '우리 가족 그림탐험' },
  personality = { summaryTitle: '성격돋보기', loading: '성격돋보기 검사 기록을 불러오는 중...' },
  relationship = { summaryTitle: '교우관계지도', loading: '교우관계지도 검사 기록을 불러오는 중...' },
}) {
  return (
    <div className="two-column-test-history-container">
      <div className="test-history-header">
        <div className="test-history-title">
          <span>📋</span> {myTestRecordsLabel}
        </div>
        <div className="test-history-summary">
          <div className="test-type-summary sct-summary">
            <div className="test-type-summary-title">📝 {sct.summaryTitle}</div>
            <div className="test-type-summary-count" id="sct-total-count">0{itemsCountSuffix}</div>
          </div>
          <div className="test-type-summary htp-summary">
            <div className="test-type-summary-title">🎨 {htp.summaryTitle}</div>
            <div className="test-type-summary-count" id="htp-total-count">0{itemsCountSuffix}</div>
          </div>
          <div className="test-type-summary pitr-summary">
            <div className="test-type-summary-title">☔ {pitr.summaryTitle}</div>
            <div className="test-type-summary-count" id="pitr-total-count">0{itemsCountSuffix}</div>
          </div>
          <div className="test-type-summary kfd-summary">
            <div className="test-type-summary-title">🏠 {kfd.summaryTitle}</div>
            <div className="test-type-summary-count" id="kfd-total-count" data-count-suffix={itemsCountSuffix}>0{itemsCountSuffix}</div>
          </div>
          <div className="test-type-summary personality-summary">
            <div className="test-type-summary-title">🔍 {personality.summaryTitle}</div>
            <div className="test-type-summary-count" id="personality-total-count">0{itemsCountSuffix}</div>
          </div>
          <div className="test-type-summary relationship-summary">
            <div className="test-type-summary-title">🗺️ {relationship.summaryTitle}</div>
            <div className="test-type-summary-count" id="relationship-total-count">0{itemsCountSuffix}</div>
          </div>
        </div>
      </div>

      <div className="two-column-test-content">
        <div className="test-column sct-column">
          <div id="sct-history" className="column-test-section">
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> {sct.loading}</p>
          </div>
        </div>
        <div className="test-column htp-column">
          <div id="htp-history" className="column-test-section">
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> {htp.loading}</p>
          </div>
        </div>
      </div>

      <div className="two-column-test-content">
        <div className="test-column pitr-column">
          <div id="pitr-history" className="column-test-section">
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> {pitr.loading}</p>
          </div>
        </div>
        <div className="test-column kfd-column">
          <div id="kfd-history" className="column-test-section">
            <KfdHistoryCard />
          </div>
        </div>
      </div>

      <div className="two-column-test-content">
        <div className="test-column personality-column">
          <div id="personality-history" className="column-test-section">
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> {personality.loading}</p>
          </div>
        </div>
        <div className="test-column relationship-column">
          <div id="relationship-history" className="column-test-section">
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> {relationship.loading}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
