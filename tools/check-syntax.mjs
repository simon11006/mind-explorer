// 브라우저 클래식 <script>와 동일한 sloppy-mode 문법 검사.
// node --check는 package.json "type":"module" 때문에 strict로 파싱 → 중복 함수선언 등을
// 오탐한다(브라우저는 sloppy라 허용). vm.Script는 스크립트(sloppy)로 컴파일하므로 브라우저와 일치.
// 사용: node tools/check-syntax.mjs <file...>   (인자 없으면 추적 런타임 js 전부)
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

let files = process.argv.slice(2);
if (files.length === 0) {
  files = execSync(`git ls-files "*.js"`, { encoding: 'utf8' }).split('\n')
    .filter(f => f && !/^(node_modules|dist|tests|tools)\//.test(f) && !/(vite|vitest)\.config/.test(f));
}
let bad = 0, skipped = 0;
for (const f of files) {
  if (!existsSync(f)) { skipped++; continue; }
  const src = readFileSync(f, 'utf8');
  // ESM(브라우저 클래식 스크립트 아님 — src/lib, src/data 등 import/export 모듈)은 sloppy 검사 대상 아님
  if (/^\s*(export|import)\s/m.test(src)) { skipped++; continue; }
  try {
    new vm.Script(src, { filename: f });
  } catch (e) {
    bad++;
    console.log(`SYNTAX ERROR  ${f}: ${e.message}`);
  }
}
if (skipped) console.log(`(ESM ${skipped}개는 클래식 스크립트 아님 → 검사 제외)`);
console.log(bad === 0 ? `OK — ${files.length}개 파일 문법 정상(sloppy)` : `\n${bad}개 파일에 문법 오류`);
process.exit(bad ? 1 : 0);
