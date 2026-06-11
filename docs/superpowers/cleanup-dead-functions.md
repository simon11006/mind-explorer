# 죽은 함수 제거 작업 대장 (Dead Function Removal Ledger)

> ROADMAP §5 페이즈 1-3 의 실제 작업 목록. **어느 세션이든 이 파일로 이어서** 진행한다.

## 발견 방법 (재현 가능)
모든 추적 `*.js`/`*.html`(node_modules·dist·tests·config 제외)에서 식별자 토큰을 한 번에 세어,
`function NAME` 으로 정의됐지만 **이름이 전체 소스에 딱 1번(=정의 자리에서만) 등장**하는 함수를 골랐다.
문자열/`onclick=`/`window['NAME']`/템플릿 리터럴 호출도 토큰으로 잡히므로, 1번 = **참조 0 = 죽음**.
`index.html`이 유일한 HTML 진입점임을 확인했다(다른 페이지에서의 참조 없음).

## 제거 루프 (각 함수마다)
1. (선택) 의심되면 `git ls-files '*.js' '*.html' | xargs grep -nE "\bNAME\b"` 로 정의 1줄뿐인지 재확인.
2. 정의 위 주석까지 포함해 함수 전체를 제거(중첩 함수면 들여쓰기 주의). **다른 함수는 건드리지 않음.**
3. `npm run build`(구문오류 캐치) + `npx vitest run`.
4. 파일 단위로 커밋. 이 대장에서 체크.
5. 이상하면 `git revert`.

> ⚠️ 동적 디스패치 많은 앱이라 "참조 0 증명"이 핵심. 증명 안 되면 남긴다.

---

## 진행 현황: 5 / 91 완료

### ✅ 완료
- [x] worry-module.js — `goBack` (commit 후속)
- [x] app.js — `showTabContent`, `downloadAdminManual`
- [x] teacher/t-today.js — `addDays`, `displayClassEmotionAnalysis`

### ⬜ 남음 (파일별)

- [ ] **teacher/t-students-main.js** (1): `getTestStatusIcon`
- [ ] **sct-module.js** (3): `generateBasicSctAnalysis`, `checkSctReflectionContent`, `checkSctReflectionChanges`
- [ ] **teacher/t-analysis.js** (3): `calculateConsistencyScore`, `generateEmotionMonthSelector`, `calculateStudentMonthlyStats`
- [ ] **emotion-module.js** (4): `refreshCounselingNotifications`(async), `addEmotionStatusStyles`, `formatDisplayDate`, `startEmotionActivity`
- [ ] **relationship-module.js** (4): `generatePersonalityUpdatePromptHTML`, `generatePersonalityProcessingHTML`, `goBackToDashboard_Modal`(async), `showRelationshipScreen`
- [ ] **teacher/t-main.js** (4): `filterRelationshipDataByMonth`(async), `showLoadingInRankings`, `showErrorInRankings`, `updateMonthDisplay`
- [ ] **teacher/t-report-manager.js** (4): `generateIndividualReportNew`(async), `deleteBulkTestsSelectedNew`(async), `showSCTDetailNew`(async), `showHTPDetailNew`(async)
- [ ] **teacher/t-students-detail.js** (4): `modifyRelationshipResultForTeacher`, `showStudentRelationshipReportModal_DEPRECATED`(async), `printRelationshipReport`, `getStatusText`
- [ ] **teacher/t-counseling.js** (5): `renderStudentAvatar`, `generateId`, `getUrgencyIcon`, `getEmotionIntensityBar`, `getConditionIcon`
- [ ] **htp-module.js** (6): `calculateSimilarity`, `validateHtpTestData`(async), `validateDrawingWithAI`(async), `displayDrawingValidationMessage`, `handleHtpConfirm`(async), `checkHtpReflectionContent`
- [ ] **teacher/t-overview.js** (8): `callGeminiAPIWithFallback`(async), `updateTestsOverviewAfterLoad`(async), `extractSection`, `calculateOverallRisk`, `getBasicComprehensiveReport`, `showPersonalityDetailFromOverview`, `showPersonalityReportFromOverview`, `checkAndGenerateComprehensiveReport`(async)
- [ ] **student-dashboard.js** (10): `renderEmotionStickerBook`, `renderEmotionCalendar`, `updateBadgeDisplayed`(async), `checkConsecutiveBadges`, `checkEmotionDiversityBadgeNew`, `checkEmotionExplorerBadge`, `checkIndividualEmotionBadges`, `checkEmotionChangeBadges`, `checkMonthlyCompletionBadge`, `generateChartInsight`
- [ ] **personality-module.js** (12): `updateAnalysisContent`(async), `generateHardcodedTraitDescriptions`, `getStrengthDescription`, `getGrowthDescription`, `getActivityRecommendation`, `getSocialDevelopmentTip`, `getStudyMethodTip`, `getScoreAnalysis`, `closePersonalityReflection`, `renderAiAnalysisContainers`, `generateComprehensivePersonalityAnalysis`(async), `generateBigFive7LevelAnalysisForReport`
- [ ] **teacher/t-relationship.js** (18): `loadMonthlyTestStatus`(async), `getNodeColor`(중첩,들여쓰기), `showStudentOutgoingLinks`, `getRelationshipStyleName`, `getRelationshipStyleInfo`, `initializeGroupGuideWithoutAI`(async), `initializeRoleGuideWithoutAI`(async), `initializeActivityGuideWithoutAI`(async), `initializeGroupGuide`(async), `generateBasicGroups`(async), `formatGroupsWithAI`, `generateFallbackGroupAnalysis`, `initializeRoleGuide`(async), `initializeActivityGuide`(async), `generateActualClassSummary`, `generateActionPlan`, `updateAttentionCounts`, `initializeDetailedAnalysisWithoutAI`(async)

> 주의: 이 목록은 "현재 시점" 스냅샷이다. 큰 변경 후 재발굴하려면 위 "발견 방법"을 다시 돌려라.
> 한 함수를 지우면 그 함수가 부르던 *다른* 함수가 새로 죽을 수 있다(연쇄). 한 라운드 끝나면 재스캔 권장.
