// @vitest-environment jsdom
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { TeacherGuideView } from '../../src/ui/teacher-guide/TeacherGuideView.jsx';
import { ASSESSMENT_GUIDES, findAssessmentGuide } from '../../src/data/assessment-guide.js';

afterEach(cleanup);

// 검사 이름은 연간 로드맵 칩과 검사 카드 양쪽에 나온다 — 카드를 조작할 때는 반드시
// 카드 목록으로 범위를 좁혀야 중복 매칭되지 않는다.
function renderGuide() {
  const utils = render(<TeacherGuideView />);
  const cardList = utils.container.querySelector('.tg-card-list');
  // 유형 라벨(예: "사회측정법")도 필터 버튼과 카드 배지 양쪽에 나오므로 필터도 범위를 좁힌다.
  const filters = within(utils.container.querySelector('.tg-filters'));
  return { ...utils, cardList, cards: within(cardList), filters };
}

function toggleFor(cardList, id) {
  return cardList.querySelector(`[aria-controls="tg-panel-${id}"]`);
}

describe('TeacherGuideView', () => {
  it('안내서 제목과 모든 검사 이름을 보여준다', () => {
    const { cards } = renderGuide();
    expect(screen.getByText('검사 안내서')).toBeTruthy();
    ASSESSMENT_GUIDES.forEach((guide) => {
      expect(cards.getByText(guide.studentName), guide.id).toBeTruthy();
    });
  });

  it('실시 주기 3종을 보여주고 특정 월은 지정하지 않는다', () => {
    const { container } = render(<TeacherGuideView />);
    const section = within(container.querySelector('.tg-cadences'));
    expect(section.getByText('실시 주기')).toBeTruthy();
    expect(section.getByText('학기 초 1회')).toBeTruthy();
    expect(section.getByText(/주기적 실시 — 자리 교체 전 권장/)).toBeTruthy();
    expect(section.getByText('상시 — 매일')).toBeTruthy();
    expect(container.querySelector('.tg-cadences').textContent).not.toMatch(/\d+월/);
  });

  it('교우관계 검사가 주기적 실시 항목에 들어 있다', () => {
    const { container } = render(<TeacherGuideView />);
    const cadences = container.querySelectorAll('.tg-cadence');
    const periodic = Array.from(cadences).find((el) => el.textContent.includes('자리 교체'));
    expect(within(periodic).getByText('교우관계지도')).toBeTruthy();
  });

  it('검사 상세는 기본으로 접혀 있다', () => {
    const { cardList } = renderGuide();
    const panels = cardList.querySelectorAll('.tg-card-body');
    expect(panels.length).toBe(ASSESSMENT_GUIDES.length);
    panels.forEach((panel) => expect(panel.hasAttribute('hidden')).toBe(true));
  });

  it('검사 카드를 클릭하면 문헌 근거가 펼쳐진다', () => {
    const { container, cardList } = renderGuide();
    const toggle = toggleFor(cardList, 'sct');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    const panel = container.querySelector('#tg-panel-sct');
    expect(panel.hasAttribute('hidden')).toBe(false);
    expect(within(panel).getByText(/Sacks & Levy/)).toBeTruthy();
    expect(within(panel).getByText('이 검사로 알 수 있는 것')).toBeTruthy();
    expect(within(panel).getByText('해석할 때 유의할 점')).toBeTruthy();
  });

  it('한 번 더 클릭하면 다시 접힌다', () => {
    const { container, cardList } = renderGuide();
    const toggle = toggleFor(cardList, 'htp');
    fireEvent.click(toggle);
    expect(container.querySelector('#tg-panel-htp').hasAttribute('hidden')).toBe(false);
    fireEvent.click(toggle);
    expect(container.querySelector('#tg-panel-htp').hasAttribute('hidden')).toBe(true);
  });

  it('모두 펼치기 버튼이 전체 카드를 열고 다시 누르면 닫는다', () => {
    const { cardList } = renderGuide();
    fireEvent.click(screen.getByText('모두 펼치기'));
    cardList.querySelectorAll('.tg-card-body').forEach((panel) => {
      expect(panel.hasAttribute('hidden')).toBe(false);
    });

    fireEvent.click(screen.getByText('모두 접기'));
    cardList.querySelectorAll('.tg-card-body').forEach((panel) => {
      expect(panel.hasAttribute('hidden')).toBe(true);
    });
  });

  it('유형 필터로 해당 유형의 검사만 남긴다', () => {
    const { cardList, filters } = renderGuide();
    fireEvent.click(filters.getByText('자기보고식'));

    const cards = cardList.querySelectorAll('.tg-card');
    expect(cards.length).toBe(1);
    expect(within(cards[0]).getByText('성격돋보기')).toBeTruthy();
    expect(within(cardList).queryByText('생각 탐험수첩')).toBeNull();
  });

  it('전체 필터로 되돌리면 모든 검사가 다시 보인다', () => {
    const { cardList, filters } = renderGuide();
    fireEvent.click(filters.getByText('사회측정법'));
    expect(cardList.querySelectorAll('.tg-card').length).toBe(1);

    fireEvent.click(filters.getByText('전체'));
    expect(cardList.querySelectorAll('.tg-card').length).toBe(ASSESSMENT_GUIDES.length);
  });

  it('교우관계 검사는 학기 초 실시 금지 경고를 표시한다', () => {
    const { container, cardList } = renderGuide();
    fireEvent.click(toggleFor(cardList, 'relationship'));
    const panel = container.querySelector('#tg-panel-relationship');
    expect(within(panel).getByText(/학급 편성 직후에는 실시하지 마세요/)).toBeTruthy();
  });

  it('SCT 카드에 학년별 문항 수가 표시된다', () => {
    const { container, cardList } = renderGuide();
    fireEvent.click(toggleFor(cardList, 'sct'));
    const panel = container.querySelector('#tg-panel-sct');
    expect(within(panel).getByText(findAssessmentGuide('sct').format.items)).toBeTruthy();
  });

  it('공통 원칙 섹션에 진단이 아니라는 안내가 있다', () => {
    render(<TeacherGuideView />);
    expect(screen.getByText('진단이 아닙니다')).toBeTruthy();
  });

  // 2026-07-28: 감정 학습하기가 맨 위, 바로 다음이 감정 기록이어야 한다는 배치 요청.
  it('첫 번째 카드가 감정 학습하기이고 두 번째가 감정 기록이다', () => {
    const { cardList } = renderGuide();
    const names = Array.from(cardList.querySelectorAll('.tg-card-name')).map((el) => el.textContent);
    expect(names[0]).toBe(findAssessmentGuide('emotion-learning').studentName);
    expect(names[1]).toBe(findAssessmentGuide('emotion').studentName);
  });

  it('감정 학습하기 문헌 근거에 Yale RULER가 표시된다', () => {
    const { cardList } = renderGuide();
    fireEvent.click(toggleFor(cardList, 'emotion-learning'));
    const panel = document.querySelector('#tg-panel-emotion-learning');
    expect(within(panel).getByText(/Yale Center for Emotional Intelligence/)).toBeTruthy();
    expect(panel.textContent).toContain('RULER');
  });

  // 보더라인 강조를 걷어내고 뱃지로 바꾼 자리 — "놓치기 쉬움" 뱃지가 실제로 렌더되는지 확인한다.
  it('운영 순서에서 강조 단계는 보더라인 대신 뱃지로 표시된다', () => {
    const { cardList } = renderGuide();
    fireEvent.click(toggleFor(cardList, 'emotion-learning'));
    const panel = document.querySelector('#tg-panel-emotion-learning');
    const badges = within(panel).getAllByText('놓치기 쉬움');
    expect(badges.length).toBeGreaterThan(0);
    badges.forEach((badge) => {
      expect(badge.className).toContain('tg-workflow-key-badge');
    });
  });
});

// jsdom은 외부 CSS를 적용하지 않아 "hidden인데 화면에는 보이는" 문제를 렌더 테스트로
// 잡을 수 없다(실제로 라이브 확인에서 발견한 버그다 — .tg-card-body의 display:grid가
// 브라우저 기본 [hidden]{display:none}을 이겼다). CSS 원문에 방어 규칙이 남아 있는지
// 직접 확인해 재발을 막는다.
describe('teacher-guide.css 회귀 방지', () => {
  const css = fs.readFileSync(
    path.resolve(__dirname, '../../src/ui/teacher-guide/teacher-guide.css'),
    'utf-8'
  );

  it('접힌 패널이 실제로 감춰지도록 [hidden] 재정의를 유지한다', () => {
    expect(css).toMatch(/\.tg-card-body\[hidden\]\s*\{\s*display:\s*none/);
  });

  it('프로젝트 규칙대로 !important를 쓰지 않는다', () => {
    // 주석에 "`!important` 0건"처럼 단어 자체가 등장하므로 주석을 걷어낸 뒤 검사한다.
    const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments).not.toContain('!important');
  });

  // 2026-07-28: 안내서 안의 보더라인 강조를 전부 걷어내 달라는 요청. 색이 있는 border나
  // 테두리 느낌을 주는 inset box-shadow가 남아있지 않은지 코드로 고정한다.
  it('색이 있는 테두리(보더라인) 강조를 쓰지 않는다', () => {
    const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments).not.toMatch(/border(-left|-right|-top|-bottom)?:\s*\d+px\s+solid\s+#/);
    expect(withoutComments).not.toMatch(/box-shadow:\s*inset/);
  });
});
