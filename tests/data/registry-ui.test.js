import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { testCollections } from '../../src/data/collections.js';
import { renderModuleCardsHTML } from '../../src/ui/module-cards.js';

/*
 * 레지스트리 ↔ 학생 대시보드 카드 일관성 테스트.
 * 학생 대시보드는 React shell + registry 렌더러가 소유한다. 새 검사를 추가할 땐
 * 레지스트리 항목 + 생성 카드 + 화면이 함께 추가됐는지 검증한다.
 */

const html = readFileSync('index.html', 'utf8');

// registry 렌더러가 만든 카드들 파싱: data-module, 아이콘, i18n 키
function parseCards() {
  const cards = [];
  const cardsHtml = renderModuleCardsHTML(testCollections);
  const re = /<div class="module-card" data-module="([a-z]+)">\s*<div class="module-icon">([^<]+)<\/div>\s*<h2 data-i18n="([^"]+)">/g;
  for (const m of cardsHtml.matchAll(re)) {
    cards.push({ module: m[1], icon: m[2], i18nTitle: m[3] });
  }
  return cards;
}

describe('검사 레지스트리 ↔ index.html 일관성', () => {
  const cards = parseCards();

  it('대시보드 카드 8개가 파싱된다 (감정·SCT·HTP·PITR·KFD·고민·성격·교우)', () => {
    expect(cards.length).toBe(8);
  });

  it('레지스트리 순서/id가 카드 순서/data-module과 정확히 일치한다', () => {
    expect(testCollections.map(c => c.id)).toEqual(cards.map(c => c.module));
  });

  it('레지스트리 ui.icon이 각 카드 아이콘과 일치한다', () => {
    for (let i = 0; i < cards.length; i++) {
      expect(testCollections[i].ui.icon, testCollections[i].id).toBe(cards[i].icon);
    }
  });

  it('레지스트리 ui.i18nKey가 카드 제목 data-i18n 접두사와 일치한다 (relationship→friendship 불일치 포함)', () => {
    for (let i = 0; i < cards.length; i++) {
      expect(`modules.${testCollections[i].ui.i18nKey}.title`, testCollections[i].id).toBe(cards[i].i18nTitle);
    }
  });

  it('각 검사의 모듈 화면(div id="[id]-module")이 index.html에 존재한다', () => {
    for (const c of testCollections) {
      expect(html.includes(`id="${c.ui.screenId}"`), c.id).toBe(true);
      expect(c.ui.screenId).toBe(`${c.id}-module`);
    }
  });
});
