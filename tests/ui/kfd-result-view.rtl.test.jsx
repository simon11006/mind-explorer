// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { KfdResultView } from '../../src/ui/kfd-result/KfdResultView.jsx';

afterEach(cleanup);

const analysis = {
  greeting: '탐험 완료!', familyStrengths: ['서로 웃어요', '함께 놀아요'],
  heartMessage: '마음이 참 따뜻하구나', familyActivity: '보드게임 해보기', cheerMessage: '멋져!',
};

describe('KfdResultView', () => {
  it('분석 결과의 모든 섹션을 렌더링한다', () => {
    render(<KfdResultView analysis={analysis} drawing="data:image/png;base64,x" studentName="권율" />);
    expect(screen.getByText(/탐험 완료!/)).toBeTruthy();
    expect(screen.getByText(/서로 웃어요/)).toBeTruthy();
    expect(screen.getByText(/보드게임/)).toBeTruthy();
  });
  it('그림이 흑백 필터 없이 원본(이미 그레이스케일)으로 표시된다', () => {
    const { container } = render(<KfdResultView analysis={analysis} drawing="data:x" studentName="권율" />);
    expect(container.querySelector('img.kfd-result-drawing').getAttribute('src')).toBe('data:x');
  });
});
