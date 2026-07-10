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
  // 2026-07-10 홈 v3: 검사류는 선생님 미션으로만 진행 — 활동 카드 그리드는 홈에서 제거됐다.
  // shell은 미션 체크리스트와 필수 버튼만 제공하고, modules-grid는 렌더하지 않는다.
  it('React shell이 미션 체크리스트를 제공한다(modules-grid 없음)', () => {
    const shell = renderToStaticMarkup(React.createElement(StudentDashboardShell));

    expect(shell).toContain('sh-mission-list');
    expect(shell).toContain('id="student-dashboard-logout-btn"');
    expect(shell).not.toContain('class="modules-grid"');
  });

  it('renderModuleCardsHTML 출력이 모든 검사 레지스트리 카드를 포함한다', () => {
    const generated = normalize(renderModuleCardsHTML(testCollections));

    for (const item of testCollections) {
      expect(generated).toContain(`data-module="${item.id}"`);
    }
  });
});
