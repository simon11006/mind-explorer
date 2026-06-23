import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelationshipResultView } from '../../src/ui/relationship-result/RelationshipResultView.jsx';

describe('RelationshipResultView', () => {
  it('renders the classic generated relationship result markup inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(RelationshipResultView, {
      html: '<section class="relationship-result-container"><button id="relationship-result-back"></button><div id="personality-participation-section"></div></section>',
    }));

    expect(html).toContain('class="relationship-result-react"');
    expect(html).toContain('class="relationship-result-container"');
    expect(html).toContain('id="relationship-result-back"');
    expect(html).toContain('id="personality-participation-section"');
  });
});

