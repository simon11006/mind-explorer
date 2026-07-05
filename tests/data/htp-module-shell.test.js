import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HtpModuleShell } from '../../src/ui/htp-module/HtpModuleShell.jsx';

describe('HtpModuleShell', () => {
  it('renders the five module-content screens with required IDs', () => {
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    expect(html).toContain('id="htp-intro"');
    expect(html).toContain('id="htp-drawing"');
    expect(html).toContain('id="htp-questions"');
    expect(html).toContain('id="htp-complete"');
    expect(html).toContain('id="htp-result"');
  });

  it('renders classic-script hook IDs used by htp-module.js', () => {
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    [
      'start-htp', 'htp-drawing-title', 'htp-drawing-instruction',
      'draw-option', 'upload-option', 'drawing-area', 'pen-tool', 'eraser-tool', 'clear-canvas',
      'brush-size', 'size-display', 'htp-canvas', 'upload-area', 'file-upload', 'file-select-btn',
      'htp-prev-step-drawing-btn', 'submit-drawing', 'htp-drawing-back-btn',
      'htp-question-title', 'htp-questions-container', 'htp-prev-step-questions-btn',
      'submit-htp-answers', 'htp-questions-back-btn',
    ].forEach((id) => {
      expect(html, id).toContain(`id="${id}"`);
    });
  });

  it('preserves the original multiple-selection-allowed quirk on file-upload', () => {
    // 원본 정적 마크업은 multiple="false"였지만 HTML 불리언 속성 특성상 "존재=true"라
    // 실제로는 항상 다중 선택이 허용됐다. 진짜 동작과 일치하는 multiple(true)로 명시해
    // 동일하게 다중 선택 허용 상태를 유지하면서 React의 boolean-attribute 콘솔 경고도 제거.
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    expect(html).toMatch(/id="file-upload"[^>]*multiple=""/);
  });

  it('leaves #htp-result empty for dynamic rendering', () => {
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    expect(html.match(/<div id="htp-result"[^>]*><\/div>/)).not.toBeNull();
  });

  it('leaves #htp-complete empty — customizeHtpCompleteScreen() always overwrites it before showing', () => {
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    expect(html.match(/<div id="htp-complete"[^>]*><\/div>/)).not.toBeNull();
  });

  it('renders htp-intro visible and the other four screens hidden by default', () => {
    const html = renderToStaticMarkup(React.createElement(HtpModuleShell));
    expect(html).toMatch(/id="htp-intro" class="module-content"/);
    expect(html).toMatch(/id="htp-drawing" class="module-content hidden"/);
    expect(html).toMatch(/id="htp-questions" class="module-content hidden"/);
    expect(html).toMatch(/id="htp-complete" class="module-content hidden"/);
    expect(html).toMatch(/id="htp-result" class="module-content hidden"/);
  });
});
