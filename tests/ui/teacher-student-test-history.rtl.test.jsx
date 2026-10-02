// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { TeacherStudentTestHistory, formatRecordDate } from '../../src/ui/teacher-student-tests/TeacherStudentTestHistory.jsx';
import { splitSummaryTitle } from '../../src/ui/test-history-skeleton/summary-title.jsx';
import { returnToTeacherStudentDetail } from '../../src/ui/teacher-student-tests/return-to-detail.js';

afterEach(cleanup);

/*
 * 교사 대시보드 > 학생 상세 > '개별검사기록(학생용)'.
 * 예전 화면에는 가족 그림(KFD)·비 내리는 날(PITR) 검사가 없었고, 학생이 보는 화면과 모양도 달랐다.
 */
const student = { school: '처인초', grade: '4', class: '1', number: 1, name: '권하진' };
const results = {
  sct: [{ id: 's1', date: '2026-09-29', student: { name: '권하진' } }],
  htp: [],
  personality: [{ id: 'p1', timestamp: '2026-09-30T02:40:52.940Z', name: '권하진' }],
  relationship: [{ id: 'r1', testDate: { seconds: Date.parse('2026-09-03T03:00:00Z') / 1000 } }],
};
const drawingTests = {
  kfd: [{ id: 'k1', date: '2026-09-29', studentInfo: { name: '권하진' } }],
  pitr: [{ id: 'q1', date: '2026-10-02', student: { name: '권하진' } }],
};

async function renderHistory(extra = {}) {
  const loadDrawingTests = vi.fn().mockResolvedValue(drawingTests);
  const view = render(<TeacherStudentTestHistory student={student} results={results} loadDrawingTests={loadDrawingTests} {...extra} />);
  await act(async () => {});
  return { ...view, loadDrawingTests };
}

describe('TeacherStudentTestHistory', () => {
  it('여섯 가지 검사를 모두 보여 준다 — 가족 그림과 비 내리는 날 포함', async () => {
    const { container, loadDrawingTests } = await renderHistory();
    expect(loadDrawingTests).toHaveBeenCalledWith(student);
    expect(container.querySelectorAll('.test-type-summary')).toHaveLength(6);
    expect(container.querySelector('.kfd-column .test-card')).toBeTruthy();
    expect(container.querySelector('.pitr-column .test-card')).toBeTruthy();
    expect(container.querySelector('.kfd-summary .test-type-summary-count').textContent).toBe('1개');
    expect(container.querySelector('.htp-summary .test-type-summary-count').textContent).toBe('0개');
  });

  it('학생 화면과 같은 구조(통계 칸 + 2열 카드)이고, 학생 화면과 겹치는 id는 쓰지 않는다', async () => {
    const { container } = await renderHistory();
    expect(container.querySelector('.two-column-test-history-container')).toBeTruthy();
    expect(container.querySelectorAll('.two-column-test-content')).toHaveLength(3);
    expect(container.querySelector('[id]')).toBeNull();
  });

  it('날짜는 다른 검사와 같은 표기(2026.09.29)로 보여 준다', async () => {
    const { container } = await renderHistory();
    expect(container.querySelector('.sct-column .test-card-date').textContent).toBe('2026.09.29');
    expect(container.querySelector('.personality-column .test-card-date').textContent).toBe('2026.09.30');
    expect(container.querySelector('.relationship-column .test-card-date').textContent).toBe('2026.09.03');
    expect(container.querySelector('.pitr-column .test-card-date').textContent).toBe('2026.10.02');
  });

  it("'결과 보기'는 검사 종류와 그 검사 문서를 넘긴다", async () => {
    const onView = vi.fn();
    const { container } = await renderHistory({ onView });
    fireEvent.click(container.querySelector('.kfd-column .test-card-btn'));
    fireEvent.click(container.querySelector('.sct-column .test-card-btn'));
    expect(onView.mock.calls).toEqual([['kfd', drawingTests.kfd[0]], ['sct', results.sct[0]]]);
  });

  it('기본 동작: 가족 그림·비 내리는 날은 학생용 결과지를 교사 보기로 연다', async () => {
    window.showKfdResult = vi.fn();
    window.showPitrResult = vi.fn();
    const { container } = await renderHistory();
    fireEvent.click(container.querySelector('.kfd-column .test-card-btn'));
    fireEvent.click(container.querySelector('.pitr-column .test-card-btn'));
    expect(window.showKfdResult).toHaveBeenCalledWith(drawingTests.kfd[0], { teacherView: true });
    expect(window.showPitrResult).toHaveBeenCalledWith(drawingTests.pitr[0], { teacherView: true });
    delete window.showKfdResult;
    delete window.showPitrResult;
  });

  it('기록 삭제 버튼은 검사 종류·문서·학생 이름을 넘긴다', async () => {
    const onDelete = vi.fn();
    const { container } = await renderHistory({ onDelete });
    fireEvent.click(container.querySelector('.pitr-column .tst-delete-btn'));
    expect(onDelete).toHaveBeenCalledWith('pitr', drawingTests.pitr[0], '권하진');
  });

  // 학생 상세의 '검사완료' 숫자(6종 합계)와 같은 값을 쓰도록, 호출부가 조회한 기록을 그대로 받는다.
  it('이미 조회된 그림 검사 기록을 받으면 다시 조회하지 않는다', () => {
    const loadDrawingTests = vi.fn();
    const { container } = render(
      <TeacherStudentTestHistory student={student} results={results} drawingTests={drawingTests} loadDrawingTests={loadDrawingTests} />,
    );
    expect(loadDrawingTests).not.toHaveBeenCalled();
    expect(container.querySelector('.kfd-column .test-card')).toBeTruthy();
    expect(container.querySelector('.pitr-summary .test-type-summary-count').textContent).toBe('1개');
  });

  it('기록이 없는 검사는 빈 상태 안내를 보여 준다', async () => {
    await renderHistory();
    expect(screen.getByText('아직 완료한 마음 그림여행 검사가 없어요')).toBeTruthy();
  });

  it('그림 검사 조회가 실패해도 나머지 기록은 보인다', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<TeacherStudentTestHistory student={student} results={results} loadDrawingTests={() => Promise.reject(new Error('x'))} />);
    await act(async () => {});
    expect(container.querySelector('.sct-column .test-card')).toBeTruthy();
    expect(container.querySelector('.kfd-column .no-test-message')).toBeTruthy();
    spy.mockRestore();
  });
});

describe('formatRecordDate', () => {
  it('시각 값은 한국 날짜로 바꾼다(오전 9시 전 검사가 전날로 보이지 않게)', () => {
    expect(formatRecordDate('2026-10-01T23:30:00Z')).toBe('2026.10.02');
    expect(formatRecordDate(undefined, '2026-09-29')).toBe('2026.09.29');
    expect(formatRecordDate(null, undefined)).toBe('날짜 미상');
  });
});

describe('통계 칸 제목 두 줄 나누기', () => {
  it('뜻이 끊기지 않는 자리에서 나눈다', () => {
    expect(splitSummaryTitle('생각 탐험수첩')).toEqual(['생각 탐험', '수첩']);
    expect(splitSummaryTitle('마음 그림여행')).toEqual(['마음 그림', '여행']);
    expect(splitSummaryTitle('비 내리는 날 내 마음 탐험')).toEqual(['비 내리는 날', '내 마음 탐험']);
    expect(splitSummaryTitle('우리 가족 그림탐험')).toEqual(['우리 가족', '그림 탐험']);
  });

  it('짧은 이름(성격돋보기)과 목록에 없는 제목(번역 등)은 그대로 한 줄', () => {
    expect(splitSummaryTitle('성격돋보기')).toEqual(['성격돋보기']);
    expect(splitSummaryTitle('Thought Notebook')).toEqual(['Thought Notebook']);
  });
});

describe('교사가 학생용 결과지에서 돌아가기', () => {
  const wait = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

  it('보던 학생 상세가 그대로 남아 있으면 화면만 되돌리고 학생 목록으로 가지 않는다', async () => {
    document.body.innerHTML = '<div id="tab-content"><button class="detail-tab" data-tab="tests"></button><div class="teacher-student-test-history-root"></div></div>';
    const tabClick = vi.fn();
    document.querySelector('.detail-tab').addEventListener('click', tabClick);
    window.navigateToScreen = vi.fn();
    window.TeacherDashboard = { showTab: vi.fn() };
    window.showStudentDetail = vi.fn();

    returnToTeacherStudentDetail({ delayMs: 0 });
    await wait();

    expect(window.navigateToScreen).toHaveBeenCalledWith('teacher-dashboard');
    expect(tabClick).toHaveBeenCalledTimes(1); // 개별검사기록 탭을 다시 켠다
    expect(window.showStudentDetail).not.toHaveBeenCalled();
    expect(window.TeacherDashboard.showTab).not.toHaveBeenCalled();
  });

  it('탭 내용이 다시 그려졌다면 보던 학생의 상세를 다시 연다', async () => {
    document.body.innerHTML = '<div id="tab-content"></div>';
    window.navigateToScreen = vi.fn();
    window.TeacherDashboard = { showTab: vi.fn() };
    window.currentDetailStudent = { number: 1, name: '권하진' };
    window.showStudentDetail = vi.fn().mockResolvedValue(undefined);

    returnToTeacherStudentDetail({ delayMs: 0 });
    await wait();

    expect(window.showStudentDetail).toHaveBeenCalledWith(window.currentDetailStudent);
    expect(window.TeacherDashboard.showTab).not.toHaveBeenCalled();
    delete window.currentDetailStudent;
  });
});
