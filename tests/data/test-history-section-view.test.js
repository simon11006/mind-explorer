import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestHistorySectionView } from '../../src/ui/test-history-section/TestHistorySectionView.jsx';

describe('TestHistorySectionView', () => {
  it('renders a generated test-history card section inside a React island', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySectionView, {
      html: '<section class="column-test-records-container"><button class="test-card-btn" data-test-type="sct"></button></section>',
    }));

    expect(html).toContain('class="test-history-section-react"');
    expect(html).toContain('class="column-test-records-container"');
    expect(html).toContain('class="test-card-btn"');
    expect(html).toContain('data-test-type="sct"');
  });

  it('renders generated empty and error states without changing their markup', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySectionView, {
      html: '<div class="no-test-message"><p>empty</p></div><div class="error-simple"><button onclick="loadTestHistory()"></button></div>',
    }));

    expect(html).toContain('class="no-test-message"');
    expect(html).toContain('class="error-simple"');
    expect(html).toContain('onclick="loadTestHistory()"');
  });
});

