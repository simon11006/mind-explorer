import React, { useEffect, useState } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchClassExplorerRanking } from '../../data/class-explorer-ranking-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

export function ClassExplorerRanking({ identity, currentNumber, onClose }) {
  const [state, setState] = useState({ loading: true, rows: [], error: '' });

  useEffect(() => {
    let alive = true;
    fetchClassExplorerRanking(identity, fsDeps)
      .then((rows) => { if (alive) setState({ loading: false, rows, error: '' }); })
      .catch((error) => {
        console.error('우리 반 탐험대 순위 조회 실패:', error);
        if (alive) setState({ loading: false, rows: [], error: '순위를 불러오지 못했어요.' });
      });
    return () => { alive = false; };
  }, [identity.school, identity.grade, identity.class]);

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const mine = state.rows.find((row) => String(row.number) === String(currentNumber));

  return (
    <div className="sh-ranking-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose?.();
    }}>
      <section className="sh-ranking" role="dialog" aria-modal="true" aria-labelledby="sh-ranking-title">
        <button className="sh-ranking-close" type="button" onClick={onClose} aria-label="우리 반 탐험대 닫기">×</button>
        <header className="sh-ranking-header">
          <span className="sh-ranking-kicker">마음탐험대 레벨</span>
          <h2 id="sh-ranking-title">🧭 우리 반 탐험대</h2>
          <p>친구들과 꾸준히 마음을 탐험하며 함께 성장해요.</p>
        </header>

        {mine ? (
          <div className="sh-ranking-mine">
            <span>나의 현재 위치</span>
            <strong>{mine.rank}위 · Lv.{mine.levelInfo.level}</strong>
            <small>{mine.totalXp} XP</small>
          </div>
        ) : null}

        {state.loading ? <div className="sh-ranking-state">탐험 기록을 모으고 있어요...</div> : null}
        {state.error ? <div className="sh-ranking-state is-error">{state.error}</div> : null}
        {!state.loading && !state.error && state.rows.length === 0 ? (
          <div className="sh-ranking-state">아직 함께 볼 탐험 기록이 없어요.</div>
        ) : null}
        {state.rows.length > 0 ? (
          <ol className="sh-ranking-list">
            {state.rows.map((row) => {
              const isMine = String(row.number) === String(currentNumber);
              return (
                <li key={row.number} className={isMine ? 'is-mine' : ''}>
                  <span className={`sh-rank-number is-rank-${Math.min(row.rank, 4)}`}>{row.rank}</span>
                  <span className="sh-rank-pet" aria-hidden="true">{row.levelInfo.icon}</span>
                  <span className="sh-rank-name"><strong>{row.number}번 {row.name}</strong>{isMine ? <small>나</small> : null}</span>
                  <span className="sh-rank-level">Lv.{row.levelInfo.level}<small>{row.levelInfo.title}</small></span>
                  <span className="sh-rank-xp">{row.totalXp} XP</span>
                </li>
              );
            })}
          </ol>
        ) : null}
        <p className="sh-ranking-note">순위는 감정 기록, 검사, 감정 학습, 고민 나눔, 배지 활동의 XP를 합산해요.</p>
      </section>
    </div>
  );
}
