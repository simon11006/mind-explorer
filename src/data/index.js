/*
 * React island 마운트 함수 + 앱 셸 초기화 진입점.
 * window.MaumData 데이터 계층 브리지는 모든 클래식 스크립트가 직접 import로 전환된 뒤
 * 제거됨(2026-06-24, Phase 13d 후속). 여기 남은 window.mountX 노출은 클래식 스크립트가
 * React island를 마운트하기 위해 호출하는 것으로 별개 용도다.
 */
import { firestoreToYM, firestoreToYMD, academicSemesterKey } from './dates.js';
import { mapSnapshot } from './repository.js';
import { testCollections, getCollection } from './collections.js';
import { mountModuleCards } from '../ui/module-cards.js';
import { renderSemesterCompare } from '../ui/semester-compare.js';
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
import { installStudentEffectiveEmotionLevel } from '../ui/emotion-learning/effective-level.js';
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
import { mountWorryGeneratedView, unmountWorryGeneratedView } from '../ui/worry-generated/mount.js';
import { mountHtpModuleShell } from '../ui/htp-module/mount.js';
import { mountKfdModuleShell } from '../ui/kfd-module/mount.js';
import { mountEmotionReview } from '../ui/emotion-review/mount.js';
// window.openKfdTeacherReport(testId) 전역 등록(부수효과) — TeacherTestsView.jsx의 KFD
// "생성"/"결과보기" 버튼이 호출하는 통합 진입점. named export는 쓰지 않지만 import 자체가
// mount.js 하단의 window 할당을 실행시킨다(mountKfdModuleShell의 자가 마운트와 동일한 패턴).
import '../ui/teacher-kfd/mount.js';
// window.renderRelationshipReportModal(props)/closeRelationshipReportModal 전역 등록(부수효과) —
// relationship-classic.js가 데이터를 다 갖춘 뒤 호출하는 렌더 진입점. 위 mount.js와 동일한 패턴.
import '../ui/teacher-relationship/mount.js';
import { mountHtpResultView, unmountHtpResultView } from '../ui/htp-result/mount.js';
import { mountPitrModuleShell } from '../ui/pitr-module/mount.js';
import { mountRelationshipModuleShell } from '../ui/relationship-module/mount.js';
import { mountRelationshipResultView, unmountRelationshipResultView } from '../ui/relationship-result/mount.js';
import { mountTeacherStudentsView, mountTeacherStudentsViewForTab } from '../ui/teacher-students/mount.js';
import { mountTeacherTodayView } from '../ui/teacher-today/mount.js';
import { computeTeacherTodayStats } from '../ui/teacher-today/today-summary.js';
import { mountTeacherTestsView } from '../ui/teacher-tests/mount.js';
import { mountSctTeacherReportView } from '../ui/teacher-sct-report/mount.js';
import { openPitrTeacherReport } from '../ui/teacher-pitr/mount.js';
import { mountTeacherReportHtmlView } from '../ui/teacher-report-html/mount.js';
import { mountPersonalityTeacherReportView } from '../ui/personality-teacher-report/mount.js';
import { openPastCounselingRecordModal } from '../ui/teacher-counseling/past-record.js';
import { mountTeacherCounselingView, mountTeacherCounselingRequests, unmountTeacherCounselingRequests, mountTeacherCounselingRecords, unmountTeacherCounselingRecords, mountTeacherCounselingSchedule, unmountTeacherCounselingSchedule, mountCounselingConductForm, mountCounselingEditForm, mountCounselingRecordExtras } from '../ui/teacher-counseling/mount.js';
import { mountTeacherResourceShareView, mountTeacherResourcePostList, unmountTeacherResourcePostList } from '../ui/teacher-resource-share/mount.js';
import { mountTeacherEmotionLevelControl } from '../ui/teacher-emotion-level/mount.js';
import { mountTeacherRelationshipsView } from '../ui/teacher-relationships/mount.js';
import { mountTeacherWorryBoardView } from '../ui/teacher-worry-board/mount.js';
import { mountTeacherSettingsView } from '../ui/teacher-settings/mount.js';
import { mountTeacherStudentHomeView } from '../ui/teacher-student-home/mount.js';
import { mountTeacherGuideView } from '../ui/teacher-guide/mount.js';
import { mountTeacherStudentTestHistory } from '../ui/teacher-student-tests/mount.js';
import { mountTeacherGrowthSystemView } from '../ui/teacher-growth-system/mount.js';
import { mountTeacherAnalysisView } from '../ui/teacher-analysis/mount.js';
import { mountTeacherSchoolMgmtView } from '../ui/teacher-school-mgmt/mount.js';
import { mountTeacherManagementView } from '../ui/teacher-management/mount.js';
import { mountLegacyTestModuleShells } from '../ui/legacy-test-modules/mount.js';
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

// 감정 학습하기 리액트 island 마운트 함수 노출(클래식 스크립트가 호출).
window.mountEmotionLearning = mountEmotionLearning;
window.mountEmotionReview = mountEmotionReview;
// 학생 효과 감정 레벨 래퍼 설치 — 배운 단어(레벨 통과)를 감정나침반에서 쓸 수 있게
// window.getClassEmotionLevel을 학생 본인 조회에 한해 확장한다(effective-level.js 주석 참고).
installStudentEffectiveEmotionLevel();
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
window.mountPersonalityResultView = mountPersonalityResultView;
window.unmountPersonalityResultView = unmountPersonalityResultView;
window.mountSctResultView = mountSctResultView;
window.mountWorryGeneratedView = mountWorryGeneratedView;
window.unmountWorryGeneratedView = unmountWorryGeneratedView;
window.mountHtpResultView = mountHtpResultView;
window.unmountHtpResultView = unmountHtpResultView;
window.mountPitrModuleShell = mountPitrModuleShell;
window.mountRelationshipResultView = mountRelationshipResultView;
window.unmountRelationshipResultView = unmountRelationshipResultView;
window.mountTeacherStudentsView = mountTeacherStudentsView;
window.mountTeacherStudentsViewForTab = mountTeacherStudentsViewForTab;
// app.js/teacher/t-students-detail.js가 window.renderStudentsTab()으로 호출하던
// "학생 목록으로 돌아가기" 동작 — 그대로 유지(teacher/t-students-main.js 삭제로 대체).
window.renderStudentsTab = mountTeacherStudentsViewForTab;
window.mountTeacherTodayView = mountTeacherTodayView;
window.mountTeacherTestsView = mountTeacherTestsView;
window.mountSctTeacherReportView = mountSctTeacherReportView;
window.openPitrTeacherReport = openPitrTeacherReport;
window.mountTeacherReportHtmlView = mountTeacherReportHtmlView;
window.mountPersonalityTeacherReportView = mountPersonalityTeacherReportView;
window.mountTeacherCounselingView = mountTeacherCounselingView;
window.mountTeacherCounselingRequests = mountTeacherCounselingRequests;
window.unmountTeacherCounselingRequests = unmountTeacherCounselingRequests;
window.mountTeacherCounselingRecords = mountTeacherCounselingRecords;
window.unmountTeacherCounselingRecords = unmountTeacherCounselingRecords;
window.mountTeacherCounselingSchedule = mountTeacherCounselingSchedule;
window.unmountTeacherCounselingSchedule = unmountTeacherCounselingSchedule;
window.mountCounselingConductForm = mountCounselingConductForm;
window.mountCounselingRecordExtras = mountCounselingRecordExtras;
window.mountCounselingEditForm = mountCounselingEditForm;
window.openPastCounselingRecordModal = openPastCounselingRecordModal;
window.mountTeacherResourceShareView = mountTeacherResourceShareView;
window.mountTeacherResourcePostList = mountTeacherResourcePostList;
window.unmountTeacherResourcePostList = unmountTeacherResourcePostList;
window.mountTeacherEmotionLevelControl = mountTeacherEmotionLevelControl;
window.mountTeacherRelationshipsView = mountTeacherRelationshipsView;
window.mountTeacherWorryBoardView = mountTeacherWorryBoardView;
window.mountTeacherSettingsView = mountTeacherSettingsView;
window.mountTeacherStudentHomeView = mountTeacherStudentHomeView;
window.mountTeacherGuideView = mountTeacherGuideView;
window.mountTeacherStudentTestHistory = mountTeacherStudentTestHistory;
window.mountTeacherGrowthSystemView = mountTeacherGrowthSystemView;
window.mountTeacherAnalysisView = mountTeacherAnalysisView;
window.mountTeacherSchoolMgmtView = mountTeacherSchoolMgmtView;
window.mountTeacherManagementView = mountTeacherManagementView;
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
