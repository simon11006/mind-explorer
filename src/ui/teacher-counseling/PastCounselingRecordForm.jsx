import React, { useState } from 'react';
import { CounseleeField, RelatedStudentsField, useClassStudents } from './CounselingConductForm.jsx';
import { normalizeRelatedStudents, getCounselingTimeSlots } from '../../data/counseling-view-model.js';
import './counseling-conduct-form.css';

export const COUNSELING_TOPICS = [
  { value: '감정문제', label: '😊 감정 문제' },
  { value: '친구관계', label: '👫 친구 관계' },
  { value: '학업어려움', label: '📚 학업 어려움' },
  { value: '가족문제', label: '👪 가족 문제' },
  { value: '진로상담', label: '🚀 진로 상담' },
  { value: '기타', label: '✨ 기타' },
];

/*
 * 이미 끝난 상담을 예약 없이 바로 기록하는 폼. 날짜·내용 등을 한 번에 적으면 완료된 상담 기록으로
 * 저장된다(저장은 onSubmit이 맡는다 — past-record.js의 savePastCounselingRecord).
 */
export function PastCounselingRecordForm({ loadStudents, today = '', defaultTime = '', onSubmit, onClose }) {
  const { students, state: studentsState } = useClassStudents(loadStudents, null);
  const [studentKey, setStudentKey] = useState('');
  const [related, setRelated] = useState([]);
  const [result, setResult] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const timeSlots = getCounselingTimeSlots(defaultTime);

  const selectedNumber = studentKey.split('|')[0];
  const selectedName = studentKey.split('|').slice(1).join('|');
  const relatedCandidates = students.filter((s) => s.number !== selectedNumber);

  const handleStudentChange = (value) => {
    setStudentKey(value);
    const num = value.split('|')[0];
    setRelated((prev) => prev.filter((r) => r.number !== num));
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

  return (
    <div className="counseling-conduct-container-v2 past-record-form">
      <p className="past-record-intro">
        이미 진행한 상담을 예약 없이 바로 기록합니다. 저장하면 상담 기록에 완료된 상담으로 추가돼요.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="conduct-form">
          <div className="form-row">
            <div className="form-col">
              <label htmlFor="past-student">학생 <span className="required">*</span></label>
              <select
                id="past-student"
                name="student"
                value={studentKey}
                onChange={(e) => handleStudentChange(e.target.value)}
                required
              >
                <option value="">
                  {studentsState === 'loading' ? '학생 목록을 불러오는 중...' : '학생을 선택하세요'}
                </option>
                {students.map((s) => (
                  <option key={`${s.number}|${s.name}`} value={`${s.number}|${s.name}`}>
                    {s.number}번 {s.name}
                  </option>
                ))}
              </select>
              {studentsState === 'error' ? (
                <small className="form-hint">학생 목록을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.</small>
              ) : null}
            </div>
            <div className="form-col">
              <label htmlFor="past-topic">상담 주제 <span className="required">*</span></label>
              <select id="past-topic" name="topic" defaultValue="" required>
                <option value="">주제를 선택하세요</option>
                {COUNSELING_TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>

          <CounseleeField studentName={selectedName} />

          <div className="form-row past-record-when">
            <div className="form-col">
              <label htmlFor="past-date">상담 날짜 <span className="required">*</span></label>
              <input id="past-date" type="date" name="date" defaultValue={today} max={today || undefined} required />
            </div>
            <div className="form-col">
              <label htmlFor="past-time">상담 시간 <span className="required">*</span></label>
              <select id="past-time" name="time" defaultValue={defaultTime || timeSlots[0]} required>
                {timeSlots.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="form-section">
            <label className="section-label" htmlFor="past-location">상담 장소 <span className="required">*</span></label>
            <input id="past-location" className="conduct-field-full" type="text" name="location" defaultValue="교실" required />
          </div>

          <div className="form-section">
            <label className="section-label" htmlFor="past-summary">
              상담 내용 요약 <span className="required">*</span>
            </label>
            <textarea
              id="past-summary"
              className="conduct-field-full"
              name="summary"
              rows={3}
              placeholder="상담한 주요 내용을 작성해주세요"
              required
            />
          </div>

          <RelatedStudentsField
            students={relatedCandidates}
            state={studentsState}
            value={related}
            onChange={setRelated}
          />

          <div className="form-row">
            <div className="form-col">
              <label htmlFor="past-result">상담 결과 <span className="required">*</span></label>
              <select id="past-result" name="result" value={result} onChange={(e) => setResult(e.target.value)} required>
                <option value="">선택하세요</option>
                <option value="resolved">✅ 문제 해결됨</option>
                <option value="improved">📈 개선됨</option>
                <option value="ongoing">👀 지속 관찰 필요</option>
                <option value="follow-up">🔄 추가 상담 필요</option>
              </select>
            </div>
            <div className="form-col">
              <label htmlFor="past-condition">학생 상태</label>
              <select id="past-condition" name="studentCondition" defaultValue="">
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
            <label className="section-label" htmlFor="past-opinion">교사 의견 및 지도 내용</label>
            <textarea
              id="past-opinion"
              className="conduct-field-full"
              name="teacherOpinion"
              rows={3}
              placeholder="학생에 대한 교사 의견과 실제로 지도한 내용을 적어주세요"
            />
          </div>

          <div className="form-row">
            <div className="form-col">
              <label htmlFor="past-notes">추가 메모</label>
              <textarea id="past-notes" name="notes" rows={2} placeholder="특이사항, 학부모 상담 필요 여부 등" />
            </div>
            <div className="form-col">
              <label htmlFor="past-next-date">다음 상담 예정일</label>
              <input id="past-next-date" type="date" name="nextDate" />
              <small className="form-hint">
                {result === 'follow-up' ? '추가 상담 날짜를 정했다면 적어주세요' : '추가 상담이 필요한 경우만'}
              </small>
            </div>
          </div>
        </div>

        <div className="conduct-actions">
          <button type="submit" className="btn-conduct-primary" disabled={submitting}>
            {submitting ? '저장 중...' : '💾 상담 기록 저장'}
          </button>
          <button type="button" className="btn-conduct-cancel" onClick={() => onClose?.()}>
            닫기
          </button>
        </div>
      </form>
    </div>
  );
}
