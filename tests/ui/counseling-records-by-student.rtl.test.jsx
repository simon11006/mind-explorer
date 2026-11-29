// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import { RecordsViewManaged, resetRecordsViewState } from '../../src/ui/teacher-counseling/RecordsViewManaged.jsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
beforeEach(() => resetRecordsViewState());

const now = new Date(2026, 10, 11);
const base = { time: '10:00', topic: '기타', status: 'completed' };
const records = [
  { ...base, id: 'r1', date: '2026-03-05', studentNumber: '1', studentName: '가', result: 'resolved' },
  { ...base, id: 'r2', date: '2026-11-03', studentNumber: '2', studentName: '나', result: 'follow-up' },
  { ...base, id: 'r5', date: '2024-05-01', studentNumber: '1', studentName: '가', result: 'follow-up', followUpNeeded: true },
  { ...base, id: 'r6', date: '2026-06-01', studentNumber: '2', studentName: '나', relatedStudents: [{ number: '1', name: '가' }] },
];
const roster = [{ number: 1, name: '가' }, { number: 2, name: '나' }, { number: 5, name: '마' }];
const loadStudents = () => Promise.resolve(roster);
const buildViewModel = (r) => ({
  id: r.id, studentNumber: r.studentNumber, displayName: r.studentName, topic: r.topic, statusClass: 'completed',
});

const ids = (root = document) => Array.from(root.querySelectorAll('[data-record-id]')).map((e) => e.dataset.recordId);
const filter = () => document.querySelector('.records-filter select');
const picker = () => screen.getByLabelText('학생 선택');
const options = () => Array.from(picker().querySelectorAll('option')).filter((o) => o.value);
const pickStudent = (label) => fireEvent.change(picker(), {
  target: { value: options().find((o) => o.textContent.startsWith(label)).value },
});
const waitForRoster = () => screen.findByRole('option', { name: /5번 마/ });

function renderView(props = {}) {
  return render(
    <RecordsViewManaged
      completedRecords={records}
      buildViewModel={buildViewModel}
      now={now}
      classLabel="4학년2반"
      loadStudents={loadStudents}
      {...props}
    />,
  );
}

async function openByStudent(props) {
  const view = renderView(props);
  fireEvent.click(screen.getByText('학생별'));
  await waitForRoster();
  return view;
}

describe('상담 기록 학생별 보기', () => {
  it('고르기 전에는 안내만, 고르면 기간과 상관없이 모든 기록이 보인다', async () => {
    await openByStudent();
    expect(screen.getByText('학생을 선택해주세요')).toBeTruthy();
    expect(ids()).toEqual([]);
    expect(screen.queryByLabelText('이전 달')).toBeNull();

    expect(options().map((o) => o.textContent)).toEqual(['1번 가 (2건)', '2번 나 (2건)', '5번 마 (0건)']);
    pickStudent('1번 가');
    expect(picker().selectedOptions[0].textContent).toBe('1번 가 (2건)');
    expect(screen.getByText(/1번 가 상담 기록 \(2건\)/)).toBeTruthy();
    expect(ids()).toEqual(['r5', 'r1', 'r6']);
    expect(ids(document.querySelector('.records-related-section'))).toEqual(['r6']);
  });

  it('기록이 없는 학생도 고를 수 있다', async () => {
    await openByStudent();
    pickStudent('5번 마');
    expect(screen.getByText('아직 상담 기록이 없어요')).toBeTruthy();
  });

  it('월별에서 쓰던 필터가 학생 기록을 가리지 않고, 학생을 바꾸면 다시 전체가 보인다', async () => {
    renderView();
    fireEvent.change(filter(), { target: { value: 'improved' } });
    fireEvent.click(screen.getByText('학생별'));
    await waitForRoster();
    pickStudent('1번 가');
    expect(filter().value).toBe('all');
    fireEvent.change(filter(), { target: { value: 'resolved' } });
    expect(ids()).toEqual(['r1']);
    pickStudent('2번 나');
    expect(ids()).toEqual(['r6', 'r2']);
    fireEvent.click(screen.getByText('월별'));
    expect(filter().value).toBe('improved');
    expect(screen.getByText(/2026년 11월 상담 기록/)).toBeTruthy();
  });

  it('내려받기는 그 학생 본인의 기록만 담는다', async () => {
    const download = vi.fn();
    await openByStudent({ download });
    pickStudent('1번 가');
    fireEvent.click(screen.getByRole('button', { name: /내려받기/ }));
    const [fileName, csv] = download.mock.calls[0];
    expect(fileName).toBe('상담기록_4학년2반_1번_가.csv');
    expect(csv.split('\r\n')).toHaveLength(3);
    expect(csv).not.toContain('2026-06-01');
  });

  it('명단에 없는 예전 학생의 카드에 지금 같은 번호인 학생 이름을 쓰지 않는다', async () => {
    await openByStudent({
      completedRecords: [{ ...records[0], studentName: '졸업생' }],
      buildViewModel: (r) => ({ ...buildViewModel(r), displayName: '가' }),
    });
    expect(picker().querySelector('optgroup').label).toBe('현재 명단에 없음');
    pickStudent('1번 졸업생');
    expect(document.querySelector('.student-name-horizontal').textContent).toBe('1번 졸업생');
  });

  it('다시 열어도 고른 학생이 유지되고, 명단을 못 불러오면 기록 속 학생으로 보여준다', async () => {
    const { unmount } = await openByStudent();
    pickStudent('2번 나');
    unmount();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderView({ loadStudents: () => Promise.reject(new Error('x')) });
    expect(await screen.findByText(/2번 나 상담 기록 \(2건\)/)).toBeTruthy();
  });
});
