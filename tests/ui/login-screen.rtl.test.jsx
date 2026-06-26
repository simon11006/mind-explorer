// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { LoginScreen } from '../../src/ui/login/LoginScreen.jsx';

afterEach(() => {
  cleanup();
});

describe('LoginScreen (RTL)', () => {
  it('renders with student tab active by default', () => {
    const { container } = render(<LoginScreen />);
    const studentPanel = container.querySelector('#student-login');
    const teacherPanel = container.querySelector('#teacher-login');
    expect(studentPanel.style.display).toBe('block');
    expect(teacherPanel.style.display).toBe('none');
  });

  it('switches to teacher tab when 선생님 button clicked', () => {
    const { container } = render(<LoginScreen />);
    const teacherBtn = Array.from(container.querySelectorAll('button[data-tab]'))
      .find(b => b.dataset.tab === 'teacher-login');
    fireEvent.click(teacherBtn);
    expect(container.querySelector('#teacher-login').style.display).toBe('block');
    expect(container.querySelector('#student-login').style.display).toBe('none');
  });

  it('switches back to student tab when 학생 button clicked', () => {
    const { container } = render(<LoginScreen />);
    const teacherBtn = container.querySelector('[data-tab="teacher-login"]');
    const studentBtn = container.querySelector('[data-tab="student-login"]');
    fireEvent.click(teacherBtn);
    fireEvent.click(studentBtn);
    expect(container.querySelector('#student-login').style.display).toBe('block');
    expect(container.querySelector('#teacher-login').style.display).toBe('none');
  });

  it('active button gets active class on tab switch', () => {
    const { container } = render(<LoginScreen />);
    const teacherBtn = container.querySelector('[data-tab="teacher-login"]');
    expect(teacherBtn.className).not.toContain('active');
    fireEvent.click(teacherBtn);
    expect(teacherBtn.className).toContain('active');
  });

  it('renders student login form fields', () => {
    const { container } = render(<LoginScreen />);
    expect(container.querySelector('#studentSchool')).toBeTruthy();
    expect(container.querySelector('#studentGrade')).toBeTruthy();
    expect(container.querySelector('#studentPassword')).toBeTruthy();
  });

  it('renders teacher login form fields', () => {
    const { container } = render(<LoginScreen />);
    expect(container.querySelector('#teacherId')).toBeTruthy();
    expect(container.querySelector('#teacherPassword')).toBeTruthy();
  });
});
