import React, { useEffect, useState } from 'react';
import { normalizeRelatedStudents, formatRelatedStudents, getCounselingTimeSlots } from '../../data/counseling-view-model.js';
import { getCounseleeLabel, isParentCounseling } from '../../data/counseling-records-export.js';
import './counseling-conduct-form.css';

/*
 * 상담 진행 / 늦은 기록 작성 폼. counseling-classic.js의 showConductCounselingModal 문자열 폼을
 * React로 옮기고 '관련 학생'과 '교사 의견 및 지도 내용' 칸을 더했다. 모달 틀(showModal)과
 * 저장 후 화면 갱신은 기존 classic 흐름을 그대로 쓰고, 이 컴포넌트는 입력과 onSubmit 호출만 맡는다.
 */
function sortByNumber(a, b) {
  return (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0);
}

const PARENT_RELATION_OPTIONS = ['어머니', '아버지', '보호자'];

// 상담 대상: 학생 본인 / 학부모(관계). 폼 이름 counselee, parentRelation으로 제출된다.
export function CounseleeField({ defaultCounselee = 'student', defaultRelation = '어머니', studentName = '' }) {
  const [counselee, setCounselee] = useState(defaultCounselee === 'parent' ? 'parent' : 'student');
  return (
    <div className="form-section">
      <span className="section-label">상담 대상</span>
      <div className="counselee-options" role="radiogroup" aria-label="상담 대상">
        <label className={`counselee-option${counselee === 'student' ? ' is-selected' : ''}`}>
          <input
            type="radio"
            name="counselee"
            value="student"
            checked={counselee === 'student'}
            onChange={() => setCounselee('student')}
          />
          🧒 학생{studentName ? ` (${studentName})` : ''}
        </label>
        <label className={`counselee-option${counselee === 'parent' ? ' is-selected' : ''}`}>
          <input
            type="radio"
            name="counselee"
            value="parent"
            checked={counselee === 'parent'}
            onChange={() => setCounselee('parent')}
          />
          👪 학부모
        </label>
        {counselee === 'parent' ? (
          <select
            className="counselee-relation"
            name="parentRelation"
            aria-label="학부모 관계"
            defaultValue={PARENT_RELATION_OPTIONS.includes(defaultRelation) ? defaultRelation : '어머니'}
          >
            {PARENT_RELATION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        ) : null}
      </div>
    </div>
  );
}

// 우리 반 학생 목록(주 상담 학생 제외, 번호순). loadStudents가 없으면 'idle'.
export function useClassStudents(loadStudents, excludeNumber) {
  const [students, setStudents] = useState([]);
  const [state, setState] = useState(loadStudents ? 'loading' : 'idle');

  useEffect(() => {
    if (!loadStudents) return undefined;
    let alive = true;
    Promise.resolve()
      .then(() => loadStudents())
      .then((list) => {
        if (!alive) return;
        const others = (Array.isArray(list) ? list : [])
          .filter((s) => s && s.name && String(s.number) !== String(excludeNumber))
          .map((s) => ({ number: String(s.number), name: s.name }))
          .sort(sortByNumber);
        setStudents(others);
        setState('ready');
      })
      .catch((error) => {
        console.error('관련 학생 목록 조회 오류:', error);
        if (alive) setState('error');
      });
    return () => { alive = false; };
  }, [loadStudents, excludeNumber]);

  return { students, state };
}

const sameStudent = (a, b) => a.number === b.number && a.name === b.name;

// 관련 학생 선택 칸(우리 반 칩 + 직접 입력). value/onChange로 제어한다.
export function RelatedStudentsField({ students = [], state = 'idle', value = [], onChange }) {
  const [extraName, setExtraName] = useState('');
  const isSelected = (s) => value.some((r) => sameStudent(r, s));
  const set = (next) => onChange?.(normalizeRelatedStudents(next));

  const toggleStudent = (s) => set(isSelected(s) ? value.filter((r) => !sameStudent(r, s)) : [...value, s]);
  const addExtra = () => {
    const name = extraName.trim();
    if (!name) return;
    set([...value, { number: null, name }]);
    setExtraName('');
  };
  // 우리 반 칩으로 표시되지 않는 항목(직접 입력·이전에 저장된 다른 반 학생)은 아래에 따로 보여준다.
  const extras = value.filter((r) => !students.some((s) => sameStudent(s, r)));

  return (
    <div className="form-section">
      <span className="section-label">관련 학생</span>
      {state === 'loading' ? <p className="form-hint">학생 목록을 불러오는 중...</p> : null}
      {state === 'error' ? (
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
          {extras.map((s) => {
            const label = s.number ? `${s.number}번 ${s.name}` : s.name;
            return (
              <button
                key={`${s.number ?? ''}|${s.name}`}
                type="button"
                className="related-student-chip is-selected"
                aria-label={`${label} 삭제`}
                onClick={() => set(value.filter((r) => !sameStudent(r, s)))}
              >
                {label} ✕
              </button>
            );
          })}
        </div>
      ) : null}
      {value.length > 0 ? (
        <small className="form-hint">선택됨: {formatRelatedStudents(value)}</small>
      ) : (
        <small className="form-hint">친구관계 상담처럼 함께 관련된 학생이 있으면 선택해주세요</small>
      )}
    </div>
  );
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
  const { students, state: studentsState } = useClassStudents(loadStudents, schedule.studentNumber);
  const [related, setRelated] = useState([]);
  const [submitting, setSubmitting] = useState(false);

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

          <CounseleeField
            defaultCounselee={schedule.counselee}
            defaultRelation={schedule.parentRelation}
            studentName={schedule.studentName}
          />

          <RelatedStudentsField students={students} state={studentsState} value={related} onChange={setRelated} />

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

/* 저장된 기록에서 새 칸(상담 대상이 학부모일 때, 관련 학생, 교사 의견 및 지도 내용)을 보여주는 조각.
 * 값이 없으면 아무것도 그리지 않는다. */
export function CounselingRecordExtras({ record, variant = 'detail' }) {
  const counseleeText = isParentCounseling(record) ? getCounseleeLabel(record) : '';
  const relatedText = formatRelatedStudents(record?.relatedStudents);
  const opinion = record?.teacherOpinion;
  if (!counseleeText && !relatedText && !opinion) return null;

  const rows = [
    counseleeText ? { key: 'counselee', icon: '👪', title: '상담 대상', text: counseleeText } : null,
    relatedText ? { key: 'related', icon: '👥', title: '관련 학생', text: relatedText } : null,
    opinion ? { key: 'opinion', icon: '🧑‍🏫', title: '교사 의견 및 지도 내용', text: opinion, pre: true } : null,
  ].filter(Boolean);

  if (variant === 'report') {
    return (
      <>
        {rows.map((r) => (
          <div className="report-item-row" key={r.key}>
            <div className="report-item-title">{r.icon} {r.title}</div>
            <div className={`report-item-content${r.pre ? ' counseling-extras-pre' : ''}`}>{r.text}</div>
          </div>
        ))}
      </>
    );
  }

  return (
    <>
      {rows.map((r) => (
        <div className="detail-item" key={r.key}>
          <strong>{r.title}:</strong>
          <p className={r.pre ? 'counseling-extras-pre' : undefined}>{r.text}</p>
        </div>
      ))}
    </>
  );
}

/*
 * 상담 기록 수정 폼. counseling-classic.js의 showEditCounselingModal 문자열 폼을 React로 옮기고
 * 관련 학생·교사 의견 및 지도 내용 칸을 더했다. 옮기면서 고친 점:
 * - 시간 선택이 저장된 시간을 선택하지 못하고 항상 08:30으로 돌아가던 문제
 * - innerHTML 안의 <script>가 실행되지 않아 '추가 상담 필요'를 골라도 다음 상담 예정일이 안 보이던 문제
 * 다음 상담 예정일 입력은 숨겨져 있어도 항상 폼에 남겨 기존처럼 저장된 값을 보존한다.
 */
export function CounselingEditForm({ record, avatarHtml = '', minNextDate = '', loadStudents, onSubmit, onClose }) {
  const { students, state: studentsState } = useClassStudents(loadStudents, record.studentNumber);
  const [related, setRelated] = useState(() => normalizeRelatedStudents(record.relatedStudents));
  const [result, setResult] = useState(record.result || '');
  const [submitting, setSubmitting] = useState(false);
  const timeSlots = getCounselingTimeSlots(record.time);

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

  return (
    <div className="counseling-conduct-container">
      <div className="schedule-info-card-slim">
        <div className="schedule-header-slim">
          <span dangerouslySetInnerHTML={{ __html: avatarHtml }} />
          <div className="schedule-title-slim">{record.studentNumber}번 {record.studentName}</div>
        </div>
        <div className="schedule-info-slim">주제: {record.topic}</div>
      </div>

      <form id="edit-counseling-form" className="counseling-edit-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="edit-date">상담 날짜 <span className="required">*</span></label>
            <input type="date" id="edit-date" name="date" defaultValue={record.date} required />
          </div>
          <div className="form-group">
            <label htmlFor="edit-time">상담 시간 <span className="required">*</span></label>
            <select id="edit-time" name="time" defaultValue={record.time || timeSlots[0]} required>
              {timeSlots.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="edit-location">상담 장소 <span className="required">*</span></label>
          <input type="text" id="edit-location" name="location" defaultValue={record.location || '교실'} required />
        </div>

        <div className="form-section">
          <label htmlFor="edit-summary">상담 내용 <span className="required">*</span></label>
          <textarea
            id="edit-summary"
            name="summary"
            rows={4}
            placeholder="상담에서 나눈 주요 내용을 기록해주세요"
            defaultValue={record.summary || record.content || ''}
            required
          />
        </div>

        <CounseleeField
          defaultCounselee={record.counselee}
          defaultRelation={record.parentRelation}
          studentName={record.studentName}
        />

        <RelatedStudentsField students={students} state={studentsState} value={related} onChange={setRelated} />

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="edit-result">상담 결과 <span className="required">*</span></label>
            <select id="edit-result" name="result" value={result} onChange={(e) => setResult(e.target.value)} required>
              <option value="">결과를 선택하세요</option>
              <option value="resolved">✅ 문제 해결됨</option>
              <option value="improved">📈 개선됨</option>
              <option value="ongoing">👀 지속 관찰 필요</option>
              <option value="follow-up">🔄 추가 상담 필요</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="edit-condition">학생 상태</label>
            <select id="edit-condition" name="studentCondition" defaultValue={record.studentCondition || ''}>
              <option value="">상태를 선택하세요</option>
              <option value="excellent">😊 매우 좋음</option>
              <option value="good">🙂 좋음</option>
              <option value="normal">😐 보통</option>
              <option value="concern">😟 우려</option>
              <option value="serious">😰 심각</option>
            </select>
          </div>
        </div>

        <div className="form-section">
          <label htmlFor="edit-opinion">교사 의견 및 지도 내용</label>
          <textarea
            id="edit-opinion"
            name="teacherOpinion"
            rows={3}
            placeholder="학생에 대한 교사 의견과 실제로 지도한 내용을 적어주세요"
            defaultValue={record.teacherOpinion || ''}
          />
        </div>

        <div className="form-section">
          <label htmlFor="edit-notes">추가 관찰사항</label>
          <textarea
            id="edit-notes"
            name="notes"
            rows={3}
            placeholder="특이사항이나 추가 관찰사항을 기록해주세요"
            defaultValue={record.notes || ''}
          />
        </div>

        <div className="form-section" hidden={result !== 'follow-up'}>
          <label htmlFor="edit-next-date">다음 상담 예정일</label>
          <input
            type="date"
            id="edit-next-date"
            name="nextDate"
            defaultValue={record.nextDate || ''}
            min={minNextDate || undefined}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? '저장 중...' : '💾 수정 완료'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onClose?.()}>취소</button>
        </div>
      </form>
    </div>
  );
}
