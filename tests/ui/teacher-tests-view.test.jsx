import { describe, expect, it } from 'vitest';
import { TeacherTestsView } from '../../src/ui/teacher-tests/TeacherTestsView.jsx';

function collectStrings(node, acc = []) {
  if (node == null) return acc;
  if (typeof node === 'string' || typeof node === 'number') { acc.push(String(node)); return acc; }
  if (Array.isArray(node)) { node.forEach((c) => collectStrings(c, acc)); return acc; }
  if (typeof node !== 'object') return acc;
  if (typeof node.type === 'function') {
    try { collectStrings(node.type(node.props || {}), acc); } catch (_) {}
    return acc;
  }
  const ch = node.props?.children;
  if (ch != null) collectStrings(ch, acc);
  return acc;
}

function hasText(node, text) {
  return collectStrings(node).join('').includes(text);
}

function flatten(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((c) => flatten(c, out)); return out; }
  if (typeof node.type === 'function') {
    try { return flatten(node.type(node.props || {}), out); } catch { return out; }
  }
  out.push(node);
  const ch = node.props?.children;
  if (Array.isArray(ch)) ch.forEach((c) => flatten(c, out));
  else if (ch != null) flatten(ch, out);
  return out;
}

function nodesByProp(tree, prop, value) {
  return flatten(tree).filter((n) => n.props?.[prop] === value);
}

describe('TeacherTestsView', () => {
  it('renders filter prompt when needsFilter is true', () => {
    const tree = TeacherTestsView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('shows no-risk message when priorityStudents is empty', () => {
    const tree = TeacherTestsView({ priorityStudents: [], stats: {} });
    expect(hasText(tree, 'AI 분석 결과 현재 고위험 학생이 없습니다')).toBe(true);
  });

  it('renders risk cards for each priority student', () => {
    const priorityStudents = [
      { number: 3, name: '위험학생', comprehensiveRisk: { level: 'danger', score: 2 } },
      { number: 5, name: '주의학생', comprehensiveRisk: { level: 'attention', score: 4 } },
    ];
    const tree = TeacherTestsView({ priorityStudents, stats: {} });
    expect(hasText(tree, '3번 위험학생')).toBe(true);
    expect(hasText(tree, '5번 주의학생')).toBe(true);
    expect(hasText(tree, '집중 지원')).toBe(true);
    expect(hasText(tree, '관심 필요')).toBe(true);
  });

  it('shows danger icon for danger level students', () => {
    const priorityStudents = [
      { number: 1, name: '위험', comprehensiveRisk: { level: 'danger', score: 1 } },
    ];
    const tree = TeacherTestsView({ priorityStudents, stats: {} });
    expect(hasText(tree, '🚨')).toBe(true);
  });

  it('shows warning icon for attention level students', () => {
    const priorityStudents = [
      { number: 2, name: '주의', comprehensiveRisk: { level: 'attention', score: 3 } },
    ];
    const tree = TeacherTestsView({ priorityStudents, stats: {} });
    expect(hasText(tree, '⚠️')).toBe(true);
  });

  it('falls back to dangerouslySetInnerHTML when priorityStudents is null', () => {
    const tree = TeacherTestsView({ priorityStudents: null, riskListHtml: '<p>fallback</p>', stats: {} });
    const nodes = flatten(tree).filter((n) => n.props?.dangerouslySetInnerHTML);
    expect(nodes.length).toBeGreaterThan(0);
  });

  it('renders summary cards with stats data', () => {
    const stats = { totalStudents: 20, sctCompleted: 15, sctCompletionRate: 75, htpCompleted: 10, htpCompletionRate: 50, personalityCompleted: 5, personalityCompletionRate: 25, highRiskStudents: 2, priorityStudents: [] };
    const tree = TeacherTestsView({ priorityStudents: [], stats });
    expect(hasText(tree, '20')).toBe(true);
    expect(hasText(tree, '15/20')).toBe(true);
  });

  it('renders student rows from sortedStudents', () => {
    const sortedStudents = [
      { id: 's1', number: 1, name: '첫번째학생' },
      { id: 's2', number: 2, name: '두번째학생' },
    ];
    const studentTestStatus = {
      1: { sct: true, htp: false, sctReportGenerated: true, htpReportGenerated: false, comprehensiveReportGenerated: false, personalityCompleted: false, sctRiskLevel: 'good', sctTest: { id: 'sct1' } },
      2: { sct: false, htp: false, sctReportGenerated: false, htpReportGenerated: false, comprehensiveReportGenerated: false, personalityCompleted: false },
    };
    const tree = TeacherTestsView({ sortedStudents, stats: { studentTestStatus }, priorityStudents: [] });
    expect(hasText(tree, '첫번째학생')).toBe(true);
    expect(hasText(tree, '두번째학생')).toBe(true);
    expect(hasText(tree, '결과보기')).toBe(true);
    expect(hasText(tree, '미완료')).toBe(true);
  });

  it('shows risk badge for completed SCT report', () => {
    const sortedStudents = [{ id: 's1', number: 1, name: '학생' }];
    const studentTestStatus = {
      1: { sct: true, htp: false, sctReportGenerated: true, htpReportGenerated: false, comprehensiveReportGenerated: false, personalityCompleted: false, sctRiskLevel: 'attention', sctTest: { id: 't1' } },
    };
    const tree = TeacherTestsView({ sortedStudents, stats: { studentTestStatus }, priorityStudents: [] });
    expect(hasText(tree, '관심 필요')).toBe(true);
  });

  it('falls back to dangerouslySetInnerHTML tbody when sortedStudents is null', () => {
    const tree = TeacherTestsView({ sortedStudents: null, tableRowsHtml: '<tr><td>fallback</td></tr>', priorityStudents: [], stats: {} });
    const nodes = flatten(tree).filter((n) => n.props?.dangerouslySetInnerHTML);
    expect(nodes.length).toBeGreaterThan(0);
  });
});
