import { describe, it, expect } from 'vitest';
import { derivePostDetailPermissions } from '../../src/data/worry-permissions.js';

function post(overrides = {}) {
  return {
    school: '한국초', grade: '4', class: '1', authorId: 'student-1', ...overrides,
  };
}

describe('derivePostDetailPermissions — canView (다른 반 게시글 접근 차단)', () => {
  it('같은 반 학생은 볼 수 있다', () => {
    const activeUser = { id: 'student-1', school: '한국초', grade: '4', class: '1' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(true);
  });

  it('다른 반 학생은 볼 수 없다', () => {
    const activeUser = { id: 'student-9', school: '한국초', grade: '4', class: '2' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(false);
  });

  it('다른 학교 학생은 볼 수 없다', () => {
    const activeUser = { id: 'student-9', school: '다른초', grade: '4', class: '1' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(false);
  });

  it('grade/class가 숫자 vs 문자열로 저장돼도 같은 반이면 볼 수 있다', () => {
    const activeUser = { id: 'student-1', school: '한국초', grade: 4, class: 1 };
    expect(derivePostDetailPermissions(post({ grade: '4', class: '1' }), activeUser).canView).toBe(true);
  });

  it('같은 반 담임교사는 볼 수 있다', () => {
    const activeUser = { id: 'teacher-1', isTeacher: true, school: '한국초', grade: '4', class: '1' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(true);
  });

  it('다른 반 담임교사는 볼 수 없다', () => {
    const activeUser = { id: 'teacher-2', isTeacher: true, school: '한국초', grade: '4', class: '2' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(false);
  });

  it('관리자는 어떤 반이든 볼 수 있다', () => {
    const activeUser = { id: 'admin', isAdmin: true, school: '다른초', grade: '9', class: '9' };
    expect(derivePostDetailPermissions(post(), activeUser).canView).toBe(true);
  });
});
