// 죽은 함수 안전 제거 헬퍼 (일회성, tools/). node tools/remove-dead-fns.mjs <file> <fn1> <fn2> ...
// 각 함수: 정의줄(^(\s*)(async )?function NAME\b)부터, 동일 들여쓰기의 닫는 '}'까지 + 바로 위 붙은 주석블록을 제거.
// 안전장치: 함수 미발견/끝 미발견이면 에러로 중단(파일 미변경). 삭제 라인범위를 stderr에 출력.
import { readFileSync, writeFileSync } from 'node:fs';

const [file, ...fns] = process.argv.slice(2);
if (!file || fns.length === 0) { console.error('usage: <file> <fn...>'); process.exit(2); }
let lines = readFileSync(file, 'utf8').split('\n');

function insideComment(idx) {
  let open = 0;
  for (let k = 0; k < idx; k++) {
    open += (lines[k].match(/\/\*/g) || []).length - (lines[k].match(/\*\//g) || []).length;
  }
  return open > 0;
}

function findRange(name) {
  const defRe = new RegExp('^(\\s*)(async\\s+)?function ' + name + '\\b');
  let i = lines.findIndex(l => defRe.test(l));
  if (i < 0) throw new Error('NOT FOUND: ' + name);
  // ⚠️ /* */ 주석 안 정의는 절대 건드리지 않는다 (2026-06-11 사고 방지)
  if (insideComment(i)) throw new Error('INSIDE COMMENT (skip): ' + name);
  const indent = lines[i].match(defRe)[1];
  // end: 동일 들여쓰기의 '}' (rstrip 비교)
  let end = -1;
  for (let j = i + 1; j < lines.length; j++) {
    if (lines[j].replace(/\s+$/,'') === indent + '}') { end = j; break; }
  }
  if (end < 0) throw new Error('END NOT FOUND: ' + name);
  // 위로 붙은 주석블록 포함 (빈 줄 만나면 중단)
  let start = i;
  while (start - 1 >= 0) {
    const p = lines[start - 1].trim();
    const isComment = p.startsWith('//') || p.startsWith('*') || p.startsWith('/*') || p.endsWith('*/') || p.startsWith('/**');
    if (p === '' || !isComment) break;
    start--;
  }
  return { name, start, end };
}

const ranges = fns.map(findRange).sort((a,b) => b.start - a.start); // 아래에서 위로
for (const r of ranges) {
  console.error(`remove ${r.name}: lines ${r.start+1}..${r.end+1} (${r.end-r.start+1} lines)`);
  lines.splice(r.start, r.end - r.start + 1);
}
writeFileSync(file, lines.join('\n'));
console.error('done:', file);
