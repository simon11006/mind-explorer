import React, { useMemo, useState } from 'react';
import {
  BADGE_CATALOG, BADGE_CATEGORIES, BADGE_TIER_XP, TOTAL_EMOTION_COUNT,
} from '../../data/badge-catalog.js';
import './teacher-cards.css';

/*
 * 성장 카드 안내(교사 전용) — 학생이 모으는 카드의 획득 조건과 경험치를 교사만 볼 수 있게
 * 모아둔 화면이다.
 *
 * 왜 교사 전용인가: 학생 화면에 획득 조건이 보이던 동안, 카드를 얻으려고 같은 감정을
 * 반복 기록하는 일이 생겼다(2026-07-27 사용자 보고). 감정 기록의 진실성이 깨지면 이 앱의
 * 모든 분석이 흔들리므로, 학생 화면은 카드 제목·경험치만 보여주고 조건은 여기에만 둔다.
 * 구현 지점: badges-view-model.js의 computeBadgesViewModel({ audience }).
 */

const TIER_LABELS = {
  1: '아주 쉬움', 2: '아주 쉬움', 3: '쉬움', 4: '보통', 5: '보통',
  6: '조금 어려움', 7: '어려움', 8: '어려움', 9: '매우 어려움', 10: '최고 난도',
};

function Header() {
  return (
    <header className="analysis-header teacher-header-unified app-shell__teacher-header">
      <div className="header-content">
        <div className="title-section">
          <h2 className="page-title">
            <i className="bx bx-medal" aria-hidden="true" /> 성장 카드 안내
          </h2>
          <p className="page-subtitle">학생이 모으는 카드의 획득 조건과 경험치를 확인합니다</p>
        </div>
      </div>
    </header>
  );
}

function CardRow({ card }) {
  return (
    <tr>
      <td className="tcards-icon-cell"><span aria-hidden="true">{card.icon}</span></td>
      <th scope="row">{card.name}</th>
      <td>{card.description}</td>
      <td className="tcards-hint-cell">{card.hint || '학생 활동 기록에 따라 자동 부여'}</td>
      <td className="tcards-tier-cell">
        <span className={`tcards-tier is-t${card.tier}`}>{TIER_LABELS[card.tier]}</span>
      </td>
      <td className="tcards-xp-cell"><strong>{card.xp}</strong> XP</td>
    </tr>
  );
}

export function TeacherCardsView() {
  const [openCategory, setOpenCategory] = useState('all');

  const stats = useMemo(() => {
    const totalXp = BADGE_CATALOG.reduce((sum, card) => sum + card.xp, 0);
    const byTier = BADGE_CATALOG.reduce((acc, card) => {
      acc[card.tier] = (acc[card.tier] || 0) + 1;
      return acc;
    }, {});
    return { totalCards: BADGE_CATALOG.length, totalXp, byTier };
  }, []);

  const groups = useMemo(() => BADGE_CATEGORIES
    .map((category) => ({
      ...category,
      cards: BADGE_CATALOG.filter((card) => card.category === category.id),
    }))
    .filter((group) => group.cards.length > 0), []);

  const visibleGroups = openCategory === 'all'
    ? groups
    : groups.filter((group) => group.id === openCategory);

  return (
    <div className="teacher-cards">
      <Header />

      <section className="tcards-notice">
        <strong><i className="bx bx-lock-alt" aria-hidden="true" /> 이 정보는 교사만 볼 수 있습니다</strong>
        <p>
          학생 화면에는 카드 제목과 경험치만 표시되고, 아래 “획득 조건”은 보이지 않습니다.
          조건이 학생에게 노출되면 카드를 얻기 위해 같은 감정을 반복해서 기록하게 되어
          감정 기록이 실제 마음과 달라집니다. 카드는 상담 대화의 소재로 활용해주세요.
        </p>
      </section>

      <section className="tcards-summary">
        <div><span>전체 카드</span><strong>{stats.totalCards}장</strong></div>
        <div><span>모두 모으면</span><strong>{stats.totalXp} XP</strong></div>
        <div><span>경험치 범위</span><strong>{BADGE_TIER_XP[1]}~{BADGE_TIER_XP[10]} XP</strong></div>
        <div><span>감정 어휘</span><strong>{TOTAL_EMOTION_COUNT}개 기준</strong></div>
      </section>

      <div className="tcards-filter" role="group" aria-label="카드 분류 선택">
        <button
          type="button"
          className={openCategory === 'all' ? 'is-active' : ''}
          onClick={() => setOpenCategory('all')}
        >
          전체 ({stats.totalCards})
        </button>
        {groups.map((group) => (
          <button
            key={group.id}
            type="button"
            className={openCategory === group.id ? 'is-active' : ''}
            onClick={() => setOpenCategory(group.id)}
          >
            {group.label} ({group.cards.length})
          </button>
        ))}
      </div>

      {visibleGroups.map((group) => (
        <section className="tcards-group" key={group.id}>
          <div className="tcards-group-head">
            <h3>{group.label}</h3>
            <p>{group.note}</p>
          </div>
          <div className="tcards-table-wrap">
            <table className="tcards-table">
              <thead>
                <tr>
                  <th scope="col"><span className="tcards-sr">아이콘</span></th>
                  <th scope="col">카드 이름</th>
                  <th scope="col">무엇을 해낸 카드인지</th>
                  <th scope="col">획득 조건</th>
                  <th scope="col">난이도</th>
                  <th scope="col">경험치</th>
                </tr>
              </thead>
              <tbody>
                {group.cards.map((card) => <CardRow card={card} key={card.type} />)}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="tcards-footnote">
        <h3>경험치는 어떻게 정했나요?</h3>
        <p>
          난이도 10단계에 {BADGE_TIER_XP[1]}XP부터 {BADGE_TIER_XP[10]}XP까지 3XP 간격으로 배치했습니다.
          며칠 안에 자연히 얻는 카드는 낮게, 한 학기·한 학년을 꾸준히 해야 얻는 카드와
          감정을 전부 수집하는 카드는 높게 두었습니다.
        </p>
        <p>
          경험치는 저장된 활동 기록에서 그때그때 다시 계산합니다. 카드가 늘거나 조건이 바뀌면
          과거 기록에도 소급 반영되며, 같은 카드로 경험치가 두 번 쌓이지 않습니다.
        </p>
      </section>
    </div>
  );
}

export default TeacherCardsView;
