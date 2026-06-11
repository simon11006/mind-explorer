// 같은 파일 내 "최상위(indent 0) function 선언 중복"에서 앞쪽(죽은) 정의를 제거.
// 호이스팅상 같은 이름 top-level 선언이 여러 개면 '마지막'만 유효 → 앞의 것들은 절대 실행 안 됨 = 안전 제거.
// 사용: node tools/remove-earlier-dups.mjs <file>   (자동 탐지, 제거 내역 출력)
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: <file>'); process.exit(2); }
let lines = readFileSync(file, 'utf8').split('\n');

// 1) 최상위(indent 0) function 선언 수집
const defRe = /^(async\s+)?function ([A-Za-z0-9_]+)\b/; // indent 0만 (^에 공백 없음)
const defs = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(defRe);
  if (!m) continue;
  let end = -1;
  for (let j = i + 1; j < lines.length; j++) { if (lines[j].replace(/\s+$/,'') === '}') { end = j; break; } }
  if (end < 0) continue;
  // 위 붙은 주석블록 포함
  let start = i;
  while (start - 1 >= 0) {
    const p = lines[start-1].trim();
    const isC = p.startsWith('//')||p.startsWith('*')||p.startsWith('/*')||p.endsWith('*/')||p.startsWith('/**');
    if (p === '' || !isC) break; start--;
  }
  defs.push({ name: m[2], i, start, end });
}

// 2) 이름별로 묶어, 마지막(가장 큰 i) 빼고 나머지를 제거 대상으로
const byName = new Map();
for (const d of defs) { if (!byName.has(d.name)) byName.set(d.name, []); byName.get(d.name).push(d); }
const toRemove = [];
for (const [name, list] of byName) {
  if (list.length < 2) continue;
  list.sort((a,b) => a.i - b.i);
  const keep = list[list.length - 1];
  for (const d of list.slice(0, -1)) toRemove.push({ ...d, name, keepLine: keep.i + 1 });
}
if (toRemove.length === 0) { console.error('제거할 같은파일 top-level 중복 없음:', file); process.exit(0); }

toRemove.sort((a,b) => b.start - a.start); // 아래에서 위로
for (const r of toRemove) {
  console.error(`remove EARLIER ${r.name}: lines ${r.start+1}..${r.end+1} (keep def at line ${r.keepLine})`);
  lines.splice(r.start, r.end - r.start + 1);
}
writeFileSync(file, lines.join('\n'));
console.error('done:', file, '(' + toRemove.length + ' removed)');
