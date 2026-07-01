> ⛔ **이 문서는 `2026-07-01-react-redesign-master-plan.md`로 대체됨(2026-07-01).**
> 역사적 기록으로만 보존(감정나침반 DOM 계약 목록은 여전히 참고 가치 있음). 활성 계획은 마스터 계획서.

# React Migration Finalization Notes

## Completed In This Pass

- Decomposed the student emotion compass React shell into screen-level components.
- Kept the existing `emotion-module.js` behavior as the owner of loading, selection, navigation, persistence, AI, meal, and counseling side effects.
- Added DOM contract tests for the emotion compass shell so future React ownership can move one screen at a time.
- Removed the duplicate closing `</html>` tag in `index.html`.
- Added shared bridges for intensity, reason input, screen switching, recommendation actions, and counseling actions.
- Removed the duplicate late SheetJS load from `index.html`.
- Moved Firebase initialization out of the inline `index.html` module into `src/app/firebase-bootstrap.js`.
- Converted `src/shell/app-shell.js` into a testable ES module and loaded it with `type="module"`.
- Added a selected-emotion DOM bridge for translated emotion labels and reason-screen intensity labels.
- Grouped student/test React island bootstrapping behind `src/app/shell-islands.js`.
- Added `tools/check-react-migration.mjs` to guard the final bootstrap contract.

## Preserved Emotion Compass DOM Contract

- `#emotion-selection`
- `#emotion-buttons`
- `#emotion-intensity`
- `#selected-emotion-icon`
- `#selected-emotion-text`
- `#intensity-slider`
- `.intensity-number`
- `#intensity-text`
- `#intensity-next-btn`
- `#emotion-reason`
- `#reason-emotion-icon`
- `#reason-emotion-text`
- `#common-reasons`
- `#emotion-reason-input`
- `#submit-emotion`
- `#emotion-recommendation`
- `#recommendation-content`
- `#try-recommendations`
- `#need-more-help`
- `#counseling-options`
- `#teacher-counseling`
- `#ai-counseling`
- `#goto-board`
- `#check-meal`
- `#counseling-topics`
- `#submit-counseling`
- `#meal-check-screen`
- `#ai-chat-modal`
- `#emotion-back-btn`

## Remaining Safe Steps

The emotion compass has screen-level React components and bridge coverage. The remaining large migration work is now outside the low-risk emotion-flow bridge layer:

- Move Firestore and AI side effects out of `emotion-module.js` only after dedicated integration coverage exists.
- Gradually convert the remaining classic scripts to local ESM entry points.
- Keep the current classic scripts until teacher dashboard and report flows have equivalent smoke coverage.
- Use `docs/superpowers/plans/2026-06-19-react-spa-completion-plan.md` as the forward plan for completing the full React SPA migration.

Do not remove the remaining classic scripts in bulk; they still own Firestore, teacher dashboard, report, AI, and test-module side effects.

## Verification Baseline

- `node tools/check-syntax.mjs`
- `node tools/check-react-migration.mjs`
- `npx.cmd vitest run`
- `npm.cmd run build`
