import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SctResultView } from '../../src/ui/sct-result/SctResultView.jsx';

const sampleRegions = [
  { key: 'family', icon: '🏠', name: '우리 가족', statusIcon: '😊', statusText: '잘하고 있어요!' },
  { key: 'social', icon: '🤝', name: '친구들', statusIcon: '😐', statusText: '괜찮아요' },
];

const sampleJournal = [
  { key: 'family', icon: '🏠', name: '우리 가족', description: '가족 설명', content: '가족 분석 내용', isTreasure: true },
  { key: 'social', icon: '🤝', name: '친구들', description: '친구 설명', content: '친구 분석 내용', isTreasure: false },
];

describe('SctResultView', () => {
  it('renders all DOM IDs the classic post-render listeners depend on', () => {
    const html = renderToStaticMarkup(React.createElement(SctResultView, {
      regions: sampleRegions, journalEntries: sampleJournal,
    }));
    expect(html).toContain('id="sct-reanalyze-btn"');
    expect(html).toContain('id="sct-reflection-section"');
    expect(html).toContain('id="sct-reflection-surprised"');
    expect(html).toContain('id="sct-reflection-discovery"');
    expect(html).toContain('id="sct-reflection-strengths"');
    expect(html).toContain('id="save-sct-reflection"');
    expect(html).toContain('id="journal-family"');
    expect(html).toContain('id="journal-social"');
  });

  it('renders map-region divs with data-region matching journal entry ids', () => {
    const html = renderToStaticMarkup(React.createElement(SctResultView, {
      regions: sampleRegions, journalEntries: sampleJournal,
    }));
    expect(html).toContain('data-region="family"');
    expect(html).toContain('data-region="social"');
  });

  it('marks the journal entry as treasure-styled when isTreasure is true', () => {
    const html = renderToStaticMarkup(React.createElement(SctResultView, {
      regions: sampleRegions, journalEntries: sampleJournal,
    }));
    expect(html).toContain('journal-entry journal-treasure');
  });

  it('renders strengths and suggestions lists', () => {
    const html = renderToStaticMarkup(React.createElement(SctResultView, {
      strengths: ['포기하지 않는 의지'],
      suggestions: ['가족과 추억 만들기'],
    }));
    expect(html).toContain('포기하지 않는 의지');
    expect(html).toContain('가족과 추억 만들기');
  });

  it('sets the data-test-id attribute from the testId prop', () => {
    const html = renderToStaticMarkup(React.createElement(SctResultView, { testId: 'abc123' }));
    expect(html).toContain('data-test-id="abc123"');
  });
});
