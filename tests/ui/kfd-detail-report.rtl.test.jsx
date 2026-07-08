// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { KfdDetailReport } from '../../src/ui/teacher-kfd/KfdDetailReport.jsx';

afterEach(cleanup);

const mockTest = {
  drawing: 'data:image/png;base64,x',
  date: '2026-07-08',
  answers: [{ question: 'q1', answer: 'a1' }],
};

const mockAnalysis = {
  summary: '종합 요약입니다',
  riskLevel: 'normal',
  safetyNote: '',
  areas: {
    actions: { observed: '관찰1', interpretation: '해석1', note: '참고1' },
    styles: { observed: '', interpretation: '', note: '' },
    symbols: { observed: '', interpretation: '', note: '' },
    dynamics: { observed: '', interpretation: '', note: '' },
    figures: { observed: '', interpretation: '', note: '' },
  },
  strengths: ['강점1'],
  attentionPoints: [],
  homeConnection: ['가정연계1'],
};

describe('KfdDetailReport', () => {
  it('진단 아님 고지문이 항상 표시된다', () => {
    render(<KfdDetailReport test={mockTest} analysis={mockAnalysis} onClose={() => {}} />);
    expect(screen.getByText(/진단이 아닙니다/)).toBeTruthy();
  });

  it('safetyNote가 빈 문자열이면 안전 안내 박스를 렌더하지 않는다', () => {
    const { container } = render(
      <KfdDetailReport test={mockTest} analysis={{ ...mockAnalysis, safetyNote: '' }} onClose={() => {}} />
    );
    expect(container.querySelector('.kfd-safety-note')).toBeNull();
  });

  it('safetyNote가 있으면 안전 안내 박스를 렌더한다', () => {
    render(
      <KfdDetailReport
        test={mockTest}
        analysis={{ ...mockAnalysis, safetyNote: '전문기관 상담 연계를 권고합니다' }}
        onClose={() => {}}
      />
    );
    expect(screen.getByText(/전문기관 상담 연계/)).toBeTruthy();
  });

  it('5개 영역이 관찰/해석을 구분해 렌더한다', () => {
    const { container } = render(<KfdDetailReport test={mockTest} analysis={mockAnalysis} onClose={() => {}} />);
    expect(screen.getByText(/관찰1/)).toBeTruthy();
    expect(screen.getByText(/해석1/)).toBeTruthy();
    expect(container.querySelector('.kfd-area-observed')).toBeTruthy();
    expect(container.querySelector('.kfd-area-interpretation')).toBeTruthy();
  });

  it('riskLevel 배지와 요약을 렌더한다', () => {
    render(<KfdDetailReport test={mockTest} analysis={mockAnalysis} onClose={() => {}} />);
    expect(screen.getByText(/종합 요약입니다/)).toBeTruthy();
    expect(screen.getByText('성장중')).toBeTruthy();
  });

  it('강점/가정 연계 리스트를 렌더한다', () => {
    render(<KfdDetailReport test={mockTest} analysis={mockAnalysis} onClose={() => {}} />);
    expect(screen.getByText('강점1')).toBeTruthy();
    expect(screen.getByText('가정연계1')).toBeTruthy();
  });
});
