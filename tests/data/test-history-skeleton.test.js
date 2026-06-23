import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestHistorySkeleton } from '../../src/ui/test-history-skeleton/TestHistorySkeleton.jsx';

describe('TestHistorySkeleton', () => {
  it('renders all DOM IDs the classic loadTestHistory() fills', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySkeleton));
    expect(html).toContain('id="sct-total-count"');
    expect(html).toContain('id="htp-total-count"');
    expect(html).toContain('id="personality-total-count"');
    expect(html).toContain('id="relationship-total-count"');
    expect(html).toContain('id="sct-history"');
    expect(html).toContain('id="htp-history"');
    expect(html).toContain('id="personality-history"');
    expect(html).toContain('id="relationship-history"');
  });

  it('renders the outer wrapper class used by the hasContent guard', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySkeleton));
    expect(html).toContain('two-column-test-history-container');
  });

  it('uses provided i18n labels', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySkeleton, {
      myTestRecordsLabel: 'My Test Records',
      sct: { summaryTitle: 'SCT', loading: 'Loading SCT...' },
    }));
    expect(html).toContain('My Test Records');
    expect(html).toContain('SCT');
    expect(html).toContain('Loading SCT...');
  });
});
