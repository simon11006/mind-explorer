// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => {
  const names = ['doc', 'getDoc', 'getDocs', 'setDoc', 'addDoc', 'updateDoc', 'deleteDoc', 'collection', 'query', 'where', 'orderBy', 'limit'];
  return { db: {}, ...Object.fromEntries(names.map((name) => [name, vi.fn()])) };
});
vi.mock('../../src/ui/pitr-module/pitr-flow-logic.js', () => ({ callPitrGemini: vi.fn() }));
vi.mock('../../src/ui/kfd-module/kfd-flow-logic.js', () => ({ callKfdGemini: vi.fn() }));
// 검사를 찾지 못하면 '목록으로' 버튼이 있는 안내 화면이 나온다 — 닫기 동작만 확인한다.
vi.mock('../../src/data/test-results-repository.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchTestResult: vi.fn().mockResolvedValue(null),
}));

import { openPitrTeacherReport } from '../../src/ui/teacher-pitr/mount.js';
import { openKfdTeacherReport } from '../../src/ui/teacher-kfd/mount.js';

describe.each([
  ['빗속의 사람', openPitrTeacherReport],
  ['가족화', openKfdTeacherReport],
])('%s 교사용 보고서 닫기', (_name, openReport) => {
  let showTab;
  let goBack;

  beforeEach(() => {
    document.body.innerHTML = '<div id="tab-content"></div>';
    showTab = vi.fn();
    goBack = vi.fn();
    window.TeacherDashboard = { showTab };
    window.goBackToTestsTab = goBack;
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    delete window.TeacherDashboard;
    delete window.goBackToTestsTab;
  });

  const close = () => fireEvent.click(
    [...document.querySelectorAll('button')].find((button) => button.textContent === '목록으로'),
  );

  it('학생 관리에서 열었으면 학생 관리로 돌아가고, 그다음 검사 결과에서 열면 검사 결과로 돌아간다', async () => {
    await act(async () => { await openReport('t1', { returnTab: 'students' }); });
    close();
    expect(showTab).toHaveBeenCalledWith('students');
    expect(goBack).not.toHaveBeenCalled();

    await act(async () => { await openReport('t1'); });
    close();
    expect(showTab).toHaveBeenCalledTimes(1);
    expect(goBack).toHaveBeenCalledTimes(1);
  });
});
