// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherTestsView } from '../../src/ui/teacher-tests/TeacherTestsView.jsx';

vi.mock('../../src/ui/teacher-tests/useKfdStatuses.js', () => ({
  useKfdStatuses: () => ({ loading: false, statuses: {} }),
}));

const mockUseRelationshipStatuses = vi.fn(() => ({ loading: false, statuses: {} }));
vi.mock('../../src/ui/teacher-tests/useRelationshipStatuses.js', () => ({
  useRelationshipStatuses: (...args) => mockUseRelationshipStatuses(...args),
}));

afterEach(cleanup);

const SAMPLE_STATS = {
  totalStudents: 28,
  sctCompleted: 20,
  sctCompletionRate: 71,
  htpCompleted: 15,
  htpCompletionRate: 53,
  personalityCompleted: 10,
  personalityCompletionRate: 35,
  highRiskStudents: 2,
  priorityStudents: [],
};

describe('TeacherTestsView (RTL)', () => {
  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherTestsView needsFilter={true} />);
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
    expect(container.querySelector('.tests-overview')).toBeFalsy();
  });

  it('renders tests-overview container in normal mode', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelector('.tests-overview')).toBeTruthy();
  });

  it('renders AI 검사 분석 시스템 heading', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.textContent).toContain('AI 검사 분석 시스템');
  });

  it('renders 7 summary cards including PITR and KFD', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const cards = container.querySelectorAll('.summary-card');
    expect(cards.length).toBe(7);
    expect(container.textContent).toContain('PITR 완료');
    expect(container.textContent).toContain('KFD 완료');
  });

  it('summary cards render without icon wrapper', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelector('.summary-card .card-icon')).toBeFalsy();
  });

  it('renders a relationship summary card instead of the AI risk card', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelector('.summary-card.attention')).toBeFalsy();
    expect(container.textContent).not.toContain('AI 위험도 분석');
    const card = container.querySelector('.summary-card.relationship');
    expect(card).toBeTruthy();
    expect(card.textContent).toContain('교우관계 검사 완료');
  });

  it('reflects relationshipStatuses count in the relationship summary card, ignoring students outside the current roster', () => {
    // 학생 3번은 전학 등으로 현재 명단(sortedStudents)에는 없지만 옛 교우관계 기록이 남아있는
    // 경우를 흉내낸다 — 분모(전체 학생)를 넘는 "3/28" 같은 표시가 나오지 않아야 한다.
    mockUseRelationshipStatuses.mockReturnValueOnce({ loading: false, statuses: { 1: {}, 2: {}, 3: {} } });
    const students = [
      { number: 1, name: '학생1' },
      { number: 2, name: '학생2' },
    ];
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={students} />);
    const card = container.querySelector('.summary-card.relationship');
    expect(card.textContent).toContain('2/28');
  });

  it('renders totalStudents count in summary card', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.textContent).toContain('28');
    expect(container.textContent).toContain('전체 학생');
  });

  it('renders SCT completion stats', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.textContent).toContain('20/28');
    expect(container.textContent).toContain('생각탐험수첩');
  });

  it('renders friendly test names instead of completion percentages for SCT/HTP/personality cards', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.textContent).toContain('마음그림여행');
    expect(container.textContent).toContain('5요인검사');
    expect(container.textContent).not.toContain('% 완료');
  });

  it('renders quarter select dropdown', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} currentQuarter={1} />);
    const select = container.querySelector('#quarter-select');
    expect(select).toBeTruthy();
    expect(select.value).toBe('1');
  });

  it('calls onChangeQuarter when quarter is changed', () => {
    const onChangeQuarter = vi.fn();
    const { container } = render(
      <TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} onChangeQuarter={onChangeQuarter} />
    );
    const select = container.querySelector('#quarter-select');
    fireEvent.change(select, { target: { value: '2' } });
    expect(onChangeQuarter).toHaveBeenCalledWith('2');
  });

  it('renders empty risk list message when no high-risk students', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.textContent).toContain('현재 고위험 학생이 없습니다');
  });

  it('renders risk items when priorityStudents provided', () => {
    const risks = [
      { number: 3, name: '홍길동', comprehensiveRisk: { level: 'danger', score: 85 } },
    ];
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={risks} sortedStudents={[]} />);
    expect(container.textContent).toContain('홍길동');
    expect(container.textContent).toContain('85점');
  });

  it('merges PITR risk into AI 통합 위험 감지 even when priorityStudents is an empty array (classic path)', () => {
    const students = [{ id: 's2', number: 2, name: '김온유', school: '한빛초', grade: 4, class: 1 }];
    const { container } = render(
      <TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={students} pitrStatuses={{ 2: { pitrReportGenerated: true, pitrRiskLevel: 'danger' } }} />
    );
    expect(container.textContent).toContain('빗속의 사람(PITR) 위험도');
  });

  // 결과 칩에 '보기' 글자가 없어 눌러 볼 수 있다는 걸 모르는 선생님이 있었다.
  it('explains above the table that result chips open the report and 생성 creates one', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const hint = container.querySelector('.test-status-hint');
    expect(hint).toBeTruthy();
    expect(hint.textContent).toContain('색깔 결과 버튼');
    expect(hint.textContent).toContain('결과지가 열립니다');
    expect(hint.textContent).toContain('생성');
    // 표보다 위에 있어야 한다
    const table = container.querySelector('.test-status-table-container');
    expect(hint.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows 생성 (not a risk chip) for a PITR test whose teacher report is not generated yet', () => {
    const students = [{ id: 's2', number: 2, name: '김온유', school: '한빛초', grade: 4, class: 1 }];
    const { container } = render(
      <TeacherTestsView
        stats={{ ...SAMPLE_STATS, studentTestStatus: { 2: { sct: false, htp: false } } }}
        priorityStudents={[]}
        sortedStudents={students}
        pitrStatuses={{ 2: { pitr: true, pitrTest: { id: 'p1' }, pitrReportGenerated: false, pitrRiskLevel: null } }}
      />
    );
    const row = container.querySelector('tr[data-student-number="2"]');
    expect(row.querySelector('button[title="PITR 교사용 보고서 생성"]')).toBeTruthy();
    expect(row.querySelector('.risk-chip')).toBeNull();
  });

  it('renders test-status-table with column headers', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const table = container.querySelector('.test-status-table');
    expect(table).toBeTruthy();
    expect(container.textContent).toContain('생각탐험수첩');
    expect(container.textContent).toContain('마음그림여행');
  });

  it('renders 일괄 보고서 생성하기 button', () => {
    const onGenerateBatchReports = vi.fn();
    const { container } = render(
      <TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} onGenerateBatchReports={onGenerateBatchReports} />
    );
    const btn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('일괄 보고서 생성'));
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    expect(onGenerateBatchReports).toHaveBeenCalledTimes(1);
  });

  const ROW_STUDENTS = [{ id: 's1', number: 1, name: '권하진', school: '한빛초', grade: 4, class: 1 }];

  function rowStats(studentTestStatus) {
    return { ...SAMPLE_STATS, studentTestStatus };
  }

  it('renders 10 data columns across a two-row header without separate 위험도 columns', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const rows = container.querySelectorAll('.test-status-table thead tr');
    expect(rows.length).toBe(2);
    expect(rows[1].querySelectorAll('th').length).toBe(6);
    const headers = Array.from(container.querySelectorAll('.test-status-table thead th'));
    expect(headers.some((th) => th.textContent.includes('위험도'))).toBe(false);
  });

  it('renders risk legend with all five levels', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const legend = container.querySelector('.risk-legend');
    expect(legend).toBeTruthy();
    ['매우 건강함', '건강함', '성장중', '관심 필요', '집중 지원'].forEach((label) => {
      expect(legend.textContent).toContain(label);
    });
  });

  it('renders risk chip for generated SCT report and opens report on click', () => {
    const onShowSCTDetail = vi.fn();
    const stats = rowStats({ 1: { sct: true, sctReportGenerated: true, sctRiskLevel: 'good', sctTest: { id: 'sct-1' } } });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onShowSCTDetail={onShowSCTDetail} />
    );
    const chip = Array.from(container.querySelectorAll('tbody button.risk-chip')).find((b) => b.textContent === '건강함');
    expect(chip).toBeTruthy();
    fireEvent.click(chip);
    expect(onShowSCTDetail).toHaveBeenCalledWith('sct-1');
  });

  it('renders 생성 button for completed HTP without report', () => {
    const onGenerateReport = vi.fn();
    const stats = rowStats({ 1: { htp: true, htpReportGenerated: false, htpTest: { id: 'htp-1' } } });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onGenerateReport={onGenerateReport} />
    );
    const btn = Array.from(container.querySelectorAll('tbody button')).find((b) => b.title === 'HTP 분석 생성');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain('생성');
    fireEvent.click(btn);
    expect(onGenerateReport).toHaveBeenCalledWith(1, 'htp');
  });

  it('renders comprehensive risk chip that opens professional report', () => {
    const onShowProfessionalReport = vi.fn();
    const stats = rowStats({
      1: {
        sct: true, sctReportGenerated: true, sctRiskLevel: 'good', sctTest: { id: 'sct-1' },
        htp: true, htpReportGenerated: true, htpRiskLevel: 'normal', htpTest: { id: 'htp-1' },
        comprehensiveReportGenerated: true, comprehensiveRiskLevel: 'attention',
      },
    });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onShowProfessionalReport={onShowProfessionalReport} />
    );
    const chip = Array.from(container.querySelectorAll('tbody button.risk-chip')).find((b) => b.textContent === '관심 필요');
    expect(chip).toBeTruthy();
    fireEvent.click(chip);
    expect(onShowProfessionalReport).toHaveBeenCalledWith(1);
  });

  it('renders 미완료 for tests the student has not taken', () => {
    const stats = rowStats({ 1: {} });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />
    );
    const row = container.querySelector('tbody tr');
    expect(row.textContent).toContain('미완료');
    expect(row.querySelectorAll('button.risk-chip').length).toBe(0);
  });

  it('renders a two-row thead with group headers and no 위험도 columns', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const theadRows = container.querySelectorAll('.test-status-table thead tr');
    expect(theadRows.length).toBe(2);
    expect(theadRows[0].textContent).toContain('개별 검사');
    expect(theadRows[0].textContent).toContain('추가 검사');
    expect(theadRows[0].textContent).not.toContain('위험도');
    expect(theadRows[1].textContent).not.toContain('위험도');
  });

  it('orders individual test columns SCT, HTP, PITR, KFD before 종합분석', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const row2Headers = Array.from(container.querySelectorAll('.test-status-table thead tr')[1].querySelectorAll('th')).map((th) => th.textContent);
    expect(row2Headers[0]).toContain('생각탐험수첩');
    expect(row2Headers[1]).toContain('마음그림여행');
    expect(row2Headers[2]).toContain('빗속의 사람');
    expect(row2Headers[3]).toContain('가족그림탐험');
  });

  it('renders no elements with the legacy personality-separator class', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelectorAll('.personality-separator').length).toBe(0);
  });

  it('renders a KFD summary card reflecting kfdStatuses count', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />);
    const cards = Array.from(container.querySelectorAll('.summary-card'));
    const kfdCard = cards.find((c) => c.className.includes('kfd'));
    expect(kfdCard).toBeTruthy();
    expect(kfdCard.textContent).toContain('가족그림탐험');
    // 이 파일의 useKfdStatuses.js는 정적으로 { loading: false, statuses: {} }를 반환하는
    // vi.mock으로 고정돼 있으므로, KFD 완료 수는 항상 0이다.
    expect(kfdCard.textContent).toContain('0/28');
  });

  it('unifies generate and view buttons under generate-chip/view-chip classes', () => {
    const stats = rowStats({ 1: { htp: true, htpReportGenerated: false, htpTest: { id: 'htp-1' } } });
    const { container } = render(<TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />);
    const row = container.querySelector('tr[data-student-number="1"]');
    expect(row.querySelector('button.generate-chip')).toBeTruthy();
    expect(row.querySelector('button.btn-xs')).toBeFalsy();
  });

  it('renders 미완료 for relationship when the student has no relationship test result', () => {
    mockUseRelationshipStatuses.mockReturnValue({ loading: false, statuses: {} });
    const stats = rowStats({ 1: {} });
    const { container } = render(<TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />);
    const row = container.querySelector('tr[data-student-number="1"]');
    const relationshipBtn = Array.from(row.querySelectorAll('button')).find((b) => b.title?.includes('교우관계'));
    expect(relationshipBtn).toBeFalsy();
    expect(row.textContent).toContain('미완료');
  });

  it('renders generate-chip for relationship when a result exists but no teacher report yet', () => {
    mockUseRelationshipStatuses.mockReturnValue({
      loading: false,
      statuses: { 1: { relationshipCompleted: true, relationshipReportGenerated: false } },
    });
    const onOpenRelationshipReport = vi.fn();
    const stats = rowStats({ 1: {} });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onOpenRelationshipReport={onOpenRelationshipReport} />
    );
    const row = container.querySelector('tr[data-student-number="1"]');
    const relationshipBtn = Array.from(row.querySelectorAll('button')).find((b) => b.title?.includes('교우관계'));
    expect(relationshipBtn.className).toContain('generate-chip');
    expect(relationshipBtn.textContent).toBe('생성');
    fireEvent.click(relationshipBtn);
    expect(onOpenRelationshipReport).toHaveBeenCalledWith(1);
    mockUseRelationshipStatuses.mockReturnValue({ loading: false, statuses: {} });
  });

  it('renders view-chip for relationship when a teacher report is already generated', () => {
    mockUseRelationshipStatuses.mockReturnValue({
      loading: false,
      statuses: { 1: { relationshipCompleted: true, relationshipReportGenerated: true } },
    });
    const onOpenRelationshipReport = vi.fn();
    const stats = rowStats({ 1: {} });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onOpenRelationshipReport={onOpenRelationshipReport} />
    );
    const row = container.querySelector('tr[data-student-number="1"]');
    const relationshipBtn = Array.from(row.querySelectorAll('button')).find((b) => b.title?.includes('교우관계'));
    expect(relationshipBtn.className).toContain('view-chip');
    expect(relationshipBtn.textContent).toBe('보기');
    fireEvent.click(relationshipBtn);
    expect(onOpenRelationshipReport).toHaveBeenCalledWith(1);
    mockUseRelationshipStatuses.mockReturnValue({ loading: false, statuses: {} });
  });
});
