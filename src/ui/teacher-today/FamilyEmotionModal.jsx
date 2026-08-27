import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { StudentEmotionRecordCard } from './StudentEmotionRecordCard.jsx';
import './family-emotion.css';

// 가족 도넛차트 조각을 클릭하면 뜨는 학생 목록 모달. position:fixed 오버레이로 뷰포트
// 중앙에 고정한다 — 클래식 showEmotionStudentsList()가 하던 scrollTop/scrollLeft 수동
// 계산과 !important 인라인 스타일 주입이 구조적으로 필요 없다(fixed는 뷰포트 기준).
//
// 2026-08-27: 카드 안(.dashboard-card는 overflow:hidden, 조상에 hover transform도 있다)에
// 그대로 두면 fixed의 기준이 뷰포트가 아니게 되거나 오버레이가 잘려서, 팝업이 화면 아래쪽에
// 반쯤 걸린 채 뜨고 어두운 배경도 보이지 않았다. document.body로 포털을 내보내 조상의
// transform/overflow/stacking context에서 완전히 떼어낸다.
export function FamilyEmotionModal({ group, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modal = (
    <div className="family-emotion-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="family-emotion-modal-popup" onClick={(event) => event.stopPropagation()}>
        <div className="emotion-modal-header">
          <h3>{group.emoji} {group.title}</h3>
          <div className="emotion-modal-stats">
            <span className="emotion-count">{group.count}명</span>
          </div>
          <button className="modal-close-btn" type="button" onClick={onClose} aria-label="닫기">
            <i className="bx bx-x" />
          </button>
        </div>
        <div className="emotion-modal-body">
          <div className="students-grid">
            {group.records.map((record) => (
              <StudentEmotionRecordCard
                key={record.id ?? `${record.studentNumber}-${record.emotion}`}
                record={record}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // 테스트(jsdom)에서도 document.body는 항상 있으므로 분기 없이 포털을 쓴다.
  return createPortal(modal, document.body);
}
