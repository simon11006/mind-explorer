import React, { useEffect, useMemo, useState } from 'react';
import {
  db, collection, query, where, getDocs, doc, getDoc, setDoc,
} from '../../app/firebase.js';
import { fetchExplorerRankingsWithChanges } from '../../data/class-explorer-ranking-repository.js';

const fsDeps = {
  db, collection, query, where, getDocs, doc, getDoc, setDoc,
};
// "이달의 순위"는 반 안에서만 비교한다(학년/학교까지 월별로 쪼개면 탭이 너무 늘어난다).
// 나머지 세 탭은 그대로 누적 순위라, "종합"을 따로 붙이지 않아도 "이달의"와 대비되어 구분된다.
const SCOPE_TABS = [
  { key: 'monthly', label: '이달의 순위' },
  { key: 'class', label: '우리 반' },
  { key: 'grade', label: '학년 전체' },
  { key: 'school', label: '학교 전체' },
];
const FULL_LIST_SCOPES = new Set(['class', 'monthly']);

function sameStudent(row, identity, currentNumber) {
  return String(row.school ?? '') === String(identity.school ?? '')
    && String(row.grade ?? '') === String(identity.grade ?? '')
    && String(row.class ?? '') === String(identity.class ?? '')
    && String(row.number ?? '') === String(currentNumber ?? identity.number ?? '');
}

function studentLabel(row, scope) {
  if (scope === 'school') return `${row.grade}학년 ${row.class}반 ${row.name}`;
  if (scope === 'grade') return `${row.class}반 ${row.name}`;
  return `${row.number}번 ${row.name}`;
}

// 전일 대비 등수 변동 배지. change가 null이면(비교할 과거 스냅샷이 없음 — 이 기능을 쓴 첫날 등)
// 비교 불가이므로 표시하지 않는다. "same"(가장 최근 기록과 비교해 그대로 확인됨)과는 구분한다.
function RankChangeBadge({ change }) {
  if (!change) return null;
  if (change.type === 'new') return <span className="sh-rank-change is-new">NEW</span>;
  if (change.type === 'same') return <span className="sh-rank-change is-same" aria-label="지난 기록과 순위 동일">−</span>;
  if (change.type === 'up') {
    return <span className="sh-rank-change is-up" aria-label={`지난 기록보다 ${change.delta}단계 상승`}>▲{change.delta}</span>;
  }
  return <span className="sh-rank-change is-down" aria-label={`지난 기록보다 ${change.delta}단계 하락`}>▼{change.delta}</span>;
}

export function ClassExplorerRanking({ identity, currentNumber, onClose }) {
  // 처음 여는 화면이 바로 "이달의 순위"다 — 탭 순서가 곧 기본값이라 클릭 한 번을 아낀다.
  const [activeScope, setActiveScope] = useState('monthly');
  const [state, setState] = useState({
    loading: true,
    rankings: { class: [], grade: [], school: [], monthly: [] },
    error: '',
  });

  useEffect(() => {
    let alive = true;
    // 학생 화면은 항상 이번 달만 보여주므로 전일 대비도 항상 계산한다(교사 화면과 달리
    // 지난 달을 선택할 방법이 없다).
    fetchExplorerRankingsWithChanges(identity, fsDeps)
      .then((rankings) => { if (alive) setState({ loading: false, rankings, error: '' }); })
      .catch((error) => {
        console.error('마음 탐험 순위 조회 실패:', error);
        if (alive) {
          setState({
            loading: false,
            rankings: { class: [], grade: [], school: [], monthly: [] },
            error: '순위를 불러오지 못했어요.',
          });
        }
      });
    return () => { alive = false; };
  }, [identity.school, identity.grade, identity.class]);

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const rows = state.rankings[activeScope] || [];
  const mine = rows.find((row) => sameStudent(row, identity, currentNumber));
  const visibleRows = useMemo(
    () => FULL_LIST_SCOPES.has(activeScope) ? rows : rows.slice(0, 10),
    [activeScope, rows],
  );

  return (
    <div className="sh-ranking-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose?.();
    }}>
      <section className="sh-ranking" role="dialog" aria-modal="true" aria-labelledby="sh-ranking-title">
        <button className="sh-ranking-close" type="button" onClick={onClose} aria-label="마음 탐험 순위 닫기">×</button>
        <header className="sh-ranking-header">
          <h2 id="sh-ranking-title">🧭 마음 탐험 순위</h2>
          <p>꾸준히 마음을 탐험하며 쌓은 XP와 레벨을 확인해요.</p>
        </header>

        <div className="sh-ranking-tabs" role="tablist" aria-label="순위 범위">
          {SCOPE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeScope === tab.key}
              className={activeScope === tab.key ? 'is-active' : ''}
              onClick={() => setActiveScope(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mine ? (
          <div className="sh-ranking-mine">
            <span>나의 현재 순위</span>
            <strong>{mine.rank}위 · Lv.{mine.levelInfo.level} <RankChangeBadge change={mine.rankChange} /></strong>
            <small>{mine.totalXp} XP</small>
          </div>
        ) : null}

        {state.loading ? <div className="sh-ranking-state">탐험 기록을 모으고 있어요...</div> : null}
        {state.error ? <div className="sh-ranking-state is-error">{state.error}</div> : null}
        {!state.loading && !state.error && rows.length === 0 ? (
          <div className="sh-ranking-state">
            {activeScope === 'monthly' ? '이번 달엔 아직 탐험 기록이 없어요.' : '아직 함께 볼 탐험 기록이 없어요.'}
          </div>
        ) : null}
        {visibleRows.length > 0 ? (
          <ol className="sh-ranking-list">
            {visibleRows.map((row) => {
              const isMine = sameStudent(row, identity, currentNumber);
              return (
                <li key={row.key} className={isMine ? 'is-mine' : ''}>
                  <span className="sh-rank-number-wrap">
                    <span className={`sh-rank-number is-rank-${Math.min(row.rank, 4)}`}>{row.rank}</span>
                    <RankChangeBadge change={row.rankChange} />
                  </span>
                  <span className="sh-rank-pet" aria-hidden="true">{row.levelInfo.icon}</span>
                  <span className="sh-rank-name"><strong>{studentLabel(row, activeScope)}</strong>{isMine ? <small>나</small> : null}</span>
                  <span className="sh-rank-level">Lv.{row.levelInfo.level}<small>{row.levelInfo.title}</small></span>
                  <span className="sh-rank-xp">{row.totalXp} XP</span>
                </li>
              );
            })}
          </ol>
        ) : null}
        {!state.loading && !state.error && !FULL_LIST_SCOPES.has(activeScope) && rows.length > 10 ? (
          <p className="sh-ranking-limit-note">상위 10명까지 표시하며, 내 순위는 위에서 따로 확인할 수 있어요.</p>
        ) : null}
        <p className="sh-ranking-note">
          {activeScope === 'monthly'
            ? '이번 달에 쌓은 감정 기록, 검사, 감정 학습, 고민 나눔, 배지 활동의 XP만 합산해요.'
            : '감정 기록, 검사, 감정 학습, 고민 나눔, 배지 활동의 XP를 합산해요.'}
        </p>
      </section>
    </div>
  );
}
