// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { PersonalityResultView } from '../../src/ui/personality-result/PersonalityResultView.jsx';
import { PersonalityInsightPanel } from '../../src/ui/personality-result/PersonalityInsightPanel.jsx';
import { getPersonalityQuestionsForAnswerCount } from '../../src/data/personality-questions-bank.js';

const REPORT_HTML = `
  <div class="personality-result-wrapper">
    <div class="personality-vertical-chart"><h3>차트</h3></div>
    <div class="personality-traits-detail"><h3>상세</h3></div>
  </div>
`;

afterEach(() => {
  cleanup();
  delete window.PersonalityModule;
});

describe('PersonalityResultView — insight 패널 삽입', () => {
  it('답안이 있으면 .personality-traits-detail 바로 앞에 패널을 삽입한다', () => {
    const questions = getPersonalityQuestionsForAnswerCount(60);
    window.PersonalityModule = { answers: Array(60).fill(4), questions };
    const { container } = render(<PersonalityResultView html={REPORT_HTML} />);
    const slot = container.querySelector('.personality-insight-slot');
    expect(slot).toBeTruthy();
    expect(slot.nextElementSibling.className).toContain('personality-traits-detail');
    expect(slot.querySelector('.pi-reliability')).toBeTruthy();
    expect(slot.querySelector('.pi-facet-section')).toBeTruthy();
  });

  it('답안 원자료가 없으면 패널을 삽입하지 않는다', () => {
    window.PersonalityModule = { answers: [] };
    const { container } = render(<PersonalityResultView html={REPORT_HTML} />);
    expect(container.querySelector('.personality-insight-slot')).toBeNull();
  });

  it('로딩 화면 등 앵커가 없는 HTML에는 패널을 삽입하지 않는다', () => {
    window.PersonalityModule = { answers: Array(60).fill(3) };
    const { container } = render(<PersonalityResultView html="<div>로딩 중</div>" />);
    expect(container.querySelector('.personality-insight-slot')).toBeNull();
  });
});

describe('PersonalityInsightPanel', () => {
  it('일관된 응답이면 "믿을 수 있는 결과" 판정과 하위요인 막대를 보여준다', () => {
    const questions = getPersonalityQuestionsForAnswerCount(60);
    // 정직한 고득점 프로파일: 정채점 4, 역채점 2(재코딩 후 4) — 일관성 확보,
    // 연속 동일응답을 피하려고 정채점 값에 4/5를 섞는다.
    let positiveCount = 0;
    const answers = questions.map((q) => {
      if (q.reverse) return 2;
      positiveCount++;
      return positiveCount % 2 === 0 ? 5 : 4;
    });
    const { container, getByText } = render(
      <PersonalityInsightPanel answers={answers} questions={questions} />,
    );
    expect(getByText('믿을 수 있는 결과예요')).toBeTruthy();
    expect(container.querySelectorAll('.pi-facet-domain')).toHaveLength(5);
    expect(container.querySelectorAll('.pi-facet-row')).toHaveLength(15);
    expect(container.querySelector('.pi-strengths')).toBeTruthy();
  });

  it('전부 같은 답(예-편향)이면 재검사 권고와 이유를 보여준다', () => {
    const questions = getPersonalityQuestionsForAnswerCount(60);
    const answers = Array(60).fill(5);
    const { getByText, container } = render(
      <PersonalityInsightPanel answers={answers} questions={questions} />,
    );
    expect(getByText('다시 검사해 보는 게 좋아요')).toBeTruthy();
    expect(container.querySelector('.pi-reliability-reasons')).toBeTruthy();
    expect(container.querySelector('.pi-reliability--low')).toBeTruthy();
  });

  it('facet 정보가 없는 레거시(44문항) 답안에는 신뢰도 카드만 보여준다', () => {
    const questions = getPersonalityQuestionsForAnswerCount(44);
    const answers = Array(44).fill(3).map((v, i) => (i % 3) + 2);
    const { container } = render(
      <PersonalityInsightPanel answers={answers} questions={questions} />,
    );
    expect(container.querySelector('.pi-reliability')).toBeTruthy();
    expect(container.querySelector('.pi-facet-section')).toBeNull();
  });
});
