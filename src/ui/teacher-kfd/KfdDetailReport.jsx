import React, { useState } from 'react';
import { RiskBadge } from '../teacher-tests/TeacherTestsView.jsx';
import { AssessmentReportHeader } from '../teacher-shared/AssessmentReportHeader.jsx';
import './kfd-teacher-report.css';

// 계획서 §A-4/§A-5의 5영역 순서·라벨. kfd-prompts.js/kfd-result-helpers.js의 AREA_KEYS와 일치시킬 것.
const AREA_ORDER = ['actions', 'styles', 'symbols', 'dynamics', 'figures'];
const AREA_LABELS = {
  actions: '인물상의 행위',
  styles: '양식',
  symbols: '상징',
  dynamics: '역동성',
  figures: '인물상의 특징',
};

const DISCLAIMER =
  '본 결과는 투사적 그림검사에 기반한 참고자료로, 진단이 아닙니다. 우려되는 점이 있다면 전문상담(Wee클래스/Wee센터)과 연계하시기 바랍니다.';

/*
 * 교사용 KFD 상세 리포트 모달. 계획서 §A-5 레이아웃 그대로:
 *  1) 학생 그림 + 검사일 + Q&A 전문(접기/펼치기)
 *  2) 종합 요약 + riskLevel 배지
 *  3) 5영역 분석 표 — "관찰된 사실"과 "가능한 해석"을 별도 열로 시각 분리(이 리포트의 핵심)
 *  4) 강점 / 관찰 포인트 / 가정 연계 제안
 *  5) safetyNote가 있을 때만 최상단 안전 안내 박스(.kfd-safety-note)
 *  6) 하단 고정 고지문(모든 렌더에서 무조건 표시 — 조건부 아님)
 */
export function KfdDetailReport({ test = {}, analysis = {}, onClose = () => {} }) {
  const [qaOpen, setQaOpen] = useState(false);

  const {
    summary = '',
    riskLevel = 'normal',
    safetyNote = '',
    areas = {},
    strengths = [],
    attentionPoints = [],
    homeConnection = [],
  } = analysis || {};

  const qa = test?.answers || test?.questionsAndAnswers || [];

  return (
    <div
      className="modal-backdrop kfd-teacher-report-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="modal-container kfd-teacher-report-modal-container mxr-print-root"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="kfd-teacher-report-modal-close"
          aria-label="닫기"
          onClick={onClose}
        >
          <i className="bx bx-x" />
        </button>

        <AssessmentReportHeader
          icon="👨‍👩‍👧‍👦"
          title="가족그림탐험(KFD) 교사용 상세 리포트"
          subtitle="Kinetic Family Drawing — 동적 가족화 투사 그림검사"
          student={test?.studentInfo || {}}
          date={test?.date}
          tool="KFD (동적 가족화) + 사후질문"
          badge={<RiskBadge level={riskLevel} />}
        />

        {safetyNote && (
          <div className="kfd-safety-note" role="note">
            <strong className="kfd-safety-note-label">안전 안내 (참고용 — 진단 아님)</strong>
            <p>{safetyNote}</p>
          </div>
        )}

        <section className="kfd-report-section kfd-report-drawing-section">
          <h3>그림 자료</h3>
          {test?.drawing && (
            <img className="kfd-report-drawing" src={test.drawing} alt="학생이 그린 가족 그림" />
          )}
          <details className="kfd-report-qa" open={qaOpen} onToggle={(event) => setQaOpen(event.currentTarget.open)}>
            <summary>질문과 답변 전문 보기</summary>
            <ul className="kfd-report-qa-list">
              {qa.map((item, index) => (
                <li key={item.id || index} className="kfd-report-qa-item">
                  <p className="kfd-report-qa-question">Q. {item.question}</p>
                  <p className="kfd-report-qa-answer">A. {item.answer}</p>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="kfd-report-section">
          <div className="kfd-report-summary-header">
            <h3>종합 요약</h3>
          </div>
          <p className="kfd-report-summary-text">{summary}</p>
        </section>

        <section className="kfd-report-section">
          <h3>5영역 분석</h3>
          <p className="kfd-report-area-caption">
            "관찰된 사실"은 그림·답변에서 실제로 확인된 내용이고, "가능한 해석"은 그로부터 도출한 가설입니다.
            두 열을 구분해서 읽어주세요.
          </p>
          <div className="kfd-area-table-wrap">
            <table className="kfd-area-table">
              <thead>
                <tr>
                  <th scope="col">영역</th>
                  <th scope="col" className="kfd-area-col-observed">관찰된 사실</th>
                  <th scope="col" className="kfd-area-col-interpretation">가능한 해석</th>
                  <th scope="col" className="kfd-area-col-note">교사 참고</th>
                </tr>
              </thead>
              <tbody>
                {AREA_ORDER.map((key) => {
                  const area = areas[key] || {};
                  return (
                    <tr key={key}>
                      <th scope="row" className="kfd-area-label">{AREA_LABELS[key]}</th>
                      <td className="kfd-area-observed">{area.observed}</td>
                      <td className="kfd-area-interpretation">{area.interpretation}</td>
                      <td className="kfd-area-note">{area.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="kfd-report-section kfd-report-lists">
          <div className="kfd-report-list-block">
            <h3>강점</h3>
            {strengths.length
              ? <ul>{strengths.map((item, index) => <li key={index}>{item}</li>)}</ul>
              : <p className="kfd-report-empty">기록된 강점이 없습니다.</p>}
          </div>
          <div className="kfd-report-list-block">
            <h3>관찰 포인트</h3>
            {attentionPoints.length
              ? <ul>{attentionPoints.map((item, index) => <li key={index}>{item}</li>)}</ul>
              : <p className="kfd-report-empty">특이 관찰점이 없습니다.</p>}
          </div>
          <div className="kfd-report-list-block">
            <h3>가정 연계 제안</h3>
            {homeConnection.length
              ? <ul>{homeConnection.map((item, index) => <li key={index}>{item}</li>)}</ul>
              : <p className="kfd-report-empty">기록된 제안이 없습니다.</p>}
          </div>
        </section>

        <footer className="kfd-report-disclaimer">{DISCLAIMER}</footer>
      </div>
    </div>
  );
}

export default KfdDetailReport;
