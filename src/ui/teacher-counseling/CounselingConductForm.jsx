import React, { useEffect, useState } from 'react';
import { normalizeRelatedStudents, formatRelatedStudents } from '../../data/counseling-view-model.js';
import './counseling-conduct-form.css';

/*
 * 상담 진행 / 늦은 기록 작성 폼. counseling-classic.js의 showConductCounselingModal 문자열 폼을
 * React로 옮기고 '관련 학생'과 '교사 의견 및 지도 내용' 칸을 더했다. 모달 틀(showModal)과
 * 저장 후 화면 갱신은 기존 classic 흐름을 그대로 쓰고, 이 컴포넌트는 입력과 onSubmit 호출만 맡는다.
 */
function sortByNumber(a, b) {
  return (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0);
}

export function CounselingConductForm({
  schedule,
  isPastCounseling = false,
  dateLabel = '',
  avatarHtml = '',
  emotionIcon = '',
  minNextDate = '',
  loadStudents,
  onSubmit,
  onDeleteSchedule,
  onClose,
}) {
  const [students, setStudents] = useState([]);
  const [studentsState, setStudentsState] = useState(loadStudents ? 'loading' : 'idle');
  const [related, setRelated] = useState([]);
  const [extraName, setExtraName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loadStudents) return undefined;
    let alive = true;
    Promise.resolve()
      .then(() => loadStudents())
      .then((list) => {
        if (!alive) return;
        const others = (Array.isArray(list) ? list : [])
          .filter((s) => s && s.name && String(s.number) !== String(schedule.studentNumber))
          .map((s) => ({ number: String(s.number), name: s.name }))
          .sort(sortByNumber);
        setStudents(others);
        setStudentsState('ready');
      })
      .catch((error) => {
        console.error('관련 학생 목록 조회 오류:', error);
        if (alive) setStudentsState('error');
      });
    return () => { alive = false; };
  }, [loadStudents, schedule.studentNumber]);

  const isSelected = (s) => related.some((r) => r.number === s.number && r.name === s.name);

  const toggleStudent = (s) => {
    setRelated((prev) => (isSelected(s)
      ? prev.filter((r) => !(r.number === s.number && r.name === s.name))
      : [...prev, s]));
  };

  const addExtra = () => {
    const name = extraName.trim();
    if (!name) return;
    setRelated((prev) => normalizeRelatedStudents([...prev, { number: null, name }]));
    setExtraName('');
  };

  const removeRelated = (target) => {
    setRelated((prev) => prev.filter((r) => !(r.number === target.number && r.name === target.name)));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    data.relatedStudents = normalizeRelatedStudents(related);
    setSubmitting(true);
    try {
      await onSubmit?.(data);
    } finally {
      setSubmitting(false);
    }
  };

  const extras = related.filter((r) => !r.number);

  return (
    <div className="counseling-conduct-container-v2">
      <div className="conduct-header">
        <div className="student-basic">
          <span dangerouslySetInnerHTML={{ __html: avatarHtml }} />
          <div className="student-info">
            <h3>{schedule.studentNumber}번 {schedule.studentName}</h3>
            <span className="topic-label">{schedule.topic}</span>
          </div>
        </div>
        <div className="datetime-info">
          <div className="date-time">
            {dateLabel} {schedule.time}
            {isPastCounseling ? <span className="conduct-late-badge">(늦은 기록)</span> : null}
          </div>
          <div className="location">📍 {schedule.location}</div>
        </div>
      </div>

      {schedule.preparation ? (
        <div className="preparation-info">
          <div className="prep-header">
            <span className="prep-icon">📋</span>
            <span className="prep-title">사전 준비사항</span>
          </div>
          <div className="prep-content">{schedule.preparation}</div>
        </div>
      ) : null}

      {(schedule.originalEmotion || schedule.originalReason) ? (
        <div className="context-info">
          {schedule.originalEmotion ? (
            <span className="context-item">
              <span className="context-icon">💭</span>
              <span className="context-text">감정: {emotionIcon} {schedule.originalEmotion}</span>
            </span>
          ) : null}
          {schedule.originalReason ? (
            <span className="context-item">
              <span className="context-icon">💬</span>
              <span className="context-text">"{schedule.originalReason}"</span>
            </span>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        <div className="conduct-form">
          <div className="form-section">
            <label className="section-label" htmlFor="conduct-summary">
              상담 내용 요약 <span className="required">*</span>
            </label>
            <textarea
              id="conduct-summary"
              className="conduct-field-full"
              name="summary"
              rows={3}
              placeholder="오늘 상담한 주요 내용을 간단히 작성해주세요"
              required
            />
          </div>

          <div className="form-section">
            <span className="section-label">관련 학생</span>
            {studentsState === 'loading' ? (
              <p className="form-hint">학생 목록을 불러오는 중...</p>
            ) : null}
            {studentsState === 'error' ? (
              <p className="form-hint">학생 목록을 불러오지 못했습니다. 아래 칸에 직접 입력해주세요.</p>
            ) : null}
            {students.length > 0 ? (
              <div className="related-student-chips" role="group" aria-label="관련 학생 선택">
                {students.map((s) => {
                  const on = isSelected(s);
                  return (
                    <button
                      key={`${s.number}|${s.name}`}
                      type="button"
                      className={`related-student-chip${on ? ' is-selected' : ''}`}
                      aria-pressed={on}
                      onClick={() => toggleStudent(s)}
                    >
                      {s.number}번 {s.name}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <div className="related-student-extra">
              <input
                type="text"
                value={extraName}
                placeholder="다른 반 학생 등 직접 입력"
                aria-label="관련 학생 직접 입력"
                onChange={(e) => setExtraName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); addExtra(); }
                }}
              />
              <button type="button" className="related-student-add" onClick={addExtra}>추가</button>
            </div>
            {extras.length > 0 ? (
              <div className="related-student-chips">
                {extras.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    className="related-student-chip is-selected"
                    aria-label={`${s.name} 삭제`}
                    onClick={() => removeRelated(s)}
                  >
                    {s.name} ✕
                  </button>
                ))}
              </div>
            ) : null}
            {related.length > 0 ? (
              <small className="form-hint">선택됨: {formatRelatedStudents(related)}</small>
            ) : (
              <small className="form-hint">친구관계 상담처럼 함께 관련된 학생이 있으면 선택해주세요</small>
            )}
          </div>

          <div className="form-row">
            <div className="form-col">
              <label htmlFor="conduct-result">상담 결과 <span className="required">*</span></label>
              <select id="conduct-result" name="result" required defaultValue="">
                <option value="">선택하세요</option>
                <option value="resolved">✅ 문제 해결됨</option>
                <option value="improved">📈 개선됨</option>
                <option value="ongoing">👀 지속 관찰 필요</option>
                <option value="follow-up">🔄 추가 상담 필요</option>
              </select>
            </div>
            <div className="form-col">
              <label htmlFor="conduct-condition">학생 상태</label>
              <select id="conduct-condition" name="studentCondition" defaultValue="">
                <option value="">선택하세요</option>
                <option value="excellent">😊 매우 좋음</option>
                <option value="good">🙂 좋음</option>
                <option value="normal">😐 보통</option>
                <option value="concern">😟 우려</option>
                <option value="serious">😰 심각</option>
              </select>
            </div>
          </div>

          <div className="form-section">
            <label className="section-label" htmlFor="conduct-opinion">교사 의견 및 지도 내용</label>
            <textarea
              id="conduct-opinion"
              className="conduct-field-full"
              name="teacherOpinion"
              rows={3}
              placeholder="학생에 대한 교사 의견과 실제로 지도한 내용을 적어주세요"
            />
          </div>

          <div className="form-row">
            <div className="form-col">
              <label htmlFor="conduct-notes">추가 메모</label>
              <textarea id="conduct-notes" name="notes" rows={2} placeholder="특이사항, 학부모 상담 필요 여부 등" />
            </div>
            <div className="form-col">
              <label htmlFor="conduct-next-date">다음 상담 예정일</label>
              <input id="conduct-next-date" type="date" name="nextDate" min={minNextDate || undefined} />
              <small className="form-hint">추가 상담이 필요한 경우만</small>
            </div>
          </div>
        </div>

        <div className="conduct-actions">
          <button type="submit" className="btn-conduct-primary" disabled={submitting}>
            {submitting ? '저장 중...' : '✅ 상담 완료'}
          </button>
          <button type="button" className="btn-conduct-danger" onClick={() => onDeleteSchedule?.()}>
            🗑️ 일정 삭제
          </button>
          <button type="button" className="btn-conduct-cancel" onClick={() => onClose?.()}>
            닫기
          </button>
        </div>
      </form>
    </div>
  );
}

/* 저장된 기록에서 새 칸(관련 학생, 교사 의견 및 지도 내용)을 보여주는 조각. 값이 없으면 아무것도 그리지 않는다. */
export function CounselingRecordExtras({ record, variant = 'detail' }) {
  const relatedText = formatRelatedStudents(record?.relatedStudents);
  const opinion = record?.teacherOpinion;
  if (!relatedText && !opinion) return null;

  if (variant === 'report') {
    return (
      <>
        {relatedText ? (
          <div className="report-item-row">
            <div className="report-item-title">👥 관련 학생</div>
            <div className="report-item-content">{relatedText}</div>
          </div>
        ) : null}
        {opinion ? (
          <div className="report-item-row">
            <div className="report-item-title">🧑‍🏫 교사 의견 및 지도 내용</div>
            <div className="report-item-content counseling-extras-pre">{opinion}</div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      {relatedText ? (
        <div className="detail-item">
          <strong>관련 학생:</strong>
          <p>{relatedText}</p>
        </div>
      ) : null}
      {opinion ? (
        <div className="detail-item">
          <strong>교사 의견 및 지도 내용:</strong>
          <p className="counseling-extras-pre">{opinion}</p>
        </div>
      ) : null}
    </>
  );
}
