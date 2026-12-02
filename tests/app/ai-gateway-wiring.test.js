import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { installDemoAiFetch } from '../../src/app/demo/demo-ai.js';
import { testAiConnection } from '../../src/services/ai-gateway.js';

const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

describe('AI 공용 코드 연결', () => {
  it('체험 저장소 초기화 다음, 화면 코드보다 먼저 설치된다', () => {
    const main = read('src/app/main.js');
    const order = ['./demo/demo-runtime.js', './ai-gateway-setup.js', './app-classic.js', '../ui/', '../../relationship-report.js']
      .map((path) => main.indexOf(`import '${path}`));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('AIza로 시작하지 않는 키를 막는 검사가 남아 있지 않다', () => {
    ['src/app/app-classic.js', 'src/app/legacy-globals.js', 'src/ui/teacher-main/main-classic.js',
      'src/ui/teacher-htp/htp-classic.js'].forEach((path) => {
      expect(read(path), path).not.toMatch(/startsWith\(['"]AIza['"]\)/);
    });
  });

  it('키를 저장하면 지금 화면과 새로고침한 뒤에도 바로 새 키를 쓴다', () => {
    const source = read('src/ui/teacher-main/main-classic.js');
    const start = source.indexOf('async function updateApiKey(');
    const body = source.slice(start, source.indexOf('\n}\n', start));
    expect(body).toContain('window.setGlobalApiKey(');
    expect(body).toContain("localStorage.setItem('currentUser'");
  });

  it('학생 화면의 콘솔에 교사 정보와 API 키를 남기지 않는다', () => {
    const source = read('src/app/app-classic.js');
    const start = source.indexOf('async function getTeacherApiKey(');
    const body = source.slice(start, source.indexOf('\n}\n', start));
    expect(body).not.toMatch(/console\.log\([^\n]*teacherData/);
    expect(source).not.toMatch(/console\.log\([^\n]*[kK]ey\.substring/);
  });
});

describe('오프라인 테스트에서만 쓰는 예시 응답 유틸', () => {
  it.each([['Gemini', 'AIza-demo'], ['OpenAI', 'sk-demo']])('%s 키를 입력해도 실제 AI로 요청하지 않는다', async (_name, apiKey) => {
    const realFetch = vi.fn();
    const win = { fetch: realFetch };
    installDemoAiFetch(win);
    const models = { gemini: 'gemini-3.5-flash-lite', openai: 'gpt-6.1-terra' };
    const result = await testAiConnection({ apiKey, models, fetchImpl: win.fetch });
    expect(result.ok).toBe(true);
    expect(realFetch).not.toHaveBeenCalled();
  });
});
