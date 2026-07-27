import React, { useState } from 'react';
import {
  ASSESSMENT_GUIDES,
  ASSESSMENT_TYPES,
  ASSESSMENT_CADENCES,
  COMMON_PRINCIPLES,
  findAssessmentGuide,
} from '../../data/assessment-guide.js';
import './teacher-guide.css';

/*
 * 검사 안내서 탭 — 이 앱에서 실시되는 모든 검사의 문헌적 근거·측정 내용·권장 시기를
 * 교사가 한눈에 확인하는 화면. 내용은 src/data/assessment-guide.js가 단일 출처이고
 * 이 컴포넌트는 렌더링만 담당한다.
 *
 * 레이아웃: 헤더 → 실시 주기 → 유형 필터 → 검사 카드(아코디언) → 공통 원칙.
 *
 * 실시 주기는 "몇 월에 무엇을"이 아니라 "얼마나 자주"만 안내한다 — 학교 일정과 학급
 * 사정이 저마다 달라 월 단위 지시는 지키기 어렵고, 검사가 특정 달에 해야 의미가 생기는
 * 것도 아니다. 구체적인 시점은 교사 판단에 맡긴다.
 * 검사 카드를 기본 접힘으로 두는 이유: 7종 × 5개 섹션이라 모두 펼치면 스크롤이 너무
 * 길어져 훑어보기 어렵다. 접힌 상태에서도 배지와 한 줄 요약으로 검사를 구분할 수 있고,
 * 전체를 읽고 싶으면 "모두 펼치기"로 한 번에 열 수 있다.
 */

function TypeBadge({ type }) {
  const meta = ASSESSMENT_TYPES[type];
  if (!meta) return null;
  return <span className={`tg-badge tg-badge--${meta.tone}`}>{meta.label}</span>;
}

function CadenceCard({ cadence }) {
  return (
    <li className="tg-cadence">
      <div className="tg-cadence-head">
        <span className="tg-cadence-icon" aria-hidden="true">{cadence.icon}</span>
        <h4 className="tg-cadence-label">{cadence.label}</h4>
      </div>
      <ul className="tg-cadence-tests">
        {cadence.tests.map((testId) => {
          const guide = findAssessmentGuide(testId);
          if (!guide) return null;
          return (
            <li className="tg-cadence-test" key={`${cadence.id}-${testId}`}>
              <span aria-hidden="true">{guide.icon}</span>
              <span>{guide.studentName}</span>
            </li>
          );
        })}
      </ul>
      <p className="tg-cadence-note">{cadence.note}</p>
    </li>
  );
}

// wide: 목록이 길어 좁은 칸에 넣으면 읽기 어려운 섹션(운영 순서 등)은 한 줄 전체를 쓴다.
function GuideSection({ title, children, wide = false }) {
  return (
    <section className={`tg-section${wide ? ' tg-section--wide' : ''}`}>
      <h4 className="tg-section-title">{title}</h4>
      {children}
    </section>
  );
}

function GuideCard({ guide, open, onToggle }) {
  const panelId = `tg-panel-${guide.id}`;
  return (
    <article className={`tg-card${open ? ' tg-card--open' : ''}`}>
      <h3 className="tg-card-heading">
        <button
          type="button"
          className="tg-card-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="tg-card-icon" aria-hidden="true">{guide.icon}</span>
          <span className="tg-card-titles">
            <span className="tg-card-name">{guide.studentName}</span>
            <span className="tg-card-formal">
              {guide.formalName} · {guide.abbr}
              <span className="tg-card-english"> ({guide.englishName})</span>
            </span>
          </span>
          <span className="tg-card-meta">
            <TypeBadge type={guide.type} />
            <span className="tg-badge tg-badge--plain">{guide.timing.when}</span>
          </span>
          <i className="bx bx-chevron-down tg-card-chevron" aria-hidden="true" />
        </button>
      </h3>

      <p className="tg-card-summary">{guide.summary}</p>

      <div className="tg-card-body" id={panelId} hidden={!open}>
        <GuideSection title="무엇에 기반한 검사인가">
          <ul className="tg-origin-list">
            {guide.origins.map((origin) => (
              <li key={origin.source}>
                <strong className="tg-origin-source">{origin.source}</strong>
                <span className="tg-origin-note">{origin.note}</span>
              </li>
            ))}
          </ul>
        </GuideSection>

        <GuideSection title="이 검사로 알 수 있는 것">
          <ul className="tg-bullets">
            {guide.measures.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </GuideSection>

        <GuideSection title="어떻게 실시하나">
          <dl className="tg-format">
            <div className="tg-format-item">
              <dt>문항 구성</dt>
              <dd>{guide.format.items}</dd>
            </div>
            <div className="tg-format-item">
              <dt>소요 시간</dt>
              <dd>{guide.format.duration}</dd>
            </div>
            <div className="tg-format-item">
              <dt>실시 방식</dt>
              <dd>{guide.format.mode}</dd>
            </div>
          </dl>
          {guide.designNote ? (
            <p className="tg-design-note">
              <strong>이 앱의 설계</strong> {guide.designNote}
            </p>
          ) : null}
        </GuideSection>

        {guide.workflow ? (
          <GuideSection title={guide.workflow.title} wide>
            <p className="tg-workflow-intro">{guide.workflow.intro}</p>
            <ol className="tg-workflow">
              {guide.workflow.steps.map((step, index) => (
                <li key={step.title} className={step.emphasis ? 'is-key' : ''}>
                  <span className="tg-workflow-num">{index + 1}</span>
                  <div className="tg-workflow-body">
                    <p className="tg-workflow-title">
                      <span className={`tg-workflow-who is-${step.who === '교사' ? 'teacher' : 'student'}`}>
                        {step.who}
                      </span>
                      {step.title}
                      {step.emphasis ? <span className="tg-workflow-key-badge">놓치기 쉬움</span> : null}
                    </p>
                    <p className="tg-workflow-detail">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            {guide.workflow.note ? <p className="tg-workflow-note">{guide.workflow.note}</p> : null}
          </GuideSection>
        ) : null}

        <GuideSection title="언제 하면 좋은가">
          <p className="tg-timing-when">{guide.timing.when}</p>
          <p className="tg-timing-why">{guide.timing.why}</p>
          {guide.timing.warning ? (
            <p className="tg-timing-warning">⚠️ {guide.timing.warning}</p>
          ) : null}
        </GuideSection>

        <GuideSection title="해석할 때 유의할 점">
          <ul className="tg-cautions">
            {guide.cautions.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </GuideSection>
      </div>
    </article>
  );
}

const FILTERS = [
  { id: 'all', label: '전체' },
  ...Object.entries(ASSESSMENT_TYPES).map(([id, meta]) => ({ id, label: meta.label })),
];

export function TeacherGuideView() {
  const [filter, setFilter] = useState('all');
  const [openIds, setOpenIds] = useState([]);

  const visible = filter === 'all'
    ? ASSESSMENT_GUIDES
    : ASSESSMENT_GUIDES.filter((guide) => guide.type === filter);

  const allOpen = visible.length > 0 && visible.every((guide) => openIds.includes(guide.id));

  const toggleAll = () => {
    setOpenIds(allOpen ? [] : visible.map((guide) => guide.id));
  };

  const toggleOne = (id) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div className="tg-page">
      {/* 다른 교사 탭과 동일한 공용 헤더 — teacher-header-unified/app-shell__teacher-header에
          css/33이 폭·여백·타이포를 통일해 적용한다. 자체 헤더를 만들면 탭 간 모습이 어긋난다. */}
      <header className="analysis-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-book-content" aria-hidden="true" /> 검사 안내서
            </h2>
            <p className="page-subtitle">
              이 앱에서 실시하는 검사 {ASSESSMENT_GUIDES.length}종이 각각 무엇에 기반했고,
              무엇을 알 수 있으며 언제 실시하면 좋은지 정리했습니다.
            </p>
          </div>
        </div>
      </header>

      <section className="tg-cadences" aria-labelledby="tg-cadences-title">
        <div className="tg-block-head">
          <h3 className="tg-block-title" id="tg-cadences-title">
            <span aria-hidden="true">🗓️</span> 실시 주기
          </h3>
          <p className="tg-block-desc">
            정해진 달은 없습니다. 아래 주기만 참고하시고, 구체적인 시점은 학급 사정과 학교 일정에 맞춰 정하시면 됩니다.
          </p>
        </div>
        <ul className="tg-cadence-list">
          {ASSESSMENT_CADENCES.map((cadence) => (
            <CadenceCard cadence={cadence} key={cadence.id} />
          ))}
        </ul>
      </section>

      <section className="tg-guides" aria-labelledby="tg-guides-title">
        <div className="tg-block-head tg-block-head--row">
          <h3 className="tg-block-title" id="tg-guides-title">
            <span aria-hidden="true">🧪</span> 검사별 상세 안내
          </h3>
          <button type="button" className="tg-expand-all" onClick={toggleAll}>
            {allOpen ? '모두 접기' : '모두 펼치기'}
          </button>
        </div>

        <div className="tg-filters" role="group" aria-label="검사 유형 필터">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tg-filter${filter === item.id ? ' tg-filter--active' : ''}`}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="tg-card-list">
          {visible.map((guide) => (
            <GuideCard
              key={guide.id}
              guide={guide}
              open={openIds.includes(guide.id)}
              onToggle={() => toggleOne(guide.id)}
            />
          ))}
        </div>
      </section>

      <section className="tg-principles" aria-labelledby="tg-principles-title">
        <div className="tg-block-head">
          <h3 className="tg-block-title" id="tg-principles-title">
            <span aria-hidden="true">🧭</span> 모든 검사에 공통으로 지켜야 할 원칙
          </h3>
        </div>
        <ul className="tg-principle-grid">
          {COMMON_PRINCIPLES.map((principle) => (
            <li className="tg-principle" key={principle.title}>
              <span className="tg-principle-icon" aria-hidden="true">{principle.icon}</span>
              <h4 className="tg-principle-title">{principle.title}</h4>
              <p className="tg-principle-body">{principle.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default TeacherGuideView;
