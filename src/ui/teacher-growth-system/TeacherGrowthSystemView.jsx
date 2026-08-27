import React, { useMemo, useState } from 'react';
import {
  BADGE_CATALOG, BADGE_CATEGORIES, BADGE_TIER_XP, TOTAL_EMOTION_COUNT,
} from '../../data/badge-catalog.js';
import {
  XP_RULES, LEVEL_BANDS, MAX_STUDENT_LEVEL,
  xpNeededForLevel, cumulativeXpForLevel,
} from '../../data/student-xp.js';
import { TeacherClassRanking } from './TeacherClassRanking.jsx';
import './teacher-growth-system.css';

/*
 * 성장 시스템 안내(교사 전용) — 학생의 보상 체계를 두 갈래로 설명하는 화면이다.
 *   ① 성장 카드: 학생이 모으는 카드 58장의 획득 조건과 경험치
 *   ② 레벨업 시스템: 경험치를 어디서 얻고, 얼마나 모으면 레벨과 마음 친구가 자라는지
 *
 * 왜 교사 전용인가: 학생 화면에 카드 획득 조건이 보이던 동안, 카드를 얻으려고 같은 감정을
 * 반복 기록하는 일이 생겼다(2026-07-27 사용자 보고). 감정 기록의 진실성이 깨지면 이 앱의
 * 모든 분석이 흔들리므로, 학생 화면은 카드 제목·경험치만 보여주고 조건은 여기에만 둔다.
 * 구현 지점: badges-view-model.js의 computeBadgesViewModel({ audience }).
 *
 * 숫자는 전부 실제 구현 모듈(badge-catalog.js / student-xp.js)에서 읽어온다. 안내 문서에
 * 값을 옮겨 적으면 규칙을 바꿀 때 문서만 옛 값으로 남기 때문이다.
 */

const SUB_TABS = [
  { id: 'cards', icon: 'bx-medal', label: '성장 카드', note: '카드 목록과 획득 조건' },
  { id: 'levels', icon: 'bx-trending-up', label: '레벨업 시스템', note: '경험치와 레벨 구조' },
  // 2026-08-27: 학생 화면에만 있던 마음 탐험 순위를 교사도 볼 수 있게 했다. 규칙을 설명하는
  // 두 패널 옆에, 그 규칙이 우리 반에 실제로 어떻게 나타나는지를 둔다.
  { id: 'ranking', icon: 'bx-trophy', label: '우리 반 순위', note: '학생별 경험치와 레벨' },
];

// XP_RULES의 각 항목이 실제로 어떤 활동인지 교사 언어로 풀어 쓴다.
const XP_RULE_LABELS = [
  { key: 'emotionRecord', label: '감정 기록', detail: '감정 나침반에 하루 한 번 기록' },
  { key: 'testComplete', label: '검사 완료', detail: 'SCT·HTP·빗속의 사람·가족그림탐험·성격·교우관계 각 1건' },
  { key: 'learnedWord', label: '감정 단어 학습', detail: '감정 단어 1개를 익힐 때마다' },
  { key: 'learningLevelPassed', label: '학습 단계 통과', detail: '한 단계의 단어를 모두 익히면 보너스' },
  { key: 'worryVisit', label: '고민망원경 방문', detail: '하루 첫 방문' },
  { key: 'worryPost', label: '고민 글 작성', detail: '고민 글 1건' },
  { key: 'worryComment', label: '고민 댓글', detail: '친구 고민에 댓글 1건' },
  { key: 'worryCommentSelected', label: '댓글 채택 보너스', detail: '작성자가 내 댓글을 골랐을 때 추가' },
  { key: 'worrySolved', label: '고민 해결', detail: '내가 쓴 고민 글을 “해결됨”으로 표시했을 때' },
];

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
            <i className="bx bx-been-here" aria-hidden="true" /> 성장 시스템 안내
          </h2>
          <p className="page-subtitle">학생이 카드를 모으고 레벨을 올리는 방식을 확인합니다</p>
        </div>
      </div>
    </header>
  );
}

function CardRow({ card }) {
  return (
    <tr>
      <td className="tgs-icon-cell"><span aria-hidden="true">{card.icon}</span></td>
      <th scope="row">{card.name}</th>
      <td>{card.description}</td>
      <td className="tgs-hint-cell">{card.hint || '학생 활동 기록에 따라 자동 부여'}</td>
      <td className="tgs-tier-cell">
        <span className={`tgs-tier is-t${card.tier}`}>{TIER_LABELS[card.tier]}</span>
      </td>
      <td className="tgs-xp-cell"><strong>{card.xp}</strong> XP</td>
    </tr>
  );
}

function CardsPanel() {
  const [openCategory, setOpenCategory] = useState('all');

  const stats = useMemo(() => {
    const totalXp = BADGE_CATALOG.reduce((sum, card) => sum + card.xp, 0);
    return { totalCards: BADGE_CATALOG.length, totalXp };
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
    <>
    <section className="tgs-summary">
      <div><span>전체 카드</span><strong>{stats.totalCards}장</strong></div>
      <div><span>모두 모으면</span><strong>{stats.totalXp} XP</strong></div>
      <div><span>경험치 범위</span><strong>{BADGE_TIER_XP[1]}~{BADGE_TIER_XP[10]} XP</strong></div>
      <div><span>감정 어휘</span><strong>{TOTAL_EMOTION_COUNT}개 기준</strong></div>
    </section>

    <div className="tgs-filter" role="group" aria-label="카드 분류 선택">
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
      <section className="tgs-group" key={group.id}>
        <div className="tgs-group-head">
          <h3>{group.label}</h3>
          <p>{group.note}</p>
        </div>
        <div className="tgs-table-wrap">
          <table className="tgs-table">
            <thead>
              <tr>
                <th scope="col"><span className="tgs-sr">아이콘</span></th>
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

    <section className="tgs-footnote">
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
    </>
  );
}

function LevelsPanel() {
  // 레벨 표는 student-xp.js의 공식(xpNeededForLevel/cumulativeXpForLevel)에서 그대로
  // 만든다. 표에 숫자를 적어두면 공식이 바뀔 때 안내만 옛 값으로 남는다.
  const bands = useMemo(() => LEVEL_BANDS.map((band) => ({
    ...band,
    startXp: cumulativeXpForLevel(band.from),
    levelLabel: band.from === band.to ? `Lv.${band.from}` : `Lv.${band.from}~${band.to}`,
  })), []);

  const cardXpTotal = useMemo(
    () => BADGE_CATALOG.reduce((sum, card) => sum + card.xp, 0),
    [],
  );

  const maxXp = cumulativeXpForLevel(MAX_STUDENT_LEVEL);

  return (
    <>
      <section className="tgs-summary">
        <div><span>최고 레벨</span><strong>Lv.{MAX_STUDENT_LEVEL}</strong></div>
        <div><span>최고 레벨까지</span><strong>{maxXp.toLocaleString()} XP</strong></div>
        <div><span>마음 친구 진화</span><strong>{LEVEL_BANDS.length}단계</strong></div>
        <div><span>카드로 얻는 몫</span><strong>{cardXpTotal} XP</strong></div>
      </section>

      <section className="tgs-group">
        <div className="tgs-group-head">
          <h3>경험치는 어떤 활동에서 얻나요?</h3>
          <p>학생이 하는 활동마다 정해진 경험치가 있습니다. 카드는 난이도에 따라 {BADGE_TIER_XP[1]}~{BADGE_TIER_XP[10]}XP입니다.</p>
        </div>
        <div className="tgs-table-wrap">
          <table className="tgs-table">
            <thead>
              <tr>
                <th scope="col">활동</th>
                <th scope="col">언제 받나요</th>
                <th scope="col">경험치</th>
              </tr>
            </thead>
            <tbody>
              {XP_RULE_LABELS.map((rule) => (
                <tr key={rule.key}>
                  <th scope="row">{rule.label}</th>
                  <td>{rule.detail}</td>
                  <td className="tgs-xp-cell"><strong>{XP_RULES[rule.key]}</strong> XP</td>
                </tr>
              ))}
              <tr>
                <th scope="row">성장 카드</th>
                <td>카드를 1장 얻을 때마다 (난이도에 따라 다름)</td>
                <td className="tgs-xp-cell"><strong>{BADGE_TIER_XP[1]}~{BADGE_TIER_XP[10]}</strong> XP</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="tgs-group">
        <div className="tgs-group-head">
          <h3>레벨과 마음 친구</h3>
          <p>경험치가 쌓이면 레벨이 오르고, 정해진 레벨에서 마음 친구가 다음 모습으로 자랍니다.</p>
        </div>
        <div className="tgs-table-wrap">
          <table className="tgs-table">
            <thead>
              <tr>
                <th scope="col"><span className="tgs-sr">모습</span></th>
                <th scope="col">마음 친구</th>
                <th scope="col">레벨</th>
                <th scope="col">필요 누적 경험치</th>
                <th scope="col">이야기</th>
              </tr>
            </thead>
            <tbody>
              {bands.map((band) => (
                <tr key={band.title}>
                  <td className="tgs-icon-cell"><span aria-hidden="true">{band.icon}</span></td>
                  <th scope="row">{band.title}</th>
                  <td className="tgs-tier-cell">{band.levelLabel}</td>
                  <td className="tgs-xp-cell"><strong>{band.startXp.toLocaleString()}</strong> XP</td>
                  <td>{band.story}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tgs-footnote">
        <h3>레벨은 어떻게 계산되나요?</h3>
        <p>
          다음 레벨로 올라가는 데 필요한 경험치는 <strong>40 + (현재 레벨 − 1) × 20</strong>입니다.
          Lv.1→2는 {xpNeededForLevel(1)}XP, Lv.2→3은 {xpNeededForLevel(2)}XP처럼 레벨이 오를수록
          조금씩 늘어나고, 최고 Lv.{MAX_STUDENT_LEVEL}까지는 모두 합쳐 {maxXp.toLocaleString()}XP가 필요합니다.
        </p>
        <p>
          경험치는 따로 적립해 두는 값이 아니라, 저장된 활동 기록에서 화면을 열 때마다 다시
          계산합니다. 그래서 규칙이 바뀌면 과거 활동에도 소급 반영되고, 같은 활동으로
          경험치가 두 번 쌓이는 일이 없습니다.
        </p>
        <p>
          레벨은 학생의 노력을 격상하는 장치이지 평가가 아닙니다. 기록을 많이 한 학생이 높게
          나오므로, 레벨이 낮은 것을 문제 행동으로 읽지 말아주세요.
        </p>
      </section>
    </>
  );
}

export function TeacherGrowthSystemView() {
  const [activeTab, setActiveTab] = useState('cards');

  return (
    <div className="teacher-growth-system">
      <Header />

      <section className="tgs-notice">
        <strong><i className="bx bx-lock-alt" aria-hidden="true" /> 이 정보는 교사만 볼 수 있습니다</strong>
        <p>
          학생 화면에는 카드 제목과 경험치만 표시되고, 카드의 “획득 조건”은 보이지 않습니다.
          조건이 학생에게 노출되면 카드를 얻기 위해 같은 감정을 반복해서 기록하게 되어
          감정 기록이 실제 마음과 달라집니다. 카드와 레벨은 상담 대화의 소재로 활용해주세요.
        </p>
      </section>

      <div className="tgs-subtabs" role="tablist" aria-label="성장 시스템 안내 항목">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tgs-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`tgs-panel-${tab.id}`}
            className={activeTab === tab.id ? 'is-active' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`bx ${tab.icon}`} aria-hidden="true" />
            <span className="tgs-subtab-label">{tab.label}</span>
            <span className="tgs-subtab-note">{tab.note}</span>
          </button>
        ))}
      </div>

      <div
        id={`tgs-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tgs-tab-${activeTab}`}
        className="tgs-panel"
      >
        {activeTab === 'cards' ? <CardsPanel /> : null}
        {activeTab === 'levels' ? <LevelsPanel /> : null}
        {activeTab === 'ranking' ? <TeacherClassRanking /> : null}
      </div>
    </div>
  );
}

export default TeacherGrowthSystemView;
