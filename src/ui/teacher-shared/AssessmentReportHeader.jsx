import React from 'react';
import './assessment-report.css';

/*
 * 교사용 검사 보고서 공용 헤더 — PITR/KFD 등 투사 그림검사 리포트가 공유하는
 * "전문 검사지" 문서 머리: 기관 라인, 제목, 인쇄 버튼, 수검 정보 메타 표.
 * 인쇄 시에는 assessment-report.css의 @media print 규칙이 모달만 종이에 남긴다
 * (모달 컨테이너에 .mxr-print-root 클래스 필요).
 */
export function AssessmentReportHeader({
  icon = '',
  title,
  subtitle = '',
  student = {},
  date = '-',
  tool = '',
  badge = null,
  extraMeta = [],
  leadingAction = null,
  centered = false,
}) {
  const studentLabel = student.grade
    ? `${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name || ''}`.trim()
    : '-';

  return (
    <header className={`mxr-head${centered ? ' mxr-head-centered' : ''}`}>
      <div className="mxr-office-row">
        {leadingAction || <p className="mxr-office">마음탐험대 · 심리정서 지원 참고자료</p>}
        {centered ? (
          <h2 className="mxr-title">
            {icon ? <span className="mxr-title-icon" aria-hidden="true">{icon}</span> : null}
            {title}
          </h2>
        ) : null}
        <button type="button" className="mxr-print" onClick={() => window.print()}>
          <i className="bx bx-printer" /> 인쇄
        </button>
      </div>
      {!centered ? (
        <h2 className="mxr-title">
          {icon ? <span className="mxr-title-icon" aria-hidden="true">{icon}</span> : null}
          {title}
        </h2>
      ) : null}
      {subtitle ? <p className="mxr-subtitle">{subtitle}</p> : null}
      <dl className="mxr-meta">
        <div className="mxr-meta-item">
          <dt>수검 학생</dt>
          <dd>{studentLabel}</dd>
        </div>
        <div className="mxr-meta-item">
          <dt>검사일</dt>
          <dd>{date || '-'}</dd>
        </div>
        {extraMeta.map((item) => (
          <div className="mxr-meta-item" key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
        <div className="mxr-meta-item">
          <dt>검사 도구</dt>
          <dd>{tool}</dd>
        </div>
        {badge ? (
          <div className="mxr-meta-item">
            <dt>종합 평가</dt>
            <dd>{badge}</dd>
          </div>
        ) : null}
      </dl>
    </header>
  );
}
