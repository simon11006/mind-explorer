// 죽은 CSS 후보 분석(제거 안 함, 분석만). node tools/scan-dead-css.mjs
// 방법: css/*.css에 정의된 .class 전체이름이 모든 js/html "건초더미"에 리터럴로 한 번도 안 나오면 후보.
// 동적 조합 위험(예: `grade-${n}-tag`)을 표시: 후보의 하이픈 접두/접미가 건초더미에 있으면 ⚠️dynamic 표시.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const allTracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
const cssFiles = allTracked.filter((f) => /^css\/.*\.css$/.test(f));
// CSS는 클래식 스크립트 + 신규 src/ 모듈 모두가 참조 → src/ 포함, 테스트/도구/설정만 제외
const codeFiles = allTracked.filter(
  (f) => /\.(js|html)$/.test(f) && !/^(tests|tools|node_modules|dist)\//.test(f) && !/(vite|vitest)\.config/.test(f),
);

// 건초더미: 모든 코드 파일 내용을 하나로
const haystack = codeFiles.map((f) => readFileSync(f, 'utf8')).join('\n');

// CSS에서 클래스 이름 수집 + 정의 파일 기록
const defs = new Map(); // name -> Set(files)
const classRe = /\.(-?[A-Za-z_][\w-]*)/g;
for (const f of cssFiles) {
  const css = readFileSync(f, 'utf8');
  let m;
  while ((m = classRe.exec(css))) {
    const name = m[1];
    if (!defs.has(name)) defs.set(name, new Set());
    defs.get(name).add(f);
  }
}

const dead = [];
for (const [name, files] of defs) {
  if (haystack.includes(name)) continue; // 어딘가 리터럴로 등장 → 사용 가능성, 보존
  // 동적 조합 의심: 하이픈 토막 중 하나라도 건초더미에 있으면 위험
  const parts = name.split('-').filter((p) => p.length >= 3);
  const dyn = parts.some((p) => haystack.includes(p));
  dead.push({ name, files: [...files], dyn });
}

dead.sort((a, b) => Number(a.dyn) - Number(b.dyn) || a.name.localeCompare(b.name));
const safe = dead.filter((d) => !d.dyn);
const risky = dead.filter((d) => d.dyn);
console.log(`정의된 클래스: ${defs.size}개`);
console.log(`전체이름 미등장(후보): ${dead.length}개  =  안전후보 ${safe.length} + ⚠️동적조합의심 ${risky.length}`);
console.log('\n--- 안전후보(접두/접미 토막도 미등장) ---');
for (const d of safe) console.log(`  .${d.name}  (${d.files.map((f) => f.replace('css/', '')).join(',')})`);
console.log('\n--- ⚠️ 동적조합의심(제거 금지 권장) 상위 30 ---');
for (const d of risky.slice(0, 30)) console.log(`  .${d.name}`);
console.log(`  ... 외 ${Math.max(0, risky.length - 30)}개`);
