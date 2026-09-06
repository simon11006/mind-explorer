import React, { useEffect, useMemo, useState } from 'react';
import {
  db, collection, query, where, getDocs, doc, getDoc, setDoc,
} from '../../app/firebase.js';
import { AppState } from '../../app/app-classic.js';
import { fetchExplorerRankingsWithChanges } from '../../data/class-explorer-ranking-repository.js';
import { currentYearMonth } from '../../data/dates.js';

const fsDeps = {
  db, collection, query, where, getDocs, doc, getDoc, setDoc,
};

/*
 * 우리 반 마음 탐험 순위(교사용).
 *
 * 학생 화면(ClassExplorerRanking.jsx)과 같은 집계를 그대로 쓴다 —
 * fetchExplorerRankingsWithChanges 하나가 XP·레벨·순위·전일 대비 변동을 모두 계산하므로, 교사가 보는 순위와
 * 학생이 보는 순위가 어긋날 수 없다. 여기서는 표시만 교사 화면 문법에 맞춘다:
 * 모달이 아니라 탭 안 패널이고, "나의 순위" 대신 반 전체를 한눈에 본다.
 *
 * 이 탭에 둔 이유: 옆의 두 패널이 카드·레벨 "규칙"을 설명하는 곳이라, 그 규칙이 우리 반에
 * 실제로 어떻게 나타나는지가 바로 옆에 있어야 읽힌다.
 */

const SCOPE_TABS = [
  { key: 'monthly', label: '월별 순위', note: '고른 달의 활동만' },
  { key: 'class', label: '우리 반', note: '누적 전체' },
  { key: 'grade', label: '학년 전체', note: '상위 10명' },
  { key: 'school', label: '학교 전체', note: '상위 10명' },
];
// 우리 반은 담임이 전원을 봐야 하고, 학년·학교는 위치 가늠용이라 상위 10명이면 충분하다.
const FULL_LIST_SCOPES = new Set(['class', 'monthly']);

// 2026-09-06: "이달의 순위"가 이번 달로 고정돼 있어 지난달과 비교해볼 수 없다는 문의.
// 별도 "지난 활동이 있던 달"을 계산하는 대신(13개 컬렉션마다 날짜 필드 위치가 달라
// class-explorer-ranking.js가 이미 그 복잡함을 다루고 있다), 최근 12개월(한 학년도
// 분량)을 그냥 보여준다 — 활동이 없던 달을 골라도 "기록 없음" 안내가 정상적으로 뜬다.
function recentMonthOptions(count = 12) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { value, label: `${d.getFullYear()}년 ${d.getMonth() + 1}월` };
  });
}

const EMPTY = { class: [], grade: [], school: [], monthly: [] };

function studentLabel(row, scope) {
  if (scope === 'school') return `${row.grade}학년 ${row.class}반 ${row.name}`;
  if (scope === 'grade') return `${row.class}반 ${row.name}`;
  return `${row.number}번 ${row.name}`;
}

// 우리 반 학생인지 — 학년·학교 순위에서 우리 반 학생을 굵게 짚어준다.
function isOurClass(row, identity) {
  return String(row.school ?? '') === String(identity.school ?? '')
    && String(row.grade ?? '') === String(identity.grade ?? '')
    && String(row.class ?? '') === String(identity.class ?? '');
}

// 전일 대비 등수 변동 배지. change가 null이면(비교할 과거 스냅샷이 없음 — 이 기능을 쓴
// 첫날이거나 지난 달을 보는 중) 비교 불가이므로 아무것도 표시하지 않는다. "same"과는
// 구분해야 한다 — same은 "가장 최근 기록과 비교했더니 그대로"라는 확인된 사실이다.
function RankChangeBadge({ change }) {
  if (!change) return null;
  if (change.type === 'new') return <span className="tgs-rank-change is-new">NEW</span>;
  if (change.type === 'same') return <span className="tgs-rank-change is-same" aria-label="지난 기록과 순위 동일">−</span>;
  if (change.type === 'up') {
    return <span className="tgs-rank-change is-up" aria-label={`지난 기록보다 ${change.delta}단계 상승`}>▲{change.delta}</span>;
  }
  return <span className="tgs-rank-change is-down" aria-label={`지난 기록보다 ${change.delta}단계 하락`}>▼{change.delta}</span>;
}

export function TeacherClassRanking() {
  const user = AppState.currentUser || {};
  const identity = useMemo(
    () => ({ school: user.school, grade: user.grade, class: user.class }),
    [user.school, user.grade, user.class],
  );
  const [activeScope, setActiveScope] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(() => currentYearMonth());
  const monthOptions = useMemo(() => recentMonthOptions(), []);
  const [state, setState] = useState({ loading: true, rankings: EMPTY, error: '' });

  useEffect(() => {
    if (!identity.school) {
      setState({ loading: false, rankings: EMPTY, error: '학교 정보가 없어 순위를 불러올 수 없습니다.' });
      return undefined;
    }
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    // 지난 달을 보고 있을 때는 등수 변동을 계산·저장하지 않는다 — 이미 끝난 기간이라
    // "그 뒤"라는 개념이 없고, 잘못 저장하면 다음에 엉뚱한 비교 기준이 된다.
    const includeMonthlyChanges = selectedMonth === currentYearMonth();
    fetchExplorerRankingsWithChanges(identity, fsDeps, selectedMonth, { includeMonthlyChanges })
      .then((rankings) => { if (alive) setState({ loading: false, rankings, error: '' }); })
      .catch((error) => {
        console.error('마음 탐험 순위 조회 실패:', error);
        if (alive) setState({ loading: false, rankings: EMPTY, error: '순위를 불러오지 못했습니다.' });
      });
    return () => { alive = false; };
  }, [identity, selectedMonth]);

  const rows = state.rankings[activeScope] || [];
  const visibleRows = useMemo(
    () => (FULL_LIST_SCOPES.has(activeScope) ? rows : rows.slice(0, 10)),
    [activeScope, rows],
  );
  const classRows = state.rankings.class || [];
  const summary = useMemo(() => {
    if (classRows.length === 0) return null;
    const totalXp = classRows.reduce((sum, row) => sum + (row.totalXp || 0), 0);
    return {
      count: classRows.length,
      averageXp: Math.round(totalXp / classRows.length),
      topLevel: Math.max(...classRows.map((row) => row.levelInfo?.level || 1)),
    };
  }, [classRows]);

  return (
    <>
      <section className="tgs-summary">
        <div><span>우리 반 학생</span><strong>{summary ? `${summary.count}명` : '—'}</strong></div>
        <div><span>반 평균 경험치</span><strong>{summary ? `${summary.averageXp.toLocaleString()} XP` : '—'}</strong></div>
        <div><span>반 최고 레벨</span><strong>{summary ? `Lv.${summary.topLevel}` : '—'}</strong></div>
        <div>
          <span>기준</span>
          <strong>
            {activeScope === 'monthly'
              ? monthOptions.find((option) => option.value === selectedMonth)?.label || selectedMonth
              : SCOPE_TABS.find((tab) => tab.key === activeScope)?.label}
          </strong>
        </div>
      </section>

      <div className="tgs-filter" role="group" aria-label="순위 범위 선택">
        {SCOPE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={activeScope === tab.key ? 'is-active' : ''}
            onClick={() => setActiveScope(tab.key)}
          >
            {tab.label}
          </button>
        ))}
        {activeScope === 'monthly' ? (
          <label className="tgs-month-picker">
            <span className="tgs-sr">조회할 달</span>
            <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <section className="tgs-group">
        <div className="tgs-group-head">
          <h3>
            {activeScope === 'monthly'
              ? monthOptions.find((option) => option.value === selectedMonth)?.label || selectedMonth
              : SCOPE_TABS.find((tab) => tab.key === activeScope)?.label}
          </h3>
          <p>{SCOPE_TABS.find((tab) => tab.key === activeScope)?.note}</p>
        </div>

        {state.loading ? <p className="tgs-rank-state">탐험 기록을 모으는 중입니다...</p> : null}
        {state.error ? <p className="tgs-rank-state is-error">{state.error}</p> : null}
        {!state.loading && !state.error && visibleRows.length === 0 ? (
          <p className="tgs-rank-state">
            {activeScope === 'monthly'
              ? (selectedMonth === currentYearMonth()
                ? '이번 달에는 아직 쌓인 활동 기록이 없습니다.'
                : '그 달에는 쌓인 활동 기록이 없습니다.')
              : '아직 순위를 매길 활동 기록이 없습니다.'}
          </p>
        ) : null}

        {visibleRows.length > 0 ? (
          <div className="tgs-table-wrap">
            <table className="tgs-table tgs-rank-table">
              <thead>
                <tr>
                  <th scope="col">순위</th>
                  <th scope="col"><span className="tgs-sr">마음 친구</span></th>
                  <th scope="col">학생</th>
                  <th scope="col">레벨</th>
                  <th scope="col">경험치</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.key} className={activeScope !== 'class' && activeScope !== 'monthly' && isOurClass(row, identity) ? 'is-ours' : ''}>
                    <td className="tgs-rank-cell">
                      <span className={`tgs-rank is-rank-${Math.min(row.rank, 4)}`}>{row.rank}</span>
                      <RankChangeBadge change={row.rankChange} />
                    </td>
                    <td className="tgs-icon-cell"><span aria-hidden="true">{row.levelInfo?.icon}</span></td>
                    <th scope="row">{studentLabel(row, activeScope)}</th>
                    <td className="tgs-tier-cell">Lv.{row.levelInfo?.level} <small>{row.levelInfo?.title}</small></td>
                    <td className="tgs-xp-cell"><strong>{(row.totalXp || 0).toLocaleString()}</strong> XP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className="tgs-footnote">
        <h3>순위를 어떻게 읽어야 하나요?</h3>
        <p>
          경험치는 기록을 <strong>많이 남긴 순서</strong>지 마음이 건강한 순서가 아닙니다.
          순위가 낮은 학생은 앱을 덜 쓴 학생이지 마음이 어려운 학생이 아니므로,
          이 표를 학생에게 그대로 보여주거나 평가에 쓰지 말아주세요.
        </p>
        <p>
          학생 화면에도 같은 순위가 보입니다. 같은 집계를 쓰기 때문에 교사 화면과 학생 화면의
          등수·경험치는 항상 같습니다. 활동이 뜸한 학생을 찾아 말을 걸어보는 용도로 써주세요.
        </p>
      </section>
    </>
  );
}

export default TeacherClassRanking;
