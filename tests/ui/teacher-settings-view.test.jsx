// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { TeacherSettingsView } from '../../src/ui/teacher-settings/TeacherSettingsView.jsx';

/*
 * 2026-07-11: 설정 화면이 상단 가로 탭 + useState 기반이 되면서
 * "컴포넌트를 함수처럼 직접 호출"하던 기존 헬퍼가 훅 때문에 못 쓰게 됨 → RTL로 전환.
 * 탭은 표시/숨김만 담당하므로 모든 섹션이 DOM에 존재한다(classic 마운트 계약).
 */

afterEach(cleanup);

describe('TeacherSettingsView — teacher mode', () => {
  it('renders 개인 설정 heading for teacher', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.textContent).toContain('개인 설정');
  });

  it('renders 기본 정보 section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.textContent).toContain('기본 정보');
  });

  it('renders 비밀번호 변경 section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.textContent).toContain('비밀번호 변경');
  });

  it('renders 보안 설정 section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.textContent).toContain('계정 보안');
  });

  it('renders AI 연동(API 키) section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.textContent).toContain('AI 연동 (API 키)');
    expect(container.textContent).toContain('AI 분석에 사용할 Gemini API 키를 관리합니다');
    expect(container.textContent).toContain('감정 나침반');
    expect(container.textContent).toContain('생각 탐험수첩(SCT)');
    expect(container.textContent).toContain('마음 그림여행(HTP)');
    expect(container.textContent).toContain('빗속의 사람(PITR)');
    expect(container.textContent).toContain('우리 가족 그림탐험(KFD)');
    expect(container.textContent).toContain('성격돋보기');
    expect(container.textContent).toContain('교우관계지도');
    expect(container.textContent).toContain('고민 망원경');
  });

  it('renders settings-name input with user.name', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} user={{ name: '이선생' }} />);
    const nameInput = container.querySelector('#settings-name');
    expect(nameInput).toBeTruthy();
    expect(nameInput.value).toBe('이선생');
  });

  it('keeps every section mounted in the DOM (classic 마운트 계약)', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.querySelector('#emotion-level-control')).toBeTruthy();
    expect(container.querySelector('#student-module-visibility')).toBeTruthy();
    expect(container.querySelector('#stx-danger')).toBeTruthy();
  });

  it('places the drag-and-drop home composer inside student screen settings', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    const studentSection = container.querySelector('#stx-modules');
    expect(studentSection.querySelector('.student-home-composer')).toBeTruthy();
    expect(studentSection.textContent).toContain('마감일이 있는 활동 보내기');
  });

  it('shows only the active section and switches on top-tab click', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    const basic = container.querySelector('#stx-basic');
    const security = container.querySelector('#stx-security');
    expect(basic.classList.contains('is-active')).toBe(true);
    expect(security.classList.contains('is-active')).toBe(false);

    const securityTab = [...container.querySelectorAll('.stx-nav-item')].find((b) => b.textContent.includes('계정 보안'));
    fireEvent.click(securityTab);
    expect(container.querySelector('#stx-basic').classList.contains('is-active')).toBe(false);
    expect(container.querySelector('#stx-security').classList.contains('is-active')).toBe(true);
  });

  it('calls onDeleteAccount when 계정 탈퇴 button clicked', () => {
    const onDeleteAccount = vi.fn();
    const { container } = render(<TeacherSettingsView isAdminMode={false} onDeleteAccount={onDeleteAccount} />);
    // 상단 탭에도 '계정 탈퇴' 항목이 있으므로 위험 구역의 btn-danger 버튼을 집는다.
    const deleteBtn = [...container.querySelectorAll('button.btn-danger')].find((b) => b.textContent.includes('계정 탈퇴'));
    fireEvent.click(deleteBtn);
    expect(onDeleteAccount).toHaveBeenCalled();
  });
});

describe('TeacherSettingsView — admin mode', () => {
  it('renders 시스템 관리 heading for admin', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} />);
    expect(container.textContent).toContain('시스템 관리');
  });

  it('renders 시스템 현황 section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} />);
    expect(container.textContent).toContain('시스템 현황');
  });

  it('renders four system stat ID elements', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} />);
    expect(container.querySelector('#total-teachers')).toBeTruthy();
    expect(container.querySelector('#total-students')).toBeTruthy();
    expect(container.querySelector('#total-schools')).toBeTruthy();
    expect(container.querySelector('#total-emotions')).toBeTruthy();
  });

  it('renders 로딩중 when systemStats is null (loading state)', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} systemStats={null} />);
    expect(container.textContent).toContain('로딩중');
  });

  it('renders stat values from systemStats prop', () => {
    const stats = { teachers: 12, students: 345, schools: 7, emotions: '1000+' };
    const { container } = render(<TeacherSettingsView isAdminMode={true} systemStats={stats} />);
    expect(container.textContent).toContain('12');
    expect(container.textContent).toContain('345');
    expect(container.textContent).toContain('7');
    expect(container.textContent).toContain('1000+');
  });

  it('calls onRefreshStats when 새로고침 button clicked in system stats', () => {
    const onRefreshStats = vi.fn();
    const { container } = render(<TeacherSettingsView isAdminMode={true} onRefreshStats={onRefreshStats} />);
    const refreshBtn = [...container.querySelectorAll('#stx-admin-stats button')].find((b) => b.textContent.includes('새로고침'));
    expect(refreshBtn).toBeTruthy();
    fireEvent.click(refreshBtn);
    expect(onRefreshStats).toHaveBeenCalled();
  });

  it('renders 안내 팝업 관리 section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} />);
    expect(container.textContent).toContain('안내 팝업 관리');
  });
});
