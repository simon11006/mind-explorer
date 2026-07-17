// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { FamilyEmotionModal } from '../../src/ui/teacher-today/FamilyEmotionModal.jsx';

afterEach(cleanup);

const GROUP = {
  family: 'sad',
  title: '슬프고 외로운 마음',
  emoji: '😢',
  color: '#3B82F6',
  count: 1,
  records: [{ id: '1', studentNumber: 4, studentName: '이영수', emotion: '슬퍼', intensity: 3, reason: '' }],
};

describe('FamilyEmotionModal', () => {
  it('가족 제목·인원수·학생카드를 렌더한다', () => {
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={() => {}} />);
    expect(container.textContent).toContain('슬프고 외로운 마음');
    expect(container.textContent).toContain('1명');
    expect(container.textContent).toContain('이영수');
  });

  it('배경(backdrop) 클릭 시 onClose를 호출한다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.family-emotion-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('팝업 내부 클릭으로는 닫히지 않는다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.family-emotion-modal-popup'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Esc 키를 누르면 onClose를 호출한다', () => {
    const onClose = vi.fn();
    render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫기 버튼 클릭 시 onClose를 호출한다', () => {
    const onClose = vi.fn();
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(container.querySelector('.modal-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
