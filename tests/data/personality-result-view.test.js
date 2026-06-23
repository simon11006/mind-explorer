import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PersonalityResultView } from '../../src/ui/personality-result/PersonalityResultView.jsx';

describe('PersonalityResultView', () => {
  it('renders the classic generated result markup inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(PersonalityResultView, {
      html: '<section class="personality-result-wrapper"><textarea id="reflection-text"></textarea><button onclick="retakePersonalityTest()">again</button></section>',
    }));

    expect(html).toContain('class="personality-result-react"');
    expect(html).toContain('class="personality-result-wrapper"');
    expect(html).toContain('id="reflection-text"');
    expect(html).toContain('onclick="retakePersonalityTest()"');
  });
});

