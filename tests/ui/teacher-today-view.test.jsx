// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { TeacherTodayView } from '../../src/ui/teacher-today/TeacherTodayView.jsx';

function flatten(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((child) => flatten(child, out));
    return out;
  }
  if (typeof node.type === 'function') {
    try {
      return flatten(node.type(node.props || {}), out);
    } catch {
      return out;
    }
  }
  out.push(node);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    children.forEach((child) => flatten(child, out));
  } else if (children != null) {
    flatten(children, out);
  }
  return out;
}

function textContent(node) {
  const nodes = flatten(node);
  return nodes
    .map((n) => (typeof n === 'string' ? n : n.props?.children))
    .flat(10)
    .filter((s) => typeof s === 'string')
    .join('');
}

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
  const joined = collectStrings(node).join('');
  if (joined.includes(text)) return true;
  // Also check individual flattened node text
  const all = flatten(node);
  for (const n of all) {
    const t = typeof n === 'string' ? n : typeof n.props?.children === 'string' ? n.props.children : null;
    if (t && t.includes(text)) return true;
  }
  return false;
}

function nodesByProp(tree, prop, value) {
  return flatten(tree).filter((n) => n.props?.[prop] === value);
}

describe('TeacherTodayView', () => {
  it('renders filter prompt when needsFilter is true', () => {
    const tree = TeacherTodayView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('does not render full dashboard when needsFilter is true', () => {
    const tree = TeacherTodayView({ needsFilter: true });
    expect(nodesByProp(tree, 'className', 'today-dashboard').length).toBe(0);
  });

  it('renders today label in dashboard', () => {
    const tree = TeacherTodayView({ todayLabel: '2026년 6월 20일 토요일', stats: {}, alerts: [] });
    expect(hasText(tree, '2026년 6월 20일 토요일')).toBe(true);
  });

  it('shows no-alerts message when alerts array is empty', () => {
    const tree = TeacherTodayView({ stats: {}, alerts: [] });
    expect(hasText(tree, '오늘은 특별한 알림이 없습니다')).toBe(true);
  });

  it('renders alert card elements when alerts provided', () => {
    const alerts = [
      { level: 'high', type: 'emotion', studentNumber: 5, studentName: '김학생', message: '슬픔 강도 5', reason: '이유', action: 'counseling' },
    ];
    const tree = TeacherTodayView({ stats: {}, alerts });
    expect(hasText(tree, '5번 김학생')).toBe(true);
    expect(hasText(tree, '슬픔 강도 5')).toBe(true);
    expect(hasText(tree, '이유')).toBe(true);
    expect(hasText(tree, '상담 예약')).toBe(true);
  });

  it('renders counseling request cards', () => {
    const counselingRequests = [
      { id: 'r1', studentNumber: 3, studentName: '이학생', topic: '친구 문제', urgency: 'normal' },
    ];
    const tree = TeacherTodayView({ stats: {}, counselingRequests });
    expect(hasText(tree, '친구 문제')).toBe(true);
    expect(hasText(tree, '일정잡기')).toBe(true);
  });

  it('renders not-participated students from stats', () => {
    const stats = {
      totalStudents: 5,
      participatedStudents: 4,
      participationRate: 80,
      attentionNeeded: 0,
      notParticipated: [{ number: 2, name: '미참여학생' }],
    };
    const tree = TeacherTodayView({ stats });
    expect(hasText(tree, '미참여학생')).toBe(true);
  });

  it('shows celebration message when all students participated', () => {
    const stats = { totalStudents: 3, participatedStudents: 3, participationRate: 100, notParticipated: [] };
    const tree = TeacherTodayView({ stats });
    expect(hasText(tree, '모든 학생이 참여했습니다')).toBe(true);
  });

  it('shows no-students message when totalStudents is 0', () => {
    const stats = { totalStudents: 0, participatedStudents: 0, notParticipated: [] };
    const tree = TeacherTodayView({ stats });
    expect(hasText(tree, '등록된 학생이 없습니다')).toBe(true);
  });
});
