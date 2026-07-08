// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { KfdModuleShell } from '../../src/ui/kfd-module/KfdModuleShell.jsx';

// 이 프로젝트의 vitest 설정은 전역 setupFiles를 쓰지 않아 자동 cleanup이 없다
// (tests/ui/htp-module-shell.rtl.test.jsx와 동일한 패턴) — 테스트 간 DOM이 누적되어
// screen.getByText가 이전 render() 결과와 중복 매칭되는 것을 막는다.
afterEach(() => {
  cleanup();
});

describe('KfdModuleShell', () => {
  it('intro 화면이 기본 표시되고 나머지는 hidden이다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('#kfd-intro').className).not.toContain('hidden');
    ['drawing', 'questions', 'complete', 'result'].forEach((s) => {
      expect(container.querySelector(`#kfd-${s}`).className).toContain('hidden');
    });
  });
  it('안내 문구가 포용적 표현("함께 사는 가족")을 쓴다', () => {
    render(<KfdModuleShell />);
    expect(screen.getByText(/함께 사는 가족/)).toBeTruthy();
  });
  it('색상 선택 UI가 존재하지 않는다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('input[type="color"]')).toBeNull();
  });
});
