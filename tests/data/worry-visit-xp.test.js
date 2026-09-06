// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { recordWorryPostReadXp } from '../../src/data/worry-visit-xp.js';
import { XP_RULES } from '../../src/data/student-xp.js';

function makeDeps() {
  return {
    db: {},
    doc: vi.fn(() => ({ path: 'daily-ref' })),
    setDoc: vi.fn().mockResolvedValue(undefined),
  };
}

const student = { school: '한국초', grade: '4', class: '1', number: '1', id: 'student-1' };

describe('recordWorryPostReadXp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('학생이 글을 읽으면 오늘 날짜로 worryVisit 활동을 기록한다', async () => {
    const deps = makeDeps();
    const ok = await recordWorryPostReadXp(student, deps, { now: new Date(2026, 8, 6) });
    expect(ok).toBe(true);
    expect(deps.setDoc).toHaveBeenCalledWith(
      { path: 'daily-ref' },
      expect.objectContaining({ activity: 'worryVisit', date: '2026-09-06', points: XP_RULES.worryVisit }),
      { merge: true },
    );
  });

  it('기록 성공 시 다른 화면(학생 홈)이 새로고침하도록 커스텀 이벤트를 쏜다', async () => {
    const deps = makeDeps();
    const listener = vi.fn();
    window.addEventListener('maum:worry-visit-recorded', listener);
    await recordWorryPostReadXp(student, deps, { now: new Date(2026, 8, 6) });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('maum:worry-visit-recorded', listener);
  });

  it('교사/관리자 계정은 학생 활동으로 기록하지 않는다', async () => {
    const deps = makeDeps();
    const ok = await recordWorryPostReadXp({ ...student, isTeacher: true }, deps);
    expect(ok).toBe(false);
    expect(deps.setDoc).not.toHaveBeenCalled();
  });

  it('학생 식별 정보가 불완전하면 기록하지 않는다', async () => {
    const deps = makeDeps();
    const ok = await recordWorryPostReadXp({ school: '한국초' }, deps);
    expect(ok).toBe(false);
    expect(deps.setDoc).not.toHaveBeenCalled();
  });

  it('저장이 실패해도(권한 등) 예외를 던지지 않고 false를 반환한다', async () => {
    const deps = makeDeps();
    deps.setDoc.mockRejectedValue(new Error('permission-denied'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ok = await recordWorryPostReadXp(student, deps);
    expect(ok).toBe(false);
    warnSpy.mockRestore();
  });
});
