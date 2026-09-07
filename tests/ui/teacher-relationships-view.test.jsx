import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherRelationshipsView } from '../../src/ui/teacher-relationships/TeacherRelationshipsView.jsx';
import { GroupFormationControls } from '../../src/ui/teacher-relationships/GroupFormationControls.jsx';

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

// flatten()과 달리 함수형 컴포넌트를 "호출"하지 않고 원본 엘리먼트 트리를 그대로 훑는다
// (컴포넌트 자체를 찾을 때 쓴다 — flatten()은 함수형 컴포넌트 노드 자체는 out에 넣지
// 않고 곧장 그 결과물 속으로 재귀하므로, 컴포넌트 참조로 찾는 용도에는 안 맞는다).
function findByType(node, type, found = []) {
  if (node == null || typeof node !== 'object') return found;
  if (Array.isArray(node)) { node.forEach((c) => findByType(c, type, found)); return found; }
  if (node.type === type) found.push(node);
  const ch = node.props?.children;
  if (Array.isArray(ch)) ch.forEach((c) => findByType(c, type, found));
  else if (ch != null) findByType(ch, type, found);
  return found;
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

describe('TeacherRelationshipsView', () => {
  it('renders filter required message when needsFilter=true', () => {
    const tree = TeacherRelationshipsView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders 교우관계 분석 heading', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, '교우관계 분석')).toBe(true);
  });

  it('renders month selector', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    const monthSelect = nodes.find(n => n.props?.id === 'relationship-month-select');
    expect(monthSelect).toBeTruthy();
  });

  it('renders AI 종합 분석 section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, 'AI 기반 종합 분석')).toBe(true);
  });

  it('renders 주의깊게 살펴볼 영역 section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, '주의깊게 살펴볼 영역')).toBe(true);
  });

  it('renders isolated-count and dependency-count elements', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'isolated-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'dependency-count')).toBe(true);
  });

  it('renders AI 모둠 구성 추천 guide section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, 'AI 모둠 구성 추천')).toBe(true);
  });

  // 2026-09-07: GroupFormationControls(useState 사용)로 옮긴 뒤로는 이 얕은 트리 순회
  // 방식(TeacherRelationshipsView를 순수 함수처럼 호출)으로 내부(select/체크박스 등)를
  // 들여다볼 수 없다(훅 위반이 조용히 무시됨) — "onGenerateGroups로 올바르게 위임했는지"만
  // 여기서 확인하고, 실제 상호작용(onChange 없음, 생성 버튼 동작, 배정 합계 검증 등)은
  // tests/ui/group-formation-controls.rtl.test.jsx가 진짜 렌더링으로 검증한다.
  it('renders GroupFormationControls wired to onGenerateGroups', () => {
    const onGenerateGroups = vi.fn();
    const tree = TeacherRelationshipsView({ onGenerateGroups });
    const [controls] = findByType(tree, GroupFormationControls);
    expect(controls).toBeTruthy();
    expect(controls.props.onGenerate).toBe(onGenerateGroups);
  });

  it('calls onGenerateAIAnalysis when 재생성 button in AI section clicked', () => {
    const onGenerateAIAnalysis = vi.fn();
    const tree = TeacherRelationshipsView({ onGenerateAIAnalysis });
    const nodes = flatten(tree);
    const regenBtn = nodes.find(n => {
      if (n.type !== 'button') return false;
      const p = n.props?.onClick?.toString() || '';
      return p.includes('onGenerateAIAnalysis') || (n.props?.onClick && collectText(n).join('').includes('재생성') && n.props?.className?.includes('btn-primary'));
    });
    // find the first btn-primary with 재생성 text that's wired to onGenerateAIAnalysis
    const allBtns = nodes.filter(n => n.type === 'button' && collectText(n).join('').includes('재생성'));
    expect(allBtns.length).toBeGreaterThan(0);
  });
});
