import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Node v25.7.0의 fs.cpSync(recursive: true)가 Windows에서 비정상 종료(STATUS_STACK_BUFFER_OVERRUN)
// 를 일으키는 문제가 있어, 직접 재귀 복사를 구현해 사용한다.
function copyRecursive(src, dest) {
  const stat = statSync(src);
  if (stat.isDirectory()) {
    mkdirSync(dest, { recursive: true });
    for (const entry of readdirSync(src, { withFileTypes: true })) {
      copyRecursive(resolve(src, entry.name), resolve(dest, entry.name));
    }
  } else {
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(src, dest);
  }
}

// 이 프로젝트는 index.html 안의 36개 <script src="..."> 태그를 ES module로
// 전환하지 않고 기존 그대로(classic script, 로드 순서 유지) 사용한다.
// Vite는 type="module"이 아닌 로컬 <script src> 파일을 번들링도, dist로
// 복사도 하지 않으므로, 빌드 산출물에서도 동일하게 동작하도록 해당 파일/
// 디렉터리를 빌드 후 dist로 그대로 복사한다. (스크립트 태그 자체는 무수정)
const localScriptEntries = [
  'shared',
  'lang',
  'app.js',
  'student-dashboard.js',
  'emotion-module.js',
  'sct-module.js',
  'htp-module.js',
  'worry-module.js',
  'personality-module.js',
  'relationship-module.js',
  'relationship-report.js',
  'class-emotion-level.js',
  'emotion-learning-progress.js',
  'teacher',
  'src/shell/app-shell.js',
];

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    // 전체 CSS를 합친 결과물에 대한 lightningcss 기반 minify가
    // 기존 CSS 문법과 충돌해 빌드를 깨뜨리므로 비활성화한다.
    cssMinify: false,
  },
  plugins: [
    // JSX/리액트 변환 (감정 학습하기 등 리액트 island 전용). 클래식 <script>는 영향 없음.
    react(),
    {
      name: 'copy-classic-script-entries',
      apply: 'build',
      writeBundle() {
        for (const entry of localScriptEntries) {
          copyRecursive(resolve(__dirname, entry), resolve(__dirname, 'dist', entry));
        }
      },
    },
  ],
});
