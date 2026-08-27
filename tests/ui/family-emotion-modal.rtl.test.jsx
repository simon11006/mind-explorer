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

// 2026-08-27: 카드 안에서 렌더하면 조상의 overflow:hidden / hover transform 때문에
// 팝업이 화면 아래에 반쯤 걸린 채 떴다. document.body 포털이라 이제 container가 아니라
// body에서 찾는다.
const q = (selector) => document.body.querySelector(selector);

describe('FamilyEmotionModal', () => {
  it('가족 제목·인원수·학생카드를 렌더한다', () => {
    render(<FamilyEmotionModal group={GROUP} onClose={() => {}} />);
    expect(document.body.textContent).toContain('슬프고 외로운 마음');
    expect(document.body.textContent).toContain('1명');
    expect(document.body.textContent).toContain('이영수');
  });

  it('오버레이를 document.body 바로 아래로 포털해 조상 카드 밖에서 띄운다', () => {
    const { container } = render(<FamilyEmotionModal group={GROUP} onClose={() => {}} />);
    const backdrop = q('.family-emotion-modal-backdrop');
    expect(backdrop).toBeTruthy();
    // 조상 카드(overflow:hidden) 안에 다시 들어가면 같은 문제가 재발한다.
    expect(backdrop.parentElement).toBe(document.body);
    expect(container.contains(backdrop)).toBe(false);
    expect(backdrop.getAttribute('aria-modal')).toBe('true');
  });

  it('배경(backdrop) 클릭 시 onClose를 호출한다', () => {
    const onClose = vi.fn();
    render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(q('.family-emotion-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('팝업 내부 클릭으로는 닫히지 않는다', () => {
    const onClose = vi.fn();
    render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(q('.family-emotion-modal-popup'));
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
    render(<FamilyEmotionModal group={GROUP} onClose={onClose} />);
    fireEvent.click(q('.modal-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
