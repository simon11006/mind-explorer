// 죽은 window.X 할당 안전 제거 헬퍼 (일회성). node tools/remove-dead-window-fns.mjs <file> <name1> <name2> ...
// 각 name: `(\s*)window.NAME = ... {` 줄부터 동일 들여쓰기의 닫는 '};'(없으면 '}')까지 + 바로 위 주석블록 제거.
// 안전장치: 미발견/끝 미발견/주석블록 안이면 에러로 중단(파일 미변경).
import { readFileSync, writeFileSync } from 'node:fs';

const [file, ...names] = process.argv.slice(2);
if (!file || names.length === 0) { console.error('usage: <file> <name...>'); process.exit(2); }
let lines = readFileSync(file, 'utf8').split('\n');

function insideComment(idx) {
  let open = 0;
  for (let k = 0; k < idx; k++) {
    open += (lines[k].match(/\/\*/g) || []).length - (lines[k].match(/\*\//g) || []).length;
  }
  return open > 0;
}

function findRange(name) {
  const defRe = new RegExp('^(\\s*)window\\.' + name + ' = ');
  const i = lines.findIndex((l) => defRe.test(l));
  if (i < 0) throw new Error('NOT FOUND: ' + name);
  if (insideComment(i)) throw new Error('INSIDE COMMENT (skip): ' + name);
  const indent = lines[i].match(defRe)[1];
  // end: 동일 들여쓰기의 '};' 우선, 없으면 '}'
  let end = -1;
  for (let j = i + 1; j < lines.length; j++) {
    const r = lines[j].replace(/\s+$/, '');
    if (r === indent + '};' || r === indent + '}') { end = j; break; }
  }
  if (end < 0) throw new Error('END NOT FOUND: ' + name);
  let start = i;
  while (start - 1 >= 0) {
    const p = lines[start - 1].trim();
    const isComment = p.startsWith('//') || p.startsWith('*') || p.startsWith('/*') || p.endsWith('*/') || p.startsWith('/**');
    if (p === '' || !isComment) break;
    start--;
  }
  return { name, start, end };
}

const ranges = names.map(findRange).sort((a, b) => b.start - a.start);
for (const r of ranges) {
  console.error(`remove window.${r.name}: lines ${r.start + 1}..${r.end + 1} (${r.end - r.start + 1} lines)`);
  lines.splice(r.start, r.end - r.start + 1);
}
writeFileSync(file, lines.join('\n'));
console.error('done:', file);
