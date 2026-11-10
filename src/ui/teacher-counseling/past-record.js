// '지난 상담 바로 기록' — 예약 없이 이미 끝난 상담을 완료 기록으로 바로 저장한다.
// classic 상담 탭은 버튼에서 openPastCounselingRecordModal({ afterSave })만 부른다.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PastCounselingRecordForm } from './PastCounselingRecordForm.jsx';
import { saveCounselingRecord } from '../../data/counseling-records-repository.js';
import { buildPastCounselingRecord, createCounselingRecordId } from '../../data/counseling-records-export.js';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getLocalDateString(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

// 현재 교사/필터 기준 학급 정보.
export function getCounselingClassContext(dashboard = window.TeacherDashboard) {
  const teacherInfo = dashboard?.teacherInfo || {};
  const filters = dashboard?.filters || {};
  return {
    school: filters.school || teacherInfo.school,
    grade: filters.grade || teacherInfo.grade,
    classNum: filters.class || teacherInfo.class,
    teacherId: teacherInfo.id,
    teacherName: teacherInfo.name,
  };
}

export async function savePastCounselingRecord(data, {
  ctx = getCounselingClassContext(),
  deps = { db: window.db, doc: window.doc, setDoc: window.setDoc },
  now = new Date(),
} = {}) {
  const id = createCounselingRecordId(now.getTime());
  const record = buildPastCounselingRecord(data, { ...ctx, now });
  await saveCounselingRecord(id, record, deps);
  return { id, ...record };
}

export function openPastCounselingRecordModal({ afterSave, date = '' } = {}) {
  window.showModal('지난 상담 바로 기록', '<div id="counseling-past-record-root"></div>', 'medium');
  const el = document.getElementById('counseling-past-record-root');
  if (!el) return null;
  const ctx = getCounselingClassContext();
  const now = new Date();
  const root = createRoot(el);
  flushSync(() => {
    root.render(React.createElement(PastCounselingRecordForm, {
      today: getLocalDateString(now),
      defaultDate: date,
      loadStudents: () => window.getStudentsByClass(ctx.school, ctx.grade, ctx.classNum),
      onClose: () => window.hideModal(),
      onSubmit: async (data) => {
        window.showLoading?.('상담 기록 저장 중...');
        try {
          await savePastCounselingRecord(data, { ctx });
          window.hideLoading?.();
          window.hideModal();
          window.showAlert?.('상담 기록이 저장되었습니다!');
          await afterSave?.();
        } catch (error) {
          console.error('지난 상담 기록 저장 오류:', error);
          window.hideLoading?.();
          window.showAlert?.(error?.code === 'permission-denied'
            ? '권한이 없습니다. 다시 로그인해주세요.'
            : `저장 중 오류가 발생했습니다: ${error?.message || '알 수 없는 오류'}`);
        }
      },
    }));
  });
  return root;
}
