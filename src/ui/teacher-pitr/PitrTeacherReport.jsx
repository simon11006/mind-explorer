import React, { useState } from 'react';
import { RiskBadge } from '../teacher-tests/TeacherTestsView.jsx';
import { AssessmentReportHeader } from '../teacher-shared/AssessmentReportHeader.jsx';
import './pitr-teacher-report.css';

const AREA_ORDER = ['stress', 'resources', 'selfImage', 'additionalStressors', 'pdi'];
const AREA_LABELS = {
  stress: '비/날씨 스트레스 지표',
  resources: '보호물/대처 자원',
  selfImage: '인물/자아상',
  additionalStressors: '부가 스트레스 표현',
  pdi: 'PDI 통합',
};

const DISCLAIMER = '본 결과는 PITR/DAPR 그림검사에 기반한 상담 보조 자료이며 진단이 아닙니다. 그림 단독으로 판단하지 말고 학생의 설명, 발달 수준, 평소 관찰을 함께 고려해주세요.';

export function PitrTeacherReport({ test = {}, analysis = {}, onClose = () => {} }) {
  const [qaOpen, setQaOpen] = useState(false);
  const student = test.student || {};
  const drawing = test?.drawing?.pitr || test?.drawings?.pitr;
  const responses = test.responses || {};

  return (
    <div className="modal-backdrop pitr-teacher-report-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-container pitr-teacher-report-container mxr-print-root" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="pitr-teacher-report-close" aria-label="닫기" onClick={onClose}>
          <i className="bx bx-x" />
        </button>
        <AssessmentReportHeader
          icon="☔"
          title="빗속의 사람(PITR) 교사용 상세 리포트"
          subtitle="Person In The Rain / Draw-A-Person-in-the-Rain — 스트레스·대처자원 투사 그림검사"
          student={student}
          date={test.date}
          tool="PITR (빗속의 사람 그림) + 사후질문(PDI)"
          badge={<RiskBadge level={analysis.riskLevel || 'normal'} />}
        />

        {analysis.safetyNote && (
          <div className="pitr-safety-note">
            <strong>안전 안내 (참고용 — 진단 아님)</strong>
            <p>{analysis.safetyNote}</p>
          </div>
        )}

        <section className="pitr-teacher-section pitr-teacher-drawing-section">
          <h3>그림 자료</h3>
          {drawing && <img className="pitr-teacher-drawing" src={drawing} alt="학생이 그린 빗속의 사람 그림" />}
          <details className="pitr-teacher-qa" open={qaOpen} onToggle={(event) => setQaOpen(event.currentTarget.open)}>
            <summary>사후질문(PDI) 답변 보기</summary>
            <ul>
              {Object.entries(responses).map(([id, item]) => (
                <li key={id}>
                  <strong>Q. {item.question}</strong>
                  <p>A. {item.answer || '응답 없음'}</p>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="pitr-teacher-section">
          <div className="pitr-summary-head">
            <h3>종합 요약</h3>
          </div>
          <p>{analysis.summary}</p>
        </section>

        <section className="pitr-teacher-section">
          <h3>5영역 분석</h3>
          <p className="pitr-area-caption">관찰된 사실과 가능한 해석을 분리해서 읽어주세요. 해석은 가설입니다.</p>
          <div className="pitr-area-table-wrap">
            <table className="pitr-area-table">
              <thead>
                <tr>
                  <th>영역</th>
                  <th>관찰된 사실</th>
                  <th>가능한 해석</th>
                  <th>교사 참고</th>
                </tr>
              </thead>
              <tbody>
                {AREA_ORDER.map((key) => {
                  const area = analysis.areas?.[key] || {};
                  return (
                    <tr key={key}>
                      <th scope="row">{AREA_LABELS[key]}</th>
                      <td>{area.observed}</td>
                      <td>{area.interpretation}</td>
                      <td>{area.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pitr-teacher-section pitr-teacher-lists">
          <ReportList title="강점" items={analysis.strengths} empty="기록된 강점이 없습니다." />
          <ReportList title="관찰 포인트" items={analysis.attentionPoints} empty="특이 관찰점이 없습니다." />
          <ReportList title="대화 질문" items={analysis.conversationStarters} empty="기록된 질문이 없습니다." />
          <ReportList title="지원 제안" items={analysis.supportPlan} empty="기록된 제안이 없습니다." />
        </section>

        <footer className="pitr-report-disclaimer">{DISCLAIMER}</footer>
      </div>
    </div>
  );
}

function ReportList({ title, items = [], empty }) {
  return (
    <div>
      <h3>{title}</h3>
      {items?.length ? <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="pitr-empty">{empty}</p>}
    </div>
  );
}
