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

## 교사 탭 추가 절차 (헤더·본문 폭 통일 — 필수)

교사 대시보드에 탭을 새로 추가할 때, **헤더와 본문 컨테이너는 기존 탭과 픽셀 단위로 같아야 한다.**
자체 헤더나 자체 `max-width`를 만들면 탭을 옮길 때 내용이 덜컥 움직이고 앱이 조각조각처럼 보인다.
(2026-07-26 검사 안내서 탭이 자체 그라디언트 헤더 + `max-width: 1180px`를 써서 실제로 이 문제가 났다.)

**1. 헤더는 공용 클래스를 그대로 쓴다.** 직접 만들지 않는다.

```jsx
<header className="analysis-header teacher-header-unified app-shell__teacher-header">
  <div className="header-content">
    <div className="title-section">
      <h2 className="page-title"><i className="bx bx-아이콘" aria-hidden="true" /> 탭 이름</h2>
      <p className="page-subtitle">한 줄 설명</p>
    </div>
  </div>
</header>
```

`css/33-teacher-theme-login.css`가 이 클래스에 배경·폭·타이포를 통일 적용한다. 제목은 32px 흰 글씨,
배경은 공용 teal 그라디언트로 자동 결정되므로 색·크기를 따로 지정하지 말 것.

**2. 루트 컨테이너에 `max-width`/`margin: 0 auto`/좌우 `padding`을 두지 않는다.**
좌우 여백은 `#tab-content`가 이미 갖고 있다. 루트는 `width: 100%`만 쓴다
(본보기: `src/ui/teacher-student-home/teacher-student-home.css`의 `.teacher-student-home`).

```css
.내-탭-루트 {
  display: flex;
  flex-direction: column;
  gap: var(--mte-space-4);
  width: 100%;
  padding-bottom: 40px;   /* 아래 여백만 허용 */
}
```

**3. 배선은 4곳.** `src/ui/teacher-guide/`를 그대로 본떠라(본보기 커밋: 검사 안내서 탭).
- `src/ui/<탭>/mount.js` — `getOrCreateSharedRoot`로 `#tab-content`에 마운트(`createRoot` 직접 호출 금지)
- `src/data/index.js` — mount 함수 import + `window.mountXxx` 노출
- `src/ui/teacher-main/main-classic.js` — 탭 버튼(관리자/교사 모드 **둘 다**), 로딩 문구, `switch` case.
  래칫 예외로 허용되는 건 이 배선 3줄뿐이다. 로직은 React 쪽에 둔다.
- `tests/ui/<탭>-view.rtl.test.jsx` — 렌더 테스트

**4. 검증은 DOM 실측으로 한다.** 스크린샷만으로는 폭 차이를 놓친다. 같은 `#tab-content`에 기존 탭과
새 탭을 차례로 마운트해 루트/헤더의 `left`·`width`가 같은지 확인한다. `tests/ui/teacher-tab-layout-contract.test.js`가
공용 헤더 사용과 루트 `max-width` 부재를 자동으로 검사하므로, 새 탭은 그 목록에 추가한다.

## 감정 어휘/이미지 추가 절차

감정 나침반에 감정을 추가할 때는 React/ESM 쪽 단일 출처만 수정한다. classic 파일에는 추가하지 않는다.

현재 감정 나침반 기준은 `joy`, `calm`, `sad`, `anger`, `worry`, `neutral` 6개 가족에 각각 9개씩, 총 54개 감정이다. 단계별 누적 개수는 10/17/23/29/35/41/47/54이다(신규 10/7/6/6/6/6/6/7). 새 감정을 추가할 때는 한 가족만 많아지지 않도록 가족별 개수와 단계별 누적 개수를 함께 재조정한다. 이 숫자를 고칠 때는 `tests/data/emotion-catalog.test.js`의 기대값이 단일 출처이므로 거기부터 확인한다. `부끄러워`처럼 자기노출, 사회적 평가, 실수 걱정과 연결되는 감정은 `worry` 가족에 둔다.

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
