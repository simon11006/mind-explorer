// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

vi.mock('../../src/ui/teacher-settings/StudentHomeComposer.jsx', () => ({
  StudentHomeComposer: ({ classInfo }) => <div data-testid="composer">{classInfo.school}</div>,
}));

vi.mock('../../src/ui/teacher-today/ClassMissionsPanel.jsx', () => ({
  ClassMissionsPanel: ({ classInfo }) => <div data-testid="missions">{classInfo.grade}학년</div>,
}));

import { TeacherStudentHomeView } from '../../src/ui/teacher-student-home/TeacherStudentHomeView.jsx';

afterEach(cleanup);

describe('TeacherStudentHomeView', () => {
  it('renders student home composition as an independent teacher view', () => {
    const { container, getByTestId } = render(
      <TeacherStudentHomeView classInfo={{ school: '한국초', grade: 4, class: 1 }} />,
    );

    expect(container.querySelector('h2').textContent.trim()).toBe('학생 화면 구성');
    expect(container.querySelector('#student-module-visibility')).toBeTruthy();
    expect(getByTestId('composer').textContent).toBe('한국초');
    expect(getByTestId('missions').textContent).toBe('4학년');
    expect(container.textContent).toContain('마감일이 있는 활동 보내기');
  });
});
