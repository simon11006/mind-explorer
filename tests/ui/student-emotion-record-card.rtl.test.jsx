// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { StudentEmotionRecordCard } from '../../src/ui/teacher-today/StudentEmotionRecordCard.jsx';

afterEach(cleanup);

describe('StudentEmotionRecordCard', () => {
  it('번호/이름/감정아이콘+감정명/강도막대/이유를 렌더한다', () => {
    const record = { studentNumber: 7, studentName: '박영희', emotion: '행복해', intensity: 5, reason: '시험을 잘 봤어요' };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.textContent).toContain('7번');
    expect(container.textContent).toContain('박영희');
    expect(container.textContent).toContain('행복해');
    expect(container.textContent).toContain('시험을 잘 봤어요');
    expect(container.querySelector('.intensity-fill').style.width).toBe('100%');
  });

  it('이유가 없으면 이유 블록을 렌더하지 않는다', () => {
    const record = { studentNumber: 1, studentName: '김철수', emotion: '슬퍼', intensity: 2 };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.querySelector('.student-reason')).toBeNull();
  });

  it('강도 2는 강도막대를 40%로 채운다', () => {
    const record = { studentNumber: 1, studentName: '김철수', emotion: '슬퍼', intensity: 2 };
    const { container } = render(<StudentEmotionRecordCard record={record} />);
    expect(container.querySelector('.intensity-fill').style.width).toBe('40%');
  });
});
