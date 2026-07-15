import React from 'react';
import { AssessmentReportHeader } from '../teacher-shared/AssessmentReportHeader.jsx';
import { groupIncomingByStudent, categoryTagColor } from './relationshipReportGrouping.js';
import './relationship-teacher-report.css';

const DISCLAIMER = '※ AI가 저장된 검사 데이터를 바탕으로 작성한 참고 의견입니다. 교사의 관찰과 함께 판단하세요.';

function CategoryTag({ label, count = 1 }) {
  const color = categoryTagColor(label);
  return (
    <span className="rtr-tag" style={{ backgroundColor: color.bg, color: color.text }}>
      {label}{count > 1 ? ` ×${count}` : ''}
    </span>
  );
}

/*
 * 교우관계 교사용 보고서 — 전체 화면(탭 내용 대체) 페이지. relationship-classic.js의
 * renderRelationshipReportScreen(HTML 문자열 렌더)을 대체한다 — 데이터 조회·AI 생성·캐시
 * 저장은 여전히 classic이 담당하고(이미 검증된 로직), 이 컴포넌트는 결과 화면만 그린다.
 * 성격/종합분석 등 다른 교사 보고서와 동일하게 모달이 아니라 전체 화면 방식이다(모달로
 * 만들었다가 "닫기"가 안 먹히는 문제 — goBackFromRelationshipReport는 탭 내용을 되돌리는
 * 함수라 모달 위에서는 효과가 없었음 — 을 겪은 뒤 이 방식으로 재설계).
 *
 * "나를 선택한 친구"는 원본이 학생당 여러 줄(카테고리 수만큼 반복)이라 60줄까지 늘어나고
 * 같은 카테고리 태그가 그대로 반복 노출되던 문제를, groupIncomingByStudent로 학생 1명 = 1줄 +
 * 카테고리별 "×N" 합산으로 해결한다.
 */
export function RelationshipDetailReport({
  studentInfo = {},
  facts = {},
  report = {},
  styleName = '',
  styleEmoji = '🤝',
  generatedAt = '',
  testDate = '',
  saveFailed = false,
  onClose = () => {},
  onRegenerate = () => {},
}) {
  const byCategory = facts.selectionsByCategory || {};
  const avoid = Array.isArray(facts.avoid) ? facts.avoid : [];
  const incoming = Array.isArray(facts.incoming) ? facts.incoming : [];
  const incomingAvoid = Array.isArray(facts.incomingAvoid) ? facts.incomingAvoid : [];
  const groupedIncoming = groupIncomingByStudent(incoming);
  const genDate = generatedAt ? new Date(generatedAt).toLocaleDateString('ko-KR') : '';
  const sections = Array.isArray(report?.sections) ? report.sections : [];

  return (
    <div className="rtr-report-page mxr-print-root">
      <div className="rtr-report-back-row screen-only">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          <i className="bx bx-arrow-back" /> 목록으로
        </button>
      </div>

      <div className="rtr-report-card">
      <AssessmentReportHeader
        icon="🤝"
        title="교우관계 교사용 보고서"
        subtitle={styleName ? `${styleEmoji} ${styleName}` : ''}
        student={studentInfo}
        date={testDate}
        tool="교우관계 검사(친구 선택)"
      />

      <div className="rtr-report-actions">
        <button type="button" className="btn btn-secondary" onClick={onRegenerate}>
          <i className="bx bx-refresh" /> 재분석
        </button>
        {genDate ? <span className="rtr-report-gen-date">분석일: {genDate}</span> : null}
      </div>

      {report?.headline ? <div className="rtr-headline">{report.headline}</div> : null}
      {saveFailed ? (
        <div className="rtr-save-warning">⚠️ 저장에 실패했습니다(다음에 다시 열면 재생성됩니다).</div>
      ) : null}

      <section className="rtr-report-section">
        <h3>📋 교우관계 검사 데이터</h3>
        <div className="rtr-data-grid">
          <div>
            <h4>내가 선택한 친구</h4>
            {Object.keys(byCategory).length ? (
              <ul className="rtr-tag-list">
                {Object.keys(byCategory).map((label) => (
                  <li key={label}>
                    <CategoryTag label={label} />
                    <span className="rtr-tag-names">{byCategory[label].join(', ')}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="rtr-empty">선택 정보 없음</p>}
            {avoid.length ? (
              <>
                <h4>함께 하기 어려운 친구</h4>
                <ul className="rtr-plain-list">
                  {avoid.map((a, index) => (
                    <li key={index}>{a.friend}{a.reason ? <span className="rtr-muted"> ({a.reason})</span> : null}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <div>
            <h4>나를 선택한 친구 <span className="rtr-muted">(받은 선택 {incoming.length})</span></h4>
            {groupedIncoming.length ? (
              <ul className="rtr-grouped-list">
                {groupedIncoming.map((entry) => (
                  <li key={entry.name} className="rtr-grouped-row">
                    <span className="rtr-grouped-name">{entry.name}</span>
                    {entry.categories.map((c) => <CategoryTag key={c.category} label={c.category} count={c.count} />)}
                    <span className="rtr-grouped-count">{entry.count}회 선택</span>
                  </li>
                ))}
              </ul>
            ) : <p className="rtr-empty">받은 선택 없음</p>}
            {incomingAvoid.length ? (
              <>
                <h4>나를 &apos;어려운 친구&apos;로 지목 <span className="rtr-muted">({incomingAvoid.length})</span></h4>
                <ul className="rtr-plain-list rtr-plain-list-warn">
                  {incomingAvoid.map((i, index) => <li key={index}>{i.fromName}</li>)}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {sections.map((s, index) => (
        <section className="rtr-report-section" key={index}>
          <div className="rtr-section-header">
            <h3>{s.title}</h3>
            <span className="rtr-ai-badge">AI 생성</span>
          </div>
          <p className="rtr-section-text">{s.body}</p>
        </section>
      ))}

      <footer className="rtr-report-disclaimer">{DISCLAIMER}</footer>
      </div>
    </div>
  );
}

export default RelationshipDetailReport;
