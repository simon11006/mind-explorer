// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { ResearchStatsTab } from '../../src/ui/growth-trend/ResearchStatsTab.jsx';

afterEach(cleanup);

const months = ['2026-03', '2026-04', '2026-05', '2026-06'];
const students = Array.from({ length: 3 }, (_, index) => ({
  id: `s${index + 1}`,
  studentId: `s${index + 1}`,
  name: `학생${index + 1}`,
  grade: 4,
  class: 1,
}));
const emotionData = students.flatMap((student, index) => [
  { ...student, date: '2026-03', emotion: '슬퍼', intensity: 2 + index },
  { ...student, date: '2026-03', emotion: '행복해', intensity: 3 + index },
  { ...student, date: '2026-06', emotion: '행복해', intensity: 3 + index },
  { ...student, date: '2026-06', emotion: '행복해', intensity: 4 + index },
]);
const props = {
  data: { studentData: students, emotionData, worryData: [], relationshipData: [] },
  months,
  helpers: {
    formatMonth: (month) => `${month.slice(0, 4)}년 ${Number(month.slice(5))}월`,
    getMonthFromDate: (date) => date,
    classifyEmotion: (emotion) => (emotion === '행복해' ? 'positive' : 'negative'),
  },
  isAdminMode: false,
  teacherInfo: { grade: 4, class: 1 },
  selectedSchool: '마음초',
  researchPeriod: {
    researchPreStart: '2026-03', researchPreEnd: '2026-03',
    researchPostStart: '2026-06', researchPostEnd: '2026-06',
  },
  researchPeriods: { preMonths: ['2026-03'], postMonths: ['2026-06'] },
};

// 한 시점에만 참여한 학생도 포함하는 '학급 전체' 분석으로 바꾼다(기본은 두 시점 모두 참여한 학생만).
function includeEveryone(container) {
  fireEvent.click(container.querySelector('.ppa-include-all input'));
}

describe('ResearchStatsTab', () => {
  it('renders one professional pre/post report without legacy duplicate sections', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    expect(container.textContent).toContain('사전·사후 측정 월 지정');
    expect(container.querySelectorAll('input[type="month"]')).toHaveLength(2);
    // 이 픽스처는 학생 3명(대응 3쌍)이라 양측 α=.05에 도달할 수 없는 구간이다.
    // 따라서 검정을 실시하지 않았다고 표시해야 하며, "유의하지 않음"으로 적으면 안 된다.
    expect(container.textContent).toContain('검정 미실시');
    expect(container.textContent).toContain('주 분석 · 같은 학생');
    expect(container.textContent).toContain('감정 가족 구성 변화');
    expect(container.textContent).toContain('반복 불편 정서 신호 변화');
    expect(container.textContent).toContain('기록 행동 변화');
    expect(container.textContent).toContain('자료 검증 결과');
    expect(container.textContent).toContain('자료별로 비교한 달');
    expect(container.textContent).toContain('논문·사례연구 보고서용 결과 서술');
    expect(container.textContent).toContain('동일 학생 사전·사후 결과');
    expect(container.textContent).toContain('전체 문안 복사');
    expect(container.textContent).toContain('IQR =');
    expect(container.textContent).not.toContain('상관분석');
    expect(container.textContent).not.toContain('Reliable Change Index');
  });

  it('shows report values with at most two decimal places except p-values', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    includeEveryone(container);
    expect(container.textContent).toContain("효과크기 Hedges' g");
    const row = Array.from(container.querySelectorAll('.ppa-composition-table tbody tr'))
      .find((item) => item.textContent.includes('편안&에너지↑ 비율'));
    const cells = row.querySelectorAll('td');
    expect(cells[0].textContent).toBe('3명 · 50.00 (0.00)');
    expect(cells[1].textContent).toBe('3명 · 100.00 (0.00)');
    expect(cells[2].textContent).toBe('3 / 0 / 0');
    expect(cells[3].textContent).toBe('+50.00');
    expect(cells[4].textContent).toBe('-');
    expect(cells[5].textContent).toContain('분산 0 · 추론 불가');
    expect(cells[6].textContent).toBe('-');
    expect(cells[7].textContent).toBe('-');
  });

  it('includes newcomers in the primary partially overlapping class comparison', () => {
    const newcomers = Array.from({ length: 7 }, (_, index) => ({
      id: `new-${index + 1}`, studentId: `new-${index + 1}`, name: `신규${index + 1}`,
      grade: 4, class: 1,
    }));
    const newcomerEmotions = newcomers.flatMap((student) => [
      { ...student, date: '2026-06', emotion: '행복해', intensity: 4 },
      { ...student, date: '2026-06', emotion: '행복해', intensity: 5 },
    ]);
    const turnoverProps = {
      ...props,
      data: {
        ...props.data,
        studentData: [...students, ...newcomers],
        emotionData: [...emotionData, ...newcomerEmotions],
      },
    };
    const { container } = render(<ResearchStatsTab {...turnoverProps} onApplyResearchPeriod={vi.fn()} />);

    // 기본: 사후에만 있는 신규 학생 7명은 빼고 두 시점에 모두 참여한 3명만 본다.
    expect(container.querySelector('.ppa-summary-metrics').textContent).toContain('비교 학생3명');
    expect(container.querySelector('.ppa-composition-table')).toBeNull();
    expect(container.querySelector('.ppa-vocabulary-summary').textContent).toContain('총 6건');
    expect(container.querySelector('.ppa-proportion-block').textContent).toContain('사전 3명 · 사후 3명 기준');

    includeEveryone(container);
    expect(container.textContent).toContain('학급 집단 4영역 정서 변화');
    expect(container.textContent).toContain('주 분석 · 학급 전체');
    expect(container.textContent).toContain('사후 신규 7명 · 사전만 0명');
    expect(container.textContent).toContain('사전 3명과 사후 10명의 자료를 모두 사용');
    expect(container.textContent).toContain('Welch형 부분중첩 표본 t 검정');
    expect(container.querySelector('.ppa-composition-table').textContent).toContain('3 / 0 / 7');
  });

  it('switches the full-height individual table between emotion ratio metrics', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    expect(container.textContent).toContain('동일 학생별 편안&에너지↑ 변화');

    fireEvent.click(Array.from(container.querySelectorAll('.ppa-metric-switch button'))
      .find((button) => button.textContent === '불편&에너지↓'));
    expect(container.textContent).toContain('학생별 불편&에너지↓ 변화');
    let firstStudentRow = container.querySelector('.ppa-student-table tbody tr');
    expect(firstStudentRow.textContent).toContain('50.00%');
    expect(firstStudentRow.textContent).toContain('0.00%');

    fireEvent.click(Array.from(container.querySelectorAll('.ppa-metric-switch button'))
      .find((button) => button.textContent === '표현 감정 종류'));
    expect(container.textContent).toContain('학생별 표현 감정 종류 변화');
    firstStudentRow = container.querySelector('.ppa-student-table tbody tr');
    expect(firstStudentRow.textContent).toContain('2.00개');
    expect(firstStudentRow.textContent).toContain('1.00개');
  });

  it('영역별 인원·비율 변화 표를 렌더하고 표본 크기에 맞는 검정 방법을 안내한다', () => {
    const { container } = render(<ResearchStatsTab {...props} />);

    expect(container.textContent).toContain('영역별 인원·비율 변화');

    // 학생 3명 = 대응 표본 3명 → Wilcoxon 양측 검정이 유의에 도달할 수 없는 구간이므로
    // 유의성 대신 비율 변화로 해석하라고 안내해야 한다.
    const readiness = container.querySelector('.ppa-readiness');
    expect(readiness).toBeTruthy();
    expect(readiness.className).toContain('is-proportionOnly');
    expect(readiness.textContent).toContain('비율 변화로만 해석');
    expect(readiness.textContent).toContain('기술통계');

    // "몇 명(몇 %)" 형식이 사전·사후 칸에 그대로 나와야 보고서에 옮겨 쓸 수 있다.
    const tables = container.querySelectorAll('.ppa-proportion-table');
    expect(tables).toHaveLength(2);
    const firstRow = tables[0].querySelector('tbody tr');
    expect(firstRow.textContent).toMatch(/\d+명 \(\d+\.\d{2}%\)/);
  });

  it('사후에 편안 영역으로 이동한 인원 변화가 표에 반영된다', () => {
    const { container } = render(<ResearchStatsTab {...props} />);
    // 사전은 슬퍼/행복해 각 1건(편안 50%), 사후는 행복해 2건(편안 100%)이므로
    // '편안 70% 이상' 구간 인원이 0명 → 3명으로 늘어야 한다.
    const bandTable = container.querySelectorAll('.ppa-proportion-table')[1];
    const highRow = Array.from(bandTable.querySelectorAll('tbody tr'))
      .find((row) => row.textContent.includes('편안 70% 이상'));
    expect(highRow).toBeTruthy();
    expect(highRow.textContent).toContain('3명');
    expect(highRow.textContent).toContain('+3명');
  });

  it('applies the four selected period boundaries from the single period control', async () => {
    const onApplyResearchPeriod = vi.fn().mockResolvedValue(undefined);
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={onApplyResearchPeriod} />);
    await act(async () => {
      fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent.includes('분석 실행')));
    });
    expect(onApplyResearchPeriod).toHaveBeenCalledWith(props.researchPeriod);
  });

  it('비교할 학생이 없는 자료의 분석은 표시하지 않고, 제외한 자료를 알려준다', () => {
    const { container } = render(<ResearchStatsTab {...props} />);
    ['Big Five 5요인', '학급 관계망', '자료 비교', '척도 신뢰도', '질적 검사자료'].forEach((text) => {
      expect(container.textContent).not.toContain(text);
    });
    expect(container.querySelector('.ppa-measurement-plan').textContent)
      .toContain('제외: 성격돋보기, 교우관계, 생각 탐험수첩(SCT), 마음 그림여행(HTP)');
  });

  it('기준 월에 자료가 없으면 자료마다 가장 가까운 달로 비교하고 그 달을 표기한다', () => {
    const scores = { extraversion: 3, agreeableness: 3, conscientiousness: 3, neuroticism: 3, openness: 3 };
    const roster = students.map((student, index) => ({ ...student, number: index + 1 }));
    const at = (month, extra) => roster.map((student) => ({ ...student, date: month, ...extra }));
    const { container } = render(
      <ResearchStatsTab
        {...props}
        data={{
          ...props.data,
          studentData: roster,
          emotionData: emotionData.map((e) => ({ ...e, date: e.date === '2026-03' ? '2026-04' : '2026-05' })),
          personalityTests: [...at('2026-03', { scores }), ...at('2026-05', { scores })],
          sctTests: [...at('2026-04', {}), ...at('2026-06', {})],
          htpTests: at('2026-05', {}),
        }}
      />,
    );
    const row = (id) => Array.from(container.querySelectorAll(`[data-source="${id}"] .ppa-plan-value`)).map((e) => e.textContent).join(' | ');
    expect(row('emotion')).toBe('2026년 4월 (기준 2026년 3월) | 2026년 5월 (기준 2026년 6월) | 3명');
    expect(row('personality')).toBe('2026년 3월 | 2026년 5월 (기준 2026년 6월) | 3명');
    expect(row('sct')).toBe('2026년 4월 (기준 2026년 3월) | 2026년 6월 | 3명');
    expect(container.querySelector('[data-source="sct"]').textContent).toContain('참여 3/3명 (100%)');
    expect(container.querySelector('.ppa-measurement-plan').textContent).not.toContain('80% 미만');
    expect(container.querySelector('[data-source="htp"]')).toBeNull();

    const section = (title) => Array.from(container.querySelectorAll('.ppa-section'))
      .find((item) => item.querySelector('h3')?.textContent === title);
    expect(section('4영역 정서 변화').querySelector('.ppa-measured-months').textContent)
      .toContain('사전 2026년 4월 → 사후 2026년 5월 · 두 시점 모두 참여 3명');
    expect(section('Big Five 5요인 비교').textContent).toContain('사전 2026년 3월 → 사후 2026년 5월');
    const sct = section('SCT 사전·사후 자료 비교');
    expect(sct.textContent).toContain('검사 자료: 사전 3건 · 사후 3건');
    expect(sct.textContent).not.toContain('HTP');
    expect(container.querySelector('.ppa-paper-section').textContent)
      .toContain('감정 기록 2026년 4월→2026년 5월(두 시점 모두 참여 3명)');
  });

  it('80% 이상 참여한 달이 없어 다른 달을 쓴 경우 80% 미만이라고 표시한다', () => {
    const absent = [4, 5].map((n) => ({ id: `s${n}`, studentId: `s${n}`, name: `학생${n}`, grade: 4, class: 1 }));
    const { container } = render(
      <ResearchStatsTab {...props} data={{ ...props.data, studentData: [...students, ...absent] }} />,
    );
    expect(container.querySelector('[data-source="emotion"]').textContent).toContain('참여 3/5명 (60%) · 80% 미만');
  });

  it('두 시점을 비교할 학생이 한 명도 없으면 안내만 보여준다', () => {
    const onlyPre = emotionData.filter((e) => e.date === '2026-03');
    const { container } = render(<ResearchStatsTab {...props} data={{ ...props.data, emotionData: onlyPre }} />);
    expect(container.textContent).toContain('두 시점에 모두 비교할 수 있는 학생이 없습니다.');
    expect(container.querySelector('.ppa-summary')).toBeNull();
  });

  it('감정 기록 없이 검사 자료만 비교할 수 있어도 그 자료를 보여준다', () => {
    const roster = students.map((student, index) => ({ ...student, number: index + 1 }));
    const htpTests = ['2026-04', '2026-06'].flatMap((date) => roster.map((student) => ({ ...student, date })));
    const { container } = render(
      <ResearchStatsTab {...props} data={{ ...props.data, studentData: roster, emotionData: [], htpTests }} />,
    );
    expect(container.textContent).toContain('HTP 사전·사후 자료 비교');
    expect(container.textContent).not.toContain('4영역 정서 변화');
    expect(container.querySelector('.ppa-paper-section').textContent).not.toContain('동일 학생 사전·사후 결과');
    includeEveryone(container);
    expect(container.textContent).toContain('HTP 사전·사후 자료 비교');
  });
});
