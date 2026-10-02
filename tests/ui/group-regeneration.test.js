// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  displayedGroupingSignature, watchDisplayedGroupings, nextGroupingVariation, forgetShownGroupings,
} from '../../src/ui/teacher-relationship/group-regeneration.js';
import { groupingSignature } from '../../src/ui/teacher-relationship/group-balance.js';

// '모둠 생성'을 다시 누르면 이미 보여 준 배치(저장해 둔 추천 포함)와 다른 배치를 만들어야 한다.
// 그러려면 화면에 보였던 배치를 기억해 다음 계산에 "이건 빼고"라고 알려 줘야 한다.

const cards = (groups) => groups.map((members, i) => `
  <div class="group-card">
    <div class="group-title">${i + 1}모둠</div>
    <div class="group-members">
      ${members.map((n) => `<div class="member-item"><span class="member-name">${n}번 학생${n} <span class="gender-badge">남</span></span></div>`).join('')}
    </div>
  </div>`).join('');

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('보여 준 모둠 배치 기억하기', () => {
  let container;
  beforeEach(() => {
    forgetShownGroupings();
    document.body.innerHTML = '<div id="group-guide-content"></div>';
    container = document.getElementById('group-guide-content');
  });

  it('화면의 모둠 카드에서 배치를 읽는다(카드가 없으면 빈 값)', () => {
    expect(displayedGroupingSignature(container)).toBe('');
    container.innerHTML = cards([[1, 2, 3], [4, 5, 6]]);
    expect(displayedGroupingSignature(container)).toBe(groupingSignature([[1, 2, 3], [4, 5, 6]]));
  });

  it('지금 화면에 보이는 배치(저장된 추천을 불러온 것 포함)는 다음 계산에서 뺀다', () => {
    container.innerHTML = cards([[1, 2, 3], [4, 5, 6]]);
    const { seed, exclude } = nextGroupingVariation();
    expect(Number.isInteger(seed) && seed > 0).toBe(true);
    expect(exclude).toEqual([groupingSignature([[1, 2, 3], [4, 5, 6]])]);
  });

  it('생성 중 화면이 로딩 표시로 바뀌어도, 앞서 보여 준 배치들을 기억한다(최근 6개)', async () => {
    const stop = watchDisplayedGroupings(container);
    const shownGroupings = [];
    for (let k = 0; k < 8; k += 1) {
      const groups = [[1, 2, 10 + k], [4, 5, 20 + k]];
      shownGroupings.push(groupingSignature(groups));
      container.innerHTML = cards(groups);
      await tick();
      container.innerHTML = '<div class="loading">AI가 모둠을 구성하고 있습니다…</div>';
      await tick();
    }
    const { exclude } = nextGroupingVariation();
    expect(exclude).toEqual(shownGroupings.slice(-6).reverse());
    stop();
  });

  it('매번 다른 씨앗을 준다', () => {
    const seeds = new Set(Array.from({ length: 20 }, () => nextGroupingVariation().seed));
    expect(seeds.size).toBeGreaterThan(15);
  });
});
