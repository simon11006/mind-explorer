// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherTodayView } from '../../src/ui/teacher-today/TeacherTodayView.jsx';

afterEach(cleanup);

const BASE_STATS = {
  totalStudents: 25,
  participatedStudents: 18,
  participationRate: 72,
  attentionNeeded: 3,
  notParticipated: ['학생A', '학생B'],
};

describe('TeacherTodayView (RTL)', () => {
  it('renders the today dashboard container', () => {
    const { container } = render(
      <TeacherTodayView todayLabel="6월 27일 (금)" stats={BASE_STATS} />
    );
    expect(container.querySelector('.today-dashboard')).toBeTruthy();
  });

  it('renders summary cards with student counts', () => {
    const { container } = render(
      <TeacherTodayView stats={BASE_STATS} />
    );
    expect(container.textContent).toContain('25');
    expect(container.textContent).toContain('18');
    expect(container.textContent).toContain('3');
  });

  it('does not render class mission management in today weather', () => {
    const { container } = render(<TeacherTodayView stats={BASE_STATS} classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    expect(container.querySelector('.class-missions-panel')).toBeNull();
    expect(container.textContent).not.toContain('우리 반 미션');
  });

  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherTodayView needsFilter={true} />);
    expect(container.querySelector('.today-dashboard')).toBeFalsy();
  });

  it('calls onPrevDate when prev button clicked', () => {
    const onPrevDate = vi.fn();
    const { container } = render(
      <TeacherTodayView stats={BASE_STATS} onPrevDate={onPrevDate} />
    );
    const prevBtn = container.querySelector('.nav-btn.prev-btn, [class*="prev"]');
    if (prevBtn) {
      fireEvent.click(prevBtn);
      expect(onPrevDate).toHaveBeenCalled();
    }
  });

  it('renders todayLabel text in header', () => {
    const { container } = render(
      <TeacherTodayView todayLabel="2026년 6월 27일 (금)" stats={BASE_STATS} />
    );
    expect(container.textContent).toContain('2026년 6월 27일 (금)');
  });

  it('shows no-alerts message when alerts array is empty', () => {
    const { container } = render(<TeacherTodayView stats={{}} alerts={[]} />);
    expect(container.textContent).toContain('오늘은 특별한 알림이 없습니다');
  });

  it('renders alert card elements when alerts provided', () => {
    const alerts = [
      { level: 'high', type: 'emotion', studentNumber: 5, studentName: '김학생', message: '슬픔 강도 5', reason: '이유', action: 'counseling' },
    ];
    const { container } = render(<TeacherTodayView stats={{}} alerts={alerts} />);
    expect(container.textContent).toContain('5번 김학생');
    expect(container.textContent).toContain('슬픔 강도 5');
    expect(container.textContent).toContain('이유');
    expect(container.textContent).toContain('상담 예약');
  });

  it('renders counseling request cards', () => {
    const counselingRequests = [
      { id: 'r1', studentNumber: 3, studentName: '이학생', topic: '친구 문제', urgency: 'normal' },
    ];
    const { container } = render(<TeacherTodayView stats={{}} counselingRequests={counselingRequests} />);
    expect(container.textContent).toContain('친구 문제');
    expect(container.textContent).toContain('일정잡기');
  });

  it('renders not-participated students from stats', () => {
    const stats = {
      totalStudents: 5, participatedStudents: 4, participationRate: 80,
      attentionNeeded: 0, notParticipated: [{ number: 2, name: '미참여학생' }],
    };
    const { container } = render(<TeacherTodayView stats={stats} />);
    expect(container.textContent).toContain('미참여학생');
  });

  it('shows celebration message when all students participated', () => {
    const stats = { totalStudents: 3, participatedStudents: 3, participationRate: 100, notParticipated: [] };
    const { container } = render(<TeacherTodayView stats={stats} />);
    expect(container.textContent).toContain('모든 학생이 참여했습니다');
  });

  it('shows no-students message when totalStudents is 0', () => {
    const stats = { totalStudents: 0, participatedStudents: 0, notParticipated: [] };
    const { container } = render(<TeacherTodayView stats={stats} />);
    expect(container.textContent).toContain('등록된 학생이 없습니다');
  });

  it('applies hover style to the screenshot button on mouse enter/leave', () => {
    const { container } = render(<TeacherTodayView todayLabel="x" stats={BASE_STATS} />);
    const btn = container.querySelector('#screenshot-download-btn-unique');
    expect(btn.style.background).toBe('rgba(255, 255, 255, 0.2)');
    fireEvent.mouseEnter(btn);
    expect(btn.style.background).toBe('rgba(255, 255, 255, 0.3)');
    fireEvent.mouseLeave(btn);
    expect(btn.style.background).toBe('rgba(255, 255, 255, 0.2)');
  });

  it('calls onDownloadScreenshot when the screenshot button is clicked', () => {
    const onDownloadScreenshot = vi.fn();
    const { container } = render(
      <TeacherTodayView todayLabel="x" stats={BASE_STATS} onDownloadScreenshot={onDownloadScreenshot} />
    );
    fireEvent.click(container.querySelector('#screenshot-download-btn-unique'));
    expect(onDownloadScreenshot).toHaveBeenCalled();
  });

  it('renders the family emotion chart card instead of a raw canvas element', () => {
    window.Chart = class { constructor() {} destroy() {} };
    try {
      const stats = { totalStudents: 2, participatedStudents: 1, emotionGroups: { '슬퍼': [{ studentNumber: 1, studentName: '가', emotion: '슬퍼', intensity: 3 }] } };
      const { container } = render(<TeacherTodayView stats={stats} />);
      expect(container.querySelector('.chart-canvas-wrapper canvas')).toBeTruthy();
    } finally {
      delete window.Chart;
    }
  });

  it('renders non-participating students inside the padded card layout', () => {
    const stats = {
      totalStudents: 2,
      notParticipated: [{ number: 2, name: '미참여 학생' }],
    };
    const { container } = render(<TeacherTodayView stats={stats} />);
    const card = container.querySelector('.today-nonparticipants-card');
    expect(card).toBeTruthy();
    expect(card.querySelector('.student-item-compact')).toBeTruthy();
    expect(card.textContent).toContain('미참여 학생');
  });

  it('does not render the removed monthly emotion trend chart', () => {
    const { container } = render(<TeacherTodayView stats={{}} />);
    expect(container.querySelector('#week-emotion-trend')).toBeNull();
    expect(container.textContent).not.toContain('최근 한달 감정 추이');
  });

  it('renders a card for every student in todayEmotions, sorted by student number', () => {
    const todayEmotions = [
      { studentNumber: 5, studentName: '나중학생', emotion: '슬퍼', intensity: 2 },
      { studentNumber: 2, studentName: '먼저학생', emotion: '행복해', intensity: 4 },
    ];
    const { container } = render(<TeacherTodayView stats={{}} todayEmotions={todayEmotions} />);
    const names = [...container.querySelectorAll('.today-emotion-cards-grid .student-name')].map((el) => el.textContent);
    expect(names).toEqual(['먼저학생', '나중학생']);
  });

  it('shows an empty message under the AI recommendation section when no emotions were recorded today', () => {
    const { container } = render(<TeacherTodayView stats={{}} todayEmotions={[]} />);
    expect(container.querySelector('.today-emotion-cards-grid').textContent).toContain('오늘 기록된 감정이 없습니다');
  });

  it('does not render or request an AI recommendation until the teacher asks for it', () => {
    const onRequestAI = vi.fn();
    const { container } = render(
      <TeacherTodayView stats={BASE_STATS} hasEmotions={true} onRequestAI={onRequestAI} />
    );

    expect(container.querySelector('#ai-recommendation-content')).toBeNull();
    expect(onRequestAI).not.toHaveBeenCalled();
    expect(container.textContent).toContain('교사가 요청할 때만 AI 분석을 시작합니다.');
    expect(container.querySelector('.ai-recommendation-section > .section-header .ai-recommendation-request-button')).toBeTruthy();
  });

  it('requests and reveals the AI recommendation area after the teacher clicks the button', async () => {
    const onRequestAI = vi.fn();
    const { container, findByText } = render(
      <TeacherTodayView stats={BASE_STATS} hasEmotions={true} onRequestAI={onRequestAI} />
    );

    fireEvent.click(await findByText('학급활동 추천받기'));

    expect(container.querySelector('#ai-recommendation-content')).toBeTruthy();
    await vi.waitFor(() => expect(onRequestAI).toHaveBeenCalledTimes(1));
    expect(container.textContent).toContain('새로운 추천');
  });

  it('disables AI recommendation requests when there are no emotion records', () => {
    const onRequestAI = vi.fn();
    const { getByRole, container } = render(
      <TeacherTodayView stats={{}} hasEmotions={false} onRequestAI={onRequestAI} />
    );

    expect(getByRole('button', { name: /학급활동 추천받기/ }).disabled).toBe(true);
    expect(container.querySelector('#ai-recommendation-content')).toBeNull();
    expect(onRequestAI).not.toHaveBeenCalled();
  });
});

// 2026-09-30: 날짜를 옮겨도 섹션 제목이 '오늘'로 남아 있어, 과거 기록을 보는 중인지
// 헷갈렸다. 선택한 날짜를 따라가게 하고, 과거에서 한 번에 오늘로 돌아오는 버튼을 둔다.
describe('TeacherTodayView 날짜 표시', () => {
  it('과거 날짜를 보면 섹션 제목이 그 날짜를 쓴다', () => {
    const { container } = render(<TeacherTodayView stats={BASE_STATS} dayWord="9월 28일" isToday={false} />);
    const titles = [...container.querySelectorAll('h3')].map((h) => h.textContent);
    expect(titles.some((t) => t.includes('9월 28일의 감정 분포'))).toBe(true);
    expect(titles.some((t) => t.includes('9월 28일 상담 신청 학생'))).toBe(true);
    expect(titles.some((t) => t.includes('9월 28일의 감정 기록'))).toBe(true);
    expect(titles.some((t) => /오늘(의)? (감정|상담)/.test(t))).toBe(false);
  });

  it('오늘을 보고 있을 때는 오늘 버튼을 숨긴다', () => {
    const { container } = render(<TeacherTodayView stats={BASE_STATS} isToday onToday={() => {}} />);
    expect(container.querySelector('.today-jump-btn')).toBeNull();
  });

  it('과거 날짜에서 오늘 버튼을 누르면 오늘로 돌아가는 콜백을 부른다', () => {
    const onToday = vi.fn();
    const { container } = render(<TeacherTodayView stats={BASE_STATS} isToday={false} onToday={onToday} />);
    fireEvent.click(container.querySelector('.today-jump-btn'));
    expect(onToday).toHaveBeenCalledTimes(1);
  });

  it('다른 날짜를 불러오는 동안 헤더(날짜 버튼)는 그대로 두고 본문만 흐리게 한다', () => {
    const { container } = render(<TeacherTodayView stats={BASE_STATS} isLoading />);
    expect(container.querySelector('.today-dashboard.is-reloading')).toBeTruthy();
    expect(container.querySelectorAll('.date-nav-btn').length).toBe(2);
    expect(container.querySelector('.today-dashboard').getAttribute('aria-busy')).toBe('true');
  });
});
