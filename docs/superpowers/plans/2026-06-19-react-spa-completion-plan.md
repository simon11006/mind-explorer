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
- [x] Phase 6 ESM/classic-script removal is complete for the current app script boundary.
- [ ] Phase 7+ full React ownership remains.

Current branch status as of 2026-06-19:

- Latest completed commits before this checklist pass: `caa2239 feat: consolidate app esm bootstrap`, `59b5bdc docs: expand react spa completion checklist`, `0d87be5 feat: complete react spa phases 1 and 2`, `cdf5d00 feat: start react spa phases 3 and 4`, `a2b517b feat: add emotions repository boundary`, `96293da feat: add student records repository boundary`.
- `main` is ahead of `origin/main` by 6 commits before the current teacher-today repository pass.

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
- [ ] Convert teacher today tab logic from classic DOM rendering to React-owned state/rendering.
- [ ] Convert teacher students list/detail flows to React-owned screens.
- [ ] Convert tests/overview tab logic to React-owned screens.
- [ ] Convert counseling management logic to React-owned screens.
- [ ] Convert resource share list/detail/forms to React-owned screens.
- [ ] Convert growth trend and measurement subviews fully to React-owned screens.
- [ ] Convert report generation screens after repository coverage exists.
- [ ] Preserve print/PDF/report DOM contracts until visual smoke checks exist.

Phase 4 acceptance:

- [ ] Teacher today, students, tests, counseling, resources, growth trend, measurement, and reports mount from React/ESM.
- [ ] Report print flows pass visual smoke checks before legacy renderers are removed.
- [ ] Classic teacher scripts no longer own primary DOM rendering for converted tabs.

## Phase 5: Test Modules And Emotion Module Final Conversion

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

- [~] Convert login/student dashboard/profile shell to React-owned routes.
  - Done: login screen and student dashboard shell are React-owned containers.
  - Remaining: student profile shell and app-level route rendering.
- [ ] Convert emotion history, test history, badges, and settings tabs.
- [ ] Convert emotion compass behavior from DOM-owned to React-owned state.
- [ ] Convert student test result viewers behind React components.

## Phase 10: Teacher React Ownership

Goal: make teacher/admin screens React-owned.

- [ ] Convert teacher today tab from shell-only to React state/rendering.
- [ ] Convert students list/detail.
- [ ] Convert tests/overview/report manager.
- [ ] Convert counseling, resource share, growth trend, and settings/admin flows.
- [ ] Preserve print/report DOM contracts until browser smoke checks exist.

## Phase 11: Test Module React Ownership

Goal: remove DOM-owned module bodies.

- [ ] Convert PITR/KFD first.
- [ ] Convert personality and relationship.
- [ ] Convert SCT and HTP.
- [ ] Convert worry board.
- [ ] Move AI/Firestore side effects into services/repositories before deleting legacy owners.

## Phase 12: Legacy Removal

Goal: finish the transition from hybrid to complete React SPA.

- [ ] Remove inline `onclick` attributes from `index.html`.
- [ ] Remove `innerHTML` screen renderers after equivalent React components exist.
- [ ] Remove `window.*` exports that have no callers.
- [ ] Delete obsolete legacy script files or reduce them to tested services.
- [ ] Add browser smoke coverage for login, student, teacher, and all major modules.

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
