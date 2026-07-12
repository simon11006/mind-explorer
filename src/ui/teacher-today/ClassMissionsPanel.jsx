import React, { useState } from 'react';
import { testCollections } from '../../data/collections.js';
import { useClassMissions } from './useClassMissions.js';
import './class-missions.css';

/*
 * 교사 '오늘' 탭의 우리 반 미션 관리 패널.
 * 등록한 미션은 학생 홈의 '선생님 미션' 그룹에 표시되고, 학생이 해당 검사를
 * 미션 시작일 이후에 완료하면 자동으로 완료 처리된다(학생 측 파생 판정).
 */

function todayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function plusDaysYmd(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function missionMeta(testId) {
  const found = testCollections.find((c) => c.id === testId);
  return found ? found.ui : { icon: '📌', title: testId };
}

function daysLeftLabel(dueDate, today) {
  if (!dueDate) return '';
  if (dueDate < today) return '기간 종료';
  const diff = Math.round((new Date(`${dueDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000);
  return diff === 0 ? '오늘까지' : `D-${diff}`;
}

function MissionRow({ mission, today, onRemove }) {
  const meta = missionMeta(mission.testId);
  const expired = mission.dueDate && mission.dueDate < today;
  const label = daysLeftLabel(mission.dueDate, today);

  return (
    <li className={`cm-item${expired ? ' is-expired' : ''}`}>
      <span className="cm-item-icon" aria-hidden="true">{meta.icon}</span>
      <div className="cm-item-body">
        <p className="cm-item-title">{meta.title}</p>
        <p className="cm-item-sub">
          {mission.startDate} ~ {mission.dueDate}
          {mission.message ? ` · “${mission.message}”` : ''}
        </p>
      </div>
      {label ? <span className={`cm-item-due${expired ? ' is-expired' : ''}`}>{label}</span> : null}
      <button
        type="button"
        className="cm-item-delete"
        title="미션 삭제"
        onClick={() => onRemove(mission.id)}
      >
        <i className="bx bx-trash" /> 삭제
      </button>
    </li>
  );
}

export function ClassMissionsPanel({ classInfo }) {
  const { loading, error, missions, enabled, create, remove } = useClassMissions(classInfo);
  const [testId, setTestId] = useState('sct');
  const [dueDate, setDueDate] = useState(() => plusDaysYmd(7));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const today = todayYmd();

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setFormError('');
    if (!dueDate || dueDate < today) {
      setFormError('마감일은 오늘 이후 날짜로 선택해주세요.');
      return;
    }
    setBusy(true);
    try {
      await create({ testId, message: message.trim(), dueDate });
      setMessage('');
    } catch (err) {
      console.error('미션 등록 오류:', err);
      setFormError(err.message || '미션 등록에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(missionId) {
    if (typeof window !== 'undefined' && !window.confirm('이 미션을 삭제할까요? 학생 홈에서도 사라집니다.')) return;
    try {
      await remove(missionId);
    } catch (err) {
      console.error('미션 삭제 오류:', err);
    }
  }

  return (
    <div className="dashboard-card class-missions-panel">
      <h3 className="today-section-title">
        <i className="bx bx-target-lock" /> 우리 반 미션
        <span className="count-badge">{missions.filter((m) => !m.dueDate || m.dueDate >= today).length}개 진행 중</span>
      </h3>
      <div className="cm-body">
        <p className="cm-help">
          미션을 등록하면 학생 홈 화면의 <strong>‘선생님 미션’</strong>에 표시되고,
          학생이 기간 안에 활동을 완료하면 자동으로 완료 표시돼요.
        </p>

        {!enabled ? (
          <div className="cm-empty">학급 정보(학교/학년/반)가 있는 교사 계정에서만 미션을 관리할 수 있어요.</div>
        ) : (
          <>
            <form className="cm-form" onSubmit={handleSubmit}>
              <label className="cm-field">
                <span className="cm-field-label">활동</span>
                <select value={testId} onChange={(e) => setTestId(e.target.value)}>
                  {testCollections.map((c) => (
                    <option key={c.id} value={c.id}>{c.ui.icon} {c.ui.title}</option>
                  ))}
                </select>
              </label>
              <label className="cm-field">
                <span className="cm-field-label">마감일</span>
                <input type="date" value={dueDate} min={today} onChange={(e) => setDueDate(e.target.value)} />
              </label>
              <label className="cm-field cm-field-message">
                <span className="cm-field-label">한마디 (선택)</span>
                <input
                  type="text"
                  value={message}
                  maxLength={60}
                  placeholder="예: 이번 주 금요일까지 꼭 해보세요!"
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary cm-submit" disabled={busy}>
                {busy ? '등록 중...' : '미션 내주기'}
              </button>
            </form>
            {formError ? <p className="cm-error">{formError}</p> : null}
            {error ? <p className="cm-error">{error}</p> : null}

            {loading ? (
              <p className="cm-loading">미션을 불러오는 중...</p>
            ) : missions.length > 0 ? (
              <ul className="cm-list">
                {missions.map((m) => (
                  <MissionRow key={m.id} mission={m} today={today} onRemove={handleRemove} />
                ))}
              </ul>
            ) : (
              <div className="cm-empty">아직 등록한 미션이 없어요. 첫 미션을 내주세요! 🎯</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
