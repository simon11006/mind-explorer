// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { computeGroupCompatibility, compatibilityLevel, describeCompatibility, personalityPairScore } from '../../src/data/group-compatibility.js';
import { decorateGroupCards, memberNumbersOfCard, watchGroupCompatibility } from '../../src/ui/teacher-relationships/group-compatibility-badges.js';

const link = (source, target, type = 'play') => ({ source, target, type });

describe('모둠 궁합 점수', () => {
  it('모두가 서로 고른 모둠은 100점', () => {
    const links = [link(1, 2), link(2, 1), link(1, 3), link(3, 1), link(2, 3), link(3, 2)];
    expect(computeGroupCompatibility([1, 2, 3], links)).toMatchObject({ score: 100, mutual: 3, totalPairs: 3 });
  });

  it('서로 고르지 않은 학생끼리는 50점(관계가 없을 뿐 나쁜 건 아니다)', () => {
    expect(computeGroupCompatibility([1, 2, 3, 4], []).score).toBe(50);
  });

  it("한 명이라도 '같이 놀고 싶지 않은 친구'로 고른 짝은 0점으로 친다 — 좋은 선택이 함께 있어도", () => {
    const links = [link(1, 2), link(2, 1, 'avoid')];
    expect(computeGroupCompatibility([1, 2], links)).toMatchObject({ score: 0, avoid: 1, mutual: 0 });
  });

  it('한쪽만 고른 짝은 75점, 여러 영역에서 거듭 골라도 한 짝으로 센다', () => {
    const links = [link(1, 2, 'play'), link(1, 2, 'study'), link(1, 2, 'trust')];
    expect(computeGroupCompatibility([1, 2], links)).toMatchObject({ score: 75, oneWay: 1 });
  });

  it('모둠 밖 학생과의 선택은 세지 않고, 번호가 문자열이어도 같게 본다', () => {
    const links = [link('1', '2'), link(2, 1), link(1, 9), link(9, 2, 'avoid')];
    expect(computeGroupCompatibility([1, '2'], links).score).toBe(100);
  });

  it('섞인 모둠: 서로 2쌍 + 한쪽 2쌍 + 없음 1쌍 + 회피 1쌍 = 67점', () => {
    const links = [link(1, 2), link(2, 1), link(3, 4), link(4, 3), link(1, 3), link(2, 4), link(1, 4, 'avoid')];
    expect(computeGroupCompatibility([1, 2, 3, 4], links)).toMatchObject({ score: 67, mutual: 2, oneWay: 2, none: 1, avoid: 1 });
  });

  it('학생이 한 명 이하면 점수가 없다', () => {
    expect(computeGroupCompatibility([1], []).score).toBeNull();
    expect(compatibilityLevel(null)).toBe('unknown');
  });

  it('점수대와 근거 문장', () => {
    expect([90, 70, 55, 30].map(compatibilityLevel)).toEqual(['high', 'good', 'fair', 'low']);
    const links = [link(1, 2), link(2, 1), link(3, 4), link(4, 3), link(1, 3), link(2, 4), link(1, 4, 'avoid')];
    expect(describeCompatibility(computeGroupCompatibility([1, 2, 3, 4], links)))
      .toBe('관계 67점(서로 고른 짝 2쌍 · 한쪽만 고른 짝 2쌍 · 같이 놀고 싶지 않다고 한 짝 1쌍) + 성격 궁합은 성격돋보기 결과가 없어 빼고 계산 — 모둠 안 6쌍 기준');
  });
});

describe('성격 궁합을 합친 점수(관계 60% + 성격 40%)', () => {
  const P = (extraversion, agreeableness, conscientiousness, neuroticism, openness) => ({ extraversion, agreeableness, conscientiousness, neuroticism, openness });
  const kindCalm = P(3, 5, 4, 1, 4); // 다정하고 차분함
  const prickly = P(3, 1, 4, 5, 4); // 다정함 낮고 예민함

  it('두 사람 성격 궁합: 다정하고 차분한 짝이 높고, 예민하고 덜 다정한 짝이 낮다', () => {
    const good = personalityPairScore(kindCalm, kindCalm);
    const bad = personalityPairScore(prickly, prickly);
    expect(good).toBeGreaterThan(0.9);
    expect(bad).toBeLessThan(0.55);
    expect(personalityPairScore(kindCalm, null)).toBeNull();
    expect(personalityPairScore({ extraversion: 3 }, kindCalm)).toBeNull(); // 5요인이 다 있어야 한다
  });

  it('활발한 학생과 차분한 학생의 짝이, 둘 다 아주 활발한 짝보다 잘 맞는다(말할 기회가 고르게)', () => {
    const loud = P(5, 3, 3, 3, 3);
    const quiet = P(1, 3, 3, 3, 3);
    expect(personalityPairScore(loud, quiet)).toBeGreaterThan(personalityPairScore(loud, loud));
  });

  it('같은 관계라도 성격이 잘 맞는 모둠의 점수가 더 높다', () => {
    const links = [link(1, 2), link(2, 1)];
    const good = computeGroupCompatibility([1, 2], links, { 1: kindCalm, 2: kindCalm });
    const bad = computeGroupCompatibility([1, 2], links, { 1: prickly, 2: prickly });
    expect(good.relationshipScore).toBe(100);
    expect(bad.relationshipScore).toBe(100);
    expect(good.score).toBeGreaterThan(bad.score);
    expect(good.score).toBe(Math.round(60 + 0.4 * good.personalityScore));
  });

  it("'같이 놀고 싶지 않은 짝'은 성격이 잘 맞아도 0점", () => {
    const result = computeGroupCompatibility([1, 2], [link(1, 2, 'avoid')], { 1: kindCalm, 2: kindCalm });
    expect(result.score).toBe(0);
  });

  it('성격돋보기 결과가 없는 학생이 낀 짝은 관계만으로 계산한다', () => {
    const links = [link(1, 2), link(2, 1)];
    const partial = computeGroupCompatibility([1, 2, 3], links, { 1: kindCalm, 2: kindCalm });
    expect(partial.personalityPairs).toBe(1); // 1-2 짝만 성격 점수가 있다
    expect(describeCompatibility(partial)).toContain('결과가 있는 1쌍 기준');
    const none = computeGroupCompatibility([1, 2], links, {});
    expect(none.score).toBe(100);
    expect(none.personalityScore).toBeNull();
  });
});

describe('모둠 카드에 궁합 배지 붙이기', () => {
  const cardHtml = (name, members) => `
    <div class="group-card">
      <div class="group-title">${name}<span class="balance-score">AI 구성</span></div>
      <div class="group-members">
        ${members.map(([n, who]) => `<div class="member-item"><span class="member-name">
          ${n}번 ${who} <span class="gender-badge">남</span></span></div>`).join('')}
      </div>
    </div>`;

  function makeContainer() {
    const el = document.createElement('div');
    el.innerHTML = cardHtml('1모둠', [[11, '이유준'], [12, '이윤우']]) + cardHtml('2모둠', [[3, '김유정'], [4, '김현비']]);
    return el;
  }

  it('카드에 적힌 학생 번호를 읽는다', () => {
    expect(memberNumbersOfCard(makeContainer().querySelector('.group-card'))).toEqual([11, 12]);
  });

  it('모둠명 바로 옆(구성 방식 배지 앞)에 "궁합 N점"을 붙이고 근거를 툴팁으로 단다', () => {
    const el = makeContainer();
    decorateGroupCards(el, [link(11, 12), link(12, 11), link(3, 4, 'avoid')]);
    const [first, second] = el.querySelectorAll('.group-title');
    const badge = first.querySelector('.group-compat-badge');
    expect(badge.textContent).toBe('궁합 100점');
    expect(badge.nextElementSibling.className).toBe('balance-score');
    expect(badge.title).toContain('서로 고른 짝 1쌍');
    expect(badge.title).toContain('관계 100점');
    expect(second.querySelector('.group-compat-badge').textContent).toBe('궁합 0점');
    expect(second.querySelector('.group-compat-badge').className).toContain('--low');
  });

  it('다시 불러도 배지는 하나이고, 교우관계 자료가 아직 없으면 붙이지 않는다', () => {
    const el = makeContainer();
    expect(decorateGroupCards(el, null)).toBe(0);
    decorateGroupCards(el, []);
    expect(decorateGroupCards(el, [])).toBe(0); // 값이 같으면 건드리지 않는다
    expect(el.querySelectorAll('.group-compat-badge')).toHaveLength(2);
  });

  it('성격돋보기 점수를 불러오면 배지를 성격 궁합까지 합친 점수로 다시 계산한다', async () => {
    const el = makeContainer();
    document.body.appendChild(el);
    const scores = { extraversion: 3, agreeableness: 5, conscientiousness: 4, neuroticism: 1, openness: 4 };
    const stop = watchGroupCompatibility(el, () => [link(11, 12)], async () => ({ 11: scores, 12: scores }));
    expect(el.querySelector('.group-compat-badge').textContent).toBe('궁합 75점'); // 아직 관계만
    await new Promise((resolve) => setTimeout(resolve, 0));
    const badge = el.querySelector('.group-compat-badge');
    expect(badge.textContent).not.toBe('궁합 75점');
    expect(badge.title).toMatch(/관계 75점.*성격 [0-9]+점/);
    stop();
    el.remove();
  });

  it('저장된 추천을 나중에 불러와도(카드가 뒤늦게 생겨도) 배지가 붙는다', async () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const stop = watchGroupCompatibility(el, () => [link(11, 12)]);
    el.innerHTML = cardHtml('1모둠', [[11, '이유준'], [12, '이윤우']]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector('.group-compat-badge').textContent).toBe('궁합 75점');
    stop();
    el.remove();
  });
});
