import React, { useEffect, useState } from 'react';
import { SummaryTitle } from '../test-history-skeleton/summary-title.jsx';
import './teacher-student-tests.css';

/*
 * 교사 대시보드 > 학생 관리 > 학생 상세 > '개별검사기록(학생용)' 탭.
 *
 * 예전 화면(students-detail-classic.js의 HTML 템플릿)은 검사 4종만 세로로 늘어놓았고,
 * 나중에 생긴 가족 그림(KFD)·비 내리는 날(PITR) 검사는 빠져 있었다. 학생이 자기 기록을 볼 때의
 * 화면(TestHistorySkeleton: 통계 칸 6개 + 2열 카드)과 같은 모양으로 새로 만든다 — 교사가
 * "학생에게는 이렇게 보인다"를 그대로 확인할 수 있어야 하기 때문이다.
 *
 * 학생 화면과 같은 CSS 클래스를 쓰되 id는 쓰지 않는다. 한 문서 안에 학생 화면(숨김)도
 * 함께 있어서 #sct-history 같은 id가 겹치면 classic 코드의 getElementById가 엉뚱한 곳을 잡는다.
 *
 * SCT·HTP·성격·교우관계 기록은 classic이 이미 조회한 것을 받아 쓰고(results),
 * KFD·PITR은 받은 것(drawingTests)이 있으면 쓰고, 없으면 loadDrawingTests로 여기서 조회한다.
 */

const KST_OFFSET = 9 * 60 * 60 * 1000;

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value === 'object' && typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// 카드 날짜(2026.09.29). 'YYYY-MM-DD'로 저장된 값은 그대로 쓰고, 시각 값은 한국 날짜로 바꾼다.
export function formatRecordDate(...candidates) {
  for (const value of candidates) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replace(/-/g, '.');
    const date = toDate(value);
    if (date) return new Date(date.getTime() + KST_OFFSET).toISOString().slice(0, 10).replace(/-/g, '.');
  }
  return '날짜 미상';
}

const TEST_TYPES = [
  { key: 'sct', icon: '📝', summaryTitle: '생각 탐험수첩', title: '생각 탐험수첩 검사', desc: '문장을 완성하며 내 생각을 표현하는 검사예요!', date: (t) => formatRecordDate(t.date, t.timestamp, t.createdAt), name: (t) => t.student?.name },
  { key: 'htp', icon: '🎨', summaryTitle: '마음 그림여행', title: '마음 그림여행 검사', desc: '집, 나무, 사람을 그려서 내 마음을 표현해요!', date: (t) => formatRecordDate(t.date, t.timestamp, t.createdAt), name: (t) => t.studentInfo?.name },
  { key: 'pitr', icon: '☔', summaryTitle: '비 내리는 날 내 마음 탐험', title: '비 내리는 날 내 마음 탐험 검사', desc: '비 오는 장면 속 사람을 그리며 내 마음의 힘을 살펴봐요.', date: (t) => formatRecordDate(t.date, t.createdAt, t.completedAt), name: (t) => t.student?.name },
  { key: 'kfd', icon: '🏠', summaryTitle: '우리 가족 그림탐험', title: '우리 가족 그림탐험 검사', desc: '우리 가족이 함께 무엇을 하는지 그리며 가족의 모습을 탐험해봐요.', date: (t) => formatRecordDate(t.date, t.timestamp, t.createdAt), name: (t) => t.studentInfo?.name },
  { key: 'personality', icon: '🔍', summaryTitle: '성격돋보기', title: '성격돋보기 검사', desc: '나만의 독특한 성격과 특성을 재미있게 탐험해요!', date: (t) => formatRecordDate(t.timestamp, t.createdAt, t.date), name: (t) => t.name },
  { key: 'relationship', icon: '🗺️', summaryTitle: '교우관계지도', title: '교우관계지도 검사', desc: '친구들과의 관계를 알아보는 특별한 시간이에요.', date: (t) => formatRecordDate(t.testDate, t.createdAt, t.date), name: (t) => t.studentName || t.name },
];

// 2열로 짝지어 보여 주는 순서(학생 화면과 같다).
const ROWS = [['sct', 'htp'], ['pitr', 'kfd'], ['personality', 'relationship']];
const TYPE_BY_KEY = Object.fromEntries(TEST_TYPES.map((t) => [t.key, t]));

function defaultView(type, test) {
  const call = (name, ...args) => (typeof window[name] === 'function' ? window[name](...args) : alert('결과 화면을 준비하는 중입니다. 새로고침 후 다시 시도해 주세요.'));
  if (type === 'sct') return call('viewSCTResult', test.id);
  if (type === 'htp') return call('viewHTPResult', test.id);
  if (type === 'personality') return call('viewPersonalityResultFromTeacher', test.id);
  if (type === 'relationship') return call('viewRelationshipResultTeacher', test.id);
  if (type === 'kfd') return call('showKfdResult', test, { teacherView: true });
  if (type === 'pitr') return call('showPitrResult', test, { teacherView: true });
  return undefined;
}

function defaultDelete(type, test, studentName) {
  if (typeof window.deleteTestRecord === 'function') window.deleteTestRecord(test.id, type, studentName);
}

function TestColumn({ type, tests, loading, studentName, onView, onDelete }) {
  return (
    <div className={`test-column ${type.key}-column`}>
      <div className="column-test-section">
        <div className="column-test-section-header">
          <h3 className="column-section-title">
            <span className="section-icon">{type.icon}</span> {type.title}
          </h3>
          <p className="column-section-desc">{type.desc}</p>
        </div>
        <div className="column-test-records-container">
          {loading ? (
            <p className="loading-text"><i className="bx bx-loader bx-spin" /> 검사 기록을 불러오는 중...</p>
          ) : tests.length === 0 ? (
            <div className="no-test-message">
              <div className="no-test-icon">{type.icon}</div>
              <p>아직 완료한 {type.title}가 없어요</p>
            </div>
          ) : (
            <div className="test-card-grid">
              {tests.map((test, index) => (
                <div className="test-card" key={test.id || index}>
                  {index === 0 ? <div className="new-badge tst-new-badge">NEW!</div> : null}
                  <button
                    type="button"
                    className="tst-delete-btn"
                    title="검사 기록 삭제"
                    aria-label={`${type.date(test)} ${type.title} 기록 삭제`}
                    onClick={() => onDelete(type.key, test, type.name(test) || studentName)}
                  >
                    <i className="bx bx-x" aria-hidden="true" />
                  </button>
                  <div className="test-card-header">
                    <div className="test-card-date">{type.date(test)}</div>
                    <div className="test-card-type">
                      <span className="test-icon">{type.icon}</span> {type.title}
                    </div>
                  </div>
                  <div className="test-card-footer">
                    <div className="test-card-status">
                      <span className="status-icon">✓</span> 검사 완료!
                    </div>
                    <button type="button" className="test-card-btn" onClick={() => onView(type.key, test)}>
                      결과 보기
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TeacherStudentTestHistory({
  student = null,
  results = {},
  drawingTests = null,
  loadDrawingTests = null,
  onView = defaultView,
  onDelete = defaultDelete,
}) {
  const [loaded, setDrawing] = useState({ loading: !drawingTests && !!loadDrawingTests, kfd: [], pitr: [] });
  // 이미 조회된 기록을 받았으면 그것을 쓴다(호출부가 '검사완료' 합계에도 같은 값을 쓴다).
  const drawing = drawingTests
    ? { loading: false, kfd: drawingTests.kfd || [], pitr: drawingTests.pitr || [] }
    : loaded;

  useEffect(() => {
    if (drawingTests) return undefined;
    if (!loadDrawingTests || !student) {
      setDrawing({ loading: false, kfd: [], pitr: [] });
      return undefined;
    }
    let cancelled = false;
    setDrawing((prev) => ({ ...prev, loading: true }));
    loadDrawingTests(student)
      .then((loaded) => { if (!cancelled) setDrawing({ loading: false, kfd: loaded?.kfd || [], pitr: loaded?.pitr || [] }); })
      .catch((error) => {
        console.error('그림 검사 기록 조회 오류:', error);
        if (!cancelled) setDrawing({ loading: false, kfd: [], pitr: [] });
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.school, student?.grade, student?.class, student?.number, loadDrawingTests, drawingTests]);

  const lists = {
    sct: results.sct || [],
    htp: results.htp || [],
    personality: results.personality || [],
    relationship: results.relationship || [],
    kfd: drawing.kfd,
    pitr: drawing.pitr,
  };
  const isLoading = (key) => (key === 'kfd' || key === 'pitr') && drawing.loading;
  const studentName = student?.name || '학생';

  return (
    <div className="two-column-test-history-container tst-root">
      <div className="test-history-header">
        <div className="test-history-title">
          <span>📋</span> {studentName} 학생의 검사 기록
        </div>
        <p className="tst-note">학생이 자기 검사 기록을 볼 때와 같은 화면입니다. <strong>결과 보기</strong>를 누르면 학생에게 보이는 결과지가 열립니다.</p>
        <div className="test-history-summary">
          {TEST_TYPES.map((type) => (
            <div className={`test-type-summary ${type.key}-summary`} key={type.key}>
              <SummaryTitle icon={type.icon} title={type.summaryTitle} />
              <div className="test-type-summary-count">{isLoading(type.key) ? '…' : `${lists[type.key].length}개`}</div>
            </div>
          ))}
        </div>
      </div>

      {ROWS.map((row) => (
        <div className="two-column-test-content" key={row.join('-')}>
          {row.map((key) => (
            <TestColumn
              key={key}
              type={TYPE_BY_KEY[key]}
              tests={lists[key]}
              loading={isLoading(key)}
              studentName={studentName}
              onView={onView}
              onDelete={onDelete}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default TeacherStudentTestHistory;
