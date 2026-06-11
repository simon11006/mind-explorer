# 스모크 체크리스트 (기능 보존 검증)

> ⚠️ 사용 전: 레이아웃 변경을 시작하기 전, 이 체크리스트를 원본 앱(현재 상태)에서 한 번 직접 수행하여 모두 통과하는지 확인하세요. 이것이 "보존해야 할 기준선"입니다.

각 레이아웃 변경 후, 변경한 화면 + 인접 항목을 아래로 확인한다.
"보이는가"가 아니라 "예전과 똑같이 작동하는가"를 본다.

참고: 화면 전환은 모두 `showScreen(screenId)` (app.js)로 이루어진다.
이 함수는 `.screen`/`.module-screen` 전체에 `hidden` 클래스를 추가한 뒤,
대상 화면만 보이게 하고 `AppState.currentScreen`을 갱신한다.
레이아웃 변경 후에도 이 패턴(showScreen으로 전환되는 대상 id, hidden 클래스 토글)이
그대로 유지되는지가 핵심 점검 포인트다.

## 로그인 / 진입 (`login-screen`)
- [ ] `student-login-form` 제출 시 `studentLogin()` 호출 → 성공하면
      `localStorage.currentUser` 저장 + `showScreen('student-dashboard')`로 전환된다
- [ ] `teacher-login-form` 제출 시 `teacherLogin()` 호출 → 성공하면
      `showScreen('teacher-dashboard')`로 전환된다 (관리자 계정 `admin`도 동일하게 동작)
- [ ] 학생 로그인 실패(틀린 비밀번호/존재하지 않는 정보) 시 기존과 동일한 안내 메시지가 뜬다
- [ ] 로그인 화면 진입 시 언어선택(`#language-selector`)이 한국어로 초기화되고
      `localStorage.studentLanguage`가 제거된다
- [ ] 학생/선생님 탭 전환(`switchLoginTab`)이 정상 동작한다
- [ ] 아이디 찾기 / 비밀번호 찾기 모달이 열리고 닫힌다

## 학생
- [ ] `student-dashboard` 진입 시 인사말(`#student-name`), 학년/반/번호(`#student-info`),
      날짜(`#current-date`)가 채워진다
- [ ] 모듈 카드(`.module-card[data-module="..."]`) 클릭 시 `openModule(module)`이 호출되어
      해당 검사 화면(`*-module`)으로 전환된다 (감정/SCT/HTP/걱정/성격/관계 6종)
- [ ] "내 기록 보기"(`#student-profile-btn`) → `student-profile` 화면으로 전환된다
- [ ] 로그아웃 버튼(`#student-dashboard-logout-btn`, `#student-profile-logout-btn`)이
      `handleStudentLogout`을 호출하고 `localStorage.currentUser`를 제거 후 로그인 화면으로 돌아간다

### 검사 모듈별 시작→완료 흐름
- [ ] **감정나침반(emotion)**: 감정 선택(`#emotion-buttons`) → `startEmotionActivity()` 진행 →
      결과가 `localStorage.currentUser`(감정기록) 및 Firestore에 반영되고,
      학생 프로필의 감정 기록(캘린더/스티커)에서 확인 가능
- [ ] **생각탐험수첩(SCT)**: `initSctModule()` → `startSctTest()` → 문항 응답 후
      "결과 분석"(`#show-sct-result`) 클릭 시 `sct-result` 영역에 결과 표시,
      `localStorage.sctResults`에 저장됨
- [ ] **마음그림여행(HTP)**: `initHtpModule()` → `startHtpAdventure()` → 그림 그리기/캡처 →
      "탐험 결과 확인하기"(`#show-htp-result`) 클릭 시 `htp-result` 표시,
      `localStorage.currentHtpTestId`가 설정됨
- [ ] **고민망원경(worry)**: `initWorryModule()` → 게시글 작성(`openWriteModal`) →
      목록에 정상 등록/조회됨 (Firestore 게시판)
- [ ] **성격돋보기(personality)**: `initPersonalityModule()` → `startPersonalityTest()` →
      44문항 응답 → "결과 분석"(`#show-personality-result`) 클릭 시 `personality-result` 표시,
      `localStorage.personalityResults`에 저장되고 다시 열어도 유지됨.
      성찰일기(`openPersonalityReflectionModal`)는 `localStorage.personalityReflections`에 저장됨
- [ ] **교우관계지도(relationship)**: `initRelationshipModule()` → 주제별 친구 선택 진행 →
      "결과 보기"(`#show-relationship-result`) 클릭 시 `relationship-result` 표시

## 교사
- [ ] `teacher-dashboard` 진입 시 t-main.js 기반으로 헤더/탭/콘텐츠가 동적 생성된다
      (초기 로딩 스피너 → 실제 대시보드로 전환)
- [ ] 학생 목록 탭(`renderStudentsTab` / `displayStudentList`)이 뜨고,
      학생 클릭 시 상세 화면으로 전환된다
- [ ] 위험도 표시: `getRiskLevelFromScore(score)` → `getRiskLevelText/Color/Description`
      조합으로 등급명·색상·설명이 기존과 동일하게 출력된다 (검사현황 개요, SCT/HTP 종합 리포트 등)
- [ ] 종합 리포트 생성(검사현황 개요 탭, t-overview.js)이 동작하고
      결과가 Firestore(`overallRiskLevel`/`riskLevel` 필드 포함)에 저장된다

## 공통
- [ ] 언어 전환(`#language-selector` → `window.I18n.setLanguage` → `translatePage()`)이
      동작하며 `data-i18n` 속성을 가진 텍스트가 즉시 바뀐다
- [ ] 로그인 화면의 헤더(상단바: 로고/언어선택/설명서 다운로드 버튼)가 정상 동작한다
- [ ] `showScreen()`으로 전환되는 모든 화면에서, 전환 전 화면은 `hidden` 처리되고
      새 화면만 노출되며 스크롤이 맨 위로 리셋된다
- [ ] 모달(`#modal-backdrop`, 교사 회원가입 등)이 열리고 닫힌다
