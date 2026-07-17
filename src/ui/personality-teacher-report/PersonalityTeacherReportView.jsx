import React from 'react';
import { buildPersonalityTeacherReportModel } from '../../data/personality-teacher-report-model.js';
import './personality-teacher-report.css';

const formatDate = (value) => {
  if (!value) return '확인되지 않음';
  const date = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('ko-KR');
};

const reliabilityMeta = {
  high: ['해석 가능', '응답이 비교적 일관되어 결과를 학생 이해 자료로 활용할 수 있습니다.'],
  medium: ['참고 해석', '응답 습관의 영향이 일부 보여 관찰 자료와 함께 해석해야 합니다.'],
  low: ['해석 유보', '응답 신뢰도가 낮아 재검사를 우선 권하며 아래 내용은 참고용입니다.'],
};

function ScoreBar({ score, compact = false }) {
  return (
    <div className={`pfr-score-track${compact ? ' is-compact' : ''}`} aria-label={`${score}점`}>
      <span className="pfr-score-mid" />
      <span className="pfr-score-fill" style={{ width: `${score}%` }} />
      <span className="pfr-score-dot" style={{ left: `${score}%` }} />
    </div>
  );
}

function DomainSummary({ domains }) {
  return (
    <div className="pfr-profile" aria-label="성격 5요인 프로파일">
      <div className="pfr-profile-scale"><span>낮음</span><span>보통</span><span>높음</span></div>
      {domains.map((domain) => (
        <div className="pfr-profile-row" key={domain.key}>
          <div><strong>{domain.name}</strong><small>{domain.band.label}</small></div>
          <ScoreBar score={domain.score ?? 0} />
          <b>{domain.score ?? '-'}</b>
        </div>
      ))}
      <p className="pfr-scale-note">0~100점은 이 검사 안에서 환산한 위치이며, 또래 규준의 백분위가 아닙니다.</p>
    </div>
  );
}

function FactorGlossary({ domains }) {
  return (
    <div className="pfr-glossary">
      <h3>5요인이 뜻하는 것</h3>
      <dl>
        {domains.map((domain) => (
          <div key={domain.key}>
            <dt>{domain.name}</dt>
            <dd>{domain.summary}</dd>
          </div>
        ))}
      </dl>
      <p>점수의 높고 낮음은 장단점이나 우열이 아니라, 상황에 반응하는 서로 다른 방식입니다.</p>
    </div>
  );
}

function ProfileHighlights({ items }) {
  return (
    <div className="pfr-highlights">
      {items.map((item) => (
        <div key={item.label}><strong>{item.label}</strong><p>{item.text}</p></div>
      ))}
    </div>
  );
}

function FacetCard({ domain }) {
  return (
    <article className={`pfr-domain pfr-domain--${domain.key}`}>
      <header>
        <div><span className="pfr-domain-index">{domain.name.slice(0, 1)}</span><h3>{domain.name}</h3></div>
        <div className="pfr-domain-score"><strong>{domain.score ?? '-'}</strong><span>{domain.band.label}</span></div>
      </header>
      <div className="pfr-poles"><span>{domain.lowPole}</span><span>{domain.highPole}</span></div>
      <ScoreBar score={domain.score ?? 0} />
      <div className="pfr-domain-reading">
        <p><strong>현재 경향</strong>{domain.reading}</p>
        {domain.facetPattern && <p><strong>하위요인 차이</strong>{domain.facetPattern}</p>}
      </div>
      {domain.facets.length > 0 ? (
        <div className="pfr-facets">
          {domain.facets.map((facet) => (
            <div className="pfr-facet" key={facet.key}>
              <div><strong>{facet.name}</strong><span>{facet.score} · {facet.band.label}</span></div>
              <ScoreBar score={facet.score} compact />
              <p>{facet.description}</p>
            </div>
          ))}
        </div>
      ) : <p className="pfr-facet-empty">이 검사는 하위요인 문항이 없는 이전 버전으로, 5요인 결과만 제공합니다.</p>}
      <div className="pfr-domain-guidance">
        <p><strong>교실에서 확인</strong>{domain.observation}</p>
        <p><strong>지도할 때</strong>{domain.support}</p>
      </div>
    </article>
  );
}

function NarrativeSection({ number, title, children, className = '' }) {
  return (
    <section className={`pfr-section ${className}`}>
      <div className="pfr-section-heading"><span>{number}</span><h2>{title}</h2></div>
      {children}
    </section>
  );
}

function FamilySupport({ items = [] }) {
  if (!items.length) return <p className="pfr-empty">가정 연계 제안을 생성 중입니다.</p>;
  return (
    <div className="pfr-support-list">
      {items.slice(0, 3).map((item, index) => {
        const lines = String(item).split('\n').filter(Boolean);
        return (
          <article key={`${index}-${lines[0]}`}>
            <header>
              <span>{index + 1}</span>
              <h3>{lines[0]?.replace(/^\d+\.\s*/, '')}</h3>
            </header>
            <div className="pfr-support-copy">
              {lines.slice(1).map((line) => {
                const cleanLine = line.trim().replace(/^[-•*]+\s*/, '').replace(/\*\*/g, '').trim();
                const labelMatch = cleanLine.match(/^(이유|실행방법)\s*[:：]\s*(.*)$/);
                return labelMatch
                  ? <p key={line}><strong>{labelMatch[1]}:</strong> {labelMatch[2]}</p>
                  : <p key={line}>{cleanLine}</p>;
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}

const narrativeLabels = new Set([
  '핵심 조합', '하위요인 차이', '종합 해석',
  '학습 참여', '과제 수행', '또래 관계', '교사와의 상호작용', '정서 조절',
  '강점', '부담이 커지는 조건', '지도 전략', '관찰 지표',
]);

function StructuredNarrative({ text, fallback, stopAt }) {
  const content = text || fallback;
  const cleanContent = stopAt
    ? String(content).split(new RegExp(`\\n\\s*(?:#{1,6}\\s*|\\*\\*)${stopAt}\\.`))[0]
    : String(content);
  const blocks = cleanContent.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return (
    <div className="pfr-narrative">
      {blocks.map((block, index) => {
        const cleanBlock = block.replace(/^[-•]\s*/, '').replace(/\*\*/g, '');
        const labelMatch = cleanBlock.match(/^([^:：]+)[:：]\s*(.*)$/);
        if (labelMatch && narrativeLabels.has(labelMatch[1].trim())) {
          return <p key={`${index}-${cleanBlock}`}><strong>{labelMatch[1].trim()}</strong>{labelMatch[2]}</p>;
        }
        return <p key={`${index}-${cleanBlock}`}>{cleanBlock}</p>;
      })}
    </div>
  );
}

export function PersonalityTeacherReportView({ reportData, testDate, onBack, onPrint, onRegenerate }) {
  if (!reportData) return <div className="pfr-loading">성격검사 보고서를 불러오는 중입니다.</div>;
  const model = buildPersonalityTeacherReportModel(reportData, testDate);
  const reliability = model.reliability ? reliabilityMeta[model.reliability.grade] : ['이전 검사', '응답 신뢰도 자료가 없어 결과를 관찰 정보와 함께 해석해야 합니다.'];
  const studentLine = `${model.student.grade || '-'}학년 ${model.student.class || '-'}반 ${model.student.number || '-'}번 ${model.student.name || ''}`;

  return (
    <main className="personality-professional-report pfr-report">
      <header className="pfr-header">
        <button type="button" className="pfr-command" onClick={onBack}><i className="bx bx-arrow-back" /> 목록으로</button>
        <div><p>BIG FIVE · TEACHER REPORT</p><h1>성격 5요인 교사용 결과보고서</h1><strong>{studentLine}</strong></div>
        <div className="pfr-header-actions">
          <button type="button" className="pfr-icon-command" onClick={onPrint} title="인쇄" aria-label="인쇄"><i className="bx bx-printer" /></button>
          <button type="button" className="pfr-command" onClick={() => onRegenerate?.(model.personalityResultId)}><i className="bx bx-refresh" /> 재분석</button>
        </div>
      </header>

      <div className="pfr-meta">
        <span><small>수검 학생</small><strong>{studentLine}</strong></span>
        <span><small>검사일</small><strong>{formatDate(model.testDate)}</strong></span>
        <span><small>분석일</small><strong>{formatDate(model.analysisDate)}</strong></span>
        <span className={`pfr-reliability pfr-reliability--${model.reliability?.grade || 'legacy'}`}><small>응답 신뢰도</small><strong>{reliability[0]}</strong></span>
      </div>

      <NarrativeSection number="1" title="종합 성격 프로파일" className="pfr-overall">
        <div className="pfr-overall-grid">
          <div className="pfr-profile-column">
            <DomainSummary domains={model.domains} />
            <FactorGlossary domains={model.domains} />
          </div>
          <div className="pfr-overall-copy">
            <div className="pfr-reliability-note"><strong>{reliability[0]}</strong><p>{reliability[1]}</p></div>
            <ProfileHighlights items={model.profileHighlights} />
          </div>
        </div>
        <div className="pfr-overall-narrative">
          <h3>검사 결과 종합</h3>
          <StructuredNarrative text={model.ai.overallPersonality} fallback="종합 분석을 생성 중입니다. 잠시 후 다시 확인해주세요." stopAt={2} />
        </div>
      </NarrativeSection>

      <NarrativeSection number="2" title="5요인 및 하위요인 상세">
        <p className="pfr-section-intro">각 요인은 좋고 나쁨이 아니라 서로 다른 행동 경향입니다. 하위요인은 같은 전체 점수 안에서도 학생의 구체적인 모습을 구분해 줍니다.</p>
        <div className="pfr-domain-grid">{model.domains.map((domain) => <FacetCard key={domain.key} domain={domain} />)}</div>
      </NarrativeSection>

      <div className="pfr-two-column">
        <NarrativeSection number="3" title="교실에서 예상되는 모습"><StructuredNarrative text={model.ai.classroomBehavior} fallback="교실 행동 분석을 생성 중입니다." stopAt={3} /></NarrativeSection>
        <NarrativeSection number="4" title="성장 가능성과 지도 제안"><StructuredNarrative text={model.ai.growthPotential} fallback="지도 제안을 생성 중입니다." stopAt={4} /></NarrativeSection>
      </div>

      <NarrativeSection number="5" title="가정 연계 지원방안"><FamilySupport items={model.ai.familySupport} /></NarrativeSection>

      <aside className="pfr-disclaimer">
        <strong>결과 해석 시 유의사항</strong>
        <p>이 결과는 자기보고식 응답에 기초한 교육적 참고자료이며 진단이나 학생의 고정된 유형을 뜻하지 않습니다. 실제 교실 관찰, 학생 면담, 보호자 정보와 함께 사용하고 학생에게 낙인이 되지 않도록 비공개로 다뤄주세요.</p>
      </aside>
    </main>
  );
}
