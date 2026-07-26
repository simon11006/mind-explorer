import React, { useState } from 'react';
import {
  ASSESSMENT_GUIDES,
  ASSESSMENT_TYPES,
  ANNUAL_ROADMAP,
  COMMON_PRINCIPLES,
  findAssessmentGuide,
} from '../../data/assessment-guide.js';
import './teacher-guide.css';

/*
 * 검사 안내서 탭 — 이 앱에서 실시되는 모든 검사의 문헌적 근거·측정 내용·권장 시기를
 * 교사가 한눈에 확인하는 화면. 내용은 src/data/assessment-guide.js가 단일 출처이고
 * 이 컴포넌트는 렌더링만 담당한다.
 *
 * 레이아웃: 헤더 → 연간 로드맵(타임라인) → 유형 필터 → 검사 카드(아코디언) → 공통 원칙.
 * 검사 카드를 기본 접힘으로 두는 이유: 7종 × 5개 섹션이라 모두 펼치면 스크롤이 너무
 * 길어져 훑어보기 어렵다. 접힌 상태에서도 배지와 한 줄 요약으로 검사를 구분할 수 있고,
 * 전체를 읽고 싶으면 "모두 펼치기"로 한 번에 열 수 있다.
 */

function TypeBadge({ type }) {
  const meta = ASSESSMENT_TYPES[type];
  if (!meta) return null;
  return <span className={`tg-badge tg-badge--${meta.tone}`}>{meta.label}</span>;
}

function RoadmapSlot({ slot }) {
  return (
    <li className="tg-roadmap-slot">
      <div className="tg-roadmap-when">
        <span className="tg-roadmap-month">{slot.month}</span>
        <span className="tg-roadmap-label">{slot.label}</span>
      </div>
      <ul className="tg-roadmap-tests">
        {slot.tests.map((testId) => {
          const guide = findAssessmentGuide(testId);
          if (!guide) return null;
          return (
            <li className="tg-roadmap-test" key={`${slot.month}-${testId}`}>
              <span aria-hidden="true">{guide.icon}</span>
              <span>{guide.studentName}</span>
            </li>
          );
        })}
      </ul>
      <p className="tg-roadmap-focus">{slot.focus}</p>
    </li>
  );
}

function GuideSection({ title, children }) {
  return (
    <section className="tg-section">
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
      <header className="tg-hero">
        <div className="tg-hero-text">
          <p className="tg-hero-eyebrow">마음탐험대 · 교사용 자료</p>
          <h2 className="tg-hero-title">
            <span aria-hidden="true">📖</span> 검사 안내서
          </h2>
          <p className="tg-hero-desc">
            이 앱에서 실시하는 검사가 각각 무엇에 기반했고, 무엇을 알 수 있으며,
            언제 실시하면 좋은지 정리했습니다. 결과를 해석하기 전에 먼저 읽어주세요.
          </p>
        </div>
        <dl className="tg-hero-stats">
          <div className="tg-hero-stat">
            <dt>수록 검사</dt>
            <dd>{ASSESSMENT_GUIDES.length}종</dd>
          </div>
          <div className="tg-hero-stat">
            <dt>운영 주기</dt>
            <dd>학기별</dd>
          </div>
        </dl>
      </header>

      <section className="tg-roadmap" aria-labelledby="tg-roadmap-title">
        <div className="tg-block-head">
          <h3 className="tg-block-title" id="tg-roadmap-title">
            <span aria-hidden="true">📅</span> 연간 운영 로드맵
          </h3>
          <p className="tg-block-desc">
            학기 초를 기준으로 하되, 한 번에 몰아서 실시하면 학생 부담이 커지므로 3~4주 간격으로 나눠 배치했습니다.
          </p>
        </div>
        <div className="tg-roadmap-terms">
          {ANNUAL_ROADMAP.map((term) => (
            <div className="tg-roadmap-term" key={term.term}>
              <h4 className="tg-roadmap-term-title">{term.term}</h4>
              <ol className="tg-roadmap-slots">
                {term.months.map((slot) => <RoadmapSlot slot={slot} key={slot.month} />)}
              </ol>
            </div>
          ))}
        </div>
        <p className="tg-roadmap-note">
          감정 기록은 특정 시기 없이 <strong>매일 상시</strong>로 운영합니다. 꾸준히 쌓인 기록이 있어야 성장 추이 분석이 의미를 갖습니다.
        </p>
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
