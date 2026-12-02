import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { demoAiDevPlugin } from './server/vite-demo-ai-plugin.js';

// Phase 13d(2026-06-24): 모든 로컬 JS가 src/app/main.js 단일 ESM 진입점으로
// 통합됨. 과거에 있던 copy-classic-script-entries 플러그인은 더 이상 필요 없음.

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    // 전체 CSS를 합친 결과물에 대한 lightningcss 기반 minify가
    // 기존 CSS 문법과 충돌해 빌드를 깨뜨리므로 비활성화한다.
    cssMinify: false,
  },
  plugins: [
    demoAiDevPlugin(),
    react(),
  ],
});
