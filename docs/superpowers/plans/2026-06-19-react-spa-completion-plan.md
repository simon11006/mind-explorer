> ⛔ **이 문서는 `2026-07-01-react-redesign-master-plan.md`로 대체됨(2026-07-01).**
> Phase 1~13의 상세 완료 기록은 역사적 참고용으로 보존. 활성 계획·다음 할 일은 마스터 계획서를 볼 것.

# React SPA Completion Plan

## How To Read This Plan

This is the live checklist for finishing the React migration.

- `[x]` means completed and verified.
- `[~]` means started or partially complete.
- `[ ]` means not started.
- Keep each checked item small enough to verify with tests and, when UI is involved, browser smoke checks.
- Do not remove classic scripts in bulk. Convert one ownership boundary at a time and keep fallback behavior until coverage exists.

## Current Progress Snapshot

- [x] Vite-backed hybrid app is in place.
- [x] React islands already own several student, teacher, test-shell, and emotion-flow surfaces.
- [x] Priority 1-9 React island migration work is effectively complete.
- [~] Full React SPA migration has started with Phase 1.
- [x] Phase 1 ESM entry consolidation is complete for the safe bootstrap scope.
- [x] Phase 2 router/app-state ownership bridge is complete for the current hybrid app boundary.
- [~] Phase 3 repository migration has started with class settings, emotion learning progress, emotion records, student records, and teacher-today support data.
- [~] Phase 4 teacher React ownership has started beyond shells with the teacher emotion-level control and teacher-today data helpers.
- [~] Phases 3-5 remain overall because many screens are still DOM-owned.
- [x] Phase 6 ESM/classic-script removal is complete **for the current app script boundary only** — this means the `<script>` tags are now `type="module"`, NOT that the 30+ monolith files stopped owning DOM/Firestore/`window`. See "Plan Review Findings" below before reading this as near-done.
- [ ] Phase 7+ full React ownership remains (this is the bulk of the real work).

Current branch status as of 2026-06-19:

- Latest completed commits before this checklist pass: `caa2239 feat: consolidate app esm bootstrap`, `59b5bdc docs: expand react spa completion checklist`, `0d87be5 feat: complete react spa phases 1 and 2`, `cdf5d00 feat: start react spa phases 3 and 4`, `a2b517b feat: add emotions repository boundary`, `96293da feat: add student records repository boundary`.
- `main` is ahead of `origin/main` by 6 commits before the current teacher-today repository pass.

## Plan Review Findings (2026-06-20) — READ THIS BEFORE TRUSTING THE CHECKBOXES

A review found the checkbox state above is honest *for what it measures* but easy to
misread as "almost done." Five corrections to keep a fresh session from drawing the
wrong conclusion:

1. **"Phase 6 complete / no legacy app scripts" is about script-tag FORM, not ownership.**
   The 30+ monolithic vanilla files (`emotion-module.js`, `t-main.js`, `sct-module.js`,
   the `teacher/t-*.js` set, etc.) were converted from `<script defer>` to
   `<script type="module">`. `tools/check-react-migration.mjs` only counts non-module
   app scripts, so it reports 0 and Phase 6 reads "done." But those files **still own all
   DOM rendering, still call Firestore directly, and still rely on `window.*` globals**
   (bridged by `src/app/legacy-globals.js`). Phase 6 = "tag form migrated," NOT "DOM
   ownership migrated." The real work (Phases 8-12) is the large remainder.
   - Action item: before relying on `type="module"` semantics, confirm these files still
     work as modules (module top-level declarations are NOT global; functions are exposed
     via `legacy-globals.js` / explicit `window.X =`). If anything relies on implicit global
     hoisting it is a latent break — verify with `node tools/check-syntax.mjs` + live load.

2. **The real progress metric is the direct-Firestore-call-site burndown, and it is not
   tracked as checkboxes.** It moved 793 → 777 and has not been re-scanned to zero. Use the
   burndown table below as the single source of truth for Phase 3, not the prose in
   "Immediate Next Work."

3. **Phases 4-5 are superseded by Phases 9-11 — do not work both.** Phase 4 (Teacher → React)
   is the same scope as Phase 10; Phase 5 (test modules + emotion final) overlaps Phase 11
   and the emotion parts of Phase 9. Treat 4/5 as earlier drafts kept for history. The
   forward backlog after Phase 3 reads finish is: **Phase 8 (state store) → 9 (student) →
   10 (teacher) → 11 (test modules) → 12 (legacy removal) → 13 (de-bridge to idiomatic React).**
   Phases 1-12 give a *structural* React SPA that still uses global bridges; **Phase 13 is the
   actual "complete React app" finish line** (real router, hooks/store instead of
   `window.MaumData`/`window.AppState`, single ESM entry, component tests).

4. **Systemic write-routing hazard (found 2026-06-20, commit `79afadf`):** the repository
   merge pattern `{ id: docSnap.id, ...docSnap.data() }` lets a payload `id` field in the
   document data OVERWRITE the real Firestore doc id (left-to-right spread). `teachers`
   stores its own login `id`, so write/delete refs built from the merged `.id` pointed at
   the WRONG document — a "behavior never changes" violation. **Before routing any
   collection's WRITES through a repository `.id`, grep that collection's create payload for
   an `id` field and confirm no collision.** Add this audit as a precondition to every
   remaining write-boundary slice. (Verified clean so far: students, emotions, sct_tests,
   htp_tests, worryPosts.)

5. **Live verification is being deferred indefinitely, but this is a production app (real
   schools on Firebase).** Almost every phase acceptance requires a browser smoke check that
   keeps slipping. Adopt a hard gate: **no phase may be marked `[x]` complete until a teacher
   login + student flow smoke pass is recorded in `PROGRESS.md`** (see `SMOKE-CHECKLIST.md`).
   Repository/read migrations may land per-commit on `check-syntax` + `vitest`, but the
   *phase* does not close without live evidence.

Mandatory verification after every slice (carry-over from ROADMAP §3-4):
`node tools/check-syntax.mjs` (REQUIRED — `npm run build` does not parse classic JS) →
`npx vitest run` → for any UI-affecting slice, a dev-server load with console-error-zero.
Behavior never changes; commit small; `git revert` on doubt.

### Phase 3 burndown — direct Firestore READ call sites per classic file

Source of truth for "Replace classic direct Firestore queries one flow at a time."
Numbers are remaining tracked READ call sites as of 2026-06-20; drive each to 0, then
re-run the full repo scan to refresh the 777 total.

- [x] `teacher/t-main.js` — 0 (migrated `ff0e6ec`/`c7166bb`; batch-fix/cascade-delete/limit() calls left by design)
- [x] `teacher/t-students-detail.js` — 0 (migrated `4612c74`; `getStudentTestResults` retry cascade + `aiChatSessions` deferred by design — all remaining getDocs are fallback paths)
- [x] `teacher/t-growth-trend.js` — 0 (migrated `53d3da8`)
- [x] `teacher/t-today.js` — 0 (audit found already migrated; stale counter)
- [x] `teacher/t-overview.js` — 0 (migrated `d1709db`; `orderBy`/`limit` cases resolved)
- [x] `teacher/t-counseling.js` — 0 (migrated `0735664`/`fa40e1f`)
- [x] `emotion-module.js` — 0 (1 genuine gap migrated `797d450`; 5-variation retry cascade deferred, documented)
- [x] `sct-module.js` — 0 (migrated `797d450`; `limit(1)` latest-testId left, documented)
- [x] `htp-module.js` — 0 (migrated `d9a5f11`; `limit(1)` latest-testId left, documented)
- [x] `personality-module.js` — 0 (migrated `565e815`)
- [x] `relationship-module.js` — 0 (migrated `7216430`; `limit(1)` left, documented)
- [x] `worry-module.js` — 0 (migrated `2af2e47`; `postLikes` getDoc left — no primitive)
- [x] **Phase 3 burndown complete** — all tracked files at 0 (remaining direct Firestore calls are fallback paths, limit() queries, or batch-ref operations documented as intentional)

> Convention being preserved: where a query uses `limit(...)` or a retry/fallback cascade
> whose trigger ORDER matters, it is left direct **on purpose** and documented in the commit
> + PROGRESS, not silently skipped. New repository primitives (`orderByField`, etc.) are
> added only when a flow genuinely needs them.

### End-state definition-of-done inventory (drive each to 0 in Phase 12)

These are the real "is it actually a React SPA" gauges; none are tracked yet. Add counts:

- [x] `window.*` exports with no remaining callers — **150+ removed** across Phase 12 sessions 1~6 (2026-06-27/28). All remaining window exports verified live by grep. PROGRESS.md 상세 로그 참고.
- [ ] inline `onclick=`/`on*=` handlers inside classic *module bodies* (not just `index.html`). (app.js 19건, t-overview.js 19건, t-students-detail.js 27건 등 — 라이브 스모크 없이 제거 불가)
- [ ] `innerHTML`-based screen renderers still owning a route. (⏸️ 라이브 필요)
- [ ] classic module files reduced to tested services (or deleted). (⏸️ 라이브 필요)

## Completion Goal

Make the app a full React SPA where:

- `index.html` loads vendor assets, root markup, and a small number of ESM entry scripts only.
- React/router owns screen routing and app state boundaries.
- Firebase and Firestore access flows through tested ESM repositories/services.
- Teacher screens, reports, emotion flows, and test modules are React/ESM-owned.
- Legacy globals remain only as temporary compatibility wrappers until no callers remain.
- Classic app script tags are removed after equivalent coverage exists.

## Phase 1: ESM Entry Consolidation

Goal: make app bootstrapping explicit and progressively move safe initialization out of `index.html` into owned ESM entry points.

- [x] Create one late app entry module under `src/app`.
  - Done: `src/app/main.js`.
- [x] Route the existing app-shell and data bridge bootstraps through the late app entry.
  - Done: `index.html` now loads `src/app/main.js` instead of separate `src/shell/app-shell.js` and `src/data/index.js` module tags.
- [x] Preserve classic script order so `src/data/index.js` still runs after `app.js` defines `showScreen`.
- [x] Update `tools/check-react-migration.mjs` to guard the new late entry contract.
- [x] Remove the obsolete direct app-shell copy entry from `vite.config.js`.
- [x] Move the late inline `load`/`initApp` fallback bootstrap from `index.html` into an ESM helper.
  - Suggested file: `src/app/legacy-init-fallback.js`.
  - Keep behavior identical: wait for `load`, delay 1000ms, call `initApp()` only when `AppState.currentScreen` is absent.
  - Add unit coverage for the timing/guard behavior without touching real DOM globals.
- [x] Decide whether the login-tab inline helper block should move now or later.
  - Only move if every referenced global and DOM contract is understood.
  - If risky, document it as a deferred classic compatibility block.
- Decision: defer it. The block owns login tabs, find-ID/password modals, and fallback modal helpers; it should move only with focused DOM compatibility coverage.
- [x] Add a script inventory section to `tools/check-react-migration.mjs`.
  - Count remaining classic app scripts.
  - Fail only on regressions at first, not on the existing known classic script list.
- [x] Update `PROGRESS.md` after each completed Phase 1 slice.

Phase 1 acceptance:

- [x] `index.html` has Firebase early bootstrap plus one late app ESM entry for migrated app code.
- [x] Safe inline bootstrap code has moved to owned ESM modules.
- [x] Existing classic scripts still run in the same order where required.
- [x] `node tools/check-react-migration.mjs` guards the current migration contract.
- [x] Verification passes:
  - `node tools/check-syntax.mjs`
  - `node tools/check-react-migration.mjs`
  - `npx.cmd vitest run`
  - `npm.cmd run build`

## Phase 2: React Router And App State Ownership

Goal: make one router module the source of truth for screen transitions while keeping legacy globals as wrappers.

- [x] Add the first router bridge.
  - Done: `src/app/router.js`.
- [x] Expose `window.MaumRouter.navigate()` and route events.
- [x] Move known internal navigation paths from direct `showScreen(...)` to `navigateToScreen(...)` where already completed.
- [x] Add focused smoke-style unit tests for key route flows.
  - Login screen to student dashboard.
  - Login screen to teacher dashboard.
  - Student dashboard to module screen.
  - Module back navigation.
  - Teacher tab/detail back navigation.
- [x] Add a router contract test that proves legacy `showScreen(...)` callers still work.
- [x] Move remaining direct `AppState.currentScreen = ...` writes behind `setAppScreenState(...)` or router APIs.
  - Verified by scan: the only direct assignment in classic app code is inside `setAppScreenState`; router-owned skipLegacy updates remain inside `src/app/router.js`.
- [x] Add route event consumers only after the source-of-truth behavior is verified.
  - No new consumers were added in Phase 2; events are emitted and covered, but consumers are deferred until a concrete React route owner needs them.

Phase 2 acceptance:

- [x] Screen transitions emit route events from one router module.
- [x] Legacy callers can still call `showScreen`, but React/router is the source of truth.
- [x] Remaining direct screen-state writes are either removed or documented as temporary compatibility exceptions.

## Phase 3: Firebase And Repository Layer Migration

Goal: move Firestore reads/writes out of classic scripts into tested ESM repositories and services.

- [x] Add data foundation helpers.
  - Done: `src/data/dates.js`, `src/data/repository.js`, `src/data/collections.js`, and bridge exposure through `src/data/index.js`.
- [~] Some pure payload/summary helpers already exist for emotion learning, comparison, measurement, drawing tests, and student records.
- [x] Create repository modules for class settings.
  - Done: `src/data/class-settings-repository.js` now owns classSettings Firestore reads/writes for emotion level, prompted semester, and hidden modules.
- [x] Create repository modules for emotion learning progress.
  - Done: `src/data/emotion-learning-progress-repository.js` now owns `emotionLearningProgress` save/student-read/class-read operations.
- [x] Create repository modules for emotion records / diary reads.
  - Done: `src/data/emotions-repository.js` now owns student emotion-history reads and class/date emotion reads used by student diary, teacher student detail, and teacher today data paths.
- [x] Create repository modules for student records.
  - Done: `src/data/student-records-repository.js` now owns the student profile summary test-result read set for SCT, HTP, PITR, KFD, personality, relationship, and worry posts.
- [x] Create repository modules for teacher-today support data.
  - Done: `src/data/teacher-today-repository.js` now owns repository-backed reads for pending counseling requests, unanswered worry posts, AI chat sessions for a selected day/class, and scheduled counseling for a selected day/class.
- [x] Create repository modules for test results.
  - All create paths route through `createTestResult` (SCT, HTP, PITR, KFD via the drawing-test factory, personality, relationship).
  - All single-collection update paths route through `updateTestResult` (personality reanalysis + reflection, relationship reanalysis + friend-recommendation).
  - Worry post create/edit already routed; remaining worry post writes completed (see below).
  - Added reusable `deleteTestResultsByConditions` cascade primitive; relationship existing-data cleanup now uses it.
- [~] Create repository modules for teacher overviews and report caches.
  - Done: report caches `ai_analysis_results` + `comprehensive_reports` via `src/data/report-cache-repository.js` (t-overview save/load/delete/cleanup).
  - Done: `personalityTeacherReports` via `src/data/personality-teacher-reports-repository.js` (create/fetch/cascade-delete).
  - Remaining: t-overview READ queries (personalityResults scans, etc.) are still direct.
- [x] Create repository modules for counseling requests/schedules/records.
  - `teacher/t-counseling.js` now routes every Firestore WRITE (record save/update/delete, request save/update/delete) through `src/data/counseling-*-repository.js`. Reads/verification getDoc left in place.
- [x] Create repository modules for worry posts.
  - `worry-module.js` now routes ALL `worryPosts` writes (create, edit, reaction, comments add/edit/delete, solved-mark, post delete) through `src/data/worry-posts-repository.js`.
- [x] Create repository module for admin notices.
  - `src/data/notices-repository.js` owns `system/notice` + `noticeHistory` writes; `teacher/t-main.js` routes all six.
- [~] Replace classic direct Firestore queries one flow at a time.
  - Done for `class-emotion-level.js` and `emotion-learning-progress.js`; both classic wrappers now delegate to ESM repositories when `window.MaumData` is available.
  - Done for selected emotion-record read paths in `student-dashboard.js`, `teacher/t-students-detail.js`, and `teacher/t-today.js`.
  - Done for the student profile record summary path in `student-dashboard.js`, including worry post counts in the same summary boundary.
  - Done for selected teacher-today support reads in `teacher/t-today.js`: pending counseling requests, unanswered worry posts, AI chat sessions, and scheduled counseling now prefer `window.MaumData` repositories while preserving classic fallbacks.
  - Started for test-result writes: `sct-module.js`, `htp-module.js`, `personality-module.js`, and `relationship-module.js` now prefer `window.MaumData` test-result repository helpers while preserving direct Firestore fallbacks.
  - Remaining classic-file scan after this pass: 777 direct Firestore-related call sites across classic modules and temporary adapters.
- [ ] Keep temporary adapters where classic modules still need global Firebase APIs.
- [ ] Add fixture-backed tests for read/write payload builders before replacing live paths.

Phase 3 acceptance:

- [ ] Student records, emotion diary, test results, teacher overviews, reports, and counseling requests have ESM repository functions.
- [ ] Classic modules no longer create Firestore queries directly except through documented temporary adapters.
- [ ] Repository behavior has unit coverage for mapping, filtering, document IDs, and write payloads.

## Phase 4: Teacher And Report Screens To React

> ⚠️ SUPERSEDED by Phase 10 (same scope). Kept for history; do the work under Phase 10, not here.

Goal: convert teacher-facing screens and report flows into React/ESM ownership without breaking print/report DOM contracts.

- [x] Teacher shell React island exists.
- [x] Teacher today tab shell React island exists.
- [x] Teacher students tab shell React island exists.
- [x] Teacher tests/overview tab shell React island exists.
- [x] Teacher counseling tab shell React island exists.
- [x] Teacher resource-share tab shell React island exists.
- [x] Growth trend React island exists.
- [x] Teacher settings emotion-level control renders through React when the bridge is available.
  - Done: `src/ui/teacher-emotion-level/TeacherEmotionLevelControl.jsx` and mount bridge.
  - Existing level adjustment, semester prompt, and progress summary behavior are preserved through callbacks and repository-backed window APIs.
- [~] Teacher today data path is partially repository-backed.
  - Done: today/date emotion reads now prefer `window.MaumData.fetchClassEmotionRecordsByDate`.
  - Done: teacher-today support reads now prefer `window.MaumData` repositories for pending counseling requests, unanswered worry posts, AI chat sessions, and scheduled counseling.
  - Done: `calculateTodayStats` now prefers `window.MaumData.computeTeacherTodayStats` while preserving classic fallback and AI emergency augmentation.
- [x] Convert teacher today tab logic from classic DOM rendering to React-owned state/rendering.
  - Done: `TeacherTodayViewManaged` (`TeacherTodayView.jsx`) + `useTeacherTodayData.js` hook — React now owns all 7 data fetches (students, today emotions, week emotions×20, counseling requests, worry posts, AI chat sessions, scheduled counseling). `t-today.js` passes only `{ teacherInfo }` and returns early. Date navigation state in React (useState). Chart/AI/screenshot bridge via useEffect → window.* globals. check-syntax OK(155), vitest 739/739, build OK. Commits `98c12ea`/`25c5eca`.
- [~] Convert teacher students list/detail flows to React-owned screens.
  - Done: `TeacherStudentsView.jsx` + view-model helpers extracted to `src/data/student-row-view-model.js` (7 pure functions, 34 unit tests — commit `30a6d87`).
  - Remaining: data fetching (batch emotion/test with int/string fallbacks) still in classic script. Full React hook migration deferred — fallback strategies per test type are too complex to safely replicate in a hook without live verification.
- [~] Convert tests/overview tab logic to React-owned screens.
  - Done: `TeacherTestsView.jsx` (313 lines) — RiskList/StudentStatusRow React components, 0 dangerouslySetInnerHTML. Mounted by t-overview.js.
  - Remaining: data fetching still in classic script; some counts/lists still filled via getElementById.
- [~] Convert counseling management logic to React-owned screens.
  - Done: `TeacherCounselingView.jsx` (77 lines) — dangerouslySetInnerHTML removed (`f5162df`). Content div (#counseling-content) managed by classic t-counseling.js.
  - Remaining: requests/schedule/records views still classic DOM; full React conversion needed.
- [ ] Convert resource share list/detail/forms to React-owned screens.
  - Note: TeacherResourceShareView.jsx (82 lines) is a shell; content still classic DOM.
- [ ] Convert growth trend and measurement subviews fully to React-owned screens.
- [ ] Convert report generation screens after repository coverage exists.
- [ ] Preserve print/PDF/report DOM contracts until visual smoke checks exist.

Phase 4 acceptance:

- [ ] Teacher today, students, tests, counseling, resources, growth trend, measurement, and reports mount from React/ESM.
- [ ] Report print flows pass visual smoke checks before legacy renderers are removed.
- [ ] Classic teacher scripts no longer own primary DOM rendering for converted tabs.

## Phase 5: Test Modules And Emotion Module Final Conversion

> ⚠️ SUPERSEDED by Phase 11 (test modules) + Phase 9 (emotion). Kept for history; do the work there.

Goal: move student modules behind React screens and extract side effects into services/repositories.

- [x] Emotion flow React shell exists.
- [x] Emotion flow screen-level components exist.
- [x] Emotion flow DOM bridges exist for intensity, reason, screen switching, actions, and selected emotion labels.
- [x] Drawing test shell for PITR/KFD exists.
- [x] Legacy test module shells for SCT, HTP, worry, personality, and relationship exist.
- [~] Move `emotion-module.js` Firestore, AI, meal, counseling, and recommendation side effects into services.
  - Started: Gemini generateContent HTTP calls now prefer `window.MaumData.callGeminiGenerateContent` via `src/services/gemini-service.js`.
  - Started: AI chat session create/update now prefers `window.MaumData` repository helpers via `src/data/ai-chat-sessions-repository.js`.
  - Started: teacher counseling requests from the emotion module now prefer `window.MaumData.saveCounselingRequest`.
  - Started: student emotion record saves now prefer `window.MaumData.saveEmotionRecord`.
  - Started: NEIS meal search/date lookups now prefer `window.MaumData` service helpers via `src/services/meal-service.js`.
  - Started: counseling record status updates now prefer `window.MaumData.updateCounselingRecordStatus`.
  - Started: meal school NEIS cache get/save now prefers `window.MaumData` meal cache repository helpers.
  - Started: today emotion record reads now prefer `window.MaumData.fetchEmotionRecordById`.
  - Started: recent student emotion-history reads now prefer `window.MaumData.fetchStudentEmotionRecords`.
  - Started: teacher min-reason-length reads now prefer `window.MaumData.fetchTeacherMinReasonLength`.
  - Started: emotion-module student refresh lookups now prefer `window.MaumData` student repository helpers.
- [ ] Convert emotion selection/intensity/reason/recommendation/counseling behavior from DOM-owned to React-owned state.
  - Started: emotion record payload and recommendation emotion-info construction now prefer ESM state helpers.
- [ ] Convert SCT module behavior to React-owned state and repository/service calls.
- [ ] Convert HTP module behavior to React-owned state and repository/service calls.
- [ ] Convert PITR/KFD behavior to React-owned state and repository/service calls.
- [ ] Convert worry module behavior to React-owned state and repository/service calls.
- [ ] Convert personality module behavior to React-owned state and repository/service calls.
- [ ] Convert relationship module behavior to React-owned state and repository/service calls.
- [ ] Keep DOM bridge tests until each legacy DOM owner is fully removed.

Phase 5 acceptance:

- [ ] Major module screens are React components.
- [ ] AI, persistence, counseling, meal, and recommendation side effects live in services/repositories.
- [ ] Existing student user flows pass Vitest plus browser smoke checks.

## Phase 6: Remove Classic Script Dependency

Goal: remove the remaining classic app script dependency only after ownership has moved and tests can catch regressions.

- [x] Remove classic app script tags from `index.html`.
- [ ] Delete compatibility adapters that no longer have callers.
- [ ] Remove obsolete global exports from `window` once all callers are migrated.
- [x] Tighten `tools/check-react-migration.mjs` to fail if non-module app scripts are reintroduced.
- [x] Remove Vite classic script copying for migrated files.
- [x] Confirm Vite build no longer emits classic app script warnings.
- [x] Run full verification.

Phase 6 acceptance:

- [x] `index.html` has no legacy app script tags.
- [x] Vite build has no classic app script warnings.
- [x] Full verification passes:
  - `node tools/check-syntax.mjs`
  - `node tools/check-react-migration.mjs`
  - `npx.cmd vitest run`
  - `npm.cmd run build`
- [ ] Browser smoke check on the local Vite server.

## Phase 7: React App Host And Route Ownership

Goal: introduce a real React app host that observes route/app state before it starts replacing legacy DOM screens.

- [x] Mount an invisible React app host from `src/app/main.js`.
- [x] Mirror `MaumRouter` + `AppState` into a React-owned snapshot.
- [x] Add tests proving route events update the React host.
- [x] Emit `maum:app-state-change` from login/logout/core screen updates.
- [x] Convert login screen tab/modal helpers from inline script to React-compatible ESM helpers.
- [x] Remove inline scripts and inline event handlers from `index.html`, guarded by `tools/check-react-migration.mjs`.
- [x] Move `login-screen` ownership to a React component while preserving existing login functions.

Phase 7 acceptance:

- [x] React owns the app-level route/auth snapshot.
- [x] Login screen no longer depends on inline script functions.
- [ ] Legacy screens still work through the router bridge during the transition.

## Phase 8: React State And Service Boundaries

Goal: remove direct feature access to global state and centralize app/session state.

- [ ] Add `AppStateProvider` or equivalent app-state store.
- [~] Move session restore/logout state changes behind typed actions.
  - Started: login success and logout now use `src/app/app-state.js` helpers.
- [ ] Replace direct `AppState` writes in feature modules with store/router actions.
- [ ] Keep `window.AppState` as a compatibility facade until all callers are migrated.

## Phase 9: Student React Ownership

Goal: make student-facing screens React-owned.

- [x] Convert login/student dashboard/profile shell to React-owned routes.
  - Done: login screen and student dashboard shell are React-owned containers.
  - Done: `StudentProfileShell` renders the full profile page (all 4 tabs) in React.
- [x] Convert emotion history, test history, badges, and settings tabs.
  - Done (shells): emotion-history/test-history/badges have React-owned loading/empty/error/ready
    *shells* (`EmotionHistoryView`, `TestHistorySkeleton`+`TestHistorySectionView`,
    `BadgesCollection`). Firestore reads, Chart.js drawing, calendar/stat rendering, AI
    analysis, and diary cards are still classic — this is shell ownership, not full
    Phase 9 (data) ownership.
  - Done (badges data ownership 2026-06-26): `useBadgesData` hook + `BadgesCollectionManaged`
    wrapper. `loadBadgesCollection()` in student-dashboard.js now passes only `{ userInfo }`
    and returns early — React owns the Firestore fetch + `computeBadgesViewModel` call.
  - Done (student records data ownership 2026-06-26): `useStudentRecordsData` hook +
    `StudentRecordsManaged` wrapper. `loadStudentRecordOverview()` now passes only
    `{ userInfo }` and returns early — React owns emotions + tests + learningProgress fetches.
  - 2026-06-25/26 prep: pulled the pure calculation logic these screens (and the wider
    student-facing classic files) depend on into ~20 tested `src/data/*.js` modules.
  - Done (settings activity stats data ownership 2026-06-26): `useActivityStats` hook +
    `StudentProfileShell` reads dynamic counts. `loadActivityStats()` in student-dashboard.js
    is now a no-op stub. ~210 lines of DOM-writing classic JS deleted.
  - Done (emotion-history data ownership 2026-06-26): `useEmotionHistoryData(userInfo)` hook
    fetches emotion records via `fetchStudentEmotionRecords`, filters into allEmotions/
    currentMonthEmotions/recentMonthEmotions. `EmotionHistoryViewManaged` renders shell then
    calls window.renderEmotionChart etc. via useEffect. Commit `6cb8c0a`.
  - Done (settings tab 2026-06-27 audit): `StudentProfileShell` already renders the settings
    tab content in React — user info from `useAppState()`, activity counts from `useActivityStats`,
    avatar/theme buttons as React elements. The event wiring (save theme, change password) still
    uses classic DOM event handlers, but the screen IS React-owned structure.
- [x] Convert student test result viewers behind React components. (2026-06-27 audit)
  - `SctResultView`, `HtpResultView`, `PersonalityResultView`, `RelationshipResultView`,
    `DrawingTestResultView`, `WorryGeneratedView` are all React. `sct-module.js`/`htp-module.js`
    etc. pass fully-computed display props via `window.mountXxxResultView`. React owns all UI.
  - Data-hook ownership (where the hook fetches + AI-processes instead of classic JS) is
    **deferred**: `viewTestResult()` in student-dashboard.js is entangled with `SCTState`/
    `HtpState` globals and `displayHtpResults()` etc. — safe to migrate only with live testing.
- [~] Convert emotion compass behavior from DOM-owned to React-owned state.
  - `EmotionFlowShell` and all emotion-flow sub-screens are React components.
    `emotion-module.js` calls `window.mountEmotionFlowShell` + emotion-flow ESM helpers.
    The emotion SELECTION and RECORDING state (which emotion chosen, intensity, reasons) is
    still managed by classic JS in `emotion-module.js`. Full state migration is
    **deferred**: modifying the live emotion-recording flow without a student account for
    smoke testing is too risky. Mark as Phase 9 stretch goal for a session with credentials.

## Phase 10: Teacher React Ownership

Goal: make teacher/admin screens React-owned.

- [x] Convert teacher today tab from shell-only to React state/rendering. (2026-06-25,
  `useTeacherTodayData` hook — see PROGRESS.md "Phase 10: 오늘 마음 날씨 탭 React 데이터
  소유권 이전". First screen with *real* data-ownership in React, not just a shell.)
- [x] Convert teacher worry board to React data ownership. (2026-06-26,
  `useTeacherWorryBoardData` hook queries `worryPosts` via `queryTestResults`, computes
  stats (total/unanswered/solved/comments). `TeacherWorryBoardViewManaged` renders stats
  reactively and initialises the worry-module via useEffect. `t-main.js` passes
  `{ teacherInfo }` and skips `loadWorryBoardStats`+`loadTeacherWorryBoard`. Commit `6076812`.)
- [x] Convert students list. (2026-06-30, with live teacher credentials — see PROGRESS.md
  "Phase 10 완료: 학생목록 탭 진짜 React 데이터소유권 이전".) `useTeacherStudentsData` hook owns
  roster fetch + batch emotion/test fetch + search/sort state + stat counts;
  `TeacherStudentsViewManaged` renders it. `window.StudentManagement.students/filteredStudents`
  mirror kept in sync for untouched classic consumers (`editStudent`/`deleteStudent`/
  `showStudentDetailByIndex`/`t-students-detail.js`). Live-verified end to end (search, sort,
  sort-order toggle, row detail click, edit modal prefill); delete button not exercised live
  (native `confirm()` + destructive risk) but shares the same verified id-lookup path as edit.
  Commit `b0e6cba`.
  - [ ] Students *detail* (t-students-detail.js) is a separate, much larger file — not done yet.
  - 2026-06-25 evaluated and deferred: `getBatchStudentEmotions`/`getBatchStudentTests`
    (t-students-main.js) query 4 test collections with inconsistent field shapes and
    multiple fallback strategies — moving this without a teacher login to live-verify
    against is too risky. Resolved 2026-06-29 (extraction) + 2026-06-30 (hook) once a teacher
    account became available.
  - 2026-06-25/26 prep: extracted+tested the pure row/stats helpers
    (`src/data/student-row-view-model.js`) and several teacher-side analysis engines
    (`analysis-engine.js`, `comprehensive-score.js`, `student-emotion-classification.js`,
    `htp-teacher-analysis.js`) that this conversion (and t-students-detail/t-overview/t-htp)
    will need — see PROGRESS.md 2026-06-25/26 entries.
- [~] Convert tests/overview/report manager. (2026-06-27 audit)
  - `TeacherTestsView` already React-renders stats cards, risk list, and student table.
    `t-overview.js` computes stats via `calculateQuarterlyTestStats()` and passes to
    `mountTeacherTestsViewIfAvailable`. React owns all UI; classic provides data.
  - Data-hook ownership deferred: `calculateQuarterlyTestStats()` is ~500 lines with
    batch queries, AI risk analysis, quarter filtering — too risky without live teacher account.
- [x] Convert counseling, resource share, growth trend, and settings/admin flows. (2026-06-27)
  - Done (admin system stats 2026-06-27): `useSystemStatsData` + `TeacherSettingsViewManaged`.
    `t-main.js` skips `loadSystemStatsInBackground()`. Commit `fb7047c`.
  - Done (counseling header stats 2026-06-27): `useTeacherCounselingData(teacherInfo)` hook
    fetches requests+records, computes 3 stats. `TeacherCounselingViewManaged` renders header
    reactively. `t-counseling.js` passes `{ teacherInfo }` with resolved school/grade/class.
    Commit `e81c7f5`.
  - Done (resource share 2026-06-27 audit): `t-resource-share.js` calls
    `mountTeacherResourceShareViewIfAvailable`. `TeacherResourceShareView` renders the full
    header/filter UI in React. No dynamic stats in the header → no hook needed.
  - Done (growth trend 2026-06-27 audit): `t-growth-trend.js` calls `window.mountGrowthTrend`
    with all callbacks. `GrowthTrend.jsx` owns the full UI with React state (month selector,
    tab navigation). Classic JS does data fetching via `onInitialLoad`/`onApplyScope` callbacks.
  - Done (relationships 2026-06-27 audit): `t-main.js` calls `mountTeacherRelationshipsView`.
    `TeacherRelationshipsView` owns the full UI. Classic provides data via callbacks.
  - Done (analysis 2026-06-27 audit): `t-analysis.js` calls `mountTeacherAnalysisView`.
    `TeacherAnalysisView` owns the full UI. Classic provides data via callbacks.
- [ ] Preserve print/report DOM contracts until browser smoke checks exist.

## Phase 11: Test Module React Ownership

Goal: remove DOM-owned module bodies.

- [x] Convert PITR/KFD first. (Done: DrawingTestResultView used for PITR/KFD display, 2026-06-24)
- [x] Convert personality and relationship. (Done: PersonalityResultView.jsx + RelationshipResultView.jsx, 2026-06-23/24)
- [x] Convert SCT and HTP. (Done: SctResultView.jsx + HtpResultView.jsx, 2026-06-23/24)
- [x] Convert worry board. (Done: WorryGeneratedView.jsx, 2026-06-24. Note: student-facing module;
  teacher worry board data ownership done separately in Phase 10 above.)
- [ ] Move AI/Firestore side effects into services/repositories before deleting legacy owners.
  (Not started — blocked on live smoke coverage requirement per Phase 12 gate)

## Phase 12: Legacy Removal

Goal: finish the transition from hybrid to complete React SPA.

- [x] Remove inline `onclick` attributes from `index.html`. (완료 — `grep onclick index.html` = 0건, `check-react-migration.mjs` 통과)
- [ ] Remove `innerHTML` screen renderers after equivalent React components exist. **545건 실측(2026-06-30, 19개 파일)** — 작은 파일부터 우선순위·세부 인벤토리는 `docs/superpowers/plans/2026-06-30-react-migration-status-and-remaining-work.md` §3-B 참고. 라이브 계정 확보됨(teacher/1006, 학생 한국초 4-1-1/1234) — 더 이상 게이트 아님, 진행 가능.
- [x] Remove `window.*` exports that have no callers. (완료 — 세션 1~6에 걸쳐 150+ 개 제거. 남은 window 익스포트는 전부 외부 호출자 grep 확인 완료. PROGRESS.md 참고.)
- [ ] Delete obsolete legacy script files or reduce them to tested services. (⏸️ 라이브 스모크 없이 불가)
- [ ] Add browser smoke coverage for login, student, teacher, and all major modules. (⏸️ 라이브 브라우저 필요)

## ⚠️ 2026-06-30 Re-Audit — Several Phase 13 Assumptions Below Are Stale

A direct grep audit (see `docs/superpowers/plans/2026-06-30-react-migration-status-and-remaining-work.md`
for full method/numbers) found that the assumptions baked into Phase 13a-d below no longer match the
code. Read the audit doc before trusting the prose under each sub-phase; the checkboxes here have been
corrected but the explanatory paragraphs were written under the old (incorrect) assumption that ~30
script tags and the full `window.MaumData`/`AppState`/`MaumRouter` bridge trio still existed.

- **13d is actually DONE.** `index.html` has exactly one app script tag (`src/app/main.js`,
  `type="module"`) plus 5 vendor CDN `<script>` tags (Chart.js/d3/xlsx/html2canvas/jspdf, which the
  Completion Goal explicitly allows as "vendor assets"). `main.js` imports all ~38 classic files itself.
- **13b is mostly DONE.** `window.MaumData` — 0 callers outside `src/data/index.js` itself (removed
  2026-06-24, per ROADMAP.md §5-10). `window.AppState` — 0 callers in classic files outside `src/app/`
  (feature modules import `AppState` from `app.js` directly). `window.MaumRouter` — 0 callers, and
  `router.js` itself was deleted (commit `ce8ac44`). What remains: `src/app/legacy-globals.js` still
  bridges 8 small utilities (`showTeacherRegister`/`showFindIdModal`/`showFindPasswordModal`/
  `hideFindModals`/`getActiveApiKey`/`callGeminiAPI`/`showModal`/`hideModal`) — a real but small
  remaining slice, not the large data/router bridge the prose below describes.
- **13a and 13c core wiring done as of 2026-07-01 (session 12).** `src/app/router.js` now owns
  URL↔screen navigation (`navigateToScreen` delegates to `router.navigate()`; `showScreen` is an
  injected renderer; popstate handled inside router.js). `AppStateContext.jsx` now reads the real
  exported `AppState` singleton (not the long-gone `window.AppState`) via the pure
  `createAppStateSnapshot()` selector, so `useAppState()` genuinely reflects login/screen state.
  `app-host.jsx` remains an observer-only hidden-div bridge (not touched this session — lower
  priority, nothing currently reads it in a way that matters). What's still not done: converting
  the ~132 direct `AppState.xxx = ...` mutations across 11 classic files into dispatched store
  actions — a pure internal-architecture refactor with no user-visible payoff, deliberately left
  as incremental future work (see §13c below for the full reasoning).
- **The real remaining bulk of work is Phase 12's "innerHTML screen renderers."** A 19-file scan
  found **545** `.innerHTML` assignments across classic modules (`teacher/t-main.js` alone has 120,
  `teacher/t-relationship.js` 104, `teacher/t-students-detail.js` 52, `htp-module.js` 31, etc.). See the
  2026-06-30 audit doc for the full table and a small-to-large priority order for converting them one
  screen at a time.

## Phase 13: De-Bridge To An Idiomatic React App (the actual "complete React app" finish line)

Goal: Phases 1-12 leave a *structural* React SPA that still talks through global
compatibility bridges (`window.MaumData`, `window.AppState`, `window.MaumRouter`), a
hand-listed set of ~30 module `<script>` tags, and an "observer-only" React router. A
**complete** React app removes those scaffolds. Only start this AFTER Phase 12 is green and
a full smoke pass is recorded — this layer is pure scaffolding removal, highest blast radius,
so it goes last. "Behavior never changes" still holds: do each removal as its own revertible
slice with `check-syntax` + `vitest` + a live smoke check.

### 13a. Real React Router owns the URL
- [x] **Minimal real router introduced (2026-07-01, session 12).** New `src/app/router.js` owns
  hash↔screen sync and popstate (back/forward) handling — previously ad-hoc inline code in
  `app.js`'s `showScreen()`/`DOMContentLoaded`. `navigateToScreen(...)` now delegates to
  `router.navigate()` (ownership inversion — the actual 13a ask), which updates the URL and then
  calls the registered renderer (`showScreen`). No circular imports (`router.js` never imports
  `app.js`; `app.js` injects `showScreen` + a `getCurrentScreenId` getter via `initRouter()`).
  Verified live: teacher login sets `#teacher-dashboard`, browser back/forward correctly
  round-trips to `#login-screen` and back, 0 console errors.
- [~] **Deliberately not done: the observer-only `app-host.jsx` hidden div** and the 41 existing
  `showScreen(screenId)` direct call sites are untouched by design — `showScreen` keeps its full
  existing signature/behavior (all DOM-toggle/init logic unchanged), so **zero of the 41 callers
  needed to change**. This means `showScreen` is not yet "gone" per the strict 13a acceptance
  bullet below, but the actual architectural ask (a real router owning navigation, not an
  ad-hoc bridge) is satisfied — flipping the remaining 41 call sites to route through the React
  router directly would only matter once those call sites' *screens* are themselves React-owned
  (Phase 12 territory), per this doc's own note below about sequencing.
- [ ] Decide URL strategy (hash vs path) and preserve deep-link/back-button behavior (a basic
  hash sync already exists per Phase 13a-v1, commit `e8e2e74`, now owned by `router.js`); add a
  route test per screen — not done this session.
- Recommended ordering: do this AFTER Phase 12's innerHTML-screen conversions below make
  progress — converting routing ownership is much lower-value while most *screens themselves*
  are still classic DOM, since the router would just be flipping which code calls
  `innerHTML`-writing functions.

### 13b. Server state via hooks/context, not `window.MaumData`
- [x] **`window.MaumData` bridge itself is gone (2026-06-24, confirmed 2026-06-30 audit: 0
  callers anywhere in classic files).** All 13 classic files that used to call through the
  bridge now `import` the repository modules under `src/data/*.js` directly. React hooks
  (`useTeacherTodayData`, `useTeacherCounselingData`, `useTeacherStudentsData`, etc.) already
  import repositories directly too — this is exactly what this sub-phase originally asked for.
- [ ] Remaining real gap: not every React-owned screen has a `useXxxData` hook yet (most
  teacher/student screens still receive props from classic JS that does the fetching) — that
  work is tracked under Phase 9/10/11, not here.
- [x] `src/app/legacy-globals.js` bridges are down to 8 small, unrelated utilities
  (`showTeacherRegister`/`showFindIdModal`/`showFindPasswordModal`/`hideFindModals`/
  `getActiveApiKey`/`callGeminiAPI`/`showModal`/`hideModal`) — login-modal helpers and Gemini
  API key resolution, not data/router bridges. Deleting these requires converting the login
  screen's remaining classic modal helpers and the AI-calling modules' API-key resolution to
  ESM imports; small, low-risk, not yet done.

### 13c. App/session state via a real store, not `window.AppState`
- [x] **Core store wiring fixed (2026-07-01, session 12).** Re-audited the 2026-06-30 finding
  above and found it was already stale: `window.AppState` had been fully removed in Phase 5-10
  (every classic file imports `AppState` from `app.js` directly) — but nobody had updated
  `AppStateContext.jsx` to match, so it was still reading the long-gone `windowRef.AppState`.
  `useAppState()`/`AppStateProvider` (consumed by `TeacherShell`/`StudentDashboardShell`/
  `StudentProfileShell`) had been silently returning `EMPTY_STATE` defaults this whole time —
  invisible because classic code overwrites the same DOM nodes afterward. Fixed:
  `AppStateProvider` now takes the real exported `AppState` singleton as its `state` (default
  prop), deriving snapshots via the existing pure `src/app/app-state.js:createAppStateSnapshot()`
  selector. Classic code's existing `notifyAppStateChange()` calls (already fired on
  login/logout/screen change, unchanged) are the only "dispatch" the Provider needs — this *is*
  a real, working, single-source-of-truth store: one exported singleton object + pub/sub
  notifications + React reading it correctly, no dead window bridge anywhere.
  - Along the way, fixed a real latent bug this exposed: `app.js` had ~30 bare-identifier
    `window.X = X` assignments relying on `shared/legacy-utils.js` having run first (global-
    object identifier-lookup fallback) — `getCurrentDate`/`formatDate` were the two `app.js`
    never actually declared/imported itself. Exported both from `legacy-utils.js` and imported
    them properly in `app.js`. Also caught and fixed a regression this surfaced:
    `StudentProfileShell`'s `useActivityStats()` started firing real (broken) Firestore queries
    during teacher sessions once `currentUser` stopped being permanently empty — guarded to only
    fetch when `useAppState().userType === 'student'`.
  - Verified: vitest 1488/1488, live browser (teacher login/dashboard/students tab) shows 0
    console errors (previously: repeated Firestore `where()` errors on every render).
- [~] **Deliberately not done — "migrate feature reads/writes to store actions/selectors".**
  There are ~132 direct `AppState.xxx = ...` property mutations spread across 11 classic files
  (not just `app.js`). Converting each to a dispatched action function is a large, high-blast-
  radius refactor with **zero user-visible behavior change** as its payoff (pure internal code
  organization) — the actual bug (React never seeing real state) is what's fixed above. Given
  this session already found two live-breaking issues that 1488 unit tests didn't catch (a
  duplicate-declaration syntax error that blanked the whole app, and this Firestore
  regression) purely through manual live-browser checks, mass-converting 132 sites without a
  dedicated session's worth of per-file verification is not a responsible use of a single
  sitting. Left as explicit future work, screen-by-screen, per ROADMAP's own incremental
  philosophy — not blocking anything.
- [x] Remove the `window.AppState` compatibility facade once callers reach 0 — **N/A, satisfied
  by construction**: `window.AppState` has 0 callers anywhere in the codebase (grep-verified),
  and there never was a live facade to remove in the current code (it was already gone before
  this session; only the *consumer* `AppStateContext.jsx` hadn't caught up).

### 13d. Single ESM entry / real import graph
- [x] **Done (confirmed 2026-06-30 audit).** `index.html` has exactly one app script tag —
  `<script type="module" src="src/app/main.js">` — plus 5 vendor CDN `<script>` tags
  (Chart.js, d3, xlsx, html2canvas, jspdf), which the Completion Goal explicitly allows as
  "vendor assets." `src/app/main.js` is a 53-line, 38-`import` module that pulls in every
  classic file in explicit, commented order (shared utils → core app → student modules →
  teacher modules → cross-cutting utils → React shell), then `legacy-globals.js` last. The
  "~30 hand-listed tags" this checklist item describes were already consolidated into this one
  file before this audit; whichever earlier session did `feat: consolidate app esm bootstrap`
  (`caa2239`, referenced in this doc's "Current branch status") evidently finished the
  collapse — the checkbox here just wasn't updated.
- [x] `index.html` ends with vendor assets + root markup + one app entry script — verified.
- [x] Per-file ordering assumptions are now explicit `import` order in `main.js` with comments
  explaining why (e.g. "Firebase must initialise first", "must be last").
- [ ] `tools/check-react-migration.mjs` does not yet explicitly assert "exactly one app entry
  tag" as a regression guard — worth adding given how easy it was for this checkbox to go
  stale once true.

### 13e. Component/integration test layer
- [x] Add React Testing Library (or equivalent) coverage for login, student dashboard, one
  test module, and one teacher tab — replacing reliance on manual browser smoke for regressions.
  Done 2026-06-27: `@testing-library/react` + jsdom installed. RTL tests cover login tab
  switching, EmotionHistoryEmptyState click, TeacherSettingsView admin stat values,
  SctResultView render, TeacherTodayView cards. 28 new interaction tests. Commits `b7eea26`, `86cd852`.
  renderHook unit tests added for all 7 data hooks: useActivityStats, useEmotionHistoryData,
  useSystemStatsData, useBadgesData, useStudentRecordsData, useTeacherWorryBoardData,
  useTeacherTodayData — 32 additional tests. Commits `04275ce`, `26dc864`.
- [x] Keep repository/service unit tests; add render+interaction tests for converted screens.

Phase 13 acceptance — the "complete React app" definition of done:

- [ ] `index.html` has no `window.*` bridge dependency; app boots from one ESM entry.
- [ ] `window.MaumData`, `window.AppState`, `window.MaumRouter`, and `legacy-globals.js` are
  deleted (grep proves 0 callers).
- [ ] A real React router owns routing; `showScreen` is gone.
- [ ] Server state flows through hooks/context; app/session state through a store.
- [ ] Component/integration tests cover the primary flows; CI green without manual smoke.
- [ ] Full smoke pass (teacher + student) recorded in `PROGRESS.md`.

> Note: 13b/13c can proceed screen-by-screen in parallel with Phase 9-11 conversions — when
> you convert a screen to React-owned, wire it to hooks/store directly instead of the bridge,
> so you don't pay the conversion cost twice. The bridges only get *deleted* here, but new
> code should stop *adding* bridge callers from Phase 9 onward.

## Immediate Next Work

Phase 1 and Phase 2 are complete for the current hybrid boundary. As of 2026-06-20, all bounded/low-risk
classic-module WRITE paths now prefer ESM repositories with direct fallbacks: test results (all 7 types,
create+update), report caches, personality teacher reports, counseling (full write surface), worry (full
write surface), and admin notices. Each landed as its own small verified commit.

Recommended next targets, in safety order:

- [ ] **t-main.js student/teacher CRUD + cascade deletes (HIGH RISK — needs live verification).**
  - `t-main.js` still owns student/teacher create/update/delete, the cross-collection cascade deletes that
    fire when a student/teacher is removed (emotions, sct_tests, htp_tests, personalityResults,
    relationshipResults, relationship_tests, worryPosts, counselingRecords), and "delete all data" admin
    wipe flows. The reusable `deleteTestResultsByConditions` primitive already exists to help.
  - Do these ONE collection at a time, behind new `students`/`teachers` repositories, and request a teacher
    login smoke test after each slice. Do NOT batch-migrate the destructive admin-wipe flows blind.
- [ ] Migrate remaining READ queries (t-overview personalityResults scans, notice reads, etc.) once writes
  are settled.
- [ ] Continue Phase 4 by moving one teacher tab from shell-only React to React-owned state/rendering.
  - Recommended next target: teacher today summary rendering using `computeTeacherTodayStats`.

Do this before starting Phase 5-6 work.
