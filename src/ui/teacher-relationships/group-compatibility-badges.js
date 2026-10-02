/*
 * 'AI 모둠 구성 추천'의 모둠 카드 제목 옆에 궁합 점수 배지를 붙인다.
 *
 * 모둠 카드는 relationship-classic.js가 HTML로 만들고, 그 HTML을 그대로 저장해 두었다가 다시
 * 보여 준다. 그래서 만들 때 점수를 넣으면 이미 저장된 추천에는 점수가 없다. 대신 화면에 카드가
 * 나타날 때마다(새로 만들든 저장된 것을 불러오든) 카드에 적힌 학생 번호와 지금 조회월의
 * 교우관계 선택(links)으로 점수를 계산해 붙인다.
 */
import { computeGroupCompatibility, compatibilityLevel, describeCompatibility } from '../../data/group-compatibility.js';

const BADGE_CLASS = 'group-compat-badge';

// 카드의 "12번 이윤우 남" 같은 줄에서 학생 번호를 읽는다.
export function memberNumbersOfCard(card) {
  return [...card.querySelectorAll('.member-name')]
    .map((el) => (el.textContent || '').trim().match(/^(\d+)\s*번/))
    .filter(Boolean)
    .map((match) => Number(match[1]));
}

export function decorateGroupCards(container, links) {
  if (!container || !Array.isArray(links)) return 0;
  let decorated = 0;
  container.querySelectorAll('.group-card').forEach((card) => {
    const title = card.querySelector('.group-title');
    if (!title) return;
    const result = computeGroupCompatibility(memberNumbersOfCard(card), links);
    if (result.score == null) return;
    const text = `궁합 ${result.score}점`;
    let badge = title.querySelector(`.${BADGE_CLASS}`);
    if (badge && badge.textContent === text) return; // 이미 같은 값 — 다시 건드리면 감시가 끝없이 돈다
    if (!badge) {
      badge = document.createElement('span');
      const sourceBadge = title.querySelector('.balance-score');
      title.insertBefore(badge, sourceBadge || null);
    }
    badge.className = `${BADGE_CLASS} ${BADGE_CLASS}--${compatibilityLevel(result.score)}`;
    badge.textContent = text;
    badge.title = describeCompatibility(result);
    decorated += 1;
  });
  return decorated;
}

function currentLinks() {
  const links = window.TeacherRelationship?.sociogramData?.links;
  return Array.isArray(links) ? links : null;
}

// container 안에 모둠 카드가 생기거나 바뀔 때마다 배지를 붙인다. 반환값은 정리 함수.
export function watchGroupCompatibility(container, getLinks = currentLinks) {
  if (!container || typeof MutationObserver === 'undefined') return () => {};
  const run = () => decorateGroupCards(container, getLinks());
  const observer = new MutationObserver(run);
  observer.observe(container, { childList: true, subtree: true });
  run();
  return () => observer.disconnect();
}
