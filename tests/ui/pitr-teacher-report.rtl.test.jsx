// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PitrTeacherReport } from '../../src/ui/teacher-pitr/PitrTeacherReport.jsx';

describe('PitrTeacherReport', () => {
  const analysis = {
    summary: '종합 요약입니다.',
    riskLevel: 'normal',
    areas: {
      stress: { observed: '비가 많음', interpretation: '스트레스 가설', note: '대화' },
      resources: { observed: '우산', interpretation: '자원', note: '확인' },
      selfImage: {},
      additionalStressors: {},
      pdi: {},
    },
    strengths: ['표현함'],
    attentionPoints: [],
    conversationStarters: ['비는 어떤 느낌이니?'],
    supportPlan: ['도움 요청 연습'],
    safetyNote: '',
  };

  it('renders drawing, 5-area table, and diagnosis disclaimer', () => {
    render(<PitrTeacherReport test={{ student: { grade: 4, class: 1, number: 2, name: '민수' }, date: '2026-07-08', drawing: { pitr: 'data:x' }, responses: { q1: { question: '누구', answer: '나' } } }} analysis={analysis} />);
    expect(screen.getByText(/교사용 상세 리포트/)).toBeTruthy();
    expect(screen.getByText('비/날씨 스트레스 지표')).toBeTruthy();
    expect(screen.getByText(/진단이 아닙니다/)).toBeTruthy();
  });
});
