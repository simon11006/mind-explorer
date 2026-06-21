// 죽은 window.X 할당 스캐너 (읽기 전용). node tools/scan-dead-window-fns.mjs
// 각 `window.NAME = ...` 정의에 대해, 코드베이스 전체에서 NAME 토큰이
// 정의 외에 단 한 번도 안 나오면 "죽은 후보"로 보고한다.
// 보수적: 문자열/onclick/window[...] 등 동적 디스패치 흔적도 전부 출현으로 센다(증명 못 하면 남긴다).
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

// 추적 대상 파일: 클래식 앱 JS(루트/teacher) + src + index.html. dist/node_modules/tests 제외.
const files = execSync(
  'git ls-files "*.js" "*.jsx" "*.html"',
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
)
  .split('\n')
  .filter(Boolean)
  .filter((f) => !f.startsWith('dist/') && !f.startsWith('node_modules/') && !f.startsWith('tests/') && !f.endsWith('.test.js') && !f.endsWith('.test.jsx'));

const texts = new Map();
for (const f of files) {
  try { texts.set(f, readFileSync(f, 'utf8')); } catch { /* skip */ }
}

// 1) 모든 window.NAME = 정의 수집 (정의 위치: file → Set<name>)
const defRe = /window\.([A-Za-z_][A-Za-z0-9_]*)\s*=/g;
const names = new Map(); // name -> [{file, line}]
for (const [f, t] of texts) {
  const lines = t.split('\n');
  lines.forEach((ln, i) => {
    let m;
    defRe.lastIndex = 0;
    while ((m = defRe.exec(ln))) {
      const n = m[1];
      if (!names.has(n)) names.set(n, []);
      names.get(n).push({ file: f, line: i + 1 });
    }
  });
}

// Firebase/SDK/DOM 표준 — window에 얹힌 외부 의존, 제거 대상 아님.
const SKIP = new Set([
  'db', 'auth', 'storage', 'collection', 'doc', 'getDoc', 'getDocs', 'addDoc', 'setDoc',
  'updateDoc', 'deleteDoc', 'query', 'where', 'orderBy', 'limit', 'startAfter', 'writeBatch',
  'onSnapshot', 'getFirestore', 'Timestamp', 'serverTimestamp', 'arrayUnion', 'arrayRemove',
  'increment', 'initializeApp', 'analytics', 'FieldValue', 'getStorage', 'ref', 'uploadBytes',
  'getDownloadURL', 'firebase', 'AppState', 'MaumData', 'MaumRouter', 'i18n', 'translations',
]);

const dead = [];
for (const [name, defs] of names) {
  if (SKIP.has(name)) continue;
  // 토큰 출현 카운트: 정의(window.NAME =)는 빼고 그 외 모든 NAME 출현을 센다.
  const tokenRe = new RegExp('\\b' + name + '\\b', 'g');
  // 할당만 매치(뒤에 = 가 더 오는 ==/=== 비교는 읽기이므로 제외).
  const assignRe = new RegExp('window\\.' + name + '\\s*=(?!=)');
  let refs = 0;
  for (const [, t] of texts) {
    const lines = t.split('\n');
    for (const ln of lines) {
      const isDefLine = assignRe.test(ln);
      const count = (ln.match(tokenRe) || []).length;
      if (count === 0) continue;
      // 정의 라인에서는 window.NAME 의 NAME 1개를 출현으로 안 센다(나머지는 셈 — self-ref 등).
      refs += isDefLine ? Math.max(0, count - 1) : count;
    }
  }
  if (refs === 0) dead.push({ name, defs });
}

dead.sort((a, b) => a.name.localeCompare(b.name));
console.log(`죽은 window.* 후보: ${dead.length}개 (참조 0)\n`);
for (const d of dead) {
  console.log(`  ${d.name}  ←  ${d.defs.map((x) => `${x.file}:${x.line}`).join(', ')}`);
}
