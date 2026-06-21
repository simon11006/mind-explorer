import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SctModuleShell } from '../../src/ui/sct-module/SctModuleShell.jsx';

describe('SctModuleShell', () => {
  it('renders the four module-content screens with required IDs', () => {
    const html = renderToStaticMarkup(React.createElement(SctModuleShell));
    expect(html).toContain('id="sct-intro"');
    expect(html).toContain('id="sct-question"');
    expect(html).toContain('id="sct-complete"');
    expect(html).toContain('id="sct-result"');
  });

  it('renders classic-script hook IDs used by sct-module.js', () => {
    const html = renderToStaticMarkup(React.createElement(SctModuleShell));
    expect(html).toContain('id="start-sct"');
    expect(html).toContain('id="sct-progress-bar"');
    expect(html).toContain('id="sct-progress-percent"');
    expect(html).toContain('id="current-question"');
    expect(html).toContain('id="total-questions"');
    expect(html).toContain('id="sct-question-text"');
    expect(html).toContain('id="sct-answer"');
    expect(html).toContain('id="prev-question"');
    expect(html).toContain('id="next-question"');
    expect(html).toContain('id="sct-question-back-btn"');
    expect(html).toContain('id="show-sct-result"');
  });

  it('leaves #sct-result empty for dynamic rendering', () => {
    const html = renderToStaticMarkup(React.createElement(SctModuleShell));
    const match = html.match(/<div id="sct-result"[^>]*><\/div>/);
    expect(match).not.toBeNull();
  });
});
