// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { testCollections } from '../../src/data/collections.js';
import { renderModuleCardsHTML } from '../../src/ui/module-cards.js';
import { StudentDashboardShell } from '../../src/ui/student-shell/StudentDashboardShell.jsx';

function normalize(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '') // 주석 제거
    .replace(/>\s+</g, '><')          // 태그 사이 공백 제거
    .replace(/\s+/g, ' ')             // 연속 공백 축약
    .trim();
}

describe('학생 대시보드 React shell ↔ 레지스트리 카드 계약', () => {
  it('React shell이 modules-grid 마운트 지점을 제공한다', () => {
    const shell = renderToStaticMarkup(React.createElement(StudentDashboardShell));

    expect(shell).toMatch(/class="modules-grid(?:\s[^"]*)?"/);
    expect(shell).toContain('id="student-dashboard-logout-btn"');
  });

  it('renderModuleCardsHTML 출력이 모든 검사 레지스트리 카드를 포함한다', () => {
    const generated = normalize(renderModuleCardsHTML(testCollections));

    for (const item of testCollections) {
      expect(generated).toContain(`data-module="${item.id}"`);
    }
  });
});
