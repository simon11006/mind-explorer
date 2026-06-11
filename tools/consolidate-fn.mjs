// 교차파일 중복 top-level 함수를 "승자(마지막 로드본)"로 shared/legacy-utils.js에 통합하고 사본 제거.
// 안전장치: ①주석(/* */) 안의 정의가 하나라도 있으면 ABORT(수동) ②중첩(indent>0) 있으면 ABORT
//          ③shared에 이미 있으면 skip. 실행 후 호출자가 반드시 `node tools/check-syntax.mjs`로 검증.
// 사용: node tools/consolidate-fn.mjs <name> [<name>...]
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const html = readFileSync('index.html', 'utf8');
const order = [];
for (const m of html.matchAll(/<script[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g)) order.push(m[1]);
const ord = (f) => { const i = order.indexOf(f); return i < 0 ? 999 : i; };

const SHARED = 'shared/legacy-utils.js';
const files = execSync(`git ls-files "*.js"`, { encoding: 'utf8' }).split('\n')
  .filter(f => f && !/^(node_modules|dist|tests|tools|src)\//.test(f) && !/(vite|vitest)\.config/.test(f) && f !== SHARED);

// 해당 def 라인이 /* */ 주석 안인지 (단순 균형 카운트)
function insideComment(lines, idx) {
  let open = 0;
  for (let i = 0; i < idx; i++) {
    const o = (lines[i].match(/\/\*/g) || []).length;
    const c = (lines[i].match(/\*\//g) || []).length;
    open += o - c;
  }
  return open > 0;
}

function findDefs(name) {
  const re = new RegExp('^(\\s*)(async\\s+)?function ' + name + '\\b');
  const out = [];
  for (const f of files) {
    const lines = readFileSync(f, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(re);
      if (!m) continue;
      out.push({ f, i, indent: m[1], lines, commented: insideComment(lines, i) });
    }
  }
  return out;
}

function extractBody(lines, i, indent) {
  let end = -1;
  for (let j = i + 1; j < lines.length; j++) { if (lines[j].replace(/\s+$/,'') === indent + '}') { end = j; break; } }
  if (end < 0) return null;
  // 위 붙은 주석블록 포함
  let s = i;
  while (s - 1 >= 0) { const p = lines[s-1].trim();
    const isC = p.startsWith('//')||p.startsWith('*')||p.startsWith('/*')||p.endsWith('*/')||p.startsWith('/**');
    if (p === '' || !isC) break; s--; }
  return { start: s, defStart: i, end, body: lines.slice(i, end + 1).join('\n') };
}

const sharedSrc = readFileSync(SHARED, 'utf8');
for (const name of process.argv.slice(2)) {
  const defs = findDefs(name);
  if (defs.length < 2) { console.error(`SKIP ${name}: top-level 정의 ${defs.length}개`); continue; }
  if (new RegExp('function ' + name + '\\b').test(sharedSrc)) { console.error(`SKIP ${name}: 이미 shared에 있음`); continue; }
  if (defs.some(d => d.indent !== '')) { console.error(`ABORT ${name}: 중첩(indent>0) 정의 존재 → 수동`); continue; }
  if (defs.some(d => d.commented)) { console.error(`ABORT ${name}: /* */ 주석 안 정의 존재 → 수동`); continue; }
  // 승자 = 로드순서 최대
  const winner = defs.slice().sort((a,b) => ord(a.f) - ord(b.f)).pop();
  const ext = extractBody(winner.lines, winner.i, winner.indent);
  if (!ext) { console.error(`ABORT ${name}: 승자 본문 끝 못 찾음`); continue; }
  // shared에 추가
  const block = `\n// ${name} — 승자 출처: ${winner.f}\n${ext.body}\n`;
  writeFileSync(SHARED, readFileSync(SHARED, 'utf8') + block);
  // 모든 사본 제거 (각 파일에서 def~end + 위 주석)
  let removed = 0;
  for (const f of [...new Set(defs.map(d => d.f))]) {
    let lines = readFileSync(f, 'utf8').split('\n');
    // 그 파일의 모든 해당 def를 아래에서 위로 제거
    const re = new RegExp('^(\\s*)(async\\s+)?function ' + name + '\\b');
    const idxs = []; for (let i=0;i<lines.length;i++) if (re.test(lines[i])) idxs.push(i);
    for (const i of idxs.reverse()) {
      const e = extractBody(lines, i, lines[i].match(re)[1]);
      if (!e) continue;
      lines.splice(e.start, e.end - e.start + 1); removed++;
    }
    writeFileSync(f, lines.join('\n'));
  }
  console.error(`OK ${name}: 승자 ${winner.f}(ord${ord(winner.f)}) → shared, 사본 ${removed}개 제거`);
}
