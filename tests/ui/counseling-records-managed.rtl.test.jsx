// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, screen, waitFor } from '@testing-library/react';
import { RecordsViewManaged, resetRecordsViewState } from '../../src/ui/teacher-counseling/RecordsViewManaged.jsx';
import { PastCounselingRecordForm } from '../../src/ui/teacher-counseling/PastCounselingRecordForm.jsx';

afterEach(cleanup);
beforeEach(() => resetRecordsViewState());

const now = new Date(2026, 10, 11); // 2026-11-11
const records = [
  { id: 'r1', date: '2026-03-05', time: '10:00', studentNumber: '1', studentName: '가', topic: '기타', status: 'completed', result: 'resolved' },
  { id: 'r2', date: '2026-11-03', time: '09:00', studentNumber: '2', studentName: '나', topic: '기타', status: 'completed', result: 'follow-up', counselee: 'parent', parentRelation: '어머니' },
  { id: 'r3', date: '2027-02-20', time: '09:00', studentNumber: '3', studentName: '다', topic: '기타', status: 'completed', result: 'improved' },
  { id: 'r4', date: '2026-02-20', time: '09:00', studentNumber: '4', studentName: '라', topic: '기타', status: 'completed', result: 'improved' },
];
const buildViewModel = (r) => ({ id: r.id, studentNumber: r.studentNumber, displayName: r.studentName, topic: r.topic, statusClass: 'completed' });
const names = () => Array.from(document.querySelectorAll('.student-name-horizontal')).map((e) => e.textContent);

describe('RecordsViewManaged', () => {
  it('기본은 이번 달, 학부모 상담은 배지로 표시', () => {
    render(<RecordsViewManaged completedRecords={records} buildViewModel={buildViewModel} now={now} />);
    expect(screen.getByText(/2026년 11월 상담 기록/)).toBeTruthy();
    expect(names()).toEqual(['2번 나👪 학부모(어머니)']);
  });

  it('학년도 전체: 3월~다음 해 2월을 월별로 묶어 보여준다', () => {
    render(<RecordsViewManaged completedRecords={records} buildViewModel={buildViewModel} now={now} />);
    fireEvent.click(screen.getByText('학년도 전체'));
    expect(screen.getByText(/2026학년도 상담 기록 \(3건\)/)).toBeTruthy();
    expect(screen.getByText('2026.3 ~ 2027.2')).toBeTruthy();
    const headings = Array.from(document.querySelectorAll('.records-month-heading')).map((e) => e.textContent);
    expect(headings).toEqual(['2026년 3월 (1건)', '2026년 11월 (1건)', '2027년 2월 (1건)']);
    fireEvent.click(screen.getByLabelText('이전 학년도'));
    expect(screen.getByText(/2025학년도 상담 기록 \(1건\)/)).toBeTruthy();
  });

  it('필터와 내려받기: 보고 있는 목록만 CSV로', () => {
    const download = vi.fn();
    render(<RecordsViewManaged completedRecords={records} buildViewModel={buildViewModel} now={now} classLabel="4학년2반" download={download} />);
    fireEvent.click(screen.getByText('학년도 전체'));
    fireEvent.change(document.querySelector('.records-filter select'), { target: { value: 'improved' } });
    expect(screen.getByText(/2026학년도 상담 기록 \(1건\)/)).toBeTruthy();
    fireEvent.click(screen.getByText(/내려받기/));
    expect(download).toHaveBeenCalledTimes(1);
    const [fileName, csv] = download.mock.calls[0];
    expect(fileName).toBe('상담기록_4학년2반_2026학년도.csv');
    expect(csv.split('\r\n')).toHaveLength(2);
    expect(csv).toContain('2027-02-20');
  });

  it('지난 상담 바로 기록 버튼', () => {
    const onAddPastRecord = vi.fn();
    render(<RecordsViewManaged completedRecords={[]} now={now} onAddPastRecord={onAddPastRecord} />);
    fireEvent.click(screen.getByText(/지난 상담 바로 기록/));
    expect(onAddPastRecord).toHaveBeenCalled();
  });
});

describe('PastCounselingRecordForm', () => {
  const students = [{ number: '1', name: '가' }, { number: '2', name: '나' }, { number: '3', name: '다' }];

  it('학생·날짜·내용을 적어 바로 제출한다', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const { container } = render(
      <PastCounselingRecordForm today="2026-11-11" loadStudents={() => Promise.resolve(students)} onSubmit={onSubmit} />,
    );
    await waitFor(() => expect(container.querySelectorAll('#past-student option').length).toBe(4));
    fireEvent.change(container.querySelector('#past-student'), { target: { value: '2|나' } });
    fireEvent.change(screen.getByLabelText('관련 학생'), { target: { value: '3번 다' } });

    fireEvent.click(screen.getByRole('radio', { name: /학부모/ }));
    fireEvent.change(container.querySelector('[name="parentRelation"]'), { target: { value: '아버지' } });
    fireEvent.change(container.querySelector('[name="topic"]'), { target: { value: '가족문제' } });
    fireEvent.change(container.querySelector('[name="date"]'), { target: { value: '2026-10-02' } });
    fireEvent.change(container.querySelector('[name="summary"]'), { target: { value: '전화 상담' } });
    fireEvent.change(container.querySelector('[name="result"]'), { target: { value: 'ongoing' } });
    fireEvent.submit(container.querySelector('form'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      student: '2|나', counselee: 'parent', parentRelation: '아버지', topic: '가족문제',
      date: '2026-10-02', summary: '전화 상담', result: 'ongoing', location: '교실',
      relatedStudents: [{ number: '3', name: '다' }],
    });
    expect(container.querySelector('[name="date"]').getAttribute('max')).toBe('2026-11-11');
  });
});

describe('PastCounselingRecordForm 날짜', () => {
  it('달력에서 누른 날짜가 상담 날짜로 채워진다(오늘 이후는 고를 수 없음)', () => {
    const { container } = render(<PastCounselingRecordForm today="2026-11-11" defaultDate="2026-11-05" />);
    const date = container.querySelector('[name="date"]');
    expect(date.value).toBe('2026-11-05');
    expect(date.getAttribute('max')).toBe('2026-11-11');
  });
});

describe('상담 기록 카드의 지도 내용', () => {
  it('목록 카드에 교사 지도 내용과 관련 학생이 함께 보인다', () => {
    resetRecordsViewState();
    render(
      <RecordsViewManaged
        now={now}
        buildViewModel={buildViewModel}
        completedRecords={[{
          id: 'g1', date: '2026-11-10', time: '12:30', studentNumber: '8', studentName: '윤승유', topic: '친구관계',
          status: 'completed', summary: '장난 중 다툼', teacherOpinion: '서로 사과하도록 지도함',
          relatedStudents: [{ number: '5', name: '김온유' }],
        }]}
      />,
    );
    expect(document.querySelector('.record-guidance').textContent).toBe('🧑‍🏫 지도 내용서로 사과하도록 지도함');
    expect(screen.getByText('5번 김온유')).toBeTruthy();
  });
});
