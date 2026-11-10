// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, waitFor, screen } from '@testing-library/react';
import { CounselingConductForm, CounselingRecordExtras } from '../../src/ui/teacher-counseling/CounselingConductForm.jsx';
import { buildCounselingConductUpdate, formatRelatedStudents } from '../../src/data/counseling-view-model.js';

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
  it('관련 학생 목록에서 본인을 빼고 번호순으로 보여준다', async () => {
    render(<CounselingConductForm schedule={schedule} loadStudents={() => Promise.resolve(students)} />);
    await waitFor(() => expect(screen.getByText('3번 김하늘')).toBeTruthy());
    const chips = Array.from(document.querySelectorAll('.related-student-chip')).map((b) => b.textContent);
    expect(chips).toEqual(['3번 김하늘', '12번 박지민']);
  });

  it('제출 시 요약·교사 의견·관련 학생을 onSubmit으로 넘긴다', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const { container } = render(
      <CounselingConductForm schedule={schedule} isPastCounseling loadStudents={() => Promise.resolve(students)} onSubmit={onSubmit} />,
    );
    await waitFor(() => expect(screen.getByText('12번 박지민')).toBeTruthy());
    expect(container.textContent).toContain('(늦은 기록)');

    fireEvent.click(screen.getByText('12번 박지민'));
    const extra = screen.getByLabelText('관련 학생 직접 입력');
    fireEvent.change(extra, { target: { value: '2반 이도윤' } });
    fireEvent.click(screen.getByText('추가'));

    fireEvent.change(container.querySelector('[name="summary"]'), { target: { value: '친구와 다툼' } });
    fireEvent.change(container.querySelector('[name="result"]'), { target: { value: 'improved' } });
    fireEvent.change(container.querySelector('[name="teacherOpinion"]'), { target: { value: '서로 사과하도록 지도함' } });
    fireEvent.submit(container.querySelector('form'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const data = onSubmit.mock.calls[0][0];
    expect(data.summary).toBe('친구와 다툼');
    expect(data.result).toBe('improved');
    expect(data.teacherOpinion).toBe('서로 사과하도록 지도함');
    expect(data.relatedStudents).toEqual([
      { number: '12', name: '박지민' },
      { number: null, name: '2반 이도윤' },
    ]);
  });

  it('학생 목록 조회가 실패해도 직접 입력 칸은 남는다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CounselingConductForm schedule={schedule} loadStudents={() => Promise.reject(new Error('x'))} />);
    await waitFor(() => expect(screen.getByText(/학생 목록을 불러오지 못했습니다/)).toBeTruthy());
    expect(screen.getByLabelText('관련 학생 직접 입력')).toBeTruthy();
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

describe('buildCounselingConductUpdate', () => {
  it('새 칸을 포함한 완료 payload를 만든다', () => {
    const now = new Date('2026-11-11T00:00:00Z');
    const u = buildCounselingConductUpdate({
      summary: 's', result: 'follow-up', studentCondition: '', notes: '', nextDate: '2026-11-20',
      teacherOpinion: '  의견  ', relatedStudents: [{ number: 3, name: '김하늘' }, { number: '3', name: '김하늘' }, { name: ' ' }],
    }, { teacherName: '선생님', now });
    expect(u).toEqual({
      status: 'completed', summary: 's', result: 'follow-up', studentCondition: null, notes: null,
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
