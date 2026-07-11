import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherSettingsView } from '../../src/ui/teacher-settings/TeacherSettingsView.jsx';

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

describe('TeacherSettingsView — teacher mode', () => {
  it('renders 개인 설정 heading for teacher', () => {
    const tree = TeacherSettingsView({ isAdminMode: false });
    expect(hasText(tree, '개인 설정')).toBe(true);
  });

  it('renders 기본 정보 section', () => {
    const tree = TeacherSettingsView({ isAdminMode: false });
    expect(hasText(tree, '기본 정보')).toBe(true);
  });

  it('renders 비밀번호 변경 section', () => {
    const tree = TeacherSettingsView({ isAdminMode: false });
    expect(hasText(tree, '비밀번호 변경')).toBe(true);
  });

  it('renders 보안 설정 section', () => {
    const tree = TeacherSettingsView({ isAdminMode: false });
    expect(hasText(tree, '보안 설정')).toBe(true);
  });

  it('renders AI 연동(API 키) section', () => {
    const tree = TeacherSettingsView({ isAdminMode: false });
    expect(hasText(tree, 'AI 연동 (API 키)')).toBe(true);
  });

  it('renders settings-name input with user.name', () => {
    const tree = TeacherSettingsView({ isAdminMode: false, user: { name: '이선생' } });
    const nodes = flatten(tree);
    const nameInput = nodes.find(n => n.props?.id === 'settings-name');
    expect(nameInput).toBeTruthy();
    expect(nameInput.props.defaultValue).toBe('이선생');
  });

  it('calls onDeleteAccount when 계정 탈퇴 button clicked', () => {
    const onDeleteAccount = vi.fn();
    const tree = TeacherSettingsView({ isAdminMode: false, onDeleteAccount });
    const nodes = flatten(tree);
    // 목차에도 '계정 탈퇴' 항목이 있으므로(스크롤 이동용) 위험 구역의 btn-danger 버튼을 집는다.
    const deleteBtn = nodes.find(n => n.type === 'button'
      && typeof n.props?.className === 'string' && n.props.className.includes('btn-danger')
      && collectText(n).join('').includes('계정 탈퇴'));
    deleteBtn.props.onClick();
    expect(onDeleteAccount).toHaveBeenCalled();
  });
});

describe('TeacherSettingsView — admin mode', () => {
  it('renders 시스템 관리 heading for admin', () => {
    const tree = TeacherSettingsView({ isAdminMode: true });
    expect(hasText(tree, '시스템 관리')).toBe(true);
  });

  it('renders 시스템 현황 section', () => {
    const tree = TeacherSettingsView({ isAdminMode: true });
    expect(hasText(tree, '시스템 현황')).toBe(true);
  });

  it('renders four system stat ID elements', () => {
    const tree = TeacherSettingsView({ isAdminMode: true });
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'total-teachers')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'total-students')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'total-schools')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'total-emotions')).toBe(true);
  });

  it('renders 로딩중 when systemStats is null (loading state)', () => {
    const tree = TeacherSettingsView({ isAdminMode: true, systemStats: null });
    expect(hasText(tree, '로딩중')).toBe(true);
  });

  it('renders stat values from systemStats prop', () => {
    const stats = { teachers: 12, students: 345, schools: 7, emotions: '1000+' };
    const tree = TeacherSettingsView({ isAdminMode: true, systemStats: stats });
    expect(hasText(tree, '12')).toBe(true);
    expect(hasText(tree, '345')).toBe(true);
    expect(hasText(tree, '7')).toBe(true);
    expect(hasText(tree, '1000+')).toBe(true);
  });

  it('calls onRefreshStats when 새로고침 button clicked in system stats', () => {
    const onRefreshStats = vi.fn();
    const tree = TeacherSettingsView({ isAdminMode: true, onRefreshStats });
    const nodes = flatten(tree);
    const refreshBtns = nodes.filter(n => n.type === 'button' && collectText(n).join('').includes('새로고침'));
    expect(refreshBtns.length).toBeGreaterThan(0);
    refreshBtns[0].props.onClick();
    expect(onRefreshStats).toHaveBeenCalled();
  });

  it('renders 안내 팝업 관리 section', () => {
    const tree = TeacherSettingsView({ isAdminMode: true });
    expect(hasText(tree, '안내 팝업 관리')).toBe(true);
  });
});
