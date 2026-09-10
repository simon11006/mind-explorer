import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/*
 * 교우관계지도 AI 호출 계약.
 *
 * 왜 필요한가: legacy-globals.js의 callGeminiAPI는 maxOutputTokens 기본값이 1024이고,
 * 기본 모델 gemini-2.5-flash는 사고(thinking) 모델이라 thinkingBudget을 끄지 않으면
 * 사고 토큰이 그 1024를 다 써버린다. 그러면 응답이 잘려 JSON 파싱이 실패하고,
 * 친구추천은 null이 되어 학생 보고서에 아무것도 안 나온다(2026-09-10 실제 증상).
 * 두 호출 모두 JSON 응답을 요구하므로 토큰과 사고예산을 반드시 명시해야 한다.
 */

const repoRoot = path.resolve(__dirname, '../..');
const source = fs.readFileSync(
  path.join(repoRoot, 'src/ui/relationship-classic/relationship-module-classic.js'),
  'utf-8',
);

// callGeminiAPI( ... ); 호출 하나하나의 인자 텍스트를 괄호 균형으로 잘라낸다.
function geminiCallArguments(text) {
  const calls = [];
  const needle = 'callGeminiAPI(';
  let from = 0;
  for (;;) {
    const start = text.indexOf(needle, from);
    if (start === -1) break;
    let depth = 0;
    let i = start + needle.length - 1;
    for (; i < text.length; i += 1) {
      if (text[i] === '(') depth += 1;
      else if (text[i] === ')') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    calls.push(text.slice(start + needle.length, i));
    from = i + 1;
  }
  return calls;
}

describe('교우관계지도 Gemini 호출 옵션', () => {
  const calls = geminiCallArguments(source);

  it('AI 호출이 두 군데(관계 스타일 분석, 친구추천) 있다', () => {
    expect(calls).toHaveLength(2);
  });

  it.each([0, 1])('호출 %i은 maxOutputTokens를 기본값(1024)에 맡기지 않는다', (index) => {
    expect(calls[index]).toMatch(/maxOutputTokens:\s*(\d+)/);
    const tokens = Number(calls[index].match(/maxOutputTokens:\s*(\d+)/)[1]);
    expect(tokens).toBeGreaterThanOrEqual(2000);
  });

  it.each([0, 1])('호출 %i은 thinkingBudget을 0으로 꺼서 사고 토큰이 응답을 먹지 않게 한다', (index) => {
    expect(calls[index]).toMatch(/thinkingBudget:\s*0\b/);
  });
});
