// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StudentProfileShell } from '../../src/ui/student-profile/StudentProfileShell.jsx';

describe('StudentProfileShell', () => {
  it('renders tab navigation with all four tabs', () => {
    const html = renderToStaticMarkup(React.createElement(StudentProfileShell));
    expect(html).toContain('data-tab="emotion-history"');
    expect(html).toContain('data-tab="test-history"');
    expect(html).toContain('data-tab="badges-collection"');
    expect(html).toContain('data-tab="settings"');
  });

  it('renders required DOM IDs for classic scripts', () => {
    const html = renderToStaticMarkup(React.createElement(StudentProfileShell));
    expect(html).toContain('id="profile-student-info"');
    expect(html).toContain('id="student-profile-logout-btn"');
    expect(html).toContain('id="student-records-mount"');
    expect(html).toContain('id="emotion-history"');
    expect(html).toContain('id="test-history"');
    expect(html).toContain('id="badges-collection"');
    expect(html).toContain('id="settings"');
    expect(html).toContain('id="sct-history"');
    expect(html).toContain('id="htp-history"');
    expect(html).toContain('id="personality-history"');
    expect(html).toContain('id="relationship-history"');
    expect(html).toContain('id="badges-list"');
    expect(html).toContain('id="change-password-btn"');
    expect(html).toContain('id="profile-back-btn"');
  });

  it('renders a combined settings card for user info and records', () => {
    const html = renderToStaticMarkup(React.createElement(StudentProfileShell));
    expect(html).toContain('settings-profile-records-card');
    expect(html).toContain('내 정보 및 기록');
    expect(html).toContain('id="user-school"');
    expect(html).toContain('id="user-grade-class"');
    expect(html).toContain('id="user-number"');
    expect(html).toContain('id="user-name-display"');
    expect(html).toContain('id="student-records-mount"');
    expect(html).not.toContain('내 마음탐험 현황');
  });

  it('renders color and avatar selectors', () => {
    const html = renderToStaticMarkup(React.createElement(StudentProfileShell));
    expect(html).toContain('data-theme="mint"');
    expect(html).toContain('data-theme="blue"');
    expect(html).toContain('data-avatar="explorer"');
    expect(html).toContain('data-avatar="astronaut"');
  });

  it('renders the current app version', () => {
    const html = renderToStaticMarkup(React.createElement(StudentProfileShell));
    expect(html).toContain('>2.0.0</span>');
  });
});
