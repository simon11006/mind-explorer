import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// TestHistorySkeleton -> KfdHistoryCard.jsx는 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import한다. 이 테스트는 node 환경(window 없음)이라 실제 app-classic.js를
// 로드하면 top-level window.* 대입에서 즉시 터진다 — legacy-globals.test.js와 동일한
// 패턴으로 모킹한다.
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentUser: null },
}));

import { TestHistorySkeleton } from '../../src/ui/test-history-skeleton/TestHistorySkeleton.jsx';

describe('TestHistorySkeleton', () => {
  it('renders all DOM IDs the classic loadTestHistory() fills', () => {
    const html = renderToStaticMarkup(React.createElement(TestHistorySkeleton));
    expect(html).toContain('id="sct-total-count"');
    expect(html).toContain('id="htp-total-count"');
    expect(html).toContain('id="pitr-total-count"');
    expect(html).toContain('id="kfd-total-count"');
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
