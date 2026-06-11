# 헤더/네비게이션 최종 유효 스타일 감사 (Header Audit)

> Task B3 Step 1 산출물. 이 문서는 **읽기 전용 조사 결과**이며, 여기 정리된 "최종 유효 스타일"이
> `src/shell/app-shell.css` 작성의 입력 자료가 된다. 어떤 기존 파일도 수정하지 않았다.

## 0. CSS 로드 순서 (index.html `<link>` 순서, 헤더 관련만 발췌)

```
01-foundation.css                (변수 정의: --primary, --spacing-*, --radius-* 등)
02-dashboards-s.css
...
20-unified-tab-headers.css       (.unified-tab-header, .dashboard-header 등 1차 통일)
...
24-header-padding-force.css      (html body 스코프로 패딩/정렬 강제)
25-header-force-override.css     (html body 스코프, 더 구체적 selector로 재강제)
26-teacher-header-final.css      (.teacher-header-unified 정의 — "최종" 클래스)
27-header-content-force.css      (.teacher-header-unified 내부 콘텐츠 위치 강제 이동)
28-growth-trend.css               (헤더와 무관)
```

CSS는 동일 specificity일 때 **나중에 로드된 파일이 이긴다**. 위 파일들은 대부분
`!important` + `html body ...` 형태의 고-specificity selector를 쓰므로, **로드 순서가 곧 우선순위**다.
즉 같은 요소에 대해 24 → 25 → 26 → 27 순으로 충돌하면 **27이 최종 승자**, 그 다음 26, 25, 24, 20 순.

> 참고: `css/99-student-name-override.css` 파일은 존재하지만 **index.html에 `<link>`로 연결되어 있지 않음**
> (현재 미사용 파일). 따라서 이번 감사 대상에서 제외(영향 없음).

---

## 1. 학생 헤더 (`#student-dashboard > header`)

마크업 (`index.html` 약 265번째 줄):
```html
<div id="student-dashboard" class="screen hidden">
    <header>
        <h1 id="dashboard-greeting">안녕하세요, <span id="student-name">학생</span>님!</h1>
        <p id="student-info">3학년 1반 1번</p>
        <p id="current-date">2025년 5월 9일 금요일</p>
    </header>
    ...
</div>
```

이 헤더는 `.dashboard-header`, `.teacher-header-unified`, `.unified-tab-header` 등의 클래스를
**갖고 있지 않으므로** 24~27번 force CSS의 영향을 받지 않는다. 적용되는 것은
`css/01-foundation.css`의 일반 `header` 규칙뿐이다.

**최종 유효 스타일 (`#student-dashboard > header`):**

| 속성 | 값 | 출처 |
|---|---|---|
| `text-align` | `center` | 01-foundation.css `header` |
| `margin-bottom` | `var(--spacing-md)` (1rem) | 01-foundation.css `header` |
| `padding` | `var(--spacing-md)` (1rem) | 01-foundation.css `header` |
| `border-radius` | `var(--radius-medium)` (12px) | 01-foundation.css `header` |
| `background-color` | `var(--bg-white)` (#FFFFFF) | 01-foundation.css `header` |
| `box-shadow` | `var(--shadow-light)` (0 2px 5px rgba(0,0,0,0.1)) | 01-foundation.css `header` |

**`header h1` (`#dashboard-greeting`):**

| 속성 | 값 | 출처 |
|---|---|---|
| `color` | `var(--primary-dark)` (#00897B) | 01-foundation.css `header h1` |
| `font-size` | `var(--font-xxlarge)` (2rem) | 01-foundation.css `header h1` |
| `margin-bottom` | `var(--spacing-xs)` (0.25rem) | 01-foundation.css `header h1` |

**`header p` (`#student-info`, `#current-date`):**

| 속성 | 값 | 출처 |
|---|---|---|
| `color` | `var(--text-medium)` (#666666) | 01-foundation.css `header p` |
| `margin-bottom` | `var(--spacing-xs)` (0.25rem) | 01-foundation.css `header p` |

`#student-name` span 자체에는 (99-student-name-override.css가 미연결이므로) 별도 색/폰트
강제가 적용되지 않고, 부모 `header h1`의 색/크기를 그대로 상속한다.

---

## 2. 로그인 화면 상단 바 (`.login-top-bar`)

마크업 (`index.html` 약 94~119번째 줄):
```html
<header class="login-top-bar">
    <div class="login-top-bar-inner">
        <div class="login-top-logo"> ... </div>
        <div class="login-top-actions">
            <div class="login-lang-wrap"> ... <select id="language-selector" class="login-lang-select"> ... </select> </div>
            <button class="login-top-btn" onclick="downloadStudentManual(event)"> ... </button>
            <button class="login-top-btn" onclick="downloadTeacherManual(event)"> ... </button>
        </div>
    </div>
</header>
```

이 바는 24~27번 force CSS의 selector(`.dashboard-header`, `.teacher-header-unified` 등)와
겹치지 않는다. 모든 스타일은 `css/01-foundation.css`에서 옴 (24~27의 영향 없음).

**최종 유효 스타일:**

| selector | 속성 | 값 |
|---|---|---|
| `.login-top-bar` | `position` | `fixed` |
| | `top/left/right` | `0` |
| | `z-index` | `100` |
| | `background` | `rgba(255,255,255,0.88)` |
| | `backdrop-filter` | `blur(16px)` |
| | `box-shadow` | `0 4px 24px rgba(0,106,108,0.07)` |
| | `padding` | `14px 24px` (모바일 `@max-width:768px`: `12px 16px`) |
| `.login-top-bar-inner` | `max-width` | `960px` |
| | `margin` | `0 auto` |
| | `display` | `flex` |
| | `justify-content` | `space-between` |
| | `align-items` | `center` |
| `.login-top-logo` | `display` | `flex` |
| | `align-items` | `center` |
| | `gap` | `8px` |
| | `font-family` | `'Jua', sans-serif` |
| | `font-size` | `1.35rem` |
| | `font-weight` | `900` |
| | `color` | `#0D9488` |
| `.login-top-icon` | `font-size` | `1.7rem` |
| | `color` | `#0D9488` |
| `.login-top-actions` | `display` | `flex` |
| | `align-items` | `center` |
| | `gap` | `16px` |
| `.login-lang-wrap` | `display` | `flex` |
| | `align-items` | `center` |
| | `gap` | `6px` |
| | `color` | `#888` |
| | `font-size` | `0.9rem` |
| `.login-lang-select` | `border` | `none` |
| | `background` | `transparent` |
| | `font-size` | `0.85rem` |
| | `color` | `#555` |
| | `font-weight` | `500` |
| | `cursor` | `pointer` |
| | `outline` | `none` |
| `.login-top-btn` | `display` | `flex` |
| | `align-items` | `center` |
| | `gap` | `5px` |
| | `border` | `none` |
| | `background` | `transparent` |
| | `font-size` | `0.85rem` |
| | `color` | `#777` |
| | `font-weight` | `500` |
| | `cursor` | `pointer` |
| | `transition` | `color 0.2s` |
| | `padding` | `0` |
| `.login-top-btn:hover` | `color` | `#4DBABC` |

> 참고: `--primary`(#4DB6AC)와 `#0D9488`/`#4DBABC`는 다른 값이다 — 최종 유효 스타일이
> 디자인 변수와 다른 하드코딩 값이므로, 계획 지침에 따라 **변수 치환 없이 그 값을 그대로** 셸 CSS에 사용한다.

---

## 3. 교사 대시보드 통일 헤더 (`.teacher-header-unified` / `.dashboard-header` 계열)

이 헤더들은 `index.html`에는 정적 마크업이 없고, `teacher/*.js`가 동적으로
`<div class="dashboard-header teacher-header-unified"> ... <div class="header-content"> ... </div> </div>`
형태(또는 `.analysis-header`, `.counseling-header`, `.section-header-main`,
`.worry-board-header`, `.resource-share-header`, `.settings-header`,
`.emotion-analysis-header`, `.worry-telescope-header` 등의 변형)로 렌더한다.
공통 자식 클래스: `.header-content`, `.title-section`/`.header-text`, `.action-section`,
`.header-actions`, `.header-stats`, `.date-navigation`, `.quarter-selector`, `.month-selector`,
`.stat-item`(`.stat-number`, `.stat-label`), `.date-nav-btn`, `.date-display`.

24 → 25 → 26 → 27 순서로 충돌 규칙을 누적 적용한 **최종 유효 스타일**(나중 파일이 이김):

### 3.1 헤더 컨테이너 (`.dashboard-header.teacher-header-unified` 등 `[class*="header"].teacher-header-unified`)

| 속성 | 최종 값 | 결정한 파일(우선순위 최종) |
|---|---|---|
| `display` | `flex` | 26 (27/25/24와 동일값으로 일치) |
| `align-items` | `center` | 26 |
| `justify-content` | `space-between` | 26 |
| `min-height` / `max-height` / `height` | `120px` (모바일 768px: `100px`, 480px: `auto`) | 26 |
| `padding` | `24px 20px` (모바일 768px: `20px 12px`, 480px: `16px 10px`) | 26 (24/25도 `24px 20px`로 일치) |
| `margin` | `0 0 32px 0` | 26 (24의 `margin-bottom: 32px`와 일치) |
| `box-sizing` | `border-box` | 26 |
| `background` | `linear-gradient(135deg, #667eea 0%, #764ba2 100%)` | 26 |
| `color` | `white` | 26 |
| `border-radius` | `12px` | 26 |
| `border` | `none` | 26 |
| `box-shadow` | `0 4px 20px rgba(102, 126, 234, 0.3)` | 26 (20의 `box-shadow: none`보다 26이 나중 → 26 승) |
| `font-family` | `'Noto Sans KR', sans-serif` | 26 |
| `position` | `relative`, `z-index: 1` | 26 |

`#teacher-dashboard [class*="header"]` (25번, 더 일반적 selector)도 `padding-left/right: 20px`,
`padding-top/bottom: 24px`을 강제하지만 26의 더 구체적인 `.teacher-header-unified` 규칙이
같은 값(`24px 20px`)으로 일치하므로 충돌 없음.

### 3.2 헤더 내부 컨테이너 (`.header-content`)

| 속성 | 최종 값 | 결정 파일 |
|---|---|---|
| `display` | `flex` | 27 |
| `justify-content` | `space-between` | 27 (26/25/24 동일) |
| `align-items` | `center` | 27 |
| `width` | `100%` | 27 |
| `padding` | `0 12px` | **27** (26은 `padding: 0`, 25/24도 `padding: 0` — 27이 마지막에 `0 12px`로 덮어씀 → **최종은 `0 12px`**) |
| `margin` | `0` | 27/26/25/24 일치 |
| `box-sizing` | `border-box` | 26/27 |
| `gap` | `20px` | 26 (27은 gap을 재정의하지 않음 → 26 값 유지) |

### 3.3 제목 섹션 (`.title-section`, `.header-text`)

| 속성 | 최종 값 | 결정 파일 |
|---|---|---|
| `display` | `flex` | 25/26 |
| `flex-direction` | `column` | 25/26 |
| `justify-content` | `center` | 25/26 |
| `align-items` | `flex-start` | 25/26 |
| `flex` | `1` | 25/26 |
| `margin-left` | `-10px` | **27** (26/25는 `margin: 0` — 27이 나중에 `margin-left: -10px` 추가 → 최종은 `margin-left: -10px`, 다른 margin 값은 `0`) |
| `padding-left` | `10px` | **27** (26/25는 `padding: 0` → 27이 `padding-left: 10px`로 덮음, 다른 padding은 `0`) |

### 3.4 제목/부제목 텍스트 (`h2`, `.dashboard-title`, `.page-title`, `.section-main-title` / `p`, `.header-subtitle`, `.page-subtitle`, `.module-description`)

| selector | 속성 | 최종 값 | 결정 파일 |
|---|---|---|---|
| 제목류 (`h2` 등) | `font-family` | `'Noto Sans KR', sans-serif` | 26 (20은 `'Jua', 'Noto Sans KR'`이지만 26이 나중 → 26 승) |
| | `font-size` | `1.8rem` (768px: `1.5rem`) | 26 |
| | `font-weight` | `700` | 26 |
| | `color` | `white` | 26 |
| | `margin` | `0` | 26 (24의 `margin: 0 0 8px 0`보다 26이 나중 → **최종 `margin: 0`**) |
| | `padding` | `0` | 26 |
| | `line-height` | `1.2` | 26 |
| 부제목류 (`p` 등) | `font-family` | `'Noto Sans KR', sans-serif` | 26 |
| | `font-size` | `1rem` (768px: `0.9rem`) | 26 |
| | `font-weight` | `400` | 26 |
| | `color` | `rgba(255, 255, 255, 0.9)` | 26 |
| | `margin` | `4px 0 0 0` | 26 |
| | `padding` | `0` | 26 |
| | `line-height` | `1.4` | 26 |

### 3.5 액션 섹션 (`.header-actions`, `.header-stats`, `.date-navigation`)

공통 베이스 (25/26 일치):

| 속성 | 값 |
|---|---|
| `display` | `flex` |
| `align-items` | `center` |
| `justify-content` | `flex-end` (단, `.date-navigation`은 27이 `justify-content: center`로 재정의 — 아래 참조) |
| `flex-shrink` | `0` |
| `margin` | `0` (단, 아래 27 규칙으로 `.header-actions`/`.date-navigation`은 재정의됨) |
| `padding` | `0` (단, 아래 27 규칙으로 재정의됨) |
| `gap` | `12px` |

**`.header-actions`** 최종 (27이 마지막 승자):

| 속성 | 최종 값 |
|---|---|
| `margin-left` | `-100px` |
| `padding-left` | `100px` |
| `margin-right` | `0` |
| `padding-right` | `0` |
| `justify-content` | `flex-end` (25에서 재확인) |

단, `.analysis-header .header-actions` (설정 탭 전용)는 더 구체적이며 27이 최종:
`margin-left: -120px; padding-left: 120px; margin-right: -20px; padding-right: 20px;`

**`.date-navigation`** 최종 (27이 마지막 승자):

| 속성 | 최종 값 |
|---|---|
| `margin-left` | `auto` |
| `padding-left` | `0` |
| `margin-right` | `auto` |
| `padding-right` | `20px` |
| `display` | `flex` |
| `align-items` | `center` |
| `justify-content` | `center` |
| `width` | `auto` |
| `position` | `relative` |

`.today-dashboard .date-navigation` (오늘 마음 날씨 탭 전용, 27이 최종 — 더 구체적):

| 속성 | 최종 값 |
|---|---|
| `display` | `flex` |
| `align-items` | `center` |
| `justify-content` | `center` |
| `margin` | `0 auto`, `margin-right: 20px` |
| `width` | `auto` |
| `gap` | `0px` |
| `background-color` | `rgba(255, 255, 255, 0.15)` |
| `border-radius` | `35px` |
| `padding` | `6px 12px` |
| `border` | `1px solid rgba(255, 255, 255, 0.3)` |
| `box-shadow` | `0 2px 8px rgba(0, 0, 0, 0.1)` |
| `position` | `relative` |

`.quarter-selector` (검사결과 탭 전용, 27이 최종):
`margin-left: -50px; padding-left: 50px; margin-right: 0; padding-right: 0;`
(나머지 display/gap/align/justify는 24의 값 유지: `display:flex; align-items:center; justify-content:flex-end; flex-shrink:0; gap:8px;`)

`.header-stats` 최종: 25/26 베이스 그대로 (`display:flex; align-items:center; justify-content:flex-end; flex-shrink:0; margin:0; padding:0; gap:12px;`).
단 `.counseling-header.teacher-header-unified .header-stats`는 27이 최종:
`margin-left: -30px; padding-left: 30px; margin-right: 0; padding-right: 0; justify-content: flex-end;`

### 3.6 통계 아이템 (`.stat-item`, `.stat-number`, `.stat-label`)

| selector | 속성 | 최종 값 | 출처 |
|---|---|---|---|
| `.stat-item` | `background` | `rgba(255, 255, 255, 0.25)` | 26 |
| | `border` | `1px solid rgba(255, 255, 255, 0.3)` | 26 |
| | `box-shadow` | `0 2px 8px rgba(0, 0, 0, 0.1)` | 26 |
| | `border-radius` | `8px` | 26 |
| | `padding` | `12px 16px` | 26 |
| | `text-align` | `center` | 26 |
| | `min-width` | `80px` | 26 |
| `.stat-number` | `color` | `#FFFFFF` | 26 |
| | `text-shadow` | `0 2px 4px rgba(0, 0, 0, 0.5)` | 26 |
| | `font-weight` | `700` | 26 |
| | `font-size` | `1.5rem` | 26 |
| | `margin/padding` | `0` | 26 |
| `.stat-label` | `color` | `#FFFFFF` | 26 |
| | `text-shadow` | `0 1px 3px rgba(0, 0, 0, 0.4)` | 26 |
| | `font-weight` | `600` | 26 |
| | `font-size` | `0.9rem` | 26 |
| | `margin` | `4px 0 0 0` | 26 |
| | `padding` | `0` | 26 |

### 3.7 날짜 네비게이션 버튼/표시 (`.date-nav-btn`, `.date-display`)

일반(`.teacher-header-unified .date-nav-btn`, 26이 정의):

| 속성 | 값 |
|---|---|
| `background` | `rgba(255, 255, 255, 0.2)` |
| `border` | `1px solid rgba(255, 255, 255, 0.3)` |
| `color` | `white` |
| `padding` | `8px 12px` |
| `border-radius` | `6px` |
| `font-size` | `0.9rem` |
| `cursor` | `pointer` |
| `transition` | `all 0.3s ease` |
| `:hover` → `background: rgba(255,255,255,0.3); transform: translateY(-1px);` | |

`.today-dashboard .date-nav-btn` (27이 더 구체적·나중 → 최종, 오늘 마음 날씨 탭 전용):

| 속성 | 값 |
|---|---|
| `background` | `rgba(255, 255, 255, 0.9)` |
| `border` | `none` |
| `border-radius` | `10px` |
| `width` / `height` | `32px` |
| `color` | `#667eea` |
| `box-shadow` | `0 2px 8px rgba(0, 0, 0, 0.1)` |
| `margin` | `0 3px` |

`.date-display` 일반(24가 정의, 27이 재정의 안 한 부분 유지): `margin: 0; padding: 8px 12px; white-space: nowrap; text-align: center;`
`.today-dashboard .date-display` (27이 최종):

| 속성 | 값 |
|---|---|
| `font-weight` | `600` |
| `color` | `white` |
| `padding` | `6px 14px` |
| `border-radius` | `20px` |
| `min-width` | `130px` |
| `font-size` | `0.9rem` |
| `background-color` | `transparent` |
| `margin` | `0 6px` |

`.date-navigation .date-nav-btn:last-child` 최종(27): `margin-right: 0; padding-right: 8px;`

### 3.8 헤더 내 버튼 (`.header-actions .btn`)

26/27/25 모두 동일 값으로 최종 일치:

| 속성 | 값 |
|---|---|
| `background` | `rgba(255, 255, 255, 0.2)` |
| `color` | `white` |
| `border` | `1px solid rgba(255, 255, 255, 0.3)` |
| `padding` | `8px 16px` |
| `border-radius` | `6px` |
| `font-size` | `0.875rem` |
| `font-weight` | `500` |
| `display` | `flex` |
| `align-items` | `center` |
| `justify-content` | `center` |
| `gap` | `6px` |
| `transition` | `all 0.2s ease` |
| `cursor` | `pointer` |
| `text-decoration` | `none` |
| `white-space` | `nowrap` |
| `min-width` | `120px` |
| `margin` | `0` |
| `:hover` | `background: rgba(255,255,255,0.3); border-color: rgba(255,255,255,0.5); transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.15);` |
| `:disabled` | `opacity: 0.6; cursor: not-allowed; transform: none;` |
| `i` (아이콘) | `font-size: 1rem; margin-right: 0;` |

### 3.9 아이콘 (`.teacher-header-unified i`, `.bx`)

| 속성 | 값 | 출처 |
|---|---|---|
| `color` | `white` | 20 |
| `font-family` | `'boxicons'` | 26 |
| `margin-right` | `8px` (단, `.header-actions .btn i`는 위 3.8에서 `0`으로 재정의 — 더 구체적이라 우선) | 26 |

---

## 4. 네비게이션 탭 (`.tabs`, `.tab-btn` — 학생 프로필 탭 등)

`index.html` 약 1142~1147번째 줄:
```html
<div class="tabs">
    <button class="tab-btn active" data-tab="emotion-history" data-i18n="profile.tabs.emotionHistory">감정 기록</button>
    <button class="tab-btn" data-tab="test-history" data-i18n="profile.tabs.testHistory">검사 기록</button>
    <button class="tab-btn" data-tab="badges-collection" data-i18n="profile.tabs.badges">나의 배지</button>
    <button class="tab-btn" data-tab="settings" data-i18n="profile.tabs.settings">설정</button>
</div>
```

24~27번 force CSS는 `.tabs`/`.tab-btn`을 직접 다루지 않는다(해당 클래스가 selector에 없음).
이 영역은 24~27의 영향 밖이므로 **이번 B3 셸 CSS의 1차 범위에 포함하지 않는다**
(B3는 24~27이 다루는 헤더 영역에 집중). Phase C에서 학생 프로필 화면 이전 시
`02-dashboards-s.css`/`17-personality-module.css` 등에서 `.tabs`/`.tab-btn` 정의를 별도 조사한다.

---

## 5. 요약 — 이번 B3에서 셸 CSS로 옮긴 영역

| 영역 | 셸 클래스(예정) | 소스 |
|---|---|---|
| 학생 헤더 (`#student-dashboard > header`) | `.app-shell__student-header` | §1 |
| 로그인 상단 바 (`.login-top-bar`) | `.app-shell__login-bar` | §2 |
| 교사 통일 헤더 (`.teacher-header-unified` 계열) | `.app-shell__teacher-header` | §3 |

`.tabs`/`.tab-btn`(§4)은 24~27의 대상이 아니므로 이번 단계 범위 밖(Phase C에서 처리).
