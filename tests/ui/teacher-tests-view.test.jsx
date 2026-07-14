import { describe, expect, it, vi } from 'vitest';
import React from 'react';

// 이 파일은 React 트리 밖에서 컴포넌트 함수를 직접 호출해 구조를 검사한다(node.type(node.props)).
// 렌더 사이클이 없어 훅 디스패처가 없으므로, TeacherTestsView 안에서 쓰는 useKfdStatuses(useState 등 사용)를
// 모킹해 이 파일의 기존 구조 검사 방식을 그대로 유지한다.
vi.mock('../../src/ui/teacher-tests/useKfdStatuses.js', () => ({
  useKfdStatuses: () => ({ loading: false, statuses: {} }),
}));
vi.mock('../../src/ui/teacher-tests/useRelationshipStatuses.js', () => ({
  useRelationshipStatuses: () => ({ loading: false, statuses: {} }),
}));

const { TeacherTestsView } = await import('../../src/ui/teacher-tests/TeacherTestsView.jsx');

function collectText(node, acc = []) {
  if (node == null) return acc;
  if (typeof node === 'string') { acc.push(node); return acc; }
  if (typeof node === 'number') { acc.push(String(node)); return acc; }
  if (Array.isArray(node)) { node.forEach((c) => collectText(c, acc)); return acc; }
  if (typeof node !== 'object') return acc;
  if (typeof node.type === 'function') {
    try { collectText(node.type(node.props || {}), acc); } catch (_) {}
    return acc;
  }
  const ch = node.props?.children;
  if (ch != null) collectText(ch, acc);
  return acc;
}

function hasText(node, text) {
  return collectText(node).join('').includes(text);
}

function flatten(node, out = []) {
  if (node == null) return out;
  if (typeof node === 'string' || typeof node === 'number') return out;
  if (Array.isArray(node)) { node.forEach((c) => flatten(c, out)); return out; }
  if (typeof node !== 'object') return out;
  if (typeof node.type === 'function') {
    try { flatten(node.type(node.props || {}), out); } catch (_) {}
    return out;
  }
  out.push(node);
  const ch = node.props?.children;
  if (Array.isArray(ch)) ch.forEach((c) => flatten(c, out));
  else if (ch != null) flatten(ch, out);
  return out;
}

describe('TeacherTestsView', () => {
  it('renders filter required message when needsFilter=true', () => {
    const tree = TeacherTestsView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders AI 검사 분석 시스템 heading', () => {
    const tree = TeacherTestsView({});
    expect(hasText(tree, 'AI 검사 분석 시스템')).toBe(true);
  });

  it('renders summary cards for each test type', () => {
    const tree = TeacherTestsView({ stats: { totalStudents: 20, sctCompleted: 15, htpCompleted: 10, personalityCompleted: 8, sctCompletionRate: 75, htpCompletionRate: 50, personalityCompletionRate: 40, highRiskStudents: 2 } });
    expect(hasText(tree, 'SCT 완료')).toBe(true);
    expect(hasText(tree, 'HTP 완료')).toBe(true);
    expect(hasText(tree, '성격검사 완료')).toBe(true);
  });

  it('renders AI risk detection section', () => {
    const tree = TeacherTestsView({});
    expect(hasText(tree, 'AI 통합 위험 감지 알림')).toBe(true);
  });

  it('renders no-risk message when priorityStudents is empty array', () => {
    const tree = TeacherTestsView({ priorityStudents: [] });
    expect(hasText(tree, 'AI 분석 결과 현재 고위험 학생이 없습니다')).toBe(true);
  });

  it('renders risk item when priorityStudents has entries', () => {
    const students = [{ number: 3, name: '이영희', comprehensiveRisk: { level: 'danger', score: 90 } }];
    const tree = TeacherTestsView({ priorityStudents: students });
    expect(hasText(tree, '이영희')).toBe(true);
  });

  it('renders quarter selector', () => {
    const tree = TeacherTestsView({ currentQuarter: 2 });
    const nodes = flatten(tree);
    const quarterSelect = nodes.find(n => n.props?.id === 'quarter-select');
    expect(quarterSelect).toBeTruthy();
  });

  it('calls onChangeQuarter when select changes', () => {
    const onChangeQuarter = vi.fn();
    const tree = TeacherTestsView({ onChangeQuarter });
    const nodes = flatten(tree);
    const quarterSelect = nodes.find(n => n.props?.id === 'quarter-select');
    quarterSelect.props.onChange({ target: { value: '2' } });
    expect(onChangeQuarter).toHaveBeenCalledWith('2');
  });

  it('renders batch report generation button', () => {
    const tree = TeacherTestsView({});
    expect(hasText(tree, '일괄 보고서 생성하기')).toBe(true);
  });

  it('renders tbody with dangerouslySetInnerHTML when sortedStudents is null', () => {
    const tree = TeacherTestsView({ sortedStudents: null, tableRowsHtml: '<tr><td>test</td></tr>' });
    const nodes = flatten(tree);
    const tbody = nodes.find(n => n.type === 'tbody' && n.props?.dangerouslySetInnerHTML?.__html !== undefined);
    expect(tbody).toBeTruthy();
    expect(tbody.props.dangerouslySetInnerHTML.__html).toBe('<tr><td>test</td></tr>');
  });
});
