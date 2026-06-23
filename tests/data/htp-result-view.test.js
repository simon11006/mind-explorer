import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HtpResultView } from '../../src/ui/htp-result/HtpResultView.jsx';

describe('HtpResultView', () => {
  it('renders the classic generated HTP result markup inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(HtpResultView, {
      html: '<section class="htp-student-result-new"><button id="htp-reanalyze-btn"></button><textarea id="htp-reflection-surprised"></textarea></section>',
    }));

    expect(html).toContain('class="htp-result-react"');
    expect(html).toContain('class="htp-student-result-new"');
    expect(html).toContain('id="htp-reanalyze-btn"');
    expect(html).toContain('id="htp-reflection-surprised"');
  });
});

