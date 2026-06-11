// 중복 function 선언 분석 (일회성). node tools/dup-analyze.mjs
// index.html의 <script src> 로드 순서를 읽어 파일에 순번을 매기고,
// 같은 이름으로 2회 이상 정의된 function의 본문을 추출/해시해 "동일 복붙 vs 서로 다름"을 가른다.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';

// 1) 로드 순서
const html = readFileSync('index.html', 'utf8');
const order = [];
for (const m of html.matchAll(/<script[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g)) order.push(m[1]);
const orderIdx = (f) => { const i = order.indexOf(f); return i < 0 ? 999 : i; };

// 2) 대상 파일 (런타임 js, tests/tools/config 제외)
const files = execSync(`git ls-files "*.js"`, { encoding: 'utf8' }).split('\n')
  .filter(f => f && !/^(node_modules|dist|tests|tools)\//.test(f) && !/(vite|vitest)\.config/.test(f));

// 3) 각 파일에서 function 정의와 본문 추출
const defRe = /^(\s*)(async\s+)?function ([A-Za-z0-9_]+)\b/;
const byName = new Map();
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(defRe);
    if (!m) continue;
    const indent = m[1], name = m[3];
    let end = -1;
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[j].replace(/\s+$/, '') === indent + '}') { end = j; break; }
    }
    if (end < 0) continue;
    const body = lines.slice(i, end + 1).join('\n');
    const norm = body.replace(/\r/g, '').replace(/[ \t]+$/gm, ''); // 줄끝 공백만 정규화
    const hash = createHash('sha1').update(norm).digest('hex').slice(0, 10);
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push({ file, line: i + 1, end: end + 1, hash, ord: orderIdx(file) });
  }
}

// 4) 중복만, 동일/상이 구분 출력
const dups = [...byName.entries()].filter(([, v]) => v.length > 1)
  .sort((a, b) => b[1].length - a[1].length);
let identical = 0, differing = 0;
for (const [name, defs] of dups) {
  const hashes = new Set(defs.map(d => d.hash));
  const same = hashes.size === 1;
  same ? identical++ : differing++;
  console.log(`\n${same ? 'IDENTICAL' : 'DIFFER  '} ${name}  (${defs.length}개, 본문 ${hashes.size}종)`);
  for (const d of defs.sort((a, b) => a.ord - b.ord)) {
    console.log(`   ord${String(d.ord).padStart(2)}  ${d.file}:${d.line}-${d.end}  #${d.hash}`);
  }
}
console.log(`\n=== 요약: 중복 이름 ${dups.length}개 (동일복붙 ${identical}, 본문상이 ${differing}) ===`);
