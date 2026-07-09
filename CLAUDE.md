# CLAUDE.md

이 저장소에서 작업을 시작하는 모든 Claude 세션은 **코드를 건드리기 전에 먼저** 다음을 읽어라:

1. **`ROADMAP.md`** (저장소 루트) — 프로젝트 개요·절대 규칙·현재 전략·단계별 체크리스트. 새 세션 복원 절차가 그 안 §0에 있다.
2. **`docs/superpowers/PROGRESS.md`** — 마지막으로 끝낸 일과 다음 할 일.

그리고 `git log --oneline -15` 로 최근 상태를 확인한 뒤, ROADMAP의 단계별 체크리스트에서 다음 미완료 항목부터 이어서 진행한다.

## 절대 규칙 (요약 — 전체는 ROADMAP §3)

- **동작(기능)은 절대 바뀌지 않는다.** 구조/마크업/스타일만 정리하고 로직은 기존 함수를 그대로 호출.
- **운영 중(Firebase+Netlify).** 모든 변경은 작은 커밋·되돌리기 가능. 의심되면 `git revert`.
- 리팩터링 커밋과 신규 기능 커밋을 섞지 않는다.
- 무엇을 바꿀지 한 줄로 알리되, 매번 허락을 구하기보다 **작은 단위로 검증하며 꾸준히 진행**한다.
- 죽은 코드는 **참조 0을 grep으로 증명한 뒤에만** 제거(동적 디스패치 주의). 증명 못 하면 남긴다.
- `?shell=new` 앱셸/레이아웃 작업은 일시 정지 상태 — 건드리지 않는다.
- **⛔ 클래식 래칫: 클래식 파일에 코드 추가 절대 금지.** 2026-07-05 하루 만에 기준선 87,817줄에서 206줄까지 완주 — `teacher/`·`shared/` 폴더 삭제, `app.js`도 `src/app/app-classic.js`로 이전됨. 남은 클래식 파일은 영구 예외 `relationship-report.js`(206줄, `file://` 호환 문제로 의도적 유지) 하나뿐. 기능 추가/수정은 React/ESM에서만, `relationship-report.js`에도 코드 추가 금지(삭제+삭제 설명 주석만 허용). 상세: 계획서 §7.
- **⛔ `-classic` ESM 파일(`src/ui/*-classic/*`, `src/app/*-classic.js`)은 축소 전용.** 옛 코드가 ESM으로 "이사만" 한 레거시라 ESM이어도 래칫 예외가 아니다. 허용: 삭제, React 이전 후 제거, 동작 보존 최소 버그 수정뿐. **이 파일들이 소유한 화면의 기능·디자인 변경 = 그 부분을 React로 새로 짜서 교체**(본보기: KFD 계획서). 전체 규칙은 ROADMAP §3-7.

## 감정 어휘/이미지 추가 절차

감정 나침반에 감정을 추가할 때는 React/ESM 쪽 단일 출처만 수정한다. classic 파일에는 추가하지 않는다.

현재 감정 나침반 기준은 `joy`, `calm`, `sad`, `anger`, `worry`, `neutral` 6개 가족에 각각 10개씩, 총 60개 감정이다. 단계별 누적 개수는 10/17/24/31/38/45/52/60이다. 새 감정을 추가할 때는 한 가족만 11개가 되지 않도록 가족별 개수와 단계별 누적 개수를 함께 재조정한다. `부끄러워`처럼 자기노출, 사회적 평가, 실수 걱정과 연결되는 감정은 `worry` 가족에 둔다.

1. `src/data/emotion-catalog.js`의 `RAW_EMOTION_CATALOG` 끝에 새 감정을 추가한다. 필수 필드는 `name`, `icon`, `color`, `category`, `coreOf`, `valence`, `energy`, `unlockLevel`, `family`다.
2. `src/data/emotion-images.js`의 `EMOTION_IMAGE_SLUGS`에 같은 순서로 새 slug를 추가한다. `RAW_EMOTION_CATALOG` 순서와 `EMOTION_IMAGE_SLUGS` 순서가 1:1로 맞아야 한다.
3. `public/assets/emotions/{slug}.svg`를 추가한다. 기존 감정 이미지처럼 같은 캐릭터 계열을 유지하되 표정, 눈썹, 입, 손동작, 작은 효과를 감정별로 다르게 만든다.
4. 감정 수가 바뀌면 `tests/data/emotion-catalog.test.js`의 총 개수, 단계별 누적 개수, 고유 이미지 개수 기대값을 함께 수정한다.
5. 화면 렌더링은 `src/ui/emotion-image/EmotionImage.jsx`와 `src/ui/emotion-image/dom.js`가 `resolveEmotionImage()`를 통해 자동 처리한다. 새 감정 화면을 따로 하드코딩하지 않는다.
6. 검증은 최소 `npx.cmd vitest run tests/data/emotion-catalog.test.js tests/ui/emotion-grid-and-drawing-test.test.jsx tests/ui/emotion-learning.rtl.test.jsx tests/ui/emotion-selected-dom.test.js tests/ui/emotion-flow-shell.test.jsx`, `node tools/check-syntax.mjs`, `npx.cmd vitest run`, `npm.cmd run build` 순서로 확인한다.

## 검증 명령

```bash
node tools/check-syntax.mjs   # ★코드 제거/수정 후 필수: 브라우저(sloppy) 문법 검사
npx vitest run     # 단위 테스트 통과 확인
npm run build      # 빌드 에러 없음 (단, 클래식 <script> JS는 Vite가 파싱 안 함 → 문법검사는 위 도구로)
npm run dev        # http://localhost:5173 로 눈 확인
```

> ⚠️ `npm run build` 통과가 "문법 정상"을 보장하지 않는다. 이 앱 JS는 클래식 `<script src>`(비모듈)이라
> Vite가 빌드 시 파싱하지 않는다. 코드 삭제·수정 뒤에는 반드시 `node tools/check-syntax.mjs`로 확인할 것.
