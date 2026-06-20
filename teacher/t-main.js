/**
 * 마음탐험대 - 교사 대시보드 메인 (관리자 7탭 구조 지원)
 * 파일: teacher/t-main.js
 * 
 * 주요 기능:
 * - 교사/관리자 대시보드 레이아웃 초기화
 * - 7개 탭 네비게이션 관리 (관리자 모드)
 * - 상단 컨트롤 패널 관리
 * - 고민망원경 탭 관리
 * - 공통 유틸리티 함수
 */

// 교사/학생 프로필 업데이트 경계.
// window.MaumData(src/data/teacher-settings-repository.js, students-repository.js)가 있으면 우선 쓰고,
// 없으면 직접 updateDoc 폴백.
function teacherSettingsRepoDeps() {
    return {
        db: window.db,
        doc: window.doc,
        collection: window.collection,
        query: window.query,
        where: window.where,
        getDocs: window.getDocs,
        updateDoc: window.updateDoc,
    };
}

async function updateTeacherByUserIdPreferRepo(userId, payload, fallbackRef) {
    if (window.MaumData?.updateTeacherByUserId) {
        return window.MaumData.updateTeacherByUserId(userId, payload, teacherSettingsRepoDeps());
    }
    await updateDoc(fallbackRef, { ...payload, updatedAt: new Date() });
    return null;
}

async function updateTeacherByIdPreferRepo(docId, payload) {
    if (window.MaumData?.updateTeacherById) {
        return window.MaumData.updateTeacherById(docId, payload, teacherSettingsRepoDeps());
    }
    const ref = doc(window.db, 'teachers', docId);
    await updateDoc(ref, { ...payload, updatedAt: new Date() });
    return null;
}

async function updateStudentByIdPreferRepo(docId, payload) {
    if (window.MaumData?.updateStudentById) {
        return window.MaumData.updateStudentById(docId, payload, teacherSettingsRepoDeps());
    }
    const ref = doc(window.db, 'students', docId);
    await updateDoc(ref, { ...payload, updatedAt: new Date() });
    return null;
}

// cascade 삭제/조회 공용 deps (query + deleteDoc 필요; orderBy는 정렬 조회에서만 사용)
function cascadeDeleteDeps() {
    return {
        db: window.db,
        collection: window.collection,
        query: window.query,
        where: window.where,
        orderBy: window.orderBy,
        getDocs: window.getDocs,
        deleteDoc: window.deleteDoc,
    };
}

async function deleteEmotionsByConditionsPreferRepo(conditions) {
    if (window.MaumData?.deleteEmotionsByConditions) {
        return window.MaumData.deleteEmotionsByConditions(conditions, cascadeDeleteDeps());
    }
    // 직접 삭제 폴백
    const ref = collection(window.db, 'emotions');
    const q = query(ref, ...conditions.map(([f, op, v]) => where(f, op, v)));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    return { deletedCount: snap.docs.length };
}

async function deleteTestResultsByConditionsPreferRepo(type, conditions) {
    if (window.MaumData?.deleteTestResultsByConditions) {
        return window.MaumData.deleteTestResultsByConditions(type, conditions, cascadeDeleteDeps());
    }
    // 직접 삭제 폴백: 컬렉션명은 TEST_RESULT_COLLECTIONS 에서 직접 매핑
    const collectionMap = {
        sct: 'sct_tests', htp: 'htp_tests', pitr: 'pitr_tests', kfd: 'kfd_tests',
        personality: 'personalityResults', relationship: 'relationshipResults', worry: 'worryPosts',
    };
    const collectionName = collectionMap[type];
    if (!collectionName) throw new Error(`Unknown type: ${type}`);
    const ref = collection(window.db, collectionName);
    const q = query(ref, ...conditions.map(([f, op, v]) => where(f, op, v)));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    return { deletedCount: snap.docs.length };
}

// 읽기 전용 쿼리 helpers. window.MaumData가 있으면 우선 쓰고, 없으면 직접 쿼리로 폴백.
async function queryStudentsPreferRepo(conditions = []) {
    if (window.MaumData?.queryStudents) {
        return window.MaumData.queryStudents(conditions, cascadeDeleteDeps());
    }
    const ref = collection(window.db, 'students');
    const q = query(ref, ...conditions.map(([f, op, v]) => where(f, op, v)));
    const snap = await getDocs(q);
    const out = [];
    snap.forEach((d) => out.push({ id: d.id, ...d.data() }));
    return out;
}

async function fetchStudentByIdPreferRepo(docId) {
    if (window.MaumData?.fetchStudentById) {
        return window.MaumData.fetchStudentById(docId, { db: window.db, doc: window.doc, getDoc: window.getDoc });
    }
    const snap = await getDoc(doc(window.db, 'students', docId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

async function queryTeachersPreferRepo(conditions = []) {
    if (window.MaumData?.queryTeachers) {
        return window.MaumData.queryTeachers(conditions, cascadeDeleteDeps());
    }
    const ref = collection(window.db, 'teachers');
    const q = query(ref, ...conditions.map(([f, op, v]) => where(f, op, v)));
    const snap = await getDocs(q);
    const out = [];
    snap.forEach((d) => out.push({ id: d.id, ...d.data() }));
    return out;
}

async function queryEmotionsPreferRepo(conditions = [], orderByField) {
    if (window.MaumData?.queryEmotions) {
        return window.MaumData.queryEmotions(conditions, cascadeDeleteDeps(), orderByField);
    }
    const ref = collection(window.db, 'emotions');
    const constraints = conditions.map(([f, op, v]) => where(f, op, v));
    if (orderByField) constraints.push(orderBy(orderByField[0], orderByField[1] || 'asc'));
    const q = query(ref, ...constraints);
    const snap = await getDocs(q);
    const out = [];
    snap.forEach((d) => out.push({ id: d.id, ...d.data() }));
    return out;
}

async function queryTestResultsPreferRepo(type, conditions = [], orderByField) {
    if (window.MaumData?.queryTestResults) {
        return window.MaumData.queryTestResults(type, conditions, cascadeDeleteDeps(), orderByField);
    }
    const collectionMap = {
        sct: 'sct_tests', htp: 'htp_tests', pitr: 'pitr_tests', kfd: 'kfd_tests',
        personality: 'personalityResults', relationship: 'relationshipResults', worry: 'worryPosts',
    };
    const collectionName = collectionMap[type];
    if (!collectionName) throw new Error(`Unknown type: ${type}`);
    const ref = collection(window.db, collectionName);
    const constraints = conditions.map(([f, op, v]) => where(f, op, v));
    if (orderByField) constraints.push(orderBy(orderByField[0], orderByField[1] || 'asc'));
    const q = query(ref, ...constraints);
    const snap = await getDocs(q);
    const out = [];
    snap.forEach((d) => out.push({ id: d.id, ...d.data() }));
    return out;
}

// 단일 문서 삭제 helpers (admin 고아데이터 삭제 등)
function singleDeleteDeps() {
    return { db: window.db, doc: window.doc, deleteDoc: window.deleteDoc };
}
async function deleteEmotionByIdPreferRepo(id) {
    if (window.MaumData?.deleteEmotionById) {
        return window.MaumData.deleteEmotionById(id, singleDeleteDeps());
    }
    await deleteDoc(doc(window.db, 'emotions', id));
    return { id };
}
async function deleteTestResultByIdPreferRepo(type, id) {
    if (window.MaumData?.deleteTestResult) {
        return window.MaumData.deleteTestResult(type, id, singleDeleteDeps());
    }
    const collectionMap = {
        sct: 'sct_tests', htp: 'htp_tests',
        personality: 'personalityResults', relationship: 'relationshipResults', worry: 'worryPosts',
    };
    await deleteDoc(doc(window.db, collectionMap[type] || type, id));
    return { id };
}
async function deleteWorryPostByIdPreferRepo(id) {
    if (window.MaumData?.deleteWorryPost) {
        return window.MaumData.deleteWorryPost(id, singleDeleteDeps());
    }
    await deleteDoc(doc(window.db, 'worryPosts', id));
    return { id };
}
async function updateWorryPostByIdPreferRepo(id, payload) {
    if (window.MaumData?.updateWorryPost) {
        return window.MaumData.updateWorryPost(id, payload, { db: window.db, doc: window.doc, updateDoc: window.updateDoc });
    }
    await updateDoc(doc(window.db, 'worryPosts', id), payload);
    return { id, ...payload };
}
async function deleteStudentByIdPreferRepo(docId) {
    if (window.MaumData?.deleteStudentById) {
        return window.MaumData.deleteStudentById(docId, singleDeleteDeps());
    }
    await deleteDoc(doc(window.db, 'students', docId));
    return { id: docId };
}
async function deleteTeacherByIdPreferRepo(docId) {
    if (window.MaumData?.deleteTeacherById) {
        return window.MaumData.deleteTeacherById(docId, singleDeleteDeps());
    }
    await deleteDoc(doc(window.db, 'teachers', docId));
    return { id: docId };
}

// 공지(system/notice, noticeHistory) Firestore 쓰기 경계.
// window.MaumData(src/data/notices-repository.js)가 있으면 우선 쓰고, 없으면 직접 호출로 폴백한다.
function noticesRepoDeps() {
    return {
        db: window.db,
        doc: window.doc,
        collection: window.collection,
        setDoc: window.setDoc,
        updateDoc: window.updateDoc,
        deleteDoc: window.deleteDoc,
        addDoc: window.addDoc,
    };
}

// 교사 대시보드 전역 상태 관리
window.TeacherDashboard = {
    currentTab: 'today',
    teacherInfo: null,
    students: [],
    isAdminMode: false,
    filters: {
        school: '',
        grade: '',
        class: ''
    },
    cache: {
        emotionData: null,
        studentsData: null,
        teachersData: null,
        lastUpdate: {},
        
        // 캐시 유효성 검사 (AI 분석은 1시간, 일반 데이터는 5분)
        isValid(key) {
            const lastUpdate = this.lastUpdate[key];
            if (!lastUpdate) return false;
            
            // AI 분석 결과는 1시간간 유효
            const cacheTime = key.includes('ai_') ? 60 * 60 * 1000 : 5 * 60 * 1000;
            return (Date.now() - lastUpdate) < cacheTime;
        },
        
        // 캐시 설정
        set(key, data) {
            this[key] = data;
            this.lastUpdate[key] = Date.now();
        },
        
        // 캐시 가져오기
        get(key) {
            return this.isValid(key) ? this[key] : null;
        },
        
        // 캐시 초기화
        clear(key) {
            if (key) {
                this[key] = null;
                delete this.lastUpdate[key];
            } else {
                this.emotionData = null;
                this.studentsData = null;
                this.teachersData = null;
                this.lastUpdate = {};
            }
        }
    },
    
    // 탭 전환 함수
    showTab(tabName) {
        console.log(`탭 전환 요청: ${tabName}`);
        
        // 탭 버튼 활성화
        const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
        tabButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            }
        });
        
        // 탭 로드
        loadTab(tabName);
    }
};

/**
 * 교사 대시보드 메인 초기화 (t-main.js 전용)
 */
async function initializeTeacherDashboardMain() {
    console.log('🎯 initializeTeacherDashboardMain 함수 실행 시작');
    
    // 학생 모드에서는 교사 대시보드 초기화를 하지 않음
    if (window.AppState?.currentUser?.userType === 'student' || window.isTeacherViewMode) {
        console.log('학생 모드 또는 교사 뷰 모드 - 교사 대시보드 초기화 건너뜀');
        // 기본 교사 정보 설정 (오류 방지용)
        TeacherDashboard.teacherInfo = AppState.currentUser || {};
        TeacherDashboard.isAdminMode = false;
        return;
    }
    
    console.log('교사 대시보드 메인 초기화 시작');

        // 🔄 로그인 직후 최신 교사 정보 강제 가져오기 (교사 모드에서만)
    if (AppState.currentUser && AppState.currentUser.id && AppState.currentUser.userType !== 'student' && !window.isTeacherViewMode) {
        try {
            console.log('🔄 교사 대시보드 초기화 시 최신 정보 조회');
            const latestTeacherInfo = await getLatestTeacherInfo(AppState.currentUser.id);
            
            if (latestTeacherInfo) {
                console.log('🔄 최신 교사 정보로 강제 업데이트:', latestTeacherInfo);
                TeacherDashboard.teacherInfo = latestTeacherInfo;
                AppState.currentUser = latestTeacherInfo;
                window.AppState.currentUser = latestTeacherInfo;
                
                // 로컬스토리지도 최신 정보로 업데이트
                localStorage.setItem('currentUser', JSON.stringify(latestTeacherInfo));
            } else {
                console.log('🔄 최신 정보 조회 실패, 기존 정보 사용');
                TeacherDashboard.teacherInfo = AppState.currentUser;
            }
        } catch (error) {
            console.error('🔄 최신 교사 정보 조회 오류:', error);
            TeacherDashboard.teacherInfo = AppState.currentUser;
        }
    } else {
        TeacherDashboard.teacherInfo = AppState.currentUser;
    }
    
    // 관리자 모드 확인
    TeacherDashboard.isAdminMode = TeacherDashboard.teacherInfo.role === 'admin';
    
    // 관리자 필터 초기화
    if (TeacherDashboard.isAdminMode) {
        TeacherDashboard.filters = {
            school: '',
            grade: '',
            class: ''
        };
    } else {
        // 🔧 일반 교사 모드인 경우 필터 완전 초기화 (관리자 모드에서 남은 필터 제거)
        TeacherDashboard.filters = {
            school: '',
            grade: '',
            class: ''
        };
    }
    
    console.log('관리자 모드:', TeacherDashboard.isAdminMode);

    try {
        // 대시보드 레이아웃 생성
        createDashboardLayout();

        // 탭 이벤트 설정
        setupTabEvents();

        // 교사 정보 표시
        displayTeacherInfo();

        // 관리자 모드인 경우 추가 설정
        if (TeacherDashboard.isAdminMode) {
            await setupAdminMode();
        }

        // 첫 번째 탭 로드
        await loadTab('today');
        
        console.log('교사 대시보드 메인 초기화 완료');
        
    } catch (error) {
        console.error('교사 대시보드 레이아웃 초기화 오류:', error);
        throw error;
    }
    
    // 🔄 교사 정보 변경 감지를 위한 주기적 체크 (30초마다)
    // 학생 모드나 HTP 결과 보기 모드에서는 실행하지 않음
    if (TeacherDashboard.teacherInfo && TeacherDashboard.teacherInfo.id && !TeacherDashboard.isAdminMode && 
        !window.isTeacherViewMode && window.AppState?.currentUser?.userType !== 'student') {
        setInterval(async () => {
            try {
                const latestInfo = await getLatestTeacherInfo(TeacherDashboard.teacherInfo.id);
                if (latestInfo) {
                    // 정보가 변경되었는지 확인
                    const currentInfo = TeacherDashboard.teacherInfo;
                    const hasChanges = 
                        currentInfo.school !== latestInfo.school ||
                        currentInfo.grade !== latestInfo.grade ||
                        currentInfo.class !== latestInfo.class ||
                        currentInfo.name !== latestInfo.name;
                    
                    if (hasChanges) {
                        console.log('🔄 교사 정보 변경 감지됨, 자동 업데이트 실행');
                        
                        // 정보 업데이트
                        TeacherDashboard.teacherInfo = latestInfo;
                        window.AppState.currentUser = latestInfo;
                        localStorage.setItem('currentUser', JSON.stringify(latestInfo));
                        
                        // UI 새로고침
                        displayTeacherInfo();
                        refreshCurrentTab();
                        
                        // 사용자에게 알림
                        showNotification('관리자에 의해 교사 정보가 업데이트되었습니다.', 'info');
                    }
                }
            } catch (error) {
                console.warn('교사 정보 주기적 체크 실패:', error);
            }
        }, 30000); // 30초마다 체크
    }
}

// app.js에서 호출할 수 있도록 전역 함수로 등록 (이름 변경)
window.initializeTeacherDashboard = initializeTeacherDashboardMain;
console.log('✅ initializeTeacherDashboard 함수 전역 등록 완료:', typeof window.initializeTeacherDashboard, window.initializeTeacherDashboard.name);

/**
 * 대시보드 레이아웃 생성
 */
function createDashboardLayout() {
    const dashboardContainer = document.getElementById('teacher-dashboard');
    if (!dashboardContainer) return;

    // 관리자 모드인 경우 클래스 추가
    if (TeacherDashboard.isAdminMode) {
        dashboardContainer.classList.add('admin-mode');
        document.body.classList.add('admin-mode');
    }

    if (typeof window.mountTeacherShell === 'function') {
        window.mountTeacherShell(dashboardContainer, {
            tabs: getTeacherTabItems(),
            isAdminMode: TeacherDashboard.isAdminMode,
            currentTab: TeacherDashboard.currentTab || 'today',
            onHome: () => loadTab('today'),
            onTabClick: (tabName) => loadTab(tabName),
            onLogout: handleTeacherLogout
        });
        return;
    }

    dashboardContainer.innerHTML = `
        <!-- 헤더 영역 -->
        <header class="teacher-header">
            <div class="teacher-brand-section">
                <button class="brand-home-btn" onclick="loadTab('today')">
                    <i class="bx bx-compass brand-icon"></i>
                    <div class="dashboard-title-stack">
                        <h1 class="dashboard-title"><span class="brand-text">마음탐험대</span></h1>
                        <span class="dashboard-mode-label">${TeacherDashboard.isAdminMode ? '관리자 대시보드' : '교사 대시보드'}</span>
                    </div>
                </button>
            </div>
            <div class="teacher-right-section">
                <div class="teacher-details">
                    <span id="teacher-name"></span>
                    <span id="teacher-school"></span>
                    <span id="teacher-class"></span>
                </div>
                <button class="btn btn-secondary" id="teacher-logout-btn">
                    <i class='bx bx-log-out'></i> 로그아웃
                </button>
            </div>
        </header>

        <!-- 관리자 상단 컨트롤 패널 -->
        ${TeacherDashboard.isAdminMode ? createAdminControlPanel() : ''}

        <!-- 탭 네비게이션 -->
        <nav class="teacher-tabs ${TeacherDashboard.isAdminMode ? 'admin-tabs' : ''}">
            <div class="teacher-tabs-container">
                ${createTabButtons()}
            </div>
        </nav>

        <!-- 탭 콘텐츠 영역 -->
        <main class="teacher-content" id="tab-content">
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>로딩 중...</p>
            </div>
        </main>
    `;
}

/**
 * 관리자 상단 컨트롤 패널 생성
 */
function createAdminControlPanel() {
    return `
        <div class="admin-filters">
            <div class="admin-filters-container">
                <div class="admin-title">
                    <h2>🏫 통합 관리 시스템</h2>
                    <span class="admin-badge">관리자</span>
                </div>
                
                <div class="control-selectors">
                    <div class="selector-group">
                        <select id="admin-school-filter">
                            <option value="">학교 선택</option>
                        </select>
                    </div>
                    
                    <div class="selector-group">
                        <select id="admin-grade-filter">
                            <option value="">학년 선택</option>
                        </select>
                    </div>
                    
                    <div class="selector-group">
                        <select id="admin-class-filter">
                            <option value="">학급 선택</option>
                        </select>
                    </div>
                    
                    <button class="btn btn-primary" id="apply-admin-filters">
                        📊 적용
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * 탭 버튼 생성
 */
function createTabButtons() {
    if (TeacherDashboard.isAdminMode) {
        // 관리자 모드: 8개 탭 (설정 탭 추가)
        return `
            <button class="tab-btn active" data-tab="today">
                <i class='bx bx-sun'></i>
                <span>오늘 마음 날씨</span>
            </button>
            <button class="tab-btn" data-tab="students">
                <i class='bx bx-group'></i>
                <span>학생 관리</span>
            </button>
            <button class="tab-btn" data-tab="teacher-management">
                <i class='bx bx-user-check'></i>
                <span>교사 관리</span>
            </button>
            <button class="tab-btn" data-tab="school-management">
                <i class='bx bx-building'></i>
                <span>학교/학급 관리</span>
            </button>
            <button class="tab-btn" data-tab="analysis">
                <i class='bx bx-bar-chart'></i>
                <span>감정 분석</span>
            </button>
            <button class="tab-btn" data-tab="tests">
                <i class='bx bx-clipboard'></i>
                <span>검사 결과</span>
            </button>
            <button class="tab-btn" data-tab="relationships">
                <i class='bx bx-network-chart'></i>
                <span>교우관계</span>
            </button>
            <button class="tab-btn" data-tab="worry-board">
                <i class='bx bxs-binoculars'></i>
                <span>고민망원경</span>
            </button>
            <button class="tab-btn" data-tab="counseling">
                <i class='bx bx-conversation'></i>
                <span>상담 관리</span>
            </button>
            <button class="tab-btn" data-tab="resource-share">
                <i class='bx bx-book-open'></i>
                <span>수업 아이디어 공유터</span>
            </button>
            <button class="tab-btn" data-tab="growth-trend">
                <i class='bx bx-trending-up'></i>
                <span>성장 추이 분석</span>
            </button>
            <button class="tab-btn" data-tab="settings">
                <i class='bx bx-cog'></i>
                <span>시스템 관리</span>
            </button>
        `;
    } else {
        // 교사 모드: 8개 탭 (교우관계, 수업 아이디어 공유터 탭 추가)
        return `
            <button class="tab-btn active" data-tab="today">
                <i class='bx bx-sun'></i>
                <span>오늘 마음 날씨</span>
            </button>
            <button class="tab-btn" data-tab="students">
                <i class='bx bx-group'></i>
                <span>학생 관리</span>
            </button>
            <button class="tab-btn" data-tab="analysis">
                <i class='bx bx-bar-chart'></i>
                <span>감정 분석</span>
            </button>
            <button class="tab-btn" data-tab="tests">
                <i class='bx bx-clipboard'></i>
                <span>검사 결과</span>
            </button>
            <button class="tab-btn" data-tab="relationships">
                <i class='bx bx-network-chart'></i>
                <span>교우관계</span>
            </button>
            <button class="tab-btn" data-tab="worry-board">
                <i class='bx bxs-binoculars'></i>
                <span>고민망원경</span>
            </button>
            <button class="tab-btn" data-tab="counseling">
                <i class='bx bx-conversation'></i>
                <span>상담 관리</span>
            </button>
            <button class="tab-btn" data-tab="resource-share">
                <i class='bx bx-book-open'></i>
                <span>수업 아이디어 공유터</span>
            </button>
            <button class="tab-btn" data-tab="growth-trend">
                <i class='bx bx-trending-up'></i>
                <span>성장 추이 분석</span>
            </button>
            <button class="tab-btn" data-tab="settings">
                <i class='bx bx-cog'></i>
                <span>설정</span>
            </button>
        `;
    }
}

function getTeacherTabItems() {
    const template = document.createElement('template');
    template.innerHTML = createTabButtons();
    return Array.from(template.content.querySelectorAll('.tab-btn')).map((button) => {
        const icon = button.querySelector('i');
        const label = button.querySelector('span');
        return {
            id: button.dataset.tab,
            icon: icon ? icon.className : '',
            label: label ? label.textContent.trim() : button.dataset.tab
        };
    });
}

/**
 * 탭 이벤트 설정
 */
function setupTabEvents() {
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');

    if (!document.querySelector('.teacher-tabs[data-react-shell="true"]')) {
        tabButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                const tabName = this.dataset.tab;

                // 활성 탭 변경
                tabButtons.forEach(b => b.classList.remove('active'));
                this.classList.add('active');

                // 탭 로드
                loadTab(tabName);
            });
        });
    }

    // 로그아웃 버튼
    const logoutBtn = document.getElementById('teacher-logout-btn');
    if (logoutBtn && logoutBtn.dataset.reactHandler !== 'true') {
        logoutBtn.addEventListener('click', handleTeacherLogout);
    }

    // 관리자 필터 이벤트 설정
    if (TeacherDashboard.isAdminMode) {
        setupAdminFilterEvents();
    }
}

/**
 * 관리자 모드 설정
 */
async function setupAdminMode() {
    console.log('관리자 모드 설정 시작');

    try {
        // 학교 목록 로드
        await loadAdminSchoolOptions();
        
        // 관리자 필터 이벤트 설정
        setupAdminFilterEvents();

    } catch (error) {
        console.error('관리자 모드 설정 오류:', error);
    }
}

/**
 * 관리자 필터 이벤트 설정
 */
function setupAdminFilterEvents() {
    const schoolFilter = document.getElementById('admin-school-filter');
    const gradeFilter = document.getElementById('admin-grade-filter');
    const classFilter = document.getElementById('admin-class-filter');
    const applyBtn = document.getElementById('apply-admin-filters');

    if (schoolFilter) {
        schoolFilter.addEventListener('change', updateAdminGradeOptions);
    }
    
    if (gradeFilter) {
        gradeFilter.addEventListener('change', updateAdminClassOptions);
    }
    
    if (applyBtn) {
        applyBtn.addEventListener('click', applyAdminFilters);
    }
}

/**
 * 관리자 학교 옵션 로드
 */
async function loadAdminSchoolOptions() {
    try {
        const schools = await getSchoolList();
        const schoolFilter = document.getElementById('admin-school-filter');
        
        if (schoolFilter) {
            schoolFilter.innerHTML = '<option value="">학교 선택</option>';
            schools.forEach(school => {
                const option = document.createElement('option');
                option.value = school;
                option.textContent = school;
                schoolFilter.appendChild(option);
            });
        }
    } catch (error) {
        console.error('학교 옵션 로드 오류:', error);
    }
}

/**
 * 관리자 학년 옵션 업데이트
 */
async function updateAdminGradeOptions() {
    const school = document.getElementById('admin-school-filter').value;
    const gradeFilter = document.getElementById('admin-grade-filter');
    const classFilter = document.getElementById('admin-class-filter');

    // 초기화
    gradeFilter.innerHTML = '<option value="">학년 선택</option>';
    classFilter.innerHTML = '<option value="">학급 선택</option>';

    if (!school) return;

    try {
        const grades = await getGradesBySchool(school);
        grades.forEach(grade => {
            const option = document.createElement('option');
            option.value = grade;
            option.textContent = `${grade}학년`;
            gradeFilter.appendChild(option);
        });
    } catch (error) {
        console.error('학년 옵션 업데이트 오류:', error);
    }
}

/**
 * 관리자 학급 옵션 업데이트
 */
async function updateAdminClassOptions() {
    const school = document.getElementById('admin-school-filter').value;
    const grade = document.getElementById('admin-grade-filter').value;
    const classFilter = document.getElementById('admin-class-filter');

    // 초기화
    classFilter.innerHTML = '<option value="">학급 선택</option>';

    if (!school || !grade) return;

    try {
        const classes = await getClassesBySchoolAndGrade(school, grade);
        classes.forEach(cls => {
            const option = document.createElement('option');
            option.value = cls;
            option.textContent = `${cls}반`;
            classFilter.appendChild(option);
        });
    } catch (error) {
        console.error('학급 옵션 업데이트 오류:', error);
    }
}

/**
 * 관리자 필터 적용
 */
async function applyAdminFilters() {
    const school = document.getElementById('admin-school-filter').value;
    const grade = document.getElementById('admin-grade-filter').value;
    const classNum = document.getElementById('admin-class-filter').value;

    // 필터 상태 업데이트
    TeacherDashboard.filters = {
        school: school,
        grade: grade,
        class: classNum
    };

    console.log('🔥 관리자 필터 적용:', TeacherDashboard.filters);

    // 캐시 초기화
    TeacherDashboard.cache.clear();
    
    // AI 전략 생성 플래그 초기화 (관리자 필터 적용 시)
    if (window.AnalysisModule && window.AnalysisModule.state) {
        window.AnalysisModule.state.aiStrategyGenerating = false;
        delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
        console.log('🔥 관리자 필터 적용 - AI 플래그 초기화');
    }

    // 🔄 현재 활성화된 탭을 즉시 새로고침
    if (TeacherDashboard.currentTab) {
        console.log(`🔥 현재 탭 (${TeacherDashboard.currentTab}) 즉시 새로고침`);
        
        // 짧은 지연 후 새로고침 (UI 업데이트 완료 대기)
        setTimeout(async () => {
            await refreshCurrentTab();
        }, 100);
    }

    // 성공 알림
    showNotification(`필터 적용: ${school || '전체'} ${grade ? grade+'학년' : ''} ${classNum ? classNum+'반' : ''}`, 'success');
    
    // 🔄 필터 변경 이벤트 발송 (다른 모듈에서 감지할 수 있도록)
    window.dispatchEvent(new CustomEvent('adminFiltersChanged', {
        detail: TeacherDashboard.filters
    }));
}

/**
 * 📊 관리자 필터 업데이트 및 탭 새로고침
 * 학교명 변경이나 소속 변경 후 필터와 탭을 모두 업데이트
 */
async function refreshAdminFiltersAndTabs() {
    try {
        console.log('📊 관리자 필터 및 탭 업데이트 시작');
        
        // 1. 관리자 필터의 학교 목록 업데이트
        if (TeacherDashboard.isAdminMode) {
            console.log('📊 관리자 모드: 학교 필터 업데이트');
            await loadAdminSchoolOptions();
            
            // 2. 현재 선택된 필터가 유효한지 확인하고 초기화
            const schoolFilter = document.getElementById('admin-school-filter');
            const gradeFilter = document.getElementById('admin-grade-filter');
            const classFilter = document.getElementById('admin-class-filter');
            
            if (schoolFilter && gradeFilter && classFilter) {
                // 현재 선택된 학교가 여전히 존재하는지 확인
                const currentSchool = schoolFilter.value;
                const schoolExists = [...schoolFilter.options].some(option => option.value === currentSchool);
                
                if (!schoolExists) {
                    // 선택된 학교가 더 이상 존재하지 않으면 필터 초기화
                    schoolFilter.value = '';
                    gradeFilter.innerHTML = '<option value="">학년 선택</option>';
                    classFilter.innerHTML = '<option value="">학급 선택</option>';
                    
                    // 필터 상태도 초기화
                    TeacherDashboard.filters = {
                        school: '',
                        grade: '',
                        class: ''
                    };
                    
                    console.log('📊 기존 선택 학교가 삭제됨 - 필터 초기화');
                }
            }
        }
        
        // 3. 교사 관리 탭의 학교 필터도 업데이트
        if (typeof updateSchoolFilter === 'function') {
            updateSchoolFilter();
        }
        
        // 4. 고민망원경 모듈의 학교 선택기도 업데이트
        if (window.populateSchoolSelector && typeof window.populateSchoolSelector === 'function') {
            await window.populateSchoolSelector();
        }
        
        // 5. 대시보드 고민망원경 필터 표시 업데이트 (있는 경우)
        if (typeof updateDashboardFilterDisplay === 'function') {
            console.log('📊 대시보드 고민망원경 필터 표시 업데이트');
            setTimeout(() => updateDashboardFilterDisplay(), 100);
        }
        
        // 6. 캐시 초기화
        TeacherDashboard.cache.clear();
        
        // 7. 현재 활성화된 탭 새로고침
        await refreshCurrentTab();
        
        console.log('📊 관리자 필터 및 탭 업데이트 완료');
        
    } catch (error) {
        console.error('📊 필터 업데이트 오류:', error);
        // 오류가 발생해도 최소한 현재 탭은 새로고침
        await refreshCurrentTab();
    }
}

/**
 * 현재 활성화된 탭 새로고침
 */
async function refreshCurrentTab() {
    if (!TeacherDashboard.currentTab) {
        console.warn('새로고침할 현재 탭이 없습니다.');
        return;
    }

    console.log(`🔄 탭 새로고침: ${TeacherDashboard.currentTab}`);
    
    try {
        // 현재 탭 다시 로드
        await loadTab(TeacherDashboard.currentTab);
    } catch (error) {
        console.error('탭 새로고침 오류:', error);
        showNotification('탭 새로고침 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 탭 로드
 */
async function loadTab(tabName) {
    TeacherDashboard.currentTab = tabName;
    
    // 탭 전환 시 상담 탭이 아닌 경우 자동 새로고침 중지
    if (tabName !== 'counseling' && typeof window.stopAutoRefresh === 'function') {
        window.stopAutoRefresh();
    }
    
    const contentArea = document.getElementById('tab-content');
    if (!contentArea) return;

    // 탭별 로딩 메시지
    const loadingMessages = {
        'today': TeacherDashboard.isAdminMode ? '전체 현황을 확인하는 중' : '오늘의 마음 날씨를 확인하는 중',
        'students': '학생 정보를 불러오는 중',
        'teacher-management': '교사 정보를 불러오는 중',
        'analysis': '감정 분석 데이터를 처리하는 중',
        'tests': '검사 결과를 분석하는 중',
        'relationships': '교우관계 데이터를 분석하는 중',
        'worry-board': '고민망원경 게시판을 로딩하는 중',
        'counseling': '상담 정보를 불러오는 중',
        'resource-share': '수업 아이디어 공유터를 불러오는 중',
        'growth-trend': '성장 추이 분석 데이터를 처리하는 중',
        'settings': TeacherDashboard.isAdminMode ? '관리자 설정을 불러오는 중' : '개인 설정을 불러오는 중'
    };

    const loadingSubTexts = [
        '학생들의 마음을 살펴보고 있어요',
        '데이터를 정리하고 있어요',
        '최신 정보로 업데이트 중이에요',
        '분석 결과를 준비하고 있어요',
        '잠시만 기다려주세요'
    ];

    const randomSubText = loadingSubTexts[Math.floor(Math.random() * loadingSubTexts.length)];
    const loadingText = loadingMessages[tabName] || '데이터를 불러오는 중';

    // 콘텐츠 영역 높이를 미리 설정하여 화면 크기 변화 방지
    contentArea.style.minHeight = 'calc(100vh - 200px)';
    
    // 동적 로딩 UI 표시
    contentArea.innerHTML = `
        <div class="teacher-loading">
            <div class="teacher-loading-spinner"></div>
            <div class="teacher-loading-text">
                ${loadingText}
                <div class="teacher-loading-dots">
                    <div class="dot"></div>
                    <div class="dot"></div>
                    <div class="dot"></div>
                </div>
            </div>
            <div class="teacher-loading-subtext">${randomSubText}</div>
        </div>
    `;

    // 탭 전환 효과 추가 (opacity 변경 대신 다른 방법 사용)
    contentArea.classList.add('loading');

    try {
        // Firebase 연결 상태 확인
        if (!window.db || !window.collection || !window.getDocs) {
            throw new Error('Firebase 데이터베이스가 연결되지 않았습니다. 페이지를 새로고침해주세요.');
        }

        // 교사 정보 확인
        if (!TeacherDashboard.teacherInfo) {
            throw new Error('교사 정보를 찾을 수 없습니다. 다시 로그인해주세요.');
        }

        // 탭별 콘텐츠 렌더링
        switch (tabName) {
            case 'today':
                if (typeof window.renderTodayTab === 'function') {
                    await window.renderTodayTab();
                } else {
                    throw new Error('오늘 마음 날씨 탭을 불러올 수 없습니다.');
                }
                break;

            case 'students':
                if (typeof window.renderStudentsTab === 'function') {
                    await window.renderStudentsTab();
                } else {
                    contentArea.innerHTML = '<p>학생 관리 탭 준비 중...</p>';
                }
                break;

            case 'teacher-management':
                await renderTeacherManagementTab();
                break;

            case 'school-management':
                await renderSchoolManagementTab();
                break;

            case 'analysis':
                if (typeof window.renderAnalysisTab === 'function') {
                    await window.renderAnalysisTab();
                } else {
                    throw new Error('감정 분석 탭을 불러올 수 없습니다.');
                }
                break;

            case 'tests':
                if (typeof window.renderTestsTab === 'function') {
                    await window.renderTestsTab();
                } else {
                    throw new Error('검사 결과 탭을 불러올 수 없습니다.');
                }
                break;

            case 'relationships':
                // 🔧 수정: 교우관계 탭은 즉시 렌더링 (전체 화면 스피너 제거)
                contentArea.classList.remove('loading');
                await renderRelationshipsTab();
                break;

            case 'worry-board':
                await renderWorryBoardTab();
                break;

            case 'counseling':
                if (typeof window.renderCounselingTab === 'function') {
                    await window.renderCounselingTab();
                } else {
                    throw new Error('상담 관리 탭을 불러올 수 없습니다.');
                }
                break;

            case 'resource-share':
                if (typeof window.renderResourceShareTab === 'function') {
                    await window.renderResourceShareTab();
                } else {
                    contentArea.innerHTML = '<p>수업 아이디어 공유터 탭 준비 중...</p>';
                }
                break;

            case 'growth-trend':
                if (typeof window.renderGrowthTrendTab === 'function') {
                    await window.renderGrowthTrendTab();
                } else {
                    throw new Error('성장 추이 분석 탭을 불러올 수 없습니다.');
                }
                break;

            case 'settings':
                await renderSettingsTab();
                break;

            default:
                contentArea.innerHTML = '<p>잘못된 탭입니다.</p>';
        }
    } catch (error) {
        console.error('❌ 탭 로드 오류:', error);
        
        // 상세한 오류 분석
        let errorMessage = error.message;
        let solution = '다시 시도를 눌러주세요.';
        
        if (error.message.includes('Firebase')) {
            solution = '페이지를 새로고침한 후 다시 시도해주세요.';
        } else if (error.message.includes('교사 정보')) {
            solution = '다시 로그인해주세요.';
        } else if (error.message.includes('permission') || error.message.includes('권한')) {
            solution = '로그인 상태를 확인하고 다시 시도해주세요.';
        }
        
        contentArea.innerHTML = `
            <div class="error-container" style="min-height: calc(100vh - 250px);">
                <div class="error-icon">😔</div>
                <h3>${tabName} 탭을 불러올 수 없어요</h3>
                <p class="error-message">${errorMessage}</p>
                <p class="error-solution">${solution}</p>
                <div class="error-actions">
                    <button class="btn btn-primary" onclick="loadTab('${tabName}')" style="margin-right: 10px;">
                        🔄 다시 시도
                    </button>
                    <button class="btn btn-secondary" onclick="location.reload()">
                        🔄 페이지 새로고침
                    </button>
                    <button class="btn btn-outline" onclick="TeacherDashboard.showTab('today')" style="margin-left: 10px;">
                        🏠 홈으로
                    </button>
                </div>
                <details class="error-details" style="margin-top: 20px;">
                    <summary style="cursor: pointer; color: #666;">기술적 세부사항</summary>
                    <pre style="background: #f5f5f5; padding: 10px; margin-top: 10px; font-size: 0.8rem;">${error.stack || error.message}</pre>
                </details>
            </div>
        `;
    } finally {
        // 로딩 상태 즉시 제거 (높이는 유지)
        contentArea.classList.remove('loading');
        // 최소 높이는 콘텐츠 로드 후에도 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
    }
}

/**
 * 교사 관리 탭 렌더링
 */
async function renderTeacherManagementTab() {
    const contentArea = document.getElementById('tab-content');

    try {
        // 관리자가 아닌 경우 접근 제한
        if (!TeacherDashboard.isAdminMode) {
            contentArea.innerHTML = `
                <div class="access-denied">
                    <i class='bx bx-lock'></i>
                    <h3>접근 권한이 없습니다</h3>
                    <p>교사 관리 기능은 관리자만 사용할 수 있습니다.</p>
                </div>
            `;
            return;
        }

        // 교사 관리 컨테이너 생성
        contentArea.innerHTML = `
            <div id="t-management">
                <div class="loading-container">
                    <div class="loading-spinner"></div>
                    <p>교사 관리 시스템을 초기화하는 중...</p>
                </div>
            </div>
        `;

        // 교사 관리 모듈 초기화
        if (typeof window.initTeacherManagement === 'function') {
            await window.initTeacherManagement();
        } else {
            // t-teacher-management.js가 로드되지 않은 경우
            console.error("initTeacherManagement 함수를 찾을 수 없습니다. 스크립트가 로드되었는지 확인하세요.");
            contentArea.innerHTML = `
                <div class="error-container">
                    <p>교사 관리 모듈을 불러오는 데 실패했습니다.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('교사 관리 탭 렌더링 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container">
                <i class='bx bx-error-circle'></i>
                <p>교사 관리 탭을 불러오는 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="renderTeacherManagementTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 학교/학급 관리 탭 렌더링
 */
async function renderSchoolManagementTab() {
    const contentArea = document.getElementById('tab-content');

    try {
        // 콘텐츠 영역 최소 높이 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
        
        // 관리자가 아닌 경우 접근 제한
        if (!TeacherDashboard.isAdminMode) {
            contentArea.innerHTML = `
                <div class="access-denied" style="min-height: calc(100vh - 250px);">
                    <i class='bx bx-lock'></i>
                    <h3>접근 권한이 없습니다</h3>
                    <p>학교/학급 관리 기능은 관리자만 사용할 수 있습니다.</p>
                </div>
            `;
            return;
        }

        // 학교/학급 정보 로드
        const schools = await getSchoolList();
        
        contentArea.innerHTML = `
            <div class="school-management-container" style="min-height: calc(100vh - 250px);">
                <!-- 📋 통일된 헤더 디자인 적용 -->
                <div class="analysis-header teacher-header-unified app-shell__teacher-header">
                    <div class="header-content">
                        <div class="title-section">
                            <h2 class="page-title">
                                <i class='bx bx-building'></i> 학교/학급 관리
                            </h2>
                            <p class="page-subtitle">교사와 학생의 소속 정보를 일괄 관리하고 학교별 현황을 확인해보세요</p>
                        </div>
                        <div class="header-actions">
                            <!-- 필요시 추후 액션 버튼 추가 -->
                        </div>
                    </div>
                </div>

                <!-- 📏 다른 탭과 동일한 여백 적용 -->
                <div class="tab-main-content">

                <!-- 학교 목록 및 통계 -->
                <div class="school-overview-section">
                    <div class="section-header">
                        <h3>📊 학교별 현황</h3>
                        <span class="section-description">각 학교의 교사, 학생, 학급 현황을 한눈에 확인하세요</span>
                    </div>
                    
                    <div class="schools-grid" id="schools-grid">
                        <!-- 학교별 정보 카드가 여기에 생성됩니다 -->
                    </div>
                </div>

                <!-- 개별 관리 도구 -->
                <div class="individual-management-section">
                    <div class="section-header">
                        <h3>⚙️ 개별 관리 도구</h3>
                    </div>
                    
                    <div class="management-tools-grid">
                        <div class="tool-card">
                            <div class="tool-icon">👨‍🏫</div>
                            <h4>교사 소속 변경</h4>
                            <p>개별 교사의 소속 학교/학년/반을 변경합니다</p>
                            <button class="btn btn-secondary" onclick="openTeacherTransferModal()">교사 이전</button>
                        </div>
                        
                        <div class="tool-card">
                            <div class="tool-icon">👥</div>
                            <h4>학생 소속 변경</h4>
                            <p>개별 학생의 소속 학교/학년/반을 변경합니다</p>
                            <button class="btn btn-secondary" onclick="openStudentTransferModal()">학생 이전</button>
                        </div>
                        
                        <div class="tool-card">
                            <div class="tool-icon">🏫</div>
                            <h4>학교명 변경</h4>
                            <p>학교명을 변경하고 관련 데이터를 일괄 업데이트합니다</p>
                            <button class="btn btn-secondary" onclick="openSchoolRenameModal()">학교명 변경</button>
                        </div>
                    </div>
                </div>
                </div> <!-- tab-main-content 닫기 -->
            </div>
        `;

        // 학교별 정보 카드 렌더링
        await renderSchoolCards(schools);

    } catch (error) {
        console.error('학교 관리 탭 렌더링 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container" style="min-height: calc(100vh - 250px);">
                <i class='bx bx-error-circle'></i>
                <p>학교 관리 탭을 불러오는 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="renderSchoolManagementTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 학교별 정보 카드 렌더링
 */
async function renderSchoolCards(schools) {
    const gridContainer = document.getElementById('schools-grid');
    if (!gridContainer) return;

    try {
        const cards = await Promise.all(schools.map(async (school) => {
            const stats = await getSchoolStats(school);
            
            return `
                <div class="school-card">
                    <div class="school-card-header">
                        <h4>${school}</h4>
                        <div class="school-actions">
                            <span class="status-badge active">운영중</span>
                            <button class="btn btn-danger btn-sm" onclick="deleteSchoolData('${school}')" title="학교 전체 삭제">
                                <i class='bx bx-trash'></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="school-stats">
                        <div class="stat-item">
                            <div class="stat-icon">👨‍🏫</div>
                            <div class="stat-content">
                                <span class="stat-value">${stats.teachers}</span>
                                <span class="stat-label">교사</span>
                            </div>
                        </div>
                        
                        <div class="stat-item">
                            <div class="stat-icon">👥</div>
                            <div class="stat-content">
                                <span class="stat-value">${stats.students}</span>
                                <span class="stat-label">학생</span>
                            </div>
                        </div>
                        
                        <div class="stat-item">
                            <div class="stat-icon">📚</div>
                            <div class="stat-content">
                                <span class="stat-value">${stats.classes}</span>
                                <span class="stat-label">학급</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="school-grades">
                        <span class="grades-label">학년:</span>
                        <div class="grades-list">
                            ${stats.grades.length > 0 
                                ? stats.grades.map(grade => `<span class="grade-badge">${grade}학년</span>`).join('')
                                : '<span class="no-data">등록된 학년 없음</span>'
                            }
                        </div>
                    </div>
                    
                    <div class="school-summary">
                        <p class="summary-text">
                            <i class='bx bx-info-circle'></i>
                            총 ${stats.students}명의 학생이 ${stats.classes}개 학급에서 학습 중
                        </p>
                    </div>
                </div>
            `;
        }));

        gridContainer.innerHTML = cards.join('');

    } catch (error) {
        console.error('학교 카드 렌더링 오류:', error);
        gridContainer.innerHTML = `
            <div class="error-message">
                <p>학교 정보를 불러오는 중 오류가 발생했습니다.</p>
            </div>
        `;
    }
}

/**
 * 학교별 통계 정보 가져오기
 */
async function getSchoolStats(school) {
    try {
        // 교사 수 계산
        const teacherDocs = await queryTeachersPreferRepo([['school', '==', school]]);
        const teachers = teacherDocs.length;

        // 학생 수 계산
        const studentDocs = await queryStudentsPreferRepo([['school', '==', school]]);
        const students = studentDocs.length;

        // 학년 및 학급 정보 수집
        const gradesSet = new Set();
        const classesSet = new Set();

        studentDocs.forEach(data => {
            if (data.grade) gradesSet.add(data.grade);
            if (data.grade && data.class) {
                classesSet.add(`${data.grade}-${data.class}`);
            }
        });

        return {
            teachers,
            students,
            grades: Array.from(gradesSet).sort(),
            classes: classesSet.size
        };

    } catch (error) {
        console.error('학교 통계 조회 오류:', error);
        return {
            teachers: 0,
            students: 0,
            grades: [],
            classes: 0
        };
    }
}

/**
 * 설정 탭 렌더링
 */
async function renderSettingsTab() {
    const contentArea = document.getElementById('tab-content');
    
    try {
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;
        
                // 관리자 모드와 교사 모드 구분
        if (TeacherDashboard.isAdminMode) {
            // 초기 로딩 시에는 기본값으로 빠르게 표시하고 백그라운드에서 로드
            const systemStats = {
                teachers: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>',
                students: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>',
                schools: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>',
                emotions: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>'
            };
            const apiStatus = '<i class="bx bx-time"></i> API 상태 확인 중...';
            
            // 관리자 전용 설정 - 데이터와 함께 렌더링 (로딩 화면 생략)
            contentArea.innerHTML = `
                <!-- 관리자 전용 헤더 -->
                <div class="analysis-header teacher-header-unified app-shell__teacher-header">
                    <div class="header-content">
                        <div class="title-section">
                            <h2 class="page-title">
                                <i class='bx bx-shield-check'></i> 시스템 관리
                            </h2>
                            <p class="page-subtitle">시스템 전체 설정 및 관리자 도구를 제공합니다</p>
                        </div>
                    </div>
                    <div class="header-actions">
                        <!-- 헤더 액션 제거됨 -->
                    </div>
                </div>

                <!-- 관리자 메인 콘텐츠 -->
                <div class="tab-main-content">
                    <div class="settings-grid">
                        <!-- 시스템 통계 -->
                        <div class="settings-card system-stats-card">
                            <div class="card-header">
                                <div class="header-icon stats-icon">
                                    <i class='bx bx-bar-chart-alt-2'></i>
                                </div>
                                <div class="header-content">
                                    <h3>시스템 통계</h3>
                                    <p>전체 시스템 사용 현황</p>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="stats-grid" id="system-stats">
                                    <div class="stat-item">
                                        <div class="stat-value" id="total-teachers">${systemStats.teachers}</div>
                                        <div class="stat-label">등록된 교사</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value" id="total-students">${systemStats.students}</div>
                                        <div class="stat-label">등록된 학생</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value" id="total-schools">${systemStats.schools}</div>
                                        <div class="stat-label">참여 학교</div>
                                    </div>
                                    <div class="stat-item">
                                        <div class="stat-value" id="total-emotions">${systemStats.emotions}</div>
                                        <div class="stat-label">감정 기록</div>
                                    </div>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-primary" onclick="refreshSystemStats()">
                                        <i class='bx bx-refresh'></i> 새로고침
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- API 키 통합 관리 -->
                        <div class="settings-card api-management-card">
                            <div class="card-header">
                                <div class="header-icon api-management-icon">
                                    <i class='bx bx-key'></i>
                                </div>
                                <div class="header-content">
                                    <h3>API 키 관리</h3>
                                    <p>시스템 전체 API 키 설정</p>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="form-group">
                                    <label for="system-api-key">시스템 기본 API 키(제미나이)</label>
                                    <input type="password" id="system-api-key" value="${window.AppState.apiKey || ''}" placeholder="Google Gemini API 키">
                                    <small class="form-hint">교사 개인 API 키가 없을 때 사용되는 시스템 기본 API 키입니다. 변경 시 모든 모듈에 즉시 반영됩니다.</small>
                                </div>
                                <div class="api-status" id="api-status">
                                    ${apiStatus}
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-primary" onclick="updateSystemApiKey()">
                                        <i class='bx bx-save'></i> 저장
                                    </button>
                                    <button class="btn btn-secondary" onclick="testApiKey()">
                                        <i class='bx bx-test-tube'></i> 테스트
                                    </button>
                                </div>
                            </div>
                        </div>



                        <!-- 데이터 정리 도구 -->
                        <div class="settings-card data-cleanup-card">
                            <div class="card-header">
                                <div class="header-icon data-cleanup-icon">
                                    <i class='bx bx-data'></i>
                                </div>
                                <div class="header-content">
                                    <h3>데이터 정리 도구</h3>
                                    <p>데이터 타입 일관성 및 연결 문제 해결</p>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="form-group">
                                                        <label>🔗 학생 데이터 재연결</label>
                    <p class="form-hint">이름 변경 등으로 연결이 끊어진 학생의 감정기록, 검사결과를 다시 연결합니다.</p>
                    <div class="warning-box" style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 10px; border-radius: 5px; margin: 10px 0; font-size: 13px;">
                        <strong>⚠️ 고민게시판 안전 모드:</strong> 고민게시판 글은 authorId가 일치하는 경우에만 재연결됩니다. 
                        다른 학생의 글이 잘못 연결되는 것을 방지합니다.
                    </div>
                                    <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                                        <button class="btn btn-primary" onclick="openStudentDataReconnectionModal()" style="flex: 1;">
                                            <i class='bx bx-link'></i> 학생 데이터 재연결
                                        </button>
                                        <button class="btn btn-secondary" onclick="scanOrphanedData()" style="flex: 1;">
                                            <i class='bx bx-search-alt'></i> 연결 끊어진 데이터 찾기
                                        </button>
                                    </div>
                                </div>
                                
                                
                                <div class="form-group">
                                    <label>상담기록 학생 이름 업데이트</label>
                                    <p class="form-hint">학생 이름이 변경된 경우, 기존 상담기록의 이름을 현재 학생 정보로 일괄 업데이트합니다.</p>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-primary" onclick="updateAllCounselingRecordNames()" style="margin-bottom: 10px; width: 100%;">
                                        <i class='bx bx-refresh'></i> 상담기록 이름 일괄 업데이트
                                    </button>
                                </div>
                                
                                <div class="form-group" style="margin-top: 20px;">
                                    <label>교사-학생 연결 문제 해결</label>
                                    <p class="form-hint">교사와 학생의 학년/반 데이터 타입 불일치를 수정합니다. (문자열 ↔ 숫자 타입 통일)</p>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-success" onclick="fixAllDataToStringConsistency()" style="margin-bottom: 10px; width: 100%;">
                                        <i class='bx bx-text'></i> 🔥 전체 데이터 문자열 통일 (권장)
                                    </button>
                                    <div style="display: flex; gap: 10px; margin-bottom: 10px;">
                                        <button class="btn btn-warning" onclick="fixDataTypeConsistency()">
                                            <i class='bx bx-wrench'></i> 숫자 통일 (구버전)
                                        </button>
                                        <button class="btn btn-secondary" onclick="fixGradeToStringConsistency()">
                                            <i class='bx bx-check-circle'></i> 학년만 문자열
                                        </button>
                                    </div>
                                    <button class="btn btn-info" onclick="checkDataTypeStatus()" style="width: 100%;">
                                        <i class='bx bx-search'></i> 현재 상태 확인
                                    </button>
                                </div>
                                <div id="data-cleanup-result" style="margin-top: 15px;"></div>
                            </div>
                        </div>

                        <!-- 관리자 계정 설정 -->
                        <div class="settings-card admin-account-card">
                            <div class="card-header">
                                <div class="header-icon admin-account-icon">
                                    <i class='bx bx-user-circle'></i>
                                </div>
                                <div class="header-content">
                                    <h3>관리자 계정</h3>
                                    <p>관리자 개인 정보 관리</p>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="form-group">
                                    <label for="admin-name">관리자 이름</label>
                                    <input type="text" id="admin-name" value="" placeholder="관리자 이름">
                                </div>
                                <div class="form-group">
                                    <label for="admin-current-password">현재 비밀번호</label>
                                    <input type="password" id="admin-current-password" placeholder="현재 비밀번호">
                                </div>
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="admin-new-password">새 비밀번호</label>
                                        <input type="password" id="admin-new-password" placeholder="새 비밀번호">
                                    </div>
                                    <div class="form-group">
                                        <label for="admin-confirm-password">비밀번호 확인</label>
                                        <input type="password" id="admin-confirm-password" placeholder="비밀번호 확인">
                                    </div>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-primary" onclick="updateAdminAccount()">
                                        <i class='bx bx-save'></i> 저장
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- 안내 팝업 관리 카드 -->
                        <div class="settings-card" style="grid-column: 1 / -1;">
                            <div class="card-header">
                                <div class="header-icon" style="background: linear-gradient(135deg,#667eea,#764ba2);">
                                    <i class='bx bx-bell'></i>
                                </div>
                                <div class="header-content">
                                    <h3>안내 팝업 관리</h3>
                                    <p>로그인 시 학생·교사에게 일괄 표시되는 공지 팝업 설정</p>
                                </div>
                            </div>
                            <div class="card-body">
                                <div style="display:grid;grid-template-columns:2fr 3fr;gap:32px;align-items:start;">

                                    <!-- 왼쪽: 팝업 설정 폼 -->
                                    <div>
                                        <div class="form-group" style="display:flex;align-items:center;justify-content:space-between;background:#f7f8ff;padding:14px 18px;border-radius:10px;border:1px solid #e8ecff;">
                                            <div>
                                                <label style="margin:0;font-weight:700;color:#333;">팝업 활성화</label>
                                                <p style="margin:4px 0 0;font-size:0.82rem;color:#888;">비활성화 시 로그인해도 팝업이 표시되지 않습니다.</p>
                                            </div>
                                            <label style="position:relative;display:inline-block;width:52px;height:28px;cursor:pointer;">
                                                <input type="checkbox" id="notice-active-toggle" style="opacity:0;width:0;height:0;">
                                                <span id="notice-toggle-track" style="position:absolute;top:0;left:0;right:0;bottom:0;background:#ccc;border-radius:28px;transition:0.3s;"></span>
                                                <span id="notice-toggle-thumb" style="position:absolute;top:3px;left:3px;width:22px;height:22px;background:white;border-radius:50%;transition:0.3s;box-shadow:0 1px 4px rgba(0,0,0,0.25);"></span>
                                            </label>
                                        </div>
                                        <div class="form-group" style="margin-top:18px;">
                                            <label for="notice-target">공지 대상</label>
                                            <select id="notice-target" style="width:100%;padding:10px 14px;border:1.5px solid #dde1f0;border-radius:8px;font-size:0.9rem;">
                                                <option value="all">전체 (학생 + 교사)</option>
                                                <option value="student">학생만</option>
                                                <option value="teacher">교사만</option>
                                            </select>
                                        </div>
                                        <div class="form-row" style="margin-top:4px;">
                                            <div class="form-group">
                                                <label for="notice-start-date">시작일</label>
                                                <input type="date" id="notice-start-date" style="width:100%;padding:10px 14px;border:1.5px solid #dde1f0;border-radius:8px;font-size:0.9rem;">
                                            </div>
                                            <div class="form-group">
                                                <label for="notice-end-date">종료일</label>
                                                <input type="date" id="notice-end-date" style="width:100%;padding:10px 14px;border:1.5px solid #dde1f0;border-radius:8px;font-size:0.9rem;">
                                                <small class="form-hint">기간을 비워두면 항상 표시됩니다.</small>
                                            </div>
                                        </div>
                                        <div class="form-group" style="margin-top:4px;">
                                            <label for="notice-title">팝업 제목</label>
                                            <input type="text" id="notice-title" placeholder="예: 마음탐험대 이용 안내" style="width:100%;padding:10px 14px;border:1.5px solid #dde1f0;border-radius:8px;font-size:0.9rem;box-sizing:border-box;">
                                        </div>
                                        <div class="form-group" style="margin-top:4px;">
                                            <label for="notice-content">팝업 내용</label>
                                            <textarea id="notice-content" rows="6" placeholder="학생과 교사에게 전달할 내용을 입력하세요." style="width:100%;padding:12px 14px;border:1.5px solid #dde1f0;border-radius:8px;font-size:0.9rem;resize:vertical;font-family:'Noto Sans KR',sans-serif;line-height:1.7;box-sizing:border-box;"></textarea>
                                        </div>
                                        <div class="card-actions" style="display:flex;gap:10px;flex-wrap:wrap;">
                                            <button class="btn btn-secondary" onclick="previewNoticePopup()" style="flex:1;min-width:120px;">
                                                <i class='bx bx-show'></i> 미리보기
                                            </button>
                                            <button class="btn btn-danger" onclick="deleteNoticeSettings()" style="flex:1;min-width:120px;background:#dc3545;color:white;border:none;">
                                                <i class='bx bx-trash'></i> 공지 삭제
                                            </button>
                                            <button class="btn btn-primary" onclick="saveNoticeSettings()" style="flex:2;min-width:160px;">
                                                <i class='bx bx-save'></i> 저장 및 적용
                                            </button>
                                        </div>
                                        <div id="notice-save-result" style="margin-top:12px;"></div>
                                    </div>

                                    <!-- 오른쪽: 발송 이력 -->
                                    <div style="border-left:1.5px solid #e8ecff;padding-left:32px;">
                                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <i class='bx bx-history' style="color:#667eea;font-size:1.1rem;"></i>
                                                <span style="font-weight:700;color:#333;font-size:0.95rem;">발송 이력</span>
                                                <span id="notice-history-count" style="background:#667eea;color:white;font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:20px;">0</span>
                                            </div>
                                            <div style="display:flex;gap:6px;">
                                                <button onclick="stopCurrentNotice()" id="notice-stop-btn" style="background:none;border:1.5px solid #ffcdd2;color:#e53935;border-radius:8px;padding:5px 12px;font-size:0.8rem;cursor:pointer;display:flex;align-items:center;gap:5px;font-family:'Noto Sans KR',sans-serif;">
                                                    <i class='bx bx-stop-circle'></i> 공지 중지
                                                </button>
                                                <button onclick="loadNoticeHistory()" style="background:none;border:1.5px solid #dde1f0;color:#888;border-radius:8px;padding:5px 12px;font-size:0.8rem;cursor:pointer;display:flex;align-items:center;gap:5px;font-family:'Noto Sans KR',sans-serif;">
                                                    <i class='bx bx-refresh'></i> 새로고침
                                                </button>
                                            </div>
                                        </div>
                                        <div id="notice-history-list" style="max-height:520px;overflow-y:auto;">
                                            <div style="text-align:center;color:#bbb;padding:30px 0;font-size:0.875rem;">이력을 불러오는 중...</div>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            `;
            
            // 관리자 전용 이벤트 설정만 실행
            setupAdminSettingsEvents();
            
            // 백그라운드에서 실제 데이터 로드 (비동기, 화면 렌더링을 방해하지 않음)
            setTimeout(() => {
                loadSystemStatsInBackground();
                checkApiStatusInBackground();
                loadAdminAccountInBackground();
                loadNoticeInBackground();
            }, 100);

            
        } else {
            // 교사 개인 설정 (기존 코드)
            contentArea.innerHTML = `
                <!-- 교사 개인 설정 헤더 -->
                <div class="analysis-header">
                    <div class="header-content">
                        <div class="title-section">
                            <h2 class="page-title">
                                <i class='bx bx-cog'></i> 개인 설정
                            </h2>
                            <p class="page-subtitle">개인정보 수정, 보안 설정, 계정 관리를 할 수 있습니다</p>
                        </div>
                    </div>
                    <div class="header-actions">
                         <button class="btn btn-danger" onclick="deleteTeacherAccount()" style="background-color: #dc3545;">
                             <i class='bx bx-trash'></i> 계정 탈퇴
                         </button>
                      </div>
                </div>

                <!-- 교사 메인 콘텐츠 영역 -->
                <div class="tab-main-content">
                <div class="settings-grid">
                    <!-- 기본 정보 섹션 -->
                    <div class="settings-card basic-info-card">
                        <div class="card-header">
                            <div class="header-icon basic-info-icon">
                                <i class='bx bx-user'></i>
                            </div>
                            <div class="header-content">
                                <h3>기본 정보</h3>
                                <p>이름, 학교, 담당 학급 정보</p>
                            </div>
                        </div>
                                                    <div class="card-body">
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="settings-name">이름</label>
                                        <input type="text" id="settings-name" value="${currentUser.name || ''}" placeholder="이름을 입력하세요">
                                    </div>
                                    <div class="form-group">
                                        <label for="settings-school">학교 ${!TeacherDashboard.isAdminMode ? '<span class="readonly-notice">(관리자만 수정 가능)</span>' : ''}</label>
                                        <input type="text" id="settings-school" value="${currentUser.school || ''}" placeholder="학교명을 입력하세요" ${!TeacherDashboard.isAdminMode ? 'readonly' : ''}>
                                    </div>
                                </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="settings-grade">담당 학년 ${!TeacherDashboard.isAdminMode ? '<span class="readonly-notice">(관리자만 수정 가능)</span>' : ''}</label>
                                    <select id="settings-grade" ${!TeacherDashboard.isAdminMode ? 'disabled' : ''}>
                                        <option value="">학년 선택</option>
                                        <option value="3" ${currentUser.grade === '3' ? 'selected' : ''}>3학년</option>
                                        <option value="4" ${currentUser.grade === '4' ? 'selected' : ''}>4학년</option>
                                        <option value="5" ${currentUser.grade === '5' ? 'selected' : ''}>5학년</option>
                                        <option value="6" ${currentUser.grade === '6' ? 'selected' : ''}>6학년</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="settings-class">담당 반 ${!TeacherDashboard.isAdminMode ? '<span class="readonly-notice">(관리자만 수정 가능)</span>' : ''}</label>
                                    <input type="number" id="settings-class" value="${currentUser.class || ''}" min="1" max="20" placeholder="반" ${!TeacherDashboard.isAdminMode ? 'readonly' : ''}>
                                </div>
                            </div>
                            <div class="card-actions">
                                <button class="btn btn-primary" onclick="updateBasicInfo()">
                                    <i class='bx bx-save'></i> 저장
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- 학급 활동 설정 섹션 -->
                    <div class="settings-card">
                        <div class="card-header">
                            <div class="header-icon" style="background:linear-gradient(135deg,#f59e0b,#d97706);">
                                <i class='bx bx-edit-alt'></i>
                            </div>
                            <div class="header-content">
                                <h3>학급 활동 설정</h3>
                                <p>감정나침반 이유 입력 최소 글자 수 설정</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="form-group">
                                <label for="settings-min-reason-length">감정 이유 최소 글자 수</label>
                                <input type="number" id="settings-min-reason-length"
                                    value="${currentUser.minReasonLength ?? 30}"
                                    min="0" max="200" placeholder="30"
                                    style="width:120px;">
                                <small class="form-hint">학생이 감정 이유를 이 글자 수 이상 입력해야 다음으로 넘어갈 수 있습니다. (0 = 제한 없음)</small>
                            </div>
                            <div class="card-actions">
                                <button class="btn btn-primary" onclick="saveClassSettings()">
                                    <i class='bx bx-save'></i> 저장
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- 보안 설정 섹션 -->
                    <div class="settings-card security-card">
                        <div class="card-header">
                            <div class="header-icon security-icon">
                                <i class='bx bx-shield'></i>
                            </div>
                            <div class="header-content">
                                <h3>보안 설정</h3>
                                <p>보안질문 및 답변 관리</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="form-group">
                                <label for="settings-security-question">보안질문</label>
                                <select id="settings-security-question">
                                    <option value="">보안질문을 선택하세요</option>
                                    <option value="pet" ${currentUser.securityQuestion === 'pet' ? 'selected' : ''}>어린 시절 기르던 애완동물의 이름은?</option>
                                    <option value="school" ${currentUser.securityQuestion === 'school' ? 'selected' : ''}>출신 초등학교의 이름은?</option>
                                    <option value="teacher" ${currentUser.securityQuestion === 'teacher' ? 'selected' : ''}>가장 기억에 남는 선생님의 성함은?</option>
                                    <option value="friend" ${currentUser.securityQuestion === 'friend' ? 'selected' : ''}>가장 친한 친구의 이름은?</option>
                                    <option value="food" ${currentUser.securityQuestion === 'food' ? 'selected' : ''}>가장 좋아하는 음식은?</option>
                                    <option value="place" ${currentUser.securityQuestion === 'place' ? 'selected' : ''}>가장 기억에 남는 여행지는?</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="settings-security-answer">보안질문 답변</label>
                                <input type="text" id="settings-security-answer" value="${currentUser.securityAnswer || ''}" placeholder="보안질문의 답변을 입력하세요">
                            </div>
                            <div class="card-actions">
                                <button class="btn btn-primary" onclick="updateSecuritySettings()">
                                    <i class='bx bx-shield-check'></i> 저장
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- 비밀번호 변경 섹션 -->
                    <div class="settings-card password-card">
                        <div class="card-header">
                            <div class="header-icon password-icon">
                                <i class='bx bx-key'></i>
                            </div>
                            <div class="header-content">
                                <h3>비밀번호 변경</h3>
                                <p>계정 비밀번호 업데이트</p>
                            </div>
                        </div>
                                                    <div class="card-body">
                                <div class="form-group">
                                    <label for="current-password">현재 비밀번호</label>
                                    <input type="password" id="current-password" placeholder="현재 비밀번호를 입력하세요">
                                </div>
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="new-password">새 비밀번호</label>
                                        <input type="password" id="new-password" placeholder="새 비밀번호를 입력하세요">
                                    </div>
                                    <div class="form-group">
                                        <label for="confirm-new-password">새 비밀번호 확인</label>
                                        <input type="password" id="confirm-new-password" placeholder="새 비밀번호를 다시 입력하세요">
                                    </div>
                                </div>
                            <div class="card-actions">
                                <button class="btn btn-primary" onclick="changePassword()">
                                    <i class='bx bx-lock-alt'></i> 변경
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- API 키 설정 섹션 -->
                    <div class="settings-card api-card">
                        <div class="card-header">
                            <div class="header-icon api-icon">
                                <i class='bx bx-code-alt'></i>
                            </div>
                            <div class="header-content">
                                <h3>API 키 설정</h3>
                                <p>개인 AI 분석 키 (선택사항)</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="form-group">
                                <label for="settings-api-key">Google Gemini API 키</label>
                                <input type="password" id="settings-api-key" value="${currentUser.apiKey || ''}" placeholder="API 키를 입력하세요">
                                <small class="form-hint">API 키가 없으면 아래 AI 기능을 이용할 수 없습니다.</small>
                                <div style="margin-top: 0.6rem; padding: 0.75rem; background: #fff3e0; border-radius: 0.5rem; border-left: 4px solid #ff9800;">
                                    <div style="font-size: 0.82rem; color: #e65100; line-height: 1.5;">
                                        <strong>💡 API 키가 없으면 다음 기능을 이용할 수 없습니다.</strong>
                                        <ul style="margin: 0.35rem 0 0; padding-left: 1.2rem;">
                                            <li>SCT 문장완성검사 AI 분석</li>
                                            <li>HTP 그림검사 AI 분석</li>
                                            <li>성격검사(Big Five) AI 해석</li>
                                            <li>교우관계 분석 보고서</li>
                                            <li>성장 추이 AI 총평</li>
                                            <li>학생 종합 분석 및 추천 활동</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div id="api-test-result" class="api-test-result" style="margin-bottom: 15px; display: none;">
                                <!-- API 테스트 결과가 여기에 표시됩니다 -->
                            </div>
                            <div class="card-actions" style="display: flex; flex-direction: row; gap: 12px; justify-content: flex-end; align-items: center;">
                                <button class="btn btn-secondary" onclick="testTeacherApiKey()" id="test-api-btn" style="margin-right: 0;">
                                    <i class='bx bx-test-tube'></i> 테스트
                                </button>
                                <button class="btn btn-primary" onclick="updateApiKey()" style="margin-left: 0;">
                                    <i class='bx bx-key'></i> 저장
                                </button>
                            </div>
                        </div>
                    </div>

                    ${!TeacherDashboard.isAdminMode ? `
                    <!-- 감정 단계 관리 섹션 -->
                    <div class="settings-card">
                        <div class="card-header">
                            <div class="header-icon"><i class='bx bx-list-ol'></i></div>
                            <div class="header-content">
                                <h3>감정 단계 관리</h3>
                                <p>우리 반이 감정 나침반·감정 학습하기에서 다루는 감정 수를 조절합니다</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <div id="emotion-level-control"><div class="form-hint">불러오는 중...</div></div>
                        </div>
                    </div>

                    <!-- 학생 화면 구성(모듈 노출) 섹션 -->
                    <div class="settings-card">
                        <div class="card-header">
                            <div class="header-icon"><i class='bx bx-grid-alt'></i></div>
                            <div class="header-content">
                                <h3>학생 화면 구성</h3>
                                <p>학생 대시보드에 보일 활동(모듈)을 선택합니다</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <div id="student-module-visibility"><div class="form-hint">불러오는 중...</div></div>
                        </div>
                    </div>` : ''}
                    </div>
                </div>
            `;

            // 교사 설정 관련 이벤트 바인딩
            setupSettingsEvents();
            // 감정 단계 관리 컨트롤 렌더(비관리자 교사 설정에만 존재)
            if (typeof renderEmotionLevelControl === 'function') renderEmotionLevelControl();
            // 학생 화면 구성(모듈 노출) 컨트롤 렌더
            if (typeof renderStudentModuleVisibility === 'function') renderStudentModuleVisibility();
        }

    } catch (error) {
        console.error('설정 탭 렌더링 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container">
                <i class='bx bx-error-circle'></i>
                <p>설정 탭을 불러오는 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="renderSettingsTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 교사 정보 표시
 */
function displayTeacherInfo() {
    let teacherInfo = TeacherDashboard.teacherInfo;

    // 교사 정보가 없으면 AppState에서 가져오기
    if (!teacherInfo || !teacherInfo.name) {
        if (window.AppState && window.AppState.currentUser) {
            TeacherDashboard.teacherInfo = window.AppState.currentUser;
            teacherInfo = window.AppState.currentUser;
        }
    }

    // 안전한 기본값 설정
    const safeTeacherInfo = {
        name: teacherInfo?.name || '',
        school: teacherInfo?.school || '',
        grade: teacherInfo?.grade || '',
        class: teacherInfo?.class || ''
    };

    const nameElement = document.getElementById('teacher-name');
    const schoolElement = document.getElementById('teacher-school');
    const classElement = document.getElementById('teacher-class');

    if (TeacherDashboard.isAdminMode) {
        // 관리자인 경우
        if (nameElement) nameElement.textContent = `${safeTeacherInfo.name || '관리자'} 선생님`;
        if (schoolElement) schoolElement.textContent = '';
        if (classElement) classElement.textContent = '(시스템 관리자)';
    } else {
        // 일반 교사인 경우
        if (nameElement) nameElement.textContent = '';
        if (schoolElement) schoolElement.textContent = '';
        if (classElement) {
            const school = safeTeacherInfo.school;
            const grade = safeTeacherInfo.grade;
            const classNum = safeTeacherInfo.class;
            const name = safeTeacherInfo.name;
            
            // 안전하게 문자열 조합
            if (school && grade && classNum && name) {
                classElement.textContent = `${school} ${grade}학년 ${classNum}반 ${name} 선생님`;
            } else if (name) {
                classElement.textContent = `${name} 선생님`;
            } else {
                classElement.textContent = '교사 정보 로딩 중...';
            }
        }
    }
}

/**
 * 교사 로그아웃 처리
 */
function handleTeacherLogout() {
    if (confirm('로그아웃 하시겠습니까?')) {
        // AppState 초기화
        window.AppState.currentUser = null;
        window.AppState.userType = null;
        window.AppState.isTeacher = false;
        window.AppState.isAdmin = false;

        // 관리자 모드 클래스 제거
        document.body.classList.remove('admin-mode');

        // 🆕 세션 정리 (app.js의 clearSession 함수 사용)
        if (typeof window.clearSession === 'function') {
            window.clearSession();
            console.log('🧹 교사 세션 정리 완료');
        }

        // 로컬 스토리지 정리
        localStorage.removeItem('currentUser');
        localStorage.removeItem('userType');

        // 로그인 화면으로 이동
        navigateToScreen('login-screen');
    }
}

// =========================
// 고민망원경 탭 기능 (기존 코드 유지)
// =========================

/**
 * 고민망원경 탭 렌더링 (관리자/교사 모드 통합)
 */
async function renderWorryBoardTab() {
    const contentArea = document.getElementById('tab-content');

    try {
        // 콘텐츠 영역 최소 높이 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
        
        // 교사 정보 준비
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            throw new Error('교사 정보를 찾을 수 없습니다.');
        }

        // 필터 적용 (관리자 모드인 경우 관리자 필터 우선)
        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        const school = TeacherDashboard.isAdminMode ? (filters.school || teacherInfo.school || '') : (teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || teacherInfo.grade || '') : (teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || teacherInfo.class || '') : (teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="worry-board-teacher-container" style="min-height: calc(100vh - 250px);">
                    <div class="worry-board-header teacher-header-unified app-shell__teacher-header">
                        <div class="header-content">
                            <div class="header-text">
                                <h2><i class='bx bxs-binoculars'></i> 고민 망원경 - 관리자용</h2>
                                <p class="module-description">학교, 학년, 반을 선택하면 해당 반의 고민을 확인할 수 있습니다.</p>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; justify-content: center; align-items: center; min-height: 300px;">
                        <div style="text-align: center; background: #f8f9fa; padding: 40px 60px; border-radius: 12px; border: 2px solid #e9ecef;">
                            <div style="color: #495057; font-size: 1.4rem; font-weight: 600; margin-bottom: 8px;">
                                학교, 학년, 반을 선택해주세요
                            </div>
                            <div style="color: #6c757d; font-size: 1rem;">
                                상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다
                            </div>
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        // 교사/관리자용 고민게시판 UI 생성
        contentArea.innerHTML = `
            <div class="worry-board-teacher-container" style="min-height: calc(100vh - 250px);">
                <div class="worry-board-header teacher-header-unified app-shell__teacher-header">
                    <div class="header-content">
                        <div class="header-text">
                            <h2><i class='bx bxs-binoculars'></i> 고민 망원경 - ${TeacherDashboard.isAdminMode ? '관리자용' : '교사용'}</h2>
                            <p class="module-description">
                                ${TeacherDashboard.isAdminMode ? 
                                    '전체 학교의 고민을 통합 관리할 수 있습니다.' : 
                                    '학생들의 고민을 확인하고 답변할 수 있습니다.'
                                } 모든 학생 이름이 실명으로 표시됩니다.
                            </p>
                        </div>
                        ${TeacherDashboard.isAdminMode ? `
                            <div class="header-filter-display">
                                <div class="admin-observation-badge" id="dashboard-filter-display-text">
                                    <span style="color: #1976d2; font-size: 14px; margin-right: 6px;">🗺️</span>
                                    <span style="color: #1976d2;">관측 중: 전체 학교 고민 구역</span>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <!-- 통계 카드 -->
                <div class="worry-stats-cards" id="worry-stats-container">
                    <div class="stat-card">
                        <div class="card-icon">📝</div>
                        <div class="card-content">
                            <div class="card-value" id="total-posts">-</div>
                            <div class="card-label">전체 고민글</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="card-icon">❓</div>
                        <div class="card-content">
                            <div class="card-value" id="unanswered-posts">-</div>
                            <div class="card-label">답변 대기</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="card-icon">✅</div>
                        <div class="card-content">
                            <div class="card-value" id="solved-posts">-</div>
                            <div class="card-label">해결 완료</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="card-icon">💬</div>
                        <div class="card-content">
                            <div class="card-value" id="total-comments">-</div>
                            <div class="card-label">총 댓글수</div>
                        </div>
                    </div>
                </div>

                <!-- 고민게시판 영역 -->
                <div class="worry-board-content" id="teacher-worry-board">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>고민게시판을 불러오는 중...</p>
                    </div>
                </div>
            </div>
        `;

        // 교사/관리자 정보 객체 생성
        const worryTeacherInfo = {
            isTeacher: !TeacherDashboard.isAdminMode,
            isAdmin: TeacherDashboard.isAdminMode,
            role: TeacherDashboard.isAdminMode ? 'admin' : 'teacher',
            school: school,
            grade: grade,
            class: classNum,
            id: teacherInfo.id,
            name: teacherInfo.name
        };
        
        console.log('🔍 고민망원경 - 교사/관리자 정보:', worryTeacherInfo);

        // 통계 로드
        await loadWorryBoardStats(worryTeacherInfo);

        // 고민게시판 로드
        await loadTeacherWorryBoard(worryTeacherInfo);

        // 관리자 모드에서 필터 표시 업데이트 함수 등록
        if (TeacherDashboard.isAdminMode) {
            // 필터 변경 감지 리스너 등록
            setTimeout(() => {
                updateDashboardFilterDisplay();
                
                // 필터 변경 이벤트 리스너 등록
                window.addEventListener('adminFiltersChanged', updateDashboardFilterDisplay);
            }, 100);
        }

    } catch (error) {
        console.error('고민망원경 탭 로드 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container" style="min-height: calc(100vh - 250px);">
                <i class='bx bx-error-circle'></i>
                <p>고민망원경을 불러오는 중 오류가 발생했습니다.</p>
                <p style="font-size: 0.9rem; color: #666;">오류: ${error.message}</p>
                <button class="btn btn-primary" onclick="renderWorryBoardTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 고민게시판 통계 로드
 */
async function loadWorryBoardStats(teacherInfo) {
    console.log('🔍 고민게시판 통계 로드 시작:', teacherInfo);
    
    try {
        // Firebase가 초기화되었는지 확인
        if (!window.db) {
            console.error('❌ Firebase db가 초기화되지 않음');
            updateWorryStats(0, 0, 0, 0);
            return;
        }

        const worryConditions = [];

        // 필터 조건 적용 - 문자열로 변환하여 검색
        if (teacherInfo.school) {
            worryConditions.push(['school', '==', teacherInfo.school]);
        }
        if (teacherInfo.grade) {
            worryConditions.push(['grade', '==', String(teacherInfo.grade)]);
        }
        if (teacherInfo.class) {
            worryConditions.push(['class', '==', String(teacherInfo.class)]);
        }

        console.log('🔍 Firestore 쿼리 실행 중...');
        const posts = await queryTestResultsPreferRepo('worry', worryConditions);

        console.log(`📊 로드된 게시글 수: ${posts.length}`);

        // 통계 계산
        const totalPosts = posts.length;
        const solvedPosts = posts.filter(post => post.solved === true).length;
        
        // 교사 댓글이 없고 해결되지 않은 게시글을 답변 대기로 처리
        const unansweredPosts = posts.filter(post => {
            if (post.solved) return false;
            if (!post.comments || post.comments.length === 0) return true;
            
            // 교사 댓글이 있는지 확인
            const hasTeacherReply = post.comments.some(comment => 
                comment.isTeacher === true || comment.authorName === '담임선생님'
            );
            return !hasTeacherReply;
        }).length;

        const totalComments = posts.reduce((sum, post) => {
            return sum + (post.comments ? post.comments.length : 0);
        }, 0);

        console.log(`📊 통계 결과:`, {
            총게시글: totalPosts,
            답변대기: unansweredPosts,
            해결완료: solvedPosts,
            총댓글: totalComments
        });

        // 통계 표시
        updateWorryStats(totalPosts, unansweredPosts, solvedPosts, totalComments);

    } catch (error) {
        console.error('❌ 고민게시판 통계 로드 오류:', error);
        updateWorryStats(0, 0, 0, 0);
        
        // 에러 메시지를 사용자에게 표시 (선택적)
        const statsContainer = document.getElementById('worry-stats-container');
        if (statsContainer) {
            // 에러 상태 표시하지만 기본 구조는 유지
            setTimeout(() => {
                const errorNote = document.createElement('div');
                errorNote.className = 'stats-error-note';
                errorNote.innerHTML = '<small style="color: #999;">통계 로드 중 오류 발생</small>';
                if (!statsContainer.querySelector('.stats-error-note')) {
                    statsContainer.appendChild(errorNote);
                }
            }, 100);
        }
    }
}

/**
 * 통계 표시 업데이트
 */
function updateWorryStats(total, unanswered, solved, comments) {
    const totalEl = document.getElementById('total-posts');
    const unansweredEl = document.getElementById('unanswered-posts');
    const solvedEl = document.getElementById('solved-posts');
    const commentsEl = document.getElementById('total-comments');

    if (totalEl) totalEl.textContent = total;
    if (unansweredEl) unansweredEl.textContent = unanswered;
    if (solvedEl) solvedEl.textContent = solved;
    if (commentsEl) commentsEl.textContent = comments;
}

/**
 * 교사/관리자용 고민게시판 로드
 */
async function loadTeacherWorryBoard(teacherInfo) {
    try {
        // 고민게시판 컨테이너 준비
        const worryBoardContainer = document.getElementById('teacher-worry-board');
        if (!worryBoardContainer) {
            throw new Error('고민게시판 컨테이너를 찾을 수 없습니다.');
        }

        // worry-module.js가 필요로 하는 완전한 DOM 구조 생성
        worryBoardContainer.innerHTML = `
            <!-- 고민게시판 모듈 전체 구조 -->
            <div id="worry-module" class="module-screen teacher-worry-module">
                <!-- 게시판 목록 화면 -->
                <div id="worry-list" class="module-content worry-list-container">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>게시글을 불러오는 중...</p>
                    </div>
                </div>

                <!-- 게시글 상세보기 화면 -->
                <div id="worry-view" class="module-content hidden">
                    <!-- 상세보기 내용은 동적으로 로드됨 -->
                </div>

                <!-- 게시글 쓰기 화면 -->
                <div id="worry-write" class="module-content hidden">
                    <!-- 글쓰기 내용은 동적으로 로드됨 -->
                </div>

                <!-- 모듈 하단 (교사/관리자용에서는 숨김) -->
                <div class="module-footer" id="worry-module-footer" style="display: none;">
                    <button id="worry-back-btn" class="btn btn-secondary">돌아가기</button>
                </div>
            </div>
        `;

        // 교사 대시보드에서 접근했다는 플래그 설정
        window.fromTeacherDashboard = true;

        // worry-module.js 초기화
        if (typeof window.initWorryModule === 'function') {
            window.initWorryModule(window.db, window.auth, teacherInfo, true);
        }

        // worry-module.js의 showWorryBoard 함수 호출
        if (typeof window.showWorryBoard === 'function') {
            // 관리자인지 확인해서 전달
            await window.showWorryBoard(teacherInfo.isAdmin, teacherInfo);
        } else {
            throw new Error('worry-module.js가 로드되지 않았습니다.');
        }

        // 교사/관리자용 화면 전환 이벤트 재설정
        setupTeacherWorryBoardEvents();

    } catch (error) {
        console.error('교사/관리자용 고민게시판 로드 오류:', error);
        const worryBoardContainer = document.getElementById('teacher-worry-board');
        if (worryBoardContainer) {
            worryBoardContainer.innerHTML = `
                <div class="error-message">
                    <p>고민게시판을 불러올 수 없습니다.</p>
                    <p style="font-size: 0.9rem; color: #666;">오류: ${error.message}</p>
                    <button class="btn btn-primary" onclick="loadTeacherWorryBoard(${JSON.stringify(teacherInfo)})">다시 시도</button>
                </div>
            `;
        }
    }
}

/**
 * 관리자 대시보드에서 고민망원경 필터 표시 업데이트
 */
function updateDashboardFilterDisplay() {
    console.log('🔥 updateDashboardFilterDisplay 호출됨');
    const filterDisplayText = document.getElementById('dashboard-filter-display-text');
    console.log('🔥 dashboard-filter-display-text 요소:', filterDisplayText);
    
    if (!filterDisplayText) {
        console.warn('⚠️ dashboard-filter-display-text 요소를 찾을 수 없습니다');
        return;
    }

    let displayText = '';
    
    if (TeacherDashboard && TeacherDashboard.filters) {
        const filters = TeacherDashboard.filters;
        console.log('🔥 TeacherDashboard 필터:', filters);
        
        if (filters.school) {
            displayText += filters.school;
            if (filters.grade) {
                displayText += ` ${filters.grade}학년`;
                if (filters.class) {
                    displayText += ` ${filters.class}반`;
                }
            }
            displayText += ' 고민 구역';
        }
    }
    
    // 빈 필터인 경우 기본 텍스트
    if (!displayText) {
        displayText = '전체 학교 고민 구역';
    }

    console.log('🔥 대시보드 표시할 텍스트:', displayText);
    
    // 관측 중 표시 업데이트 (헤더에 있는 요소)
    filterDisplayText.innerHTML = `<span style="color: #1976d2; font-size: 14px; margin-right: 6px;">🗺️</span><span style="color: #1976d2;">관측 중: ${displayText}</span>`;
    console.log('🔥 대시보드 필터 표시 업데이트 완료:', `관측 중: ${displayText}`);
}

/**
 * 교사/관리자용 고민게시판 이벤트 설정
 */
function setupTeacherWorryBoardEvents() {
    // 게시글 상세보기에서 돌아가기 기능 개선
    const originalGoBackToBoard = window.goBackToBoard;

    window.goBackToBoard = function() {
        // 교사 대시보드에서 온 경우
        if (window.fromTeacherDashboard) {
            // 상세보기 화면 숨기기
            const worryView = document.getElementById('worry-view');
            const worryList = document.getElementById('worry-list');

            if (worryView && worryList) {
                worryView.classList.add('hidden');
                worryList.classList.remove('hidden');

                // 하단 버튼 숨기기
                const moduleFooter = document.getElementById('worry-module-footer');
                if (moduleFooter) {
                    moduleFooter.style.display = 'none';
                }

                // 통계 업데이트
                const currentTeacherInfo = TeacherDashboard.teacherInfo;
                if (currentTeacherInfo) {
                    const filters = TeacherDashboard.isAdminMode ? TeacherDashboard.filters : {};
                    const worryTeacherInfo = {
                        isTeacher: !TeacherDashboard.isAdminMode,
                        isAdmin: TeacherDashboard.isAdminMode,
                        school: filters.school || currentTeacherInfo.school,
                        grade: filters.grade || currentTeacherInfo.grade,
                        class: filters.class || currentTeacherInfo.class,
                        id: currentTeacherInfo.id,
                        name: currentTeacherInfo.name
                    };
                    loadWorryBoardStats(worryTeacherInfo);
                }
            }
        } else if (originalGoBackToBoard) {
            // 기존 기능 호출
            originalGoBackToBoard();
        }
    };

    // 게시글 클릭 이벤트 개선
    const originalViewPost = window.viewPost;

    window.viewPost = function(postId) {
        if (window.fromTeacherDashboard) {
            // 교사 대시보드에서 접근한 경우
            // 게시판 목록 숨기고 상세보기 표시
            const worryList = document.getElementById('worry-list');
            const worryView = document.getElementById('worry-view');

            if (worryList && worryView) {
                worryList.classList.add('hidden');
                worryView.classList.remove('hidden');

                // 하단 버튼 표시 안함 (교사/관리자용)
                const moduleFooter = document.getElementById('worry-module-footer');
                if (moduleFooter) {
                    moduleFooter.style.display = 'none';
                }
            }
        }

        // 원래 viewPost 함수 호출
        if (originalViewPost) {
            originalViewPost(postId);
        }
    };

    console.log('교사/관리자용 고민게시판 이벤트 설정 완료');
}

// =======================
// 공통 유틸리티 함수
// =======================


/**
 * 알림 숨기기 함수
 */
function hideNotification(notification) {
    if (!notification || !notification.parentNode) return;
    
    notification.style.transform = 'translateX(100%)';
    notification.style.opacity = '0';
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 300);
}




/**
 * 차트 기본 옵션
 */
function getChartDefaultOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    padding: 15,
                    font: {
                        size: 12
                    }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 10,
                cornerRadius: 5,
                titleFont: {
                    size: 14
                },
                bodyFont: {
                    size: 13
                }
            }
        }
    };
}



/**
 * 데이터베이스에서 최신 교사 정보 가져오기
 */
async function getLatestTeacherInfo(teacherId) {
    if (!teacherId || !window.db) {
        console.warn('🔍 교사 ID가 없거나 DB가 초기화되지 않음');
        return null;
    }

    // 학생 모드이거나 admin 계정인 경우 교사 정보를 조회하지 않음
    if (window.AppState?.currentUser?.userType === 'student' || 
        window.isTeacherViewMode || 
        teacherId === 'admin') {
        console.log('🔍 학생 모드 또는 admin 계정 - 교사 정보 조회 건너뜀:', teacherId);
        return null;
    }

    try {
        console.log('🔍 최신 교사 정보 조회 시작:', teacherId);
        
        const teacherDocs = await queryTeachersPreferRepo([['id', '==', teacherId]]);

        if (teacherDocs.length > 0) {
            const latestData = teacherDocs[0];

            console.log('🔍 최신 교사 정보 조회 성공:', latestData);
            
            // 안전한 데이터 검증 및 기본값 설정
            const safeSchool = latestData.school || AppState.currentUser?.school || '';
            const safeGrade = latestData.grade || AppState.currentUser?.grade || '';
            const safeClass = latestData.class || AppState.currentUser?.class || '';
            const safeName = latestData.name || AppState.currentUser?.name || '';
            
            // 기존 AppState 정보와 안전하게 합치기
            const updatedInfo = {
                ...AppState.currentUser,
                id: teacherId,
                school: safeSchool,
                grade: safeGrade,
                class: safeClass,
                name: safeName,
                userType: 'teacher'
            };
            
            console.log('🔍 안전하게 검증된 교사 정보:', updatedInfo);
            
            // 로컬스토리지도 업데이트
            localStorage.setItem('currentUser', JSON.stringify(updatedInfo));
            
            return updatedInfo;
        } else {
            console.warn('🔍 교사 정보를 찾을 수 없음:', teacherId);
            return null;
        }
    } catch (error) {
        console.error('🔍 교사 정보 조회 오류:', error);
        return null;
    }
}

/**
 * 학년별 학생 목록 가져오기
 */
async function getStudentsByClass(school, grade, classNum) {
    try {
        console.log('🔍 학생 목록 조회 시작:', { school, grade, classNum });
        
        let conditions;

        if (school && grade && classNum) {
            console.log('🔍 조건: 학교+학년+반 정확 일치');
            console.log('🔍 검색 조건 상세:', {
                school: school,
                grade: grade, gradeType: typeof grade,
                classNum: classNum, classType: typeof classNum
            });

            const gradeNum = parseInt(grade);
            const classNum_int = parseInt(classNum);

            // 🔧 수정: 숫자 타입으로 먼저 시도 (현재 데이터베이스 상태에 맞춤)
            conditions = [
                ['school', '==', school],
                ['grade', '==', gradeNum],
                ['class', '==', classNum_int],
            ];

            console.log('🔍 숫자 타입으로 검색 시도:', {grade: gradeNum, class: classNum_int});
        } else if (school && grade) {
            console.log('🔍 조건: 학교+학년 일치');
            const gradeNum = parseInt(grade);
            conditions = [
                ['school', '==', school],
                ['grade', '==', gradeNum],
            ];
        } else if (school) {
            console.log('🔍 조건: 학교 일치');
            conditions = [['school', '==', school]];
        } else {
            console.log('🔍 조건: 전체 학생');
            conditions = [];
        }

        let students = await queryStudentsPreferRepo(conditions);

        // 숫자로 못 찾았으면 문자열로 다시 시도 (혹시 일부 데이터가 문자열인 경우 대비)
        if (students.length === 0 && school && grade && classNum) {
            console.log('🔍 숫자 검색 실패, 문자열 타입으로 재시도');
            const gradeStr = String(grade);
            const classStr = String(classNum);

            console.log('🔍 문자열 타입으로 검색 시도:', {grade: gradeStr, class: classStr});
            students = await queryStudentsPreferRepo([
                ['school', '==', school],
                ['grade', '==', gradeStr],
                ['class', '==', classStr],
            ]);
        }

        console.log(`🔍 학생 목록 조회 결과: ${students.length}명`);
        if (students.length > 0) {
            console.log('🔍 찾은 학생들:', students.map(s => `${s.name}(${s.school} ${s.grade}학년 ${s.class}반 ${s.number}번)`));
        } else {
            // 학생이 없을 때 전체 학생 데이터 확인
            console.log('🔍 학생이 없음. 전체 학생 데이터 확인 중...');
            const allStudentDocs = await queryStudentsPreferRepo([]);
            console.log(`🔍 데이터베이스 전체 학생 수: ${allStudentDocs.length}명`);

            const allStudents = allStudentDocs.map(data => ({
                name: data.name,
                school: data.school,
                grade: data.grade,
                class: data.class,
                number: data.number
            }));

            console.log('🔍 전체 학생 목록:', allStudents);
            
            // 각 학생의 데이터 타입도 상세히 확인
            allStudents.forEach((student, index) => {
                console.log(`🔍 학생 ${index + 1}:`, {
                    name: student.name,
                    school: student.school,
                    grade: student.grade,
                    gradeType: typeof student.grade,
                    class: student.class,
                    classType: typeof student.class,
                    number: student.number
                });
            });
            
            // 특히 조회 조건과 일치하는 학생이 있는지 확인
            const matchingStudents = allStudents.filter(s => {
                const schoolMatch = !school || s.school === school;
                const gradeMatch = !grade || s.grade == grade;
                const classMatch = !classNum || s.class == classNum;
                return schoolMatch && gradeMatch && classMatch;
            });
            console.log('🔍 조건에 맞는 학생들:', matchingStudents);
        }

        return students.sort((a, b) => {
            if (a.grade !== b.grade) return a.grade - b.grade;
            if (a.class !== b.class) return a.class - b.class;
            return a.studentNumber - b.studentNumber;
        });

    } catch (error) {
        console.error('학생 목록 조회 오류:', error);
        return [];
    }
}

/**
 * 학교 목록 가져오기
 */
async function getSchoolList() {
    try {
        console.log('🔍 전체 학교 목록 조회 시작');
        
        const studentDocs = await queryStudentsPreferRepo([]);

        console.log('🔍 전체 학생 수:', studentDocs.length);

        const schools = new Set();
        studentDocs.forEach(data => {
            console.log('🔍 학생의 학교 데이터:', {
                school: data.school,
                name: data.name,
                grade: data.grade
            });
            if (data.school && data.school !== '전체관리') {
                schools.add(data.school);
            }
        });

        const schoolArray = Array.from(schools).sort();
        console.log('🔍 발견된 학교들:', schoolArray);
        
        return schoolArray;
    } catch (error) {
        console.error('학교 목록 조회 오류:', error);
        return [];
    }
}



/**
 * 설정 이벤트 설정
 */
function setupSettingsEvents() {
    // 엔터키 이벤트 처리
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            const activeElement = document.activeElement;
            if (activeElement.id === 'current-password' || 
                activeElement.id === 'new-password' || 
                activeElement.id === 'confirm-new-password') {
                changePassword();
            }
        }
    });
}

/**
 * 기본 정보 업데이트
 */
async function updateBasicInfo() {
    try {
        const name = document.getElementById('settings-name')?.value?.trim();
        const school = document.getElementById('settings-school')?.value?.trim();
        const grade = document.getElementById('settings-grade')?.value;
        const classNum = document.getElementById('settings-class')?.value;

        if (!name) {
            showNotification('이름을 입력해주세요.', 'error');
            return;
        }

        // 현재 사용자 정보 가져오기
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;
        const oldSchool = currentUser.school; // 기존 학교명 저장
        
        // 🔒 관리자가 아닌 경우 학교/학년/반 정보 변경 제한
        let finalSchool = school;
        let finalGrade = grade;
        let finalClassNum = classNum;
        
        if (!TeacherDashboard.isAdminMode) {
            // 관리자가 아닌 경우 기존 값 유지
            finalSchool = currentUser.school;
            finalGrade = currentUser.grade;
            finalClassNum = currentUser.class;
            
            console.log('일반 교사: 학교/학년/반 정보는 기존 값 유지');
        } else {
            // 관리자인 경우에만 유효성 검사
            if (!finalSchool) {
                showNotification('학교명을 입력해주세요.', 'error');
                return;
            }
        }
        
        // Firestore에서 교사 정보 업데이트
        const teachersRef = collection(window.db, "teachers");
        const q = query(teachersRef, where("id", "==", currentUser.id));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNotification('교사 정보를 찾을 수 없습니다.', 'error');
            return;
        }

        const updateData = {
            name: name,
            school: finalSchool,
            grade: String(finalGrade || ''),
            class: String(finalClassNum || ''),
            updatedAt: new Date()
        };

        await updateTeacherByUserIdPreferRepo(currentUser.id, updateData, snapshot.docs[0].ref);

        showNotification('기본 정보가 성공적으로 업데이트되었습니다!', 'success');

        // 로컬 상태 업데이트
        Object.assign(currentUser, updateData);
        TeacherDashboard.teacherInfo = currentUser;
        window.AppState.currentUser = currentUser;

        // 헤더 정보 업데이트
        displayTeacherInfo();

    } catch (error) {
        console.error('기본 정보 업데이트 오류:', error);
        showNotification('기본 정보 업데이트 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 학급 활동 설정 저장 (감정 이유 최소 글자 수 등)
 */
async function saveClassSettings() {
    try {
        const minLengthEl = document.getElementById('settings-min-reason-length');
        const minReasonLength = minLengthEl ? parseInt(minLengthEl.value) || 0 : 30;

        if (minReasonLength < 0 || minReasonLength > 200) {
            showNotification('최소 글자 수는 0~200 사이로 설정해주세요.', 'error');
            return;
        }

        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;
        const teachersRef = collection(window.db, 'teachers');
        const q = query(teachersRef, where('id', '==', currentUser.id));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNotification('교사 정보를 찾을 수 없습니다.', 'error');
            return;
        }

        await updateTeacherByUserIdPreferRepo(currentUser.id, { minReasonLength }, snapshot.docs[0].ref);

        currentUser.minReasonLength = minReasonLength;
        TeacherDashboard.teacherInfo = currentUser;
        window.AppState.currentUser = currentUser;

        showNotification(`감정 이유 최소 글자 수가 ${minReasonLength}자로 저장되었습니다.`, 'success');
    } catch (error) {
        console.error('학급 활동 설정 저장 오류:', error);
        showNotification('설정 저장 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 비밀번호 변경
 */
async function changePassword() {
    try {
        const currentPassword = document.getElementById('current-password')?.value;
        const newPassword = document.getElementById('new-password')?.value;
        const confirmPassword = document.getElementById('confirm-new-password')?.value;

        if (!currentPassword || !newPassword || !confirmPassword) {
            showNotification('모든 비밀번호 필드를 입력해주세요.', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showNotification('새 비밀번호가 일치하지 않습니다.', 'error');
            return;
        }

        if (newPassword.length < 4) {
            showNotification('새 비밀번호는 최소 4자 이상이어야 합니다.', 'error');
            return;
        }

        // 현재 사용자 정보 가져오기
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;

        // 현재 비밀번호 검증
        const teachersRef = collection(window.db, "teachers");
        const q = query(teachersRef, 
            where("id", "==", currentUser.id),
            where("password", "==", currentPassword)
        );
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNotification('현재 비밀번호가 올바르지 않습니다.', 'error');
            return;
        }

        // 비밀번호 업데이트
        await updateTeacherByUserIdPreferRepo(currentUser.id, { password: newPassword, passwordUpdatedAt: new Date() }, snapshot.docs[0].ref);

        // 입력 필드 초기화
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-new-password').value = '';

        showNotification('비밀번호가 성공적으로 변경되었습니다!', 'success');

    } catch (error) {
        console.error('비밀번호 변경 오류:', error);
        showNotification('비밀번호 변경 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 보안 설정 업데이트
 */
async function updateSecuritySettings() {
    try {
        const securityQuestion = document.getElementById('settings-security-question')?.value;
        const securityAnswer = document.getElementById('settings-security-answer')?.value?.trim();

        if (!securityQuestion) {
            showNotification('보안질문을 선택해주세요.', 'error');
            return;
        }

        if (!securityAnswer) {
            showNotification('보안질문의 답변을 입력해주세요.', 'error');
            return;
        }

        // 현재 사용자 정보 가져오기
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;

        // Firestore에서 보안 설정 업데이트
        const teachersRef = collection(window.db, "teachers");
        const q = query(teachersRef, where("id", "==", currentUser.id));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNotification('교사 정보를 찾을 수 없습니다.', 'error');
            return;
        }

        const updateData = {
            securityQuestion: securityQuestion,
            securityAnswer: securityAnswer,
            securityUpdatedAt: new Date()
        };

        await updateTeacherByUserIdPreferRepo(currentUser.id, updateData, snapshot.docs[0].ref);

        // 로컬 상태 업데이트
        Object.assign(currentUser, updateData);
        TeacherDashboard.teacherInfo = currentUser;
        window.AppState.currentUser = currentUser;

        showNotification('보안 설정이 성공적으로 업데이트되었습니다!', 'success');

    } catch (error) {
        console.error('보안 설정 업데이트 오류:', error);
        showNotification('보안 설정 업데이트 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * API 키 업데이트
 */
async function updateApiKey() {
    try {
        const apiKey = document.getElementById('settings-api-key')?.value?.trim();

        // API 키는 선택사항 — 빈 값이면 제거 허용. 입력한 경우에만 형식 검사.
        if (apiKey && !apiKey.startsWith('AIza')) {
            showNotification('올바른 API 키 형식이 아닙니다. Google Gemini API 키는 "AIza"로 시작합니다.', 'error');
            return;
        }

        // 현재 사용자 정보 가져오기
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;

        // Firestore에서 API 키 업데이트
        const teachersRef = collection(window.db, "teachers");
        const q = query(teachersRef, where("id", "==", currentUser.id));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNotification('교사 정보를 찾을 수 없습니다.', 'error');
            return;
        }

        const updateData = {
            apiKey: apiKey || null,
            apiKeyUpdatedAt: new Date()
        };

        await updateTeacherByUserIdPreferRepo(currentUser.id, updateData, snapshot.docs[0].ref);

        // 로컬 상태 업데이트
        Object.assign(currentUser, updateData);
        TeacherDashboard.teacherInfo = currentUser;
        window.AppState.currentUser = currentUser;

        showNotification(apiKey ? 'API 키가 성공적으로 저장되었습니다!' : 'API 키가 제거되었습니다.', 'success');

    } catch (error) {
        console.error('API 키 업데이트 오류:', error);
        showNotification('API 키 업데이트 중 오류가 발생했습니다.', 'error');
    }
}

// 전역 함수로 노출 (이미 위에서 등록됨)
window.loadTab = loadTab;
window.renderTeacherManagementTab = renderTeacherManagementTab;
window.renderSettingsTab = renderSettingsTab;
window.renderWorryBoardTab = renderWorryBoardTab;
window.loadWorryBoardStats = loadWorryBoardStats;
window.loadTeacherWorryBoard = loadTeacherWorryBoard;
window.setupTeacherWorryBoardEvents = setupTeacherWorryBoardEvents;
window.showNotification = showNotification;

// =====================================
// 안내 팝업 관리 기능 (관리자 전용)
// =====================================

/**
 * 토글 UI 시각 상태 업데이트
 */
function updateNoticeToggleUI(isActive) {
    const track = document.getElementById('notice-toggle-track');
    const thumb = document.getElementById('notice-toggle-thumb');
    if (track) track.style.background = isActive ? '#667eea' : '#ccc';
    if (thumb) thumb.style.transform = isActive ? 'translateX(24px)' : 'translateX(0)';
}

/**
 * 토글 이벤트 바인딩 (setupAdminSettingsEvents에서 호출됨)
 */
function setupNoticeToggleEvent() {
    const toggle = document.getElementById('notice-active-toggle');
    if (!toggle) return;
    toggle.addEventListener('change', () => {
        updateNoticeToggleUI(toggle.checked);
    });
}

/**
 * 배경에서 기존 공지 데이터 로드 후 폼에 채우기
 */
async function loadNoticeInBackground() {
    try {
        if (!window.db || !window.doc || !window.getDoc) return;
        const noticeRef = window.doc(window.db, 'system', 'notice');
        const noticeDoc = await window.getDoc(noticeRef);
        if (!noticeDoc.exists()) return;

        const notice = noticeDoc.data();

        // 폼 채우기
        const title = document.getElementById('notice-title');
        const content = document.getElementById('notice-content');
        const target = document.getElementById('notice-target');
        const startDate = document.getElementById('notice-start-date');
        const endDate = document.getElementById('notice-end-date');
        const toggle = document.getElementById('notice-active-toggle');

        if (title) title.value = notice.title || '';
        if (content) content.value = notice.content || '';
        if (target) target.value = notice.target || 'all';
        if (startDate) startDate.value = notice.startDate || '';
        if (endDate) endDate.value = notice.endDate || '';
        if (toggle) {
            toggle.checked = !!notice.isActive;
            updateNoticeToggleUI(!!notice.isActive);
        }

        // 토글 이벤트 연결
        setupNoticeToggleEvent();

        // 이력도 로드
        loadNoticeHistory();

    } catch (error) {
        console.warn('공지 데이터 로드 오류:', error);
        // 이력은 별도로 시도
        loadNoticeHistory();
    }
}

/**
 * 공지 팝업 설정 저장
 */
async function saveNoticeSettings() {
    const resultEl = document.getElementById('notice-save-result');
    try {
        if (!window.db || !window.doc || !window.setDoc) {
            if (resultEl) resultEl.innerHTML = '<span style="color:#dc3545;">❌ Firebase가 연결되지 않았습니다.</span>';
            return;
        }

        const title = document.getElementById('notice-title')?.value?.trim();
        const content = document.getElementById('notice-content')?.value?.trim();
        const target = document.getElementById('notice-target')?.value || 'all';
        const startDate = document.getElementById('notice-start-date')?.value || '';
        const endDate = document.getElementById('notice-end-date')?.value || '';
        const isActive = document.getElementById('notice-active-toggle')?.checked || false;

        if (!title) {
            if (resultEl) resultEl.innerHTML = '<span style="color:#dc3545;">❌ 팝업 제목을 입력해주세요.</span>';
            return;
        }
        if (!content) {
            if (resultEl) resultEl.innerHTML = '<span style="color:#dc3545;">❌ 팝업 내용을 입력해주세요.</span>';
            return;
        }

        const updatedAt = new Date().toISOString();
        const noticeData = { title, content, target, startDate, endDate, isActive, updatedAt };

        if (window.MaumData && typeof window.MaumData.saveSystemNotice === 'function') {
            await window.MaumData.saveSystemNotice(noticeData, noticesRepoDeps());
        } else {
            await window.setDoc(window.doc(window.db, 'system', 'notice'), noticeData);
        }

        // 발송 이력 기록 (noticeHistory 컬렉션에 추가)
        try {
            const historyData = {
                title,
                content,
                target,
                startDate,
                endDate,
                isActive,
                savedAt: updatedAt,
                savedBy: window.AppState?.currentUser?.name || '관리자'
            };
            if (window.MaumData && typeof window.MaumData.addNoticeHistory === 'function') {
                await window.MaumData.addNoticeHistory(historyData, noticesRepoDeps());
            } else {
                await window.addDoc(window.collection(window.db, 'noticeHistory'), historyData);
            }
        } catch (histErr) {
            console.warn('이력 저장 오류 (무시):', histErr);
        }

        if (resultEl) resultEl.innerHTML = '<span style="color:#28a745;">✅ 공지가 저장되었습니다! 다음 로그인부터 팝업이 표시됩니다.</span>';
        showNotification('안내 팝업이 저장되었습니다.', 'success');

        // 이력 새로고침
        setTimeout(() => loadNoticeHistory(), 500);

    } catch (error) {
        console.error('공지 저장 오류:', error);
        if (resultEl) resultEl.innerHTML = `<span style="color:#dc3545;">❌ 저장 오류: ${error.message}</span>`;
    }
}

/**
 * 공지 팝업 삭제
 */
async function deleteNoticeSettings() {
    if (!confirm('현재 공지 설정을 삭제하시겠습니까? 로그인 시 팝업이 더 이상 표시되지 않습니다.')) return;

    const resultEl = document.getElementById('notice-save-result');
    try {
        if (!window.db || !window.doc || !window.deleteDoc) {
            if (resultEl) resultEl.innerHTML = '<span style="color:#dc3545;">❌ Firebase가 연결되지 않았습니다.</span>';
            return;
        }

        if (window.MaumData && typeof window.MaumData.deleteSystemNotice === 'function') {
            await window.MaumData.deleteSystemNotice(noticesRepoDeps());
        } else {
            await window.deleteDoc(window.doc(window.db, 'system', 'notice'));
        }

        // 폼 초기화
        ['notice-title', 'notice-content', 'notice-start-date', 'notice-end-date'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const toggle = document.getElementById('notice-active-toggle');
        if (toggle) { toggle.checked = false; updateNoticeToggleUI(false); }
        const targetEl = document.getElementById('notice-target');
        if (targetEl) targetEl.value = 'all';

        if (resultEl) resultEl.innerHTML = '<span style="color:#28a745;">✅ 공지가 삭제되었습니다.</span>';
        showNotification('안내 팝업이 삭제되었습니다.', 'success');

    } catch (error) {
        console.error('공지 삭제 오류:', error);
        if (resultEl) resultEl.innerHTML = `<span style="color:#dc3545;">❌ 삭제 오류: ${error.message}</span>`;
    }
}

/**
 * 공지 팝업 미리보기 (관리자 카드 내부에 표시)
 */
function previewNoticePopup() {
    const title = document.getElementById('notice-title')?.value?.trim() || '(제목 없음)';
    const content = document.getElementById('notice-content')?.value?.trim() || '(내용 없음)';
    const target = document.getElementById('notice-target')?.value || 'all';
    const startDate = document.getElementById('notice-start-date')?.value || '';
    const endDate = document.getElementById('notice-end-date')?.value || '';

    // 기존 미리보기 제거
    const existingPreview = document.getElementById('notice-preview-overlay');
    if (existingPreview) existingPreview.remove();

    // 안내 팝업 관리 카드 찾기 (미리보기 기준 컨테이너)
    const container = document.getElementById('notice-save-result')?.closest('.settings-card');
    if (!container) return;

    // 컨테이너에 상대 위치 지정
    container.style.position = 'relative';

    const targetLabels = { all: '전체 공지', student: '학생 대상', teacher: '교사 대상' };
    const targetLabel = targetLabels[target] || '전체 공지';
    const periodHtml = (startDate || endDate)
        ? `<p style="margin:12px 0 0;font-size:0.78rem;color:#999;text-align:right;">📅 ${startDate||''}${startDate&&endDate?' ~ ':''}${endDate||''}</p>`
        : '';

    const overlay = document.createElement('div');
    overlay.id = 'notice-preview-overlay';
    overlay.style.cssText = [
        'position:absolute','top:0','left:0','right:0','bottom:0',
        'background:rgba(0,0,0,0.45)','z-index:100',
        'display:flex','align-items:center','justify-content:center',
        'padding:20px','box-sizing:border-box',
        'border-radius:inherit',
        'animation:noticeFadeIn 0.2s ease'
    ].join(';');

    overlay.innerHTML = `
        <div id="notice-preview-box" style="
            background:white;border-radius:20px;
            max-width:480px;width:100%;
            max-height:80%;overflow-y:auto;
            box-shadow:0 24px 64px rgba(0,0,0,0.28);
            font-family:'Noto Sans KR',sans-serif;
            animation:noticeSlideUp 0.3s cubic-bezier(0.175,0.885,0.32,1.275);
        ">
            <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:16px 20px 14px;border-radius:20px 20px 0 0;position:relative;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                    <span style="font-size:1.4rem;">📢</span>
                    <span style="background:rgba(255,255,255,0.22);color:white;font-size:0.7rem;font-weight:700;padding:2px 9px;border-radius:20px;">미리보기</span>
                    <span style="background:rgba(255,255,255,0.15);color:white;font-size:0.7rem;padding:2px 9px;border-radius:20px;">${targetLabel}</span>
                </div>
                <h2 style="margin:0;color:white;font-size:1.15rem;font-weight:700;line-height:1.4;padding-right:36px;">${title}</h2>
                <button id="notice-preview-close-x" style="position:absolute;top:12px;right:12px;background:rgba(255,255,255,0.2);border:none;color:white;width:30px;height:30px;border-radius:50%;font-size:1.1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;">&times;</button>
            </div>
            <div style="padding:20px 24px 24px;">
                <div style="background:#f7f8ff;border-radius:12px;padding:16px;line-height:1.85;color:#2d2d3a;font-size:0.9rem;white-space:pre-wrap;word-break:break-word;min-height:50px;border:1px solid #e8ecff;">${content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>
                ${periodHtml}
                <div style="display:flex;gap:10px;margin-top:18px;">
                    <button style="flex:1.2;padding:10px 12px;border:2px solid #dde1f0;background:white;color:#888;border-radius:10px;font-size:0.82rem;cursor:pointer;font-family:'Noto Sans KR',sans-serif;" disabled>오늘 하루 보지 않기</button>
                    <button id="notice-preview-close-btn" style="flex:2;padding:10px 18px;background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;border-radius:10px;font-size:0.9rem;cursor:pointer;font-weight:700;font-family:'Noto Sans KR',sans-serif;">확인</button>
                </div>
            </div>
        </div>
    `;

    container.appendChild(overlay);

    function closePreview() {
        overlay.style.opacity = '0';
        overlay.style.transition = 'opacity 0.18s';
        setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 200);
    }

    document.getElementById('notice-preview-close-x').addEventListener('click', closePreview);
    document.getElementById('notice-preview-close-btn').addEventListener('click', closePreview);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closePreview(); });
}

/**
 * 발송 이력 로드 및 렌더링
 */
async function loadNoticeHistory() {
    const listEl = document.getElementById('notice-history-list');
    const countEl = document.getElementById('notice-history-count');
    if (!listEl) return;

    try {
        if (!window.db || !window.collection || !window.getDocs || !window.query || !window.orderBy || !window.limit) {
            listEl.innerHTML = '<div style="text-align:center;color:#bbb;padding:20px;font-size:0.85rem;">Firebase 연결 필요</div>';
            return;
        }

        const historyRef = window.collection(window.db, 'noticeHistory');
        const q = window.query(historyRef, window.orderBy('savedAt', 'desc'), window.limit(20));
        const snapshot = await window.getDocs(q);

        if (snapshot.empty) {
            listEl.innerHTML = '<div style="text-align:center;color:#bbb;padding:30px 0;font-size:0.875rem;">📭 아직 발송 이력이 없습니다.</div>';
            if (countEl) countEl.textContent = '0';
            return;
        }

        // system/notice 현재 상태 조회 (실제 활성 여부 판단용)
        let liveNotice = null;
        try {
            const noticeDocRef = window.doc(window.db, 'system', 'notice');
            const noticeDoc = await window.getDoc(noticeDocRef);
            if (noticeDoc.exists()) liveNotice = noticeDoc.data();
        } catch (e) { /* 무시 */ }

        const targetLabels = { all: '전체', student: '학생', teacher: '교사' };

        // 이력 데이터 맵 저장 (불러오기용)
        window._noticeHistoryMap = {};

        let html = '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;">';
        html += `<thead><tr style="background:#f7f8ff;">
            <th style="padding:10px 12px;text-align:center;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;">제목</th>
            <th style="padding:10px 12px;text-align:center;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;white-space:nowrap;">대상</th>
            <th style="padding:10px 12px;text-align:center;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;white-space:nowrap;">상태</th>
            <th style="padding:10px 12px;text-align:center;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;white-space:nowrap;">기간</th>
            <th style="padding:10px 12px;text-align:right;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;white-space:nowrap;">저장일시</th>
            <th style="padding:10px 12px;text-align:center;color:#555;font-weight:600;border-bottom:1.5px solid #e8ecff;white-space:nowrap;"></th>
        </tr></thead><tbody>`;

        let rowIdx = 0;
        snapshot.forEach(docSnap => {
            const h = docSnap.data();
            window._noticeHistoryMap[docSnap.id] = h;

            const savedAt = h.savedAt ? new Date(h.savedAt) : null;
            const dateStr = savedAt ? `${savedAt.getFullYear()}.${String(savedAt.getMonth()+1).padStart(2,'0')}.${String(savedAt.getDate()).padStart(2,'0')} ${String(savedAt.getHours()).padStart(2,'0')}:${String(savedAt.getMinutes()).padStart(2,'0')}` : '-';
            const target = targetLabels[h.target || 'all'] || '전체';
            // 가장 최근 이력(첫 번째 행)이고 liveNotice와 savedAt이 일치하면 실제 live 상태 사용
            const isLiveCurrent = liveNotice && h.savedAt && liveNotice.updatedAt === h.savedAt;
            const isActive = isLiveCurrent ? liveNotice.isActive : h.isActive;
            const statusBadge = isActive
                ? '<span style="background:#d4edda;color:#155724;padding:2px 8px;border-radius:20px;font-size:0.75rem;font-weight:700;white-space:nowrap;">활성</span>'
                : '<span style="background:#f8d7da;color:#721c24;padding:2px 8px;border-radius:20px;font-size:0.75rem;font-weight:700;white-space:nowrap;">비활성</span>';
            const period = (h.startDate || h.endDate)
                ? `${h.startDate||''}<br>~${h.endDate||''}`
                : '기간 무제한';
            const rowBg = rowIdx % 2 === 0 ? 'white' : '#fafbff';

            html += `<tr style="background:${rowBg};border-bottom:1px solid #f0f2ff;" id="notice-row-${docSnap.id}">
                <td style="padding:10px 12px;text-align:center;color:#2d2d3a;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${h.title||''}">${h.title || '-'}</td>
                <td style="padding:10px 8px;text-align:center;white-space:nowrap;"><span style="background:#e8ecff;color:#667eea;padding:2px 8px;border-radius:20px;font-size:0.75rem;font-weight:600;white-space:nowrap;">${target}</span></td>
                <td style="padding:10px 8px;text-align:center;white-space:nowrap;" id="notice-status-cell-${docSnap.id}">${statusBadge}</td>
                <td style="padding:10px 8px;text-align:center;color:#666;font-size:0.8rem;white-space:normal;word-break:break-all;min-width:80px;" id="notice-period-cell-${docSnap.id}">${period}</td>
                <td style="padding:10px 12px;text-align:right;color:#999;font-size:0.8rem;white-space:nowrap;">${dateStr}</td>
                <td style="padding:10px 8px;text-align:center;white-space:nowrap;">
                    <button onclick="loadHistoryToForm('${docSnap.id}')" title="수정"
                        style="background:none;border:1px solid #c8e6c9;color:#388e3c;border-radius:6px;padding:3px 8px;font-size:0.8rem;cursor:pointer;line-height:1;margin-right:4px;">
                        <i class='bx bx-edit'></i>
                    </button>
                    <button onclick="deleteNoticeHistory('${docSnap.id}')" title="이력 삭제"
                        style="background:none;border:1px solid #ffcdd2;color:#e53935;border-radius:6px;padding:3px 8px;font-size:0.8rem;cursor:pointer;line-height:1;">
                        <i class='bx bx-trash'></i>
                    </button>
                </td>
            </tr>`;
            rowIdx++;
        });

        html += '</tbody></table>';
        listEl.innerHTML = html;
        if (countEl) countEl.textContent = snapshot.size;

    } catch (error) {
        console.error('공지 이력 로드 오류:', error);
        listEl.innerHTML = `<div style="text-align:center;color:#dc3545;padding:20px;font-size:0.85rem;">이력 로드 오류: ${error.message}</div>`;
    }
}

/**
 * 현재 활성 공지 중지 (isActive → false)
 */
window.stopCurrentNotice = async function stopCurrentNotice() {
    if (!confirm('현재 발송 중인 공지를 중지하시겠습니까?\n(내용은 유지되며 팝업 표시만 중단됩니다)')) return;
    try {
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase가 연결되지 않았습니다.', 'error');
            return;
        }
        if (window.MaumData && typeof window.MaumData.updateSystemNotice === 'function') {
            await window.MaumData.updateSystemNotice({ isActive: false }, noticesRepoDeps());
        } else {
            await window.updateDoc(window.doc(window.db, 'system', 'notice'), { isActive: false });
        }

        // 토글 UI 업데이트
        const toggle = document.getElementById('notice-active-toggle');
        if (toggle) { toggle.checked = false; updateNoticeToggleUI(false); }

        const resultEl = document.getElementById('notice-save-result');
        if (resultEl) resultEl.innerHTML = '<span style="color:#e65100;">⏹ 공지가 중지되었습니다. 다시 활성화하려면 토글을 켜고 저장하세요.</span>';
        showNotification('공지가 중지되었습니다.', 'success');

        // 이력 새로고침 (상태 반영)
        loadNoticeHistory();
    } catch (error) {
        console.error('공지 중지 오류:', error);
        showNotification('공지 중지 중 오류가 발생했습니다.', 'error');
    }
};

/**
 * 발송 이력 항목을 폼에 불러오기
 */
window.loadHistoryToForm = function loadHistoryToForm(docId) {
    const h = window._noticeHistoryMap && window._noticeHistoryMap[docId];
    if (!h) { showNotification('이력 데이터를 찾을 수 없습니다.', 'error'); return; }

    const titleEl = document.getElementById('notice-title');
    const contentEl = document.getElementById('notice-content');
    const targetEl = document.getElementById('notice-target');
    const startEl = document.getElementById('notice-start-date');
    const endEl = document.getElementById('notice-end-date');
    const toggle = document.getElementById('notice-active-toggle');

    if (titleEl) titleEl.value = h.title || '';
    if (contentEl) contentEl.value = h.content || '';
    if (targetEl) targetEl.value = h.target || 'all';
    if (startEl) startEl.value = h.startDate || '';
    if (endEl) endEl.value = h.endDate || '';
    if (toggle) { toggle.checked = !!h.isActive; updateNoticeToggleUI(!!h.isActive); }

    // 현재 편집 중인 이력 ID 저장
    window._editingHistoryDocId = docId;

    const resultEl = document.getElementById('notice-save-result');
    if (resultEl) resultEl.innerHTML = `
        <div style="background:#fff3e0;border:1.5px solid #ffb74d;border-radius:8px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span style="color:#e65100;font-size:0.88rem;font-weight:600;">✏️ 이력 수정 모드 — 제목·내용과 기간·상태·대상을 모두 수정하고 아래 버튼을 누르세요.</span>
            <div style="display:flex;gap:8px;flex-shrink:0;">
                <button onclick="updateNoticeHistory('${docId}')" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;border-radius:8px;padding:7px 16px;font-size:0.85rem;cursor:pointer;font-weight:700;font-family:'Noto Sans KR',sans-serif;">이력 수정 저장</button>
                <button onclick="cancelHistoryEdit()" style="background:none;border:1.5px solid #dde1f0;color:#888;border-radius:8px;padding:7px 12px;font-size:0.85rem;cursor:pointer;font-family:'Noto Sans KR',sans-serif;">취소</button>
            </div>
        </div>
    `;

    titleEl && titleEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showNotification('이력을 폼으로 불러왔습니다. 내용과 설정을 수정한 후 저장해주세요.', 'success');
};

/**
 * 발송 이력 개별 삭제
 */
async function deleteNoticeHistory(docId) {
    if (!confirm('이 발송 이력을 삭제하시겠습니까?')) return;
    try {
        if (window.MaumData && typeof window.MaumData.deleteNoticeHistoryEntry === 'function') {
            await window.MaumData.deleteNoticeHistoryEntry(docId, noticesRepoDeps());
        } else {
            await window.deleteDoc(window.doc(window.db, 'noticeHistory', docId));
        }
        // 편집 중인 이력이 삭제된 경우 편집 모드 해제
        if (window._editingHistoryDocId === docId) cancelHistoryEdit();
        showNotification('발송 이력이 삭제되었습니다.', 'success');
        loadNoticeHistory();
    } catch (error) {
        console.error('발송 이력 삭제 오류:', error);
        showNotification('발송 이력 삭제 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 발송 이력 항목 직접 수정 (기간·상태·대상)
 */
window.updateNoticeHistory = async function updateNoticeHistory(docId) {
    try {
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase가 연결되지 않았습니다.', 'error');
            return;
        }
        const targetEl = document.getElementById('notice-target');
        const startEl  = document.getElementById('notice-start-date');
        const endEl    = document.getElementById('notice-end-date');
        const toggle   = document.getElementById('notice-active-toggle');
        const titleEl  = document.getElementById('notice-title');
        const contentEl = document.getElementById('notice-content');

        const updateData = {
            target:    targetEl?.value  || 'all',
            startDate: startEl?.value   || '',
            endDate:   endEl?.value     || '',
            isActive:  toggle?.checked  || false,
            title:     titleEl?.value?.trim()   || '',
            content:   contentEl?.value?.trim() || '',
        };

        if (window.MaumData && typeof window.MaumData.updateNoticeHistoryEntry === 'function') {
            await window.MaumData.updateNoticeHistoryEntry(docId, updateData, noticesRepoDeps());
        } else {
            await window.updateDoc(window.doc(window.db, 'noticeHistory', docId), updateData);
        }

        showNotification('이력이 수정되었습니다.', 'success');
        cancelHistoryEdit();
        loadNoticeHistory();
    } catch (error) {
        console.error('이력 수정 오류:', error);
        showNotification('이력 수정 중 오류가 발생했습니다.', 'error');
    }
};

/**
 * 이력 편집 모드 취소
 */
window.cancelHistoryEdit = function cancelHistoryEdit() {
    window._editingHistoryDocId = null;
    const resultEl = document.getElementById('notice-save-result');
    if (resultEl) resultEl.innerHTML = '';
};

// 전역 등록
window.saveNoticeSettings = saveNoticeSettings;
window.deleteNoticeSettings = deleteNoticeSettings;
window.previewNoticePopup = previewNoticePopup;
window.loadNoticeInBackground = loadNoticeInBackground;
window.loadNoticeHistory = loadNoticeHistory;
window.deleteNoticeHistory = deleteNoticeHistory;
// stopCurrentNotice, loadHistoryToForm은 함수 정의 시 window에 직접 등록됨
window.hideNotification = hideNotification;
window.TeacherDashboard = TeacherDashboard;
window.getStudentsByClass = getStudentsByClass;

// 설정 관련 함수들도 전역으로 노출
window.updateBasicInfo = updateBasicInfo;
window.saveClassSettings = saveClassSettings;
window.changePassword = changePassword;
window.updateSecuritySettings = updateSecuritySettings;
window.updateApiKey = updateApiKey;

// ===== 감정 단계 관리 (교사 설정) =====
// 우리 반의 감정 단계를 조회/표시하고 교사가 ▲/▼로 조절. 단계는 classSettings에 저장되며
// 감정 나침반(체크)·감정 학습하기가 같은 값을 참조한다.
async function renderEmotionLevelControl() {
    const box = document.getElementById('emotion-level-control');
    if (!box) return;
    const info = TeacherDashboard.teacherInfo || {};
    const md = window.MaumData;
    if (!md || typeof window.getClassEmotionLevel !== 'function') {
        box.innerHTML = '<div class="form-hint">감정 단계 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.</div>';
        return;
    }
    try {
        const max = md.emotionMaxLevel || 8;
        const inf = (typeof window.getClassEmotionInfo === 'function')
            ? await window.getClassEmotionInfo(info.school, info.grade, info.class)
            : { level: await window.getClassEmotionLevel(info.school, info.grade, info.class), promptedSemester: null };
        const level = inf.level;
        const emotions = md.emotionsForLevel(level);
        const next = md.nextLevelEmotions(level);
        // 학기 자동 추천(제안만): 새 학기 + 아직 이번 학기 제안 안 함 + 최고 단계 아님
        const semKey = md.academicSemesterKey ? md.academicSemesterKey(new Date()) : '';
        const showPrompt = level < max && !!semKey && inf.promptedSemester !== semKey;
        const renderReactEmotionLevelControl = (progressSummary) => {
            if (typeof window.mountTeacherEmotionLevelControl !== 'function') return false;
            return !!window.mountTeacherEmotionLevelControl(box, {
                level,
                max,
                emotions,
                next,
                showPrompt,
                progressSummary,
                onAdjust: adjustEmotionLevel,
                onRaisePrompt: raiseEmotionLevelFromPrompt,
                onDismissPrompt: dismissEmotionLevelPrompt
            });
        };

        if (renderReactEmotionLevelControl(null)) {
            if (typeof window.getClassEmotionLearningProgress === 'function' && md.summarizeClassProgress) {
                window.getClassEmotionLearningProgress(info.school, info.grade, info.class)
                    .then((docs) => {
                        renderReactEmotionLevelControl(md.summarizeClassProgress(docs, level));
                    })
                    .catch((e) => console.warn('학급 학습 완료 요약 조회 실패:', e));
            }
            return;
        }

        const promptHtml = showPrompt ? `
            <div style="margin-bottom:12px; padding:10px 12px; background:#e8f5e9; border-left:4px solid #43a047; border-radius:8px;">
                <div style="font-weight:700; margin-bottom:6px;">🌱 새 학기예요!</div>
                <div class="form-hint" style="margin-bottom:8px;">감정 학습하기로 충분히 가르쳤다면 한 단계 올려보세요. (자동으로 오르지 않아요)</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="raiseEmotionLevelFromPrompt()">▲ 한 단계 올리기</button>
                    <button class="btn btn-secondary" onclick="dismissEmotionLevelPrompt()">이번 학기 그대로</button>
                </div>
            </div>` : '';
        box.innerHTML = promptHtml + `
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:10px;">
                <button class="btn btn-secondary" onclick="adjustEmotionLevel(-1)" ${level <= 1 ? 'disabled' : ''}>▼ 내리기</button>
                <div style="font-weight:700; font-size:1.05rem;">현재 ${level}단계 · 감정 ${emotions.length}개</div>
                <button class="btn btn-primary" onclick="adjustEmotionLevel(1)" ${level >= max ? 'disabled' : ''}>▲ 올리기</button>
            </div>
            <div class="form-hint" style="margin-bottom:8px;">감정 학습하기로 충분히 가르친 뒤 단계를 올리면, 감정 나침반에서 고를 수 있는 감정이 늘어납니다.</div>
            <div>
                <strong style="font-size:0.85rem;">지금 우리 반 감정</strong>
                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
                    ${emotions.map(e => `<span style="background:#f1eefc;border-radius:999px;padding:2px 10px;font-size:0.85rem;">${e.icon} ${e.name}</span>`).join('')}
                </div>
            </div>
            ${next.length
                ? `<div class="form-hint" style="margin-top:10px;">다음 단계에서 새로 배울 감정: ${next.map(e => e.name).join(', ')}</div>`
                : '<div class="form-hint" style="margin-top:10px;">최고 단계예요. 모든 감정을 사용하고 있어요.</div>'}
        `;
        // 이번 단계 학습 완료 현황(감정 학습하기 퀴즈 통과자) — 비동기로 한 줄 덧붙임.
        if (typeof window.getClassEmotionLearningProgress === 'function' && md.summarizeClassProgress) {
            window.getClassEmotionLearningProgress(info.school, info.grade, info.class)
                .then((docs) => {
                    const sum = md.summarizeClassProgress(docs, level);
                    const el = document.createElement('div');
                    el.className = 'form-hint';
                    el.style.marginTop = '10px';
                    const names = sum.names.length ? ` (${sum.names.join(', ')})` : '';
                    el.innerHTML = `📚 이번 단계 학습 완료: <strong>${sum.completed}명</strong>${names}`;
                    box.appendChild(el);
                })
                .catch((e) => console.warn('학급 학습 완료 요약 조회 실패:', e));
        }
    } catch (e) {
        console.error('감정 단계 표시 오류:', e);
        box.innerHTML = '<div class="form-hint">감정 단계를 불러오지 못했습니다.</div>';
    }
}
window.renderEmotionLevelControl = renderEmotionLevelControl;

async function adjustEmotionLevel(delta) {
    const info = TeacherDashboard.teacherInfo || {};
    const md = window.MaumData;
    if (!md || typeof window.getClassEmotionLevel !== 'function' || typeof window.setClassEmotionLevel !== 'function') return;
    const notify = window.showNotification || function () {};
    try {
        const max = md.emotionMaxLevel || 8;
        const cur = await window.getClassEmotionLevel(info.school, info.grade, info.class);
        let target = cur + delta;
        if (target < 1) target = 1;
        if (target > max) target = max;
        if (target === cur) return;
        await window.setClassEmotionLevel(info.school, info.grade, info.class, target);
        notify(`감정 단계를 ${target}단계로 변경했습니다.`, 'success');
        renderEmotionLevelControl();
    } catch (e) {
        console.error('감정 단계 변경 실패:', e);
        notify('감정 단계 변경에 실패했습니다.', 'error');
    }
}
window.adjustEmotionLevel = adjustEmotionLevel;

// 학기 추천 배너: 한 단계 올리기(+이번 학기 제안 완료 표시)
async function raiseEmotionLevelFromPrompt() {
    const info = TeacherDashboard.teacherInfo || {};
    const md = window.MaumData;
    const semKey = md && md.academicSemesterKey ? md.academicSemesterKey(new Date()) : '';
    try {
        if (semKey && typeof window.markEmotionLevelPrompted === 'function') {
            await window.markEmotionLevelPrompted(info.school, info.grade, info.class, semKey);
        }
        await adjustEmotionLevel(1); // 단계 +1 후 재렌더(배너는 제안 완료 표시로 사라짐)
    } catch (e) {
        console.error('학기 추천 진급 실패:', e);
    }
}
window.raiseEmotionLevelFromPrompt = raiseEmotionLevelFromPrompt;

// 학기 추천 배너: 이번 학기 그대로(제안 완료만 표시 → 같은 학기 재제안 안 함)
async function dismissEmotionLevelPrompt() {
    const info = TeacherDashboard.teacherInfo || {};
    const md = window.MaumData;
    const semKey = md && md.academicSemesterKey ? md.academicSemesterKey(new Date()) : '';
    try {
        if (semKey && typeof window.markEmotionLevelPrompted === 'function') {
            await window.markEmotionLevelPrompted(info.school, info.grade, info.class, semKey);
        }
        renderEmotionLevelControl();
    } catch (e) {
        console.error('학기 추천 닫기 실패:', e);
    }
}
window.dismissEmotionLevelPrompt = dismissEmotionLevelPrompt;

// ===== 학생 화면 구성 (모듈 노출 큐레이션) =====
// 학생 대시보드에 보일 활동(모듈)을 학급별로 선택. 기본 전체 노출(하위호환).
function getStudentModuleList() {
    const md = window.MaumData;
    const base = (md && Array.isArray(md.testCollections))
        ? md.testCollections.map(c => ({ id: c.id, title: (c.ui && c.ui.title) || c.id }))
        : [];
    base.push({ id: 'emotion-learning', title: '감정 학습하기' });
    return base;
}

async function renderStudentModuleVisibility() {
    const box = document.getElementById('student-module-visibility');
    if (!box) return;
    const info = TeacherDashboard.teacherInfo || {};
    if (typeof window.getClassHiddenModules !== 'function') {
        box.innerHTML = '<div class="form-hint">모듈 설정을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.</div>';
        return;
    }
    try {
        const hidden = await window.getClassHiddenModules(info.school, info.grade, info.class);
        const mods = getStudentModuleList();
        box.innerHTML = `
            <div class="form-hint" style="margin-bottom:8px;">체크된 활동만 학생 화면에 보입니다. (기본: 전체 표시)</div>
            <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">
                ${mods.map(m => `
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                        <input type="checkbox" class="student-module-chk" value="${m.id}" ${hidden.indexOf(m.id) === -1 ? 'checked' : ''}>
                        <span>${m.title}</span>
                    </label>`).join('')}
            </div>
            <div class="card-actions" style="display:flex; justify-content:flex-end;">
                <button class="btn btn-primary" onclick="saveStudentModuleVisibility()"><i class='bx bx-save'></i> 저장</button>
            </div>
        `;
    } catch (e) {
        console.error('학생 화면 구성 표시 오류:', e);
        box.innerHTML = '<div class="form-hint">모듈 설정을 불러오지 못했습니다.</div>';
    }
}
window.renderStudentModuleVisibility = renderStudentModuleVisibility;

async function saveStudentModuleVisibility() {
    const info = TeacherDashboard.teacherInfo || {};
    const notify = window.showNotification || function () {};
    if (typeof window.setClassHiddenModules !== 'function') return;
    try {
        const all = getStudentModuleList().map(m => m.id);
        const checked = Array.from(document.querySelectorAll('.student-module-chk:checked')).map(c => c.value);
        const hidden = all.filter(id => checked.indexOf(id) === -1);
        await window.setClassHiddenModules(info.school, info.grade, info.class, hidden);
        notify('학생 화면 구성을 저장했습니다.', 'success');
    } catch (e) {
        console.error('학생 화면 구성 저장 실패:', e);
        notify('저장에 실패했습니다.', 'error');
    }
}
window.saveStudentModuleVisibility = saveStudentModuleVisibility;
window.deleteTeacherAccount = deleteTeacherAccount;

// 관리자 전용 함수들
window.loadSystemStats = loadSystemStats;
window.refreshSystemStats = refreshSystemStats;
window.checkApiStatus = checkApiStatus;
window.updateSystemApiKey = updateSystemApiKey;
window.testApiKey = testApiKey;

window.updateAdminAccount = updateAdminAccount;
window.setupAdminSettingsEvents = setupAdminSettingsEvents;
window.checkDataTypeStatus = checkDataTypeStatus;
window.fixDataTypeConsistency = fixDataTypeConsistency;
window.fixGradeToStringConsistency = fixGradeToStringConsistency;
window.fixAllDataToStringConsistency = fixAllDataToStringConsistency;
window.deleteSchoolData = deleteSchoolData;

/**
 * 백그라운드에서 시스템 통계 로드 (UI 업데이트 포함)
 */
async function loadSystemStatsInBackground() {
    try {
        // 실제 데이터 로드
        const stats = await loadSystemStatsData();
        
        // UI 업데이트 (요소가 존재하는 경우에만)
        const teachersEl = document.getElementById('total-teachers');
        const studentsEl = document.getElementById('total-students');
        const schoolsEl = document.getElementById('total-schools');
        const emotionsEl = document.getElementById('total-emotions');
        
        if (teachersEl) teachersEl.innerHTML = stats.teachers;
        if (studentsEl) studentsEl.innerHTML = stats.students;
        if (schoolsEl) schoolsEl.innerHTML = stats.schools;
        if (emotionsEl) emotionsEl.innerHTML = stats.emotions;
        
    } catch (error) {
        console.error('백그라운드 시스템 통계 로드 오류:', error);
    }
}

/**
 * 백그라운드에서 API 상태 확인 (UI 업데이트 포함)
 */
async function checkApiStatusInBackground() {
    try {
        const status = await checkApiStatusData();
        const statusEl = document.getElementById('api-status');
        if (statusEl) {
            statusEl.innerHTML = status;
        }
    } catch (error) {
        console.error('백그라운드 API 상태 확인 오류:', error);
    }
}

/**
 * 시스템 통계 데이터만 로드 (UI 업데이트 없이)
 */
async function loadSystemStatsData() {
    try {
        // 성능 최적화를 위해 샘플링 방식 사용
        const teachersRef = collection(window.db, "teachers");
        const studentsRef = collection(window.db, "students");
        const emotionsRef = collection(window.db, "emotions");
        
        // 1000단위 범위로 표시하는 헬퍼 함수
        async function getApproximateCount(collectionRef) {
            // 먼저 1000개까지 체크
            let snapshot = await getDocs(query(collectionRef, window.limit(1000)));
            
            if (snapshot.size < 1000) {
                // 1000개 미만이면 정확한 숫자 반환
                return snapshot.size;
            }
            
            // 1000개 이상이면 범위 체크
            const ranges = [2000, 3000, 4000, 5000];
            
            for (let i = 0; i < ranges.length; i++) {
                const currentLimit = ranges[i];
                snapshot = await getDocs(query(collectionRef, window.limit(currentLimit)));
                
                if (snapshot.size < currentLimit) {
                    // 이전 범위에 속함 (예: 1000+, 2000+, 3000+, 4000+)
                    const previousRange = i === 0 ? 1000 : ranges[i-1];
                    return `${previousRange}+`;
                }
            }
            
            // 5000개 이상인 경우
            return "5000+";
        }
        
        // 각 컬렉션의 개수를 병렬로 계산
        const [teachersCount, studentsCount, emotionsCount] = await Promise.all([
            getApproximateCount(teachersRef),
            getApproximateCount(studentsRef),
            getApproximateCount(emotionsRef)
        ]);

        // 학교 수는 기존 getSchoolList 함수를 사용하여 정확하게 계산
        const schoolsList = await getSchoolList();

        return {
            teachers: teachersCount,
            students: studentsCount,
            schools: schoolsList.length,
            emotions: emotionsCount
        };

    } catch (error) {
        console.error('시스템 통계 로드 오류:', error);
        return {
            teachers: '로드 실패',
            students: '로드 실패',
            schools: '로드 실패',
            emotions: '로드 실패'
        };
    }
}

/**
 * API 상태 데이터만 확인 (UI 업데이트 없이) - 최적화된 버전
 */
async function checkApiStatusData() {
    const apiKey = window.AppState.apiKey;

    if (!apiKey) {
        return '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 키가 설정되지 않았습니다';
    }

    try {
        // 더 빠른 API 테스트를 위해 간단한 텍스트로 테스트하고 타임아웃 설정
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3초 타임아웃
        
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "ok" }] }],
                generationConfig: {
                    maxOutputTokens: 10, // 최소한의 토큰으로 빠른 응답
                    thinkingConfig: { thinkingBudget: 0 }
                }
            }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);

        if (response.ok) {
            return '<i class="bx bx-check-circle" style="color: #4caf50;"></i> API 키가 정상 작동합니다';
        } else if (response.status === 403) {
            return '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 키 권한이 없습니다';
        } else if (response.status === 400) {
            return '<i class="bx bx-warning" style="color: #ff9800;"></i> API 키는 유효하지만 요청에 문제가 있습니다';
        } else {
            return '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 키에 문제가 있습니다';
        }
    } catch (error) {
        if (error.name === 'AbortError') {
            return '<i class="bx bx-time" style="color: #ff9800;"></i> API 응답 시간 초과 (느린 네트워크)';
        }
        return '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 연결에 실패했습니다';
    }
}

/**
 * 시스템 통계 로드
 */
async function loadSystemStats() {
    try {
        // 교사 수 계산
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        const totalTeachers = teachersSnapshot.size;

        // 학생 수 계산
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        const totalStudents = studentsSnapshot.size;

        // 학교 수 계산 - getSchoolList 함수 사용
        const schoolsList = await getSchoolList();
        const totalSchools = schoolsList.length;

        // 감정 기록 수 계산
        const emotionsRef = collection(window.db, "emotions");
        const emotionsSnapshot = await getDocs(emotionsRef);
        const totalEmotions = emotionsSnapshot.size;

        // UI 업데이트
        document.getElementById('total-teachers').textContent = totalTeachers;
        document.getElementById('total-students').textContent = totalStudents;
        document.getElementById('total-schools').textContent = totalSchools;
        document.getElementById('total-emotions').textContent = totalEmotions;

    } catch (error) {
        console.error('시스템 통계 로드 오류:', error);
        showNotification('시스템 통계를 불러오는 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 시스템 통계 새로고침 - 최적화된 버전
 */
async function refreshSystemStats() {
    showNotification('시스템 통계를 새로고침하고 있습니다...', 'info');
    
    // UI에 로딩 상태 표시
    const teachersEl = document.getElementById('total-teachers');
    const studentsEl = document.getElementById('total-students');
    const schoolsEl = document.getElementById('total-schools');
    const emotionsEl = document.getElementById('total-emotions');
    
    if (teachersEl) teachersEl.innerHTML = '<span style="font-size: 0.9rem; color: #999;">로딩중</span>';
    if (studentsEl) studentsEl.innerHTML = '<span style="font-size: 0.9rem; color: #999;">로딩중</span>';
    if (schoolsEl) schoolsEl.innerHTML = '<span style="font-size: 0.9rem; color: #999;">로딩중</span>';
    if (emotionsEl) emotionsEl.innerHTML = '<span style="font-size: 0.9rem; color: #999;">로딩중</span>';
    
    try {
        // 백그라운드에서 새 데이터 로드
        await loadSystemStatsInBackground();
        showNotification('시스템 통계가 업데이트되었습니다.', 'success');
    } catch (error) {
        console.error('통계 새로고침 오류:', error);
        showNotification('통계 새로고침 중 오류가 발생했습니다.', 'error');
        
        // 오류 시 기본값 표시
        if (teachersEl) teachersEl.innerHTML = '<span style="font-size: 0.9rem; color: #f44336;">오류</span>';
        if (studentsEl) studentsEl.innerHTML = '<span style="font-size: 0.9rem; color: #f44336;">오류</span>';
        if (schoolsEl) schoolsEl.innerHTML = '<span style="font-size: 0.9rem; color: #f44336;">오류</span>';
        if (emotionsEl) emotionsEl.innerHTML = '<span style="font-size: 0.9rem; color: #f44336;">오류</span>';
    }
}

/**
 * API 상태 확인
 */
async function checkApiStatus() {
    const apiStatus = document.getElementById('api-status');
    const apiKey = window.AppState.apiKey;

    if (!apiKey) {
        apiStatus.innerHTML = '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 키가 설정되지 않았습니다';
        return;
    }

    apiStatus.innerHTML = '<i class="bx bx-time"></i> API 상태 확인 중...';

    try {
        // 간단한 API 테스트 호출
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "테스트" }] }]
            })
        });

        if (response.ok) {
            apiStatus.innerHTML = '<i class="bx bx-check-circle" style="color: #4caf50;"></i> API 키가 정상 작동합니다';
        } else {
            apiStatus.innerHTML = '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 키에 문제가 있습니다';
        }
    } catch (error) {
        apiStatus.innerHTML = '<i class="bx bx-x-circle" style="color: #f44336;"></i> API 연결에 실패했습니다';
    }
}

/**
 * 시스템 API 키 업데이트
 */
async function updateSystemApiKey() {
    try {
        const newApiKey = document.getElementById('system-api-key').value.trim();
        
        if (!newApiKey) {
            showNotification('API 키를 입력해주세요.', 'error');
            return;
        }

        // 전역 AppState 업데이트
        window.AppState.apiKey = newApiKey;
        
        // 🆕 모든 모듈에 새로운 기본 API 키 즉시 전파
        if (typeof window.setGlobalApiKey === 'function') {
            window.setGlobalApiKey(newApiKey);
            console.log('🔑 관리자 설정: 새로운 기본 API 키가 모든 모듈에 전파되었습니다');
        }
        
        showNotification('시스템 API 키가 업데이트되었습니다. 모든 모듈에 즉시 반영되었습니다.', 'success');
        
        // API 상태 다시 확인
        await checkApiStatus();

    } catch (error) {
        console.error('API 키 업데이트 오류:', error);
        showNotification('API 키 업데이트 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 교사 개인 API 키 테스트
 */
async function testTeacherApiKey() {
    const testBtn = document.getElementById('test-api-btn');
    const resultDiv = document.getElementById('api-test-result');
    const apiKeyInput = document.getElementById('settings-api-key');
    
    if (!apiKeyInput) {
        console.error('API 키 입력 필드를 찾을 수 없습니다.');
        return;
    }
    
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        showApiTestResult(resultDiv, 'error', '❌ 테스트할 API 키를 입력해주세요.');
        return;
    }
    
    // 테스트 시작
    testBtn.disabled = true;
    testBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 테스트 중...';
    showApiTestResult(resultDiv, 'loading', '🔄 API 키를 테스트하고 있습니다...');
    
    try {
        const testResult = await performApiKeyTest(apiKey);
        
        if (testResult.success) {
            showApiTestResult(resultDiv, 'success', `✅ API 키가 정상적으로 작동합니다!<br><small>응답 시간: ${testResult.responseTime}ms</small>`);
        } else {
            let errorMessage = '❌ API 키 테스트 실패: ';
            
            switch (testResult.errorType) {
                case 'invalid_key':
                    errorMessage += '잘못된 API 키입니다. 키를 다시 확인해주세요.';
                    break;
                case 'quota_exceeded':
                    errorMessage += 'API 사용 한도가 초과되었습니다. 잠시 후 다시 시도하거나 새로운 API 키를 사용해주세요.';
                    break;
                case 'permission_denied':
                    errorMessage += 'API 키 권한이 없습니다. Gemini API가 활성화되어 있는지 확인해주세요.';
                    break;
                case 'network_error':
                    errorMessage += '네트워크 연결 오류입니다. 인터넷 연결을 확인해주세요.';
                    break;
                default:
                    errorMessage += testResult.error || '알 수 없는 오류가 발생했습니다.';
            }
            
            showApiTestResult(resultDiv, 'error', errorMessage);
        }
        
    } catch (error) {
        console.error('API 키 테스트 중 오류:', error);
        showApiTestResult(resultDiv, 'error', '❌ 테스트 중 오류가 발생했습니다: ' + error.message);
    } finally {
        // 테스트 완료
        testBtn.disabled = false;
        testBtn.innerHTML = '<i class="bx bx-test-tube"></i> 테스트';
    }
}

/**
 * API 키 실제 테스트 수행
 */
async function performApiKeyTest(apiKey) {
    const startTime = Date.now();
    
    try {
        const testPrompt = "안녕하세요. 이것은 API 키 테스트입니다. '테스트 성공'이라고 간단히 답변해주세요.";
        const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        
        const response = await fetch(`${API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: testPrompt
                    }]
                }],
                generationConfig: {
                    maxOutputTokens: 50,
                    temperature: 0.1,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
            const data = await response.json();
            if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                return {
                    success: true,
                    responseTime: responseTime,
                    response: data.candidates[0].content.parts[0].text
                };
            } else {
                return {
                    success: false,
                    errorType: 'invalid_response',
                    error: '응답 형식이 올바르지 않습니다.'
                };
            }
        } else {
            const errorText = await response.text();
            let errorType = 'unknown';
            
            switch (response.status) {
                case 400:
                    errorType = 'invalid_key';
                    break;
                case 401:
                case 403:
                    errorType = 'permission_denied';
                    break;
                case 429:
                    errorType = 'quota_exceeded';
                    break;
                case 500:
                case 502:
                case 503:
                    errorType = 'server_error';
                    break;
            }
            
            return {
                success: false,
                errorType: errorType,
                error: `HTTP ${response.status}: ${errorText}`,
                responseTime: responseTime
            };
        }
        
    } catch (error) {
        const responseTime = Date.now() - startTime;
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            return {
                success: false,
                errorType: 'network_error',
                error: '네트워크 연결 오류',
                responseTime: responseTime
            };
        }
        
        return {
            success: false,
            errorType: 'unknown',
            error: error.message,
            responseTime: responseTime
        };
    }
}

/**
 * API 테스트 결과 UI 표시
 */
function showApiTestResult(resultDiv, type, message) {
    if (!resultDiv) return;
    
    resultDiv.style.display = 'block';
    resultDiv.className = `api-test-result ${type}`;
    
    let bgColor, borderColor, textColor;
    
    switch (type) {
        case 'success':
            bgColor = '#d4edda';
            borderColor = '#c3e6cb';
            textColor = '#155724';
            break;
        case 'error':
            bgColor = '#f8d7da';
            borderColor = '#f5c6cb';
            textColor = '#721c24';
            break;
        case 'loading':
            bgColor = '#d1ecf1';
            borderColor = '#bee5eb';
            textColor = '#0c5460';
            break;
        default:
            bgColor = '#f8f9fa';
            borderColor = '#dee2e6';
            textColor = '#495057';
    }
    
    resultDiv.style.cssText = `
        display: block;
        padding: 12px 15px;
        margin-bottom: 15px;
        border: 1px solid ${borderColor};
        border-radius: 6px;
        background-color: ${bgColor};
        color: ${textColor};
        font-size: 14px;
        line-height: 1.4;
    `;
    
    resultDiv.innerHTML = message;
}

/**
 * API 키 테스트 (관리자용 - 기존 함수)
 */
async function testApiKey() {
    await checkApiStatus();
}



/**
 * 관리자 계정 업데이트
 */
async function updateAdminAccount() {
    try {
        const name = document.getElementById('admin-name').value.trim();
        const currentPassword = document.getElementById('admin-current-password').value;
        const newPassword = document.getElementById('admin-new-password').value;
        const confirmPassword = document.getElementById('admin-confirm-password').value;

        if (!name) {
            showNotification('관리자 이름을 입력해주세요.', 'error');
            return;
        }

        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;
        console.log('현재 사용자 정보:', currentUser); // 디버깅용

        // 비밀번호 변경이 요청된 경우
        if (newPassword || confirmPassword) {
            if (!currentPassword) {
                showNotification('현재 비밀번호를 입력해주세요.', 'error');
                return;
            }

            if (newPassword !== confirmPassword) {
                showNotification('새 비밀번호가 일치하지 않습니다.', 'error');
                return;
            }

            if (newPassword.length < 4) {
                showNotification('새 비밀번호는 최소 4자 이상이어야 합니다.', 'error');
                return;
            }

            // 관리자 계정인 경우 (Firebase에서 관리)
            if (currentUser.id === 'admin') {
                // Firebase를 통한 관리자 비밀번호 변경
                const result = await window.changeAdminPassword(currentPassword, newPassword);
                
                if (!result.success) {
                    showNotification(result.message, 'error');
                    return;
                }
                
                // 현재 사용자 정보 업데이트
                currentUser.name = name;
                currentUser.password = newPassword;
                TeacherDashboard.teacherInfo = currentUser;
                window.AppState.currentUser = currentUser;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));

                console.log('관리자 비밀번호가 Firebase에 저장됨');
                
                // 입력 필드 초기화
                document.getElementById('admin-current-password').value = '';
                document.getElementById('admin-new-password').value = '';
                document.getElementById('admin-confirm-password').value = '';
                
                showNotification('관리자 비밀번호가 성공적으로 변경되었습니다.', 'success');
                return; // 중복 메시지 방지
                
            } else {
                // 일반 교사 계정인 경우 (Firebase에서 처리)
                console.log('비밀번호 변경 시도 - ID:', currentUser.id);

                const teachersRef = collection(window.db, "teachers");
                const q = query(teachersRef, 
                    where("id", "==", currentUser.id),
                    where("password", "==", currentPassword)
                );
                const snapshot = await getDocs(q);
                
                console.log('비밀번호 검증 결과:', !snapshot.empty);

                if (snapshot.empty) {
                    showNotification('현재 비밀번호가 올바르지 않습니다.', 'error');
                    return;
                }

                // 비밀번호 업데이트
                const teacherDoc = snapshot.docs[0];
                console.log('업데이트할 문서 ID:', teacherDoc.id);

                await updateTeacherByUserIdPreferRepo(currentUser.id, { name, password: newPassword }, teacherDoc.ref);

                console.log('비밀번호 업데이트 완료');

                // 로컬 상태도 업데이트
                currentUser.password = newPassword;
                TeacherDashboard.teacherInfo = currentUser;
                window.AppState.currentUser = currentUser;
            }

            // 입력 필드 초기화 (교사만)
            if (currentUser.id !== 'admin') {
                document.getElementById('admin-current-password').value = '';
                document.getElementById('admin-new-password').value = '';
                document.getElementById('admin-confirm-password').value = '';
                showNotification('교사 계정 정보와 비밀번호가 업데이트되었습니다.', 'success');
            }
        } else {
            // 관리자 이름만 업데이트
            if (currentUser.id === 'admin') {
                // Firebase를 통한 관리자 이름 변경
                const adminInfo = await window.getAdminAccountFromFirebase();
                const result = await window.saveAdminAccountToFirebase({
                    ...adminInfo,
                    name: name
                });
                
                if (result) {
                    // 로컬 상태도 업데이트
                    currentUser.name = name;
                    TeacherDashboard.teacherInfo = currentUser;
                    window.AppState.currentUser = currentUser;
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    
                    // 헤더 정보 업데이트
                    displayTeacherInfo();
                    
                    showNotification('관리자 이름이 성공적으로 변경되었습니다.', 'success');
                } else {
                    showNotification('관리자 이름 업데이트 중 오류가 발생했습니다.', 'error');
                    return;
                }
            } else {
                // 일반 교사 이름 업데이트
                const teachersRef = collection(window.db, "teachers");
                const q = query(teachersRef, where("id", "==", currentUser.id));
                const snapshot = await getDocs(q);

                if (!snapshot.empty) {
                    await updateTeacherByUserIdPreferRepo(currentUser.id, { name }, snapshot.docs[0].ref);

                    showNotification('이름이 업데이트되었습니다.', 'success');
                } else {
                    console.error('교사 계정을 찾을 수 없습니다:', currentUser.id);
                    showNotification('교사 계정을 찾을 수 없습니다.', 'error');
                    return;
                }
            }
        }

        // 로컬 상태 업데이트
        currentUser.name = name;
        TeacherDashboard.teacherInfo = currentUser;
        window.AppState.currentUser = currentUser;

        // 헤더 정보 업데이트
        displayTeacherInfo();

    } catch (error) {
        console.error('관리자 계정 업데이트 오류:', error);
        showNotification(`관리자 계정 업데이트 중 오류가 발생했습니다: ${error.message}`, 'error');
    }
}

/**
 * 관리자 설정 이벤트 설정
 */
function setupAdminSettingsEvents() {
    // 엔터키 이벤트 처리
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            const activeElement = document.activeElement;
            if (activeElement.id === 'admin-current-password' || 
                activeElement.id === 'admin-new-password' || 
                activeElement.id === 'admin-confirm-password') {
                updateAdminAccount();
            } else if (activeElement.id === 'system-api-key') {
                updateSystemApiKey();
            }
        }
    });

    // 안내 팝업 토글 이벤트 설정
    setupNoticeToggleEvent();
}

/**
 * 데이터 타입 상태 확인
 */
async function checkDataTypeStatus() {
    const resultDiv = document.getElementById('data-cleanup-result');
    resultDiv.innerHTML = '<div class="loading-mini">상태 확인 중...</div>';
    
    try {
        // 교사 데이터 타입 확인
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        
        let teacherStringType = 0;
        let teacherNumberType = 0;
        let teacherMixedType = 0;
        
        teachersSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.grade !== null && data.grade !== undefined && data.class !== null && data.class !== undefined) {
                const gradeType = typeof data.grade;
                const classType = typeof data.class;
                
                if (gradeType === 'string' && classType === 'string') {
                    teacherStringType++;
                } else if (gradeType === 'number' && classType === 'number') {
                    teacherNumberType++;
                } else {
                    teacherMixedType++;
                }
            }
        });
        
        // 학생 데이터 타입 확인
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        
        let studentStringType = 0;
        let studentNumberType = 0;
        let studentMixedType = 0;
        
        studentsSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.grade !== null && data.grade !== undefined && data.class !== null && data.class !== undefined) {
                const gradeType = typeof data.grade;
                const classType = typeof data.class;
                
                if (gradeType === 'string' && classType === 'string') {
                    studentStringType++;
                } else if (gradeType === 'number' && classType === 'number') {
                    studentNumberType++;
                } else {
                    studentMixedType++;
                }
            }
        });
        
        resultDiv.innerHTML = `
            <div class="data-status-report">
                <h4>📊 데이터 타입 현황</h4>
                <div class="status-grid">
                    <div class="status-item">
                        <h5>👨‍🏫 교사 데이터</h5>
                        <ul>
                            <li>숫자 타입: ${teacherNumberType}개</li>
                            <li>문자열 타입: ${teacherStringType}개</li>
                            <li>혼합 타입: ${teacherMixedType}개</li>
                        </ul>
                    </div>
                    <div class="status-item">
                        <h5>👩‍🎓 학생 데이터</h5>
                        <ul>
                            <li>숫자 타입: ${studentNumberType}개</li>
                            <li>문자열 타입: ${studentStringType}개</li>
                            <li>혼합 타입: ${studentMixedType}개</li>
                        </ul>
                    </div>
                </div>
                ${(teacherMixedType > 0 || studentMixedType > 0 || 
                   (teacherStringType > 0 && teacherNumberType > 0) ||
                   (studentStringType > 0 && studentNumberType > 0)) ? 
                   '<p class="warning-text">⚠️ 타입 불일치가 발견되었습니다. 수정을 권장합니다.</p>' : 
                   '<p class="success-text">✅ 데이터 타입이 일관되게 관리되고 있습니다.</p>'}
            </div>
        `;
        
    } catch (error) {
        console.error('데이터 타입 확인 오류:', error);
        resultDiv.innerHTML = `<div class="error-text">❌ 상태 확인 중 오류가 발생했습니다: ${error.message}</div>`;
    }
}

/**
 * 데이터 타입 일관성 수정
 */
async function fixDataTypeConsistency() {
    const resultDiv = document.getElementById('data-cleanup-result');
    
    if (!confirm('⚠️ 데이터 타입 일관성을 수정하시겠습니까?\n\n이 작업은 다음을 수행합니다:\n- 모든 교사와 학생의 학년/반을 숫자 타입으로 통일\n- 기존 데이터는 백업되지 않으므로 신중히 결정해주세요.')) {
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-mini">데이터 수정 중... 잠시만 기다려주세요.</div>';
    
    try {
        let teacherFixed = 0;
        let studentFixed = 0;
        
        // 1. 교사 데이터 수정
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        
        const teacherBatch = writeBatch(window.db);
        
        teachersSnapshot.forEach(doc => {
            const data = doc.data();
            let needsUpdate = false;
            const updateData = {};
            
            if (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'number') {
                const numGrade = parseInt(data.grade);
                if (!isNaN(numGrade)) {
                    updateData.grade = numGrade;
                    needsUpdate = true;
                }
            }
            
            if (data.class !== null && data.class !== undefined && typeof data.class !== 'number') {
                const numClass = parseInt(data.class);
                if (!isNaN(numClass)) {
                    updateData.class = numClass;
                    needsUpdate = true;
                }
            }
            
            if (needsUpdate) {
                teacherBatch.update(doc.ref, updateData);
                teacherFixed++;
            }
        });
        
        if (teacherFixed > 0) {
            await teacherBatch.commit();
        }
        
        // 2. 학생 데이터 수정
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        
        // 대량 데이터를 처리하기 위해 청크 단위로 처리
        const students = [];
        studentsSnapshot.forEach(doc => students.push({id: doc.id, ref: doc.ref, data: doc.data()}));
        
        const chunkSize = 500; // Firestore 배치 제한
        for (let i = 0; i < students.length; i += chunkSize) {
            const chunk = students.slice(i, i + chunkSize);
            const studentBatch = writeBatch(window.db);
            
            chunk.forEach(student => {
                const data = student.data;
                let needsUpdate = false;
                const updateData = {};
                
                if (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'number') {
                    const numGrade = parseInt(data.grade);
                    if (!isNaN(numGrade)) {
                        updateData.grade = numGrade;
                        needsUpdate = true;
                    }
                }
                
                if (data.class !== null && data.class !== undefined && typeof data.class !== 'number') {
                    const numClass = parseInt(data.class);
                    if (!isNaN(numClass)) {
                        updateData.class = numClass;
                        needsUpdate = true;
                    }
                }
                
                if (needsUpdate) {
                    studentBatch.update(student.ref, updateData);
                    studentFixed++;
                }
            });
            
            if (chunk.some(student => {
                const data = student.data;
                return (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'number') ||
                       (data.class !== null && data.class !== undefined && typeof data.class !== 'number');
            })) {
                await studentBatch.commit();
            }
        }
        
        resultDiv.innerHTML = `
            <div class="success-report">
                <h4>✅ 데이터 타입 일관성 수정 완료</h4>
                <ul>
                    <li>교사 데이터 수정: ${teacherFixed}개</li>
                    <li>학생 데이터 수정: ${studentFixed}개</li>
                    <li>관련 컬렉션 데이터도 함께 수정되었습니다</li>
                </ul>
                <p class="info-text">모든 학년/반 데이터가 문자열 타입으로 통일되었습니다.</p>
                <p class="warning-text">🔄 변경사항 적용을 위해 페이지를 새로고침해주세요.</p>
                <button class="btn btn-secondary" onclick="checkDataTypeStatus()" style="margin-top: 10px;">
                    <i class='bx bx-refresh'></i> 수정 결과 확인
                </button>
            </div>
        `;
        
        // 캐시 초기화
        if (TeacherDashboard?.cache) {
            TeacherDashboard.cache.clear();
        }
        
        showNotification(`데이터 타입 일관성 수정 완료! (교사 ${teacherFixed}개, 학생 ${studentFixed}개 수정)`, 'success');
        
    } catch (error) {
        console.error('데이터 타입 수정 오류:', error);
        resultDiv.innerHTML = `<div class="error-text">❌ 수정 중 오류가 발생했습니다: ${error.message}</div>`;
        showNotification('데이터 타입 수정 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🆕 학년 데이터를 문자열로 통일 (신규 정책)
 */
async function fixGradeToStringConsistency() {
    const resultDiv = document.getElementById('data-cleanup-result');
    
    if (!confirm('📚 새로운 정책에 따라 학년 데이터를 문자열로 통일하시겠습니까?\n\n이 작업은 다음을 수행합니다:\n- 모든 학년 데이터: 문자열 형태로 통일 (예: 4 → "4")\n- 반/번호 데이터: 숫자 형태로 유지\n\n이는 최신 검색 로직과 호환됩니다.')) {
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-mini">🔄 학년 데이터 통일 중... 잠시만 기다려주세요.</div>';
    
    try {
        let teacherFixed = 0;
        let studentFixed = 0;
        
        console.log('🔧 학년 문자열 통일 작업 시작');
        
        // 1. 교사 데이터 수정
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        
        const teacherBatch = writeBatch(window.db);
        
        teachersSnapshot.forEach(doc => {
            const data = doc.data();
            let needsUpdate = false;
            const updateData = {};
            
            if (data.grade !== null && data.grade !== undefined && typeof data.grade === 'number') {
                updateData.grade = data.grade.toString();
                needsUpdate = true;
                console.log(`🔧 교사 학년 변환: ${data.name} - ${data.grade} → "${data.grade.toString()}"`);
            }
            
            if (needsUpdate) {
                teacherBatch.update(doc.ref, updateData);
                teacherFixed++;
            }
        });
        
        if (teacherFixed > 0) {
            await teacherBatch.commit();
            console.log(`✅ 교사 데이터 수정 완료: ${teacherFixed}건`);
        }
        
        // 2. 학생 데이터 수정
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        
        console.log(`🔧 총 학생 수: ${studentsSnapshot.size}`);
        
        // 대량 데이터를 처리하기 위해 청크 단위로 처리
        const students = [];
        studentsSnapshot.forEach(doc => students.push({id: doc.id, ref: doc.ref, data: doc.data()}));
        
        const chunkSize = 400; // Firestore 배치 제한을 고려
        for (let i = 0; i < students.length; i += chunkSize) {
            const chunk = students.slice(i, i + chunkSize);
            const studentBatch = writeBatch(window.db);
            let chunkUpdates = 0;
            
            chunk.forEach(student => {
                const data = student.data;
                let needsUpdate = false;
                const updateData = {};
                
                // 학년을 문자열로 변환 (새로운 정책)
                if (data.grade !== null && data.grade !== undefined && typeof data.grade === 'number') {
                    updateData.grade = data.grade.toString();
                    needsUpdate = true;
                    chunkUpdates++;
                    console.log(`🔧 학생 학년 변환: ${data.name} (${data.school}) - ${data.grade} → "${data.grade.toString()}"`);
                }
                
                if (needsUpdate) {
                    studentBatch.update(student.ref, updateData);
                    studentFixed++;
                }
            });
            
            if (chunkUpdates > 0) {
                await studentBatch.commit();
                console.log(`✅ 청크 ${Math.floor(i/chunkSize) + 1} 처리 완료: ${chunkUpdates}건 업데이트`);
            }
        }
        
        console.log(`🎉 전체 작업 완료: 교사 ${teacherFixed}건, 학생 ${studentFixed}건`);
        
        resultDiv.innerHTML = `
            <div class="success-report">
                <h4>🎉 학년 문자열 통일 완료!</h4>
                <div class="stats-grid">
                    <div class="stat-item">
                        <strong>👨‍🏫 교사 데이터</strong>
                        <span>${teacherFixed}건 수정</span>
                    </div>
                    <div class="stat-item">
                        <strong>👨‍🎓 학생 데이터</strong>
                        <span>${studentFixed}건 수정</span>
                    </div>
                </div>
                <div class="policy-info">
                    <h5>📋 새로운 데이터 정책:</h5>
                    <ul>
                        <li>✅ 학년: 문자열 형태 (예: "3", "4", "5", "6")</li>
                        <li>✅ 반: 숫자 형태 (예: 1, 2, 3)</li>
                        <li>✅ 번호: 숫자 형태 (예: 1, 2, 3...)</li>
                    </ul>
                </div>
                <button class="btn btn-secondary" onclick="checkDataTypeStatus()" style="margin-top: 15px;">
                    <i class='bx bx-refresh'></i> 수정 결과 재확인
                </button>
            </div>
        `;
        
        showNotification(`🎉 학년 문자열 통일 완료!\n\n교사: ${teacherFixed}건\n학생: ${studentFixed}건\n\n이제 학교/학년/반 검색이 정상 작동합니다!`, 'success');
        
    } catch (error) {
        console.error('학년 문자열 통일 오류:', error);
        resultDiv.innerHTML = `<div class="error-text">❌ 작업 중 오류가 발생했습니다: ${error.message}</div>`;
        showNotification('학년 문자열 통일 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🔥 모든 데이터를 문자열로 완전 통일 (교사, 학생, 감정기록, 검사기록)
 */
async function fixAllDataToStringConsistency() {
    const resultDiv = document.getElementById('data-cleanup-result');
    
    if (!confirm('🔥 모든 데이터를 문자열로 완전 통일하시겠습니까?\n\n이 작업은 다음을 수행합니다:\n- 교사/학생 데이터: 학교, 학년, 반 → 문자열\n- 감정기록: 학교, 학년, 반 → 문자열\n- 검사기록: 학교, 학년, 반 → 문자열\n\n⚠️ 이 작업은 시간이 오래 걸릴 수 있습니다.')) {
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-mini">🔄 전체 데이터 문자열 통일 중... 작업이 완료될 때까지 기다려주세요.</div>';
    
    try {
        let fixedCounts = {
            teachers: 0,
            students: 0,
            emotions: 0,
            sctTests: 0,
            htpTests: 0
        };
        
        console.log('🔥 전체 데이터 문자열 통일 작업 시작');
        
        // === 1. 교사 데이터 수정 ===
        console.log('📝 교사 데이터 처리 시작...');
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        
        if (teachersSnapshot.size > 0) {
            const teacherBatch = writeBatch(window.db);
            
            teachersSnapshot.forEach(doc => {
                const data = doc.data();
                let needsUpdate = false;
                const updateData = {};
                
                // 학교, 학년, 반을 모두 문자열로 변환
                if (data.school !== null && data.school !== undefined && typeof data.school !== 'string') {
                    updateData.school = String(data.school);
                    needsUpdate = true;
                }
                
                if (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'string') {
                    updateData.grade = String(data.grade);
                    needsUpdate = true;
                }
                
                if (data.class !== null && data.class !== undefined && typeof data.class !== 'string') {
                    updateData.class = String(data.class);
                    needsUpdate = true;
                }
                
                if (needsUpdate) {
                    teacherBatch.update(doc.ref, updateData);
                    fixedCounts.teachers++;
                    console.log(`🔧 교사 변환: ${data.name} - 학교:"${updateData.school || data.school}" 학년:"${updateData.grade || data.grade}" 반:"${updateData.class || data.class}"`);
                }
            });
            
            if (fixedCounts.teachers > 0) {
                await teacherBatch.commit();
                console.log(`✅ 교사 데이터 수정 완료: ${fixedCounts.teachers}건`);
            }
        }
        
        // === 2. 학생 데이터 수정 ===
        console.log('👨‍🎓 학생 데이터 처리 시작...');
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        
        if (studentsSnapshot.size > 0) {
            const students = [];
            studentsSnapshot.forEach(doc => {
                students.push({ id: doc.id, data: doc.data() });
            });
            
            // 청크 단위로 처리 (500개씩)
            const CHUNK_SIZE = 500;
            for (let i = 0; i < students.length; i += CHUNK_SIZE) {
                const chunk = students.slice(i, i + CHUNK_SIZE);
                const studentBatch = writeBatch(window.db);
                
                chunk.forEach(({ id, data }) => {
                    let needsUpdate = false;
                    const updateData = {};
                    
                    // 학교, 학년, 반을 모두 문자열로 변환
                    if (data.school !== null && data.school !== undefined && typeof data.school !== 'string') {
                        updateData.school = String(data.school);
                        needsUpdate = true;
                    }
                    
                    if (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'string') {
                        updateData.grade = String(data.grade);
                        needsUpdate = true;
                    }
                    
                    if (data.class !== null && data.class !== undefined && typeof data.class !== 'string') {
                        updateData.class = String(data.class);
                        needsUpdate = true;
                    }
                    
                    if (needsUpdate) {
                        const docRef = doc(window.db, 'students', id);
                        studentBatch.update(docRef, updateData);
                        fixedCounts.students++;
                    }
                });
                
                if (chunk.some(({ data }) => {
                    return (data.school !== null && data.school !== undefined && typeof data.school !== 'string') ||
                           (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'string') ||
                           (data.class !== null && data.class !== undefined && typeof data.class !== 'string');
                })) {
                    await studentBatch.commit();
                }
                
                console.log(`✅ 학생 데이터 청크 ${i/CHUNK_SIZE + 1} 처리 완료`);
            }
        }
        
        // === 3. 감정 기록 데이터 수정 ===
        console.log('😊 감정 기록 데이터 처리 시작...');
        const emotionsRef = collection(window.db, "emotions");
        const emotionsSnapshot = await getDocs(emotionsRef);
        
        if (emotionsSnapshot.size > 0) {
            const emotions = [];
            emotionsSnapshot.forEach(doc => {
                emotions.push({ id: doc.id, data: doc.data() });
            });
            
            // 청크 단위로 처리 (500개씩) - CHUNK_SIZE 재정의
            const CHUNK_SIZE = 500;
            for (let i = 0; i < emotions.length; i += CHUNK_SIZE) {
                const chunk = emotions.slice(i, i + CHUNK_SIZE);
                const emotionBatch = writeBatch(window.db);
                
                chunk.forEach(({ id, data }) => {
                    let needsUpdate = false;
                    const updateData = {};
                    
                    // 학교, 학년, 반을 모두 문자열로 변환
                    if (data.school !== null && data.school !== undefined && typeof data.school !== 'string') {
                        updateData.school = String(data.school);
                        needsUpdate = true;
                    }
                    
                    if (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'string') {
                        updateData.grade = String(data.grade);
                        needsUpdate = true;
                    }
                    
                    if (data.class !== null && data.class !== undefined && typeof data.class !== 'string') {
                        updateData.class = String(data.class);
                        needsUpdate = true;
                    }
                    
                    if (needsUpdate) {
                        const docRef = doc(window.db, 'emotions', id);
                        emotionBatch.update(docRef, updateData);
                        fixedCounts.emotions++;
                    }
                });
                
                if (chunk.some(({ data }) => {
                    return (data.school !== null && data.school !== undefined && typeof data.school !== 'string') ||
                           (data.grade !== null && data.grade !== undefined && typeof data.grade !== 'string') ||
                           (data.class !== null && data.class !== undefined && typeof data.class !== 'string');
                })) {
                    await emotionBatch.commit();
                }
                
                console.log(`✅ 감정 기록 청크 ${i/CHUNK_SIZE + 1} 처리 완료`);
            }
        }
        
        // === 4. SCT 검사 데이터 수정 ===
        console.log('📝 SCT 검사 데이터 처리 시작...');
        const sctRef = collection(window.db, "sct_tests");
        const sctSnapshot = await getDocs(sctRef);
        
        if (sctSnapshot.size > 0) {
            const sctBatch = writeBatch(window.db);
            
            sctSnapshot.forEach(doc => {
                const data = doc.data();
                let needsUpdate = false;
                const updateData = {};
                
                // student 객체 내부의 데이터 수정
                if (data.student) {
                    const studentUpdates = {};
                    
                    if (data.student.school !== null && data.student.school !== undefined && typeof data.student.school !== 'string') {
                        studentUpdates.school = String(data.student.school);
                        needsUpdate = true;
                    }
                    
                    if (data.student.grade !== null && data.student.grade !== undefined && typeof data.student.grade !== 'string') {
                        studentUpdates.grade = String(data.student.grade);
                        needsUpdate = true;
                    }
                    
                    if (data.student.class !== null && data.student.class !== undefined && typeof data.student.class !== 'string') {
                        studentUpdates.class = String(data.student.class);
                        needsUpdate = true;
                    }
                    
                    if (needsUpdate) {
                        updateData.student = { ...data.student, ...studentUpdates };
                        fixedCounts.sctTests++;
                    }
                }
                
                if (needsUpdate) {
                    sctBatch.update(doc.ref, updateData);
                }
            });
            
            if (fixedCounts.sctTests > 0) {
                await sctBatch.commit();
                console.log(`✅ SCT 검사 데이터 수정 완료: ${fixedCounts.sctTests}건`);
            }
        }
        
        // === 5. HTP 검사 데이터 수정 ===
        console.log('🎨 HTP 검사 데이터 처리 시작...');
        const htpRef = collection(window.db, "htp_tests");
        const htpSnapshot = await getDocs(htpRef);
        
        if (htpSnapshot.size > 0) {
            const htpBatch = writeBatch(window.db);
            
            htpSnapshot.forEach(doc => {
                const data = doc.data();
                let needsUpdate = false;
                const updateData = {};
                
                // studentInfo 객체 내부의 데이터 수정
                if (data.studentInfo) {
                    const studentInfoUpdates = {};
                    
                    if (data.studentInfo.school !== null && data.studentInfo.school !== undefined && typeof data.studentInfo.school !== 'string') {
                        studentInfoUpdates.school = String(data.studentInfo.school);
                        needsUpdate = true;
                    }
                    
                    if (data.studentInfo.grade !== null && data.studentInfo.grade !== undefined && typeof data.studentInfo.grade !== 'string') {
                        studentInfoUpdates.grade = String(data.studentInfo.grade);
                        needsUpdate = true;
                    }
                    
                    if (data.studentInfo.class !== null && data.studentInfo.class !== undefined && typeof data.studentInfo.class !== 'string') {
                        studentInfoUpdates.class = String(data.studentInfo.class);
                        needsUpdate = true;
                    }
                    
                    if (needsUpdate) {
                        updateData.studentInfo = { ...data.studentInfo, ...studentInfoUpdates };
                        fixedCounts.htpTests++;
                    }
                }
                
                if (needsUpdate) {
                    htpBatch.update(doc.ref, updateData);
                }
            });
            
            if (fixedCounts.htpTests > 0) {
                await htpBatch.commit();
                console.log(`✅ HTP 검사 데이터 수정 완료: ${fixedCounts.htpTests}건`);
            }
        }
        
        // === 결과 표시 ===
        const totalFixed = Object.values(fixedCounts).reduce((a, b) => a + b, 0);
        
        resultDiv.innerHTML = `
            <div class="success-report">
                <h4>🎉 전체 데이터 문자열 통일 완료!</h4>
                <div class="stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; margin: 20px 0;">
                    <div class="stat-item">
                        <strong>👨‍🏫 교사</strong>
                        <span style="color: #4CAF50;">${fixedCounts.teachers}건</span>
                    </div>
                    <div class="stat-item">
                        <strong>👨‍🎓 학생</strong>
                        <span style="color: #4CAF50;">${fixedCounts.students}건</span>
                    </div>
                    <div class="stat-item">
                        <strong>😊 감정기록</strong>
                        <span style="color: #4CAF50;">${fixedCounts.emotions}건</span>
                    </div>
                    <div class="stat-item">
                        <strong>📝 SCT검사</strong>
                        <span style="color: #4CAF50;">${fixedCounts.sctTests}건</span>
                    </div>
                    <div class="stat-item">
                        <strong>🎨 HTP검사</strong>
                        <span style="color: #4CAF50;">${fixedCounts.htpTests}건</span>
                    </div>
                </div>
                <div class="policy-info" style="background: #E8F5E9; padding: 15px; border-radius: 10px; margin: 15px 0;">
                    <h5>📋 새로운 데이터 정책 (완전 문자열 통일):</h5>
                    <ul style="margin: 10px 0; padding-left: 20px;">
                        <li>✅ 학교명: 문자열 형태 (예: "탐험초", "모험중")</li>
                        <li>✅ 학년: 문자열 형태 (예: "3", "4", "5", "6")</li>
                        <li>✅ 반: 문자열 형태 (예: "1", "2", "3")</li>
                        <li>🎯 <strong>모든 검색과 필터링이 문자열 기반으로 작동</strong></li>
                    </ul>
                </div>
                <button class="btn btn-secondary" onclick="checkDataTypeStatus()" style="margin-top: 15px; width: 100%;">
                    <i class='bx bx-refresh'></i> 최종 결과 확인하기
                </button>
            </div>
        `;
        
        showNotification(`🎉 전체 데이터 문자열 통일 완료!\n\n총 ${totalFixed}건의 데이터가 수정되었습니다.\n\n이제 교사 대시보드에서 학생 정보가 정상적으로 표시됩니다!`, 'success');
        
    } catch (error) {
        console.error('전체 데이터 문자열 통일 오류:', error);
        resultDiv.innerHTML = `<div class="error-text">❌ 작업 중 오류가 발생했습니다: ${error.message}</div>`;
        showNotification('전체 데이터 문자열 통일 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🗑️ 학교 전체 데이터 삭제 (교사, 학생, 감정기록, 검사결과, 게시글 등 모든 관련 데이터)
 */
async function deleteSchoolData(schoolName) {
    try {
        console.log('🗑️ 학교 삭제 요청:', schoolName);
        
        // 첫 번째 확인 - 학교 정보 미리 조회
        const studentsRef = collection(window.db, "students");
        const studentsQuery = query(studentsRef, where("school", "==", schoolName));
        const studentsSnapshot = await getDocs(studentsQuery);
        
        const teachersRef = collection(window.db, "teachers");
        const teachersQuery = query(teachersRef, where("school", "==", schoolName));
        const teachersSnapshot = await getDocs(teachersQuery);
        
        const studentCount = studentsSnapshot.size;
        const teacherCount = teachersSnapshot.size;
        
        if (!confirm(`⚠️ "${schoolName}" 학교의 모든 데이터를 삭제하시겠습니까?\n\n삭제될 데이터:\n📊 교사: ${teacherCount}명\n👥 학생: ${studentCount}명\n📝 모든 감정 기록\n📋 모든 검사 결과 (SCT, HTP, 성격돋보기, 교우관계지도)\n💭 모든 게시글 및 댓글\n\n⛔ 이 작업은 되돌릴 수 없습니다!`)) {
            return;
        }

        // 두 번째 확인 (더 강한 경고)
        const confirmText = prompt(`정말로 "${schoolName}" 학교를 완전히 삭제하시겠습니까?\n\n아래 텍스트를 정확히 입력해주세요:\n\n"${schoolName} 삭제"`);
        
        if (confirmText !== `${schoolName} 삭제`) {
            if (confirmText !== null) {
                showNotification('텍스트가 일치하지 않습니다. 삭제가 취소되었습니다.', 'info');
            }
            return;
        }

        // 로딩 표시
        showNotification('학교 데이터 삭제를 시작합니다. 잠시만 기다려주세요...', 'info');
        
        let totalDeleted = 0;
        let deletedCounts = {
            teachers: 0,
            students: 0,
            emotions: 0,
            sctTests: 0,
            htpTests: 0,
            personalityTests: 0,
            relationshipTests: 0,
            posts: 0,
            comments: 0
        };

        console.log(`🗑️ "${schoolName}" 학교 삭제 작업 시작`);
        console.log(`📊 삭제 예정: 교사 ${teacherCount}명, 학생 ${studentCount}명`);

        // 1단계: 학생 관련 데이터 삭제
        console.log('1️⃣ 학생 관련 데이터 삭제 시작...');
        
        for (const studentDoc of studentsSnapshot.docs) {
            const studentData = studentDoc.data();
            const studentNumber = studentData.number;
            const studentGrade = studentData.grade;
            const studentClass = studentData.class;
            
            console.log(`👥 학생 삭제 중: ${studentData.name} (${studentGrade}학년 ${studentClass}반 ${studentNumber}번)`);

            // 학생의 감정 기록 삭제
            try {
                const studentEmotionConditions = [
                    ['school', '==', schoolName],
                    ['grade', '==', studentGrade],
                    ['class', '==', studentClass],
                    ['studentNumber', '==', studentNumber],
                ];
                const { deletedCount: emotionCount } = await deleteEmotionsByConditionsPreferRepo(studentEmotionConditions);
                deletedCounts.emotions += emotionCount;
                console.log(`  📝 감정 기록 ${emotionCount}개 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 감정 기록 삭제 중 오류:`, error);
            }

            // 학생의 SCT 검사 결과 삭제
            try {
                const studentTestConditions = [
                    ['school', '==', schoolName],
                    ['grade', '==', studentGrade],
                    ['class', '==', studentClass],
                    ['studentNumber', '==', studentNumber],
                ];
                const { deletedCount: sctCount } = await deleteTestResultsByConditionsPreferRepo('sct', studentTestConditions);
                deletedCounts.sctTests += sctCount;
                console.log(`  📋 SCT 검사 ${sctCount}개 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 SCT 검사 결과 삭제 중 오류:`, error);
            }

            // 학생의 HTP 검사 결과 삭제
            try {
                const studentTestConditions = [
                    ['school', '==', schoolName],
                    ['grade', '==', studentGrade],
                    ['class', '==', studentClass],
                    ['studentNumber', '==', studentNumber],
                ];
                const { deletedCount: htpCount } = await deleteTestResultsByConditionsPreferRepo('htp', studentTestConditions);
                deletedCounts.htpTests += htpCount;
                console.log(`  🎨 HTP 검사 ${htpCount}개 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 HTP 검사 결과 삭제 중 오류:`, error);
            }

            // 학생의 성격돋보기 검사 결과 삭제
            try {
                const studentTestConditions = [
                    ['school', '==', schoolName],
                    ['grade', '==', studentGrade],
                    ['class', '==', studentClass],
                    ['studentNumber', '==', studentNumber],
                ];
                const { deletedCount: personalityCount } = await deleteTestResultsByConditionsPreferRepo('personality', studentTestConditions);
                deletedCounts.personalityTests += personalityCount;
                console.log(`  🔍 성격돋보기 검사 ${personalityCount}개 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 성격돋보기 검사 결과 삭제 중 오류:`, error);
            }

            // 학생의 교우관계지도 검사 결과 삭제
            try {
                // 개별 필드로 저장된 경우 (먼저 삭제하면 studentId로도 매칭되는 동일 문서가 자연히 제외됨)
                const { deletedCount: relByFields } = await deleteTestResultsByConditionsPreferRepo('relationship', [
                    ['school', '==', schoolName],
                    ['grade', '==', studentGrade],
                    ['class', '==', studentClass],
                    ['studentNumber', '==', studentNumber],
                ]);

                // studentId로 저장된 경우
                const studentId = `${schoolName}_${studentGrade}_${studentClass}_${studentNumber}`;
                const { deletedCount: relByStudentId } = await deleteTestResultsByConditionsPreferRepo('relationship', [
                    ['studentId', '==', studentId],
                ]);

                deletedCounts.relationshipTests += relByFields + relByStudentId;
                console.log(`  🤝 교우관계지도 검사 ${relByFields + relByStudentId}개 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 교우관계지도 검사 결과 삭제 중 오류:`, error);
            }

            // 학생의 게시글 삭제 (고민 망원경)
            try {
                const postsRef = collection(window.db, "worryPosts"); // 올바른 컬렉션명 사용
                const postsQuery = query(postsRef,
                    where("school", "==", schoolName),
                    where("grade", "==", studentGrade),
                    where("class", "==", studentClass),
                    where("studentNumber", "==", studentNumber)
                );
                const postsSnapshot = await getDocs(postsQuery);
                
                for (const postDoc of postsSnapshot.docs) {
                    const postData = postDoc.data();
                    // 게시글 내의 댓글 개수도 카운트 (댓글은 게시글 문서 내 comments 배열에 저장됨)
                    const commentsCount = postData.comments ? postData.comments.length : 0;
                    deletedCounts.comments += commentsCount;

                    await deleteWorryPostByIdPreferRepo(postDoc.id);
                    deletedCounts.posts++;
                }
                console.log(`  💭 게시글 ${postsSnapshot.size}개 및 관련 댓글 삭제`);
            } catch (error) {
                console.warn(`학생 ${studentNumber}의 게시글 삭제 중 오류:`, error);
            }

            // 학생 문서 삭제
            await deleteStudentByIdPreferRepo(studentDoc.id);
            deletedCounts.students++;
            totalDeleted++;
        }

        // 2단계: 교사 데이터 삭제
        console.log('2️⃣ 교사 데이터 삭제 시작...');
        
        for (const teacherDoc of teachersSnapshot.docs) {
            const teacherData = teacherDoc.data();
            console.log(`👨‍🏫 교사 삭제 중: ${teacherData.name} (${teacherData.id})`);
            
            // 교사가 작성한 댓글 삭제 (모든 게시글에서 해당 교사 댓글 찾아서 제거)
            try {
                const allPostsRef = collection(window.db, "worryPosts");
                const allPostsSnapshot = await getDocs(allPostsRef);
                
                let teacherCommentsDeleted = 0;
                
                for (const postDoc of allPostsSnapshot.docs) {
                    const postData = postDoc.data();
                    if (postData.comments && Array.isArray(postData.comments)) {
                        // 해당 교사가 작성한 댓글을 제외한 새로운 댓글 배열 생성
                        const originalCommentCount = postData.comments.length;
                        const updatedComments = postData.comments.filter(comment => comment.authorId !== teacherData.id);
                        
                        // 댓글이 삭제된 경우에만 문서 업데이트
                        if (updatedComments.length < originalCommentCount) {
                            const deletedCount = originalCommentCount - updatedComments.length;
                            teacherCommentsDeleted += deletedCount;
                            
                            await updateWorryPostByIdPreferRepo(postDoc.id, {
                                comments: updatedComments
                            });
                        }
                    }
                }
                
                deletedCounts.comments += teacherCommentsDeleted;
                console.log(`  💬 교사 댓글 ${teacherCommentsDeleted}개 삭제`);
            } catch (error) {
                console.warn(`교사 ${teacherData.id}의 댓글 삭제 중 오류:`, error);
            }
            
            // 교사 문서 삭제
            await deleteTeacherByIdPreferRepo(teacherDoc.id);
            deletedCounts.teachers++;
            totalDeleted++;
        }

        // 3단계: 잔여 데이터 정리 (학교명으로만 검색되는 데이터)
        console.log('3️⃣ 잔여 데이터 정리 시작...');
        
        // 학교명으로만 저장된 감정 기록 정리
        try {
            const { deletedCount: remainingCount } = await deleteEmotionsByConditionsPreferRepo([['school', '==', schoolName]]);
            deletedCounts.emotions += remainingCount;
            console.log(`  📝 잔여 감정 기록 ${remainingCount}개 삭제`);
        } catch (error) {
            console.warn('잔여 감정 기록 삭제 중 오류:', error);
        }

        console.log('🎉 학교 삭제 작업 완료!');
        console.log('📊 삭제 통계:', deletedCounts);

        showNotification(`🎉 "${schoolName}" 학교 삭제 완료!\n\n삭제된 데이터:\n👨‍🏫 교사: ${deletedCounts.teachers}명\n👥 학생: ${deletedCounts.students}명\n📝 감정 기록: ${deletedCounts.emotions}개\n📋 생각탐험수첩 (SCT 검사): ${deletedCounts.sctTests}개\n🎨 마음그림여행 (HTP 검사): ${deletedCounts.htpTests}개\n🔍 성격돋보기 검사: ${deletedCounts.personalityTests}개\n🤝 교우관계지도 검사: ${deletedCounts.relationshipTests}개\n💭 게시글: ${deletedCounts.posts}개\n💬 댓글: ${deletedCounts.comments}개\n\n총 ${totalDeleted + deletedCounts.emotions + deletedCounts.sctTests + deletedCounts.htpTests + deletedCounts.personalityTests + deletedCounts.relationshipTests + deletedCounts.posts + deletedCounts.comments}개 항목이 삭제되었습니다.`, 'success');

        // 📊 필터 업데이트 후 학교 목록 새로고침
        await refreshAdminFiltersAndTabs();

    } catch (error) {
        console.error('학교 삭제 중 오류:', error);
        showNotification(`학교 삭제 중 오류가 발생했습니다: ${error.message}`, 'error');
    }
}

/**
 * 교사 계정 탈퇴 (교사 + 등록한 모든 학생 데이터 삭제)
 */
async function deleteTeacherAccount() {
    try {
        const currentUser = TeacherDashboard.teacherInfo || window.AppState.currentUser;
        
        // 첫 번째 확인
        if (!confirm('⚠️ 계정을 탈퇴하시겠습니까?\n\n탈퇴 시 다음 데이터가 모두 삭제됩니다:\n- 교사 계정 정보\n- 등록한 모든 학생 정보\n- 학생들의 감정 기록, 검사 결과 등\n\n이 작업은 되돌릴 수 없습니다.')) {
            return;
        }

        // 두 번째 확인 (더 강한 경고)
        const confirmText = prompt('정말로 탈퇴하시겠습니까?\n아래 텍스트를 정확히 입력해주세요:\n\n"탈퇴합니다"');
        
        if (confirmText !== '탈퇴합니다') {
            if (confirmText !== null) { // 취소가 아닌 경우에만 메시지 표시
                showNotification('텍스트가 일치하지 않습니다. 탈퇴가 취소되었습니다.', 'info');
            }
            return;
        }

        // 로딩 표시
        showNotification('계정 탈퇴를 처리하고 있습니다...', 'info');

        // 1단계: 해당 교사가 등록한 모든 학생 찾기
        const studentsRef = collection(window.db, "students");
        const studentsQuery = query(studentsRef, where("teacherId", "==", currentUser.id));
        const studentsSnapshot = await getDocs(studentsQuery);

        let deletedStudentsCount = 0;
        let deletedEmotionsCount = 0;
        let deletedTestsCount = 0;

        // 2단계: 각 학생의 관련 데이터 삭제
        if (!studentsSnapshot.empty) {
            const batch = writeBatch(window.db);
            
            for (const studentDoc of studentsSnapshot.docs) {
                const studentData = studentDoc.data();
                const studentNumber = studentData.number;
                const studentSchool = studentData.school;
                const studentGrade = studentData.grade;
                const studentClass = studentData.class;

                // 학생 문서 삭제 추가
                batch.delete(studentDoc.ref);
                deletedStudentsCount++;

                // 해당 학생의 감정 기록 삭제
                try {
                    const emotionsRef = collection(window.db, "emotions");
                    const emotionsQuery = query(emotionsRef, 
                        where("school", "==", studentSchool),
                        where("grade", "==", studentGrade),
                        where("class", "==", studentClass),
                        where("studentNumber", "==", studentNumber)
                    );
                    const emotionsSnapshot = await getDocs(emotionsQuery);
                    
                    emotionsSnapshot.forEach((emotionDoc) => {
                        batch.delete(emotionDoc.ref);
                        deletedEmotionsCount++;
                    });
                } catch (error) {
                    console.warn(`학생 ${studentNumber}의 감정 기록 삭제 중 오류:`, error);
                }

                // 해당 학생의 SCT 검사 결과 삭제
                try {
                    const sctRef = collection(window.db, "sct_tests");
                    const sctQuery = query(sctRef,
                        where("school", "==", studentSchool),
                        where("grade", "==", studentGrade),
                        where("class", "==", studentClass),
                        where("studentNumber", "==", studentNumber)
                    );
                    const sctSnapshot = await getDocs(sctQuery);
                    
                    sctSnapshot.forEach((sctDoc) => {
                        batch.delete(sctDoc.ref);
                        deletedTestsCount++;
                    });
                } catch (error) {
                    console.warn(`학생 ${studentNumber}의 SCT 검사 삭제 중 오류:`, error);
                }

                // 해당 학생의 HTP 검사 결과 삭제
                try {
                    const htpRef = collection(window.db, "htp_tests");
                    const htpQuery = query(htpRef,
                        where("school", "==", studentSchool),
                        where("grade", "==", studentGrade),
                        where("class", "==", studentClass),
                        where("studentNumber", "==", studentNumber)
                    );
                    const htpSnapshot = await getDocs(htpQuery);
                    
                    htpSnapshot.forEach((htpDoc) => {
                        batch.delete(htpDoc.ref);
                        deletedTestsCount++;
                    });
                } catch (error) {
                    console.warn(`학생 ${studentNumber}의 HTP 검사 삭제 중 오류:`, error);
                }

                // 해당 학생의 고민 기록 삭제
                try {
                    const worriesRef = collection(window.db, "worries");
                    const worriesQuery = query(worriesRef,
                        where("school", "==", studentSchool),
                        where("grade", "==", studentGrade),
                        where("class", "==", studentClass),
                        where("studentNumber", "==", studentNumber)
                    );
                    const worriesSnapshot = await getDocs(worriesQuery);
                    
                    worriesSnapshot.forEach((worryDoc) => {
                        batch.delete(worryDoc.ref);
                    });
                } catch (error) {
                    console.warn(`학생 ${studentNumber}의 고민 기록 삭제 중 오류:`, error);
                }
            }

            // 학생 관련 데이터 일괄 삭제 실행
            await batch.commit();
            console.log(`학생 관련 데이터 삭제 완료: 학생 ${deletedStudentsCount}명, 감정기록 ${deletedEmotionsCount}개, 검사결과 ${deletedTestsCount}개`);
        }

        // 3단계: 교사 계정 삭제
        const teachersRef = collection(window.db, "teachers");
        const teacherQuery = query(teachersRef, where("id", "==", currentUser.id));
        const teacherSnapshot = await getDocs(teacherQuery);

        if (!teacherSnapshot.empty) {
            const teacherDoc = teacherSnapshot.docs[0];
            await deleteTeacherByIdPreferRepo(teacherDoc.id);
            console.log('교사 계정 삭제 완료');
        }

        // 성공 메시지 표시
        alert(`계정 탈퇴가 완료되었습니다.\n\n삭제된 데이터:\n- 교사 계정: 1개\n- 학생 정보: ${deletedStudentsCount}명\n- 감정 기록: ${deletedEmotionsCount}개\n- 검사 결과: ${deletedTestsCount}개\n\n그동안 마음탐험대를 이용해 주셔서 감사했습니다.`);

        // 📊 필터 업데이트 (로그아웃 전에)
        try {
            await refreshAdminFiltersAndTabs();
        } catch (error) {
            console.log('필터 업데이트 건너뜀 (계정 삭제됨)');
        }

        // 로그아웃 처리 및 로그인 화면으로 이동
        window.AppState.currentUser = null;
        window.AppState.isTeacher = false;
        window.AppState.isAdmin = false;
        localStorage.removeItem('currentUser');
        
        // 로그인 화면으로 이동
        window.location.reload();

    } catch (error) {
        console.error('계정 탈퇴 중 오류:', error);
        showNotification('계정 탈퇴 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.', 'error');
    }
}

/**
 * 🆕 교사 이전 모달 열기
 */
function openTeacherTransferModal() {
    const modalContent = `
        <div class="transfer-modal">
            <h3>👨‍🏫 교사 소속 변경</h3>
            <p class="modal-description">교사의 소속 학교, 학년, 반을 변경합니다.</p>
            
            <form id="teacher-transfer-form">
                <div class="form-group">
                    <label for="transfer-teacher-select">변경할 교사 선택</label>
                    <select id="transfer-teacher-select" required>
                        <option value="">교사를 선택하세요</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="new-teacher-school">새 소속 학교</label>
                    <input type="text" id="new-teacher-school" placeholder="새로운 학교명을 입력하세요 (예: 한국초)" required>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="new-teacher-grade">새 담당 학년</label>
                        <select id="new-teacher-grade" required>
                            <option value="">학년 선택</option>
                            <option value="3">3학년</option>
                            <option value="4">4학년</option>
                            <option value="5">5학년</option>
                            <option value="6">6학년</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="new-teacher-class">새 담당 반</label>
                        <input type="number" id="new-teacher-class" min="1" max="20" placeholder="반" required>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">취소</button>
                    <button type="submit" class="btn btn-primary">교사 이전 실행</button>
                </div>
            </form>
        </div>
    `;
    
    window.showModal('교사 소속 변경', modalContent, 'large');
    
    // 교사 목록 로드
    loadTeachersForTransfer();
    
    // 폼 이벤트 설정
    document.getElementById('teacher-transfer-form').addEventListener('submit', handleTeacherTransfer);
}

/**
 * 🆕 학생 이전 모달 열기
 */
function openStudentTransferModal() {
    const modalContent = `
        <div class="transfer-modal">
            <h3>👥 학생 소속 변경</h3>
            <p class="modal-description">학생의 소속 학교, 학년, 반을 변경합니다.</p>
            
            <form id="student-transfer-form">
                <!-- 기존 소속 정보 필터링 -->
                <div class="filter-section">
                    <h4>🔍 변경할 학생 찾기</h4>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="current-student-school">현재 소속 학교</label>
                            <select id="current-student-school" required>
                                <option value="">학교 선택</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="current-student-grade">현재 학년</label>
                            <select id="current-student-grade" required disabled>
                                <option value="">먼저 학교를 선택하세요</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="current-student-class">현재 반</label>
                            <select id="current-student-class" required disabled>
                                <option value="">먼저 학년을 선택하세요</option>
                            </select>
                        </div>
                    </div>
                </div>
                
                <!-- 학생 선택 -->
                <div class="form-group">
                    <label for="transfer-student-select">변경할 학생 선택</label>
                    <select id="transfer-student-select" required disabled>
                        <option value="">위에서 학교, 학년, 반을 먼저 선택하세요</option>
                    </select>
                </div>
                
                <!-- 새 소속 정보 -->
                <div class="destination-section">
                    <h4>📍 새로운 소속 정보</h4>
                    <div class="form-group">
                        <label for="new-student-school">새 소속 학교</label>
                        <input type="text" id="new-student-school" placeholder="새로운 학교명을 입력하세요 (예: 한국초)" required>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="new-student-grade">새 학년</label>
                            <select id="new-student-grade" required>
                                <option value="">학년 선택</option>
                                <option value="3">3학년</option>
                                <option value="4">4학년</option>
                                <option value="5">5학년</option>
                                <option value="6">6학년</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="new-student-class">새 반</label>
                            <input type="number" id="new-student-class" min="1" max="20" placeholder="반" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="new-student-number">새 번호</label>
                            <input type="number" id="new-student-number" min="1" max="40" placeholder="번호" required>
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">취소</button>
                    <button type="submit" class="btn btn-primary">학생 이전 실행</button>
                </div>
            </form>
        </div>
    `;
    
    window.showModal('학생 소속 변경', modalContent, 'large');
    
    // 초기 데이터 로드
    loadSchoolsForStudentFilter();
    
    // 필터링 이벤트 설정
    setupStudentFilterEvents();
    
    // 폼 이벤트 설정
    document.getElementById('student-transfer-form').addEventListener('submit', handleStudentTransfer);
}

/**
 * 🆕 학교명 변경 모달 열기
 */
function openSchoolRenameModal() {
    const modalContent = `
        <div class="transfer-modal">
            <h3>🏫 학교명 변경</h3>
            <p class="modal-description">학교명을 변경하고 관련된 모든 데이터를 업데이트합니다.</p>
            
            <form id="school-rename-form">
                <div class="form-group">
                    <label for="current-school-select">변경할 학교 선택</label>
                    <select id="current-school-select" required>
                        <option value="">학교를 선택하세요</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="new-school-name">새 학교명</label>
                    <input type="text" id="new-school-name" placeholder="새로운 학교명을 입력하세요 (예: 한국초등학교)" required>
                </div>
                
                <div class="warning-box">
                    <i class='bx bx-warning'></i>
                    <p><strong>주의사항:</strong></p>
                    <ul>
                        <li>학교명 변경 시 모든 교사, 학생, 감정기록, 검사결과가 함께 변경됩니다.</li>
                        <li>이 작업은 되돌릴 수 없으니 신중하게 진행해주세요.</li>
                        <li>변경 작업이 완료될 때까지 다른 작업을 하지 마세요.</li>
                    </ul>
                </div>
                
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">취소</button>
                    <button type="submit" class="btn btn-primary">학교명 변경 실행</button>
                </div>
            </form>
        </div>
    `;
    
    window.showModal('학교명 변경', modalContent, 'large');
    
    // 학교 목록 로드
    loadSchoolsForRename();
    
    // 폼 이벤트 설정
    document.getElementById('school-rename-form').addEventListener('submit', handleSchoolRename);
}

/**
 * 🔧 교사 목록 로드 (이전용)
 */
async function loadTeachersForTransfer() {
    const select = document.getElementById('transfer-teacher-select');
    if (!select) return;
    
    try {
        const teachersRef = collection(window.db, "teachers");
        const teachersSnapshot = await getDocs(teachersRef);
        
        select.innerHTML = '<option value="">교사를 선택하세요</option>';
        
        teachersSnapshot.forEach(doc => {
            const data = doc.data();
            const option = document.createElement('option');
            option.value = doc.id;
            option.textContent = `${data.name} (${data.school} ${data.grade}학년 ${data.class}반)`;
            option.dataset.current = JSON.stringify(data);
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('교사 목록 로드 오류:', error);
        showNotification('교사 목록을 불러오는데 실패했습니다.', 'error');
    }
}

/**
 * 🔧 학생 목록 로드 (이전용) - 필터링 적용
 */
async function loadStudentsForTransfer(school = null, grade = null, classNum = null) {
    const select = document.getElementById('transfer-student-select');
    if (!select) {
        console.log('🔍 학생 select 요소를 찾을 수 없습니다');
        return;
    }
    
    try {
        console.log('🔍 학생 목록 조회 시작:', { school, grade, classNum });
        
        // 필터 조건이 모두 있는 경우에만 쿼리 실행
        if (school && grade && classNum) {
            // 문자열/숫자 타입 차이를 극복하기 위해 클라이언트 사이드 필터링 사용
            const studentsRef = collection(window.db, "students");
            const q = query(studentsRef, where("school", "==", school));
            const snapshot = await getDocs(q);
            
            console.log('🔍 학교로 조회된 전체 학생 수:', snapshot.size);
            
            // 클라이언트에서 학년과 반 필터링
            const filteredStudents = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                const studentGrade = data.grade;
                const studentClass = data.class;
                
                console.log('🔍 학생 필터링 확인:', { 
                    name: data.name,
                    studentGrade, 
                    targetGrade: grade,
                    gradeMatch: (studentGrade == grade || studentGrade === parseInt(grade) || studentGrade === grade.toString()),
                    studentClass,
                    targetClass: parseInt(classNum),
                    classMatch: (studentClass == parseInt(classNum))
                });
                
                // 학년 매칭 (문자열/숫자 모두 고려)
                const gradeMatch = studentGrade == grade || studentGrade === parseInt(grade) || studentGrade === grade.toString();
                // 반 매칭 (숫자로 비교)
                const classMatch = studentClass == parseInt(classNum);
                
                if (gradeMatch && classMatch) {
                    filteredStudents.push({ doc, data });
                }
            });
            
            console.log('🔍 필터링된 학생 수:', filteredStudents.length);
            
            select.innerHTML = '<option value="">학생을 선택하세요</option>';
            select.disabled = false;
            
            if (filteredStudents.length > 0) {
                // 번호 순으로 정렬
                filteredStudents.sort((a, b) => (a.data.number || 0) - (b.data.number || 0));
                
                filteredStudents.forEach(({ doc, data }) => {
                    const option = document.createElement('option');
                    option.value = doc.id;
                    option.textContent = `${data.number}번 ${data.name}`;
                    option.dataset.current = JSON.stringify(data);
                    select.appendChild(option);
                    console.log('✅ 학생 추가:', { number: data.number, name: data.name });
                });
                
                console.log(`✅ 학생 목록 로드 완료: ${filteredStudents.length}명`);
            } else {
                select.innerHTML = '<option value="">해당 학급에 학생이 없습니다</option>';
                select.disabled = true;
                console.log('⚠️ 해당 조건에 맞는 학생이 없습니다:', { school, grade, classNum });
            }
        } else {
            // 조건이 불완전한 경우
            select.innerHTML = '<option value="">위에서 학교, 학년, 반을 먼저 선택하세요</option>';
            select.disabled = true;
            console.log('⚠️ 학생 로드 조건 부족:', { school, grade, classNum });
        }
        
    } catch (error) {
        console.error('학생 목록 로드 오류:', error);
        showNotification('학생 목록을 불러오는데 실패했습니다.', 'error');
        select.innerHTML = '<option value="">오류가 발생했습니다</option>';
        select.disabled = true;
    }
}

/**
 * 🔧 학교 목록 로드 (학생 필터용)
 */
async function loadSchoolsForStudentFilter() {
    const select = document.getElementById('current-student-school');
    if (!select) {
        console.log('🔍 학교 select 요소를 찾을 수 없습니다');
        return;
    }
    
    try {
        console.log('🔍 학교 목록 조회 시작');
        const schools = await getSchoolList();
        console.log('🔍 발견된 학교 목록:', schools);
        
        select.innerHTML = '<option value="">학교 선택</option>';
        select.disabled = false;
        
        schools.forEach(school => {
            const option = document.createElement('option');
            option.value = school;
            option.textContent = school;
            select.appendChild(option);
        });
        
        if (schools.length === 0) {
            select.innerHTML = '<option value="">등록된 학교가 없습니다</option>';
            select.disabled = true;
            console.log('⚠️ 등록된 학교가 없습니다');
        } else {
            console.log('✅ 학교 목록 로드 완료:', schools.length + '개');
        }
        
    } catch (error) {
        console.error('학교 목록 로드 오류:', error);
        showNotification('학교 목록을 불러오는데 실패했습니다.', 'error');
        select.innerHTML = '<option value="">오류가 발생했습니다</option>';
        select.disabled = true;
    }
}

/**
 * 🔧 학교별 학년 목록 로드 (학생 필터용)
 */
async function loadGradesForStudentFilter(school) {
    const select = document.getElementById('current-student-grade');
    if (!select || !school) {
        console.log('🔍 학년 로드 조건 부족:', { select: !!select, school });
        return;
    }
    
    try {
        console.log('🔍 학년 목록 조회 시작:', { school });
        const grades = await getGradesBySchool(school);
        console.log('🔍 발견된 학년 목록:', grades);
        
        select.innerHTML = '<option value="">학년 선택</option>';
        select.disabled = false;
        
        grades.forEach(grade => {
            const option = document.createElement('option');
            option.value = grade;
            option.textContent = `${grade}학년`;
            select.appendChild(option);
        });
        
        if (grades.length === 0) {
            select.innerHTML = '<option value="">해당 학교에 학년이 없습니다</option>';
            select.disabled = true;
            console.log('⚠️ 학년이 없습니다:', { school });
        } else {
            console.log('✅ 학년 목록 로드 완료:', grades.length + '개');
        }
        
        // 반 선택 초기화
        const classSelect = document.getElementById('current-student-class');
        if (classSelect) {
            classSelect.innerHTML = '<option value="">반 선택</option>';
            classSelect.disabled = true;
        }
        
    } catch (error) {
        console.error('학년 목록 로드 오류:', error);
        showNotification('학년 목록을 불러오는데 실패했습니다.', 'error');
        select.innerHTML = '<option value="">오류가 발생했습니다</option>';
        select.disabled = true;
    }
}

/**
 * 🔧 학급 목록 로드 (학생 필터용)
 */
async function loadClassesForStudentFilter(school, grade) {
    const select = document.getElementById('current-student-class');
    if (!select || !school || !grade) {
        console.log('🔍 학급 로드 조건 부족:', { select: !!select, school, grade });
        return;
    }
    
    try {
        console.log('🔍 학급 목록 조회 시작:', { school, grade: parseInt(grade) });
        
        // 직접 학생 데이터 조회로 디버깅 (문자열/숫자 모두 처리)
        const studentsRef = collection(window.db, "students");
        
        // 전체 학교 학생을 가져온 후 클라이언트에서 필터링
        const q = query(studentsRef, where("school", "==", school));
        const snapshot = await getDocs(q);
        
        console.log('🔍 전체 조회된 학생 수:', snapshot.size);
        
        // 클라이언트에서 학년 필터링 (문자열/숫자 모두 매칭)
        const filteredDocs = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            const studentGrade = data.grade;
            // 문자열이든 숫자든 상관없이 비교
            if (studentGrade == grade || studentGrade === parseInt(grade) || studentGrade === grade.toString()) {
                filteredDocs.push(doc);
            }
        });
        
        console.log('🔍 필터링된 학생 수:', filteredDocs.length);
        
        const classes = new Set();
        filteredDocs.forEach(doc => {
            const data = doc.data();
            console.log('🔍 학생 데이터:', { 
                school: data.school, 
                grade: data.grade, 
                class: data.class,
                name: data.name 
            });
            if (data.class) {
                classes.add(data.class);
            }
        });
        
        const classArray = Array.from(classes).sort((a, b) => a - b);
        console.log('🔍 발견된 반 목록:', classArray);
        
        select.innerHTML = '<option value="">반 선택</option>';
        select.disabled = false;
        
        classArray.forEach(classNum => {
            const option = document.createElement('option');
            option.value = classNum;
            option.textContent = `${classNum}반`;
            select.appendChild(option);
        });
        
        if (classArray.length === 0) {
            select.innerHTML = '<option value="">해당 학교/학년에 학급이 없습니다</option>';
            select.disabled = true;
            console.log('⚠️ 반이 없습니다:', { school, grade });
        } else {
            console.log('✅ 반 목록 로드 완료:', classArray.length + '개');
        }
        
    } catch (error) {
        console.error('학급 목록 로드 오류:', error);
        showNotification('학급 목록을 불러오는데 실패했습니다.', 'error');
        select.innerHTML = '<option value="">오류가 발생했습니다</option>';
        select.disabled = true;
    }
}

/**
 * 🔧 학생 필터링 이벤트 설정
 */
function setupStudentFilterEvents() {
    const schoolSelect = document.getElementById('current-student-school');
    const gradeSelect = document.getElementById('current-student-grade');
    const classSelect = document.getElementById('current-student-class');
    
    if (!schoolSelect || !gradeSelect || !classSelect) return;
    
    // 학교 변경 시
    schoolSelect.addEventListener('change', function() {
        const school = this.value;
        
        // 학년 목록 초기화 및 비활성화
        gradeSelect.innerHTML = '<option value="">먼저 학교를 선택하세요</option>';
        gradeSelect.disabled = true;
        
        // 반 목록 초기화
        classSelect.innerHTML = '<option value="">반 선택</option>';
        
        // 학생 목록 초기화
        const studentSelect = document.getElementById('transfer-student-select');
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">학교, 학년, 반을 먼저 선택하세요</option>';
            studentSelect.disabled = true;
        }
        
        // 학교가 선택된 경우 해당 학교의 학년 목록 로드
        if (school) {
            loadGradesForStudentFilter(school);
        }
    });
    
    // 학년 변경 시
    gradeSelect.addEventListener('change', function() {
        const school = schoolSelect.value;
        const grade = this.value;
        
        // 반 목록 초기화 및 비활성화
        classSelect.innerHTML = '<option value="">먼저 학년을 선택하세요</option>';
        classSelect.disabled = true;
        
        // 학생 목록 초기화
        const studentSelect = document.getElementById('transfer-student-select');
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">학교, 학년, 반을 먼저 선택하세요</option>';
            studentSelect.disabled = true;
        }
        
        // 학교와 학년이 모두 선택된 경우 반 목록 로드
        if (school && grade) {
            classSelect.innerHTML = '<option value="">반 선택</option>';
            classSelect.disabled = false;
            loadClassesForStudentFilter(school, grade);
        }
    });
    
    // 반 변경 시
    classSelect.addEventListener('change', function() {
        const school = schoolSelect.value;
        const grade = gradeSelect.value;
        const classNum = this.value;
        
        // 모든 조건이 선택된 경우 학생 목록 로드
        if (school && grade && classNum) {
            loadStudentsForTransfer(school, grade, classNum);
        } else {
            // 조건이 불완전한 경우 학생 목록 초기화
            const studentSelect = document.getElementById('transfer-student-select');
            if (studentSelect) {
                studentSelect.innerHTML = '<option value="">학교, 학년, 반을 먼저 선택하세요</option>';
                studentSelect.disabled = true;
            }
        }
    });
}

/**
 * 🔧 학교 목록 로드 (이름 변경용)
 */
async function loadSchoolsForRename() {
    const select = document.getElementById('current-school-select');
    if (!select) return;
    
    try {
        const schools = await getSchoolList();
        
        select.innerHTML = '<option value="">학교를 선택하세요</option>';
        
        schools.forEach(school => {
            const option = document.createElement('option');
            option.value = school;
            option.textContent = school;
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('학교 목록 로드 오류:', error);
        showNotification('학교 목록을 불러오는데 실패했습니다.', 'error');
    }
}

/**
 * 🔧 교사 이전 처리
 */
async function handleTeacherTransfer(event) {
    event.preventDefault();
    
    const teacherId = document.getElementById('transfer-teacher-select').value;
    const newSchool = document.getElementById('new-teacher-school').value.trim();
            const newGrade = document.getElementById('new-teacher-grade').value.trim();
        const newClass = document.getElementById('new-teacher-class').value.trim();
    
    if (!teacherId || !newSchool || !newGrade || !newClass) {
        showNotification('모든 정보를 입력해주세요.', 'warning');
        return;
    }
    
    if (!confirm('정말로 교사 소속을 변경하시겠습니까?\n관련된 모든 데이터가 함께 업데이트됩니다.')) {
        return;
    }
    
    try {
        showNotification('교사 소속을 변경하고 있습니다...', 'info');
        
        // 교사 정보 업데이트
        await updateTeacherByIdPreferRepo(teacherId, { school: newSchool, grade: newGrade, class: newClass });

        hideModal();
        showNotification('교사 소속이 성공적으로 변경되었습니다!', 'success');
        
        // 📊 필터 업데이트 후 현재 탭 새로고침
        await refreshAdminFiltersAndTabs();
        
    } catch (error) {
        console.error('교사 이전 오류:', error);
        showNotification('교사 소속 변경 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🔧 학생 이전 처리
 */
async function handleStudentTransfer(event) {
    event.preventDefault();
    
    const studentId = document.getElementById('transfer-student-select').value;
    const newSchool = document.getElementById('new-student-school').value.trim();
            const newGrade = document.getElementById('new-student-grade').value.trim();
        const newClass = document.getElementById('new-student-class').value.trim();
    const newNumber = parseInt(document.getElementById('new-student-number').value);
    
    if (!studentId || !newSchool || !newGrade || !newClass || !newNumber) {
        showNotification('모든 정보를 입력해주세요.', 'warning');
        return;
    }
    
    if (!confirm('정말로 학생 소속을 변경하시겠습니까?\n감정기록, 검사결과 등 모든 데이터가 함께 이전됩니다.')) {
        return;
    }
    
    try {
        showNotification('학생 소속을 변경하고 있습니다...', 'info');
        
        // 기존 학생 정보 가져오기
        const studentRef = doc(window.db, "students", studentId);
        const studentDoc = await getDoc(studentRef);
        
        if (!studentDoc.exists()) {
            throw new Error('학생 정보를 찾을 수 없습니다.');
        }
        
        const oldData = studentDoc.data();
        
        // 학생 정보 업데이트
        await updateStudentByIdPreferRepo(studentId, { school: newSchool, grade: newGrade, class: newClass, number: newNumber });

        // 관련 데이터 업데이트 (감정기록, 검사결과 등)
        await updateStudentRelatedData(oldData, {
            school: newSchool,
            grade: newGrade,
            class: newClass,
            number: newNumber
        });
        
        hideModal();
        showNotification('학생 소속이 성공적으로 변경되었습니다!', 'success');
        
        // 📊 필터 업데이트 후 현재 탭 새로고침
        await refreshAdminFiltersAndTabs();
        
    } catch (error) {
        console.error('학생 이전 오류:', error);
        showNotification('학생 소속 변경 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🔧 학교명 변경 처리
 */
async function handleSchoolRename(event) {
    event.preventDefault();
    
    const currentSchool = document.getElementById('current-school-select').value;
    const newSchool = document.getElementById('new-school-name').value.trim();
    
    if (!currentSchool || !newSchool) {
        showNotification('모든 정보를 입력해주세요.', 'warning');
        return;
    }
    
    if (currentSchool === newSchool) {
        showNotification('기존 학교명과 동일합니다.', 'warning');
        return;
    }
    
    if (!confirm(`정말로 "${currentSchool}"을(를) "${newSchool}"로 변경하시겠습니까?\n\n이 작업은 다음을 포함합니다:\n- 모든 교사 소속 변경\n- 모든 학생 소속 변경\n- 감정기록, 검사결과 등 모든 데이터 업데이트\n\n이 작업은 되돌릴 수 없습니다.`)) {
        return;
    }
    
    try {
        showNotification('학교명을 변경하고 있습니다... 잠시만 기다려주세요.', 'info');
        
        // 교사 데이터 업데이트 (기존 타입 보존)
        const teachersRef = collection(window.db, "teachers");
        const teachersQuery = query(teachersRef, where("school", "==", currentSchool));
        const teachersSnapshot = await getDocs(teachersQuery);
        
        const teacherBatch = writeBatch(window.db);
        teachersSnapshot.forEach(doc => {
            const teacherData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (teacherData.grade !== undefined) {
                updateData.grade = teacherData.grade;
            }
            if (teacherData.class !== undefined) {
                updateData.class = teacherData.class;
            }
            
            console.log(`교사 ${teacherData.name}: 기존 타입 보존 (grade: ${typeof teacherData.grade}, class: ${typeof teacherData.class})`);
            teacherBatch.update(doc.ref, updateData);
        });
        await teacherBatch.commit();
        
        // 학생 데이터 업데이트 (기존 타입 보존)
        const studentsRef = collection(window.db, "students");
        const studentsQuery = query(studentsRef, where("school", "==", currentSchool));
        const studentsSnapshot = await getDocs(studentsQuery);
        
        const studentBatch = writeBatch(window.db);
        studentsSnapshot.forEach(doc => {
            const studentData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (studentData.grade !== undefined) {
                updateData.grade = studentData.grade;
            }
            if (studentData.class !== undefined) {
                updateData.class = studentData.class;
            }
            if (studentData.number !== undefined) {
                updateData.number = studentData.number;
            }
            
            console.log(`학생 ${studentData.name}: 기존 타입 보존 (grade: ${typeof studentData.grade}, class: ${typeof studentData.class}, number: ${typeof studentData.number})`);
            studentBatch.update(doc.ref, updateData);
        });
        await studentBatch.commit();
        
        // 감정기록 업데이트 (기존 타입 보존)
        const emotionsRef = collection(window.db, "emotions");
        const emotionsQuery = query(emotionsRef, where("school", "==", currentSchool));
        const emotionsSnapshot = await getDocs(emotionsQuery);
        
        const emotionBatch = writeBatch(window.db);
        emotionsSnapshot.forEach(doc => {
            const emotionData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (emotionData.grade !== undefined) {
                updateData.grade = emotionData.grade;
            }
            if (emotionData.class !== undefined) {
                updateData.class = emotionData.class;
            }
            if (emotionData.studentNumber !== undefined) {
                updateData.studentNumber = emotionData.studentNumber;
            }
            
            emotionBatch.update(doc.ref, updateData);
        });
        await emotionBatch.commit();
        
        // 검사결과 업데이트 (SCT, HTP) - 기존 타입 보존
        const sctRef = collection(window.db, "sct_tests");
        const sctQuery = query(sctRef, where("school", "==", currentSchool));
        const sctSnapshot = await getDocs(sctQuery);
        
        const sctBatch = writeBatch(window.db);
        sctSnapshot.forEach(doc => {
            const sctData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (sctData.grade !== undefined) {
                updateData.grade = sctData.grade;
            }
            if (sctData.class !== undefined) {
                updateData.class = sctData.class;
            }
            if (sctData.studentNumber !== undefined) {
                updateData.studentNumber = sctData.studentNumber;
            }
            
            sctBatch.update(doc.ref, updateData);
        });
        await sctBatch.commit();
        
        const htpRef = collection(window.db, "htp_tests");
        const htpQuery = query(htpRef, where("school", "==", currentSchool));
        const htpSnapshot = await getDocs(htpQuery);
        
        const htpBatch = writeBatch(window.db);
        htpSnapshot.forEach(doc => {
            const htpData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (htpData.grade !== undefined) {
                updateData.grade = htpData.grade;
            }
            if (htpData.class !== undefined) {
                updateData.class = htpData.class;
            }
            if (htpData.studentNumber !== undefined) {
                updateData.studentNumber = htpData.studentNumber;
            }
            
            htpBatch.update(doc.ref, updateData);
        });
        await htpBatch.commit();
        
        // 고민게시판 글 업데이트 (기존 타입 보존)
        const worryRef = collection(window.db, "worryPosts");
        const worryQuery = query(worryRef, where("school", "==", currentSchool));
        const worrySnapshot = await getDocs(worryQuery);
        
        const worryBatch = writeBatch(window.db);
        worrySnapshot.forEach(doc => {
            const worryData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (worryData.grade !== undefined) {
                updateData.grade = worryData.grade;
            }
            if (worryData.class !== undefined) {
                updateData.class = worryData.class;
            }
            if (worryData.studentNumber !== undefined) {
                updateData.studentNumber = worryData.studentNumber;
            }
            
            worryBatch.update(doc.ref, updateData);
        });
        await worryBatch.commit();
        
        // 교우관계 데이터 업데이트 (기존 타입 보존)
        const relationshipRef = collection(window.db, "relationship_tests");
        const relationshipQuery = query(relationshipRef, where("school", "==", currentSchool));
        const relationshipSnapshot = await getDocs(relationshipQuery);
        
        const relationshipBatch = writeBatch(window.db);
        relationshipSnapshot.forEach(doc => {
            const relationshipData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (relationshipData.grade !== undefined) {
                updateData.grade = relationshipData.grade;
            }
            if (relationshipData.class !== undefined) {
                updateData.class = relationshipData.class;
            }
            
            relationshipBatch.update(doc.ref, updateData);
        });
        await relationshipBatch.commit();
        
        // 상담기록 업데이트 (기존 타입 보존)
        const counselingRef = collection(window.db, "counselingRecords");
        const counselingQuery = query(counselingRef, where("school", "==", currentSchool));
        const counselingSnapshot = await getDocs(counselingQuery);
        
        const counselingBatch = writeBatch(window.db);
        counselingSnapshot.forEach(doc => {
            const counselingData = doc.data();
            // 🔒 기존 데이터 타입 완전 보존 - 학교명만 변경
            const updateData = {
                school: newSchool
            };
            
            // 기존 필드가 있는 경우에만 포함 (undefined 방지)
            if (counselingData.grade !== undefined) {
                updateData.grade = counselingData.grade;
            }
            if (counselingData.class !== undefined) {
                updateData.class = counselingData.class;
            }
            if (counselingData.studentNumber !== undefined) {
                updateData.studentNumber = counselingData.studentNumber;
            }
            
            counselingBatch.update(doc.ref, updateData);
        });
        await counselingBatch.commit();
        
        hideModal();
        showNotification(`학교명이 성공적으로 "${newSchool}"로 변경되었습니다!`, 'success');
        
        // 📊 필터 업데이트 후 현재 탭 새로고침
        await refreshAdminFiltersAndTabs();
        
    } catch (error) {
        console.error('학교명 변경 오류:', error);
        showNotification('학교명 변경 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 🔧 학생 관련 데이터 업데이트 (감정기록, 검사결과 등)
 */
async function updateStudentRelatedData(oldData, newData) {
    try {
        // 감정기록 업데이트
        const emotionsRef = collection(window.db, "emotions");
        const emotionsQuery = query(emotionsRef, 
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class),
            where("studentNumber", "==", oldData.number)
        );
        const emotionsSnapshot = await getDocs(emotionsQuery);
        
        const emotionBatch = writeBatch(window.db);
        emotionsSnapshot.forEach(doc => {
            emotionBatch.update(doc.ref, {
                school: newData.school,
                grade: newData.grade,
                class: newData.class,
                studentNumber: newData.number
            });
        });
        await emotionBatch.commit();
        
        // SCT 검사결과 업데이트
        const sctRef = collection(window.db, "sct_tests");
        const sctQuery = query(sctRef,
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class),
            where("studentNumber", "==", oldData.number)
        );
        const sctSnapshot = await getDocs(sctQuery);
        
        const sctBatch = writeBatch(window.db);
        sctSnapshot.forEach(doc => {
            sctBatch.update(doc.ref, {
                school: newData.school,
                grade: newData.grade,
                class: newData.class,
                studentNumber: newData.number
            });
        });
        await sctBatch.commit();
        
        // HTP 검사결과 업데이트
        const htpRef = collection(window.db, "htp_tests");
        const htpQuery = query(htpRef,
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class),
            where("studentNumber", "==", oldData.number)
        );
        const htpSnapshot = await getDocs(htpQuery);
        
        const htpBatch = writeBatch(window.db);
        htpSnapshot.forEach(doc => {
            htpBatch.update(doc.ref, {
                school: newData.school,
                grade: newData.grade,
                class: newData.class,
                studentNumber: newData.number
            });
        });
        await htpBatch.commit();
        
        // 고민게시판 글 업데이트 (작성자 정보) - 개선됨
        const worryRef = collection(window.db, "worryPosts");
        
        // 1. authorId를 사용하여 해당 학생의 모든 게시글 찾기 (주 식별자)
        const worryQueryById = query(worryRef,
            where("authorId", "==", oldData.id)
        );
        const worrySnapshot = await getDocs(worryQueryById);
        
        const worryBatch = writeBatch(window.db);
        worrySnapshot.forEach(doc => {
            worryBatch.update(doc.ref, {
                school: newData.school,
                grade: newData.grade,
                class: newData.class,
                authorName: newData.name // 작성자명도 업데이트
                // authorId는 변경하지 않음 (학생 고유 식별자)
            });
        });
        
        // 2. 혹시 authorId 연결이 끊어진 데이터가 있을 경우를 대비한 추가 검색
        // 기존 학교/학년/반/번호 조합으로 작성된 글 중 authorId가 다른 것들을 찾기
        const worryQueryByLocation = query(worryRef,
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class),
            where("studentNumber", "==", oldData.number)
        );
        const worryLocationSnapshot = await getDocs(worryQueryByLocation);
        
        worryLocationSnapshot.forEach(doc => {
            const docData = doc.data();
            // authorId가 현재 학생과 다르면 재연결
            if (docData.authorId !== oldData.id) {
                worryBatch.update(doc.ref, {
                    school: newData.school,
                    grade: newData.grade,
                    class: newData.class,
                    authorName: newData.name,
                    authorId: newData.id // authorId 재연결
                });
            }
        });
        
        await worryBatch.commit();
        
        // 상담기록 업데이트 (학생 이름과 번호)
        const counselingRef = collection(window.db, "counselingRecords");
        
        // 1. 학생 ID로 상담기록 찾기 (가장 정확한 방법)
        if (oldData.id) {
            const counselingQueryById = query(counselingRef,
                where("studentId", "==", oldData.id)
            );
            const counselingSnapshot = await getDocs(counselingQueryById);
            
            const counselingBatch = writeBatch(window.db);
            counselingSnapshot.forEach(doc => {
                counselingBatch.update(doc.ref, {
                    school: newData.school,
                    grade: newData.grade,
                    class: newData.class,
                    studentNumber: newData.number,
                    studentName: newData.name // 학생 이름 업데이트
                });
            });
            await counselingBatch.commit();
        }
        
        // 2. 학교/학년/반/번호 조합으로 상담기록 찾기 (studentId가 없는 경우 대비)
        const counselingQueryByLocation = query(counselingRef,
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class),
            where("studentNumber", "==", oldData.number)
        );
        const counselingLocationSnapshot = await getDocs(counselingQueryByLocation);
        
        if (counselingLocationSnapshot.size > 0) {
            const counselingBatch2 = writeBatch(window.db);
            counselingLocationSnapshot.forEach(doc => {
                const docData = doc.data();
                // studentId가 없거나 현재 학생과 다른 경우 업데이트
                if (!docData.studentId || docData.studentId !== oldData.id) {
                    counselingBatch2.update(doc.ref, {
                        school: newData.school,
                        grade: newData.grade,
                        class: newData.class,
                        studentNumber: newData.number,
                        studentName: newData.name,
                        studentId: newData.id // studentId 재연결
                    });
                }
            });
            await counselingBatch2.commit();
        }
        
        // 교우관계 데이터 업데이트
        const relationshipRef = collection(window.db, "relationship_tests");
        const relationshipQuery = query(relationshipRef,
            where("school", "==", oldData.school),
            where("grade", "==", oldData.grade),
            where("class", "==", oldData.class)
        );
        const relationshipSnapshot = await getDocs(relationshipQuery);
        
        const relationshipBatch = writeBatch(window.db);
        relationshipSnapshot.forEach(doc => {
            relationshipBatch.update(doc.ref, {
                school: newData.school,
                grade: newData.grade,
                class: newData.class
            });
        });
        await relationshipBatch.commit();
        
        console.log('학생 관련 데이터 업데이트 완료 (고민게시판, 상담기록, 교우관계 포함)');
        
    } catch (error) {
        console.error('학생 관련 데이터 업데이트 오류:', error);
        throw error;
    }
}

/**
 * 🔗 학생 데이터 재연결 모달 열기
 */
function openStudentDataReconnectionModal() {
    const modalContent = `
        <div class="reconnection-modal">
            <h3>🔗 학생 데이터 재연결</h3>
            <p class="modal-description">이름 변경 등으로 연결이 끊어진 학생의 기존 데이터를 다시 연결합니다.</p>
            
            <form id="student-reconnection-form">
                <div class="reconnection-section">
                    <h4>🎯 연결할 학생 선택</h4>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="reconnect-school">학교</label>
                            <select id="reconnect-school" required>
                                <option value="">학교 선택</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="reconnect-grade">학년</label>
                            <select id="reconnect-grade" required disabled>
                                <option value="">먼저 학교를 선택하세요</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="reconnect-class">반</label>
                            <select id="reconnect-class" required disabled>
                                <option value="">먼저 학년을 선택하세요</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="reconnect-student">재연결할 학생</label>
                        <select id="reconnect-student" required disabled>
                            <option value="">위에서 학교, 학년, 반을 먼저 선택하세요</option>
                        </select>
                    </div>
                </div>
                
                <div class="reconnection-section">
                    <h4>📊 기존 데이터 찾기 조건</h4>
                    <p class="section-description">연결할 기존 데이터의 원래 정보를 입력하세요</p>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="old-school">기존 학교</label>
                            <input type="text" id="old-school" placeholder="기존 학교명 (예: 한국초)" required>
                        </div>
                        <div class="form-group">
                            <label for="old-grade">기존 학년</label>
                            <input type="text" id="old-grade" placeholder="기존 학년 (예: 4 또는 '4')" required>
                            <small class="form-hint">데이터에 저장된 형태 그대로 입력하세요 (숫자 또는 문자열)</small>
                        </div>
                        <div class="form-group">
                            <label for="old-class">기존 반</label>
                            <input type="number" id="old-class" min="1" max="20" placeholder="반" required>
                        </div>
                        <div class="form-group">
                            <label for="old-number">기존 번호</label>
                            <input type="number" id="old-number" min="1" max="40" placeholder="번호" required>
                        </div>
                    </div>
                </div>
                
                <div class="preview-section" id="reconnection-preview" style="display: none;">
                    <h4>🔍 미리보기</h4>
                    <div id="preview-content"></div>
                </div>
                
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">취소</button>
                    <button type="button" class="btn btn-info" onclick="previewReconnection()">미리보기</button>
                    <button type="submit" class="btn btn-primary">데이터 재연결 실행</button>
                </div>
            </form>
        </div>
    `;
    
    window.showModal('학생 데이터 재연결', modalContent, 'large');
    
    // 초기 데이터 로드
    loadSchoolsForReconnection();
    
    // 이벤트 설정
    setupReconnectionEvents();
    
    // 폼 이벤트 설정
    document.getElementById('student-reconnection-form').addEventListener('submit', handleStudentReconnection);
}

/**
 * 🔗 연결 끊어진 데이터 스캔
 */
async function scanOrphanedData() {
    const resultDiv = document.getElementById('data-cleanup-result');
    if (!resultDiv) return;
    
    resultDiv.innerHTML = `
        <div class="loading-text">
            <i class="bx bx-loader bx-spin"></i> 연결 끊어진 데이터를 검색하는 중...
        </div>
    `;
    
    try {
        const orphanedData = {
            emotions: [],
            sctTests: [],
            htpTests: [],
            worryPosts: []
        };
        
        // 전체 학생 목록 가져오기
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        const studentMap = new Map();
        
        studentsSnapshot.forEach(doc => {
            const data = doc.data();
            const key = `${data.school}-${data.grade}-${data.class}-${data.number}`;
            studentMap.set(key, {
                id: doc.id,
                name: data.name,
                school: data.school,
                grade: data.grade,
                class: data.class,
                number: data.number
            });
        });
        
        console.log(`총 ${studentMap.size}명의 학생 정보 로드됨`);
        
        // 1. 감정기록 체크
        const emotionsRef = collection(window.db, "emotions");
        const emotionsSnapshot = await getDocs(emotionsRef);
        
        emotionsSnapshot.forEach(doc => {
            const data = doc.data();
            const key = `${data.school}-${data.grade}-${data.class}-${data.studentNumber}`;
            
            if (!studentMap.has(key)) {
                orphanedData.emotions.push({
                    id: doc.id,
                    type: '감정기록',
                    school: data.school,
                    grade: data.grade,
                    class: data.class,
                    studentNumber: data.studentNumber,
                    date: data.timestamp || data.createdAt || '날짜 정보 없음'
                });
            }
        });
        
        // 2. SCT 검사 체크
        const sctRef = collection(window.db, "sct_tests");
        const sctSnapshot = await getDocs(sctRef);
        
        sctSnapshot.forEach(doc => {
            const data = doc.data();
            // SCT는 student 객체 안에 정보가 있을 수 있음
            const studentInfo = data.student || data;
            const key = `${studentInfo.school}-${studentInfo.grade}-${studentInfo.class}-${studentInfo.number || studentInfo.studentNumber}`;
            
            if (!studentMap.has(key)) {
                orphanedData.sctTests.push({
                    id: doc.id,
                    type: 'SCT 검사',
                    school: studentInfo.school,
                    grade: studentInfo.grade,
                    class: studentInfo.class,
                    studentNumber: studentInfo.number || studentInfo.studentNumber,
                    date: data.testDate || data.date || data.createdAt || '날짜 정보 없음'
                });
            }
        });
        
        // 3. HTP 검사 체크
        const htpRef = collection(window.db, "htp_tests");
        const htpSnapshot = await getDocs(htpRef);
        
        htpSnapshot.forEach(doc => {
            const data = doc.data();
            // HTP는 studentInfo 객체 안에 정보가 있을 수 있음
            const studentInfo = data.studentInfo || data;
            const key = `${studentInfo.school}-${studentInfo.grade}-${studentInfo.class}-${studentInfo.number || studentInfo.studentNumber}`;
            
            if (!studentMap.has(key)) {
                orphanedData.htpTests.push({
                    id: doc.id,
                    type: 'HTP 검사',
                    school: studentInfo.school,
                    grade: studentInfo.grade,
                    class: studentInfo.class,
                    studentNumber: studentInfo.number || studentInfo.studentNumber,
                    date: data.testDate || data.date || data.createdAt || '날짜 정보 없음'
                });
            }
        });
        
        // 4. 고민게시판 글 체크 (authorId 기반이므로 다른 방식으로 체크)
        const worryRef = collection(window.db, "worryPosts");
        const worrySnapshot = await getDocs(worryRef);
        
        // 학생 ID 맵 생성
        const studentIdMap = new Set();
        studentsSnapshot.forEach(doc => {
            studentIdMap.add(doc.id);
        });
        
        worrySnapshot.forEach(doc => {
            const data = doc.data();
            
            // authorId가 있지만 해당 학생을 찾을 수 없는 경우
            if (data.authorId && !studentIdMap.has(data.authorId)) {
                orphanedData.worryPosts.push({
                    id: doc.id,
                    type: '고민게시판 글',
                    title: data.title || '제목 없음',
                    authorId: data.authorId,
                    school: data.school,
                    grade: data.grade,
                    class: data.class,
                    date: data.createdAt || '날짜 정보 없음'
                });
            }
        });
        
        // 결과 표시
        const totalOrphaned = orphanedData.emotions.length + orphanedData.sctTests.length + 
                             orphanedData.htpTests.length + orphanedData.worryPosts.length;
        
        if (totalOrphaned === 0) {
            resultDiv.innerHTML = `
                <div class="success-report">
                    <h4>✅ 모든 데이터가 정상적으로 연결되어 있습니다!</h4>
                    <p>연결이 끊어진 데이터가 발견되지 않았습니다.</p>
                </div>
            `;
        } else {
            let orphanedSummary = `
                <div class="warning-report">
                    <h4>⚠️ 연결 끊어진 데이터 발견: ${totalOrphaned}건</h4>
                    <div class="orphaned-stats">
                        <div class="stat-item">
                            <span class="stat-number">${orphanedData.emotions.length}</span>
                            <span class="stat-label">감정기록</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-number">${orphanedData.sctTests.length}</span>
                            <span class="stat-label">SCT 검사</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-number">${orphanedData.htpTests.length}</span>
                            <span class="stat-label">HTP 검사</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-number">${orphanedData.worryPosts.length}</span>
                            <span class="stat-label">고민게시판 글</span>
                        </div>
                    </div>
                    <div class="orphaned-details">
            `;
            
            // 각 타입별 상세 정보
            if (orphanedData.emotions.length > 0) {
                orphanedSummary += `
                    <div class="orphaned-section">
                        <h5>📝 연결 끊어진 감정기록 (${orphanedData.emotions.length}건)</h5>
                        <div class="orphaned-list">
                `;
                orphanedData.emotions.slice(0, 5).forEach(item => {
                    orphanedSummary += `
                        <div class="orphaned-item">
                            <span class="item-info">${item.school} ${item.grade}학년 ${item.class}반 ${item.studentNumber}번</span>
                            <span class="item-date">${new Date(item.date).toLocaleDateString()}</span>
                        </div>
                    `;
                });
                if (orphanedData.emotions.length > 5) {
                    orphanedSummary += `<div class="more-items">... 외 ${orphanedData.emotions.length - 5}건 더</div>`;
                }
                orphanedSummary += `</div></div>`;
            }
            
            if (orphanedData.sctTests.length > 0) {
                orphanedSummary += `
                    <div class="orphaned-section">
                        <h5>📋 연결 끊어진 SCT 검사 (${orphanedData.sctTests.length}건)</h5>
                        <div class="orphaned-list">
                `;
                orphanedData.sctTests.slice(0, 5).forEach(item => {
                    orphanedSummary += `
                        <div class="orphaned-item">
                            <span class="item-info">${item.school} ${item.grade}학년 ${item.class}반 ${item.studentNumber}번</span>
                            <span class="item-date">${new Date(item.date).toLocaleDateString()}</span>
                        </div>
                    `;
                });
                if (orphanedData.sctTests.length > 5) {
                    orphanedSummary += `<div class="more-items">... 외 ${orphanedData.sctTests.length - 5}건 더</div>`;
                }
                orphanedSummary += `</div></div>`;
            }
            
            if (orphanedData.htpTests.length > 0) {
                orphanedSummary += `
                    <div class="orphaned-section">
                        <h5>🎨 연결 끊어진 HTP 검사 (${orphanedData.htpTests.length}건)</h5>
                        <div class="orphaned-list">
                `;
                orphanedData.htpTests.slice(0, 5).forEach(item => {
                    orphanedSummary += `
                        <div class="orphaned-item">
                            <span class="item-info">${item.school} ${item.grade}학년 ${item.class}반 ${item.studentNumber}번</span>
                            <span class="item-date">${new Date(item.date).toLocaleDateString()}</span>
                        </div>
                    `;
                });
                if (orphanedData.htpTests.length > 5) {
                    orphanedSummary += `<div class="more-items">... 외 ${orphanedData.htpTests.length - 5}건 더</div>`;
                }
                orphanedSummary += `</div></div>`;
            }
            
            if (orphanedData.worryPosts.length > 0) {
                orphanedSummary += `
                    <div class="orphaned-section">
                        <h5>💭 연결 끊어진 고민게시판 글 (${orphanedData.worryPosts.length}건)</h5>
                        <div class="orphaned-list">
                `;
                orphanedData.worryPosts.slice(0, 5).forEach(item => {
                    orphanedSummary += `
                        <div class="orphaned-item">
                            <span class="item-info">${item.title}</span>
                            <span class="item-id">ID: ${item.authorId}</span>
                        </div>
                    `;
                });
                if (orphanedData.worryPosts.length > 5) {
                    orphanedSummary += `<div class="more-items">... 외 ${orphanedData.worryPosts.length - 5}건 더</div>`;
                }
                orphanedSummary += `</div></div>`;
            }
            
            orphanedSummary += `
                    </div>
                    <div class="reconnection-action">
                        <button class="btn btn-primary" onclick="openStudentDataReconnectionModal()">
                            <i class='bx bx-link'></i> 데이터 재연결하기
                        </button>
                        <button class="btn btn-danger" onclick="openOrphanedDataDeleteModal()" style="margin-left: 10px;">
                            <i class='bx bx-trash'></i> 삭제하기
                        </button>
                    </div>
                </div>
            `;
            
            resultDiv.innerHTML = orphanedSummary;
        }
        
        // 전역에 스캔 결과 저장 (재연결 시 참조용)
        window.orphanedDataScanResult = orphanedData;
        
    } catch (error) {
        console.error('연결 끊어진 데이터 스캔 오류:', error);
        resultDiv.innerHTML = `
            <div class="error-text">
                ❌ 스캔 중 오류가 발생했습니다: ${error.message}
            </div>
        `;
    }
}


/**
 * 🗑️ 고아 데이터 삭제 확인 모달 열기
 */
function openOrphanedDataDeleteModal() {
    if (!window.orphanedDataScanResult) {
        showNotification('먼저 연결 끊어진 데이터 스캔을 실행해주세요.', 'warning');
        return;
    }

    const orphanedData = window.orphanedDataScanResult;
    const totalOrphaned = orphanedData.emotions.length + orphanedData.sctTests.length + 
                         orphanedData.htpTests.length + orphanedData.worryPosts.length;

    if (totalOrphaned === 0) {
        showNotification('삭제할 고아 데이터가 없습니다.', 'info');
        return;
    }

    const modalContent = `
        <div class="delete-orphaned-modal">
            <h3 style="color: #dc3545;">🗑️ 고아 데이터 삭제</h3>
            <div class="warning-box" style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 8px; margin: 15px 0;">
                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                    <i class='bx bx-error' style="color: #856404; font-size: 20px; margin-right: 8px;"></i>
                    <strong style="color: #856404;">주의: 이 작업은 되돌릴 수 없습니다!</strong>
                </div>
                <p style="color: #856404; margin: 0;">연결 끊어진 데이터를 완전히 삭제합니다. 신중하게 결정해주세요.</p>
            </div>
            
            <div class="delete-summary">
                <h4>삭제될 데이터 요약</h4>
                <div class="orphaned-stats" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 15px 0;">
                    <div class="stat-item" style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 24px; font-weight: bold; color: #dc3545;">${orphanedData.emotions.length}</div>
                        <div style="color: #6c757d;">감정기록</div>
                    </div>
                    <div class="stat-item" style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 24px; font-weight: bold; color: #dc3545;">${orphanedData.sctTests.length}</div>
                        <div style="color: #6c757d;">SCT 검사</div>
                    </div>
                    <div class="stat-item" style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 24px; font-weight: bold; color: #dc3545;">${orphanedData.htpTests.length}</div>
                        <div style="color: #6c757d;">HTP 검사</div>
                    </div>
                    <div class="stat-item" style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 24px; font-weight: bold; color: #dc3545;">${orphanedData.worryPosts.length}</div>
                        <div style="color: #6c757d;">고민게시판 글</div>
                    </div>
                </div>
                <div class="total-summary" style="background: #dc3545; color: white; padding: 15px; border-radius: 8px; text-align: center; margin: 15px 0;">
                    <strong style="font-size: 18px;">총 ${totalOrphaned}건의 데이터가 삭제됩니다</strong>
                </div>
            </div>

            <div class="confirmation-section" style="margin: 20px 0;">
                <label style="display: flex; align-items: center; cursor: pointer;">
                    <input type="checkbox" id="delete-confirmation" style="margin-right: 10px; transform: scale(1.2);">
                    <span>위험성을 이해했으며, 고아 데이터를 완전히 삭제하는 것에 동의합니다.</span>
                </label>
            </div>

            <div class="modal-actions" style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                <button type="button" class="btn btn-secondary" onclick="hideModal()">
                    <i class='bx bx-x'></i> 취소
                </button>
                <button type="button" class="btn btn-danger" onclick="executeOrphanedDataDeletion()" id="confirm-delete-btn" disabled>
                    <i class='bx bx-trash'></i> 삭제 실행
                </button>
            </div>
        </div>
    `;

    window.showModal('고아 데이터 삭제', modalContent, 'medium');
    
    // 체크박스 이벤트 설정
    const checkbox = document.getElementById('delete-confirmation');
    const deleteBtn = document.getElementById('confirm-delete-btn');
    
    checkbox.addEventListener('change', function() {
        deleteBtn.disabled = !this.checked;
        if (this.checked) {
            deleteBtn.style.opacity = '1';
        } else {
            deleteBtn.style.opacity = '0.6';
        }
    });
}


/**
 * 🗑️ 고아 데이터 삭제 실행
 */
async function executeOrphanedDataDeletion() {
    const orphanedData = window.orphanedDataScanResult;
    const totalOrphaned = orphanedData.emotions.length + orphanedData.sctTests.length + 
                         orphanedData.htpTests.length + orphanedData.worryPosts.length;

    // 최종 확인
    if (!confirm(`정말로 ${totalOrphaned}건의 고아 데이터를 삭제하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다!`)) {
        return;
    }

    const deleteBtn = document.getElementById('confirm-delete-btn');
    const originalText = deleteBtn.innerHTML;
    
    try {
        deleteBtn.disabled = true;
        deleteBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> 삭제 중...';

        let deletedCounts = {
            emotions: 0,
            sctTests: 0,
            htpTests: 0,
            worryPosts: 0
        };

        console.log('🗑️ 고아 데이터 삭제 시작...');

        // 1. 감정 기록 삭제
        if (orphanedData.emotions.length > 0) {
            console.log(`📝 감정 기록 ${orphanedData.emotions.length}건 삭제 시작`);
            for (const emotion of orphanedData.emotions) {
                try {
                    await deleteEmotionByIdPreferRepo(emotion.id);
                    deletedCounts.emotions++;
                    console.log(`✅ 감정 기록 삭제: ${emotion.school} ${emotion.grade}학년 ${emotion.class}반 ${emotion.studentNumber}번`);
                } catch (error) {
                    console.warn(`❌ 감정 기록 삭제 실패 (${emotion.id}):`, error);
                }
            }
        }

        // 2. SCT 검사 결과 삭제
        if (orphanedData.sctTests.length > 0) {
            console.log(`📊 SCT 검사 ${orphanedData.sctTests.length}건 삭제 시작`);
            for (const sct of orphanedData.sctTests) {
                try {
                    await deleteTestResultByIdPreferRepo('sct', sct.id);
                    deletedCounts.sctTests++;
                    console.log(`✅ SCT 검사 삭제: ${sct.school} ${sct.grade}학년 ${sct.class}반 ${sct.studentNumber}번`);
                } catch (error) {
                    console.warn(`❌ SCT 검사 삭제 실패 (${sct.id}):`, error);
                }
            }
        }

        // 3. HTP 검사 결과 삭제
        if (orphanedData.htpTests.length > 0) {
            console.log(`🎨 HTP 검사 ${orphanedData.htpTests.length}건 삭제 시작`);
            for (const htp of orphanedData.htpTests) {
                try {
                    await deleteTestResultByIdPreferRepo('htp', htp.id);
                    deletedCounts.htpTests++;
                    console.log(`✅ HTP 검사 삭제: ${htp.school} ${htp.grade}학년 ${htp.class}반 ${htp.studentNumber}번`);
                } catch (error) {
                    console.warn(`❌ HTP 검사 삭제 실패 (${htp.id}):`, error);
                }
            }
        }

        // 4. 고민 게시판 글 삭제
        if (orphanedData.worryPosts.length > 0) {
            console.log(`💭 고민 게시판 글 ${orphanedData.worryPosts.length}건 삭제 시작`);
            for (const worry of orphanedData.worryPosts) {
                try {
                    await deleteWorryPostByIdPreferRepo(worry.id);
                    deletedCounts.worryPosts++;
                    console.log(`✅ 고민 게시판 글 삭제: ${worry.title}`);
                } catch (error) {
                    console.warn(`❌ 고민 게시판 글 삭제 실패 (${worry.id}):`, error);
                }
            }
        }

        const totalDeleted = deletedCounts.emotions + deletedCounts.sctTests + 
                           deletedCounts.htpTests + deletedCounts.worryPosts;

        console.log('✅ 고아 데이터 삭제 완료!');
        console.log(`📊 삭제 결과: 감정기록 ${deletedCounts.emotions}개, SCT ${deletedCounts.sctTests}개, HTP ${deletedCounts.htpTests}개, 고민글 ${deletedCounts.worryPosts}개`);

        hideModal();
        showNotification(
            `고아 데이터 삭제가 완료되었습니다!\n\n총 ${totalDeleted}건의 데이터가 삭제되었습니다:\n- 감정기록: ${deletedCounts.emotions}개\n- SCT 검사: ${deletedCounts.sctTests}개\n- HTP 검사: ${deletedCounts.htpTests}개\n- 고민 게시판 글: ${deletedCounts.worryPosts}개`, 
            'success'
        );

        // 삭제 후 다시 스캔하여 결과 업데이트
        setTimeout(() => {
            scanOrphanedData();
        }, 1000);

    } catch (error) {
        console.error('❌ 고아 데이터 삭제 중 오류:', error);
        showNotification(`고아 데이터 삭제 중 오류가 발생했습니다: ${error.message}`, 'error');
    } finally {
        deleteBtn.disabled = false;
        deleteBtn.innerHTML = originalText;
    }
}


/**
 * 🔧 재연결용 학교 목록 로드
 */
async function loadSchoolsForReconnection() {
    const select = document.getElementById('reconnect-school');
    if (!select) return;
    
    try {
        const schools = await getSchoolList();
        
        select.innerHTML = '<option value="">학교 선택</option>';
        
        schools.forEach(school => {
            const option = document.createElement('option');
            option.value = school;
            option.textContent = school;
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('재연결용 학교 목록 로드 오류:', error);
        showNotification('학교 목록을 불러오는데 실패했습니다.', 'error');
    }
}

/**
 * 🔧 학교별 학년 목록 가져오기 (재연결용)
 */
async function getGradesBySchool(school) {
    try {
        const studentsRef = collection(window.db, "students");
        const q = query(studentsRef, where("school", "==", school));
        const snapshot = await getDocs(q);
        
        const grades = new Set();
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.grade) {
                grades.add(data.grade);
            }
        });
        
        return Array.from(grades).sort((a, b) => a - b);
    } catch (error) {
        console.error('학년 목록 조회 오류:', error);
        return [];
    }
}

/**
 * 🔧 학교와 학년별 반 목록 가져오기 (재연결용)
 */
async function getClassesBySchoolAndGrade(school, grade) {
    try {
        const studentsRef = collection(window.db, "students");
        const q = query(studentsRef, 
            where("school", "==", school),
            where("grade", "==", grade)
        );
        const snapshot = await getDocs(q);
        
        const classes = new Set();
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.class) {
                classes.add(data.class);
            }
        });
        
        return Array.from(classes).sort((a, b) => a - b);
    } catch (error) {
        console.error('반 목록 조회 오류:', error);
        return [];
    }
}

/**
 * 🔧 재연결 이벤트 설정
 */
function setupReconnectionEvents() {
    const schoolSelect = document.getElementById('reconnect-school');
    const gradeSelect = document.getElementById('reconnect-grade');
    const classSelect = document.getElementById('reconnect-class');
    const studentSelect = document.getElementById('reconnect-student');
    
    if (!schoolSelect || !gradeSelect || !classSelect || !studentSelect) return;
    
    // 학교 변경 시
    schoolSelect.addEventListener('change', async function() {
        const school = this.value;
        
        // 학년 목록 초기화
        gradeSelect.innerHTML = '<option value="">학년 선택</option>';
        gradeSelect.disabled = false;
        
        // 반 목록 초기화
        classSelect.innerHTML = '<option value="">반 선택</option>';
        classSelect.disabled = true;
        
        // 학생 목록 초기화
        studentSelect.innerHTML = '<option value="">학생 선택</option>';
        studentSelect.disabled = true;
        
        if (school) {
            try {
                const grades = await getGradesBySchool(school);
                grades.forEach(grade => {
                    const option = document.createElement('option');
                    option.value = grade;
                    option.textContent = `${grade}학년`;
                    gradeSelect.appendChild(option);
                });
            } catch (error) {
                console.error('학년 목록 로드 오류:', error);
            }
        }
    });
    
    // 학년 변경 시
    gradeSelect.addEventListener('change', async function() {
        const school = schoolSelect.value;
        const grade = this.value;
        
        // 반 목록 초기화
        classSelect.innerHTML = '<option value="">반 선택</option>';
        classSelect.disabled = false;
        
        // 학생 목록 초기화
        studentSelect.innerHTML = '<option value="">학생 선택</option>';
        studentSelect.disabled = true;
        
        if (school && grade) {
            try {
                const classes = await getClassesBySchoolAndGrade(school, grade);
                classes.forEach(classNum => {
                    const option = document.createElement('option');
                    option.value = classNum;
                    option.textContent = `${classNum}반`;
                    classSelect.appendChild(option);
                });
            } catch (error) {
                console.error('반 목록 로드 오류:', error);
            }
        }
    });
    
    // 반 변경 시
    classSelect.addEventListener('change', async function() {
        const school = schoolSelect.value;
        const grade = gradeSelect.value;
        const classNum = this.value;
        
        // 학생 목록 초기화
        studentSelect.innerHTML = '<option value="">학생 선택</option>';
        studentSelect.disabled = false;
        
        if (school && grade && classNum) {
            try {
                const students = await getStudentsByClass(school, grade, classNum);
                students.forEach(student => {
                    const option = document.createElement('option');
                    option.value = student.id;
                    option.textContent = `${student.number}번 ${student.name}`;
                    option.dataset.studentData = JSON.stringify(student);
                    studentSelect.appendChild(option);
                });
            } catch (error) {
                console.error('학생 목록 로드 오류:', error);
            }
        }
    });
}

/**
 * 🔍 재연결 미리보기
 */
async function previewReconnection() {
    const studentId = document.getElementById('reconnect-student').value;
    const oldSchool = document.getElementById('old-school').value;
    const oldGrade = document.getElementById('old-grade').value;
    const oldClass = document.getElementById('old-class').value;
    const oldNumber = document.getElementById('old-number').value;
    
    if (!studentId || !oldSchool || !oldGrade || !oldClass || !oldNumber) {
        showNotification('모든 정보를 입력해주세요.', 'warning');
        return;
    }
    
    const previewDiv = document.getElementById('reconnection-preview');
    const previewContent = document.getElementById('preview-content');
    
    previewContent.innerHTML = `
        <div class="loading-text">
            <i class="bx bx-loader bx-spin"></i> 연결 가능한 데이터를 검색하는 중...
        </div>
    `;
    previewDiv.style.display = 'block';
    
    try {
        // 현재 학생 정보 가져오기
        const studentSelect = document.getElementById('reconnect-student');
        const studentData = JSON.parse(studentSelect.selectedOptions[0].dataset.studentData);
        
        const reconnectableData = {
            emotions: [],
            sctTests: [],
            htpTests: [],
            worryPosts: []
        };
        
        // 1. 감정기록 검색 (다양한 데이터 타입으로 시도)
        const emotionsRef = collection(window.db, "emotions");
        
        // 여러 타입으로 시도해서 데이터 찾기
        const searchVariants = [
            { grade: oldGrade, class: parseInt(oldClass), number: parseInt(oldNumber) },
            { grade: oldGrade, class: oldClass, number: parseInt(oldNumber) },
            { grade: oldGrade, class: parseInt(oldClass), number: oldNumber },
            { grade: oldGrade, class: oldClass, number: oldNumber },
            { grade: parseInt(oldGrade), class: parseInt(oldClass), number: parseInt(oldNumber) },
            { grade: parseInt(oldGrade), class: oldClass, number: parseInt(oldNumber) },
            { grade: oldGrade.toString(), class: parseInt(oldClass), number: parseInt(oldNumber) },
            { grade: oldGrade.toString(), class: oldClass.toString(), number: parseInt(oldNumber) }
        ];
        
        for (const variant of searchVariants) {
            const emotionsQuery = query(emotionsRef,
                where("school", "==", oldSchool),
                where("grade", "==", variant.grade),
                where("class", "==", variant.class),
                where("studentNumber", "==", variant.number)
            );
            const emotionsSnapshot = await getDocs(emotionsQuery);
            
            emotionsSnapshot.forEach(doc => {
                const data = doc.data();
                // 중복 방지
                if (!reconnectableData.emotions.find(item => item.id === doc.id)) {
                    reconnectableData.emotions.push({
                        id: doc.id,
                        type: '감정기록',
                        date: data.timestamp || data.createdAt,
                        emotion: data.emotion,
                        intensity: data.intensity
                    });
                }
            });
            
            // 데이터를 찾았으면 더 이상 시도하지 않음
            if (reconnectableData.emotions.length > 0) break;
        }
        
        // 2. SCT 검사 검색 (다양한 데이터 타입과 구조로 시도)
        const sctRef = collection(window.db, "sct_tests");
        
        for (const variant of searchVariants) {
            // 방법 1: 직접 필드로 검색
            const sctQuery1 = query(sctRef,
                where("student.school", "==", oldSchool),
                where("student.grade", "==", variant.grade),
                where("student.class", "==", variant.class),
                where("student.number", "==", variant.number)
            );
            const sctSnapshot1 = await getDocs(sctQuery1);
            
            sctSnapshot1.forEach(doc => {
                const data = doc.data();
                if (!reconnectableData.sctTests.find(item => item.id === doc.id)) {
                    reconnectableData.sctTests.push({
                        id: doc.id,
                        type: 'SCT 검사',
                        date: data.testDate || data.date || data.createdAt,
                        status: data.status || '완료'
                    });
                }
            });
            
            // 방법 2: 루트 레벨 필드로 검색 (구버전 호환)
            if (reconnectableData.sctTests.length === 0) {
                const sctQuery2 = query(sctRef,
                    where("school", "==", oldSchool),
                    where("grade", "==", variant.grade),
                    where("class", "==", variant.class),
                    where("studentNumber", "==", variant.number)
                );
                const sctSnapshot2 = await getDocs(sctQuery2);
                
                sctSnapshot2.forEach(doc => {
                    const data = doc.data();
                    if (!reconnectableData.sctTests.find(item => item.id === doc.id)) {
                        reconnectableData.sctTests.push({
                            id: doc.id,
                            type: 'SCT 검사',
                            date: data.testDate || data.date || data.createdAt,
                            status: data.status || '완료'
                        });
                    }
                });
            }
            
            // 데이터를 찾았으면 더 이상 시도하지 않음
            if (reconnectableData.sctTests.length > 0) break;
        }
        
        // 3. HTP 검사 검색 (다양한 데이터 타입과 구조로 시도)
        const htpRef = collection(window.db, "htp_tests");
        
        for (const variant of searchVariants) {
            // 방법 1: studentInfo 객체 내 필드로 검색
            const htpQuery1 = query(htpRef,
                where("studentInfo.school", "==", oldSchool),
                where("studentInfo.grade", "==", variant.grade),
                where("studentInfo.class", "==", variant.class),
                where("studentInfo.number", "==", variant.number)
            );
            const htpSnapshot1 = await getDocs(htpQuery1);
            
            htpSnapshot1.forEach(doc => {
                const data = doc.data();
                if (!reconnectableData.htpTests.find(item => item.id === doc.id)) {
                    reconnectableData.htpTests.push({
                        id: doc.id,
                        type: 'HTP 검사',
                        date: data.testDate || data.date || data.createdAt,
                        status: data.status || '완료'
                    });
                }
            });
            
            // 방법 2: 루트 레벨 필드로 검색 (구버전 호환)
            if (reconnectableData.htpTests.length === 0) {
                const htpQuery2 = query(htpRef,
                    where("school", "==", oldSchool),
                    where("grade", "==", variant.grade),
                    where("class", "==", variant.class),
                    where("studentNumber", "==", variant.number)
                );
                const htpSnapshot2 = await getDocs(htpQuery2);
                
                htpSnapshot2.forEach(doc => {
                    const data = doc.data();
                    if (!reconnectableData.htpTests.find(item => item.id === doc.id)) {
                        reconnectableData.htpTests.push({
                            id: doc.id,
                            type: 'HTP 검사',
                            date: data.testDate || data.date || data.createdAt,
                            status: data.status || '완료'
                        });
                    }
                });
            }
            
            // 데이터를 찾았으면 더 이상 시도하지 않음
            if (reconnectableData.htpTests.length > 0) break;
        }
        
        // 4. 고민게시판 글 검색 - ⚠️ 매우 주의 깊게 처리
        const worryRef = collection(window.db, "worryPosts");
        
        console.log('🚨 고민게시판 글 검색 - 안전 모드');
        
        // 현재 학생의 ID 확인
        const reconnectStudentSelect = document.getElementById('reconnect-student');
        const currentStudentId = reconnectStudentSelect?.value;
        
        if (currentStudentId) {
            // 방법 1: authorId로 직접 검색 (가장 안전)
            const worryQueryById = query(worryRef,
                where("authorId", "==", currentStudentId)
            );
            const worrySnapshotById = await getDocs(worryQueryById);
            
            worrySnapshotById.forEach(doc => {
                const data = doc.data();
                if (!reconnectableData.worryPosts.find(item => item.id === doc.id)) {
                    reconnectableData.worryPosts.push({
                        id: doc.id,
                        type: '고민게시판',
                        title: data.title,
                        date: data.createdAt,
                        authorName: data.authorName,
                        note: 'authorId 기반 연결 (안전)'
                    });
                }
            });
            
            console.log(`authorId(${currentStudentId}) 기반으로 ${worrySnapshotById.size}건의 고민게시판 글 발견`);
        }
        
        // 방법 2: 학교/학년/반 기반 검색은 매우 제한적으로만 수행
        // 단, 추가 안전장치로 authorId가 현재 학생과 일치하는 경우만 포함
        for (const variant of searchVariants) {
            try {
                const worryQueryByLocation = query(worryRef,
                    where("school", "==", oldSchool),
                    where("grade", "==", variant.grade),
                    where("class", "==", variant.class),
                    where("studentNumber", "==", variant.number)
                );
                const worryLocationSnapshot = await getDocs(worryQueryByLocation);
                
                worryLocationSnapshot.forEach(doc => {
                    const data = doc.data();
                    
                    // 🛡️ 안전장치: authorId가 현재 재연결할 학생과 일치하는 경우만 포함
                    if (data.authorId === currentStudentId) {
                        // 이미 추가된 글이 아닌 경우만 추가
                        if (!reconnectableData.worryPosts.find(item => item.id === doc.id)) {
                            reconnectableData.worryPosts.push({
                                id: doc.id,
                                type: '고민게시판',
                                title: data.title,
                                date: data.createdAt,
                                authorName: data.authorName,
                                note: '위치 기반 연결 (안전 검증됨)'
                            });
                        }
                    } else {
                        console.warn(`🚨 안전장치 작동: authorId 불일치로 인해 제외됨 - 글 ID: ${doc.id}, 현재 authorId: ${data.authorId}, 예상 authorId: ${currentStudentId}`);
                    }
                });
                
                if (worryLocationSnapshot.size > 0) {
                    console.log(`위치 기반으로 ${worryLocationSnapshot.size}건 발견, 안전 검증 후 포함됨`);
                    break; // 데이터를 찾았으면 더 이상 시도하지 않음
                }
            } catch (error) {
                console.warn('고민게시판 위치 기반 검색 실패:', error);
            }
        }
        
        console.log(`💭 최종 고민게시판 재연결 대상: ${reconnectableData.worryPosts.length}건`);
        
        // ⚠️ 경고: 학교/학년/반만으로 검색하는 것은 위험하므로 추가 검증 필수
        
        // 결과 표시
        const totalReconnectable = reconnectableData.emotions.length + 
                                 reconnectableData.sctTests.length + 
                                 reconnectableData.htpTests.length + 
                                 reconnectableData.worryPosts.length;
        
        if (totalReconnectable === 0) {
            previewContent.innerHTML = `
                <div class="no-data-message">
                    <p>해당 조건에 맞는 데이터를 찾을 수 없습니다.</p>
                    <p>학교, 학년, 반, 번호 정보를 다시 확인해주세요.</p>
                </div>
            `;
        } else {
            let previewHtml = `
                <div class="preview-summary">
                    <h5>📊 연결 가능한 데이터: ${totalReconnectable}건</h5>
                    <p>현재 학생: <strong>${studentData.name}</strong> (${studentData.school} ${studentData.grade}학년 ${studentData.class}반 ${studentData.number}번)</p>
                    <p>기존 데이터: ${oldSchool} ${oldGrade}학년 ${oldClass}반 ${oldNumber}번</p>
                </div>
                
                <div class="preview-stats" style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 15px; margin: 20px 0;">
                    <div class="stat-item" style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e9ecef;">
                        <span class="stat-number" style="display: block; font-size: 24px; font-weight: bold; color: #4f46e5; margin-bottom: 5px;">${reconnectableData.emotions.length}</span>
                        <span class="stat-label" style="font-size: 12px; color: #6b7280;">감정기록</span>
                    </div>
                    <div class="stat-item" style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e9ecef;">
                        <span class="stat-number" style="display: block; font-size: 24px; font-weight: bold; color: #059669; margin-bottom: 5px;">${reconnectableData.sctTests.length}</span>
                        <span class="stat-label" style="font-size: 12px; color: #6b7280;">SCT 검사</span>
                    </div>
                    <div class="stat-item" style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e9ecef;">
                        <span class="stat-number" style="display: block; font-size: 24px; font-weight: bold; color: #dc2626; margin-bottom: 5px;">${reconnectableData.htpTests.length}</span>
                        <span class="stat-label" style="font-size: 12px; color: #6b7280;">HTP 검사</span>
                    </div>
                    <div class="stat-item" style="text-align: center; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e9ecef;">
                        <span class="stat-number" style="display: block; font-size: 24px; font-weight: bold; color: #7c3aed; margin-bottom: 5px;">${reconnectableData.worryPosts.length}</span>
                        <span class="stat-label" style="font-size: 12px; color: #6b7280;">고민게시판</span>
                    </div>
                </div>
            `;
            
            previewContent.innerHTML = previewHtml;
        }
        
        // 전역에 미리보기 결과 저장
        window.reconnectionPreviewData = {
            studentData,
            oldData: { school: oldSchool, grade: oldGrade, class: parseInt(oldClass), number: parseInt(oldNumber) },
            reconnectableData
        };
        
    } catch (error) {
        console.error('재연결 미리보기 오류:', error);
        previewContent.innerHTML = `
            <div class="error-text">
                ❌ 미리보기 중 오류가 발생했습니다: ${error.message}
            </div>
        `;
    }
}

/**
 * 🔗 학생 데이터 재연결 실행
 */
async function handleStudentReconnection(event) {
    event.preventDefault();
    
    if (!window.reconnectionPreviewData) {
        showNotification('먼저 미리보기를 실행해주세요.', 'warning');
        return;
    }
    
    const { studentData, oldData, reconnectableData } = window.reconnectionPreviewData;
    const totalItems = reconnectableData.emotions.length + 
                      reconnectableData.sctTests.length + 
                      reconnectableData.htpTests.length + 
                      reconnectableData.worryPosts.length;
    
    if (totalItems === 0) {
        showNotification('재연결할 데이터가 없습니다.', 'warning');
        return;
    }
    
    if (!confirm(`정말로 ${totalItems}건의 데이터를 재연결하시겠습니까?\n\n${studentData.name} 학생(${studentData.school} ${studentData.grade}학년 ${studentData.class}반 ${studentData.number}번)에게 연결됩니다.`)) {
        return;
    }
    
    try {
        showNotification('데이터 재연결을 시작합니다...', 'info');
        
        let reconnectedCount = 0;
        
        // 1. 감정기록 재연결
        if (reconnectableData.emotions.length > 0) {
            const emotionBatch = writeBatch(window.db);
            
            reconnectableData.emotions.forEach(emotion => {
                const emotionRef = doc(window.db, "emotions", emotion.id);
                emotionBatch.update(emotionRef, {
                    school: studentData.school,
                    grade: studentData.grade,
                    class: studentData.class,
                    studentNumber: studentData.number
                });
                reconnectedCount++;
            });
            
            await emotionBatch.commit();
            console.log(`감정기록 ${reconnectableData.emotions.length}건 재연결 완료`);
        }
        
        // 2. SCT 검사 재연결
        if (reconnectableData.sctTests.length > 0) {
            const sctBatch = writeBatch(window.db);
            
            reconnectableData.sctTests.forEach(sct => {
                const sctRef = doc(window.db, "sct_tests", sct.id);
                sctBatch.update(sctRef, {
                    // student 객체 내 필드 업데이트
                    'student.school': studentData.school,
                    'student.grade': studentData.grade,
                    'student.class': studentData.class,
                    'student.number': studentData.number,
                    'student.name': studentData.name,
                    // 루트 레벨 필드도 업데이트 (호환성)
                    school: studentData.school,
                    grade: studentData.grade,
                    class: studentData.class,
                    studentNumber: studentData.number
                });
                reconnectedCount++;
            });
            
            await sctBatch.commit();
            console.log(`SCT 검사 ${reconnectableData.sctTests.length}건 재연결 완료`);
        }
        
        // 3. HTP 검사 재연결
        if (reconnectableData.htpTests.length > 0) {
            const htpBatch = writeBatch(window.db);
            
            reconnectableData.htpTests.forEach(htp => {
                const htpRef = doc(window.db, "htp_tests", htp.id);
                htpBatch.update(htpRef, {
                    // studentInfo 객체 내 필드 업데이트
                    'studentInfo.school': studentData.school,
                    'studentInfo.grade': studentData.grade,
                    'studentInfo.class': studentData.class,
                    'studentInfo.number': studentData.number,
                    'studentInfo.name': studentData.name,
                    // 루트 레벨 필드도 업데이트 (호환성)
                    school: studentData.school,
                    grade: studentData.grade,
                    class: studentData.class,
                    studentNumber: studentData.number
                });
                reconnectedCount++;
            });
            
            await htpBatch.commit();
            console.log(`HTP 검사 ${reconnectableData.htpTests.length}건 재연결 완료`);
        }
        
        // 4. 고민게시판 글 재연결 (강화된 안전 검증)
        if (reconnectableData.worryPosts.length > 0) {
            const worryBatch = writeBatch(window.db);
            let safeReconnectionCount = 0;
            
            console.log('🛡️ 고민게시판 재연결 안전 검증 시작');
            
            // ⚠️ 강화된 안전 검증: authorId가 검증된 글만 재연결
            for (const worry of reconnectableData.worryPosts) {
                // 안전한 연결인지 확인 (authorId 기반 또는 안전 검증됨)
                const isSafe = worry.note === 'authorId 기반 연결 (안전)' || 
                              worry.note === '위치 기반 연결 (안전 검증됨)';
                
                if (isSafe) {
                    const worryRef = doc(window.db, "worryPosts", worry.id);
                    worryBatch.update(worryRef, {
                        school: studentData.school,
                        grade: studentData.grade,
                        class: studentData.class,
                        authorName: studentData.name
                        // authorId는 이미 올바르므로 변경하지 않음
                    });
                    safeReconnectionCount++;
                    console.log(`✅ 안전 재연결: ${worry.id} (${worry.note})`);
                } else {
                    console.warn(`🚨 위험한 재연결 시도 차단: ${worry.id} (${worry.note})`);
                }
            }
            
            if (safeReconnectionCount > 0) {
                await worryBatch.commit();
                console.log(`고민게시판 글 ${safeReconnectionCount}건 재연결 완료 (안전 검증됨)`);
                reconnectedCount += safeReconnectionCount;
            }
            
            if (safeReconnectionCount < reconnectableData.worryPosts.length) {
                const blockedCount = reconnectableData.worryPosts.length - safeReconnectionCount;
                console.warn(`⚠️ 안전하지 않아서 차단된 재연결: ${blockedCount}건`);
            }
        }
        
        hideModal();
        showNotification(`데이터 재연결이 완료되었습니다!\n\n총 ${reconnectedCount}건의 데이터가 ${studentData.name} 학생에게 연결되었습니다.`, 'success');
        
        // 재연결 후 다시 스캔하여 결과 업데이트
        setTimeout(() => {
            scanOrphanedData();
        }, 1000);
        
    } catch (error) {
        console.error('데이터 재연결 오류:', error);
        showNotification(`데이터 재연결 중 오류가 발생했습니다: ${error.message}`, 'error');
    }
}

/**
 * 🔄 상담기록 학생 이름 일괄 업데이트
 */
async function updateAllCounselingRecordNames() {
    if (!confirm('모든 상담기록의 학생 이름을 현재 학생 정보로 업데이트하시겠습니까?\n\n이 작업은 시간이 걸릴 수 있습니다.')) {
        return;
    }
    
    showLoading('상담기록 이름 업데이트 중...');
    
    try {
        console.log('🔄 상담기록 이름 일괄 업데이트 시작');
        
        // 1. 모든 학생 정보 로드
        const studentsRef = collection(window.db, "students");
        const studentsSnapshot = await getDocs(studentsRef);
        
        const studentsMap = new Map();
        studentsSnapshot.forEach(doc => {
            const student = doc.data();
            const key = `${student.school}_${student.grade}_${student.class}_${student.number}`;
            studentsMap.set(key, {
                id: doc.id,
                name: student.name,
                school: student.school,
                grade: student.grade,
                class: student.class,
                number: student.number
            });
        });
        
        console.log(`✅ 학생 정보 로드 완료: ${studentsMap.size}명`);
        
        // 2. 모든 상담기록 로드
        const counselingRef = collection(window.db, "counselingRecords");
        const counselingSnapshot = await getDocs(counselingRef);
        
        console.log(`📋 상담기록 로드 완료: ${counselingSnapshot.size}건`);
        
        // 3. 이름이 다른 상담기록 찾기 및 업데이트
        let updatedCount = 0;
        let unchangedCount = 0;
        let notFoundCount = 0;
        
        const batch = writeBatch(window.db);
        let batchCount = 0;
        const MAX_BATCH = 500; // Firestore batch 제한
        
        for (const recordDoc of counselingSnapshot.docs) {
            const record = recordDoc.data();
            
            // 학생 정보 키 생성
            const key = `${record.school}_${record.grade}_${record.class}_${record.studentNumber}`;
            const student = studentsMap.get(key);
            
            if (!student) {
                notFoundCount++;
                console.warn(`⚠️ 학생을 찾을 수 없음: ${record.school} ${record.grade}학년 ${record.class}반 ${record.studentNumber}번`);
                continue;
            }
            
            // 이름이 다른 경우에만 업데이트
            if (record.studentName !== student.name) {
                batch.update(recordDoc.ref, {
                    studentName: student.name,
                    studentId: student.id, // studentId도 함께 업데이트
                    updatedAt: new Date()
                });
                
                console.log(`🔄 업데이트: ${record.studentNumber}번 "${record.studentName}" → "${student.name}"`);
                updatedCount++;
                batchCount++;
                
                // Batch 제한에 도달하면 커밋
                if (batchCount >= MAX_BATCH) {
                    await batch.commit();
                    console.log(`✅ Batch 커밋 완료 (${batchCount}건)`);
                    batchCount = 0;
                }
            } else {
                unchangedCount++;
            }
        }
        
        // 남은 batch 커밋
        if (batchCount > 0) {
            await batch.commit();
            console.log(`✅ 최종 Batch 커밋 완료 (${batchCount}건)`);
        }
        
        hideLoading();
        
        // 결과 표시
        const resultMessage = `
상담기록 이름 업데이트 완료!

✅ 업데이트됨: ${updatedCount}건
⏭️ 변경 불필요: ${unchangedCount}건
⚠️ 학생 정보 없음: ${notFoundCount}건

총 ${counselingSnapshot.size}건 중 ${updatedCount}건이 업데이트되었습니다.
        `.trim();
        
        alert(resultMessage);
        console.log('✅ 상담기록 이름 일괄 업데이트 완료');
        
    } catch (error) {
        console.error('❌ 상담기록 이름 업데이트 오류:', error);
        hideLoading();
        alert(`상담기록 업데이트 중 오류가 발생했습니다:\n\n${error.message}`);
    }
}

// 🔗 데이터 재연결 도구 전역 함수 노출
window.openStudentDataReconnectionModal = openStudentDataReconnectionModal;
window.scanOrphanedData = scanOrphanedData;
window.previewReconnection = previewReconnection;
window.updateStudentRelatedData = updateStudentRelatedData;
window.updateAllCounselingRecordNames = updateAllCounselingRecordNames;

// 🔍 교사 대시보드 진단 도구
window.diagnoseTeacherDashboard = function() {
    console.log('🔍 교사 대시보드 진단 시작');
    
    const results = {
        firebase: {
            db: !!window.db,
            collection: !!window.collection,
            getDocs: !!window.getDocs,
            query: !!window.query,
            where: !!window.where
        },
        teacherDashboard: {
            initialized: !!window.TeacherDashboard,
            teacherInfo: !!TeacherDashboard?.teacherInfo,
            currentTab: TeacherDashboard?.currentTab,
            isAdminMode: TeacherDashboard?.isAdminMode,
            filters: TeacherDashboard?.filters
        },
        functions: {
            renderTodayTab: typeof renderTodayTab === 'function',
            renderAnalysisTab: typeof renderAnalysisTab === 'function',
            renderCounselingTab: typeof renderCounselingTab === 'function',
            getStudentsByClass: typeof getStudentsByClass === 'function',
            getTodayEmotions: typeof getTodayEmotions === 'function'
        },
        appState: {
            currentUser: !!window.AppState?.currentUser,
            isTeacher: window.AppState?.isTeacher,
            userType: window.AppState?.currentUser?.userType
        }
    };
    
    console.log('📊 진단 결과:', results);
    
    // 문제 감지
    const issues = [];
    
    if (!results.firebase.db) issues.push('Firebase 데이터베이스가 초기화되지 않음');
    if (!results.teacherDashboard.teacherInfo) issues.push('교사 정보가 로드되지 않음');
    if (!results.functions.renderTodayTab) issues.push('renderTodayTab 함수가 정의되지 않음');
    if (!results.functions.renderAnalysisTab) issues.push('renderAnalysisTab 함수가 정의되지 않음');
    if (!results.functions.renderCounselingTab) issues.push('renderCounselingTab 함수가 정의되지 않음');
    
    if (issues.length > 0) {
        console.error('❌ 발견된 문제들:', issues);
        return { status: 'error', issues, results };
    } else {
        console.log('✅ 모든 진단 항목이 정상입니다');
        return { status: 'ok', results };
    }
};

window.testTeacherTab = async function(tabName) {
    console.log(`🧪 ${tabName} 탭 테스트 시작`);
    
    try {
        const diagnosis = window.diagnoseTeacherDashboard();
        if (diagnosis.status === 'error') {
            console.error('❌ 사전 진단 실패:', diagnosis.issues);
            return { success: false, error: '사전 진단 실패', issues: diagnosis.issues };
        }
        
        await loadTab(tabName);
        console.log(`✅ ${tabName} 탭 로드 성공`);
        return { success: true };
    } catch (error) {
        console.error(`❌ ${tabName} 탭 테스트 실패:`, error);
        return { success: false, error: error.message, stack: error.stack };
    }
};


/**
 * 관리자 계정 정보를 백그라운드에서 로드
 */
async function loadAdminAccountInBackground() {
    try {
        const adminInfo = await window.getAdminAccountFromFirebase();
        
        // 관리자 이름 필드 업데이트
        const adminNameInput = document.getElementById('admin-name');
        if (adminNameInput) {
            adminNameInput.value = adminInfo.name || '관리자';
        }
        
        // 현재 사용자 정보도 업데이트
        if (window.AppState.currentUser && window.AppState.currentUser.userType === 'admin') {
            window.AppState.currentUser.name = adminInfo.name || '관리자';
            TeacherDashboard.teacherInfo = window.AppState.currentUser;
            
            // 헤더 정보도 업데이트
            displayTeacherInfo();
        }
        
        console.log('관리자 계정 정보 백그라운드 로드 완료');
    } catch (error) {
        console.error('관리자 계정 정보 로드 오류:', error);
    }
}

// 관리자 계정 로드 함수 전역 노출
window.loadAdminAccountInBackground = loadAdminAccountInBackground;

/**
 * 교우관계 탭 렌더링 (개선된 레이아웃)
 */
async function renderRelationshipsTab() {
    const contentArea = document.getElementById('tab-content');
    if (!contentArea) return;
    
    try {
        // 교우관계 탭 HTML 생성 - 표준 헤더 추가
        contentArea.innerHTML = `
            <div class="relationship-container" style="min-height: calc(100vh - 250px); width: 100%; max-width: none;">
                <!-- 검사결과 탭과 동일한 헤더 구조 -->
                <div class="analysis-header teacher-header-unified app-shell__teacher-header">
                    <div class="header-content">
                        <div class="title-section">
                            <h2 class="page-title">
                                <i class='bx bx-network-chart'></i> 교우관계 분석
                            </h2>
                            <p class="page-subtitle">학급의 교우관계를 체계적으로 분석하고 관리합니다</p>
                        </div>
                        <!-- 조회월 선택기 -->
                        <div class="month-selector">
                            <label for="relationship-month-select">조회월 선택:</label>
                            <select id="relationship-month-select" onchange="onRelationshipMonthChange()">
                                <!-- 기록이 있는 월 옵션들이 동적으로 생성됩니다 -->
                            </select>
                        </div>
                    </div>
                </div>

                <!-- 메인 콘텐츠 -->
                <div class="tab-main-content" style="width: 100%; max-width: none; opacity: 1; visibility: visible;">

                    <!-- 학급 교우관계 검사현황 (최상단으로 이동) -->
                    <div class="monthly-test-status-bottom" id="monthly-test-status-bottom" style="margin-bottom: 16px;">
                        <!-- 검사 현황이 동적으로 생성됩니다 -->
                    </div>

                    <!-- 교우관계 통계 섹션 -->
                    <div class="relationship-stats-section section-card" style="margin-top: 16px;">
                        <div id="relationship-statistics">
                            <!-- 교우관계 통계가 동적으로 생성됩니다 -->
                            <div class="analysis-loading">
                                <div class="loading-spinner">
                                    <i class='bx bx-loader-alt bx-spin'></i>
                                </div>
                                <p>교우관계 통계를 계산하고 있습니다...</p>
                            </div>
                        </div>
                    </div>

                    <!-- AI 기반 종합 분석 -->
                    <div class="section-card" style="margin-top: 8px;">
                        <div class="section-header">
                            <h3 class="section-title">
                                <i class='bx bx-brain'></i>
                                AI 기반 종합 분석
                            </h3>
                            <button class="btn btn-primary btn-sm" onclick="generateAIComprehensiveAnalysis(true)">
                                <i class='bx bx-refresh'></i> 재생성
                            </button>
                        </div>
                        <div id="ai-comprehensive-analysis">
                            <!-- AI 종합 분석 결과가 동적으로 생성됩니다 -->
                            <div class="analysis-loading">
                                <div class="loading-spinner">
                                    <i class='bx bx-loader-alt bx-spin'></i>
                                </div>
                                <p>AI가 학급 교우관계를 종합적으로 분석하고 있습니다...</p>
                            </div>
                        </div>
                    </div>

                    <!-- 주제별 학생 선택 순위 -->
                    <div class="rankings-section section-card" style="margin-top: 24px;">
                        <div class="section-header">
                            <h3 class="section-title">
                                <i class='bx bx-trophy'></i>
                                주제별 학생 선택 순위
                            </h3>
                            <div class="section-actions">
                                <span class="section-description">각 영역에서 학생들이 선택한 친구들의 순위를 확인합니다</span>
                            </div>
                        </div>
                        
                        <!-- 순위 컨테이너 -->
                        <div class="rankings-content">
                            <div id="student-rankings" class="rankings-container">
                                <!-- 주제별 순위가 동적으로 생성됩니다 -->
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ========== 3단계: 상세 분석 보고서 ========== -->
                <div class="detailed-analysis-section">
                    <!-- 주의깊게 살펴볼 영역 -->
                    <div class="section">
                        <h2 class="section-title">
                            <i class='bx bx-shield-alt-2'></i>
                            주의깊게 살펴볼 영역
                        </h2>
                        <div class="attention-analysis-container">
                            <!-- 한 줄로 표현된 주의 영역 -->
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                                <!-- 사회적 고립 위험 -->
                                <div class="attention-summary-card high-priority">
                                    <div class="attention-header">
                                        <div class="attention-icon">🚨</div>
                                        <div class="attention-info">
                                            <h4>사회적 고립 위험</h4>
                                            <div class="attention-summary">
                                                <span class="attention-count" id="isolated-count">-</span>명 
                                                <span class="attention-desc">| 긍정적 관계에서 선택받지 못한 학생</span>
                                            </div>
                                            <div class="student-list-inline" id="isolated-students-list">
                                                <!-- 고립 위험 학생 목록이 인라인으로 표시됩니다 -->
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- 과도한 의존 관계 -->
                                <div class="attention-summary-card medium-priority">
                                    <div class="attention-header">
                                        <div class="attention-icon">⚠️</div>
                                        <div class="attention-info">
                                            <h4>과도한 의존 관계</h4>
                                            <div class="attention-summary">
                                                <span class="attention-count" id="dependency-count">-</span>명 
                                                <span class="attention-desc">| 특정 친구에게만 의존하는 패턴</span>
                                            </div>
                                            <div class="student-list-inline" id="dependency-students-list">
                                                <!-- 의존 관계 학생 목록이 인라인으로 표시됩니다 -->
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 교육적 활용 가이드 -->
                    <div class="section">
                        <h2 class="section-title">
                            <i class='bx bx-bulb'></i>
                            교육적 활용 가이드
                        </h2>
                        
                        <div class="guide-containers">
                            <!-- 모둠 구성 가이드 -->
                            <div class="guide-container">
                                <div class="guide-header">
                                    <h3>
                                        <i class='bx bx-group'></i>
                                        AI 모둠 구성 추천
                                    </h3>
                                    <div class="group-controls">
                                        <label for="group-size">모둠 인원:</label>
                                        <select id="group-size" onchange="generateGroupsWithAI(true)">
                                            <option value="3">3명</option>
                                            <option value="4" selected>4명</option>
                                            <option value="5">5명</option>
                                            <option value="6">6명</option>
                                        </select>
                                        <label>
                                            <input type="checkbox" id="consider-gender" checked onchange="generateGroupsWithAI(true)">
                                            남녀 비율 고려
                                        </label>
                                        <label>
                                            <input type="checkbox" id="consider-group-learning-level" checked onchange="generateGroupsWithAI(true)">
                                            학습 수준 고려
                                        </label>
                                        <button class="btn btn-primary btn-sm" onclick="generateGroupsWithAI(true)">
                                            <i class='bx bx-refresh'></i>
                                            생성
                                        </button>
                                    </div>
                                </div>
                                <div class="guide-content" id="group-guide-content">
                                    <!-- 모둠 구성 내용이 동적으로 생성됩니다 -->
                                </div>
                            </div>

                            <!-- 역할 분담 가이드 -->
                            <div class="guide-container">
                                <div class="guide-header">
                                    <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                        <h3 style="margin: 0;">
                                            <i class='bx bx-user-check'></i>
                                            AI 역할 분담 가이드 (교우관계 및 성격 고려)
                                        </h3>
                                        <p style="font-size: 12px; color: #6b7280; margin: 0;">
                                            <span style="font-weight: 600; color: #059669;">★★★ 최우선</span> · 
                                            <span style="font-weight: 600; color: #d97706;">★★☆ 권장</span> · 
                                            <span style="font-weight: 600; color: #dc2626;">★☆☆ 적합</span>
                                        </p>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 20px; margin-top: 20px;">
                                        <label style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #6b7280; cursor: pointer; white-space: nowrap;">
                                            <input type="checkbox" id="consider-learning-level" checked style="margin: 0; cursor: pointer;">
                                            <span>학습수준 고려</span>
                                        </label>
                                        <button class="btn btn-primary btn-sm" onclick="generateAIRoleGuideWithOptions()">
                                            <i class='bx bx-refresh'></i> 생성
                                        </button>
                                    </div>
                                </div>
                                <div class="guide-content" id="role-guide-content">
                                    <!-- 역할 분담 내용이 동적으로 생성됩니다 -->
                                </div>
                            </div>

                            <!-- 관계 개선 방안 -->
                            <div class="guide-container">
                                <div class="guide-header">
                                    <h3>
                                        <i class='bx bx-heart'></i>
                                        관계 개선 방안
                                    </h3>
                                    <button class="btn btn-primary btn-sm" onclick="generateAIActivityGuide(document.getElementById('activity-guide-content'), true)">
                                        <i class='bx bx-refresh'></i> 생성
                                    </button>
                                </div>
                                <div class="guide-content" id="activity-guide-content">
                                    <!-- 관계 개선 내용이 동적으로 생성됩니다 -->
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                
            </div>
        `;
        
        // 교우관계 탭 초기화 (지연 로딩 대응)
        if (typeof window.initRelationshipTab === 'function') {
            await window.initRelationshipTab();
        } else {
            console.log('⏳ initRelationshipTab 함수 로딩 대기 중...');
            // 함수가 로드될 때까지 최대 3초 대기
            let attempts = 0;
            const maxAttempts = 30; // 100ms * 30 = 3초
            
            const waitForFunction = setInterval(async () => {
                attempts++;
                if (typeof window.initRelationshipTab === 'function') {
                    clearInterval(waitForFunction);
                    console.log('✅ initRelationshipTab 함수 발견, 초기화 시작');
                    await window.initRelationshipTab();
                } else if (attempts >= maxAttempts) {
                    clearInterval(waitForFunction);
                    console.error('❌ initRelationshipTab 함수를 찾을 수 없습니다 (타임아웃)');
                    // 기본 메시지 표시
                    showNoDataMessage();
                }
            }, 100);
        }
        
        // 월 선택기 제거됨으로 인해 이벤트 설정 불필요
        
    } catch (error) {
        console.error('교우관계 탭 렌더링 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container">
                <h3>⚠️ 오류 발생</h3>
                <p>교우관계 탭을 불러오는 중 오류가 발생했습니다.</p>
                <p>오류 내용: ${error.message}</p>
                <button onclick="loadTab('relationships')" class="btn btn-primary">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 교우관계 월 변경 (검사결과 탭의 changeQuarter와 동일한 패턴)
 */
// 월 선택 관련 함수들 제거됨






// 전역 함수로 노출
// window.changeRelationshipMonth = changeRelationshipMonth; // 제거됨
window.renderRelationshipsTab = renderRelationshipsTab;







