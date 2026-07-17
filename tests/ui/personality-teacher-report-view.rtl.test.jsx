// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { PersonalityTeacherReportView } from '../../src/ui/personality-teacher-report/PersonalityTeacherReportView.jsx';

const REPORT = {
  personalityResultId: 'result-1',
  studentInfo: { school: '마음초', grade: 4, class: 1, number: 7, name: '김하진' },
  scores: { extraversion: 4, agreeableness: 3.5, conscientiousness: 4.2, neuroticism: 2, openness: 3.8 },
  answers: Array.from({ length: 60 }, (_, index) => (index % 5) + 1),
  timestamp: '2026-07-17T00:00:00.000Z',
  aiAnalysis: {
    overallPersonality: '여러 성격 요인이 균형 있게 상호작용합니다.',
    classroomBehavior: '모둠 활동에서 의견을 표현하며 참여할 가능성이 있습니다.',
    growthPotential: '계획을 작은 단계로 나누어 지원합니다.',
    familySupport: ['준비 시간 확보\n   * 이유: 새로운 상황을 살펴볼 시간이 필요합니다.\n   * 실행방법: 전날 일정을 함께 확인합니다.'],
  },
};

afterEach(cleanup);

describe('PersonalityTeacherReportView', () => {
  it('일반적인 5요인 보고서 순서로 종합 프로파일과 상세 하위요인을 렌더한다', () => {
    const { container } = render(<PersonalityTeacherReportView reportData={REPORT} testDate="2026-07-15" />);
    expect(container.querySelector('.personality-professional-report')).toBeTruthy();
    expect(container.textContent).toContain('1종합 성격 프로파일');
    expect(container.textContent).toContain('5요인 및 하위요인 상세');
    expect(container.querySelectorAll('.pfr-profile-row')).toHaveLength(5);
    expect(container.querySelectorAll('.pfr-domain')).toHaveLength(5);
    expect(container.querySelectorAll('.pfr-facet')).toHaveLength(15);
    expect(container.querySelectorAll('.pfr-glossary dt')).toHaveLength(5);
    expect(container.querySelector('.pfr-overall-narrative').parentElement.classList.contains('pfr-overall')).toBe(true);
    expect(container.querySelector('.pfr-overall-narrative').parentElement.classList.contains('pfr-overall-grid')).toBe(false);
    expect(container.textContent).toContain('백분위가 아닙니다');
  });

  it('정서안정성 하위요인을 같은 방향의 교사용 자원 이름으로 표시한다', () => {
    const { container } = render(<PersonalityTeacherReportView reportData={REPORT} />);
    expect(container.textContent).toContain('불안 조절');
    expect(container.textContent).toContain('기분 회복');
    expect(container.textContent).toContain('감정 균형');
  });

  it('종합해석과 교실·지도·가정 지원 내용을 모두 보여준다', () => {
    const { container } = render(<PersonalityTeacherReportView reportData={REPORT} />);
    expect(container.textContent).toContain(REPORT.aiAnalysis.overallPersonality);
    expect(container.textContent).toContain(REPORT.aiAnalysis.classroomBehavior);
    expect(container.textContent).toContain(REPORT.aiAnalysis.growthPotential);
    expect(container.textContent).toContain('준비 시간 확보');
    expect(container.textContent).toContain('가장 뚜렷한 방향');
    expect(container.textContent).toContain('교실에서 확인');
    expect(container.textContent).toContain('지도할 때');
    expect(Array.from(container.querySelectorAll('.pfr-support-list strong')).map((node) => node.textContent)).toEqual(['이유:', '실행방법:']);
    expect(container.querySelectorAll('.pfr-support-list article > header')).toHaveLength(1);
    expect(container.querySelectorAll('.pfr-support-copy')).toHaveLength(1);
  });

  it('새 분석의 구조화된 항목명을 굵은 소제목으로 표시한다', () => {
    const structured = {
      ...REPORT,
      aiAnalysis: {
        ...REPORT.aiAnalysis,
        classroomBehavior: '학습 참여: 준비한 뒤 발표에 참여합니다.\n또래 관계: 친구의 말을 확인합니다.',
      },
    };
    const { container } = render(<PersonalityTeacherReportView reportData={structured} />);
    expect(Array.from(container.querySelectorAll('.pfr-narrative strong')).map((node) => node.textContent)).toEqual(['학습 참여', '또래 관계']);
  });

  it('이전에 저장된 종합 분석에 섞인 다음 마크다운 제목을 화면에서 제거한다', () => {
    const contaminated = {
      ...REPORT,
      aiAnalysis: {
        ...REPORT.aiAnalysis,
        overallPersonality: '종합 해석 내용입니다.\n\n### 2. 교실에서 예상되는 모습\n섞이면 안 되는 내용',
      },
    };
    const { container } = render(<PersonalityTeacherReportView reportData={contaminated} />);
    expect(container.textContent).toContain('종합 해석 내용입니다.');
    expect(container.textContent).not.toContain('### 2.');
    expect(container.textContent).not.toContain('섞이면 안 되는 내용');
  });

  it('헤더 명령을 전달받은 콜백으로 실행한다', () => {
    const onBack = vi.fn();
    const onPrint = vi.fn();
    const onRegenerate = vi.fn();
    const { getByRole } = render(<PersonalityTeacherReportView reportData={REPORT} onBack={onBack} onPrint={onPrint} onRegenerate={onRegenerate} />);
    fireEvent.click(getByRole('button', { name: '목록으로' }));
    fireEvent.click(getByRole('button', { name: '인쇄' }));
    fireEvent.click(getByRole('button', { name: '재분석' }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(onPrint).toHaveBeenCalledOnce();
    expect(onRegenerate).toHaveBeenCalledWith('result-1');
  });

  it('이전 44문항 보고서는 하위요인 점수를 꾸며내지 않는다', () => {
    const legacy = { ...REPORT, answers: Array(44).fill(3) };
    const { container } = render(<PersonalityTeacherReportView reportData={legacy} />);
    expect(container.querySelectorAll('.pfr-facet')).toHaveLength(0);
    expect(container.textContent).toContain('하위요인 문항이 없는 이전 버전');
  });

  it('가정 연계 지원방안은 기존 데이터가 많아도 최대 3개만 표시한다', () => {
    const manySupports = {
      ...REPORT,
      aiAnalysis: {
        ...REPORT.aiAnalysis,
        familySupport: Array.from({ length: 5 }, (_, index) => `지원 ${index + 1}\n• 이유: 이유 ${index + 1}\n• 실행방법: 방법 ${index + 1}`),
      },
    };
    const { container } = render(<PersonalityTeacherReportView reportData={manySupports} />);
    expect(container.querySelectorAll('.pfr-support-list article')).toHaveLength(3);
    expect(container.textContent).not.toContain('지원 4');
  });
});
