// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { RelationshipDetailReport } from '../../src/ui/teacher-relationship/RelationshipDetailReport.jsx';

afterEach(cleanup);

const STUDENT = { school: '한빛초', grade: 4, class: 1, number: 1, name: '권하진' };

const FACTS = {
  styleKey: 'creative_leader',
  selectionsByCategory: { '신뢰': ['장이수'], '놀이': ['이유준', '장이수', '이예준'] },
  avoid: [{ friend: '윤승유', reason: '자주 다퉈요' }],
  incoming: [
    { fromName: '장이수', category: '신뢰' },
    { fromName: '장이수', category: '놀이' },
    { fromName: '윤하', category: '학업' },
  ],
  incomingAvoid: [{ fromName: '백인영' }],
};

const REPORT = {
  headline: '창의적 리더형 학생입니다',
  sections: [
    { title: '관계 양상', body: '다양한 친구들과 교류합니다.' },
    { title: '강점', body: '리더십이 뛰어납니다.' },
  ],
};

describe('RelationshipDetailReport', () => {
  it('renders Korean category tags, not raw English keys', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.textContent).toContain('신뢰');
    expect(container.textContent).toContain('놀이');
    expect(container.textContent).not.toMatch(/\btrust\b|\bplay\b|\bstudy\b/);
  });

  it('groups repeated incoming selections into one row per student', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    const rows = container.querySelectorAll('.rtr-grouped-row');
    expect(rows.length).toBe(2);
    const jangIsuRow = Array.from(rows).find((r) => r.textContent.includes('장이수'));
    expect(jangIsuRow.textContent).toContain('2회 선택');
  });

  it('collapses repeated same-category selections into a single tag with a ×N count', () => {
    const factsWithDuplicateCategory = {
      ...FACTS,
      incoming: [
        { fromName: '이효준', category: '리더십' },
        { fromName: '이효준', category: '리더십' },
        { fromName: '이효준', category: '리더십' },
      ],
    };
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={factsWithDuplicateCategory} report={REPORT} />);
    const row = Array.from(container.querySelectorAll('.rtr-grouped-row')).find((r) => r.textContent.includes('이효준'));
    const tags = row.querySelectorAll('.rtr-tag');
    expect(tags.length).toBe(1);
    expect(tags[0].textContent).toBe('리더십 ×3');
  });

  it('renders the headline banner when report.headline is present', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.rtr-headline').textContent).toContain('창의적 리더형');
  });

  it('renders AI-generated sections with title and body', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.textContent).toContain('관계 양상');
    expect(container.textContent).toContain('다양한 친구들과 교류합니다.');
  });

  it('always renders the disclaimer footer', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.rtr-report-disclaimer')).toBeTruthy();
  });

  it('renders a save-failure warning only when saveFailed is true', () => {
    const { container: withWarning } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} saveFailed />);
    expect(withWarning.querySelector('.rtr-save-warning')).toBeTruthy();
    cleanup();
    const { container: withoutWarning } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(withoutWarning.querySelector('.rtr-save-warning')).toBeNull();
  });

  it('calls onClose when the 목록으로 button is clicked', () => {
    const onClose = vi.fn();
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} onClose={onClose} />);
    const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent.includes('목록으로'));
    fireEvent.click(btn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('places the 목록으로 button inside the report header', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.mxr-head .rtr-back-button')).toBeTruthy();
  });

  it('does not render a modal backdrop (full-page layout, not a modal)', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.modal-backdrop')).toBeNull();
    expect(container.querySelector('.rtr-report-page')).toBeTruthy();
  });

  it('wraps the report body in an outer card container', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    const card = container.querySelector('.rtr-report-card');
    expect(card).toBeTruthy();
    // 헤더/데이터 섹션/AI 섹션이 전부 카드 안에 있어야 한다 — 컨테이너 밖에 떠 있으면 안 됨.
    expect(card.querySelector('.rtr-headline')).toBeTruthy();
    expect(card.textContent).toContain('관계 양상');
  });

  it('calls onRegenerate when the 재분석 button is clicked', () => {
    const onRegenerate = vi.fn();
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} onRegenerate={onRegenerate} />);
    const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent.includes('재분석'));
    fireEvent.click(btn);
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('does not render an AI generation badge on analysis sections', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.rtr-ai-badge')).toBeNull();
  });

  it('renders a student-centered relationship network from selection facts', () => {
    const { container } = render(<RelationshipDetailReport studentInfo={STUDENT} facts={FACTS} report={REPORT} />);
    expect(container.querySelector('.rtr-relationship-map')).toBeTruthy();
    expect(container.querySelector('.rtr-map-focus')).toBeTruthy();
    expect(container.querySelector('.rtr-map-difficult')).toBeTruthy();
    expect(container.querySelectorAll('.rtr-map-mutual').length).toBe(2);
  });
});
