import React, { useEffect } from 'react';
import { StudentEmotionRecordCard } from './StudentEmotionRecordCard.jsx';
import './family-emotion.css';

// 가족 도넛차트 조각을 클릭하면 뜨는 학생 목록 모달. position:fixed 오버레이로 뷰포트
// 중앙에 고정한다 — 클래식 showEmotionStudentsList()가 하던 scrollTop/scrollLeft 수동
// 계산과 !important 인라인 스타일 주입이 구조적으로 필요 없다(fixed는 뷰포트 기준).
export function FamilyEmotionModal({ group, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="family-emotion-modal-backdrop" onClick={onClose}>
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
}
