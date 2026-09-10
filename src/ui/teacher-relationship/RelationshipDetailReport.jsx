import React, { useEffect, useState } from 'react';
import { collection, db, getDocs, query, where } from '../../app/firebase.js';
import { AssessmentReportHeader } from '../teacher-shared/AssessmentReportHeader.jsx';
import { groupIncomingByStudent, categoryTagColor } from './relationshipReportGrouping.js';
import { buildMonthlyRelationshipTrend, buildRelationshipChangeNarrative } from './relationshipMonthlyTrend.js';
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

function RelationshipNetwork({ studentName, byCategory, groupedIncoming, avoid }) {
  const outgoingByName = new Map();
  Object.entries(byCategory).forEach(([category, names]) => {
    names.forEach((name) => {
      const categories = outgoingByName.get(name) || [];
      categories.push(category);
      outgoingByName.set(name, categories);
    });
  });
  const outgoing = [...outgoingByName.entries()].slice(0, 5);
  const incoming = groupedIncoming.slice(0, 5);

  return (
    <div className="rtr-network" aria-label={`${studentName || '학생'} 중심 관계망`}>
      <div className="rtr-network-column rtr-network-outgoing">
        <span className="rtr-network-label">내가 선택한 친구</span>
        {outgoing.length ? outgoing.map(([name, categories]) => (
          <div className="rtr-network-node" key={name}>
            <strong>{name}</strong>
            <span>{categories.join(' · ')}</span>
          </div>
        )) : <p className="rtr-network-empty">선택 기록 없음</p>}
      </div>
      <div className="rtr-network-center">
        <i className="bx bx-user" aria-hidden="true" />
        <strong>{studentName || '학생'}</strong>
        <span>관계 중심</span>
        {avoid.length ? <em>거리두기 응답 {avoid.length}건</em> : null}
      </div>
      <div className="rtr-network-column rtr-network-incoming">
        <span className="rtr-network-label">나를 선택한 친구</span>
        {incoming.length ? incoming.map((entry) => (
          <div className="rtr-network-node" key={entry.name}>
            <strong>{entry.name}</strong>
            <span>{entry.categories.map((item) => item.category).join(' · ')}</span>
          </div>
        )) : <p className="rtr-network-empty">받은 선택 기록 없음</p>}
      </div>
    </div>
  );
}

function RelationshipMap({ studentName, byCategory, groupedIncoming, incomingAvoid }) {
  const outgoingByName = new Map();
  Object.entries(byCategory).forEach(([category, names]) => {
    names.forEach((name) => {
      const categories = outgoingByName.get(name) || [];
      if (!categories.includes(category)) categories.push(category);
      outgoingByName.set(name, categories);
    });
  });
  const outgoing = [...outgoingByName.entries()];
  const incoming = groupedIncoming;
  const difficult = incomingAvoid;
  const mutualNames = new Set(incoming.map((entry) => entry.name).filter((name) => outgoingByName.has(name)));
  const nodeY = (index, total) => total <= 1 ? 205 : 62 + (index * 250) / (total - 1);
  const shortText = (items) => items.join(' · ').slice(0, 18);

  return (
    <div className="rtr-relationship-map" aria-label={`${studentName || '학생'} 중심 관계망`}>
      <div className="rtr-map-legend" aria-hidden="true">
        <span className="rtr-map-legend-outgoing">내가 선택</span>
        <span className="rtr-map-legend-incoming">나를 선택</span>
        <span className="rtr-map-legend-mutual">상호 선택</span>
        <span className="rtr-map-legend-difficult">나를 어려운 친구로 지목</span>
      </div>
      <svg viewBox="0 0 600 400" role="img">
        <title>{`${studentName || '학생'} 중심 교우관계망`}</title>
        <defs>
          <marker id="rtr-map-out" className="rtr-map-arrow-out" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" /></marker>
          <marker id="rtr-map-in" className="rtr-map-arrow-in" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" /></marker>
          <marker id="rtr-map-difficult" className="rtr-map-arrow-difficult" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" /></marker>
        </defs>
        <text className="rtr-map-side-label" x="20" y="28">내가 선택한 친구</text>
        <text className="rtr-map-side-label" x="450" y="28">나를 선택한 친구</text>
        {outgoing.map(([name, categories], index) => {
          const y = nodeY(index, outgoing.length);
          const mutual = mutualNames.has(name);
          return <g className={`rtr-map-outgoing${mutual ? ' rtr-map-mutual' : ''}`} key={`out-${name}`}>
            <line x1="254" y1="205" x2="157" y2={y} markerEnd="url(#rtr-map-out)" />
            <rect x="16" y={y - 21} width="141" height="42" rx="8" />
            <text x="28" y={y - 3} className="rtr-map-name">{name}</text>
            <text x="28" y={y + 13} className="rtr-map-category">{shortText(categories)}</text>
          </g>;
        })}
        {incoming.map((entry, index) => {
          const y = nodeY(index, incoming.length);
          const mutual = mutualNames.has(entry.name);
          return <g className={`rtr-map-incoming${mutual ? ' rtr-map-mutual' : ''}`} key={`in-${entry.name}`}>
            <line x1="443" y1={y} x2="346" y2="205" markerEnd="url(#rtr-map-in)" />
            <rect x="443" y={y - 21} width="141" height="42" rx="8" />
            <text x="455" y={y - 3} className="rtr-map-name">{entry.name}</text>
            <text x="455" y={y + 13} className="rtr-map-category">{shortText(entry.categories.map((item) => item.category))}</text>
          </g>;
        })}
        {difficult.map((entry, index) => {
          const x = difficult.length <= 1 ? 300 : 190 + (index * 220) / (difficult.length - 1);
          return <g className="rtr-map-difficult" key={`difficult-${entry.fromName}`}>
            <line x1={x} y1="361" x2="300" y2="253" markerEnd="url(#rtr-map-difficult)" />
            <rect x={x - 62} y="361" width="124" height="29" rx="8" />
            <text x={x} y="380" textAnchor="middle" className="rtr-map-name">{entry.fromName}</text>
          </g>;
        })}
        <g className="rtr-map-focus">
          <circle cx="300" cy="205" r="48" />
          <text x="300" y="199" textAnchor="middle" className="rtr-map-focus-name">{studentName || '학생'}</text>
          <text x="300" y="218" textAnchor="middle" className="rtr-map-focus-label">관계 중심</text>
        </g>
      </svg>
    </div>
  );
}

function useMonthlyRelationshipTrend(studentInfo) {
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(false);
  const school = studentInfo?.school;
  const grade = studentInfo?.grade;
  const classNumber = studentInfo?.class;
  const number = studentInfo?.number;

  useEffect(() => {
    if (!school || grade == null || classNumber == null || number == null) return undefined;
    let active = true;
    const studentId = `${school}_${grade}_${classNumber}_${number}`;
    setLoading(true);
    Promise.all([
      getDocs(query(collection(db, 'relationshipResults'), where('studentId', '==', studentId))),
      getDocs(query(
        collection(db, 'students'),
        where('school', '==', school),
        where('grade', '==', String(grade)),
        where('class', '==', String(classNumber)),
      )),
    ])
      .then(([resultsSnapshot, rosterSnapshot]) => {
        if (!active) return;
        const rosterById = Object.fromEntries(rosterSnapshot.docs.map((doc) => [doc.id, doc.data().name || '']));
        setTrend(buildMonthlyRelationshipTrend(resultsSnapshot.docs.map((doc) => doc.data()), rosterById));
      })
      .catch(() => {
        if (active) setTrend([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [school, grade, classNumber, number]);

  return { trend, loading };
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
  const selectedCount = Object.values(byCategory).reduce((sum, names) => sum + names.length, 0);
  const uniqueSelectedCount = new Set(Object.values(byCategory).flat()).size;
  const uniqueIncomingCount = new Set(incoming.map((item) => item.fromName)).size;
  const { trend: monthlyTrend, loading: trendLoading } = useMonthlyRelationshipTrend(studentInfo);
  const relationshipChangeNarrative = buildRelationshipChangeNarrative(monthlyTrend);

  return (
    <div className="rtr-report-page mxr-print-root">
      <div className="rtr-report-card">
      <AssessmentReportHeader
        icon="🤝"
        title="교우관계 교사용 보고서"
        student={studentInfo}
        date={testDate}
        extraMeta={styleName ? [{ label: '관계 유형', value: `${styleEmoji} ${styleName}` }] : []}
        tool="교우관계 검사(친구 선택)"
        centered
        leadingAction={(
          <button type="button" className="btn btn-secondary rtr-back-button screen-only" onClick={onClose}>
            <i className="bx bx-arrow-back" /> 목록으로
          </button>
        )}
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

      <div className="rtr-primary-grid">
      <section className="rtr-report-section rtr-data-section">
        <h3>교우관계 검사 데이터</h3>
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
                <h4>같이 놀고 싶지 않은 친구</h4>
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

      <section className="rtr-report-section rtr-network-section">
        <h3>학생 중심 관계망</h3>
        <RelationshipMap
          studentName={studentInfo.name}
          byCategory={byCategory}
          groupedIncoming={groupedIncoming}
          incomingAvoid={incomingAvoid}
        />
      </section>

      <section className="rtr-report-section rtr-insight-section">
        <h3>이번 검사에서 읽는 관계 신호</h3>
        <dl className="rtr-signal-list">
          <div><dt>관계 선택</dt><dd>{selectedCount}건 <span>· {uniqueSelectedCount}명</span></dd></div>
          <div><dt>받은 선택</dt><dd>{incoming.length}건 <span>· {uniqueIncomingCount}명</span></dd></div>
          <div><dt>상호작용 확인</dt><dd>{groupedIncoming.length ? `${groupedIncoming.length}명의 친구가 선택` : '받은 선택 기록 없음'}</dd></div>
          <div><dt>살펴볼 응답</dt><dd>{avoid.length + incomingAvoid.length ? `${avoid.length + incomingAvoid.length}건의 거리두기 응답` : '거리두기 응답 없음'}</dd></div>
        </dl>
        <p className="rtr-insight-note">
          선택의 수와 방향은 교실에서의 실제 관찰, 최근 모둠 활동, 학생의 표현과 함께 해석합니다.
        </p>
        <RelationshipNetwork
          studentName={studentInfo.name}
          byCategory={byCategory}
          groupedIncoming={groupedIncoming}
          avoid={avoid}
        />
      </section>
      </div>

      <div className="rtr-analysis-grid">
      {sections.map((s, index) => (
        <section className="rtr-report-section rtr-analysis-section" key={index}>
          <h3>{s.title}</h3>
          <p className="rtr-section-text">{s.body?.trim()}</p>
        </section>
      ))}
      </div>

      <section className="rtr-report-section rtr-trend-section">
        <h3>교우관계 변화 분석</h3>
        {trendLoading ? <span className="rtr-muted">불러오는 중</span> : null}
        <p className="rtr-section-text rtr-relationship-change-text">{relationshipChangeNarrative}</p>
      </section>

      <footer className="rtr-report-disclaimer">{DISCLAIMER}</footer>
      </div>
    </div>
  );
}

export default RelationshipDetailReport;
