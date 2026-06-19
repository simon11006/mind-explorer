# React SPA Completion Plan

## Current Status

The project is now a Vite-backed hybrid React app. React islands own several student, teacher, and emotion-flow surfaces, while the remaining classic scripts still own major side effects such as routing, Firebase reads/writes, teacher reports, test modules, and legacy DOM rendering.

## Completion Goal

Make the app a full React SPA where `index.html` loads a small ESM entry only, React owns screen routing and state boundaries, and legacy modules are either converted to ESM services/components or retired behind tested adapters.

## Phase 1: ESM Entry Consolidation

- Create one app entry module under `src/app`.
- Move the current script loading contract from `index.html` into explicit ESM imports where safe.
- Keep classic scripts only through narrow compatibility adapters while their side effects are being moved.
- Acceptance:
  - `index.html` contains only vendor links, root markup, and module entry scripts.
  - Firebase, app-shell, data bridge, and React island bootstraps load from owned ESM files.
  - `node tools/check-react-migration.mjs` guards the contract.

## Phase 2: React Router And App State Ownership

- Move `showScreen`, `navigateToScreen`, and `AppState.currentScreen` ownership into a React-compatible router layer.
- Keep old global functions as wrappers during the transition.
- Add smoke tests for login, student dashboard, teacher dashboard, module entry, and back navigation.
- Acceptance:
  - Screen transitions emit route events from one router module.
  - Legacy callers can still call `showScreen`, but React/router is the source of truth.

## Phase 3: Firebase And Repository Layer Migration

- Move direct Firestore calls out of classic scripts into `src/data` repositories.
- Replace global Firebase function usage with imported repository APIs.
- Add fixture-backed tests for read/write payload builders before replacing live paths.
- Acceptance:
  - Student records, emotion diary, test results, teacher overviews, and counseling requests have ESM repository functions.
  - Classic modules no longer create Firestore queries directly except through temporary adapters.

## Phase 4: Teacher And Report Screens To React

- Convert teacher dashboard tabs one at a time into React screens.
- Start with lower-risk tabs that already have React islands, then move report-heavy flows after smoke coverage exists.
- Preserve existing print/report DOM contracts until PDF/print verification is added.
- Acceptance:
  - Teacher today, students, tests, counseling, resources, growth trend, and reports mount from React/ESM.
  - Report print flows pass visual smoke checks before legacy renderers are removed.

## Phase 5: Test Modules And Emotion Module Final Conversion

- Move `emotion-module.js`, SCT, HTP, worry, personality, and relationship modules behind React screens.
- Extract AI, meal, counseling, and recommendation side effects into services.
- Keep DOM bridge tests until the final legacy DOM owners are removed.
- Acceptance:
  - Major module screens are React components.
  - Side effects live in services/repositories.
  - Existing user flows pass Vitest plus browser smoke checks.

## Phase 6: Remove Classic Script Dependency

- Remove classic script tags from `index.html`.
- Delete compatibility adapters that no longer have callers.
- Tighten the migration checker to fail if non-module app scripts are reintroduced.
- Acceptance:
  - Vite build has no classic app script warnings.
  - `index.html` has no legacy app script tags.
  - Full verification passes:
    - `node tools/check-syntax.mjs`
    - `node tools/check-react-migration.mjs`
    - `npx.cmd vitest run`
    - `npm.cmd run build`
    - Browser smoke check on the local Vite server

## Working Rule

Do not remove remaining classic scripts in bulk. Convert one ownership boundary at a time, keep fallback behavior until coverage exists, and update this plan after each completed phase.
