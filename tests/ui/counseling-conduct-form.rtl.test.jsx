// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, waitFor, screen } from '@testing-library/react';
import { CounselingConductForm, CounselingEditForm, CounselingRecordExtras } from '../../src/ui/teacher-counseling/CounselingConductForm.jsx';
import { buildCounselingConductUpdate, buildCounselingEditUpdate, getCounselingTimeSlots, formatRelatedStudents, parseRelatedStudentsText } from '../../src/data/counseling-view-model.js';

afterEach(cleanup);

const schedule = {
  id: 'rec1', studentNumber: '8', studentName: '윤승유', topic: '친구관계',
  date: '2026-11-10', time: '12:30', location: '교실',
};

const students = [
  { number: '8', name: '윤승유' },
  { number: '3', name: '김하늘' },
  { number: '12', name: '박지민' },
];

describe('CounselingConductForm', () => {
  it('관련 학생은 한 줄 직접 입력 칸이다', () => {
    const { container } = render(<CounselingConductForm schedule={schedule} />);
    const input = screen.getByLabelText('관련 학생');
    expect(input.tagName).toBe('INPUT');
    expect(input.getAttribute('type')).toBe('text');
    expect(container.querySelectorAll('.related-student-chip')).toHaveLength(0);
  });

  it('제출 시 요약·교사 의견·관련 학생을 onSubmit으로 넘긴다', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const { container } = render(<CounselingConductForm schedule={schedule} isPastCounseling onSubmit={onSubmit} />);
    expect(container.textContent).toContain('(늦은 기록)');

    fireEvent.change(screen.getByLabelText('관련 학생'), { target: { value: '12번 박지민, 2반 이도윤' } });
    fireEvent.change(container.querySelector('[name="summary"]'), { target: { value: '친구와 다툼' } });
    fireEvent.change(container.querySelector('[name="result"]'), { target: { value: 'improved' } });
    fireEvent.change(container.querySelector('[name="teacherOpinion"]'), { target: { value: '서로 사과하도록 지도함' } });
    fireEvent.submit(container.querySelector('form'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const data = onSubmit.mock.calls[0][0];
    expect(data.summary).toBe('친구와 다툼');
    expect(data.result).toBe('improved');
    expect(data.teacherOpinion).toBe('서로 사과하도록 지도함');
    expect(data.relatedStudentsText).toBeUndefined();
    expect(data.relatedStudents).toEqual([
      { number: '12', name: '박지민' },
      { number: null, name: '2반 이도윤' },
    ]);
  });

  it('일정 삭제·닫기 버튼이 콜백을 부른다', () => {
    const onDeleteSchedule = vi.fn();
    const onClose = vi.fn();
    render(<CounselingConductForm schedule={schedule} onDeleteSchedule={onDeleteSchedule} onClose={onClose} />);
    fireEvent.click(screen.getByText(/일정 삭제/));
    fireEvent.click(screen.getByText('닫기'));
    expect(onDeleteSchedule).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});

describe('CounselingRecordExtras', () => {
  it('값이 없으면 아무것도 그리지 않는다', () => {
    const { container } = render(<CounselingRecordExtras record={{}} />);
    expect(container.innerHTML).toBe('');
  });

  it('보고서 형식으로 관련 학생과 교사 의견을 보여준다', () => {
    const { container } = render(
      <CounselingRecordExtras variant="report" record={{ relatedStudents: [{ number: '3', name: '김하늘' }], teacherOpinion: '지도함' }} />,
    );
    expect(container.textContent).toContain('3번 김하늘');
    expect(container.textContent).toContain('교사 의견 및 지도 내용');
    expect(container.textContent).toContain('지도함');
  });
});

describe('parseRelatedStudentsText', () => {
  it('번호가 있으면 번호와 이름으로, 없으면 이름만', () => {
    expect(parseRelatedStudentsText('3번 김하늘, 박지민\n12 이서연、 3번 김하늘')).toEqual([
      { number: '3', name: '김하늘' },
      { number: null, name: '박지민' },
      { number: '12', name: '이서연' },
    ]);
    expect(parseRelatedStudentsText('')).toEqual([]);
    expect(parseRelatedStudentsText('2반 이도윤')).toEqual([{ number: null, name: '2반 이도윤' }]);
  });
});

describe('buildCounselingConductUpdate', () => {
  it('새 칸을 포함한 완료 payload를 만든다', () => {
    const now = new Date('2026-11-11T00:00:00Z');
    const u = buildCounselingConductUpdate({
      summary: 's', result: 'follow-up', studentCondition: '', notes: '', nextDate: '2026-11-20',
      teacherOpinion: '  의견  ', relatedStudents: [{ number: 3, name: '김하늘' }, { number: '3', name: '김하늘' }, { name: ' ' }],
    }, { teacherName: '선생님', now });
    expect(u).toEqual({
      status: 'completed', summary: 's', result: 'follow-up', studentCondition: null, notes: null,
      counselee: 'student', parentRelation: null,
      relatedStudents: [{ number: '3', name: '김하늘' }], teacherOpinion: '의견',
      followUpNeeded: true, nextDate: '2026-11-20', completedAt: now.toISOString(), updatedBy: '선생님',
    });
  });

  it('교사 의견이 비면 null, 관련 학생이 없으면 빈 배열', () => {
    const u = buildCounselingConductUpdate({ summary: 's', result: 'resolved' });
    expect(u.teacherOpinion).toBeNull();
    expect(u.relatedStudents).toEqual([]);
    expect(u.updatedBy).toBe('Unknown');
    expect(formatRelatedStudents(undefined)).toBe('');
  });
});

describe('CounselingEditForm', () => {
  const record = {
    id: 'rec9', studentNumber: '8', studentName: '윤승유', topic: '친구관계',
    date: '2026-11-10', time: '12:40', location: '교실', summary: '기존 내용', result: 'improved',
    studentCondition: 'good', notes: '메모', nextDate: '2026-11-20',
    relatedStudents: [{ number: '3', name: '김하늘' }, { number: null, name: '2반 이도윤' }],
    teacherOpinion: '기존 의견',
  };

  it('저장된 값(시간·관련 학생·교사 의견)을 미리 채운다', () => {
    const { container } = render(<CounselingEditForm record={record} />);
    expect(container.querySelector('[name="time"]').value).toBe('12:40');
    expect(container.querySelector('[name="teacherOpinion"]').value).toBe('기존 의견');
    expect(screen.getByLabelText('관련 학생').value).toBe('3번 김하늘, 2반 이도윤');
  });

  it('추가 상담 필요일 때만 다음 상담 예정일이 보이고, 숨겨져도 값은 제출된다', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const { container } = render(<CounselingEditForm record={record} onSubmit={onSubmit} />);
    const nextSection = container.querySelector('[name="nextDate"]').closest('.form-section');
    expect(nextSection.hidden).toBe(true);
    fireEvent.change(container.querySelector('[name="result"]'), { target: { value: 'follow-up' } });
    expect(nextSection.hidden).toBe(false);
    fireEvent.change(container.querySelector('[name="result"]'), { target: { value: 'resolved' } });

    fireEvent.change(screen.getByLabelText('관련 학생'), { target: { value: '3번 김하늘' } });
    fireEvent.change(container.querySelector('[name="teacherOpinion"]'), { target: { value: '새 의견' } });
    fireEvent.submit(container.querySelector('form'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const data = onSubmit.mock.calls[0][0];
    expect(data.result).toBe('resolved');
    expect(data.nextDate).toBe('2026-11-20');
    expect(data.time).toBe('12:40');
    expect(data.teacherOpinion).toBe('새 의견');
    expect(data.relatedStudents).toEqual([{ number: '3', name: '김하늘' }]);
  });
});

describe('getCounselingTimeSlots / buildCounselingEditUpdate', () => {
  it('목록에 없는 저장 시간은 앞에 넣어 유지한다', () => {
    const slots = getCounselingTimeSlots('07:10');
    expect(slots[0]).toBe('07:10');
    expect(slots).toContain('08:30');
    expect(slots[slots.length - 1]).toBe('17:00');
    expect(getCounselingTimeSlots('12:40').filter((t) => t === '12:40')).toHaveLength(1);
  });

  it('수정 payload에 새 칸을 포함한다', () => {
    const now = new Date('2026-11-11T00:00:00Z');
    const u = buildCounselingEditUpdate({
      date: '2026-11-10', time: '12:40', location: '교실', summary: 's', result: 'resolved',
      relatedStudents: [{ number: '3', name: '김하늘' }], teacherOpinion: '', nextDate: '',
    }, { teacherName: 'T', now });
    expect(u).toMatchObject({
      relatedStudents: [{ number: '3', name: '김하늘' }], teacherOpinion: null, nextDate: null,
      followUpNeeded: false, updatedAt: now.toISOString(), updatedBy: 'T',
    });
  });
});
