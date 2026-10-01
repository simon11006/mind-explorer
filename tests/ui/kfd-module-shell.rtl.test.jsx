// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react';
import { KFD_FIXED_QUESTIONS } from '../../src/data/kfd-prompts.js';

// KfdModuleShell은 window.AppState가 아니라 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import해서 읽는다 — legacy-globals.test.js와 동일한 패턴으로 그 import를
// 모킹해, 저장 파이프라인이 실제로 currentUser를 읽어 saveKfdTest를 호출하는지 검증한다.
const mockAppState = vi.hoisted(() => ({
  currentUser: { id: 'u1', name: '권율', school: 'A초', grade: '4', class: '1', number: '1' },
}));
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

// KfdCanvas는 jsdom에 canvas 패키지가 없어 실제 그리기/toDataURL을 구동할 수 없다 —
// "그림 하나가 그려져 제출됐다"는 사실만 필요하므로 간단한 제출 버튼으로 대체한다.
vi.mock('../../src/ui/kfd-module/KfdCanvas.jsx', () => ({
  KfdCanvas: ({ onImageReady }) => (
    <button type="button" onClick={() => onImageReady('data:image/png;base64,fake')}>
      fake-canvas-submit
    </button>
  ),
}));

const mockSaveKfdTest = vi.hoisted(() => vi.fn().mockResolvedValue('doc-1'));
vi.mock('../../src/data/kfd-repository.js', () => ({
  saveKfdTest: mockSaveKfdTest,
}));

const mockUpdateTestResult = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock('../../src/data/test-results-repository.js', () => ({
  updateTestResult: mockUpdateTestResult,
}));

// AI 호출 없이 결정적으로 진행하도록 순수 오케스트레이션 함수만 모킹한다
// (callKfdGemini 자체는 kfd-flow-logic.test.js에서 AppState 연동을 별도로 검증한다).
vi.mock('../../src/ui/kfd-module/kfd-flow-logic.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    generateKfdAiQuestions: vi.fn().mockResolvedValue([
      { id: 'ai-1', text: 'AI 맞춤 질문 1' },
    ]),
    runKfdAnalysis: vi.fn().mockResolvedValue({ greeting: '분석 완료' }),
    callKfdGemini: vi.fn(),
  };
});

const { KfdModuleShell } = await import('../../src/ui/kfd-module/KfdModuleShell.jsx');

// 이 프로젝트의 vitest 설정은 전역 setupFiles를 쓰지 않아 자동 cleanup이 없다
// (tests/ui/htp-module-shell.rtl.test.jsx와 동일한 패턴) — 테스트 간 DOM이 누적되어
// screen.getByText가 이전 render() 결과와 중복 매칭되는 것을 막는다.
beforeEach(() => {
  mockSaveKfdTest.mockClear();
  mockUpdateTestResult.mockClear();
  mockAppState.currentUser = { id: 'u1', name: '권율', school: 'A초', grade: '4', class: '1', number: '1' };
});

afterEach(() => {
  cleanup();
});

// intro → drawing → questions(fixed 3문항 답변 → 다음) → questions(AI 1문항 답변 →
// 답변 완료) → complete → 결과 보기, 까지 진행하는 헬퍼. 2단계 문항 흐름(기본 3 + AI)을
// 매 테스트에서 반복하지 않기 위함.
async function completeFlowToResult() {
  fireEvent.click(screen.getByText('🚀 탐험 시작하기!'));
  fireEvent.click(screen.getByText('fake-canvas-submit'));

  await waitFor(() => expect(screen.getByText(KFD_FIXED_QUESTIONS[0].text)).toBeTruthy());
  KFD_FIXED_QUESTIONS.forEach((q) => {
    fireEvent.change(screen.getByLabelText(q.text), { target: { value: '답변' } });
  });
  fireEvent.click(screen.getByText('다음'));

  await waitFor(() => expect(screen.getByText('AI 맞춤 질문 1')).toBeTruthy());
  fireEvent.change(screen.getByLabelText('AI 맞춤 질문 1'), { target: { value: 'AI 답변' } });
  fireEvent.click(screen.getByText('🚀 답변 완료!'));

  await waitFor(() => expect(screen.getByText('결과 보기')).toBeTruthy());
  fireEvent.click(screen.getByText('결과 보기'));
}

describe('KfdModuleShell', () => {
  it('intro 화면이 기본 표시되고 나머지는 hidden이다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('#kfd-intro').className).not.toContain('hidden');
    ['drawing', 'questions', 'complete', 'result'].forEach((s) => {
      expect(container.querySelector(`#kfd-${s}`).className).toContain('hidden');
    });
  });

  it('returns to the dashboard from the introduction', () => {
    const showScreenSpy = vi.fn();
    window.showScreen = showScreenSpy;
    const { container } = render(<KfdModuleShell />);

    fireEvent.click(container.querySelector('#kfd-intro .btn-secondary'));

    expect(showScreenSpy).toHaveBeenCalledWith('student-dashboard');
  });
  it('안내 문구가 포용적 표현("함께 사는 가족")을 쓴다', () => {
    render(<KfdModuleShell />);
    expect(screen.getByText(/함께 사는 가족/)).toBeTruthy();
  });
  it('색상 선택 UI가 존재하지 않는다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('input[type="color"]')).toBeNull();
  });

  it('기본 3문항을 답하지 않으면 다음으로 넘어갈 수 없다', async () => {
    render(<KfdModuleShell />);
    fireEvent.click(screen.getByText('🚀 탐험 시작하기!'));
    fireEvent.click(screen.getByText('fake-canvas-submit'));

    await waitFor(() => expect(screen.getByText(KFD_FIXED_QUESTIONS[0].text)).toBeTruthy());
    fireEvent.click(screen.getByText('다음'));

    expect(await screen.findByText('모든 질문에 답하면 다음으로 넘어갈 수 있어요.')).toBeTruthy();
    // AI 질문 화면(생성 호출)으로 넘어가지 않았어야 한다.
    expect(screen.queryByText('AI 맞춤 질문 1')).toBeNull();
  });

  it('결과 화면 진입 시 실제 import된 AppState.currentUser로 saveKfdTest를 호출한다(window.AppState 버그 회귀 방지)', async () => {
    render(<KfdModuleShell />);
    await completeFlowToResult();

    await waitFor(() => expect(mockSaveKfdTest).toHaveBeenCalledTimes(1));
    const [payload] = mockSaveKfdTest.mock.calls[0];
    expect(payload.user).toEqual(mockAppState.currentUser);

    // studentName도 실제 import된 AppState.currentUser.name에서 채워진다
    // (KfdResultView는 studentName을 그림 alt 텍스트로 렌더링한다)
    expect(await screen.findByAltText(/권율/)).toBeTruthy();
  });

  it('결과 화면에서 소감 없이 확인을 누르면 막히고, 소감을 쓰면 저장 후 대시보드로 이동한다', async () => {
    const showScreenSpy = vi.fn();
    window.showScreen = showScreenSpy;
    render(<KfdModuleShell />);
    await completeFlowToResult();

    await waitFor(() => expect(screen.getByText('확인')).toBeTruthy());
    fireEvent.click(screen.getByText('확인'));
    expect(await screen.findByText('소감을 5자 이상 적어주세요.')).toBeTruthy();
    expect(showScreenSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/우리 가족이 함께/), { target: { value: '오늘 그림 그리기 재밌었어요' } });
    fireEvent.click(screen.getByText('확인'));

    await waitFor(() => expect(mockUpdateTestResult).toHaveBeenCalledWith('kfd', 'doc-1', { studentReflection: '오늘 그림 그리기 재밌었어요' }, expect.anything()));
    await waitFor(() => expect(showScreenSpy).toHaveBeenCalledWith('student-dashboard'));
  });

  it('다시 검사하기를 누르면 intro 화면으로 되돌아간다', async () => {
    render(<KfdModuleShell />);
    await completeFlowToResult();

    await waitFor(() => expect(screen.getByText('🔄 다시 검사하기')).toBeTruthy());
    fireEvent.click(screen.getByText('🔄 다시 검사하기'));

    const introEl = document.getElementById('kfd-intro');
    expect(introEl.className).not.toContain('hidden');
  });

  it('AppState.currentUser가 없으면 저장을 시도하지 않고 에러를 로그한다(기존 우선순위 유지: 아이 경험 > 저장)', async () => {
    mockAppState.currentUser = null;
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<KfdModuleShell />);
    await completeFlowToResult();

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledWith('사용자 정보가 없습니다.'));
    expect(mockSaveKfdTest).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  describe('검사 기록에서 결과 보기(window.showKfdResult)', () => {
    const past = {
      id: 'past-1', date: '2026-09-29', drawing: 'data:image/png;base64,past',
      analysis: { greeting: '지난 검사 인사말' }, studentReflection: '가족이랑 밥 먹는 게 좋았어요.',
    };

    it('전체 화면 결과지로 열리고, 지난 소감과 검사 날짜를 보여 준다', async () => {
      const { container } = render(<KfdModuleShell />);
      await waitFor(() => expect(typeof window.showKfdResult).toBe('function'));
      act(() => window.showKfdResult(past));

      expect(container.querySelector('#kfd-result').className).not.toContain('hidden');
      expect(screen.getByText('지난 검사 인사말')).toBeTruthy();
      expect(screen.getByText(/2026\.09\.29/)).toBeTruthy();
      expect(container.querySelector('.kfd-reflection-textarea').value).toBe(past.studentReflection);
      expect(screen.queryByText('🔄 다시 검사하기')).toBeNull(); // 지난 검사를 보는 중에는 숨긴다
    });

    it('소감을 고치지 않고 돌아가면 저장 없이 검사 기록으로 가고, 모듈은 처음 화면으로 되돌아간다', async () => {
      const navigate = vi.fn();
      window.navigateToScreen = navigate;
      const { container } = render(<KfdModuleShell />);
      await waitFor(() => expect(typeof window.showKfdResult).toBe('function'));
      act(() => window.showKfdResult(past));

      fireEvent.click(screen.getByText('검사 기록으로 돌아가기'));

      expect(navigate).toHaveBeenCalledWith('student-profile');
      expect(mockUpdateTestResult).not.toHaveBeenCalled();
      expect(container.querySelector('#kfd-intro').className).not.toContain('hidden');
      delete window.navigateToScreen;
    });

    it('소감을 고치면 그 검사 문서에 저장한다', async () => {
      window.navigateToScreen = vi.fn();
      const { container } = render(<KfdModuleShell />);
      await waitFor(() => expect(typeof window.showKfdResult).toBe('function'));
      act(() => window.showKfdResult(past));

      fireEvent.change(container.querySelector('.kfd-reflection-textarea'), { target: { value: '다시 보니 더 따뜻했어요.' } });
      fireEvent.click(screen.getByText('검사 기록으로 돌아가기'));

      await waitFor(() => expect(mockUpdateTestResult).toHaveBeenCalledTimes(1));
      expect(mockUpdateTestResult.mock.calls[0].slice(0, 3)).toEqual(['kfd', 'past-1', { studentReflection: '다시 보니 더 따뜻했어요.' }]);
      delete window.navigateToScreen;
    });
  });
});
