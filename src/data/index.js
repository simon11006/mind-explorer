/*
 * 데이터 계층 런타임 브리지.
 * 테스트된 src/data/* ESM 함수를 클래식 스크립트가 쓸 수 있도록 window.MaumData에 노출한다.
 * (레거시 스크립트는 import 불가 → 전역 네임스페이스 하나로 공유.
 *  module 스크립트는 모든 클래식 defer 스크립트 이후 실행되지만,
 *  소비처는 사용자 상호작용 시점에 호출되므로 그때는 항상 준비돼 있다.)
 */
import { firestoreToYM, firestoreToYMD, academicSemesterKey } from './dates.js';
import { mapSnapshot } from './repository.js';
import { testCollections, getCollection } from './collections.js';
import { mountModuleCards } from '../ui/module-cards.js';
import { renderSemesterCompare } from '../ui/semester-compare.js';
import { renderMeasurementView } from '../ui/measurement-view.js';
import {
  summarizeScores,
  compareStudentScores,
  compareClass,
  riskDistribution,
  riskDistributionShift,
} from './compare.js';
import {
  EMOTION_CATALOG,
  MAX_LEVEL as EMOTION_MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
  emotionCategoryOf,
  emotionNamesByCategory,
} from './emotion-catalog.js';
import { mountEmotionLearning, mountEmotionLearningShell } from '../ui/emotion-learning/mount.js';
import { mountStudentRecords } from '../ui/student-records/mount.js';
import { mountEmotionDiary } from '../ui/emotion-diary/mount.js';
import { mountGrowthTrend } from '../ui/growth-trend/mount.js';
import { mountMeasurementView } from '../ui/measurement/mount.js';
import { mountTeacherShell } from '../ui/teacher-shell/mount.js';
import { mountEmotionGrid } from '../ui/emotion-grid/mount.js';
import { mountEmotionFlowShell } from '../ui/emotion-flow/mount.js';
import {
  INTENSITY_LEVELS,
  getIntensityLabel,
  getIntensityViewState,
  normalizeIntensity,
} from '../ui/emotion-flow/intensity-state.js';
import { bindIntensityControls } from '../ui/emotion-flow/intensity-dom.js';
import { getReasonCounterState } from '../ui/emotion-flow/reason-state.js';
import {
  buildEmotionInfo,
  buildEmotionRecordPayload,
} from '../ui/emotion-flow/emotion-record-state.js';
import {
  applyReasonCounterState,
  bindReasonControls,
  ensureReasonCounter,
} from '../ui/emotion-flow/reason-dom.js';
import { EMOTION_FLOW_SCREEN_IDS, showEmotionFlowScreen } from '../ui/emotion-flow/screen-dom.js';
import { bindCounselingActions, bindRecommendationActions } from '../ui/emotion-flow/action-dom.js';
import { renderSelectedEmotion } from '../ui/emotion-flow/selected-dom.js';
import {
  buildGeminiRequestBody,
  callGeminiGenerateContent,
  extractGeminiText,
} from '../services/gemini-service.js';
import {
  findMealSchoolInfo as findMealSchoolInfoService,
  getMealDataByDate as getMealDataByDateService,
} from '../services/meal-service.js';
import { mountStudentDashboardShell } from '../ui/student-shell/mount.js';
import { mountStudentProfileShell } from '../ui/student-profile/mount.js';
import { mountEmotionHistoryView, unmountEmotionHistoryView } from '../ui/emotion-history/mount.js';
import { mountBadgesCollection } from '../ui/badges-collection/mount.js';
import { mountTestHistorySkeleton } from '../ui/test-history-skeleton/mount.js';
import { mountTestHistorySectionView, unmountTestHistorySectionView } from '../ui/test-history-section/mount.js';
import { mountTeacherLoadingSpinner } from '../ui/shared/mount-loading.js';
import { deleteSharedRoot } from '../ui/shared/dom-root-registry.js';
import { mountPersonalityModuleShell } from '../ui/personality-module/mount.js';
import { mountPersonalityResultView, unmountPersonalityResultView } from '../ui/personality-result/mount.js';
import { mountSctModuleShell } from '../ui/sct-module/mount.js';
import { mountSctResultView } from '../ui/sct-result/mount.js';
import { mountWorryModuleShell } from '../ui/worry-module/mount.js';
import { mountWorryGeneratedView, unmountWorryGeneratedView } from '../ui/worry-generated/mount.js';
import { mountHtpModuleShell } from '../ui/htp-module/mount.js';
import { mountHtpResultView, unmountHtpResultView } from '../ui/htp-result/mount.js';
import { mountRelationshipModuleShell } from '../ui/relationship-module/mount.js';
import { mountRelationshipResultView, unmountRelationshipResultView } from '../ui/relationship-result/mount.js';
import { mountTeacherStudentsView } from '../ui/teacher-students/mount.js';
import { mountTeacherTodayView } from '../ui/teacher-today/mount.js';
import { computeTeacherTodayStats } from '../ui/teacher-today/today-summary.js';
import { mountTeacherTestsView } from '../ui/teacher-tests/mount.js';
import { mountTeacherCounselingView, mountTeacherCounselingRequests, unmountTeacherCounselingRequests, mountTeacherCounselingRecords, unmountTeacherCounselingRecords, mountTeacherCounselingSchedule, unmountTeacherCounselingSchedule } from '../ui/teacher-counseling/mount.js';
import { mountTeacherResourceShareView, mountTeacherResourcePostList, unmountTeacherResourcePostList } from '../ui/teacher-resource-share/mount.js';
import { mountTeacherEmotionLevelControl } from '../ui/teacher-emotion-level/mount.js';
import { mountTeacherRelationshipsView, unmountTeacherRelationshipsView } from '../ui/teacher-relationships/mount.js';
import { mountTeacherWorryBoardView, unmountTeacherWorryBoardView } from '../ui/teacher-worry-board/mount.js';
import { mountTeacherSettingsView, unmountTeacherSettingsView } from '../ui/teacher-settings/mount.js';
import { mountTeacherAnalysisView, unmountTeacherAnalysisView } from '../ui/teacher-analysis/mount.js';
import { mountTeacherSchoolMgmtView, unmountTeacherSchoolMgmtView } from '../ui/teacher-school-mgmt/mount.js';
import { mountTeacherManagementView, unmountTeacherManagementView } from '../ui/teacher-management/mount.js';
import { mountLegacyTestModuleShells } from '../ui/legacy-test-modules/mount.js';
import { installAppRouterBridge } from '../app/router.js';
import { mountShellIslands } from '../app/shell-islands.js';
import {
  classSettingsDocId,
  normalizeHiddenModules,
  resolveEmotionLevel,
  visibleModuleIds,
} from './class-settings.js';
import {
  fetchClassEmotionInfo,
  fetchClassEmotionLevel,
  fetchClassHiddenModules,
  saveClassEmotionLevel,
  saveClassHiddenModules,
  saveEmotionLevelPrompted,
} from './class-settings-repository.js';
import { getEmotionContent } from './emotion-content.js';
import { groupEmotionsByFamily, emotionGridDensityTier } from './emotion-grid.js';
import {
  emotionGranularity,
  intensitySummary,
  intensityTrend,
  emotionDistribution,
  supportSignals,
  SUPPORT_SIGNAL_DEFAULTS,
} from './measurement.js';
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from './emotion-quiz.js';
import {
  progressDocId,
  buildProgressPayload,
  summarizeClassProgress,
  bestCompletedLevel,
} from './emotion-learning-progress.js';
import {
  saveEmotionLearningProgressRecord,
  fetchStudentEmotionLearningProgress,
  fetchClassEmotionLearningProgress,
} from './emotion-learning-progress-repository.js';
import { summarizeStudentRecords, STUDENT_RECORD_TESTS } from './student-records.js';
import { fetchStudentRecordTests } from './student-records-repository.js';
import {
  createTestResult,
  fetchTestResult,
  getTestResultCollection,
  queryTestResults,
  updateTestResult,
  deleteTestResult,
  deleteTestResultsByConditions,
  batchUpdateTestResultsByConditions,
} from './test-results-repository.js';
import {
  REPORT_CACHE_COLLECTIONS,
  deleteReportCacheDoc,
  fetchReportCacheDoc,
  queryReportCacheDocs,
  saveReportCacheDoc,
} from './report-cache-repository.js';
import {
  createPersonalityTeacherReport,
  deletePersonalityTeacherReportsByResultId,
  deletePersonalityTeacherReportsByStudentInfo,
  fetchPersonalityTeacherReportByResultId,
} from './personality-teacher-reports-repository.js';
import {
  saveSystemNotice,
  updateSystemNotice,
  deleteSystemNotice,
  addNoticeHistory,
  updateNoticeHistoryEntry,
  deleteNoticeHistoryEntry,
} from './notices-repository.js';
import {
  createWorryPost,
  deleteWorryPost,
  updateWorryPost,
} from './worry-posts-repository.js';
import {
  createAIChatSession,
  updateAIChatSession,
} from './ai-chat-sessions-repository.js';
import {
  saveCounselingRequest,
  updateCounselingRequest,
  deleteCounselingRequest,
  queryCounselingRequests,
} from './counseling-requests-repository.js';
import {
  updateCounselingRecordStatus,
  saveCounselingRecord,
  createCounselingRecord,
  updateCounselingRecord,
  deleteCounselingRecord,
  queryCounselingRecords,
  batchUpdateCounselingRecordsByConditions,
} from './counseling-records-repository.js';
import {
  fetchPendingCounselingRequests,
  fetchScheduledCounselingForDate,
  fetchTodayAIChatSessions,
  fetchUnansweredWorryPosts,
} from './teacher-today-repository.js';
import {
  fetchTeacherMinReasonLength,
  queryTeachers,
  updateTeacherByUserId,
  updateTeacherById,
  createTeacher,
  deleteTeacherById,
  batchUpdateTeachersByConditions,
} from './teacher-settings-repository.js';
import {
  fetchStudentByClassIdentity,
  fetchStudentByNameNumber,
  fetchStudentById,
  queryStudents,
  updateStudentById,
  createStudent,
  deleteStudentById,
  batchUpdateStudentsByConditions,
} from './students-repository.js';
import { queryResourcePosts } from './resource-share-repository.js';
import { recentEmotionDiaryEntries } from './emotion-diary.js';
import {
  fetchClassEmotionRecordsByDate,
  fetchEmotionRecordById,
  saveEmotionRecord,
  fetchStudentEmotionRecords,
  queryEmotions,
  deleteEmotionById,
  deleteEmotionsByConditions,
  batchUpdateEmotionsByConditions,
} from './emotions-repository.js';
import {
  fetchMealSchoolInfo as fetchMealSchoolInfoCache,
  saveMealSchoolInfo as saveMealSchoolInfoCache,
} from './meal-school-cache-repository.js';

window.MaumData = Object.assign(window.MaumData || {}, {
  firestoreToYM,
  firestoreToYMD,
  academicSemesterKey,
  mapSnapshot,
  testCollections,
  getCollection,
  // 학기초/말 비교 통계 코어 (보고서용)
  summarizeScores,
  compareStudentScores,
  compareClass,
  riskDistribution,
  riskDistributionShift,
  // 학기초/말 비교 화면 렌더러 (성장추이 탭에서 사용)
  renderSemesterCompare,
  // 마음 지표(과제 B, 비병리화) 화면 렌더러 — ?measure=new 플래그 뒤에서만 사용
  renderMeasurementView,
  // 감정 어휘 카탈로그 + 단계 로직 (감정 나침반/감정 학습하기 공용 단일 출처)
  EMOTION_CATALOG,
  emotionMaxLevel: EMOTION_MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getEmotionDefaultLevel: getDefaultLevel,
  // 긍정/부정/중립 분류 단일 출처(카탈로그 기반)
  emotionCategoryOf,
  emotionNamesByCategory,
  // 학급 설정(감정 단계) 순수 헬퍼
  classSettingsDocId,
  resolveEmotionLevel,
  normalizeHiddenModules,
  visibleModuleIds,
  fetchClassEmotionInfo,
  fetchClassEmotionLevel,
  fetchClassHiddenModules,
  saveClassEmotionLevel,
  saveClassHiddenModules,
  saveEmotionLevelPrompted,
  // 감정 학습 콘텐츠(뜻/예시) 조회
  getEmotionContent,
  // 감정 나침반 그리드 배치(감정 가족 + 밀도 티어)
  groupEmotionsByFamily,
  emotionGridDensityTier,
  // 측정 모델(과제 B, 비병리화) — 순수 코어. 화면 미연결, 호출처 없으면 무영향.
  emotionGranularity,
  intensitySummary,
  intensityTrend,
  emotionDistribution,
  supportSignals,
  supportSignalDefaults: SUPPORT_SIGNAL_DEFAULTS,
  // 감정 학습 확인 퀴즈 + 완료 기록(순수)
  buildEmotionQuiz,
  scoreQuiz,
  isQuizPassed,
  progressDocId,
  buildProgressPayload,
  summarizeClassProgress,
  bestCompletedLevel,
  saveEmotionLearningProgressRecord,
  fetchStudentEmotionLearningProgress,
  fetchClassEmotionLearningProgress,
  summarizeStudentRecords,
  studentRecordTests: STUDENT_RECORD_TESTS,
  fetchStudentRecordTests,
  createTestResult,
  fetchTestResult,
  getTestResultCollection,
  queryTestResults,
  updateTestResult,
  deleteTestResult,
  deleteTestResultsByConditions,
  batchUpdateTestResultsByConditions,
  reportCacheCollections: REPORT_CACHE_COLLECTIONS,
  saveReportCacheDoc,
  fetchReportCacheDoc,
  deleteReportCacheDoc,
  queryReportCacheDocs,
  createPersonalityTeacherReport,
  fetchPersonalityTeacherReportByResultId,
  deletePersonalityTeacherReportsByResultId,
  deletePersonalityTeacherReportsByStudentInfo,
  saveSystemNotice,
  updateSystemNotice,
  deleteSystemNotice,
  addNoticeHistory,
  updateNoticeHistoryEntry,
  deleteNoticeHistoryEntry,
  createWorryPost,
  deleteWorryPost,
  updateWorryPost,
  createAIChatSession,
  updateAIChatSession,
  saveCounselingRequest,
  updateCounselingRequest,
  deleteCounselingRequest,
  queryCounselingRequests,
  updateCounselingRecordStatus,
  saveCounselingRecord,
  createCounselingRecord,
  updateCounselingRecord,
  deleteCounselingRecord,
  queryCounselingRecords,
  batchUpdateCounselingRecordsByConditions,
  fetchPendingCounselingRequests,
  fetchScheduledCounselingForDate,
  fetchTodayAIChatSessions,
  fetchUnansweredWorryPosts,
  fetchTeacherMinReasonLength,
  queryTeachers,
  updateTeacherByUserId,
  updateTeacherById,
  createTeacher,
  deleteTeacherById,
  batchUpdateTeachersByConditions,
  fetchStudentByClassIdentity,
  fetchStudentByNameNumber,
  fetchStudentById,
  queryStudents,
  updateStudentById,
  createStudent,
  deleteStudentById,
  batchUpdateStudentsByConditions,
  queryResourcePosts,
  recentEmotionDiaryEntries,
  fetchClassEmotionRecordsByDate,
  fetchEmotionRecordById,
  saveEmotionRecord,
  fetchStudentEmotionRecords,
  queryEmotions,
  deleteEmotionsByConditions,
  batchUpdateEmotionsByConditions,
  fetchMealSchoolInfoCache,
  saveMealSchoolInfoCache,
  computeTeacherTodayStats,
  emotionIntensityLevels: INTENSITY_LEVELS,
  getIntensityLabel,
  getIntensityViewState,
  normalizeIntensity,
  bindIntensityControls,
  getReasonCounterState,
  buildEmotionInfo,
  buildEmotionRecordPayload,
  ensureReasonCounter,
  applyReasonCounterState,
  bindReasonControls,
  emotionFlowScreenIds: EMOTION_FLOW_SCREEN_IDS,
  showEmotionFlowScreen,
  bindRecommendationActions,
  bindCounselingActions,
  renderSelectedEmotion,
  buildGeminiRequestBody,
  callGeminiGenerateContent,
  extractGeminiText,
  findMealSchoolInfoService,
  getMealDataByDateService,
});

// 감정 학습하기 리액트 island 마운트 함수 노출(클래식 스크립트가 호출).
window.mountEmotionLearning = mountEmotionLearning;
// 학생 "내 기록" 요약 리액트 island.
window.mountStudentRecords = mountStudentRecords;
// 학생 감정 일기 카드 리액트 island.
window.mountEmotionDiary = mountEmotionDiary;
// 교사 성장 추이 분석 화면 리액트 island.
window.mountGrowthTrend = mountGrowthTrend;
// 교사 마음 지표 화면 리액트 island.
window.mountMeasurementView = mountMeasurementView;
window.mountTeacherShell = mountTeacherShell;
window.mountEmotionGrid = mountEmotionGrid;
window.mountEmotionFlowShell = mountEmotionFlowShell;
window.mountStudentDashboardShell = mountStudentDashboardShell;
window.mountStudentProfileShell = mountStudentProfileShell;
window.mountEmotionHistoryView = mountEmotionHistoryView;
window.unmountEmotionHistoryView = unmountEmotionHistoryView;
window.mountBadgesCollection = mountBadgesCollection;
window.mountTestHistorySkeleton = mountTestHistorySkeleton;
window.mountTestHistorySectionView = mountTestHistorySectionView;
window.unmountTestHistorySectionView = unmountTestHistorySectionView;
window.mountTeacherLoadingSpinner = mountTeacherLoadingSpinner;
// classic 코드가 #tab-content(또는 다른 공유 React 루트 컨테이너)에 직접 innerHTML을 써서
// 전체화면 보고서 등을 그릴 때, 그 다음 mountTeacherXxxView() 재호출이 안전하게 새 루트를
// 만들도록 캐시된 공유 루트를 지운다. 직접 innerHTML을 쓴 직후 반드시 호출해야 한다.
window.invalidateSharedRoot = function invalidateSharedRoot(container) {
    const el = typeof container === 'string' ? document.getElementById(container) : container;
    if (el) deleteSharedRoot(el);
};
window.mountPersonalityModuleShell = mountPersonalityModuleShell;
window.mountPersonalityResultView = mountPersonalityResultView;
window.unmountPersonalityResultView = unmountPersonalityResultView;
window.mountSctModuleShell = mountSctModuleShell;
window.mountSctResultView = mountSctResultView;
window.mountWorryModuleShell = mountWorryModuleShell;
window.mountWorryGeneratedView = mountWorryGeneratedView;
window.unmountWorryGeneratedView = unmountWorryGeneratedView;
window.mountHtpModuleShell = mountHtpModuleShell;
window.mountHtpResultView = mountHtpResultView;
window.unmountHtpResultView = unmountHtpResultView;
window.mountRelationshipModuleShell = mountRelationshipModuleShell;
window.mountRelationshipResultView = mountRelationshipResultView;
window.unmountRelationshipResultView = unmountRelationshipResultView;
window.mountEmotionLearningShell = mountEmotionLearningShell;
window.mountTeacherStudentsView = mountTeacherStudentsView;
window.mountTeacherTodayView = mountTeacherTodayView;
window.mountTeacherTestsView = mountTeacherTestsView;
window.mountTeacherCounselingView = mountTeacherCounselingView;
window.mountTeacherCounselingRequests = mountTeacherCounselingRequests;
window.unmountTeacherCounselingRequests = unmountTeacherCounselingRequests;
window.mountTeacherCounselingRecords = mountTeacherCounselingRecords;
window.unmountTeacherCounselingRecords = unmountTeacherCounselingRecords;
window.mountTeacherCounselingSchedule = mountTeacherCounselingSchedule;
window.unmountTeacherCounselingSchedule = unmountTeacherCounselingSchedule;
window.mountTeacherResourceShareView = mountTeacherResourceShareView;
window.mountTeacherResourcePostList = mountTeacherResourcePostList;
window.unmountTeacherResourcePostList = unmountTeacherResourcePostList;
window.mountTeacherEmotionLevelControl = mountTeacherEmotionLevelControl;
window.mountTeacherRelationshipsView = mountTeacherRelationshipsView;
window.unmountTeacherRelationshipsView = unmountTeacherRelationshipsView;
window.mountTeacherWorryBoardView = mountTeacherWorryBoardView;
window.unmountTeacherWorryBoardView = unmountTeacherWorryBoardView;
window.mountTeacherSettingsView = mountTeacherSettingsView;
window.unmountTeacherSettingsView = unmountTeacherSettingsView;
window.mountTeacherAnalysisView = mountTeacherAnalysisView;
window.unmountTeacherAnalysisView = unmountTeacherAnalysisView;
window.mountTeacherSchoolMgmtView = mountTeacherSchoolMgmtView;
window.unmountTeacherSchoolMgmtView = unmountTeacherSchoolMgmtView;
window.mountTeacherManagementView = mountTeacherManagementView;
window.unmountTeacherManagementView = unmountTeacherManagementView;
window.mountLegacyTestModuleShells = mountLegacyTestModuleShells;
window.installAppRouterBridge = installAppRouterBridge;

console.log('[MaumData] data layer bridge ready:', Object.keys(window.MaumData));

const appRouter = installAppRouterBridge();
console.log('[MaumData] app router bridge', appRouter ? 'installed' : 'static (fallback)');

mountShellIslands({
  mountLegacyTestModuleShells,
  mountStudentDashboardShell,
  logger: console,
});

// 학생 대시보드 카드를 레지스트리 순회로 생성(정적 마크업과 테스트로 증명된 동등 구조).
// 실패 시 정적 카드 유지(폴백). 클릭 핸들러/i18n은 이 시점 이후(로그인 후/언어변경 시)에 동작.
const cardsMounted = mountModuleCards(testCollections);
console.log('[MaumData] module cards', cardsMounted ? 'registry-rendered' : 'static (fallback)');

// 감정 학습하기 카드 추가 — 검사(레지스트리)와 별개의 학습 진입점. data-module 클릭은
// 로그인 시 updateStudentDashboard가 .module-card를 순회하며 openModule로 바인딩한다.
try {
  const grid = document.querySelector('#student-dashboard .modules-grid');
  if (grid && grid.getAttribute('data-react-rendered') !== 'true' && !grid.querySelector('[data-module="emotion-learning"]')) {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.dataset.module = 'emotion-learning';
    card.innerHTML =
      '<div class="module-icon">📚</div>' +
      '<h2 data-i18n="modules.emotionLearning.title">감정 학습하기</h2>' +
      '<p data-i18n="modules.emotionLearning.description">감정 단어를 배워봐요</p>';
    grid.appendChild(card);
  }
} catch (e) {
  console.error('[MaumData] 감정 학습하기 카드 추가 실패:', e);
}
