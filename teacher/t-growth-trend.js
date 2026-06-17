/**
 * 마음탐험대 - 성장 추이 분석 탭
 * 파일: teacher/t-growth-trend.js
 *
 * 주요 기능:
 * - 학교 전체 성장 분석 (월별 추이)
 * - 학년별 성장 비교 분석
 * - 학생 변화 추적 (드라마틱 변화 감지)
 * - PDF / Excel 보고서 출력
 * - AI 총평 생성
 */

// ===== 모듈 상태 관리 =====
window.GrowthTrendModule = window.GrowthTrendModule || {};
window.GrowthTrendModule.state = {
    currentSubTab: 'school-wide',
    selectedSchool: '',
    startMonth: '',
    endMonth: '',
    // 캐시 데이터
    emotionData: [],
    studentData: [],
    sctTests: [],
    htpTests: [],
    personalityTests: [],
    relationshipData: [],
    worryData: [],
    // 학생 추적
    trackingView: 'negative',
    notableStudents: { positive: [], negative: [] },
    selectedDetailStudent: null,
    // 감지 기준 설정
    sensitivity: {
        recommendPercent: 20,
        riskLevelChange: 2,
        emotionRatioChange: 15,
        relationshipChange: 25,
        minIndicators: 2
    },
    isLoading: false,
    dataLoaded: false
};

window.GrowthTrendModule.charts = {};

// ===== 감정 분류 상수 =====
const GT_POSITIVE_EMOTIONS = ['행복해', '편안해', '기대돼', '뿌듯해'];
const GT_NEGATIVE_EMOTIONS = ['슬퍼', '화가 나', '걱정돼', '외로워'];
const GT_NEUTRAL_EMOTIONS = ['지루해', '궁금해', '피곤해', '고민돼'];
const GT_ALL_EMOTIONS = [...GT_POSITIVE_EMOTIONS, ...GT_NEUTRAL_EMOTIONS, ...GT_NEGATIVE_EMOTIONS];

// 위험도 등급 체계
const GT_RISK_LEVELS = {
    excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4' },
    good: { name: '건강함', range: [7, 8], color: '#8BC34A' },
    normal: { name: '성장중', range: [5, 6], color: '#F9A825' },
    attention: { name: '관심 필요', range: [3, 4], color: '#F57C00' },
    danger: { name: '집중 지원', range: [1, 2], color: '#F44336' }
};

// =================================================================
// 메인 렌더링 함수
// =================================================================

async function renderGrowthTrendTab() {
    console.log('📊 성장 추이 분석 탭 렌더링 시작');
    const contentArea = document.getElementById('tab-content');

    const state = window.GrowthTrendModule.state;

    // 교사 모드: 본인 학교로 제한해 사용(관리자는 학교 선택 가능). 학교 정보가 없으면 안내.
    if (!TeacherDashboard.isAdminMode) {
        const mySchool = TeacherDashboard.teacherInfo && TeacherDashboard.teacherInfo.school;
        if (!mySchool) {
            contentArea.innerHTML = `
                <div class="growth-trend-container">
                    <div class="growth-trend-empty">
                        <div class="empty-icon">🏫</div>
                        <h3>학교 정보가 필요합니다</h3>
                        <p>성장 추이 분석을 보려면 교사 계정에 학교 정보가 있어야 합니다.</p>
                    </div>
                </div>`;
            return;
        }
        state.selectedSchool = mySchool; // 본인 학교 고정
    }

    // 기본 날짜 설정 (현재 학년도 3월 ~ 현재 월)
    const now = new Date();
    const yearStart = now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1;
    if (!state.startMonth) state.startMonth = `${yearStart}-03`;
    if (!state.endMonth) state.endMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // 학교 목록 가져오기
    const schools = await gtGetSchoolList();
    if (!state.selectedSchool && schools.length > 0) {
        state.selectedSchool = schools[0];
    }

    contentArea.innerHTML = `
        <div class="growth-trend-container">
            <!-- 헤더 -->
            <div class="growth-trend-header">
                <div class="header-top">
                    <div>
                        <h2 class="page-title"><i class='bx bx-trending-up'></i>성장 추이 분석</h2>
                        <div class="page-subtitle">학생들의 심리적 성장 변화를 기간별로 분석합니다</div>
                    </div>
                    <div class="growth-trend-report-actions">
                        <button class="report-btn" onclick="gtExportPDF()">
                            <i class='bx bxs-file-pdf'></i> PDF
                        </button>
                        <button class="report-btn" onclick="gtExportExcel()">
                            <i class='bx bxs-file-export'></i> Excel
                        </button>
                    </div>
                </div>
            </div>

            <!-- 범위 설정 -->
            <div class="growth-trend-scope">
                ${TeacherDashboard.isAdminMode ? `
                <span class="scope-label">🏫 학교</span>
                <select id="gt-school-select" onchange="gtOnSchoolChange(this.value)">
                    ${schools.map(s => `<option value="${s}" ${s === state.selectedSchool ? 'selected' : ''}>${s}</option>`).join('')}
                </select>` : (() => {
                    const info = TeacherDashboard.teacherInfo || {};
                    const classLabel = (info.grade && info.class) ? `${info.grade}학년 ${info.class}반` : info.school || '';
                    return `<span class="scope-label">🏫 학급</span><span class="scope-class-badge">${classLabel}</span>`;
                })()}
                <span class="scope-label">📅 기간</span>
                ${gtBuildMonthSelector('gt-start', state.startMonth)}
                <span class="scope-separator">~</span>
                ${gtBuildMonthSelector('gt-end', state.endMonth)}
                <button class="scope-apply-btn" onclick="gtApplyScope()">
                    적용
                </button>
            </div>

            <!-- 서브 탭 -->
            <div class="growth-trend-sub-tabs">
                ${TeacherDashboard.isAdminMode ? `
                <button class="sub-tab-btn ${state.currentSubTab === 'school-wide' ? 'active' : ''}" onclick="gtSwitchSubTab('school-wide')">
                    <i class='bx bx-building'></i> 전체 분석
                </button>
                <button class="sub-tab-btn ${state.currentSubTab === 'by-grade' ? 'active' : ''}" onclick="gtSwitchSubTab('by-grade')">
                    <i class='bx bx-layer'></i> 학년별 분석
                </button>` : ''}
                <button class="sub-tab-btn ${state.currentSubTab === 'student-tracking' ? 'active' : ''}" onclick="gtSwitchSubTab('student-tracking')">
                    <i class='bx bx-user-check'></i> 학생 변화 추적
                </button>
                <button class="sub-tab-btn ${state.currentSubTab === 'research-stats' ? 'active' : ''}" onclick="gtSwitchSubTab('research-stats')">
                    <i class='bx bx-bar-chart-alt-2'></i> 연구 통계
                </button>
                <button class="sub-tab-btn ${state.currentSubTab === 'semester-compare' ? 'active' : ''}" onclick="gtSwitchSubTab('semester-compare')">
                    <i class='bx bx-transfer-alt'></i> 학기 비교
                </button>
                ${gtMeasureFlagOn() ? `
                <button class="sub-tab-btn ${state.currentSubTab === 'measurement' ? 'active' : ''}" onclick="gtSwitchSubTab('measurement')">
                    <i class='bx bx-pulse'></i> 마음 지표(새 모델)
                </button>` : ''}
            </div>

            <!-- 서브 탭 콘텐츠 -->
            <div id="gt-sub-content">
                <div class="growth-trend-loading">
                    <div class="gt-spinner"></div>
                    <p>데이터를 불러오는 중...</p>
                </div>
            </div>
        </div>
    `;

    // 일반 교사는 관리자 전용 탭(school-wide/by-grade)에 접근 불가 → 기본탭으로 전환
    if (!TeacherDashboard.isAdminMode) {
        const adminOnlyTabs = ['school-wide', 'by-grade'];
        if (adminOnlyTabs.includes(state.currentSubTab)) {
            state.currentSubTab = 'student-tracking';
        }
    }

    // 데이터 로드 후 서브탭 렌더링
    await gtLoadAllData();
    gtRenderCurrentSubTab();
}

window.renderGrowthTrendTab = renderGrowthTrendTab;

// =================================================================
// 학교 목록 조회
// =================================================================
async function gtGetSchoolList() {
    try {
        // 교사 모드: 본인 학교만(다른 학교 데이터 노출 방지)
        if (!TeacherDashboard.isAdminMode) {
            const s = TeacherDashboard.teacherInfo && TeacherDashboard.teacherInfo.school;
            return s ? [s] : [];
        }
        const teachersRef = window.collection(window.db, 'teachers');
        const snapshot = await window.getDocs(teachersRef);
        const schools = new Set();
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.school) schools.add(data.school);
        });
        return [...schools].sort();
    } catch (e) {
        console.error('학교 목록 조회 오류:', e);
        return [];
    }
}

// =================================================================
// 연도/월 선택기 빌더
// =================================================================
function gtBuildMonthSelector(prefix, selectedValue) {
    const [selYear, selMonth] = selectedValue.split('-').map(Number);
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 5;
    const endYear = currentYear + 1;

    let yearOpts = '';
    for (let y = startYear; y <= endYear; y++) {
        yearOpts += `<option value="${y}" ${y === selYear ? 'selected' : ''}>${y}년</option>`;
    }

    let monthOpts = '';
    for (let m = 1; m <= 12; m++) {
        monthOpts += `<option value="${m}" ${m === selMonth ? 'selected' : ''}>${m}월</option>`;
    }

    return `<div class="gt-month-selector">
        <select id="${prefix}-year" class="gt-year-select">${yearOpts}</select>
        <select id="${prefix}-month-sel" class="gt-month-select">${monthOpts}</select>
    </div>`;
}

function gtGetSelectedMonth(prefix) {
    const y = document.getElementById(`${prefix}-year`).value;
    const m = document.getElementById(`${prefix}-month-sel`).value;
    return `${y}-${String(m).padStart(2, '0')}`;
}

// =================================================================
// 범위 변경 & 서브탭 전환
// =================================================================
function gtOnSchoolChange(school) {
    window.GrowthTrendModule.state.selectedSchool = school;
}
window.gtOnSchoolChange = gtOnSchoolChange;

async function gtApplyScope() {
    const state = window.GrowthTrendModule.state;
    state.selectedSchool = document.getElementById('gt-school-select').value;
    state.startMonth = gtGetSelectedMonth('gt-start');
    state.endMonth = gtGetSelectedMonth('gt-end');
    state.dataLoaded = false;

    const subContent = document.getElementById('gt-sub-content');
    if (subContent) {
        subContent.innerHTML = `
            <div class="growth-trend-loading">
                <div class="gt-spinner"></div>
                <p>데이터를 불러오는 중...</p>
            </div>`;
    }

    await gtLoadAllData();
    gtRenderCurrentSubTab();
}
window.gtApplyScope = gtApplyScope;

function gtSwitchSubTab(tabName) {
    window.GrowthTrendModule.state.currentSubTab = tabName;

    // 탭 버튼 활성화 업데이트
    document.querySelectorAll('.growth-trend-sub-tabs .sub-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        const labelMap = {'school-wide':'전체 분석','by-grade':'학년별 분석','student-tracking':'학생 변화 추적','research-stats':'연구 통계','semester-compare':'학기 비교','measurement':'마음 지표'};
        if (btn.textContent.trim().includes(labelMap[tabName] || '')) {
            btn.classList.add('active');
        }
    });

    // 기존 차트 정리
    gtDestroyAllCharts();

    gtRenderCurrentSubTab();
}
window.gtSwitchSubTab = gtSwitchSubTab;

function gtRenderCurrentSubTab() {
    const state = window.GrowthTrendModule.state;
    switch (state.currentSubTab) {
        case 'school-wide': gtRenderSchoolWide(); break;
        case 'by-grade': gtRenderByGrade(); break;
        case 'student-tracking': gtRenderStudentTracking(); break;
        case 'research-stats': gtRenderResearchStats(); break;
        case 'semester-compare': gtRenderSemesterCompare(); break;
        case 'measurement': gtRenderMeasurement(); break;
    }
}

// ?measure=new 플래그(기본 OFF). ON일 때만 "마음 지표(새 모델)" 하위 탭 노출.
function gtMeasureFlagOn() {
    try {
        return new URLSearchParams(window.location.search).get('measure') === 'new';
    } catch (e) {
        return false;
    }
}

// ----- 마음 지표 (과제 B, 비병리화, src/ui/measurement-view.js 위임, 플래그 뒤) -----
function gtRenderMeasurement() {
    const state = window.GrowthTrendModule.state;
    const container = document.getElementById('gt-sub-content');
    if (!container) return;
    if (!window.MaumData || typeof window.MaumData.renderMeasurementView !== 'function') {
        container.innerHTML = '<div class="growth-trend-empty"><p>마음 지표 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.</p></div>';
        return;
    }
    window.MaumData.renderMeasurementView(container, {
        emotions: state.emotionData || [],
    });
}

// ----- 학기 비교 (신규 기능, src/ui/semester-compare.js 위임) -----
function gtRenderSemesterCompare() {
    const state = window.GrowthTrendModule.state;
    const container = document.getElementById('gt-sub-content');
    if (!container) return;
    if (!window.MaumData || typeof window.MaumData.renderSemesterCompare !== 'function') {
        container.innerHTML = '<div class="growth-trend-empty"><p>학기 비교 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.</p></div>';
        return;
    }
    window.MaumData.renderSemesterCompare(container, {
        // 선택 기간을 전반(학기초)/후반(학기말)으로 자동 분할(코어 resolveWindows) — 단일 월이면 양 끝 비교로 폴백
        startMonth: state.startMonth,
        endMonth: state.endMonth,
        emotions: state.emotionData || [],
        tests: {
            sct: state.sctTests || [],
            htp: state.htpTests || [],
            pitr: state.pitrTests || [],
            kfd: state.kfdTests || [],
            personality: state.personalityTests || [],
        },
    });
}

// =================================================================
// 데이터 로딩 레이어
// =================================================================
// 검사 id → fetcher / state 필드 매핑 (검사 레지스트리 window.MaumData.testCollections 순회용).
// 기존 gtFetch*를 그대로 호출하므로 동작 불변. 새 검사를 집계에 포함하려면 여기에 두 항목만 추가.
const gtFetchersByTestId = {
    emotion:      (p) => gtFetchEmotions(p.school, p.startDate, p.endDate),
    sct:          (p) => gtFetchSCTTests(p.school, p.startDate, p.endDate),
    htp:          (p) => gtFetchHTPTests(p.school, p.startDate, p.endDate),
    pitr:         (p) => gtFetchPitrTests(p.school, p.startDate, p.endDate),
    kfd:          (p) => gtFetchKfdTests(p.school, p.startDate, p.endDate),
    worry:        (p) => gtFetchWorries(p.school, p.startDate, p.endDate),
    personality:  (p) => gtFetchPersonalityTests(p.school),
    relationship: (p) => gtFetchRelationships(p.school, p.startMonth, p.endMonth),
};
const gtStateKeyByTestId = {
    emotion: 'emotionData',
    sct: 'sctTests',
    htp: 'htpTests',
    pitr: 'pitrTests',
    kfd: 'kfdTests',
    worry: 'worryData',
    personality: 'personalityTests',
    relationship: 'relationshipData',
};

async function gtLoadAllData() {
    const state = window.GrowthTrendModule.state;
    if (state.dataLoaded && state.isLoading === false) return;

    state.isLoading = true;
    const school = state.selectedSchool;
    const startDate = `${state.startMonth}-01`;

    // 종료 월의 마지막 날짜 계산
    const [ey, em] = state.endMonth.split('-').map(Number);
    const lastDay = new Date(ey, em, 0).getDate();
    const endDate = `${state.endMonth}-${lastDay}`;

    console.log(`📊 데이터 로드: ${school}, ${startDate} ~ ${endDate}`);

    try {
        const params = { school, startDate, endDate, startMonth: state.startMonth, endMonth: state.endMonth };

        // 검사 레지스트리 순회 (브리지 미로딩 시 매핑 키 순서로 폴백 — 같은 6종)
        const registry = (window.MaumData && window.MaumData.testCollections)
            || Object.keys(gtFetchersByTestId).map(id => ({ id }));
        const tests = registry.filter(c => {
            if (gtFetchersByTestId[c.id]) return true;
            console.warn(`⚠️ 성장추이: '${c.id}' 검사의 fetcher가 없어 집계에서 제외됩니다`);
            return false;
        });

        const [students, ...testResults] = await Promise.all([
            gtFetchStudents(school),
            ...tests.map(c => gtFetchersByTestId[c.id](params)),
        ]);

        state.studentData = students;
        tests.forEach((c, i) => { state[gtStateKeyByTestId[c.id]] = testResults[i]; });

        // 교사 모드: 본인 학급(학년+반)으로만 제한 — 같은 학교의 다른 학급 데이터 노출 방지.
        gtApplyTeacherClassScope();

        state.dataLoaded = true;

        const counts = tests.map((c, i) => `${c.id}:${testResults[i].length}`).join(', ');
        console.log(`✅ 데이터 로드 완료 - 학생:${students.length}, ${counts}`);
    } catch (error) {
        console.error('❌ 데이터 로드 오류:', error);
    } finally {
        state.isLoading = false;
    }
}

// ----- Firestore 쿼리 함수들 -----

// Firestore 날짜값 → 'YYYY-MM-DD'. 테스트된 데이터 계층 위임 + 미로딩 시 기존 로직 폴백(동작 보존).
function gtToYMD(value) {
    if (window.MaumData && typeof window.MaumData.firestoreToYMD === 'function') {
        return window.MaumData.firestoreToYMD(value);
    }
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (value.toDate) {
        const d = value.toDate();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }
    return '';
}

// 스냅샷 → [{ id, ...data }] 매핑. 테스트된 데이터 계층 위임 + 미로딩 시 기존 로직 폴백(동작 보존).
function gtMapSnapshot(snap) {
    if (window.MaumData && typeof window.MaumData.mapSnapshot === 'function') {
        return window.MaumData.mapSnapshot(snap);
    }
    const results = [];
    snap.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
    return results;
}

async function gtFetchEmotions(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'emotions');
        const q = window.query(ref,
            window.where('school', '==', school),
            window.where('date', '>=', startDate),
            window.where('date', '<=', endDate),
            window.orderBy('date', 'asc')
        );
        const snap = await window.getDocs(q);
        return gtMapSnapshot(snap);
    } catch (e) {
        console.error('감정 데이터 로드 오류:', e);
        return [];
    }
}

async function gtFetchStudents(school) {
    try {
        const ref = window.collection(window.db, 'students');
        const q = window.query(ref, window.where('school', '==', school));
        const snap = await window.getDocs(q);
        return gtMapSnapshot(snap);
    } catch (e) {
        console.error('학생 데이터 로드 오류:', e);
        return [];
    }
}

async function gtFetchSCTTests(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'sct_tests');
        // sct_tests uses student.school and date field
        const q = window.query(ref, window.where('student.school', '==', school));
        const snap = await window.getDocs(q);
        // 날짜 필터 클라이언트에서 처리.
        // 주의(동작 보존): 기존 코드는 범위 밖 '문자열' 날짜도 else 분기로 포함시켰다
        // (사실상 Timestamp 날짜만 필터됨). 그 의미를 그대로 유지한다.
        return gtMapSnapshot(snap).filter(data => {
            const raw = data.date || data.createdAt || '';
            if (raw && raw.toDate) {
                const ds = gtToYMD(raw);
                return ds >= startDate && ds <= endDate;
            }
            return true; // 문자열/날짜 없음 → 기존대로 모두 포함
        });
    } catch (e) {
        console.error('SCT 테스트 로드 오류:', e);
        return [];
    }
}

async function gtFetchHTPTests(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'htp_tests');
        const q = window.query(ref, window.where('student.school', '==', school));
        const snap = await window.getDocs(q);
        // 주의(동작 보존): SCT와 동일 — 기존 코드는 Timestamp 날짜만 실제로 필터했다.
        return gtMapSnapshot(snap).filter(data => {
            const raw = data.date || data.createdAt || '';
            if (raw && raw.toDate) {
                const ds = gtToYMD(raw);
                return ds >= startDate && ds <= endDate;
            }
            return true;
        });
    } catch (e) {
        console.error('HTP 테스트 로드 오류:', e);
        return [];
    }
}

async function gtFetchPitrTests(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'pitr_tests');
        const q = window.query(ref, window.where('student.school', '==', school));
        const snap = await window.getDocs(q);
        // HTP/SCT와 동일 규칙(Timestamp 날짜만 실제 필터, 문자열/없음은 포함)
        return gtMapSnapshot(snap).filter(data => {
            const raw = data.date || data.createdAt || '';
            if (raw && raw.toDate) {
                const ds = gtToYMD(raw);
                return ds >= startDate && ds <= endDate;
            }
            return true;
        });
    } catch (e) {
        console.error('PITR 테스트 로드 오류:', e);
        return [];
    }
}

async function gtFetchKfdTests(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'kfd_tests');
        const q = window.query(ref, window.where('student.school', '==', school));
        const snap = await window.getDocs(q);
        return gtMapSnapshot(snap).filter(data => {
            const raw = data.date || data.createdAt || '';
            if (raw && raw.toDate) {
                const ds = gtToYMD(raw);
                return ds >= startDate && ds <= endDate;
            }
            return true;
        });
    } catch (e) {
        console.error('KFD 테스트 로드 오류:', e);
        return [];
    }
}

async function gtFetchPersonalityTests(school) {
    try {
        const ref = window.collection(window.db, 'personalityResults');
        const snap = await window.getDocs(ref);
        return gtMapSnapshot(snap).filter(data =>
            data.school === school || (data.student && data.student.school === school)
        );
    } catch (e) {
        console.error('성격검사 로드 오류:', e);
        return [];
    }
}

async function gtFetchRelationships(school, startMonth, endMonth) {
    try {
        const ref = window.collection(window.db, 'relationshipResults');
        const q = window.query(ref, window.where('school', '==', school));
        const snap = await window.getDocs(q);
        // month 필드 기반 필터 (YYYY-MM). month 없는 문서는 기존대로 포함.
        return gtMapSnapshot(snap).filter(data =>
            !data.month || (data.month >= startMonth && data.month <= endMonth)
        );
    } catch (e) {
        console.error('교우관계 로드 오류:', e);
        return [];
    }
}

async function gtFetchWorries(school, startDate, endDate) {
    try {
        const ref = window.collection(window.db, 'worryPosts');
        const q = window.query(ref, window.where('school', '==', school));
        const snap = await window.getDocs(q);
        // createdAt(Timestamp→YMD / 문자열) → date 순으로 날짜를 정하고, 날짜 없으면 포함(기존 동작).
        return gtMapSnapshot(snap).filter(data => {
            let dateStr = '';
            if (data.createdAt && data.createdAt.toDate) {
                dateStr = gtToYMD(data.createdAt);
            } else if (typeof data.createdAt === 'string') {
                dateStr = data.createdAt;
            } else if (data.date) {
                dateStr = data.date;
            }
            return !dateStr || (dateStr >= startDate && dateStr <= endDate);
        });
    } catch (e) {
        console.error('고민 데이터 로드 오류:', e);
        return [];
    }
}

// =================================================================
// 유틸리티 함수
// =================================================================

function gtGetMonthList() {
    const state = window.GrowthTrendModule.state;
    const months = [];
    const [sy, sm] = state.startMonth.split('-').map(Number);
    const [ey, em] = state.endMonth.split('-').map(Number);
    let y = sy, m = sm;
    while (y < ey || (y === ey && m <= em)) {
        months.push(`${y}-${String(m).padStart(2, '0')}`);
        m++;
        if (m > 12) { m = 1; y++; }
    }
    return months;
}

function gtGetMonthFromDate(dateStr) {
    // 테스트된 데이터 계층(window.MaumData) 위임. 미로딩 시 기존 로직으로 폴백(동작 보존).
    if (window.MaumData && typeof window.MaumData.firestoreToYM === 'function') {
        return window.MaumData.firestoreToYM(dateStr);
    }
    if (!dateStr) return '';
    if (typeof dateStr === 'string') return dateStr.substring(0, 7);
    if (dateStr.toDate) {
        const d = dateStr.toDate();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}`;
    }
    return '';
}

function gtGetStudentKey(record) {
    // 학생 고유 키 생성
    if (record.studentId) return record.studentId;
    if (record.student) {
        return `${record.student.grade}-${record.student.class}-${record.student.number}`;
    }
    const g = record.grade || '';
    const c = record.class || '';
    const n = record.number || record.studentNumber || '';
    return `${g}-${c}-${n}`;
}

function gtGetStudentName(record) {
    if (record.studentName) return record.studentName;
    if (record.student && record.student.name) return record.student.name;
    if (record.name) return record.name;
    return '이름 없음';
}

function gtGetStudentGrade(record) {
    if (record.grade) return parseInt(record.grade);
    if (record.student && record.student.grade) return parseInt(record.student.grade);
    return 0;
}

function gtGetStudentClass(record) {
    if (record.class) return parseInt(record.class);
    if (record.student && record.student.class) return parseInt(record.student.class);
    return 0;
}

// 교사 모드 전용: 로드된 모든 데이터셋을 교사 본인 학급(학년+반)으로 필터링.
// 관리자 모드는 학교 전체를 그대로 유지(미적용). 학년/반 정보가 없으면 필터 불가 → 기존 학교 범위로 폴백.
// 데이터 계층에서 한 번만 거르면 모든 서브탭/차트/내보내기가 자동으로 학급 단위가 된다.
function gtApplyTeacherClassScope() {
    if (TeacherDashboard.isAdminMode) return;
    const info = TeacherDashboard.teacherInfo || {};
    const tg = parseInt(info.grade);
    const tc = parseInt(info.class);
    if (!tg || !tc) return; // 학급 정보 없음 → 기존 학교 범위 유지

    const state = window.GrowthTrendModule.state;
    const inClass = (rec) => gtGetStudentGrade(rec) === tg && gtGetStudentClass(rec) === tc;

    state.studentData      = (state.studentData || []).filter(inClass);
    state.emotionData      = (state.emotionData || []).filter(inClass);
    state.sctTests         = (state.sctTests || []).filter(inClass);
    state.htpTests         = (state.htpTests || []).filter(inClass);
    state.pitrTests        = (state.pitrTests || []).filter(inClass);
    state.kfdTests         = (state.kfdTests || []).filter(inClass);
    state.worryData        = (state.worryData || []).filter(inClass);
    state.personalityTests = (state.personalityTests || []).filter(inClass);
    state.relationshipData = (state.relationshipData || []).filter(inClass);
}

function gtDestroyAllCharts() {
    const charts = window.GrowthTrendModule.charts;
    Object.keys(charts).forEach(key => {
        if (charts[key]) {
            charts[key].destroy();
            charts[key] = null;
        }
    });
}

function gtFormatMonth(monthStr) {
    const [y, m] = monthStr.split('-');
    return `${y}년 ${parseInt(m)}월`;
}

function gtClassifyEmotion(emotion) {
    // 카탈로그 단일 출처에 위임(확장·신규 감정도 정확히 분류). 미로딩 시 하드코딩 폴백.
    if (window.MaumData && typeof window.MaumData.emotionCategoryOf === 'function') {
        return window.MaumData.emotionCategoryOf(emotion);
    }
    if (GT_POSITIVE_EMOTIONS.includes(emotion)) return 'positive';
    if (GT_NEGATIVE_EMOTIONS.includes(emotion)) return 'negative';
    return 'neutral';
}

// =================================================================
// Sub-Tab A: 전체 분석 (학교 전체)
// =================================================================

function gtRenderSchoolWide() {
    const subContent = document.getElementById('gt-sub-content');
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();

    if (state.emotionData.length === 0 && state.studentData.length === 0) {
        subContent.innerHTML = `
            <div class="growth-trend-empty">
                <div class="empty-icon">📊</div>
                <h3>분석할 데이터가 없습니다</h3>
                <p>선택한 학교와 기간에 해당하는 데이터가 없습니다.</p>
            </div>`;
        return;
    }

    subContent.innerHTML = `
        <div class="growth-trend-grid">
            <!-- 1. 위험도 유형별 학생 수 변화 -->
            <div class="growth-trend-chart-card full-width">
                <div class="chart-title-row">
                    <h4 class="chart-title">📊 위험도 유형별 학생 수 변화</h4>
                    <div class="risk-dist-toggle">
                        <button id="gt-risk-dist-pct-btn" class="toggle-btn active" onclick="gtSetRiskDistMode('percent')">%</button>
                        <button id="gt-risk-dist-cnt-btn" class="toggle-btn" onclick="gtSetRiskDistMode('count')">명수</button>
                    </div>
                </div>
                <div class="chart-canvas-wrapper"><canvas id="gt-risk-dist-chart"></canvas></div>
            </div>

            <!-- 2. 감정 긍정/부정 비율 추이 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">😊 감정 긍정/부정 비율 추이</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-emotion-ratio-chart"></canvas></div>
            </div>

            <!-- 3. 감정 강도 평균 변화 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">💪 감정 강도 평균 변화</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-intensity-chart"></canvas></div>
            </div>

            <!-- 4. 검사 참여율 변화 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">📝 검사 참여율 변화</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-participation-chart"></canvas></div>
            </div>

            <!-- 5. 고민 망원경 사용량 변화 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">🔭 고민 망원경 사용량 변화</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-worry-chart"></canvas></div>
            </div>

            <!-- 6. 교우관계 고립 위험 학생 수 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">🤝 교우관계 고립 위험 학생 수</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-isolation-chart"></canvas></div>
            </div>

            <!-- 7. 부정 감정 주요 원인 분포 변화 -->
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">📌 부정 감정 주요 원인 분포</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-neg-cause-chart"></canvas></div>
            </div>
        </div>

        <!-- AI 학교 총평 -->
        <div class="growth-trend-ai-card" id="gt-ai-school-summary">
            <h4 class="ai-title">🤖 AI 학교 성장 총평</h4>
            <div class="ai-content" id="gt-ai-school-content">
                <button class="ai-generate-btn" onclick="gtGenerateSchoolAISummary()">
                    <i class='bx bx-magic-wand'></i> AI 총평 생성하기
                </button>
            </div>
        </div>
    `;

    // 차트 렌더링
    setTimeout(() => {
        gtDrawRiskDistChart(months);
        gtDrawEmotionRatioChart(months);
        gtDrawIntensityChart(months);
        gtDrawParticipationChart(months);
        gtDrawWorryChart(months);
        gtDrawIsolationChart(months);
        gtDrawNegCauseChart(months);
    }, 100);
}

// ----- 전체 분석 차트 함수들 -----

function gtDrawRiskDistChart(months) {
    const ctx = document.getElementById('gt-risk-dist-chart');
    if (!ctx) return;

    const mode = window.GrowthTrendModule.riskDistMode || 'percent';
    const raw = gtCalcMonthlyRiskDistribution(months);

    // 퍼센트 변환: 월별 합계 대비 비율(소수점 1자리)
    function toPercent(key) {
        return raw[key].map((v, i) => {
            const total = ['excellent','good','normal','attention','danger'].reduce((s, k) => s + (raw[k][i] || 0), 0);
            return total ? Math.round(v / total * 1000) / 10 : 0;
        });
    }

    const isPercent = mode === 'percent';
    const mkData = (key) => isPercent ? toPercent(key) : raw[key];
    const yLabel = isPercent ? '%' : '학생 수';

    const allValues = ['excellent','good','normal','attention','danger'].flatMap(k => mkData(k));
    const dataMax = allValues.length ? Math.max(...allValues) : 0;
    const yMax = isPercent ? Math.min(100, Math.ceil(dataMax + 5)) : Math.ceil(dataMax + 1);

    const datasets = [
        { label: '매우 건강함', data: mkData('excellent'), borderColor: '#00BCD4', backgroundColor: 'rgba(0,188,212,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
        { label: '건강함',     data: mkData('good'),      borderColor: '#8BC34A', backgroundColor: 'rgba(139,195,74,0.1)',  fill: false, tension: 0.3, pointRadius: 4 },
        { label: '성장중',     data: mkData('normal'),    borderColor: '#F9A825', backgroundColor: 'rgba(249,168,37,0.1)',  fill: false, tension: 0.3, pointRadius: 4 },
        { label: '관심 필요',  data: mkData('attention'), borderColor: '#F57C00', backgroundColor: 'rgba(245,124,0,0.1)',   fill: false, tension: 0.3, pointRadius: 4 },
        { label: '집중 지원',  data: mkData('danger'),    borderColor: '#F44336', backgroundColor: 'rgba(244,67,54,0.1)',   fill: false, tension: 0.3, pointRadius: 4 },
    ];

    const chart = new Chart(ctx, {
        type: 'line',
        data: { labels: months.map(gtFormatMonth), datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.y}${isPercent ? '%' : '명'}` }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: yMax,
                    title: { display: true, text: yLabel },
                    ticks: { stepSize: isPercent ? 10 : 1, callback: (v) => isPercent ? v + '%' : v }
                }
            }
        }
    });
    window.GrowthTrendModule.charts.riskDist = chart;
    window.GrowthTrendModule._riskDistMonths = months;
}

function gtSetRiskDistMode(mode) {
    window.GrowthTrendModule.riskDistMode = mode;
    // 버튼 활성 표시
    const pctBtn = document.getElementById('gt-risk-dist-pct-btn');
    const cntBtn = document.getElementById('gt-risk-dist-cnt-btn');
    if (pctBtn) pctBtn.classList.toggle('active', mode === 'percent');
    if (cntBtn) cntBtn.classList.toggle('active', mode === 'count');
    // 차트 재렌더
    const prev = window.GrowthTrendModule.charts.riskDist;
    if (prev) prev.destroy();
    const months = window.GrowthTrendModule._riskDistMonths;
    if (months) gtDrawRiskDistChart(months);
}

function gtCalcMonthlyRiskDistribution(months) {
    const state = window.GrowthTrendModule.state;
    const result = { excellent: [], good: [], normal: [], attention: [], danger: [] };

    months.forEach(month => {
        // 해당 월의 감정 데이터로 학생별 긍정률 계산 후 위험도 추정
        const monthEmotions = state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month);
        const studentMap = {};
        monthEmotions.forEach(e => {
            const key = gtGetStudentKey(e);
            if (!studentMap[key]) studentMap[key] = { positive: 0, negative: 0, total: 0 };
            studentMap[key].total++;
            if (gtClassifyEmotion(e.emotion) === 'positive') studentMap[key].positive++;
            if (gtClassifyEmotion(e.emotion) === 'negative') studentMap[key].negative++;
        });

        let counts = { excellent: 0, good: 0, normal: 0, attention: 0, danger: 0 };
        Object.values(studentMap).forEach(s => {
            if (s.total === 0) return;
            const posRate = s.positive / s.total;
            const negRate = s.negative / s.total;
            // 긍정률 기반 위험도 추정
            if (posRate >= 0.7) counts.excellent++;
            else if (posRate >= 0.5) counts.good++;
            else if (posRate >= 0.3) counts.normal++;
            else if (negRate >= 0.5) counts.danger++;
            else counts.attention++;
        });

        result.excellent.push(counts.excellent);
        result.good.push(counts.good);
        result.normal.push(counts.normal);
        result.attention.push(counts.attention);
        result.danger.push(counts.danger);
    });

    return result;
}

function gtDrawEmotionRatioChart(months) {
    const ctx = document.getElementById('gt-emotion-ratio-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const posRates = [], negRates = [];

    months.forEach(month => {
        const monthEmotions = state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month);
        const total = monthEmotions.length || 1;
        const pos = monthEmotions.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        const neg = monthEmotions.filter(e => gtClassifyEmotion(e.emotion) === 'negative').length;
        posRates.push(Math.round(pos / total * 100));
        negRates.push(Math.round(neg / total * 100));
    });

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [
                { label: '긍정 비율(%)', data: posRates, borderColor: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.3 },
                { label: '부정 비율(%)', data: negRates, borderColor: '#F44336', backgroundColor: 'rgba(244,67,54,0.1)', fill: true, tension: 0.3 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
            scales: { y: { min: 0, max: 100, title: { display: true, text: '%' } } }
        }
    });
    window.GrowthTrendModule.charts.emotionRatio = chart;
}

function gtDrawIntensityChart(months) {
    const ctx = document.getElementById('gt-intensity-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const avgIntensities = [];

    months.forEach(month => {
        const monthEmotions = state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month);
        if (monthEmotions.length === 0) { avgIntensities.push(null); return; }
        const sum = monthEmotions.reduce((acc, e) => acc + (parseInt(e.intensity) || 3), 0);
        avgIntensities.push(Math.round(sum / monthEmotions.length * 10) / 10);
    });

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [{
                label: '평균 감정 강도',
                data: avgIntensities,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102,126,234,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { min: 1, max: 5, title: { display: true, text: '강도' } } }
        }
    });
    window.GrowthTrendModule.charts.intensity = chart;
}

function gtDrawParticipationChart(months) {
    const ctx = document.getElementById('gt-participation-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const totalStudents = state.studentData.length || 1;
    const emotionPart = [], sctPart = [], htpPart = [];

    months.forEach(month => {
        const eStudents = new Set(state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month).map(gtGetStudentKey));
        emotionPart.push(Math.round(eStudents.size / totalStudents * 100));

        const sStudents = new Set(state.sctTests.filter(t => {
            const d = t.date || t.createdAt;
            return gtGetMonthFromDate(d) === month;
        }).map(gtGetStudentKey));
        sctPart.push(Math.round(sStudents.size / totalStudents * 100));

        const hStudents = new Set(state.htpTests.filter(t => {
            const d = t.date || t.createdAt;
            return gtGetMonthFromDate(d) === month;
        }).map(gtGetStudentKey));
        htpPart.push(Math.round(hStudents.size / totalStudents * 100));
    });

    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [
                { label: '감정 기록', data: emotionPart, backgroundColor: '#667eea' },
                { label: 'SCT', data: sctPart, backgroundColor: '#F9A825' },
                { label: 'HTP', data: htpPart, backgroundColor: '#8BC34A' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
            scales: { y: { min: 0, max: 100, title: { display: true, text: '참여율(%)' } } }
        }
    });
    window.GrowthTrendModule.charts.participation = chart;
}

function gtDrawWorryChart(months) {
    const ctx = document.getElementById('gt-worry-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const counts = months.map(month => {
        return state.worryData.filter(w => {
            let d = w.createdAt;
            if (d && d.toDate) d = d.toDate();
            if (d instanceof Date) {
                return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month;
            }
            return gtGetMonthFromDate(w.date || w.createdAt) === month;
        }).length;
    });

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [{
                label: '고민 작성 수',
                data: counts,
                borderColor: '#F57C00',
                backgroundColor: 'rgba(245,124,0,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, title: { display: true, text: '건수' } } }
        }
    });
    window.GrowthTrendModule.charts.worry = chart;
}

function gtDrawIsolationChart(months) {
    const ctx = document.getElementById('gt-isolation-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    // 교우관계 데이터에서 월별 고립 학생 수 계산
    const isolationCounts = months.map(month => {
        const monthRel = state.relationshipData.filter(r => r.month === month);
        if (monthRel.length === 0) return null;

        // 상호 선택 계산: 선택받은 횟수가 0인 학생
        const receivedCounts = {};
        monthRel.forEach(r => {
            const answers = r.answers || {};
            Object.values(answers).forEach(selections => {
                if (Array.isArray(selections)) {
                    selections.forEach(sel => {
                        receivedCounts[sel] = (receivedCounts[sel] || 0) + 1;
                    });
                }
            });
        });

        const allStudents = new Set(monthRel.map(r => gtGetStudentKey(r)));
        let isolated = 0;
        allStudents.forEach(sk => {
            if (!receivedCounts[sk] || receivedCounts[sk] === 0) isolated++;
        });
        return isolated;
    });

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [{
                label: '고립 위험 학생 수',
                data: isolationCounts,
                borderColor: '#dc2626',
                backgroundColor: 'rgba(220,38,38,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, title: { display: true, text: '명' } } }
        }
    });
    window.GrowthTrendModule.charts.isolation = chart;
}

function gtDrawNegCauseChart(months) {
    const ctx = document.getElementById('gt-neg-cause-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const negEmotions = state.emotionData.filter(e => gtClassifyEmotion(e.emotion) === 'negative');

    // 원인별 집계
    const causeCounts = {};
    negEmotions.forEach(e => {
        const cause = e.reason || e.cause || '기타';
        causeCounts[cause] = (causeCounts[cause] || 0) + 1;
    });

    // 상위 8개
    const sorted = Object.entries(causeCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const labels = sorted.map(s => s[0]);
    const data = sorted.map(s => s[1]);

    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: '건수',
                data,
                backgroundColor: ['#F44336','#F57C00','#F9A825','#8BC34A','#00BCD4','#667eea','#9C27B0','#795548']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true } }
        }
    });
    window.GrowthTrendModule.charts.negCause = chart;
}

// ----- AI 학교 총평 -----
async function gtGenerateSchoolAISummary() {
    const contentDiv = document.getElementById('gt-ai-school-content');
    if (!contentDiv) return;

    contentDiv.innerHTML = `
        <div class="ai-loading">
            <div class="spinner-small"></div>
            AI 학교 총평을 생성하고 있습니다...
        </div>`;

    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();

    // 통계 데이터 요약 생성
    const statsText = gtBuildSchoolStatsText(months);

    const prompt = `
당신은 초등학교 학생 심리 상담 전문가입니다.
아래는 "${state.selectedSchool}"의 ${gtFormatMonth(state.startMonth)}부터 ${gtFormatMonth(state.endMonth)}까지의 학생 심리 변화 통계입니다.

${statsText}

위 데이터를 바탕으로 다음 내용을 포함한 학교 성장 총평을 작성해주세요:
1. 전체적인 심리 건강 변화 추이 요약
2. 긍정적 변화 포인트
3. 주의가 필요한 부분
4. 교육적 제언 (2-3가지)

한국어로 작성하고, 전문적이면서도 이해하기 쉬운 어조로 써주세요. 800자 이내로 작성해주세요.
`;

    try {
        const result = await gtCallGeminiAPI(prompt);
        contentDiv.innerHTML = result || '총평을 생성할 수 없습니다.';
    } catch (error) {
        console.error('AI 총평 생성 오류:', error);
        contentDiv.innerHTML = `
            <p style="color:#dc2626;">AI 총평 생성에 실패했습니다. 다시 시도해주세요.</p>
            <button class="ai-generate-btn" onclick="gtGenerateSchoolAISummary()">
                <i class='bx bx-refresh'></i> 다시 시도
            </button>`;
    }
}
window.gtGenerateSchoolAISummary = gtGenerateSchoolAISummary;

function gtBuildSchoolStatsText(months) {
    const state = window.GrowthTrendModule.state;
    let text = '';

    text += `전체 학생 수: ${state.studentData.length}명\n`;
    text += `분석 기간: ${months.length}개월\n`;
    text += `총 감정 기록: ${state.emotionData.length}건\n\n`;

    text += `[월별 긍정 비율 추이]\n`;
    months.forEach(month => {
        const me = state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month);
        const total = me.length || 1;
        const pos = me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        text += `${gtFormatMonth(month)}: ${Math.round(pos/total*100)}% (${me.length}건)\n`;
    });

    text += `\n[고민 망원경 월별 사용량]\n`;
    months.forEach(month => {
        const wc = state.worryData.filter(w => {
            let d = w.createdAt;
            if (d && d.toDate) d = d.toDate();
            if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month;
            return false;
        }).length;
        text += `${gtFormatMonth(month)}: ${wc}건\n`;
    });

    text += `\n총 SCT 검사: ${state.sctTests.length}건, HTP 검사: ${state.htpTests.length}건\n`;
    text += `교우관계 검사: ${state.relationshipData.length}건\n`;

    return text;
}

// =================================================================
// Sub-Tab B: 학년별 분석
// =================================================================

function gtRenderByGrade() {
    const subContent = document.getElementById('gt-sub-content');
    const state = window.GrowthTrendModule.state;

    // 학년 목록 추출
    const grades = [...new Set(state.studentData.map(s => parseInt(s.grade)).filter(g => g >= 3 && g <= 6))].sort();
    if (grades.length === 0) {
        subContent.innerHTML = `
            <div class="growth-trend-empty">
                <div class="empty-icon">📊</div>
                <h3>학년 데이터가 없습니다</h3>
            </div>`;
        return;
    }

    const selectedGrade = state._selectedGrade || grades[0];
    state._selectedGrade = selectedGrade;

    subContent.innerHTML = `
        <!-- 학년 선택 -->
        <div class="grade-selector-bar">
            ${grades.map(g => `
                <button class="grade-btn ${g === selectedGrade ? 'active' : ''}" onclick="gtSelectGrade(${g})">
                    ${g}학년
                </button>
            `).join('')}
        </div>

        <div class="growth-trend-grid">
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">📊 위험도 점수 평균 변화</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-risk-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">😊 감정 긍정/부정 비율 추이</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-emotion-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">🌈 감정 다양성 지수</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-diversity-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">📌 부정 감정 원인 분포</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-negcause-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">🤝 교우관계 호혜성 비율</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-reciprocity-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card">
                <h4 class="chart-title">🔭 고민 망원경 사용 빈도</h4>
                <div class="chart-canvas-wrapper"><canvas id="gt-grade-worry-chart"></canvas></div>
            </div>
            <div class="growth-trend-chart-card full-width">
                <h4 class="chart-title">🧪 Big Five / SCT / HTP 검사 비교</h4>
                <div id="gt-grade-test-compare"></div>
            </div>
        </div>

        <!-- AI 학년 총평 -->
        <div class="growth-trend-ai-card" id="gt-ai-grade-summary">
            <h4 class="ai-title">🤖 AI ${selectedGrade}학년 성장 총평</h4>
            <div class="ai-content" id="gt-ai-grade-content">
                <button class="ai-generate-btn" onclick="gtGenerateGradeAISummary(${selectedGrade})">
                    <i class='bx bx-magic-wand'></i> AI 총평 생성하기
                </button>
            </div>
        </div>
    `;

    setTimeout(() => gtDrawGradeCharts(selectedGrade), 100);
}

function gtSelectGrade(grade) {
    window.GrowthTrendModule.state._selectedGrade = grade;
    gtDestroyAllCharts();
    gtRenderByGrade();
}
window.gtSelectGrade = gtSelectGrade;

function gtDrawGradeCharts(grade) {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();

    // 해당 학년 데이터 필터
    const gradeEmotions = state.emotionData.filter(e => gtGetStudentGrade(e) === grade);
    const gradeStudents = state.studentData.filter(s => parseInt(s.grade) === grade);
    const gradeWorries = state.worryData.filter(w => parseInt(w.grade) === grade);
    const gradeRelations = state.relationshipData.filter(r => parseInt(r.grade) === grade);

    // 1. 위험도 점수 평균 변화
    const riskAvgs = months.map(month => {
        const me = gradeEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
        const studentMap = {};
        me.forEach(e => {
            const key = gtGetStudentKey(e);
            if (!studentMap[key]) studentMap[key] = { pos: 0, total: 0 };
            studentMap[key].total++;
            if (gtClassifyEmotion(e.emotion) === 'positive') studentMap[key].pos++;
        });
        const scores = Object.values(studentMap).map(s => Math.round(s.pos / s.total * 10));
        if (scores.length === 0) return null;
        return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10;
    });

    const ctx1 = document.getElementById('gt-grade-risk-chart');
    if (ctx1) {
        window.GrowthTrendModule.charts.gradeRisk = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: months.map(gtFormatMonth),
                datasets: [{ label: '위험도 평균 점수', data: riskAvgs, borderColor: '#667eea', tension: 0.3, pointRadius: 5, fill: false }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 10 } }, plugins: { legend: { display: false } } }
        });
    }

    // 2. 감정 긍정/부정 비율
    const ctx2 = document.getElementById('gt-grade-emotion-chart');
    if (ctx2) {
        const posR = [], negR = [];
        months.forEach(month => {
            const me = gradeEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
            const t = me.length || 1;
            posR.push(Math.round(me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length / t * 100));
            negR.push(Math.round(me.filter(e => gtClassifyEmotion(e.emotion) === 'negative').length / t * 100));
        });
        window.GrowthTrendModule.charts.gradeEmotion = new Chart(ctx2, {
            type: 'line',
            data: {
                labels: months.map(gtFormatMonth),
                datasets: [
                    { label: '긍정(%)', data: posR, borderColor: '#4CAF50', fill: false, tension: 0.3 },
                    { label: '부정(%)', data: negR, borderColor: '#F44336', fill: false, tension: 0.3 }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { position: 'bottom' } } }
        });
    }

    // 3. 감정 다양성 지수 (Shannon diversity)
    const ctx3 = document.getElementById('gt-grade-diversity-chart');
    if (ctx3) {
        const diversities = months.map(month => {
            const me = gradeEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
            if (me.length === 0) return null;
            const counts = {};
            me.forEach(e => { counts[e.emotion] = (counts[e.emotion] || 0) + 1; });
            const total = me.length;
            let H = 0;
            Object.values(counts).forEach(c => {
                const p = c / total;
                if (p > 0) H -= p * Math.log2(p);
            });
            return Math.round(H * 100) / 100;
        });
        window.GrowthTrendModule.charts.gradeDiversity = new Chart(ctx3, {
            type: 'line',
            data: {
                labels: months.map(gtFormatMonth),
                datasets: [{ label: '다양성 지수', data: diversities, borderColor: '#9C27B0', tension: 0.3, pointRadius: 5, fill: false }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
        });
    }

    // 4. 부정 감정 원인 분포
    const ctx4 = document.getElementById('gt-grade-negcause-chart');
    if (ctx4) {
        const negE = gradeEmotions.filter(e => gtClassifyEmotion(e.emotion) === 'negative');
        const cc = {};
        negE.forEach(e => { const c = e.reason || '기타'; cc[c] = (cc[c] || 0) + 1; });
        const sorted = Object.entries(cc).sort((a, b) => b[1] - a[1]).slice(0, 6);
        window.GrowthTrendModule.charts.gradeNegCause = new Chart(ctx4, {
            type: 'doughnut',
            data: {
                labels: sorted.map(s => s[0]),
                datasets: [{ data: sorted.map(s => s[1]), backgroundColor: ['#F44336','#F57C00','#F9A825','#8BC34A','#00BCD4','#667eea'] }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
        });
    }

    // 5. 교우관계 호혜성
    const ctx5 = document.getElementById('gt-grade-reciprocity-chart');
    if (ctx5) {
        const reciprocity = months.map(month => {
            const mr = gradeRelations.filter(r => r.month === month);
            if (mr.length < 2) return null;
            // 호혜성 계산
            let totalPairs = 0, mutualPairs = 0;
            const allSelections = {};
            mr.forEach(r => {
                const key = gtGetStudentKey(r);
                const ans = r.answers || {};
                const selected = new Set();
                Object.values(ans).forEach(arr => { if (Array.isArray(arr)) arr.forEach(s => selected.add(s)); });
                allSelections[key] = selected;
            });
            Object.entries(allSelections).forEach(([k, sel]) => {
                sel.forEach(target => {
                    totalPairs++;
                    if (allSelections[target] && allSelections[target].has(k)) mutualPairs++;
                });
            });
            return totalPairs > 0 ? Math.round(mutualPairs / totalPairs * 100) : null;
        });
        window.GrowthTrendModule.charts.gradeReciprocity = new Chart(ctx5, {
            type: 'line',
            data: {
                labels: months.map(gtFormatMonth),
                datasets: [{ label: '호혜성(%)', data: reciprocity, borderColor: '#00BCD4', tension: 0.3, pointRadius: 5, fill: false }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }
        });
    }

    // 6. 고민 망원경 사용 빈도
    const ctx6 = document.getElementById('gt-grade-worry-chart');
    if (ctx6) {
        const worryCounts = months.map(month => {
            return gradeWorries.filter(w => {
                let d = w.createdAt;
                if (d && d.toDate) d = d.toDate();
                if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month;
                return false;
            }).length;
        });
        window.GrowthTrendModule.charts.gradeWorry = new Chart(ctx6, {
            type: 'bar',
            data: {
                labels: months.map(gtFormatMonth),
                datasets: [{ label: '고민 수', data: worryCounts, backgroundColor: '#F57C00' }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } }, plugins: { legend: { display: false } } }
        });
    }

    // 7. Big Five / SCT / HTP 비교
    gtRenderTestComparison(grade);
}

function gtRenderTestComparison(grade) {
    const container = document.getElementById('gt-grade-test-compare');
    if (!container) return;

    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();

    // 해당 학년의 SCT, HTP 검사가 있는 달 확인
    const gradeSct = state.sctTests.filter(t => {
        const g = t.student ? parseInt(t.student.grade) : parseInt(t.grade);
        return g === grade;
    });
    const gradeHtp = state.htpTests.filter(t => {
        const g = t.student ? parseInt(t.student.grade) : parseInt(t.grade);
        return g === grade;
    });

    // 검사 달 추출
    const sctMonths = [...new Set(gradeSct.map(t => gtGetMonthFromDate(t.date || t.createdAt)).filter(Boolean))].sort();
    const htpMonths = [...new Set(gradeHtp.map(t => gtGetMonthFromDate(t.date || t.createdAt)).filter(Boolean))].sort();

    let html = '<div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">';

    // SCT 비교
    if (sctMonths.length >= 2) {
        html += `
            <div style="background:#f8f9fa; padding:16px; border-radius:10px;">
                <h5 style="margin:0 0 8px; color:#555;">📝 SCT (문장완성검사)</h5>
                <p style="font-size:0.85rem; color:#888;">검사 실시: ${sctMonths.map(gtFormatMonth).join(', ')}</p>
                <p style="font-size:0.9rem;">첫 검사: ${gradeSct.length > 0 ? gtFormatMonth(sctMonths[0]) : '-'}</p>
                <p style="font-size:0.9rem;">마지막 검사: ${gtFormatMonth(sctMonths[sctMonths.length - 1])}</p>
                <p style="font-size:0.85rem; color:#667eea;">응시 학생: ${gradeSct.length}명</p>
            </div>`;
    } else {
        html += `
            <div style="background:#f8f9fa; padding:16px; border-radius:10px;">
                <h5 style="margin:0 0 8px; color:#555;">📝 SCT (문장완성검사)</h5>
                <p style="font-size:0.85rem; color:#999;">비교를 위한 충분한 검사 데이터가 없습니다 (최소 2회 필요)</p>
            </div>`;
    }

    // HTP 비교
    if (htpMonths.length >= 2) {
        html += `
            <div style="background:#f8f9fa; padding:16px; border-radius:10px;">
                <h5 style="margin:0 0 8px; color:#555;">🎨 HTP (그림검사)</h5>
                <p style="font-size:0.85rem; color:#888;">검사 실시: ${htpMonths.map(gtFormatMonth).join(', ')}</p>
                <p style="font-size:0.9rem;">첫 검사: ${gtFormatMonth(htpMonths[0])}</p>
                <p style="font-size:0.9rem;">마지막 검사: ${gtFormatMonth(htpMonths[htpMonths.length - 1])}</p>
                <p style="font-size:0.85rem; color:#667eea;">응시 학생: ${gradeHtp.length}명</p>
            </div>`;
    } else {
        html += `
            <div style="background:#f8f9fa; padding:16px; border-radius:10px;">
                <h5 style="margin:0 0 8px; color:#555;">🎨 HTP (그림검사)</h5>
                <p style="font-size:0.85rem; color:#999;">비교를 위한 충분한 검사 데이터가 없습니다 (최소 2회 필요)</p>
            </div>`;
    }

    // Big Five
    const gradePersonality = state.personalityTests.filter(t => {
        const g = t.student ? parseInt(t.student.grade) : parseInt(t.grade);
        return g === grade;
    });
    const persMonths = [...new Set(gradePersonality.map(t => gtGetMonthFromDate(t.createdAt || t.date)).filter(Boolean))].sort();

    if (persMonths.length >= 2 && gradePersonality.length > 0) {
        html += `
            <div style="background:#f8f9fa; padding:16px; border-radius:10px; grid-column: 1 / -1;">
                <h5 style="margin:0 0 8px; color:#555;">🔍 Big Five (성격검사)</h5>
                <p style="font-size:0.85rem; color:#888;">검사 실시: ${persMonths.map(gtFormatMonth).join(', ')}</p>
                <p style="font-size:0.85rem; color:#667eea;">응시 학생: ${gradePersonality.length}명</p>
            </div>`;
    }

    html += '</div>';
    container.innerHTML = html;
}

// AI 학년 총평
async function gtGenerateGradeAISummary(grade) {
    const contentDiv = document.getElementById('gt-ai-grade-content');
    if (!contentDiv) return;

    contentDiv.innerHTML = `
        <div class="ai-loading">
            <div class="spinner-small"></div>
            AI ${grade}학년 총평을 생성하고 있습니다...
        </div>`;

    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();
    const gradeEmotions = state.emotionData.filter(e => gtGetStudentGrade(e) === grade);

    let statsText = `${grade}학년 분석 데이터:\n`;
    statsText += `학생 수: ${state.studentData.filter(s => parseInt(s.grade) === grade).length}명\n\n`;

    statsText += `[월별 긍정 비율]\n`;
    months.forEach(month => {
        const me = gradeEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
        const t = me.length || 1;
        const p = me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        statsText += `${gtFormatMonth(month)}: ${Math.round(p/t*100)}% (${me.length}건)\n`;
    });

    const prompt = `
당신은 초등학교 학생 심리 상담 전문가입니다.
아래는 ${grade}학년 학생들의 ${gtFormatMonth(state.startMonth)}~${gtFormatMonth(state.endMonth)} 기간 심리 변화 데이터입니다.

${statsText}

위 데이터를 바탕으로 ${grade}학년 성장 총평을 작성해주세요:
1. 해당 학년의 발달 특성을 고려한 전체 변화 추이
2. 긍정적 변화와 주의 필요 사항
3. ${grade}학년에 맞는 교육적 제언 (2-3가지)

한국어로 작성하고, 600자 이내로 작성해주세요.
`;

    try {
        const result = await gtCallGeminiAPI(prompt);
        contentDiv.innerHTML = result || '총평을 생성할 수 없습니다.';
    } catch (error) {
        contentDiv.innerHTML = `
            <p style="color:#dc2626;">AI 총평 생성에 실패했습니다.</p>
            <button class="ai-generate-btn" onclick="gtGenerateGradeAISummary(${grade})">다시 시도</button>`;
    }
}
window.gtGenerateGradeAISummary = gtGenerateGradeAISummary;

// =================================================================
// Sub-Tab C: 학생 변화 추적
// =================================================================

function gtRenderStudentTracking() {
    const subContent = document.getElementById('gt-sub-content');
    const state = window.GrowthTrendModule.state;

    // 주목할 학생 감지
    gtDetectNotableStudents();

    const view = state.trackingView;
    const students = view === 'positive' ? state.notableStudents.positive : state.notableStudents.negative;

    subContent.innerHTML = `
        <div class="student-tracking-header">
            <div class="change-type-toggle">
                <button class="toggle-btn ${view === 'positive' ? 'active-positive' : ''}" onclick="gtToggleTrackingView('positive')">
                    🌱 긍정 변화 (${state.notableStudents.positive.length}명)
                </button>
                <button class="toggle-btn ${view === 'negative' ? 'active-negative' : ''}" onclick="gtToggleTrackingView('negative')">
                    ⚠️ 부정 변화 (${state.notableStudents.negative.length}명)
                </button>
            </div>
            <button class="sensitivity-btn" onclick="gtShowSensitivitySettings()">
                <i class='bx bx-cog'></i> 감지 기준 설정
            </button>
        </div>

        ${students.length > 0 ? `
            <div class="student-change-cards">
                ${students.map((s, idx) => gtRenderStudentCard(s, view, idx)).join('')}
            </div>
        ` : `
            <div class="no-students-message">
                <div class="icon">${view === 'positive' ? '🌱' : '⚠️'}</div>
                <h4>${view === 'positive' ? '감지된 긍정 변화 학생이 없습니다' : '감지된 부정 변화 학생이 없습니다'}</h4>
                <p>감지 기준을 조정하거나 분석 기간을 변경해보세요.</p>
            </div>
        `}
    `;
}

function gtToggleTrackingView(view) {
    window.GrowthTrendModule.state.trackingView = view;
    gtRenderStudentTracking();
}
window.gtToggleTrackingView = gtToggleTrackingView;

function gtRenderStudentCard(student, type, idx) {
    const changeClass = type === 'positive' ? 'positive-change' : 'negative-change';
    const tags = student.indicators.map(ind => {
        const tagClass = type === 'positive' ? 'positive' : 'negative';
        return `<span class="change-tag ${tagClass}">${ind}</span>`;
    }).join('');

    return `
        <div class="student-change-card ${changeClass}" onclick="gtShowStudentModal('${type}', ${idx})">
            <div class="card-header">
                <span class="student-name">${student.name}</span>
                <span class="student-info">${student.grade}학년 ${student.classNum}반</span>
            </div>
            <div class="change-tags">${tags}</div>
            <div class="change-summary">${student.summary}</div>
        </div>
    `;
}

// ----- 드라마틱 변화 감지 알고리즘 -----

function gtDetectNotableStudents() {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();
    if (months.length < 2) {
        state.notableStudents = { positive: [], negative: [] };
        return;
    }

    const sensitivity = state.sensitivity;
    const firstMonth = months[0];
    const lastMonth = months[months.length - 1];

    // 전체 학생별 데이터 집계
    const studentStats = {};

    // 감정 데이터 집계
    state.emotionData.forEach(e => {
        const key = gtGetStudentKey(e);
        if (!studentStats[key]) {
            studentStats[key] = {
                key,
                name: gtGetStudentName(e),
                grade: gtGetStudentGrade(e),
                classNum: gtGetStudentClass(e),
                emotions: { first: { pos: 0, neg: 0, total: 0, intensitySum: 0, types: {} }, last: { pos: 0, neg: 0, total: 0, intensitySum: 0, types: {} } },
                worryCount: { first: 0, last: 0 },
                indicators: [],
                changes: {}
            };
        }
        const month = gtGetMonthFromDate(e.date);
        const half = (month <= months[Math.floor(months.length / 2) - 1]) ? 'first' : 'last';
        const s = studentStats[key].emotions[half];
        s.total++;
        s.intensitySum += (parseInt(e.intensity) || 3);
        s.types[e.emotion] = (s.types[e.emotion] || 0) + 1;
        if (gtClassifyEmotion(e.emotion) === 'positive') s.pos++;
        if (gtClassifyEmotion(e.emotion) === 'negative') s.neg++;
    });

    // 고민 데이터 집계
    state.worryData.forEach(w => {
        let wMonth = '';
        let d = w.createdAt;
        if (d && d.toDate) d = d.toDate();
        if (d instanceof Date) wMonth = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;

        // 학생 식별
        const key = `${w.grade}-${w.class}-${w.studentNumber || w.number || ''}`;
        if (studentStats[key]) {
            const half = (wMonth <= months[Math.floor(months.length / 2) - 1]) ? 'first' : 'last';
            studentStats[key].worryCount[half]++;
        }
    });

    // 전체 학생 평균 변화량 계산 (상대값 기준용)
    const allChanges = { posRatio: [], intensity: [], diversity: [] };

    Object.values(studentStats).forEach(s => {
        const e = s.emotions;
        if (e.first.total < 3 || e.last.total < 3) return; // 최소 3건 이상

        const firstPosRate = e.first.pos / e.first.total * 100;
        const lastPosRate = e.last.pos / e.last.total * 100;
        const posChange = lastPosRate - firstPosRate;

        const firstIntensity = e.first.intensitySum / e.first.total;
        const lastIntensity = e.last.intensitySum / e.last.total;
        const intensityChange = lastIntensity - firstIntensity;

        const firstDiversity = Object.keys(e.first.types).length;
        const lastDiversity = Object.keys(e.last.types).length;

        s.changes = { posChange, intensityChange, firstPosRate, lastPosRate, firstDiversity, lastDiversity, firstIntensity, lastIntensity };

        allChanges.posRatio.push(Math.abs(posChange));
        allChanges.intensity.push(Math.abs(intensityChange));
    });

    // 평균과 표준편차 계산
    const avgPosChange = allChanges.posRatio.length > 0 ? allChanges.posRatio.reduce((a, b) => a + b, 0) / allChanges.posRatio.length : 10;
    const avgIntChange = allChanges.intensity.length > 0 ? allChanges.intensity.reduce((a, b) => a + b, 0) / allChanges.intensity.length : 0.5;

    // 학생별 주목 여부 판정
    const positiveStudents = [];
    const negativeStudents = [];

    Object.values(studentStats).forEach(s => {
        if (!s.changes.posChange && s.changes.posChange !== 0) return;

        const indicators = [];
        const c = s.changes;

        // 절대값 + 상대값 혼합 기준
        // 1. 감정 긍정 비율 변화
        const absPosMet = Math.abs(c.posChange) >= sensitivity.emotionRatioChange;
        const relPosMet = Math.abs(c.posChange) >= avgPosChange * 1.5;
        if (absPosMet || relPosMet) {
            if (c.posChange > 0) indicators.push(`긍정률 +${Math.round(c.posChange)}%p`);
            else indicators.push(`긍정률 ${Math.round(c.posChange)}%p`);
        }

        // 2. 감정 강도 변화
        const absIntMet = Math.abs(c.intensityChange) >= 1;
        const relIntMet = Math.abs(c.intensityChange) >= avgIntChange * 1.5;
        if (absIntMet || relIntMet) {
            if (c.intensityChange > 0) indicators.push(`강도 +${c.intensityChange.toFixed(1)}`);
            else indicators.push(`강도 ${c.intensityChange.toFixed(1)}`);
        }

        // 3. 감정 다양성 변화
        if (c.firstDiversity > 0) {
            const divChange = (c.lastDiversity - c.firstDiversity) / c.firstDiversity;
            if (Math.abs(divChange) >= 0.5) {
                indicators.push(divChange > 0 ? `다양성 ${Math.round(divChange * 100)}%↑` : `다양성 ${Math.round(Math.abs(divChange) * 100)}%↓`);
            }
        }

        // 4. 고민 망원경 사용 변화
        if (s.worryCount.first === 0 && s.worryCount.last >= 3) {
            indicators.push('고민 작성 급증');
        } else if (s.worryCount.first >= 3 && s.worryCount.last === 0) {
            indicators.push('고민 작성 중단');
        }

        // 최소 감지 지표 수 충족 확인
        if (indicators.length >= sensitivity.minIndicators) {
            const isPositive = c.posChange > 0;
            const summary = `긍정률: ${Math.round(c.firstPosRate)}% → ${Math.round(c.lastPosRate)}%`;

            const entry = {
                ...s,
                indicators,
                summary,
                changeScore: Math.abs(c.posChange) + Math.abs(c.intensityChange) * 10
            };

            if (isPositive) positiveStudents.push(entry);
            else negativeStudents.push(entry);
        }
    });

    // 변화 점수로 정렬
    positiveStudents.sort((a, b) => b.changeScore - a.changeScore);
    negativeStudents.sort((a, b) => b.changeScore - a.changeScore);

    // 상위 N% 제한
    const maxCount = Math.max(1, Math.ceil(Object.keys(studentStats).length * sensitivity.recommendPercent / 100));
    state.notableStudents.positive = positiveStudents.slice(0, maxCount);
    state.notableStudents.negative = negativeStudents.slice(0, maxCount);

    console.log(`✅ 주목 학생 감지 완료 - 긍정:${state.notableStudents.positive.length}명, 부정:${state.notableStudents.negative.length}명`);
}

// ----- 학생 모달 팝업 -----

function gtShowStudentModal(type, idx) {
    const state = window.GrowthTrendModule.state;
    const students = type === 'positive' ? state.notableStudents.positive : state.notableStudents.negative;
    const student = students[idx];
    if (!student) return;

    const c = student.changes;
    const arrow = type === 'positive' ? '→' : '→';

    // AI 한줄 총평 생성용 데이터
    const modalHtml = `
        <div class="gt-modal-overlay" onclick="if(event.target===this)gtCloseModal()">
            <div class="gt-modal">
                <div class="gt-modal-header">
                    <h3>${student.name} (${student.grade}학년 ${student.classNum}반)</h3>
                    <button class="gt-modal-close" onclick="gtCloseModal()">&times;</button>
                </div>
                <div class="gt-modal-body">
                    <div class="modal-metric">
                        <span class="metric-label">😊 감정 긍정률</span>
                        <span class="metric-value">
                            ${Math.round(c.firstPosRate)}%
                            <span class="metric-arrow">${arrow}</span>
                            ${Math.round(c.lastPosRate)}%
                            <span style="color:${c.posChange > 0 ? '#16a34a' : '#dc2626'}; margin-left:8px;">
                                (${c.posChange > 0 ? '+' : ''}${Math.round(c.posChange)}%p)
                            </span>
                        </span>
                    </div>
                    <div class="modal-metric">
                        <span class="metric-label">💪 평균 감정 강도</span>
                        <span class="metric-value">
                            ${c.firstIntensity.toFixed(1)} ${arrow} ${c.lastIntensity.toFixed(1)}
                        </span>
                    </div>
                    <div class="modal-metric">
                        <span class="metric-label">🌈 감정 다양성</span>
                        <span class="metric-value">
                            ${c.firstDiversity}종류 ${arrow} ${c.lastDiversity}종류
                        </span>
                    </div>
                    <div class="modal-metric">
                        <span class="metric-label">🔭 고민 작성</span>
                        <span class="metric-value">
                            ${student.worryCount.first}건 ${arrow} ${student.worryCount.last}건
                        </span>
                    </div>

                    <div class="ai-one-line" id="gt-modal-ai-oneline">
                        <div class="ai-loading" style="justify-content:center;">
                            <div class="spinner-small"></div>
                            AI 분석 중...
                        </div>
                    </div>
                </div>
                <div class="gt-modal-footer">
                    <button class="modal-btn modal-btn-secondary" onclick="gtCloseModal()">닫기</button>
                    <button class="modal-btn modal-btn-primary" onclick="gtShowStudentDetail('${type}', ${idx})">
                        전체 분석 보기 →
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // AI 한줄 총평 생성
    gtGenerateModalAIComment(student);
}
window.gtShowStudentModal = gtShowStudentModal;

async function gtGenerateModalAIComment(student) {
    const aiDiv = document.getElementById('gt-modal-ai-oneline');
    if (!aiDiv) return;

    const c = student.changes;
    const prompt = `
초등학교 ${student.grade}학년 학생의 심리 변화 데이터:
- 감정 긍정률: ${Math.round(c.firstPosRate)}% → ${Math.round(c.lastPosRate)}%
- 감정 강도: ${c.firstIntensity.toFixed(1)} → ${c.lastIntensity.toFixed(1)}
- 감정 다양성: ${c.firstDiversity}종류 → ${c.lastDiversity}종류
- 고민 작성: ${student.worryCount.first}건 → ${student.worryCount.last}건

이 학생의 변화를 1-2문장으로 요약해주세요. 한국어로, 전문적이면서 간결하게.
`;

    try {
        const result = await gtCallGeminiAPI(prompt);
        aiDiv.innerHTML = `🤖 ${result}`;
    } catch (e) {
        aiDiv.innerHTML = '🤖 AI 분석을 생성할 수 없습니다.';
    }
}

function gtCloseModal() {
    const overlay = document.querySelector('.gt-modal-overlay');
    if (overlay) overlay.remove();
}
window.gtCloseModal = gtCloseModal;

// ----- 개별 학생 상세 화면 -----

function gtShowStudentDetail(type, idx) {
    gtCloseModal();

    const state = window.GrowthTrendModule.state;
    const students = type === 'positive' ? state.notableStudents.positive : state.notableStudents.negative;
    const student = students[idx];
    if (!student) return;

    state.selectedDetailStudent = student;
    gtDestroyAllCharts();

    const subContent = document.getElementById('gt-sub-content');
    const months = gtGetMonthList();
    const c = student.changes;

    // 해당 학생의 감정 데이터
    const studentEmotions = state.emotionData.filter(e => gtGetStudentKey(e) === student.key);

    subContent.innerHTML = `
        <div class="student-detail-view">
            <button class="detail-back-btn" onclick="gtBackToTracking()">
                <i class='bx bx-arrow-back'></i> 학생 목록으로
            </button>

            <div class="detail-header-card">
                <h2>${student.name}</h2>
                <div class="detail-info">${student.grade}학년 ${student.classNum}반 | 분석 기간: ${gtFormatMonth(state.startMonth)} ~ ${gtFormatMonth(state.endMonth)}</div>
                <span class="detail-risk-badge" style="background:rgba(255,255,255,0.2);">
                    ${student.indicators.join(' | ')}
                </span>
            </div>

            <div class="growth-trend-grid">
                <!-- 위험도 등급 변화 이력 -->
                <div class="growth-trend-chart-card">
                    <h4 class="chart-title">📊 월별 위험도 추이</h4>
                    <div class="chart-canvas-wrapper"><canvas id="gt-detail-risk-chart"></canvas></div>
                </div>

                <!-- 감정 긍정/부정 타임라인 -->
                <div class="growth-trend-chart-card">
                    <h4 class="chart-title">😊 감정 긍정/부정 추이</h4>
                    <div class="chart-canvas-wrapper"><canvas id="gt-detail-emotion-chart"></canvas></div>
                </div>

                <!-- 감정 기록 히트맵 -->
                <div class="growth-trend-chart-card full-width">
                    <h4 class="chart-title">📅 감정 기록 히트맵</h4>
                    <div id="gt-detail-heatmap" class="emotion-heatmap-container"></div>
                </div>

                <!-- 교우관계 지수 변화 -->
                <div class="growth-trend-chart-card">
                    <h4 class="chart-title">🤝 교우관계 지수 변화</h4>
                    <div class="chart-canvas-wrapper"><canvas id="gt-detail-relation-chart"></canvas></div>
                </div>

                <!-- 고민 망원경 이력 -->
                <div class="growth-trend-chart-card">
                    <h4 class="chart-title">🔭 고민 망원경 사용 이력</h4>
                    <div id="gt-detail-worry-list"></div>
                </div>
            </div>
        </div>
    `;

    setTimeout(() => {
        gtDrawDetailRiskChart(student, months);
        gtDrawDetailEmotionChart(student, months);
        gtDrawDetailHeatmap(student, studentEmotions);
        gtDrawDetailRelationChart(student, months);
        gtRenderDetailWorryList(student);
    }, 100);
}
window.gtShowStudentDetail = gtShowStudentDetail;

function gtBackToTracking() {
    window.GrowthTrendModule.state.selectedDetailStudent = null;
    gtDestroyAllCharts();
    gtRenderStudentTracking();
}
window.gtBackToTracking = gtBackToTracking;

// ----- 학생 상세 차트들 -----

function gtDrawDetailRiskChart(student, months) {
    const ctx = document.getElementById('gt-detail-risk-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const studentEmotions = state.emotionData.filter(e => gtGetStudentKey(e) === student.key);

    const riskScores = months.map(month => {
        const me = studentEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
        if (me.length === 0) return null;
        const pos = me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        return Math.round(pos / me.length * 10);
    });

    window.GrowthTrendModule.charts.detailRisk = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [{
                label: '위험도 점수',
                data: riskScores,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102,126,234,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 6,
                pointBackgroundColor: riskScores.map(s => {
                    if (s === null) return '#ccc';
                    if (s >= 9) return '#00BCD4';
                    if (s >= 7) return '#8BC34A';
                    if (s >= 5) return '#F9A825';
                    if (s >= 3) return '#F57C00';
                    return '#F44336';
                })
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 10, title: { display: true, text: '점수' } } },
            plugins: { legend: { display: false } }
        }
    });
}

function gtDrawDetailEmotionChart(student, months) {
    const ctx = document.getElementById('gt-detail-emotion-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;
    const studentEmotions = state.emotionData.filter(e => gtGetStudentKey(e) === student.key);

    const posRates = [], negRates = [];
    months.forEach(month => {
        const me = studentEmotions.filter(e => gtGetMonthFromDate(e.date) === month);
        if (me.length === 0) { posRates.push(null); negRates.push(null); return; }
        posRates.push(Math.round(me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length / me.length * 100));
        negRates.push(Math.round(me.filter(e => gtClassifyEmotion(e.emotion) === 'negative').length / me.length * 100));
    });

    window.GrowthTrendModule.charts.detailEmotion = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [
                { label: '긍정(%)', data: posRates, borderColor: '#4CAF50', tension: 0.3, fill: false },
                { label: '부정(%)', data: negRates, borderColor: '#F44336', tension: 0.3, fill: false }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 100 } },
            plugins: { legend: { position: 'bottom' } }
        }
    });
}

function gtDrawDetailHeatmap(student, studentEmotions) {
    const container = document.getElementById('gt-detail-heatmap');
    if (!container) return;

    const state = window.GrowthTrendModule.state;
    const [sy, sm] = state.startMonth.split('-').map(Number);
    const [ey, em] = state.endMonth.split('-').map(Number);

    // 날짜별 감정 맵핑
    const dateMap = {};
    studentEmotions.forEach(e => {
        const date = typeof e.date === 'string' ? e.date : '';
        if (date) {
            dateMap[date] = gtClassifyEmotion(e.emotion);
        }
    });

    // 히트맵 셀 생성
    let html = '<div class="emotion-heatmap">';
    let current = new Date(sy, sm - 1, 1);
    const end = new Date(ey, em, 0);

    while (current <= end) {
        const dateStr = `${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}-${String(current.getDate()).padStart(2,'0')}`;
        const type = dateMap[dateStr];
        let color = '#f0f0f0'; // 기록 없음
        if (type === 'positive') color = '#4CAF50';
        else if (type === 'negative') color = '#F44336';
        else if (type === 'neutral') color = '#F9A825';

        html += `<div class="heatmap-cell" style="background:${color}" title="${dateStr}: ${type || '기록없음'}"></div>`;
        current.setDate(current.getDate() + 1);
    }

    html += '</div>';
    html += `
        <div class="heatmap-legend">
            <div class="legend-box" style="background:#f0f0f0"></div> 기록없음
            <div class="legend-box" style="background:#4CAF50"></div> 긍정
            <div class="legend-box" style="background:#F9A825"></div> 중립
            <div class="legend-box" style="background:#F44336"></div> 부정
        </div>`;

    container.innerHTML = html;
}

function gtDrawDetailRelationChart(student, months) {
    const ctx = document.getElementById('gt-detail-relation-chart');
    if (!ctx) return;

    const state = window.GrowthTrendModule.state;

    // 해당 학생이 선택받은 횟수 월별 추적
    const receivedCounts = months.map(month => {
        const mr = state.relationshipData.filter(r => r.month === month);
        if (mr.length === 0) return null;
        let count = 0;
        mr.forEach(r => {
            const ans = r.answers || {};
            Object.values(ans).forEach(arr => {
                if (Array.isArray(arr) && arr.includes(student.key)) count++;
            });
        });
        return count;
    });

    window.GrowthTrendModule.charts.detailRelation = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months.map(gtFormatMonth),
            datasets: [{ label: '선택받은 횟수', data: receivedCounts, backgroundColor: '#00BCD4' }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } },
            plugins: { legend: { display: false } }
        }
    });
}

function gtRenderDetailWorryList(student) {
    const container = document.getElementById('gt-detail-worry-list');
    if (!container) return;

    const state = window.GrowthTrendModule.state;
    const studentWorries = state.worryData.filter(w => {
        const key = `${w.grade}-${w.class}-${w.studentNumber || w.number || ''}`;
        return key === student.key;
    });

    if (studentWorries.length === 0) {
        container.innerHTML = '<p style="color:#999; text-align:center; padding:20px;">고민 작성 기록이 없습니다</p>';
        return;
    }

    let html = '<div style="max-height:250px; overflow-y:auto;">';
    studentWorries.forEach(w => {
        let dateStr = '';
        let d = w.createdAt;
        if (d && d.toDate) d = d.toDate();
        if (d instanceof Date) dateStr = `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;

        html += `
            <div style="padding:10px; border-bottom:1px solid #f0f0f0;">
                <div style="font-size:0.8rem; color:#888;">${dateStr}</div>
                <div style="font-size:0.9rem; color:#333; margin-top:4px;">${w.title || w.content || '(내용없음)'}</div>
            </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

// ----- 감지 기준 설정 모달 -----

function gtShowSensitivitySettings() {
    const s = window.GrowthTrendModule.state.sensitivity;

    const html = `
        <div class="sensitivity-modal" onclick="if(event.target===this)gtCloseSensitivityModal()">
            <div class="modal-content">
                <h3>⚙ 감지 기준 설정</h3>

                <div class="setting-row">
                    <span class="setting-label">추천 학생 비율</span>
                    <div class="setting-control">
                        <input type="range" min="10" max="30" value="${s.recommendPercent}" id="gt-s-percent" oninput="document.getElementById('gt-s-percent-val').textContent=this.value+'%'">
                        <span class="value-display" id="gt-s-percent-val">${s.recommendPercent}%</span>
                    </div>
                </div>

                <div class="setting-row">
                    <span class="setting-label">감정 비율 변화 기준</span>
                    <div class="setting-control">
                        <input type="range" min="10" max="30" value="${s.emotionRatioChange}" id="gt-s-emotion" oninput="document.getElementById('gt-s-emotion-val').textContent=this.value+'%p'">
                        <span class="value-display" id="gt-s-emotion-val">${s.emotionRatioChange}%p</span>
                    </div>
                </div>

                <div class="setting-row">
                    <span class="setting-label">최소 감지 지표 수</span>
                    <div class="setting-control">
                        <input type="range" min="1" max="3" value="${s.minIndicators}" id="gt-s-min" oninput="document.getElementById('gt-s-min-val').textContent=this.value+'개'">
                        <span class="value-display" id="gt-s-min-val">${s.minIndicators}개</span>
                    </div>
                </div>

                <div class="modal-actions">
                    <button class="btn-cancel" onclick="gtCloseSensitivityModal()">취소</button>
                    <button class="btn-apply" onclick="gtApplySensitivity()">적용</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);
}
window.gtShowSensitivitySettings = gtShowSensitivitySettings;

function gtCloseSensitivityModal() {
    const modal = document.querySelector('.sensitivity-modal');
    if (modal) modal.remove();
}
window.gtCloseSensitivityModal = gtCloseSensitivityModal;

function gtApplySensitivity() {
    const s = window.GrowthTrendModule.state.sensitivity;
    s.recommendPercent = parseInt(document.getElementById('gt-s-percent').value);
    s.emotionRatioChange = parseInt(document.getElementById('gt-s-emotion').value);
    s.minIndicators = parseInt(document.getElementById('gt-s-min').value);

    gtCloseSensitivityModal();
    gtRenderStudentTracking();
}
window.gtApplySensitivity = gtApplySensitivity;

// =================================================================
// Gemini API 호출
// =================================================================
async function gtCallGeminiAPI(prompt) {
    let apiKey;
    try {
        apiKey = await window.getActiveApiKey();
    } catch (e) {
        apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    // 글로벌 API 큐 사용
    if (window.GeminiAPIQueue && window.GeminiAPIQueue.waitForTurn) {
        await window.GeminiAPIQueue.waitForTurn();
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 2000,
                thinkingConfig: { thinkingBudget: 0 }
            }
        })
    });

    if (!response.ok) {
        throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        return data.candidates[0].content.parts[0].text;
    }
    throw new Error('AI 응답을 파싱할 수 없습니다.');
}

// =================================================================
// 보고서 출력: PDF
// =================================================================
async function gtExportPDF() {
    const state = window.GrowthTrendModule.state;

    // PDF 범위 선택 모달
    const html = `
        <div class="gt-modal-overlay" onclick="if(event.target===this)gtCloseModal()">
            <div class="gt-modal">
                <div class="gt-modal-header">
                    <h3>📄 PDF 보고서 생성</h3>
                    <button class="gt-modal-close" onclick="gtCloseModal()">&times;</button>
                </div>
                <div class="gt-modal-body">
                    <p style="margin-bottom:16px;">보고서 범위를 선택하세요:</p>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <button class="modal-btn modal-btn-primary" style="width:100%; padding:14px;" onclick="gtGeneratePDF('school')">
                            🏫 학교 전체 보고서
                        </button>
                        <button class="modal-btn modal-btn-primary" style="width:100%; padding:14px;" onclick="gtGeneratePDF('grade')">
                            📚 학년별 보고서
                        </button>
                    </div>
                </div>
                <div class="gt-modal-footer">
                    <button class="modal-btn modal-btn-secondary" onclick="gtCloseModal()">취소</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
}
window.gtExportPDF = gtExportPDF;

async function gtGeneratePDF(scope) {
    gtCloseModal();

    const container = document.querySelector('.growth-trend-container');
    if (!container) return;

    // 현재 탭을 보고서 대상으로 전환
    const prevTab = window.GrowthTrendModule.state.currentSubTab;
    if (scope === 'school') {
        window.GrowthTrendModule.state.currentSubTab = 'school-wide';
        gtDestroyAllCharts();
        gtRenderSchoolWide();
    } else {
        window.GrowthTrendModule.state.currentSubTab = 'by-grade';
        gtDestroyAllCharts();
        gtRenderByGrade();
    }

    // 렌더링 대기
    await new Promise(r => setTimeout(r, 500));

    try {
        const canvas = await html2canvas(container, {
            scale: 2,
            useCORS: true,
            logging: false
        });

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgData = canvas.toDataURL('image/png');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        let heightLeft = pdfHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pdf.internal.pageSize.getHeight();

        while (heightLeft > 0) {
            position -= pdf.internal.pageSize.getHeight();
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
            heightLeft -= pdf.internal.pageSize.getHeight();
        }

        const state = window.GrowthTrendModule.state;
        const filename = `성장추이분석_${state.selectedSchool}_${scope === 'school' ? '전체' : '학년별'}_${state.startMonth}_${state.endMonth}.pdf`;
        pdf.save(filename);

        console.log('✅ PDF 생성 완료:', filename);
    } catch (error) {
        console.error('PDF 생성 오류:', error);
        alert('PDF 생성에 실패했습니다. 다시 시도해주세요.');
    }

    // 원래 탭으로 복원
    window.GrowthTrendModule.state.currentSubTab = prevTab;
    gtDestroyAllCharts();
    gtRenderCurrentSubTab();
}
window.gtGeneratePDF = gtGeneratePDF;

// =================================================================
// 보고서 출력: Excel
// =================================================================
function gtExportExcel() {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();

    if (!window.XLSX) {
        alert('Excel 라이브러리가 로드되지 않았습니다.');
        return;
    }

    const wb = XLSX.utils.book_new();

    // Sheet 1: 월별 감정 통계
    const emotionSheetData = [['월', '긍정건수', '부정건수', '중립건수', '전체건수', '긍정비율(%)', '부정비율(%)']];
    months.forEach(month => {
        const me = state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month);
        const pos = me.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        const neg = me.filter(e => gtClassifyEmotion(e.emotion) === 'negative').length;
        const neu = me.length - pos - neg;
        emotionSheetData.push([
            gtFormatMonth(month), pos, neg, neu, me.length,
            me.length > 0 ? Math.round(pos / me.length * 100) : 0,
            me.length > 0 ? Math.round(neg / me.length * 100) : 0
        ]);
    });
    const ws1 = XLSX.utils.aoa_to_sheet(emotionSheetData);
    XLSX.utils.book_append_sheet(wb, ws1, '월별감정통계');

    // Sheet 2: 학생별 변화 점수
    const studentSheetData = [['이름', '학년', '반', '전반기 긍정률(%)', '후반기 긍정률(%)', '변화량(%p)', '주요 변화']];
    const allStudents = [...state.notableStudents.positive, ...state.notableStudents.negative];
    allStudents.forEach(s => {
        const c = s.changes;
        studentSheetData.push([
            s.name, s.grade, s.classNum,
            Math.round(c.firstPosRate), Math.round(c.lastPosRate),
            Math.round(c.posChange),
            s.indicators.join(', ')
        ]);
    });
    const ws2 = XLSX.utils.aoa_to_sheet(studentSheetData);
    XLSX.utils.book_append_sheet(wb, ws2, '주목학생');

    // Sheet 3: 고민 망원경 통계
    const worrySheetData = [['월', '작성건수']];
    months.forEach(month => {
        const count = state.worryData.filter(w => {
            let d = w.createdAt;
            if (d && d.toDate) d = d.toDate();
            if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === month;
            return false;
        }).length;
        worrySheetData.push([gtFormatMonth(month), count]);
    });
    const ws3 = XLSX.utils.aoa_to_sheet(worrySheetData);
    XLSX.utils.book_append_sheet(wb, ws3, '고민망원경');

    // Sheet 4: 학년별 통계
    const gradeSheetData = [['학년', '학생수', '총감정기록수', '긍정비율(%)']];
    [3, 4, 5, 6].forEach(grade => {
        const gs = state.studentData.filter(s => parseInt(s.grade) === grade);
        const ge = state.emotionData.filter(e => gtGetStudentGrade(e) === grade);
        const pos = ge.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
        gradeSheetData.push([
            `${grade}학년`, gs.length, ge.length,
            ge.length > 0 ? Math.round(pos / ge.length * 100) : 0
        ]);
    });
    const ws4 = XLSX.utils.aoa_to_sheet(gradeSheetData);
    XLSX.utils.book_append_sheet(wb, ws4, '학년별통계');

    const filename = `성장추이분석_${state.selectedSchool}_${state.startMonth}_${state.endMonth}.xlsx`;
    XLSX.writeFile(wb, filename);
    console.log('✅ Excel 생성 완료:', filename);
}
window.gtExportExcel = gtExportExcel;

// =================================================================
// Sub-Tab D: 연구 통계 (Research Statistics)
// =================================================================

function gtRenderResearchStats() {
    const subContent = document.getElementById('gt-sub-content');
    const state = window.GrowthTrendModule.state;

    if (state.emotionData.length === 0) {
        subContent.innerHTML = `<div class="growth-trend-empty"><div class="empty-icon">📊</div><h3>분석할 데이터가 없습니다</h3></div>`;
        return;
    }

    // 학생별 사전-사후 데이터 산출
    const studentStats = gtCalcStudentLevelStats();
    const descriptive = gtCalcDescriptiveStats(studentStats);
    const prepost = gtCalcPrePostComparison(studentStats);
    const corr = gtCalcCorrelationMatrix(studentStats);
    const participation = gtCalcParticipationRate();
    const rciResults = gtCalcRCI(studentStats);

    subContent.innerHTML = `
        <div class="research-stats-container">
            <!-- 연구 개요 -->
            <div class="rs-section rs-overview">
                <h4 class="rs-section-title"><i class='bx bx-info-circle'></i> 연구 개요</h4>
                <div class="rs-overview-grid">
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">분석 대상</span>
                        <span class="rs-stat-value">${state.selectedSchool}</span>
                    </div>
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">분석 기간</span>
                        <span class="rs-stat-value">${gtFormatMonth(state.startMonth)} ~ ${gtFormatMonth(state.endMonth)}</span>
                    </div>
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">총 참여 학생(N)</span>
                        <span class="rs-stat-value">${studentStats.length}명</span>
                    </div>
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">총 감정 기록 수</span>
                        <span class="rs-stat-value">${state.emotionData.length}건</span>
                    </div>
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">사전 기간</span>
                        <span class="rs-stat-value">${descriptive.prePeriod}</span>
                    </div>
                    <div class="rs-stat-box">
                        <span class="rs-stat-label">사후 기간</span>
                        <span class="rs-stat-value">${descriptive.postPeriod}</span>
                    </div>
                </div>
            </div>

            <!-- 1. 기술통계 요약표 -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-table'></i> 1. 기술통계 요약 (Descriptive Statistics)</h4>
                <p class="rs-section-desc">주요 변수의 사전·사후 평균(M), 표준편차(SD), 중앙값(Mdn)을 비교합니다.</p>
                <div class="rs-table-wrap">
                    <table class="rs-table">
                        <thead>
                            <tr>
                                <th rowspan="2">변수</th>
                                <th colspan="3">사전(Pre)</th>
                                <th colspan="3">사후(Post)</th>
                            </tr>
                            <tr>
                                <th>M</th><th>SD</th><th>Mdn</th>
                                <th>M</th><th>SD</th><th>Mdn</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${gtRenderDescriptiveRows(descriptive)}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- 2. 사전-사후 비교 (Pre-Post Paired Comparison) -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-transfer-alt'></i> 2. 사전-사후 대응 비교 (Paired Comparison)</h4>
                <p class="rs-section-desc">Wilcoxon 부호순위 검정(비모수)과 Cohen's d 효과크기를 산출합니다. N &lt; 30이므로 비모수 검정이 적절합니다.</p>
                <div class="rs-table-wrap">
                    <table class="rs-table">
                        <thead>
                            <tr>
                                <th>변수</th>
                                <th>사전 M(SD)</th>
                                <th>사후 M(SD)</th>
                                <th>차이 M</th>
                                <th>W 통계량</th>
                                <th>p값</th>
                                <th>유의성</th>
                                <th>Cohen's d</th>
                                <th>효과크기 해석</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${gtRenderPrePostRows(prepost)}
                        </tbody>
                    </table>
                </div>
                <div class="rs-chart-row">
                    <div class="rs-chart-box">
                        <canvas id="gt-prepost-chart"></canvas>
                    </div>
                </div>
            </div>

            <!-- 3. 참여율 및 데이터 완성도 -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-check-double'></i> 3. 참여율 및 데이터 완성도 (Response Rate)</h4>
                <p class="rs-section-desc">월별 활성 학생 수와 응답률을 보여줍니다. 연구의 내적 타당성 판단에 활용됩니다.</p>
                <div class="rs-chart-row">
                    <div class="rs-chart-box">
                        <canvas id="gt-participation-rate-chart"></canvas>
                    </div>
                </div>
            </div>

            <!-- 4. 상관분석 -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-scatter-chart'></i> 4. 변수 간 상관분석 (Correlation Matrix)</h4>
                <p class="rs-section-desc">주요 변수 간 Spearman 순위상관계수(ρ)입니다. 변수 간 관계 강도와 방향을 확인합니다.</p>
                <div class="rs-table-wrap">
                    <table class="rs-table rs-corr-table">
                        <thead>
                            <tr>
                                <th></th>
                                ${corr.labels.map(l => `<th>${l}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${gtRenderCorrRows(corr)}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- 5. 신뢰할 수 있는 변화 지수 (RCI) -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-trending-up'></i> 5. 신뢰할 수 있는 변화 지수 (Reliable Change Index)</h4>
                <p class="rs-section-desc">개인별 변화가 측정 오차를 넘어 통계적으로 유의한지 판별합니다 (RCI ≥ 1.96: 유의한 변화, p &lt; .05).</p>
                <div class="rs-rci-summary">
                    <div class="rs-rci-box improved">
                        <span class="rs-rci-count">${rciResults.improved}</span>
                        <span class="rs-rci-label">유의한 호전</span>
                        <span class="rs-rci-pct">(${studentStats.length > 0 ? Math.round(rciResults.improved / studentStats.length * 100) : 0}%)</span>
                    </div>
                    <div class="rs-rci-box stable">
                        <span class="rs-rci-count">${rciResults.stable}</span>
                        <span class="rs-rci-label">변화 없음</span>
                        <span class="rs-rci-pct">(${studentStats.length > 0 ? Math.round(rciResults.stable / studentStats.length * 100) : 0}%)</span>
                    </div>
                    <div class="rs-rci-box worsened">
                        <span class="rs-rci-count">${rciResults.worsened}</span>
                        <span class="rs-rci-label">유의한 악화</span>
                        <span class="rs-rci-pct">(${studentStats.length > 0 ? Math.round(rciResults.worsened / studentStats.length * 100) : 0}%)</span>
                    </div>
                </div>
                <div class="rs-chart-row">
                    <div class="rs-chart-box">
                        <canvas id="gt-rci-chart"></canvas>
                    </div>
                </div>
            </div>

            <!-- 6. 원자료 내보내기 -->
            <div class="rs-section">
                <h4 class="rs-section-title"><i class='bx bx-download'></i> 6. 연구용 데이터 내보내기</h4>
                <p class="rs-section-desc">SPSS, R, Excel 등에서 분석할 수 있는 학생 수준 원자료를 다운로드합니다.</p>
                <div class="rs-export-btns">
                    <button class="rs-export-btn" onclick="gtExportResearchExcel()">
                        <i class='bx bxs-file-export'></i> 연구용 Excel 내보내기 (원자료 + 통계표)
                    </button>
                </div>
            </div>
        </div>
    `;

    // 차트 그리기
    setTimeout(() => {
        gtDrawPrePostChart(prepost);
        gtDrawParticipationRateChart(participation);
        gtDrawRCIChart(rciResults);
    }, 100);
}

// ===== 학생 수준 통계 산출 =====
function gtCalcStudentLevelStats() {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();
    if (months.length < 2) return [];

    const midIdx = Math.floor(months.length / 2);
    const preMonths = months.slice(0, midIdx);
    const postMonths = months.slice(midIdx);

    // 학생별 감정 데이터 그룹핑
    const studentMap = {};
    state.emotionData.forEach(e => {
        const key = gtGetStudentKey(e);
        if (!studentMap[key]) {
            studentMap[key] = {
                key, name: gtGetStudentName(e),
                grade: gtGetStudentGrade(e), classNum: gtGetStudentClass(e),
                pre: [], post: []
            };
        }
        const month = gtGetMonthFromDate(e.date);
        if (preMonths.includes(month)) studentMap[key].pre.push(e);
        else if (postMonths.includes(month)) studentMap[key].post.push(e);
    });

    // 고민 데이터 매핑
    const worryMap = {};
    state.worryData.forEach(w => {
        const key = gtGetStudentKey(w);
        if (!worryMap[key]) worryMap[key] = { pre: 0, post: 0 };
        let d = w.createdAt;
        if (d && d.toDate) d = d.toDate();
        if (d instanceof Date) {
            const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
            if (preMonths.includes(m)) worryMap[key].pre++;
            else if (postMonths.includes(m)) worryMap[key].post++;
        }
    });

    // 교우관계 데이터 매핑
    const relMap = {};
    state.relationshipData.forEach(r => {
        const key = gtGetStudentKey(r);
        if (!relMap[key]) relMap[key] = { pre: 0, post: 0 };
        const m = r.month || '';
        if (preMonths.includes(m)) relMap[key].pre++;
        else if (postMonths.includes(m)) relMap[key].post++;
    });

    const results = [];
    Object.values(studentMap).forEach(s => {
        if (s.pre.length < 2 && s.post.length < 2) return; // 최소 기록 필요

        const calcMetrics = (records) => {
            if (records.length === 0) return { posRate: null, intensity: null, diversity: null, count: 0 };
            const pos = records.filter(e => gtClassifyEmotion(e.emotion) === 'positive').length;
            const intensities = records.map(e => e.intensity || 3).filter(v => v > 0);
            const types = new Set(records.map(e => e.emotion)).size;
            return {
                posRate: (pos / records.length) * 100,
                intensity: intensities.length > 0 ? intensities.reduce((a,b)=>a+b,0) / intensities.length : null,
                diversity: types,
                count: records.length
            };
        };

        const pre = calcMetrics(s.pre);
        const post = calcMetrics(s.post);
        const worry = worryMap[s.key] || { pre: 0, post: 0 };
        const rel = relMap[s.key] || { pre: 0, post: 0 };

        results.push({
            key: s.key, name: s.name, grade: s.grade, classNum: s.classNum,
            pre: { ...pre, worry: worry.pre, peerSelection: rel.pre },
            post: { ...post, worry: worry.post, peerSelection: rel.post }
        });
    });

    return results;
}

// ===== 기술통계 산출 =====
function gtCalcDescriptiveStats(studentStats) {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();
    const midIdx = Math.floor(months.length / 2);

    const variables = [
        { key: 'posRate', label: '긍정 감정 비율(%)' },
        { key: 'intensity', label: '감정 강도(1-5)' },
        { key: 'diversity', label: '감정 다양성(종류 수)' },
        { key: 'count', label: '감정 기록 빈도(건)' },
        { key: 'worry', label: '고민 작성 빈도(건)' },
        { key: 'peerSelection', label: '교우 선택 횟수(건)' }
    ];

    const calc = (arr) => {
        const valid = arr.filter(v => v !== null && v !== undefined);
        if (valid.length === 0) return { m: '-', sd: '-', mdn: '-', values: [] };
        const n = valid.length;
        const mean = valid.reduce((a,b)=>a+b,0) / n;
        const variance = valid.reduce((a,b)=>a+(b-mean)**2,0) / (n > 1 ? n-1 : 1);
        const sd = Math.sqrt(variance);
        const sorted = [...valid].sort((a,b)=>a-b);
        const median = n%2===0 ? (sorted[n/2-1]+sorted[n/2])/2 : sorted[Math.floor(n/2)];
        return { m: mean.toFixed(2), sd: sd.toFixed(2), mdn: median.toFixed(2), values: valid };
    };

    const rows = variables.map(v => {
        const preVals = studentStats.map(s => s.pre[v.key]);
        const postVals = studentStats.map(s => s.post[v.key]);
        return {
            label: v.label, key: v.key,
            pre: calc(preVals), post: calc(postVals)
        };
    });

    return {
        rows,
        prePeriod: months.length > 0 ? `${gtFormatMonth(months[0])} ~ ${gtFormatMonth(months[midIdx-1] || months[0])}` : '-',
        postPeriod: months.length > 1 ? `${gtFormatMonth(months[midIdx])} ~ ${gtFormatMonth(months[months.length-1])}` : '-'
    };
}

function gtRenderDescriptiveRows(desc) {
    return desc.rows.map(r => `
        <tr>
            <td class="rs-var-name">${r.label}</td>
            <td>${r.pre.m}</td><td>${r.pre.sd}</td><td>${r.pre.mdn}</td>
            <td>${r.post.m}</td><td>${r.post.sd}</td><td>${r.post.mdn}</td>
        </tr>
    `).join('');
}

// ===== 사전-사후 비교 (Wilcoxon + Cohen's d) =====
function gtCalcPrePostComparison(studentStats) {
    const variables = [
        { key: 'posRate', label: '긍정 감정 비율(%)' },
        { key: 'intensity', label: '감정 강도' },
        { key: 'diversity', label: '감정 다양성' },
        { key: 'count', label: '감정 기록 빈도' },
        { key: 'worry', label: '고민 작성 빈도' }
    ];

    return variables.map(v => {
        const pairs = studentStats
            .filter(s => s.pre[v.key] !== null && s.post[v.key] !== null)
            .map(s => ({ pre: s.pre[v.key], post: s.post[v.key] }));

        if (pairs.length < 3) return { label: v.label, key: v.key, n: pairs.length, insufficient: true };

        const diffs = pairs.map(p => p.post - p.pre);
        const preMean = pairs.reduce((a,p)=>a+p.pre,0) / pairs.length;
        const postMean = pairs.reduce((a,p)=>a+p.post,0) / pairs.length;
        const preSD = Math.sqrt(pairs.reduce((a,p)=>a+(p.pre-preMean)**2,0) / (pairs.length-1));
        const postSD = Math.sqrt(pairs.reduce((a,p)=>a+(p.post-postMean)**2,0) / (pairs.length-1));
        const diffMean = diffs.reduce((a,b)=>a+b,0) / diffs.length;

        // Cohen's d (pooled SD)
        const pooledSD = Math.sqrt((preSD**2 + postSD**2) / 2);
        const cohenD = pooledSD > 0 ? diffMean / pooledSD : 0;

        // Wilcoxon signed-rank test (simplified)
        const wilcoxon = gtWilcoxonTest(diffs);

        let effectLabel = '무시할 수준';
        const absD = Math.abs(cohenD);
        if (absD >= 0.8) effectLabel = '큰 효과';
        else if (absD >= 0.5) effectLabel = '중간 효과';
        else if (absD >= 0.2) effectLabel = '작은 효과';

        return {
            label: v.label, key: v.key, n: pairs.length,
            preMean, preSD, postMean, postSD, diffMean,
            W: wilcoxon.W, p: wilcoxon.p,
            significant: wilcoxon.p < 0.05,
            cohenD, effectLabel, insufficient: false
        };
    });
}

// Wilcoxon 부호순위 검정 (간략 구현)
function gtWilcoxonTest(diffs) {
    const nonZero = diffs.filter(d => d !== 0);
    const n = nonZero.length;
    if (n < 3) return { W: 0, p: 1.0 };

    const ranked = nonZero
        .map(d => ({ val: d, abs: Math.abs(d) }))
        .sort((a,b) => a.abs - b.abs)
        .map((d, i) => ({ ...d, rank: i + 1 }));

    // 동순위 보정
    let i = 0;
    while (i < ranked.length) {
        let j = i;
        while (j < ranked.length && ranked[j].abs === ranked[i].abs) j++;
        if (j > i + 1) {
            const avgRank = (ranked[i].rank + ranked[j-1].rank) / 2;
            for (let k = i; k < j; k++) ranked[k].rank = avgRank;
        }
        i = j;
    }

    const wPlus = ranked.filter(d => d.val > 0).reduce((a,d)=>a+d.rank, 0);
    const wMinus = ranked.filter(d => d.val < 0).reduce((a,d)=>a+d.rank, 0);
    const W = Math.min(wPlus, wMinus);

    // 정규 근사 (n >= 10) 또는 소표본 참조
    const meanW = n * (n + 1) / 4;
    const sdW = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24);
    const z = sdW > 0 ? (W - meanW) / sdW : 0;
    // 양측 p-value (정규 근사)
    const p = 2 * (1 - gtNormalCDF(Math.abs(z)));

    return { W, p: Math.max(0.001, Math.min(1, p)), z };
}

function gtNormalCDF(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989422804014327;
    const p = d * Math.exp(-x * x / 2) *
        (0.3193815*t - 0.3565638*t*t + 1.781478*t*t*t - 1.8212560*t*t*t*t + 1.3302744*t*t*t*t*t);
    return x > 0 ? 1 - p : p;
}

function gtRenderPrePostRows(prepost) {
    return prepost.map(r => {
        if (r.insufficient) {
            return `<tr><td class="rs-var-name">${r.label}</td><td colspan="8" style="color:#aaa;text-align:center;">데이터 부족 (N=${r.n})</td></tr>`;
        }
        const sigIcon = r.significant ? '✅' : '—';
        const pStr = r.p < 0.001 ? '<.001' : r.p < 0.01 ? '<.01' : r.p < 0.05 ? '<.05' : r.p.toFixed(3);
        return `
            <tr class="${r.significant ? 'rs-sig-row' : ''}">
                <td class="rs-var-name">${r.label}</td>
                <td>${r.preMean.toFixed(2)}(${r.preSD.toFixed(2)})</td>
                <td>${r.postMean.toFixed(2)}(${r.postSD.toFixed(2)})</td>
                <td class="${r.diffMean>0?'rs-positive':r.diffMean<0?'rs-negative':''}">${r.diffMean>0?'+':''}${r.diffMean.toFixed(2)}</td>
                <td>${r.W.toFixed(1)}</td>
                <td>${pStr}</td>
                <td>${sigIcon}</td>
                <td>${r.cohenD.toFixed(3)}</td>
                <td><span class="rs-effect-badge rs-effect-${r.effectLabel === '큰 효과' ? 'large' : r.effectLabel === '중간 효과' ? 'medium' : r.effectLabel === '작은 효과' ? 'small' : 'none'}">${r.effectLabel}</span></td>
            </tr>
        `;
    }).join('');
}

// ===== 참여율 산출 =====
function gtCalcParticipationRate() {
    const state = window.GrowthTrendModule.state;
    const months = gtGetMonthList();
    const totalStudents = state.studentData.length || 1;

    return months.map(month => {
        const active = new Set();
        state.emotionData.filter(e => gtGetMonthFromDate(e.date) === month).forEach(e => active.add(gtGetStudentKey(e)));
        return {
            month, activeCount: active.size,
            totalStudents,
            rate: Math.round(active.size / totalStudents * 100)
        };
    });
}

// ===== 상관분석 (Spearman) =====
function gtCalcCorrelationMatrix(studentStats) {
    const labels = ['긍정비율변화', '강도변화', '다양성변화', '기록빈도변화', '고민빈도변화'];
    const keys = [
        s => (s.post.posRate||0) - (s.pre.posRate||0),
        s => (s.post.intensity||0) - (s.pre.intensity||0),
        s => (s.post.diversity||0) - (s.pre.diversity||0),
        s => (s.post.count||0) - (s.pre.count||0),
        s => (s.post.worry||0) - (s.pre.worry||0)
    ];

    const data = keys.map(fn => studentStats.map(fn));
    const n = data[0].length;
    const matrix = [];

    for (let i = 0; i < data.length; i++) {
        matrix[i] = [];
        for (let j = 0; j < data.length; j++) {
            if (i === j) { matrix[i][j] = 1.0; continue; }
            matrix[i][j] = gtSpearmanCorr(data[i], data[j]);
        }
    }

    return { labels, matrix };
}

function gtSpearmanCorr(x, y) {
    const n = x.length;
    if (n < 3) return 0;
    const rank = arr => {
        const sorted = arr.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
        const ranks = new Array(n);
        let i = 0;
        while (i < n) {
            let j = i;
            while (j < n && sorted[j].v === sorted[i].v) j++;
            const avg = (i + j + 1) / 2;
            for (let k = i; k < j; k++) ranks[sorted[k].i] = avg;
            i = j;
        }
        return ranks;
    };
    const rx = rank(x), ry = rank(y);
    const d2 = rx.reduce((sum, r, i) => sum + (r - ry[i])**2, 0);
    return 1 - (6 * d2) / (n * (n*n - 1));
}

function gtRenderCorrRows(corr) {
    return corr.matrix.map((row, i) => `
        <tr>
            <td class="rs-var-name">${corr.labels[i]}</td>
            ${row.map((val, j) => {
                const cls = i === j ? 'rs-corr-diag' :
                    val >= 0.5 ? 'rs-corr-strong-pos' : val >= 0.3 ? 'rs-corr-mod-pos' :
                    val <= -0.5 ? 'rs-corr-strong-neg' : val <= -0.3 ? 'rs-corr-mod-neg' : '';
                return `<td class="${cls}">${i === j ? '1.00' : val.toFixed(2)}</td>`;
            }).join('')}
        </tr>
    `).join('');
}

// ===== RCI (Reliable Change Index) =====
function gtCalcRCI(studentStats) {
    // 긍정 감정 비율 기준 RCI
    const pairs = studentStats.filter(s => s.pre.posRate !== null && s.post.posRate !== null);
    if (pairs.length < 3) return { improved: 0, stable: 0, worsened: 0, details: [], sdPre: 0, se: 0 };

    const preVals = pairs.map(s => s.pre.posRate);
    const preMean = preVals.reduce((a,b)=>a+b,0) / preVals.length;
    const preSD = Math.sqrt(preVals.reduce((a,b)=>a+(b-preMean)**2,0) / (preVals.length-1));

    // 검사-재검사 신뢰도 추정 (내적 일관성 대안: r=0.80 가정)
    const rxx = 0.80;
    const SEmeas = preSD * Math.sqrt(1 - rxx);
    const Sdiff = Math.sqrt(2 * SEmeas**2);

    let improved = 0, stable = 0, worsened = 0;
    const details = pairs.map(s => {
        const change = s.post.posRate - s.pre.posRate;
        const rci = Sdiff > 0 ? change / Sdiff : 0;
        let category = 'stable';
        if (rci >= 1.96) { category = 'improved'; improved++; }
        else if (rci <= -1.96) { category = 'worsened'; worsened++; }
        else { stable++; }
        return { ...s, change, rci, category };
    });

    return { improved, stable, worsened, details, sdPre: preSD, se: SEmeas };
}

// ===== 차트: 사전-사후 비교 =====
function gtDrawPrePostChart(prepost) {
    const ctx = document.getElementById('gt-prepost-chart');
    if (!ctx) return;

    const valid = prepost.filter(r => !r.insufficient);
    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: valid.map(r => r.label),
            datasets: [
                {
                    label: '사전(Pre)',
                    data: valid.map(r => r.preMean),
                    backgroundColor: 'rgba(108,117,125,0.6)',
                    borderColor: '#6c757d',
                    borderWidth: 1
                },
                {
                    label: '사후(Post)',
                    data: valid.map(r => r.postMean),
                    backgroundColor: 'rgba(13,148,136,0.6)',
                    borderColor: '#0D9488',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                title: { display: true, text: '사전-사후 평균 비교', font: { size: 14 } },
                legend: { position: 'top' }
            },
            scales: { y: { beginAtZero: true } }
        }
    });
    window.GrowthTrendModule.charts['prepost'] = chart;
}

// ===== 차트: 참여율 =====
function gtDrawParticipationRateChart(participation) {
    const ctx = document.getElementById('gt-participation-rate-chart');
    if (!ctx) return;

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: participation.map(p => gtFormatMonth(p.month)),
            datasets: [
                {
                    label: '응답률(%)',
                    data: participation.map(p => p.rate),
                    borderColor: '#0D9488',
                    backgroundColor: 'rgba(13,148,136,0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: '활성 학생 수',
                    data: participation.map(p => p.activeCount),
                    borderColor: '#F59E0B',
                    borderDash: [5, 5],
                    yAxisID: 'y1',
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                title: { display: true, text: '월별 응답률 및 활성 학생 수', font: { size: 14 } }
            },
            scales: {
                y: { beginAtZero: true, max: 100, title: { display: true, text: '응답률(%)' } },
                y1: { position: 'right', beginAtZero: true, title: { display: true, text: '학생 수' }, grid: { drawOnChartArea: false } }
            }
        }
    });
    window.GrowthTrendModule.charts['participationRate'] = chart;
}

// ===== 차트: RCI 산점도 =====
function gtDrawRCIChart(rciResults) {
    const ctx = document.getElementById('gt-rci-chart');
    if (!ctx) return;

    const improved = rciResults.details.filter(d => d.category === 'improved').map(d => ({ x: d.pre.posRate, y: d.post.posRate }));
    const stable = rciResults.details.filter(d => d.category === 'stable').map(d => ({ x: d.pre.posRate, y: d.post.posRate }));
    const worsened = rciResults.details.filter(d => d.category === 'worsened').map(d => ({ x: d.pre.posRate, y: d.post.posRate }));

    const chart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                { label: '유의한 호전', data: improved, backgroundColor: '#10B981', pointRadius: 6 },
                { label: '변화 없음', data: stable, backgroundColor: '#9CA3AF', pointRadius: 5 },
                { label: '유의한 악화', data: worsened, backgroundColor: '#EF4444', pointRadius: 6 }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                title: { display: true, text: 'RCI 산점도: 사전 vs 사후 긍정 감정 비율', font: { size: 14 } },
                legend: { position: 'top' }
            },
            scales: {
                x: { title: { display: true, text: '사전 긍정비율(%)' }, min: 0, max: 100 },
                y: { title: { display: true, text: '사후 긍정비율(%)' }, min: 0, max: 100 }
            }
        }
    });
    // 대각선 (변화 없음 기준선) 플러그인
    window.GrowthTrendModule.charts['rci'] = chart;
}

// ===== 연구용 Excel 내보내기 =====
function gtExportResearchExcel() {
    const state = window.GrowthTrendModule.state;
    const studentStats = gtCalcStudentLevelStats();
    const prepost = gtCalcPrePostComparison(studentStats);
    const corr = gtCalcCorrelationMatrix(studentStats);
    const rciResults = gtCalcRCI(studentStats);

    if (!window.XLSX) { alert('Excel 라이브러리가 로드되지 않았습니다.'); return; }
    const wb = XLSX.utils.book_new();

    // Sheet 1: 학생별 원자료 (Raw Data)
    const rawHeaders = ['학생ID', '이름', '학년', '반',
        '사전_긍정비율', '사전_감정강도', '사전_다양성', '사전_기록수', '사전_고민수', '사전_교우선택',
        '사후_긍정비율', '사후_감정강도', '사후_다양성', '사후_기록수', '사후_고민수', '사후_교우선택',
        '긍정비율_변화', '강도_변화', 'RCI값', 'RCI_판정'];
    const rawData = [rawHeaders];
    const rciMap = {};
    rciResults.details.forEach(d => { rciMap[d.key] = d; });

    studentStats.forEach(s => {
        const rci = rciMap[s.key];
        rawData.push([
            s.key, s.name, s.grade, s.classNum,
            s.pre.posRate !== null ? +s.pre.posRate.toFixed(2) : '',
            s.pre.intensity !== null ? +s.pre.intensity.toFixed(2) : '',
            s.pre.diversity, s.pre.count, s.pre.worry, s.pre.peerSelection,
            s.post.posRate !== null ? +s.post.posRate.toFixed(2) : '',
            s.post.intensity !== null ? +s.post.intensity.toFixed(2) : '',
            s.post.diversity, s.post.count, s.post.worry, s.post.peerSelection,
            s.post.posRate !== null && s.pre.posRate !== null ? +(s.post.posRate - s.pre.posRate).toFixed(2) : '',
            s.post.intensity !== null && s.pre.intensity !== null ? +(s.post.intensity - s.pre.intensity).toFixed(2) : '',
            rci ? +rci.rci.toFixed(3) : '',
            rci ? (rci.category === 'improved' ? '유의한 호전' : rci.category === 'worsened' ? '유의한 악화' : '변화없음') : ''
        ]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rawData), '원자료(Raw Data)');

    // Sheet 2: 기술통계
    const descData = [['변수', '사전_M', '사전_SD', '사전_Mdn', '사후_M', '사후_SD', '사후_Mdn']];
    const desc = gtCalcDescriptiveStats(studentStats);
    desc.rows.forEach(r => {
        descData.push([r.label, r.pre.m, r.pre.sd, r.pre.mdn, r.post.m, r.post.sd, r.post.mdn]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(descData), '기술통계');

    // Sheet 3: 사전-사후 비교
    const ppData = [['변수', 'N', '사전M', '사전SD', '사후M', '사후SD', '차이M', 'W통계량', 'p값', 'Cohen_d', '효과크기']];
    prepost.forEach(r => {
        if (r.insufficient) { ppData.push([r.label, r.n, '데이터 부족']); return; }
        ppData.push([r.label, r.n, +r.preMean.toFixed(3), +r.preSD.toFixed(3),
            +r.postMean.toFixed(3), +r.postSD.toFixed(3), +r.diffMean.toFixed(3),
            +r.W.toFixed(1), +r.p.toFixed(4), +r.cohenD.toFixed(3), r.effectLabel]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ppData), '사전사후비교');

    // Sheet 4: 상관행렬
    const corrData = [['', ...corr.labels]];
    corr.matrix.forEach((row, i) => {
        corrData.push([corr.labels[i], ...row.map(v => +v.toFixed(3))]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(corrData), '상관행렬');

    // Sheet 5: RCI 결과
    const rciData = [['학생ID', '이름', '학년', '반', '사전긍정비율', '사후긍정비율', '변화량', 'RCI값', '판정']];
    rciResults.details.forEach(d => {
        rciData.push([d.key, d.name, d.grade, d.classNum,
            +d.pre.posRate.toFixed(2), +d.post.posRate.toFixed(2), +d.change.toFixed(2),
            +d.rci.toFixed(3),
            d.category === 'improved' ? '유의한 호전' : d.category === 'worsened' ? '유의한 악화' : '변화없음']);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rciData), 'RCI분석');

    const filename = `연구분석_${state.selectedSchool}_${state.startMonth}_${state.endMonth}.xlsx`;
    XLSX.writeFile(wb, filename);
}
window.gtExportResearchExcel = gtExportResearchExcel;
window.gtRenderResearchStats = gtRenderResearchStats;

console.log('✅ 성장 추이 분석 모듈 로드 완료');
