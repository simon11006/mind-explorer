import React, { useEffect, useMemo, useState } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchExplorerRankings } from '../../data/class-explorer-ranking-repository.js';

const fsDeps = { db, collection, query, where, getDocs };
const SCOPE_TABS = [
  { key: 'class', label: '우리 반' },
  { key: 'grade', label: '학년 전체' },
  { key: 'school', label: '학교 전체' },
];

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

export function ClassExplorerRanking({ identity, currentNumber, onClose }) {
  const [activeScope, setActiveScope] = useState('class');
  const [state, setState] = useState({
    loading: true,
    rankings: { class: [], grade: [], school: [] },
    error: '',
  });

  useEffect(() => {
    let alive = true;
    fetchExplorerRankings(identity, fsDeps)
      .then((rankings) => { if (alive) setState({ loading: false, rankings, error: '' }); })
      .catch((error) => {
        console.error('마음 탐험 순위 조회 실패:', error);
        if (alive) {
          setState({
            loading: false,
            rankings: { class: [], grade: [], school: [] },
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
    () => activeScope === 'class' ? rows : rows.slice(0, 10),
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
            <strong>{mine.rank}위 · Lv.{mine.levelInfo.level}</strong>
            <small>{mine.totalXp} XP</small>
          </div>
        ) : null}

        {state.loading ? <div className="sh-ranking-state">탐험 기록을 모으고 있어요...</div> : null}
        {state.error ? <div className="sh-ranking-state is-error">{state.error}</div> : null}
        {!state.loading && !state.error && rows.length === 0 ? (
          <div className="sh-ranking-state">아직 함께 볼 탐험 기록이 없어요.</div>
        ) : null}
        {visibleRows.length > 0 ? (
          <ol className="sh-ranking-list">
            {visibleRows.map((row) => {
              const isMine = sameStudent(row, identity, currentNumber);
              return (
                <li key={row.key} className={isMine ? 'is-mine' : ''}>
                  <span className={`sh-rank-number is-rank-${Math.min(row.rank, 4)}`}>{row.rank}</span>
                  <span className="sh-rank-pet" aria-hidden="true">{row.levelInfo.icon}</span>
                  <span className="sh-rank-name"><strong>{studentLabel(row, activeScope)}</strong>{isMine ? <small>나</small> : null}</span>
                  <span className="sh-rank-level">Lv.{row.levelInfo.level}<small>{row.levelInfo.title}</small></span>
                  <span className="sh-rank-xp">{row.totalXp} XP</span>
                </li>
              );
            })}
          </ol>
        ) : null}
        {!state.loading && !state.error && activeScope !== 'class' && rows.length > 10 ? (
          <p className="sh-ranking-limit-note">상위 10명까지 표시하며, 내 순위는 위에서 따로 확인할 수 있어요.</p>
        ) : null}
        <p className="sh-ranking-note">감정 기록, 검사, 감정 학습, 고민 나눔, 배지 활동의 XP를 합산해요.</p>
      </section>
    </div>
  );
}
