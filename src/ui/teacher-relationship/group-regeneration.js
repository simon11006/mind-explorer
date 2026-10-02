/*
 * 'AI 모둠 구성 추천' 재생성 — 다시 누를 때마다 조건을 지키는 "다른" 배치가 나오게 한다.
 *
 * 배치는 계산으로 정하므로(group-balance.js) 같은 조건이면 결과가 늘 같았다. 여기서는 이 화면에서
 * 이미 보여 준 배치(저장해 둔 추천을 불러온 것 포함)를 기억해 두고, 다음 계산에 "이것들은 빼고,
 * 난수 씨앗은 새로" 라고 알려 준다. 실제 학급과 체험 모드가 같은 길을 쓴다.
 */
import { groupingSignature } from './group-balance.js';
import { memberNumbersOfCard } from '../teacher-relationships/group-compatibility-badges.js';

const HISTORY_LIMIT = 6; // 최근에 보여 준 배치 몇 개까지 피할지
const shown = [];

function remember(signature) {
  if (!signature) return;
  const at = shown.indexOf(signature);
  if (at !== -1) shown.splice(at, 1);
  shown.unshift(signature);
  shown.length = Math.min(shown.length, HISTORY_LIMIT);
}

// 화면의 모둠 카드에서 지금 보이는 배치의 지문을 읽는다. 카드가 없으면 ''.
export function displayedGroupingSignature(container) {
  if (!container) return '';
  const groups = [...container.querySelectorAll('.group-card')].map(memberNumbersOfCard).filter((ids) => ids.length > 0);
  return groupingSignature(groups);
}

// 모둠 카드가 그려질 때마다 그 배치를 기억한다. 반환값은 정리 함수.
export function watchDisplayedGroupings(container) {
  if (!container || typeof MutationObserver === 'undefined') return () => {};
  const run = () => remember(displayedGroupingSignature(container));
  const observer = new MutationObserver(run);
  observer.observe(container, { childList: true, subtree: true });
  run();
  return () => observer.disconnect();
}

// 다음 배치 계산에 넘길 값: 새 난수 씨앗과, 피해야 할(이미 보여 준) 배치들.
export function nextGroupingVariation(container = globalThis.document?.getElementById('group-guide-content')) {
  remember(displayedGroupingSignature(container));
  return { seed: Math.floor(Math.random() * 0xffffffff) + 1, exclude: [...shown] };
}

export function forgetShownGroupings() {
  shown.length = 0;
}
