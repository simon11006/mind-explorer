import { describe, expect, it } from 'vitest';
import React from 'react';
import { PersonalityResultView } from '../../src/ui/personality-result/PersonalityResultView.jsx';
import { HtpResultView } from '../../src/ui/htp-result/HtpResultView.jsx';
import { RelationshipResultView } from '../../src/ui/relationship-result/RelationshipResultView.jsx';
import { WorryGeneratedView } from '../../src/ui/worry-generated/WorryGeneratedView.jsx';
import { TestHistorySectionView } from '../../src/ui/test-history-section/TestHistorySectionView.jsx';

describe('PersonalityResultView', () => {
  it('renders div with personality-result-react class', () => {
    const tree = PersonalityResultView({});
    expect(tree.type).toBe('div');
    expect(tree.props.className).toBe('personality-result-react');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = PersonalityResultView({ html: '<p>결과</p>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<p>결과</p>');
  });

  it('defaults to empty html', () => {
    const tree = PersonalityResultView({});
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('');
  });
});

describe('HtpResultView', () => {
  it('renders div with htp-result-react class', () => {
    const tree = HtpResultView({});
    expect(tree.props.className).toBe('htp-result-react');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = HtpResultView({ html: '<section>HTP</section>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<section>HTP</section>');
  });
});

describe('RelationshipResultView', () => {
  it('renders div with relationship-result-react class', () => {
    const tree = RelationshipResultView({});
    expect(tree.props.className).toBe('relationship-result-react');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = RelationshipResultView({ html: '<div>교우관계</div>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<div>교우관계</div>');
  });
});

describe('WorryGeneratedView', () => {
  it('renders div with worry-generated-react class', () => {
    const tree = WorryGeneratedView({});
    expect(tree.props.className).toBe('worry-generated-react');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = WorryGeneratedView({ html: '<article>고민</article>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<article>고민</article>');
  });
});

describe('TestHistorySectionView', () => {
  it('renders div with test-history-section-react class', () => {
    const tree = TestHistorySectionView({});
    expect(tree.props.className).toBe('test-history-section-react');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = TestHistorySectionView({ html: '<ul>기록목록</ul>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<ul>기록목록</ul>');
  });

  it('defaults to empty html', () => {
    const tree = TestHistorySectionView({});
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('');
  });
});
