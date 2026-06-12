import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { testCollections } from '../../src/data/collections.js';
import { renderModuleCardsHTML } from '../../src/ui/module-cards.js';

/*
 * 레지스트리 생성 카드 ↔ index.html 정적 카드 "동등성" 테스트.
 * 주석/공백 차이를 제거(정규화)하면 두 마크업이 완전히 같아야 한다.
 * → 런타임에 정적 카드를 생성 카드로 교체해도 DOM 구조가 1:1 동일함을 보장.
 */

function normalize(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '') // 주석 제거
    .replace(/>\s+</g, '><')          // 태그 사이 공백 제거
    .replace(/\s+/g, ' ')             // 연속 공백 축약
    .trim();
}

describe('레지스트리 생성 카드 ↔ 정적 마크업 동등성', () => {
  it('renderModuleCardsHTML 출력이 index.html의 modules-grid 내용과 동등하다', () => {
    const html = readFileSync('index.html', 'utf8');
    const m = html.match(/<div class="modules-grid">([\s\S]*?)\n {16}<\/div>/);
    expect(m, 'modules-grid 추출').toBeTruthy();
    const staticCards = normalize(m[1]);
    const generated = normalize(renderModuleCardsHTML(testCollections));
    expect(generated).toBe(staticCards);
  });
});
