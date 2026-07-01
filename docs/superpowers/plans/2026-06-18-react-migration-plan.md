> ⛔ **이 문서는 `2026-07-01-react-redesign-master-plan.md`로 대체됨(2026-07-01).**
> 역사적 기록으로만 보존. 활성 계획은 마스터 계획서를 볼 것.

# React Migration Plan

> 목적: Claude 또는 Codex 새 세션에서 React 이관 작업을 이어갈 때 보는 기준 문서.
> 세션 시작 시 `ROADMAP.md`, `docs/superpowers/PROGRESS.md`, 이 문서를 순서대로 읽고 진행한다.

## 원칙

- 기능 동작은 바꾸지 않는다. 화면/마크업/상태 표현만 React로 옮기고, 저장·분석·Firestore·AI 로직은 기존 함수를 그대로 호출한다.
- 한 번에 전체 앱을 갈아엎지 않는다. 화면 단위 React island를 늘린 뒤, 충분히 안정화되면 마지막에 React 중심 구조로 전환한다.
- 각 단계는 작은 커밋으로 끝낸다.
- 수정 뒤에는 반드시 아래를 실행한다.

```bash
node tools/check-syntax.mjs
npx vitest run
npm run build
```

## 현재 React 이관 완료

1. 학생 `내 기록` 요약 island
2. 학생 감정 일기 카드 island
3. 교사 성장 추이 shell island
4. 교사 성장 추이 안의 마음 지표 화면 island
5. 교사 대시보드 최상위 shell island
6. 학생 감정 나침반 선택 그리드 island

## 추천 진행 순서

### 1. 학생 감정 나침반 전체 흐름

감정 선택 그리드는 이미 React로 이관됐다. 다음은 같은 화면의 나머지 흐름을 단계적으로 옮긴다.

- 감정 선택 화면 shell
- 강도 선택 화면
- 이유 입력 화면
- 추천/완료 화면
- 저장/AI/상담 로직은 기존 함수 호출 유지

추천 이유:
- 학생 핵심 사용 흐름이다.
- 최근 작업한 감정 가족 그리드와 바로 이어진다.
- 저장 로직을 건드리지 않고 UI만 옮길 수 있다.

### 2. 감정 학습하기 화면 정리

이미 `src/ui/emotion-learning` React island가 있다. 다음 작업은 완전 신규 이관보다 정리·안정화에 가깝다.

- 문구 깨짐/표시 상태 점검
- 퀴즈 진행 상태 정리
- 완료 기록 저장 실패/성공 UI 분리
- 감정 나침반 단계와 표시 문구 연결 확인

### 3. 학생 대시보드 shell

검사 모듈 본체는 건드리지 않고 학생 홈만 먼저 React shell로 묶는다.

- 학생 헤더
- 모듈 카드 영역
- 내 기록 요약
- 감정 상태/최근 기록 영역
- 배지/학습 진행 요약

기존 `openModule`, `updateStudentDashboard`, 각 검사 진입 함수는 그대로 호출한다.

### 4. 교사 학생 관리 탭

교사 대시보드 shell은 이미 React로 옮겼으므로, 탭 단위 이관을 시작한다. 첫 대상은 학생 관리가 좋다.

- 학생 목록
- 검색/필터
- 상태 요약 카드
- 학생 상세 진입 버튼

학생 상세 화면 자체는 다음 단계로 분리한다.

### 5. 교사 오늘 마음 날씨 탭

- 날짜 선택
- 학급 감정 현황
- 학생별 카드
- 요약/AI 표시 영역

데이터 로딩과 분석 함수는 기존 함수 유지.

### 6. 교사 검사 결과 탭

여기부터는 검사 종류가 많으므로 공통 컴포넌트를 먼저 만든다.

- 검사 결과 카드
- 검사 결과 목록
- 빈 상태/로딩/오류 상태
- SCT/HTP/성격/교우관계/PITR/KFD 결과 진입 연결

### 7. 교사 상담 관리 / 수업 아이디어 공유터

폼, 댓글, 첨부, 상태 변경이 많으므로 뒤로 미룬다.

- 먼저 읽기 화면
- 그 다음 작성/수정 폼
- 마지막에 댓글/첨부/좋아요 같은 상호작용

### 8. 검사 모듈 본체

가장 마지막 큰 단계다.

권장 순서:

1. PITR/KFD: 최근 만든 기능이고 공통 factory가 있어 비교적 옮기기 좋다.
2. 성격돋보기
3. 교우관계지도
4. SCT
5. HTP
6. 고민망원경

각 모듈은 화면만 React로 옮기고 저장 payload 생성/Firestore 저장 함수는 기존 함수 유지.

### 9. 전역 상태/라우팅 정리

대부분의 주요 화면이 React island가 된 뒤에 진행한다.

- `AppState` 직접 조작 줄이기
- `showScreen` 호출 축소
- `window.*` 브리지 정리
- React 상태/라우팅 구조 도입

### 10. 최종 React 앱 전환

마지막 단계다.

- `index.html`의 classic script 의존 축소
- React 앱 엔트리 중심 재배치
- 남은 classic script를 모듈화
- Netlify/Firebase 배포 경로 검증

## 다음에 바로 할 일

다음 코드 작업은 **학생 감정 나침반 전체 흐름 이관 1단계**로 잡는다.

권장 첫 커밋:

- `emotion-module.js`의 감정 선택 화면 shell을 React island로 추가
- 기존 `createEmotionButtons`, `selectEmotion`, 강도 화면 이동 함수는 그대로 호출
- fallback 유지

완료 기준:

- 감정 선택 화면이 기존과 같은 선택 동작을 한다.
- `node tools/check-syntax.mjs`, `npx vitest run`, `npm run build` 통과.
- `docs/superpowers/PROGRESS.md`에 완료 기록 추가.
