import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PersonalityModuleShell } from '../../src/ui/personality-module/PersonalityModuleShell.jsx';

describe('PersonalityModuleShell', () => {
  it('renders the four module-content screens with required IDs', () => {
    // 주의: #personality-module 자체는 index.html의 정적 마운트 컨테이너이며
    // 이 컴포넌트는 그 "안쪽 내용"만 그린다(컨테이너 id를 다시 선언하지 않음).
    const html = renderToStaticMarkup(React.createElement(PersonalityModuleShell));
    expect(html).toContain('id="personality-intro"');
    expect(html).toContain('id="personality-question"');
    expect(html).toContain('id="personality-complete"');
    expect(html).toContain('id="personality-result"');
  });

  it('renders classic-script hook IDs used by personality-module.js', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalityModuleShell));
    expect(html).toContain('id="start-personality-test"');
    expect(html).toContain('id="personality-progress-bar"');
    expect(html).toContain('id="personality-progress-percent"');
    expect(html).toContain('id="current-personality-question"');
    expect(html).toContain('id="total-personality-questions"');
    expect(html).toContain('id="personality-question-text"');
    expect(html).toContain('id="prev-personality-question"');
    expect(html).toContain('id="next-personality-question"');
    expect(html).toContain('id="personality-question-back-btn"');
    expect(html).toContain('id="show-personality-result"');
  });

  it('renders 5 Likert response options in both intro guide and question screen', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalityModuleShell));
    for (let i = 1; i <= 5; i++) {
      expect(html).toContain(`data-i18n="personality.responseOptions.${i}"`);
    }
    const optionButtonMatches = html.match(/data-value="\d"/g) || [];
    expect(optionButtonMatches).toHaveLength(5);
  });

  it('leaves #personality-result empty for dynamic rendering', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalityModuleShell));
    const match = html.match(/<div id="personality-result"[^>]*><\/div>/);
    expect(match).not.toBeNull();
  });
});
