import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorryGeneratedView } from '../../src/ui/worry-generated/WorryGeneratedView.jsx';

describe('WorryGeneratedView', () => {
  it('renders the classic generated worry write markup inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(WorryGeneratedView, {
      html: '<form id="worry-form"><input id="post-title"><button id="cancel-write"></button></form>',
    }));

    expect(html).toContain('class="worry-generated-react"');
    expect(html).toContain('id="worry-form"');
    expect(html).toContain('id="post-title"');
    expect(html).toContain('id="cancel-write"');
  });

  it('renders the classic generated worry detail markup inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(WorryGeneratedView, {
      html: '<section class="post-view-container"><button id="back-to-list"></button><div id="comments"></div></section>',
    }));

    expect(html).toContain('class="post-view-container"');
    expect(html).toContain('id="back-to-list"');
    expect(html).toContain('id="comments"');
  });
});

