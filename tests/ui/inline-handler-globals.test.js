// 문자열 템플릿의 인라인 onsubmit/onclick 등은 bare 식별자로 전역 함수를 부른다.
// ESM 파일 안의 함수는 window에 명시적으로 노출하지 않으면 ReferenceError가 나고,
// 특히 onsubmit은 preventDefault가 불리지 않아 폼이 그냥 새로고침되어 "저장이 안 된다".
// (2026-11-11 상담 기록 저장 실패 원인.) 이 테스트는 노출 누락을 막는다.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(__dirname, '../../src');

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.js$/.test(ent.name)) out.push(p);
  }
  return out;
}

const IGNORE = new Set([
  'if', 'function', 'confirm', 'alert', 'parseInt', 'setTimeout', 'String', 'Number', 'return',
]);

describe('인라인 핸들러가 부르는 전역 함수', () => {
  it('src의 모든 인라인 on*="fn(...)"은 window.fn으로 노출되어 있다', () => {
    const files = walk(SRC);
    const all = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const missing = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      const handlers = text.match(/\son(?:click|submit|change|input|keyup|keydown|keypress)="[^"]*/g) || [];
      const names = new Set();
      for (const h of handlers) {
        // `${...}` 템플릿 보간 안의 호출(문자열 조립용 헬퍼)은 핸들러가 아니므로 제외
        const body = h.replace(/\$\{[^}]*\}/g, '');
        for (const m of body.matchAll(/(?:^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) {
          if (!IGNORE.has(m[1])) names.add(m[1]);
        }
      }
      for (const n of names) {
        const exposed = new RegExp(`(?:window|globalThis)\\.${n.replace('$', '\\$')}\\s*=`).test(all);
        if (!exposed) missing.push(`${path.relative(SRC, f)}: ${n}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
