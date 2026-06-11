/**
 * 마음탐험대 - 교사 학생 관리 (기본 기능)
 * 파일: teacher/t-students-main.js
 * 
 * 주요 기능:
 * - 학생 목록 관리 및 표시
 * - 학생 추가/삭제/수정
 * - 검색, 필터링, 정렬
 * - 페이지네이션 및 통계
 */

// 학생 관리 상태
let StudentManagement = {
    students: [],
    filteredStudents: [],
    selectedStudent: 999,
    sortBy: 'number',
    sortOrder: 'asc',
    searchKeyword: ''
};

/**
 * 학생 관리 탭 렌더링
 */
async function renderStudentsTab() {
    const contentArea = document.getElementById('tab-content');

    // 탭 버튼 상태 올바르게 설정 (검사 결과 탭이 파란색으로 남아있는 문제 해결)
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === 'students') {
            btn.classList.add('active');
        }
    });

    // 콘텐츠 영역 최소 높이 유지
    contentArea.style.minHeight = 'calc(100vh - 200px)';

    // 페이지 상단으로 스크롤 이동
    window.scrollTo({ top: 0, behavior: 'instant' });

    try {
        // 교사 정보 가져오기 (불필요한 새로고침 제거)
        let teacherInfo = TeacherDashboard.teacherInfo || AppState.currentUser || {};
        
        // 🔧 관리자 모드가 아닌 경우 필터 무시하고 교사 본인 정보만 사용
        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        
        const school = TeacherDashboard.isAdminMode ? (filters.school || teacherInfo.school || '') : (teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || teacherInfo.grade || '') : (teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || teacherInfo.class || '') : (teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="students-management" style="min-height: calc(100vh - 250px);">
                    <div class="analysis-header">
                        <div class="header-content">
                            <div class="title-section">
                                <h2 class="page-title">
                                    <i class='bx bx-group'></i> 학생 관리
                                </h2>
                                <p class="page-subtitle">우리 반 학생들의 정보를 관리하고 분석해보세요</p>
                            </div>
                            <div class="header-actions">
                                <button class="btn btn-secondary" onclick="window.showBulkUploadModal()">
                                    <i class='bx bx-upload'></i> 학생 등록
                                </button>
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

        // 디버깅 로그 최소화 (개발 환경에서만)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            console.log('🔍 학생 목록 조회 조건:', { school, grade, classNum });
        }

        // 학생 목록 로드
        StudentManagement.students = await getStudentsByClass(school, grade, classNum);
        StudentManagement.filteredStudents = [...StudentManagement.students];

        // 선택된 학생이 있으면 해당 학생 표시
        if (window.selectedStudent) {
            const student = StudentManagement.students.find(s => s.number === window.selectedStudent);
            if (student) {
                showStudentDetail(student);
                window.selectedStudent = null;
                return;
            }
        }

        // HTML 렌더링 (통계는 나중에 로드)
        const stats = {
            active: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>',
            attention: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>',
            inactive: '<span style="font-size: 0.9rem; color: #999;">로딩중</span>'
        };

        // HTML 렌더링 (기본값으로 빠르게 표시)
        contentArea.innerHTML = `
        <div class="students-management" style="min-height: calc(100vh - 250px);">
            <div class="analysis-header teacher-header-unified app-shell__teacher-header">
                <div class="header-content">
                    <div class="title-section">
                        <h2 class="page-title">
                            <i class='bx bx-group'></i> 학생 관리
                        </h2>
                        <p class="page-subtitle">우리 반 학생들의 정보를 관리하고 분석해보세요</p>
                    </div>
                </div>
                <div class="header-actions">
                    <button class="btn btn-secondary" onclick="window.showBulkUploadModal()">
                        <i class='bx bx-upload'></i> 학생 등록
                    </button>
                </div>
            </div>

                <!-- 검색 및 필터 -->
                <div class="search-filter-section">
                    <div class="search-box">
                        <i class='bx bx-search'></i>
                        <input type="text" id="student-search" placeholder="이름 또는 번호로 검색" 
                               onkeyup="handleStudentSearch(event)">
                    </div>
                    <div class="filter-controls">
                        <select id="sort-by" onchange="handleSortChange()">
                            <option value="number">번호순</option>
                            <option value="name">이름순</option>
                            <option value="lastActivity">최근 활동순</option>
                            <option value="emotionCount">감정 기록순</option>
                        </select>
                        <button class="btn btn-icon" onclick="toggleSortOrder()" title="정렬 순서 변경">
                            <i class='bx bx-sort-up'></i>
                        </button>
                    </div>
                </div>

                <div class="student-stats-cards">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class='bx bx-user'></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${StudentManagement.students.length}<small>명</small></div>
                            <div class="stat-label">전체 학생</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class='bx bx-check-circle'></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value" id="active-count">${stats.active}</div>
                            <div class="stat-label">양호</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class='bx bx-error-circle'></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value" id="attention-count">${stats.attention}</div>
                            <div class="stat-label">주의 <small>(최근 1주일)</small></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class='bx bx-time'></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value" id="inactive-count">${stats.inactive}</div>
                            <div class="stat-label">미참여</div>
                        </div>
                    </div>
                </div>

                <!-- 학생 목록 테이블 -->
                <div class="student-table-container">
                    <table class="student-table">
                        <thead>
                            <tr>
                                <th class="text-center">번호</th>
                                <th class="text-center">이름</th>
                                <th class="text-center">성별</th>
                                <th class="text-center">최근 감정</th>
                                <th class="text-center">마지막 활동</th>
                                <th class="text-center">감정 기록</th>
                                <th class="text-center test-col">SCT</th>
                                <th class="text-center test-col">HTP</th>
                                <th class="text-center test-col">성격검사</th>
                                <th class="text-center test-col">교우관계</th>
                                <th class="text-center">
                                    마음 상태
                                    <button class="status-help-btn" onclick="showStatusHelpModal()" title="상태 기준 보기">
                                        <i class='bx bx-help-circle'></i>
                                    </button>
                                </th>
                                <th class="text-center">관리</th>
                            </tr>
                        </thead>
                        <tbody id="student-table-body">
                            <!-- 학생 목록이 여기에 표시됩니다 -->
                        </tbody>
                    </table>
                </div>

                <!-- 페이지네이션 -->
                <div class="pagination" id="student-pagination">
                    <!-- 페이지네이션이 여기에 표시됩니다 -->
                </div>
            </div>
        `;

        // 한 번에 렌더링 (2단계 제거)
        displayStudentListOptimized().then(() => {
            updateStudentStatsBackground();
        });

    } catch (error) {
        console.error('학생 관리 탭 로드 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container" style="min-height: calc(100vh - 250px);">
                <i class='bx bx-error-circle'></i>
                <p>학생 목록을 불러오는 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="renderStudentsTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 학생 목록 표시 (모든 학생 표시, 페이지네이션 제거)
 */
async function displayStudentList() {
    const tbody = document.getElementById('student-table-body');
    if (!tbody) return;

    // 정렬 적용
    sortStudents();

    // 페이지네이션 제거 - 모든 학생 표시
    const displayStudents = StudentManagement.filteredStudents; // 모든 학생 표시

    // 각 학생의 추가 정보 로드
    const studentRows = await Promise.all(displayStudents.map(async (student, index) => {
        const emotionData = await getStudentRecentEmotion(student);
        const testStatus = await getStudentTestStatus(student);
        const status = await evaluateStudentStatus(student, emotionData);

        // 정렬을 위해 학생 객체에 감정 데이터 저장
        student.emotionData = emotionData;

        return createStudentRow(student, emotionData, testStatus, status, index);
    }));

    tbody.innerHTML = studentRows.join('');

    // 페이지네이션 숨기기
    hidePagination();
}

/**
 * 최적화된 학생 목록 표시 - 배치 로딩
 */
async function displayStudentListOptimized() {
    const tbody = document.getElementById('student-table-body');
    if (!tbody) return;

    // 정렬 적용
    sortStudents();

    const displayStudents = StudentManagement.filteredStudents;
    
    if (displayStudents.length === 0) {
        tbody.innerHTML = `
            <tr class="students-empty-row">
                <td colspan="12">
                    <div class="students-empty-state">
                        <span class="students-empty-icon">👥</span>
                        <p class="students-empty-title">등록된 학생이 없습니다</p>
                        <p class="students-empty-sub">학생을 추가해보세요!</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    // 먼저 기본 정보로 빠르게 표시
    const basicRows = displayStudents.map((student, index) => createBasicStudentRow(student, index));
    tbody.innerHTML = basicRows.join('');

    try {
        // 모든 학생의 감정 데이터를 배치로 로드
        const [allEmotionData, allTestData] = await Promise.all([
            getBatchStudentEmotions(displayStudents),
            getBatchStudentTests(displayStudents)
        ]);

        // 로드된 데이터로 행 업데이트
        const updatedRows = displayStudents.map((student, index) => {
            const emotionData = allEmotionData[student.id] || { recent: null, lastDate: null, totalCount: 0 };
            const testStatus = allTestData[student.id] || { 
                sct: { date: null, status: 'no-test' }, 
                htp: { date: null, status: 'no-test' },
                personality: { date: null, status: 'no-test' },
                relationship: { date: null, status: 'no-test' }
            };
            
            // 상태 평가 (간소화된 버전)
            let status = 'inactive';
            if (emotionData.recent) {
                const recentDate = new Date(emotionData.lastDate);
                const daysDiff = (new Date() - recentDate) / (1000 * 60 * 60 * 24);
                if (daysDiff <= 7) {
                    status = emotionData.recent.intensity < 3 ? 'attention' : 'active';
                }
            }

            return createStudentRow(student, emotionData, testStatus, status, index);
        });

        tbody.innerHTML = updatedRows.join('');
    } catch (error) {
        console.error('학생 데이터 배치 로딩 오류:', error);
        // 오류 발생 시 기본 행 유지
    }

    hidePagination();
}

/**
 * 기본 학생 행 생성 (빠른 표시용)
 */
function createBasicStudentRow(student, rowIndex) {
    return `
        <tr class="student-row" data-student-id="${student.id}">
            <td class="text-center">${student.number}</td>
            <td class="text-center student-name">
                <strong>${student.name}</strong>
            </td>
            <td class="text-center">
                <span class="gender-badge ${student.gender === '남' ? 'male' : student.gender === '여' ? 'female' : 'unknown'}">
                    ${student.gender || '-'}
                </span>
            </td>
            <td class="text-center emotion-cell">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center test-col">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center test-col">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center test-col">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center test-col">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center">
                <span style="font-size: 0.8rem; color: #999;">로딩중...</span>
            </td>
            <td class="text-center actions">
                <button class="btn-action btn-view" onclick="showStudentDetailByIndex(${rowIndex})" 
                        title="학생 상세정보 보기">
                    <i class='bx bx-user-detail'></i>
                    <span>상세정보</span>
                </button>
                <button class="btn-action btn-edit" onclick="editStudent('${student.id}')" 
                        title="학생정보 수정">
                    <i class='bx bx-edit'></i>
                    <span>수정</span>
                </button>
                <button class="btn-action btn-delete" onclick="deleteStudent('${student.id}')" 
                        title="학생 삭제">
                    <i class='bx bx-trash'></i>
                    <span>삭제</span>
                </button>
            </td>
        </tr>
    `;
}

function createStudentRow(student, emotionData, testStatus, status, rowIndex) {
    console.log(`🔍 createStudentRow: ${student.name} - 받은 status: ${status}`);

    const statusClass = {
        'active': 'status-active',
        'attention': 'status-attention', 
        'inactive': 'status-inactive'
    };

    const statusText = {
        'active': '양호',
        'attention': '주의',
        'inactive': '미참여'
    };

    console.log(`🎨 ${student.name} UI 표시: ${statusText[status]} (${statusClass[status]})`);

    return `
        <tr class="student-row" data-student-id="${student.id}">
            <td class="text-center">${student.number}</td>
            <td class="text-center student-name">
                <strong>${student.name}</strong>
            </td>
            <td class="text-center">
                <span class="gender-badge ${student.gender === '남' ? 'male' : student.gender === '여' ? 'female' : 'unknown'}">
                    ${student.gender || '-'}
                </span>
            </td>
            <td class="text-center emotion-cell">
                ${emotionData.recent ? `
                    <span class="emotion-badge emotion-${getEmotionCategory(emotionData.recent.emotion)}">
                        ${getEmotionIcon(emotionData.recent.emotion)} 
                        ${emotionData.recent.emotion}
                    </span>
                ` : '<span class="no-data">-</span>'}
            </td>
            <td class="text-center">
                ${emotionData.lastDate ? formatDateRelative(emotionData.lastDate) : '기록 없음'}
            </td>
            <td class="text-center">
                <span class="count-badge">${emotionData.totalCount}회</span>
            </td>
            <td class="text-center test-col">
                ${testStatus.sct.date ? 
                    `<span class="test-date-short">${formatTestDateShort(testStatus.sct.date)}</span>` :
                    `<span class="test-no-data">미실시</span>`
                }
            </td>
            <td class="text-center test-col">
                ${testStatus.htp.date ? 
                    `<span class="test-date-short">${formatTestDateShort(testStatus.htp.date)}</span>` :
                    `<span class="test-no-data">미실시</span>`
                }
            </td>
            <td class="text-center test-col">
                ${testStatus.personality.date ? 
                    `<span class="test-date-short">${formatTestDateShort(testStatus.personality.date)}</span>` :
                    `<span class="test-no-data">미실시</span>`
                }
            </td>
            <td class="text-center test-col">
                ${testStatus.relationship.date ? 
                    `<span class="test-date-short">${formatTestDateShort(testStatus.relationship.date)}</span>` :
                    `<span class="test-no-data">미실시</span>`
                }
            </td>
            <td class="text-center">
                <span class="status-badge ${statusClass[status]}" 
                      data-tooltip="${getStatusTooltip(status)}"
                      onmouseenter="showTooltip(this)"
                      onmouseleave="hideTooltip()"
                      style="cursor: help;">
                    ${statusText[status]}
                </span>
            </td>
            <td class="text-center actions">
                <button class="btn-action btn-view" onclick="showStudentDetailByIndex(${rowIndex})" 
                        title="학생 상세정보 보기">
                    <i class='bx bx-user-detail'></i>
                    <span>상세정보</span>
                </button>
                <button class="btn-action btn-edit" onclick="editStudent('${student.id}')" 
                        title="학생정보 수정">
                    <i class='bx bx-edit'></i>
                    <span>수정</span>
                </button>
                <button class="btn-action btn-delete" onclick="deleteStudent('${student.id}')" 
                        title="학생 삭제">
                    <i class='bx bx-trash'></i>
                    <span>삭제</span>
                </button>
            </td>
        </tr>
    `;
}

/**
 * 인덱스로 학생 상세 보기 (안전한 방법)
 */
function showStudentDetailByIndex(rowIndex) {
    const startIndex = (StudentManagement.currentPage - 1) * StudentManagement.itemsPerPage;
    const studentIndex = startIndex + rowIndex;
    const student = StudentManagement.filteredStudents[studentIndex];

    if (student) {
        showStudentDetail(student);
    }
}

/**
 * 학생 상세 정보 표시 - 새로운 5탭 구조 (t-students-detail.js에서 가져옴)
 */
async function showStudentDetail(student) {
    // t-students-detail.js 파일의 showStudentDetailFull 함수를 사용
    if (typeof window.showStudentDetailFull === 'function') {
        return window.showStudentDetailFull(student);
    } else {
        // 폴백: 간단한 모달로 학생 정보 표시
        alert(`${student.name} 학생의 상세 정보를 준비 중입니다. 잠시 후 다시 시도해주세요.`);
    }
}

/**
 * 검사 날짜 포맷
 */
function formatTestDate(dateString) {
    // 🔧 유효하지 않은 날짜 처리
    if (!dateString) {
        return '날짜 미상';
    }
    
    const date = new Date(dateString);
    
    // 🔧 유효한 날짜인지 확인
    if (isNaN(date.getTime())) {
        console.warn('유효하지 않은 날짜:', dateString);
        return '날짜 미상';
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
}

/**
 * 검사 날짜 포맷 (년도 제외) - Firebase Timestamp 지원
 */
function formatTestDateShort(dateString) {
    // 유효하지 않은 날짜 처리
    if (!dateString) {
        return '날짜 미상';
    }
    
    let date;
    
    // Firebase Timestamp 객체 처리
    if (dateString && typeof dateString === 'object' && dateString.toDate) {
        // Firebase Timestamp 객체 (toDate 메소드 있음)
        date = dateString.toDate();
    } else if (dateString && typeof dateString === 'object' && dateString.seconds) {
        // Firebase Timestamp 형태 {seconds: number, nanoseconds: number}
        date = new Date(dateString.seconds * 1000);
    } else {
        // 일반 문자열이나 Date 객체
        date = new Date(dateString);
    }
    
    // 유효한 날짜인지 확인
    if (isNaN(date.getTime())) {
        console.warn('유효하지 않은 날짜:', dateString, '타입:', typeof dateString);
        return '날짜 미상';
    }
    
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}.${day}`;
}

/**
 * 검사 상태 아이콘 반환
 */
function getTestStatusIcon(status) {
    switch(status) {
        case 'recent': return '✅';      // 3개월 이내
        case 'warning': return '⚠️';     // 3-6개월
        case 'overdue': return '❌';     // 6개월 이상
        default: return '❌';           // 미실시
    }
}

/**
 * 검사 상태 계산 - Firebase Timestamp 지원
 */
function calculateTestStatus(testDate) {
    if (!testDate) return 'no-test';

    let test;
    
    // Firebase Timestamp 객체 처리
    if (testDate && typeof testDate === 'object' && testDate.toDate) {
        // Firebase Timestamp 객체 (toDate 메소드 있음)
        test = testDate.toDate();
    } else if (testDate && typeof testDate === 'object' && testDate.seconds) {
        // Firebase Timestamp 형태 {seconds: number, nanoseconds: number}
        test = new Date(testDate.seconds * 1000);
    } else {
        // 일반 문자열이나 Date 객체
        test = new Date(testDate);
    }

    const now = new Date();
    const diffMonths = (now.getFullYear() - test.getFullYear()) * 12 + (now.getMonth() - test.getMonth());

    if (diffMonths < 3) return 'recent';        // 3개월 이내
    else if (diffMonths < 6) return 'warning';  // 3-6개월
    else return 'overdue';                      // 6개월 이상
}

/**
 * 학생 검사 완료 상태 조회 (실제 데이터 구조에 맞게 수정)
 */
async function getStudentTestStatus(student) {
    try {
        console.log('검사 상태 조회 중:', student.number, student.name);

        // SCT 검사 확인 (문자열 타입 우선 검색)
        const sctRef = collection(window.db, "sct_tests");
        let sctQ = query(
            sctRef,
            where("student.number", "==", student.number),
            where("student.school", "==", String(student.school)),
            where("student.grade", "==", String(student.grade)),
            where("student.class", "==", String(student.class))
        );
        let sctSnapshot = await getDocs(sctQ);

        let sctCompleted = false;
        let sctLatestDate = null;

        if (!sctSnapshot.empty) {
            console.log('SCT 검사 찾음 (문자열 검색):', sctSnapshot.size, '개');
            sctCompleted = true;
            let latestTest = null;
            sctSnapshot.forEach(doc => {
                const data = doc.data();
                console.log('SCT 데이터:', data);
                // date 필드 사용 (completedAt이 아님)
                if (!latestTest || new Date(data.date) > new Date(latestTest.date)) {
                    latestTest = data;
                }
            });
            sctLatestDate = latestTest ? latestTest.date : null;
        } else {
            console.log('SCT 검사 문자열 검색 실패, 숫자로 재시도');
            // 숫자 타입으로 재시도
            sctQ = query(
                sctRef,
                where("student.number", "==", student.number),
                where("student.school", "==", String(student.school)),
                where("student.grade", "==", parseInt(student.grade)),
                where("student.class", "==", parseInt(student.class))
            );
            sctSnapshot = await getDocs(sctQ);
            
            if (!sctSnapshot.empty) {
                console.log('SCT 검사 찾음 (숫자 검색):', sctSnapshot.size, '개');
                sctCompleted = true;
                let latestTest = null;
                sctSnapshot.forEach(doc => {
                    const data = doc.data();
                    console.log('SCT 데이터 (숫자 검색):', data);
                    if (!latestTest || new Date(data.date) > new Date(latestTest.date)) {
                        latestTest = data;
                    }
                });
                sctLatestDate = latestTest ? latestTest.date : null;
            } else {
                console.log('SCT 검사 없음 (문자열/숫자 검색 모두 실패)');
            }
        }

        // HTP 검사 확인 (문자열 타입 우선 검색)
        const htpRef = collection(window.db, "htp_tests");
        let htpQ = query(
            htpRef,
            where("studentInfo.number", "==", student.number),
            where("studentInfo.school", "==", String(student.school)),
            where("studentInfo.grade", "==", String(student.grade)),
            where("studentInfo.class", "==", String(student.class))
        );
        let htpSnapshot = await getDocs(htpQ);

        let htpCompleted = false;
        let htpLatestDate = null;

        console.log(`🎨 HTP 검사 조회 시작: ${student.number}번 ${student.name}`);
        console.log(`🔍 조회 조건:`, {
            number: student.number,
            school: String(student.school),
            grade: String(student.grade),
            class: String(student.class)
        });

        if (!htpSnapshot.empty) {
            console.log(`✅ HTP 검사 찾음: ${htpSnapshot.size}개`);
            htpCompleted = true;
            let latestTest = null;
            
            htpSnapshot.forEach(doc => {
                const data = doc.data();
                console.log(`📋 HTP 검사 데이터:`, {
                    id: doc.id,
                    date: data.date,
                    createdAt: data.createdAt,
                    completedAt: data.completedAt,
                    timestamp: data.timestamp,
                    studentInfo: data.studentInfo
                });
                
                // 다양한 날짜 필드 확인
                const testDate = data.date || data.createdAt || data.completedAt || data.timestamp;
                
                if (testDate) {
                    console.log(`📅 사용할 날짜: ${testDate}`);
                    if (!latestTest || new Date(testDate) > new Date(latestTest.date || latestTest.createdAt || latestTest.completedAt || latestTest.timestamp)) {
                        latestTest = { ...data, date: testDate };
                    }
                }
            });
            
            htpLatestDate = latestTest ? (latestTest.date || latestTest.createdAt || latestTest.completedAt || latestTest.timestamp) : null;
            console.log(`🏆 최종 HTP 날짜: ${htpLatestDate}`);
        } else {
            console.log(`❌ HTP 검사 없음 (${student.number}번 ${student.name})`);
            
            // 전체 HTP 데이터 확인을 위한 추가 로그
            const allHtpRef = collection(window.db, "htp_tests");
            const allHtpSnapshot = await getDocs(allHtpRef);
            console.log(`📊 전체 HTP 데이터 수: ${allHtpSnapshot.size}개`);
            
            // 첫 번째 HTP 데이터 구조 확인
            if (!allHtpSnapshot.empty) {
                const firstDoc = allHtpSnapshot.docs[0];
                const firstData = firstDoc.data();
                console.log(`🔬 첫 번째 HTP 데이터 구조:`, {
                    id: firstDoc.id,
                    studentInfo: firstData.studentInfo,
                    student: firstData.student,
                    keys: Object.keys(firstData)
                });
            }
            
            // 💡 대안 조회 시도: student 필드로 검색
            console.log(`🔄 대안 조회 시도: student 필드로 HTP 검사 재검색`);
            const htpQ2 = query(
                htpRef,
                where("student.number", "==", student.number),
                where("student.school", "==", student.school),
                where("student.grade", "==", student.grade),
                where("student.class", "==", student.class)
            );
            const htpSnapshot2 = await getDocs(htpQ2);
            
            if (!htpSnapshot2.empty) {
                console.log(`✅ 대안 조회로 HTP 검사 찾음: ${htpSnapshot2.size}개`);
                htpCompleted = true;
                let latestTest = null;
                
                htpSnapshot2.forEach(doc => {
                    const data = doc.data();
                    console.log(`📋 대안 HTP 검사 데이터:`, {
                        id: doc.id,
                        date: data.date,
                        createdAt: data.createdAt,
                        completedAt: data.completedAt,
                        timestamp: data.timestamp,
                        student: data.student
                    });
                    
                    const testDate = data.date || data.createdAt || data.completedAt || data.timestamp;
                    
                    if (testDate) {
                        console.log(`📅 대안 조회 사용할 날짜: ${testDate}`);
                        if (!latestTest || new Date(testDate) > new Date(latestTest.date || latestTest.createdAt || latestTest.completedAt || latestTest.timestamp)) {
                            latestTest = { ...data, date: testDate };
                        }
                    }
                });
                
                htpLatestDate = latestTest ? (latestTest.date || latestTest.createdAt || latestTest.completedAt || latestTest.timestamp) : null;
                console.log(`🏆 대안 조회 최종 HTP 날짜: ${htpLatestDate}`);
            } else {
                console.log(`❌ 대안 조회로도 HTP 검사 없음`);
            }
        }

        // 성격검사 확인 (다양한 필드명으로 검색)
        const personalityRef = collection(window.db, "personalityResults");
        const studentId = `${student.school}_${student.grade}_${student.class}_${student.number}`;
        
        // 1차: studentId로 검색
        let personalityQ = query(
            personalityRef,
            where("studentId", "==", studentId)
        );
        let personalitySnapshot = await getDocs(personalityQ);
        
        // 2차: studentNumber로 검색 (1차에서 결과가 없는 경우)
        if (personalitySnapshot.empty) {
            personalityQ = query(
                personalityRef,
                where("studentNumber", "==", student.number)
            );
            personalitySnapshot = await getDocs(personalityQ);
        }
        
        // 3차: 학생 정보로 검색 (2차에서도 결과가 없는 경우)
        if (personalitySnapshot.empty) {
            personalityQ = query(
                personalityRef,
                where("studentInfo.number", "==", student.number),
                where("studentInfo.school", "==", String(student.school)),
                where("studentInfo.grade", "==", String(student.grade)),
                where("studentInfo.class", "==", String(student.class))
            );
            personalitySnapshot = await getDocs(personalityQ);
        }
        
        let personalityCompleted = false;
        let personalityLatestDate = null;
        
        if (!personalitySnapshot.empty) {
            console.log('성격검사 찾음:', personalitySnapshot.size, '개');
            personalityCompleted = true;
            let latestTest = null;
            personalitySnapshot.forEach(doc => {
                const data = doc.data();
                console.log('성격검사 데이터:', data);
                const testDate = data.createdAt || data.date || data.timestamp || data.testDate;
                if (testDate && (!latestTest || new Date(testDate) > new Date(latestTest))) {
                    latestTest = testDate;
                }
            });
            personalityLatestDate = latestTest;
            console.log('성격검사 최신 날짜:', personalityLatestDate);
        } else {
            console.log('성격검사 결과 없음 - studentId:', studentId, 'studentNumber:', student.number);
        }

        // 교우관계검사 확인 (다양한 필드명으로 검색)
        const relationshipRef = collection(window.db, "relationshipResults");
        
        // 1차: studentId로 검색
        let relationshipQ = query(
            relationshipRef,
            where("studentId", "==", studentId)
        );
        let relationshipSnapshot = await getDocs(relationshipQ);
        
        // 2차: studentNumber로 검색 (1차에서 결과가 없는 경우)
        if (relationshipSnapshot.empty) {
            relationshipQ = query(
                relationshipRef,
                where("studentNumber", "==", student.number)
            );
            relationshipSnapshot = await getDocs(relationshipQ);
        }
        
        // 3차: 학생 정보로 검색 (2차에서도 결과가 없는 경우)
        if (relationshipSnapshot.empty) {
            relationshipQ = query(
                relationshipRef,
                where("school", "==", String(student.school)),
                where("grade", "==", String(student.grade)),
                where("class", "==", String(student.class)),
                where("studentNumber", "==", student.number)
            );
            relationshipSnapshot = await getDocs(relationshipQ);
        }
        
        let relationshipCompleted = false;
        let relationshipLatestDate = null;
        
        if (!relationshipSnapshot.empty) {
            console.log('교우관계검사 찾음:', relationshipSnapshot.size, '개');
            relationshipCompleted = true;
            let latestTest = null;
            relationshipSnapshot.forEach(doc => {
                const data = doc.data();
                console.log('교우관계검사 데이터:', data);
                
                // 날짜 필드 처리 (Firestore Timestamp 변환)
                let testDate;
                if (data.testDate) {
                    testDate = data.testDate.toDate ? data.testDate.toDate() : new Date(data.testDate);
                } else if (data.createdAt) {
                    testDate = new Date(data.createdAt);
                } else if (data.date) {
                    testDate = data.date.toDate ? data.date.toDate() : new Date(data.date);
                } else if (data.timestamp) {
                    testDate = new Date(data.timestamp);
                } else if (data.completedAt) {
                    testDate = data.completedAt.toDate ? data.completedAt.toDate() : new Date(data.completedAt);
                }
                
                if (testDate && (!latestTest || testDate > latestTest)) {
                    latestTest = testDate;
                }
            });
            relationshipLatestDate = latestTest;
            console.log('교우관계검사 최신 날짜:', relationshipLatestDate);
        } else {
            console.log('교우관계검사 결과 없음 - studentId:', studentId, 'studentNumber:', student.number);
        }

        const result = {
            sct: {
                completed: sctCompleted,
                date: sctLatestDate,
                status: sctLatestDate ? calculateTestStatus(sctLatestDate) : 'no-test'
            },
            htp: {
                completed: htpCompleted,
                date: htpLatestDate,
                status: htpLatestDate ? calculateTestStatus(htpLatestDate) : 'no-test'
            },
            personality: {
                completed: personalityCompleted,
                date: personalityLatestDate,
                status: personalityLatestDate ? calculateTestStatus(personalityLatestDate) : 'no-test'
            },
            relationship: {
                completed: relationshipCompleted,
                date: relationshipLatestDate,
                status: relationshipLatestDate ? calculateTestStatus(relationshipLatestDate) : 'no-test'
            }
        };

        console.log('검사 상태 결과:', result);
        return result;

    } catch (error) {
        console.error('검사 상태 조회 오류:', error);
        return { 
            sct: { completed: false, date: null, status: 'no-test' },
            htp: { completed: false, date: null, status: 'no-test' },
            personality: { completed: false, date: null, status: 'no-test' },
            relationship: { completed: false, date: null, status: 'no-test' }
        };
    }
}

/**
 * 학생 최근 감정 데이터 조회 - 수정된 버전
 */
async function getStudentRecentEmotion(student) {
    try {
        console.log('🔍 개별 학생 감정 조회:', student.name, student.number);
        
        const emotionsRef = collection(window.db, "emotions");
        
        // 🔧 수정: 숫자 타입으로 먼저 검색
        let q = query(
            emotionsRef,
            where("school", "==", student.school),
            where("grade", "==", parseInt(student.grade)),
            where("class", "==", parseInt(student.class))
        );

        let snapshot = await getDocs(q);
        let emotions = [];

        snapshot.forEach(doc => {
            const emotionData = doc.data();
            // studentNumber 또는 number 필드로 학생 매칭
            const studentNumber = emotionData.studentNumber || emotionData.number;
            
            if (studentNumber == student.number || String(studentNumber) === String(student.number)) {
                emotions.push({
                    id: doc.id,
                    ...emotionData
                });
            }
        });

        console.log('🔍 찾은 감정 기록 수 (숫자 검색):', emotions.length);
        
        // 숫자로 못 찾았으면 문자열로 다시 시도
        if (emotions.length === 0) {
            console.log('🔍 개별 감정 데이터 숫자 검색 실패, 문자열로 재시도');
            q = query(
                emotionsRef,
                where("school", "==", student.school),
                where("grade", "==", String(student.grade)),
                where("class", "==", String(student.class))
            );
            
            snapshot = await getDocs(q);
            emotions = [];
            
            snapshot.forEach(doc => {
                const emotionData = doc.data();
                const studentNumber = emotionData.studentNumber || emotionData.number;
                
                if (studentNumber == student.number || String(studentNumber) === String(student.number)) {
                    emotions.push({
                        id: doc.id,
                        ...emotionData
                    });
                }
            });
            
            console.log('🔍 찾은 감정 기록 수 (문자열 검색):', emotions.length);
        }

        // JavaScript로 날짜 기준 정렬
        emotions.sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return dateB - dateA; // 최신 날짜가 먼저 오도록
        });

        // 가장 최근 감정 가져오기
        const recent = emotions.length > 0 ? emotions[0] : null;

        return {
            recent: recent,
            lastDate: recent ? recent.date : null,
            totalCount: emotions.length
        };
    } catch (error) {
        console.error('학생 감정 데이터 조회 오류:', error);
        return { recent: null, lastDate: null, totalCount: 0 };
    }
}

/**
 * 학생 상태 평가 - 디버깅 개선 버전
 */
async function evaluateStudentStatus(student, emotionData) {
    console.log(`=== ${student.name} 학생 상태 평가 시작 ===`);

    // 최근 7일 이내 활동이 있는지 확인
    if (emotionData.lastDate) {
        const lastDate = new Date(emotionData.lastDate);
        const today = new Date();
        const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

        // 날짜 차이 표시 (음수 방지)
        const dayText = diffDays < 0 ? `${Math.abs(diffDays)}일 후` : 
                       diffDays === 0 ? '오늘' : 
                       diffDays === 1 ? '어제' : `${diffDays}일 전`;
        console.log(`마지막 활동: ${emotionData.lastDate}, ${dayText}`);

        if (diffDays <= 7) {
            // 일주일간 감정 기록 분석
            const weeklyEmotions = await getStudentWeeklyEmotions(student);
            console.log(`일주일간 감정 기록 수: ${weeklyEmotions.length}`);

            const attentionNeeded = analyzeStudentEmotionPattern(weeklyEmotions);
            console.log(`관심 필요 여부: ${attentionNeeded}`);

            const finalStatus = attentionNeeded ? 'attention' : 'active';
            console.log(`>>> ${student.name} 최종 상태: ${finalStatus} <<<`);
            return finalStatus;
        } else {
            console.log('7일 이상 비활성');
            console.log(`>>> ${student.name} 최종 상태: inactive <<<`);
            return 'inactive';
        }
    }

    console.log('감정 기록 없음');
    console.log(`>>> ${student.name} 최종 상태: inactive <<<`);
    return 'inactive';
}

/**
 * 학생 일주일간 감정 기록 조회 - 수정된 버전
 */
async function getStudentWeeklyEmotions(student) {
    try {
        // 일주일 전 날짜 계산
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const oneWeekAgoStr = oneWeekAgo.toISOString().split('T')[0];

        console.log(`일주일 전 날짜: ${oneWeekAgoStr}`);

        const emotionsRef = collection(window.db, "emotions");
        const q = query(
            emotionsRef,
            where("studentNumber", "==", student.number),
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
            // 날짜 필터 임시 제거하여 모든 데이터 확인
        );

        const snapshot = await getDocs(q);
        const allEmotions = [];

        snapshot.forEach(doc => {
            allEmotions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log(`전체 감정 기록: ${allEmotions.length}개`);

        // JavaScript에서 날짜 필터링
        const weeklyEmotions = allEmotions.filter(emotion => {
            const emotionDate = new Date(emotion.date);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);

            return emotionDate >= weekAgo;
        });

        console.log(`일주일간 감정 기록: ${weeklyEmotions.length}개`);
        console.log('감정 데이터:', weeklyEmotions);

        return weeklyEmotions;
    } catch (error) {
        console.error('일주일간 감정 기록 조회 오류:', error);
        return [];
    }
}

/**
 * 학생 상태를 위한 감정 패턴 분석
 */
function analyzeStudentEmotionPattern(emotions) {
    console.log('=== 학생 상태 감정 패턴 분석 시작 ===');

    // 부정적 감정 목록 - 새로운 감정 포함
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];

    // 부정적 감정만 필터링
    const negativeEmotionRecords = emotions.filter(emotion => {
        const cleanEmotion = emotion.emotion ? emotion.emotion.trim() : '';
        const isNegative = negativeEmotions.includes(cleanEmotion);
        console.log(`감정 "${cleanEmotion}" -> 부정적? ${isNegative}`);
        return isNegative;
    });

    console.log(`부정적 감정 기록: ${negativeEmotionRecords.length}개`);

    // 부정적 감정이 없으면 관심 필요 없음
    if (negativeEmotionRecords.length === 0) {
        console.log('부정적 감정 없음 - 관심 불필요');
        return false;
    }

    // 날짜별로 감정 기록 그룹화
    const emotionsByDate = {};

    negativeEmotionRecords.forEach(emotion => {
        const date = emotion.date;
        if (!emotionsByDate[date]) {
            emotionsByDate[date] = [];
        }
        emotionsByDate[date].push(emotion);
    });

    console.log('날짜별 부정적 감정:', emotionsByDate);

    // 기준 1: 강도 5로 1일 이상 기록한 경우
    let intensity5Days = 0;

    // 기준 2: 강도 4 이상으로 2일 이상 기록한 경우  
    let intensity4PlusDays = 0;

    Object.keys(emotionsByDate).forEach(date => {
        const dayEmotions = emotionsByDate[date];

        // 해당 날짜에 강도 5 감정이 있는지 확인
        const hasIntensity5 = dayEmotions.some(emotion => emotion.intensity === 5);
        if (hasIntensity5) {
            intensity5Days++;
            console.log(`${date}: 강도 5 감정 발견`);
        }

        // 위험신호 체크 (부정감정 + 강도 5)
        const negativeEmotions = ['슬퍼', '화가 나', '짜증나', '걱정돼'];
        const hasRiskSignal = dayEmotions.some(emotion => 
            negativeEmotions.includes(emotion.emotion) && emotion.intensity === 5);
        if (hasRiskSignal) {
            intensity4PlusDays++;
            console.log(`${date}: 위험신호 감정 발견`);
        }
    });

    // 관심 필요 기준 확인
    const needsAttention = (intensity5Days >= 1) || (intensity4PlusDays >= 2);

    console.log(`최종 분석: 강도5 ${intensity5Days}일, 강도4+ ${intensity4PlusDays}일`);
    console.log(`관심 필요: ${needsAttention}`);
    console.log('=== 학생 상태 감정 패턴 분석 끝 ===');

    return needsAttention;
}



/**
 * 학생 정보 수정
 */
async function editStudent(studentId) {
    const student = StudentManagement.students.find(s => s.id === studentId);
    if (!student) return;

    // 🔧 완전히 새로운 접근: 간단하고 확실한 모달 생성
    const modal = document.createElement('div');
    modal.id = 'student-edit-modal-' + Date.now(); // 유니크 ID
    
    // 🚀 현재 스크롤 위치를 고려한 절대 위치 설정
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const currentScrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    console.log('현재 스크롤 위치:', { currentScrollTop, currentScrollLeft, viewportWidth, viewportHeight });
    
    // position: absolute로 현재 뷰포트 위치에 모달 배치
    modal.style.cssText = `
        position: absolute !important;
        top: ${currentScrollTop}px !important;
        left: ${currentScrollLeft}px !important;
        width: ${viewportWidth}px !important;
        height: ${viewportHeight}px !important;
        background: rgba(0, 0, 0, 0.6) !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        z-index: 9999999 !important;
        padding: 20px !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        border: none !important;
        outline: none !important;
    `;
    
    modal.innerHTML = `
        <div style="
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            max-width: 500px;
            width: 100%;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
        ">
            <div style="
                padding: 15px 20px;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <h3 style="margin: 0; font-size: 1.1rem;">학생 정보 수정</h3>
                <button onclick="closeStudentEditModal('${modal.id}')" style="
                    background: #f5f5f5;
                    border: none;
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                ">
                    <i class='bx bx-x' style="font-size: 1.2rem;"></i>
                </button>
            </div>
            <div style="padding: 20px;">
                <form onsubmit="handleEditStudent(event, '${studentId}')">
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; font-weight: 500;">학교 ${!window.TeacherDashboard?.isAdminMode ? '<span style="color: #999; font-size: 0.9rem;">(관리자만 수정 가능)</span>' : ''}</label>
                        <input type="text" name="school" value="${student.school}" ${!window.TeacherDashboard?.isAdminMode ? 'readonly' : ''} style="
                            width: 100%;
                            padding: 8px 12px;
                            border: 1px solid #ddd;
                            border-radius: 4px;
                            box-sizing: border-box;
                        ">
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                        <div>
                            <label style="display: block; margin-bottom: 5px; font-weight: 500;">학년 ${!window.TeacherDashboard?.isAdminMode ? '<span style="color: #999; font-size: 0.9rem;">(관리자만 수정 가능)</span>' : ''}</label>
                            <select name="grade" ${!window.TeacherDashboard?.isAdminMode ? 'disabled' : ''} style="
                                width: 100%;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                            ">
                                <option value="3" ${student.grade === '3' ? 'selected' : ''}>3학년</option>
                                <option value="4" ${student.grade === '4' ? 'selected' : ''}>4학년</option>
                                <option value="5" ${student.grade === '5' ? 'selected' : ''}>5학년</option>
                                <option value="6" ${student.grade === '6' ? 'selected' : ''}>6학년</option>
                            </select>
                        </div>
                        <div>
                            <label style="display: block; margin-bottom: 5px; font-weight: 500;">반 ${!window.TeacherDashboard?.isAdminMode ? '<span style="color: #999; font-size: 0.9rem;">(관리자만 수정 가능)</span>' : ''}</label>
                            <input type="number" name="class" value="${student.class}" min="1" max="20" ${!window.TeacherDashboard?.isAdminMode ? 'readonly' : ''} style="
                                width: 100%;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                            ">
                        </div>
                    </div>
                    <!-- 번호, 성별, 이름 순서로 배치 -->
                    <div style="display: grid; grid-template-columns: 70px 70px 1fr; gap: 15px; margin-bottom: 15px;">
                        <!-- 첫 번째: 번호 -->
                        <div>
                            <label style="display: block; margin-bottom: 5px; font-weight: 500;">번호 <span style="color: red;">*</span></label>
                            <input type="number" name="number" value="${student.number}" min="1" max="50" required style="
                                width: 100%;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                            ">
                        </div>
                        <!-- 두 번째: 성별 -->
                        <div>
                            <label style="display: block; margin-bottom: 5px; font-weight: 500;">성별 <span style="color: red;">*</span></label>
                            <select name="gender" required style="
                                width: 100%;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                                background: white;
                            ">
                                <option value="">선택</option>
                                <option value="남" ${student.gender === '남' ? 'selected' : ''}>남</option>
                                <option value="여" ${student.gender === '여' ? 'selected' : ''}>여</option>
                            </select>
                        </div>
                        <!-- 세 번째: 이름 -->
                        <div>
                            <label style="display: block; margin-bottom: 5px; font-weight: 500;">이름 <span style="color: red;">*</span></label>
                            <input type="text" name="name" value="${student.name}" required style="
                                width: 100%;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                            ">
                        </div>
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 5px; font-weight: 500;">비밀번호 초기화</label>
                        <div style="display: flex; gap: 8px; margin-bottom: 5px;">
                            <input type="password" name="newPassword" id="new-password-${studentId}" 
                                   placeholder="새 비밀번호 (변경하지 않으려면 비워두세요)" style="
                                flex: 1;
                                padding: 8px 12px;
                                border: 1px solid #ddd;
                                border-radius: 4px;
                                box-sizing: border-box;
                            ">
                            <button type="button" onclick="generateRandomPasswordForEdit('${studentId}')" style="
                                background: #4caf50;
                                color: white;
                                border: none;
                                padding: 8px 12px;
                                border-radius: 4px;
                                cursor: pointer;
                                white-space: nowrap;
                            ">
                                자동 생성 & 복사
                            </button>
                        </div>
                        <small style="color: #666; font-size: 0.9rem;">비밀번호를 변경하려면 새 비밀번호를 입력하세요.</small>
                    </div>
                    <div style="display: flex; gap: 10px; justify-content: flex-end;">
                        <button type="submit" style="
                            background: #2196f3;
                            color: white;
                            border: none;
                            padding: 8px 16px;
                            border-radius: 4px;
                            cursor: pointer;
                        ">수정</button>
                        <button type="button" onclick="closeStudentEditModal('${modal.id}')" style="
                            background: #6c757d;
                            color: white;
                            border: none;
                            padding: 8px 16px;
                            border-radius: 4px;
                            cursor: pointer;
                        ">취소</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    // body와 html 스크롤 모두 방지
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // 🚀 모달을 최상위 요소에 추가 (body나 html 중 가장 적절한 곳)
    // 여러 방법으로 시도하여 확실히 최상위에 위치시키기
    try {
        // 1차 시도: body에 추가
        document.body.appendChild(modal);
        
        // 2차 시도: 혹시 다른 모달이나 오버레이가 있다면 그 위에
        modal.style.zIndex = '99999999';
        
        // 3차 시도: 현재 활성 요소 확인 및 강제 포커스
        const activeElement = document.activeElement;
        console.log('현재 활성 요소:', activeElement?.tagName, activeElement?.className);
        
    } catch (error) {
        console.error('모달 추가 오류:', error);
        // 대안: document.documentElement에 추가
        document.documentElement.appendChild(modal);
    }
    
    // 🚀 현재 뷰포트 위치에서 모달이 정확히 중앙에 있는지 재확인
    setTimeout(() => {
        // 최신 스크롤 위치 가져오기 (사용자가 스크롤했을 수도 있음)
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
        
        // 뷰포트 크기
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // 모달 스타일 다시 강제 적용 (절대 위치로)
        modal.style.cssText = `
            position: absolute !important;
            top: ${scrollTop}px !important;
            left: ${scrollLeft}px !important;
            width: ${viewportWidth}px !important;
            height: ${viewportHeight}px !important;
            background: rgba(0, 0, 0, 0.6) !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            z-index: 9999999 !important;
            padding: 20px !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            border: none !important;
            outline: none !important;
            transform: translateZ(0) !important;
        `;
        
                 // 모달이 확실히 보이도록 강제 포커스
         modal.focus();
         
         // 🔥 현재 뷰포트 중앙에 모달을 정확히 배치
         const modalRect = modal.getBoundingClientRect();
         console.log('모달 현재 위치:', modalRect);
         
         // position: fixed가 제대로 작동하지 않는 경우를 대비해 강제로 위치 조정
         if (modalRect.top !== 0 || modalRect.left !== 0) {
             console.warn('position: fixed가 예상대로 작동하지 않음, 강제 조정');
             
             // 브라우저 호환성을 위해 여러 방법으로 시도
             const newStyle = `
                 position: fixed !important;
                 top: 0px !important;
                 left: 0px !important;
                 right: 0px !important;
                 bottom: 0px !important;
                 width: 100vw !important;
                 height: 100vh !important;
                 background: rgba(0, 0, 0, 0.6) !important;
                 display: flex !important;
                 justify-content: center !important;
                 align-items: center !important;
                 z-index: 99999999 !important;
                 padding: 20px !important;
                 box-sizing: border-box !important;
                 margin: 0px !important;
                 border: none !important;
                 outline: none !important;
                 transform: translateZ(0) !important;
                 -webkit-transform: translateZ(0) !important;
                 will-change: transform !important;
             `;
             
             modal.style.cssText = newStyle;
             
             // 추가 검증
             setTimeout(() => {
                 const finalRect = modal.getBoundingClientRect();
                 console.log('최종 모달 위치:', finalRect);
             }, 50);
         }
         
         console.log('모달 위치 강제 설정 완료:', {
             scrollTop, scrollLeft, viewportWidth, viewportHeight,
             modalVisible: isModalVisible,
             modalRect: modalRect,
             modalStyle: modal.style.cssText
         });
    }, 10);
    
    // 스크롤 이벤트 리스너: 모달이 현재 뷰포트를 따라 움직이도록
    const updateModalPosition = () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        modal.style.top = `${scrollTop}px`;
        modal.style.left = `${scrollLeft}px`;
        modal.style.width = `${viewportWidth}px`;
        modal.style.height = `${viewportHeight}px`;
    };
    
    // 이벤트 리스너를 모달 객체에 저장해서 나중에 정리할 수 있도록
    modal._scrollListener = updateModalPosition;
    modal._resizeListener = updateModalPosition;
    
    window.addEventListener('scroll', updateModalPosition, { passive: true });
    window.addEventListener('resize', updateModalPosition, { passive: true });
    
    // 클릭으로 닫기 (배경 클릭)
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeStudentEditModal(modal.id);
        }
    });
}

/**
 * 학생 정보 수정 처리 (🔧 개선: 자동 데이터 연결 업데이트)
 */
async function handleEditStudent(event, studentId) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);
    const newPassword = formData.get('newPassword');

    try {
        const newNumber = parseInt(formData.get('number'));
        const currentStudent = StudentManagement.students.find(s => s.id === studentId);
        
        // 📝 번호 중복 검사 (같은 학급 내에서)
        if (newNumber !== currentStudent.number) {
            const duplicateStudent = StudentManagement.students.find(s => 
                s.id !== studentId && 
                s.number === newNumber && 
                s.school === currentStudent.school &&
                String(s.grade) === String(currentStudent.grade) &&
                String(s.class) === String(currentStudent.class)
            );
            
            if (duplicateStudent) {
                alert(`같은 학급에 ${newNumber}번이 이미 있습니다. (학생: ${duplicateStudent.name})\n다른 번호를 선택해주세요.`);
                return;
            }
        }
        
        // 기존 데이터 저장 (관련 데이터 업데이트용)
        const oldData = {
            id: studentId,
            school: currentStudent.school,
            grade: currentStudent.grade,
            class: currentStudent.class,
            number: currentStudent.number,
            name: currentStudent.name
        };
        
        const studentRef = doc(window.db, "students", studentId);
        const updateData = {
            name: formData.get('name'),
            number: newNumber,
            gender: formData.get('gender')
        };

        // 🔒 관리자만 학교/학년/반 정보 수정 가능
        let schoolChanged = false, gradeChanged = false, classChanged = false, nameChanged = false, numberChanged = false;
        
        if (window.TeacherDashboard?.isAdminMode) {
            const newSchool = formData.get('school');
            const newGrade = formData.get('grade');
            const newClass = formData.get('class');
            
            // 변경 사항 확인
            schoolChanged = newSchool && newSchool !== currentStudent.school;
            gradeChanged = newGrade && newGrade != currentStudent.grade;
            classChanged = newClass && newClass != currentStudent.class;
            
            if (newSchool) updateData.school = newSchool;
            if (newGrade) {
                // 일관성을 위해 항상 문자열로 저장
                updateData.grade = String(newGrade);
            }
            if (newClass) {
                // 일관성을 위해 항상 문자열로 저장
                updateData.class = String(newClass);
            }
            
            console.log('관리자: 학생 학급 정보 업데이트 포함 (기존 타입 유지)');
        } else {
            console.log('일반 교사: 학생 이름과 번호만 수정 가능');
        }
        
        // 이름과 번호 변경 확인
        nameChanged = updateData.name !== currentStudent.name;
        numberChanged = updateData.number !== currentStudent.number;

        // 비밀번호가 입력된 경우에만 업데이트
        if (newPassword && newPassword.trim() !== '') {
            updateData.password = newPassword.trim();
        }

        // 학생 정보 업데이트
        await updateDoc(studentRef, updateData);

        // 🔗 관련 데이터 자동 업데이트 (학교/학년/반/번호/이름이 변경된 경우)
        if (schoolChanged || gradeChanged || classChanged || numberChanged || nameChanged) {
            try {
                console.log('🔗 학생 정보 변경 감지, 관련 데이터 자동 업데이트 시작');
                console.log('변경 사항:', {
                    schoolChanged, gradeChanged, classChanged, numberChanged, nameChanged
                });
                
                // updateStudentRelatedData 함수가 존재하는지 확인
                if (typeof window.updateStudentRelatedData === 'function') {
                    const newData = {
                        id: studentId,
                        school: updateData.school || oldData.school,
                        grade: updateData.grade || oldData.grade,
                        class: updateData.class || oldData.class,
                        number: updateData.number || oldData.number,
                        name: updateData.name || oldData.name
                    };
                    
                    await window.updateStudentRelatedData(oldData, newData);
                    console.log('✅ 관련 데이터 자동 업데이트 완료');
                } else {
                    console.warn('⚠️ updateStudentRelatedData 함수를 찾을 수 없음');
                }
            } catch (relatedDataError) {
                console.error('관련 데이터 업데이트 오류:', relatedDataError);
                // 학생 정보는 업데이트되었지만 관련 데이터 업데이트 실패
                alert(`학생 정보는 수정되었지만, 기존 데이터 연결 업데이트 중 오류가 발생했습니다.\n\n관리자에게 데이터 재연결을 요청해주세요.\n\n오류: ${relatedDataError.message}`);
                
                // 새로운 모달 닫기 방식
                const modal = form.closest('[id^="student-edit-modal-"]');
                if (modal) {
                    closeStudentEditModal(modal.id);
                }
                
                renderStudentsTab();
                return;
            }
        }

        // 성공 메시지
        let successMessage = '학생 정보가 수정되었습니다.';
        if (newPassword && newPassword.trim() !== '') {
            successMessage = '학생 정보와 비밀번호가 수정되었습니다.';
        }
        if (schoolChanged || gradeChanged || classChanged || numberChanged || nameChanged) {
            successMessage += '\n관련된 기존 데이터도 함께 업데이트되었습니다.';
        }
        
        alert(successMessage);

        // 새로운 모달 닫기 방식
        const modal = form.closest('[id^="student-edit-modal-"]');
        if (modal) {
            closeStudentEditModal(modal.id);
        }
        
        renderStudentsTab();

    } catch (error) {
        console.error('학생 수정 오류:', error);
        alert('학생 정보 수정 중 오류가 발생했습니다.');
    }
}

/**
 * 학생 삭제
 */
async function deleteStudent(studentId) {
    if (!confirm('정말로 이 학생을 삭제하시겠습니까?\n관련된 모든 데이터가 함께 삭제됩니다.')) {
        return;
    }

    try {
        // 먼저 학생 정보 가져오기
        const studentDocRef = doc(window.db, "students", studentId);
        const studentDoc = await getDoc(studentDocRef);
        
        if (!studentDoc.exists()) {
            alert('학생 정보를 찾을 수 없습니다.');
            return;
        }
        
        const studentData = studentDoc.data();
        const studentNumber = studentData.number;
        const studentSchool = studentData.school;
        const studentGrade = studentData.grade;
        const studentClass = studentData.class;
        const studentName = studentData.name;
        
        console.log(`🗑️ 학생 삭제 시작: ${studentName} (${studentSchool} ${studentGrade}학년 ${studentClass}반 ${studentNumber}번)`);
        
        let deletedCounts = {
            sctTests: 0,
            htpTests: 0,
            emotions: 0,
            worryPosts: 0
        };

        // 1. SCT 검사 결과 삭제
        try {
            const sctTestsRef = collection(window.db, "sct_tests");
            
            // 문자열로 먼저 검색
            let sctQuery = query(sctTestsRef,
                where("student.school", "==", studentSchool),
                where("student.grade", "==", String(studentGrade)),
                where("student.class", "==", String(studentClass)),
                where("student.number", "==", studentNumber)
            );
            let sctSnapshot = await getDocs(sctQuery);
            
            for (const sctDoc of sctSnapshot.docs) {
                await deleteDoc(sctDoc.ref);
                deletedCounts.sctTests++;
            }
            
            // 숫자로도 검색 (혼재된 데이터 타입 처리)
            sctQuery = query(sctTestsRef,
                where("student.school", "==", studentSchool),
                where("student.grade", "==", parseInt(studentGrade)),
                where("student.class", "==", parseInt(studentClass)),
                where("student.number", "==", studentNumber)
            );
            const sctSnapshot2 = await getDocs(sctQuery);
            
            for (const sctDoc of sctSnapshot2.docs) {
                await deleteDoc(sctDoc.ref);
                deletedCounts.sctTests++;
            }
            
            console.log(`  📝 SCT 검사 결과 ${deletedCounts.sctTests}개 삭제`);
        } catch (error) {
            console.warn(`SCT 검사 결과 삭제 중 오류:`, error);
        }

        // 2. HTP 검사 결과 삭제
        try {
            const htpTestsRef = collection(window.db, "htp_tests");
            
            // 문자열로 먼저 검색
            let htpQuery = query(htpTestsRef,
                where("studentInfo.school", "==", studentSchool),
                where("studentInfo.grade", "==", String(studentGrade)),
                where("studentInfo.class", "==", String(studentClass)),
                where("studentInfo.number", "==", studentNumber)
            );
            let htpSnapshot = await getDocs(htpQuery);
            
            for (const htpDoc of htpSnapshot.docs) {
                await deleteDoc(htpDoc.ref);
                deletedCounts.htpTests++;
            }
            
            // 숫자로도 검색 (혼재된 데이터 타입 처리)
            htpQuery = query(htpTestsRef,
                where("studentInfo.school", "==", studentSchool),
                where("studentInfo.grade", "==", parseInt(studentGrade)),
                where("studentInfo.class", "==", parseInt(studentClass)),
                where("studentInfo.number", "==", studentNumber)
            );
            const htpSnapshot2 = await getDocs(htpQuery);
            
            for (const htpDoc of htpSnapshot2.docs) {
                await deleteDoc(htpDoc.ref);
                deletedCounts.htpTests++;
            }
            
            console.log(`  🎨 HTP 검사 결과 ${deletedCounts.htpTests}개 삭제`);
        } catch (error) {
            console.warn(`HTP 검사 결과 삭제 중 오류:`, error);
        }

        // 3. 감정 기록 삭제
        try {
            const emotionsRef = collection(window.db, "emotions");
            
            // 숫자로 먼저 검색
            let emotionsQuery = query(emotionsRef,
                where("school", "==", studentSchool),
                where("grade", "==", parseInt(studentGrade)),
                where("class", "==", parseInt(studentClass)),
                where("studentNumber", "==", studentNumber)
            );
            let emotionsSnapshot = await getDocs(emotionsQuery);
            
            for (const emotionDoc of emotionsSnapshot.docs) {
                await deleteDoc(emotionDoc.ref);
                deletedCounts.emotions++;
            }
            
            // 문자열로도 검색 (혼재된 데이터 타입 처리)
            emotionsQuery = query(emotionsRef,
                where("school", "==", studentSchool),
                where("grade", "==", String(studentGrade)),
                where("class", "==", String(studentClass)),
                where("studentNumber", "==", studentNumber)
            );
            const emotionsSnapshot2 = await getDocs(emotionsQuery);
            
            for (const emotionDoc of emotionsSnapshot2.docs) {
                await deleteDoc(emotionDoc.ref);
                deletedCounts.emotions++;
            }
            
            console.log(`  😊 감정 기록 ${deletedCounts.emotions}개 삭제`);
        } catch (error) {
            console.warn(`감정 기록 삭제 중 오류:`, error);
        }

        // 4. 고민 게시글 삭제
        try {
            const worryPostsRef = collection(window.db, "worryPosts");
            
            // 숫자로 먼저 검색
            let worryQuery = query(worryPostsRef,
                where("school", "==", studentSchool),
                where("grade", "==", parseInt(studentGrade)),
                where("class", "==", parseInt(studentClass)),
                where("studentNumber", "==", studentNumber)
            );
            let worrySnapshot = await getDocs(worryQuery);
            
            for (const worryDoc of worrySnapshot.docs) {
                await deleteDoc(worryDoc.ref);
                deletedCounts.worryPosts++;
            }
            
            // 문자열로도 검색 (혼재된 데이터 타입 처리)
            worryQuery = query(worryPostsRef,
                where("school", "==", studentSchool),
                where("grade", "==", String(studentGrade)),
                where("class", "==", String(studentClass)),
                where("studentNumber", "==", studentNumber)
            );
            const worrySnapshot2 = await getDocs(worryQuery);
            
            for (const worryDoc of worrySnapshot2.docs) {
                await deleteDoc(worryDoc.ref);
                deletedCounts.worryPosts++;
            }
            
            console.log(`  💭 고민 게시글 ${deletedCounts.worryPosts}개 삭제`);
        } catch (error) {
            console.warn(`고민 게시글 삭제 중 오류:`, error);
        }

        // 5. 마지막으로 학생 문서 삭제
        await deleteDoc(studentDocRef);
        
        const totalDeleted = deletedCounts.sctTests + deletedCounts.htpTests + deletedCounts.emotions + deletedCounts.worryPosts;
        
        console.log(`✅ ${studentName} 학생 삭제 완료 - SCT: ${deletedCounts.sctTests}, HTP: ${deletedCounts.htpTests}, 감정: ${deletedCounts.emotions}, 고민: ${deletedCounts.worryPosts}`);
        
        alert(`학생이 삭제되었습니다.\n삭제된 관련 데이터: ${totalDeleted}개`);
        renderStudentsTab();

    } catch (error) {
        console.error('학생 삭제 오류:', error);
        alert('학생 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 통계 미리 계산하는 함수
 */
async function calculateStudentStats() {
    let activeCount = 0;
    let attentionCount = 0;
    let inactiveCount = 0;

    try {
        // 배치로 감정 데이터 로드 (훨씬 빠름)
        const emotionData = await getBatchStudentEmotions(StudentManagement.students);

        // 각 학생 상태 평가
        for (const student of StudentManagement.students) {
            const studentEmotionData = emotionData[student.id] || { recent: null, lastDate: null, totalCount: 0 };
            
            // 간소화된 상태 평가
            let status = 'inactive';
            if (studentEmotionData.recent) {
                const recentDate = new Date(studentEmotionData.lastDate);
                const daysDiff = (new Date() - recentDate) / (1000 * 60 * 60 * 24);
                if (daysDiff <= 7) {
                    status = studentEmotionData.recent.intensity < 3 ? 'attention' : 'active';
                }
            }

            // 상태별 카운트
            switch(status) {
                case 'active':
                    activeCount++;
                    break;
                case 'attention':
                    attentionCount++;
                    break;
                case 'inactive':
                    inactiveCount++;
                    break;
            }
        }
    } catch (error) {
        console.error('통계 계산 오류:', error);
        // 오류 시 모든 학생을 미활동으로 분류
        inactiveCount = StudentManagement.students.length;
    }

    return {
        active: activeCount,
        attention: attentionCount,
        inactive: inactiveCount
    };
}

// =======================
// 유틸리티 함수들
// =======================

/**
 * 학생 검색 처리
 */
function handleStudentSearch(event) {
    StudentManagement.searchKeyword = event.target.value.toLowerCase();
    filterAndDisplayStudents();
}

/**
 * 정렬 변경 처리 (최적화 버전 사용)
 */
function handleSortChange() {
    StudentManagement.sortBy = document.getElementById('sort-by').value;
    setTimeout(() => displayStudentListOptimized(), 50);
}

/**
 * 정렬 순서 토글
 */
function toggleSortOrder() {
    StudentManagement.sortOrder = StudentManagement.sortOrder === 'asc' ? 'desc' : 'asc';

    // 정렬 버튼 아이콘 업데이트
    const sortButton = document.querySelector('.btn.btn-icon i');
    if (sortButton) {
        if (StudentManagement.sortOrder === 'asc') {
            sortButton.className = 'bx bx-sort-up';
        } else {
            sortButton.className = 'bx bx-sort-down';
        }
    }

    setTimeout(() => displayStudentListOptimized(), 50);
}

/**
 * 학생 목록 필터링 (최적화 버전 사용)
 */
function filterAndDisplayStudents() {
    const keyword = StudentManagement.searchKeyword;

    if (keyword) {
        StudentManagement.filteredStudents = StudentManagement.students.filter(student => 
            student.name.toLowerCase().includes(keyword) ||
            student.number.toString().includes(keyword)
        );
    } else {
        StudentManagement.filteredStudents = [...StudentManagement.students];
    }

    StudentManagement.currentPage = 1;
    // 최적화된 버전 사용
    setTimeout(() => displayStudentListOptimized(), 50);
}

/**
 * 학생 목록 정렬
 */
function sortStudents() {
    const { sortBy, sortOrder } = StudentManagement;

    StudentManagement.filteredStudents.sort((a, b) => {
        let compareValue = 0;

        switch (sortBy) {
            case 'number':
                compareValue = parseInt(a.number) - parseInt(b.number);
                break;
            case 'name':
            // 한국어 이름 정렬 (가나다 순)
            compareValue = a.name.localeCompare(b.name, 'ko-KR', { 
                numeric: true, 
                sensitivity: 'base' 
            });
            break;
            case 'lastActivity':
                // 최근 활동일 기준 정렬
                const aLastActivity = a.emotionData?.lastDate || '1900-01-01';
                const bLastActivity = b.emotionData?.lastDate || '1900-01-01';
                compareValue = new Date(aLastActivity) - new Date(bLastActivity);
                break;
            case 'emotionCount':
                // 감정 기록 수 기준 정렬
                const aEmotionCount = a.emotionData?.totalCount || 0;
                const bEmotionCount = b.emotionData?.totalCount || 0;
                compareValue = aEmotionCount - bEmotionCount;
                break;
        }

        return sortOrder === 'asc' ? compareValue : -compareValue;
    });
}

/**
 * 페이지네이션 업데이트
 */
function updatePagination() {
    const totalPages = Math.ceil(
        StudentManagement.filteredStudents.length / StudentManagement.itemsPerPage
    );
    const currentPage = StudentManagement.currentPage;

    const paginationEl = document.getElementById('student-pagination');
    if (!paginationEl) return;

    let html = '';

    // 이전 버튼
    html += `
        <button class="page-btn" onclick="goToPage(${currentPage - 1})" 
                ${currentPage === 1 ? 'disabled' : ''}>
            <i class='bx bx-chevron-left'></i>
        </button>
    `;

    // 페이지 번호
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `
                <button class="page-btn ${i === currentPage ? 'active' : ''}" 
                        onclick="goToPage(${i})">
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += '<span class="page-dots">...</span>';
        }
    }

    // 다음 버튼
    html += `
        <button class="page-btn" onclick="goToPage(${currentPage + 1})" 
                ${currentPage === totalPages ? 'disabled' : ''}>
            <i class='bx bx-chevron-right'></i>
        </button>
    `;

    paginationEl.innerHTML = html;
}

/**
 * 페이지 이동
 */
function goToPage(page) {
    const totalPages = Math.ceil(
        StudentManagement.filteredStudents.length / StudentManagement.itemsPerPage
    );

    if (page < 1 || page > totalPages) return;

    StudentManagement.currentPage = page;
    displayStudentList();
}

/**
 * 날짜 상대 표시 (수정된 버전 - 음수 방지, Firebase Timestamp 지원)
 */
function formatDateRelative(dateString) {
    let date;
    
    // Firebase Timestamp 객체 처리
    if (dateString && typeof dateString === 'object' && dateString.toDate) {
        // Firebase Timestamp 객체 (toDate 메소드 있음)
        date = dateString.toDate();
    } else if (dateString && typeof dateString === 'object' && dateString.seconds) {
        // Firebase Timestamp 형태 {seconds: number, nanoseconds: number}
        date = new Date(dateString.seconds * 1000);
    } else if (typeof dateString === 'string') {
        // 문자열 날짜 처리
        if (dateString.includes('T')) {
            // ISO 형식인 경우 그대로 파싱
            date = new Date(dateString);
        } else {
            // YYYY-MM-DD 형식인 경우 한국 시간으로 명시적 파싱
            const [year, month, day] = dateString.split('-').map(Number);
            date = new Date(year, month - 1, day); // 로컬 시간으로 생성
        }
    } else {
        // 일반 Date 객체
        date = new Date(dateString);
    }
    
    // 현재 날짜도 로컬 시간 기준으로 계산
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const diffDays = Math.floor((today - compareDate) / (1000 * 60 * 60 * 24));

    // 미래 날짜인 경우 (음수) 처리
    if (diffDays < 0) {
        const futureDays = Math.abs(diffDays);
        if (futureDays === 1) return '내일';
        if (futureDays < 7) return `${futureDays}일 후`;
        if (futureDays < 30) return `${Math.floor(futureDays / 7)}주 후`;
        return `${Math.floor(futureDays / 30)}개월 후`;
    }

    if (diffDays === 0) return '오늘';
    if (diffDays === 1) return '어제';
    if (diffDays < 7) return `${diffDays}일 전`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}주 전`;
    return `${Math.floor(diffDays / 30)}개월 전`;
}

/**
 * 랜덤 비밀번호 생성
 */
async function generateRandomPassword() {
    const chars = '0123456789';
    let password = '';
    for (let i = 0; i < 6; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const passwordInput = document.querySelector('input[name="password"]');
    if (passwordInput) {
        passwordInput.value = password;
    }

    // 클립보드에 자동 복사
    try {
        await navigator.clipboard.writeText(password);

        // 성공 메시지를 버튼에 잠깐 표시 (버튼을 직접 찾기)
        const generateBtn = document.querySelector('button[onclick="generateRandomPassword()"]');
        if (generateBtn) {
            const originalText = generateBtn.innerHTML;

            generateBtn.innerHTML = '<i class="bx bx-check" style="font-size: 0.9rem !important;"></i> 복사됨!';
            generateBtn.style.background = '#4caf50 !important';

            setTimeout(() => {
                generateBtn.innerHTML = originalText;
                generateBtn.style.background = '#667eea !important';
            }, 2000);
        }

        console.log(`비밀번호 생성 및 복사 완료: ${password}`);

    } catch (error) {
        console.error('클립보드 복사 실패:', error);
        alert(`클립보드 복사에 실패했습니다.\n\n생성된 비밀번호: ${password}\n\n이 비밀번호를 수동으로 복사하여 학생에게 전달해주세요.`);
    }
}

/**
 * 수정 모달용 랜덤 비밀번호 생성
 */
async function generateRandomPasswordForEdit(studentId) {
    const chars = '0123456789';
    let password = '';
    for (let i = 0; i < 6; i++) {  // 6자리로 변경
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const passwordInput = document.getElementById(`new-password-${studentId}`);
    if (passwordInput) {
        passwordInput.value = password;
    }

    // 클립보드에 자동 복사
    try {
        await navigator.clipboard.writeText(password);
        alert(`새 비밀번호가 생성되고 클립보드에 복사되었습니다.\n비밀번호: ${password}`);
    } catch (error) {
        console.error('클립보드 복사 오류:', error);
        alert(`새 비밀번호가 생성되었습니다.\n비밀번호: ${password}\n\n이 비밀번호를 복사하여 학생에게 전달해주세요.`);
    }
}

/**
 * 모달 닫기
 */
function closeModal(element) {
    const modal = element.closest('.modal-backdrop');
    if (modal) {
        // 🆕 추가: body 스크롤 다시 활성화
        document.body.style.overflow = '';
        modal.remove();
    }
}

/**
 * 학생 수정 모달 닫기 (새로운 모달용)
 */
function closeStudentEditModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        // body와 html 스크롤 모두 복원
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        
        // 이벤트 리스너 정리 (메모리 누수 방지)
        if (modal._scrollListener) {
            window.removeEventListener('scroll', modal._scrollListener);
        }
        if (modal._resizeListener) {
            window.removeEventListener('resize', modal._resizeListener);
        }
        
        // 모달 제거
        modal.remove();
        
        console.log('모달 닫기 완료:', modalId);
    }
}

// 전역 함수로 노출
window.closeStudentEditModal = closeStudentEditModal;

/**
 * 일괄 업로드
 */
function showBulkUploadModal() {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: rgba(0, 0, 0, 0.2) !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        z-index: 10000 !important;
    `;

    modal.innerHTML = `
        <div class="modal-container" style="
            background: white !important;
            border-radius: 12px !important;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3) !important;
            width: 500px !important;
            max-width: 500px !important;
            min-width: 400px !important;
            margin: 20px !important;
            max-height: 90vh !important;
            overflow-y: auto !important;
        ">
            <div class="modal-header" style="
                background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%) !important;
                color: white !important;
                border-radius: 12px 12px 0 0 !important;
                padding: 15px 20px !important;
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
            ">
                <h3 style="margin: 0 !important; font-size: 1.1rem !important; font-weight: 600 !important;">📤 학생 등록</h3>
                <button onclick="closeModal(this)" style="
                    background: rgba(255, 255, 255, 0.2) !important;
                    color: white !important;
                    border: none !important;
                    width: 28px !important;
                    height: 28px !important;
                    border-radius: 50% !important;
                    cursor: pointer !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                ">
                    <i class='bx bx-x' style="font-size: 1.2rem !important;"></i>
                </button>
            </div>
            
            <!-- 탭 헤더 -->
            <div class="tab-headers" style="
                display: flex !important;
                border-bottom: 1px solid #e9ecef !important;
            ">
                <button id="individual-tab" class="tab-header" onclick="switchTab('individual')" style="
                    flex: 1 !important;
                    padding: 15px !important;
                    border: none !important;
                    background: white !important;
                    color: #666 !important;
                    cursor: pointer !important;
                    font-size: 0.9rem !important;
                    font-weight: 500 !important;
                    border-bottom: 3px solid transparent !important;
                ">
                    개별 등록
                </button>
                <button id="bulk-tab" class="tab-header active" onclick="switchTab('bulk')" style="
                    flex: 1 !important;
                    padding: 15px !important;
                    border: none !important;
                    background: #f8f9fa !important;
                    color: #333 !important;
                    cursor: pointer !important;
                    font-size: 0.9rem !important;
                    font-weight: 500 !important;
                    border-bottom: 3px solid #4caf50 !important;
                ">
                    일괄 등록
                </button>
            </div>

            <div class="modal-body" style="padding: 20px !important;">
                <!-- 개별 등록 탭 -->
                <div id="individual-content" style="display: none;">
                    <h4>개별 학생 등록</h4>
                    <form id="individual-student-form">
                        <div style="margin-bottom: 15px;">
                            <label>학생 번호:</label>
                            <input type="number" id="student-number" placeholder="학생 번호" required style="width: 100%; padding: 10px; margin-top: 5px; box-sizing: border-box;">
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label>학생 이름:</label>
                            <input type="text" id="student-name" placeholder="학생 이름" required style="width: 100%; padding: 10px; margin-top: 5px; box-sizing: border-box;">
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label>성별:</label>
                            <select id="student-gender" required style="width: 100%; padding: 10px; margin-top: 5px; box-sizing: border-box;">
                                <option value="">성별 선택</option>
                                <option value="남">남</option>
                                <option value="여">여</option>
                            </select>
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label>초기 비밀번호:</label>
                            <input type="password" id="student-password" placeholder="초기 비밀번호" required style="width: 100%; padding: 10px; margin-top: 5px; box-sizing: border-box;">
                        </div>

                        <div style="text-align: right; margin-top: 20px;">
                            <button type="button" onclick="closeModal(this)" style="background: #6c757d; color: white; border: none; padding: 10px 15px; margin-right: 10px; cursor: pointer; border-radius: 4px;">취소</button>
                            <button type="submit" style="background: #4caf50; color: white; border: none; padding: 10px 15px; cursor: pointer; border-radius: 4px;">등록</button>
                        </div>
                    </form>
                </div>

                <!-- 일괄 등록 탭 -->
                <div id="bulk-content">
                    <div style="
                        background: #f8f9fa !important;
                        border: 1px solid #e9ecef !important;
                        border-radius: 8px !important;
                        padding: 15px !important;
                        margin-bottom: 20px !important;
                    ">
                        <h4 style="margin: 0 0 10px 0 !important; color: #333 !important; font-size: 0.95rem !important;">📋 업로드 형식 안내</h4>
                        <p style="margin: 0 0 10px 0 !important; color: #666 !important; font-size: 0.85rem !important; line-height: 1.4 !important;">
                            <strong>Excel 파일(.xlsx)</strong>로 학생 정보를 일괄 등록할 수 있습니다.
                        </p>
                        <div style="
                            background: white !important;
                            border: 1px solid #ddd !important;
                            border-radius: 4px !important;
                            padding: 10px !important;
                            font-family: monospace !important;
                            font-size: 0.8rem !important;
                            color: #333 !important;
                        ">
                            <strong>형식:</strong> 번호, 이름, 성별, 비밀번호<br>
                            <strong>예:</strong> 1, 김철수, 남, 1234<br>
                            <strong>예:</strong> 2, 이영희, 여, 5678
                        </div>
                    </div>

                    <div style="margin-bottom: 20px !important;">
                        <div id="file-drop-area" style="
                            border: 2px dashed #ccc !important;
                            border-radius: 8px !important;
                            padding: 30px 15px !important;
                            text-align: center !important;
                            background: #fafafa !important;
                            cursor: pointer !important;
                        ">
                            <i class='bx bx-cloud-upload' style="font-size: 2.5rem !important; color: #4caf50 !important; display: block !important; margin-bottom: 10px !important;"></i>
                            <p style="margin: 0 0 15px 0 !important; color: #666 !important; font-size: 0.9rem !important;">
                                파일을 여기에 드래그하거나 클릭하여 선택하세요
                            </p>
                            <input type="file" id="bulk-file-input" accept=".xlsx,.xls" style="display: none !important;">
                            <button type="button" id="bulk-file-select-btn" style="
                                background: #4caf50 !important;
                                color: white !important;
                                border: none !important;
                                padding: 8px 16px !important;
                                border-radius: 6px !important;
                                cursor: pointer !important;
                                display: inline-flex !important;
                                align-items: center !important;
                                gap: 5px !important;
                                font-size: 0.9rem !important;
                            ">
                                <i class='bx bx-upload'></i> 파일 선택
                            </button>
                        </div>

                        <div id="upload-progress" style="display: none !important; margin-top: 15px !important; padding: 15px !important; background: #f8f9fa !important; border-radius: 6px !important;">
                            <div style="width: 100% !important; height: 6px !important; background: #e0e0e0 !important; border-radius: 3px !important; overflow: hidden !important; margin-bottom: 8px !important;">
                                <div id="progress-fill" style="height: 100% !important; background: #4caf50 !important; border-radius: 3px !important; width: 0% !important; transition: width 0.3s ease !important;"></div>
                            </div>
                            <p id="progress-text" style="margin: 0 !important; text-align: center !important; color: #666 !important; font-size: 0.85rem !important;">업로드 중...</p>
                        </div>
                    </div>

                    <div style="
                        background: #e3f2fd !important;
                        border: 1px solid #bbdefb !important;
                        border-radius: 8px !important;
                        padding: 15px !important;
                        margin-bottom: 15px !important;
                    ">
                        <h4 style="margin: 0 0 8px 0 !important; color: #1976d2 !important; font-size: 0.95rem !important;">📝 템플릿 다운로드</h4>
                        <p style="margin: 0 0 10px 0 !important; color: #666 !important; font-size: 0.85rem !important;">아래 템플릿을 다운로드하여 학생 정보를 입력하세요.</p>
                        <button type="button" onclick="downloadTemplate()" style="
                            background: #1976d2 !important;
                            color: white !important;
                            border: none !important;
                            padding: 8px 16px !important;
                            border-radius: 6px !important;
                            cursor: pointer !important;
                            display: inline-flex !important;
                            align-items: center !important;
                            gap: 5px !important;
                            font-size: 0.9rem !important;
                        ">
                            <i class='bx bx-download'></i> 템플릿 다운로드
                        </button>
                    </div>

                    <div style="
                        display: flex !important;
                        justify-content: flex-end !important;
                        padding-top: 15px !important;
                        border-top: 1px solid #f0f0f0 !important;
                    ">
                        <button type="button" onclick="closeModal(this)" style="
                            background: #6c757d !important;
                            color: white !important;
                            border: none !important;
                            padding: 8px 16px !important;
                            border-radius: 6px !important;
                            cursor: pointer !important;
                            display: flex !important;
                            align-items: center !important;
                            gap: 5px !important;
                            font-size: 0.9rem !important;
                        ">
                            <i class='bx bx-x'></i> 닫기
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    
    // DOM이 완전히 렌더링된 후 이벤트 설정
    setTimeout(() => {
        setupBulkUploadEvents();
        setupIndividualRegistration();
    }, 100);
}

/**
 * 탭 전환 기능
 */
function switchTab(tabType) {
    const individualTab = document.getElementById('individual-tab');
    const bulkTab = document.getElementById('bulk-tab');
    const individualContent = document.getElementById('individual-content');
    const bulkContent = document.getElementById('bulk-content');

    if (tabType === 'individual') {
        // 개별 등록 탭 활성화
        individualTab.style.cssText = `
            flex: 1 !important;
            padding: 15px !important;
            border: none !important;
            background: #f8f9fa !important;
            color: #333 !important;
            cursor: pointer !important;
            font-size: 0.95rem !important;
            font-weight: 500 !important;
            transition: all 0.3s ease !important;
            border-bottom: 3px solid #4caf50 !important;
        `;
        bulkTab.style.cssText = `
            flex: 1 !important;
            padding: 15px !important;
            border: none !important;
            background: white !important;
            color: #666 !important;
            cursor: pointer !important;
            font-size: 0.95rem !important;
            font-weight: 500 !important;
            transition: all 0.3s ease !important;
            border-bottom: 3px solid transparent !important;
        `;
        individualContent.style.display = 'block';
        bulkContent.style.display = 'none';
    } else {
        // 일괄 등록 탭 활성화
        bulkTab.style.cssText = `
            flex: 1 !important;
            padding: 15px !important;
            border: none !important;
            background: #f8f9fa !important;
            color: #333 !important;
            cursor: pointer !important;
            font-size: 0.95rem !important;
            font-weight: 500 !important;
            transition: all 0.3s ease !important;
            border-bottom: 3px solid #4caf50 !important;
        `;
        individualTab.style.cssText = `
            flex: 1 !important;
            padding: 15px !important;
            border: none !important;
            background: white !important;
            color: #666 !important;
            cursor: pointer !important;
            font-size: 0.95rem !important;
            font-weight: 500 !important;
            transition: all 0.3s ease !important;
            border-bottom: 3px solid transparent !important;
        `;
        individualContent.style.display = 'none';
        bulkContent.style.display = 'block';
    }
}

/**
 * 개별 등록 설정
 */
function setupIndividualRegistration() {
    const form = document.getElementById('individual-student-form');
    
    if (form) {
        form.addEventListener('submit', async function(event) {
            event.preventDefault();
            
            // 폼 내부에서 직접 요소들을 찾기
            const studentNumberEl = form.querySelector('input[type="number"]');
            const studentNameEl = form.querySelector('input[type="text"]');
            const studentGenderEl = form.querySelector('select');
            const studentPasswordEl = form.querySelector('input[type="password"]');

            console.log('폼 내부 요소 확인:', {
                form,
                studentNumberEl,
                studentNameEl,
                studentGenderEl,
                studentPasswordEl
            });

            if (!studentNumberEl || !studentNameEl || !studentGenderEl || !studentPasswordEl) {
                alert('폼 요소를 찾을 수 없습니다. 개발자 도구 콘솔을 확인해주세요.');
                return;
            }

            const studentNumber = studentNumberEl.value ? studentNumberEl.value.trim() : '';
            const studentName = studentNameEl.value ? studentNameEl.value.trim() : '';
            const studentGender = studentGenderEl.value ? studentGenderEl.value.trim() : '';
            const studentPassword = studentPasswordEl.value ? studentPasswordEl.value.trim() : '';

            console.log('입력값 확인:', {
                studentNumber,
                studentName,
                studentGender,
                studentPassword
            });

            // 입력값 검증 (모든 값을 문자열로 처리)
            if (!studentNumber) {
                alert('학생 번호를 입력해주세요.');
                return;
            }

            if (!studentName) {
                alert('학생 이름을 입력해주세요.');
                return;
            }

            if (!studentGender) {
                alert('성별을 선택해주세요.');
                return;
            }

            if (!studentPassword) {
                alert('비밀번호를 입력해주세요.');
                return;
            }

            try {
                // 현재 선택된 학교/학년/반 정보 가져오기
                const currentUser = TeacherDashboard.teacherInfo || window.AppState?.currentUser || {};
                
                console.log('현재 사용자 정보:', currentUser);
                
                if (!currentUser.school || !currentUser.grade || !currentUser.class) {
                    alert('학교, 학년, 반 정보가 설정되지 않았습니다.\n교사 정보를 먼저 설정해주세요.');
                    return;
                }

                // 학생 등록 처리 (일괄 등록과 같은 방식 사용)
                const studentData = [{
                    number: studentNumber,
                    name: studentName,
                    gender: studentGender,
                    password: studentPassword,
                    school: currentUser.school,
                    grade: currentUser.grade,
                    class: currentUser.class,
                    createdAt: new Date().toISOString()
                }];

                // 일괄 등록 함수 사용
                const savedStudents = await saveBulkStudents(studentData);
                
                // 로컬 상태에 즉시 추가
                StudentManagement.students.push(...savedStudents);
                StudentManagement.filteredStudents = [...StudentManagement.students];

                // 성공 메시지 표시
                alert('학생이 성공적으로 등록되었습니다.');
                
                // 폼 초기화
                form.reset();
                
                // 모달 닫기
                const modal = document.querySelector('.modal-backdrop');
                if (modal) {
                    modal.remove();
                }
                
                // 학생 목록 즉시 업데이트
                displayStudentListOptimized();
                updateStudentStatsBackground();
                
            } catch (error) {
                console.error('학생 등록 실패:', error);
                alert('학생 등록에 실패했습니다: ' + error.message);
            }
        });
    }
}


/**
 * 개별 등록 폼 초기화
 */
function resetIndividualForm() {
    const form = document.getElementById('individual-student-form');
    if (form) {
        form.reset();
        
        // 입력 필드 테두리 색상 초기화
        const inputs = form.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.style.borderColor = '#e9ecef';
        });
    }
}

// 전역 함수로 노출
window.switchTab = switchTab;
window.resetIndividualForm = resetIndividualForm;

// =================================================================
// 상태 설명 관련 함수들
// =================================================================

function getStatusTooltip(status) {
    console.log('getStatusTooltip 호출됨, status:', status);

    const tooltips = {
        'active': '✅ 양호: 최근 7일 이내 정상적인 감정 기록을 보이는 학생',
        'attention': '⚠️ 주의: 부정적 감정이 강하거나 지속적으로 나타나는 학생',
        'inactive': '😴 미참여: 7일 이상 감정 기록이 없는 학생'
    };

    const result = tooltips[status] || '마음 상태 정보 없음';
    console.log('툴팁 결과:', result);
    return result;
}

/**
 * 툴팁 표시 (간단하고 확실한 버전)
 */
function showTooltip(element) {
    console.log('showTooltip 호출됨');

    // 기존 툴팁 제거
    const existingTooltip = document.getElementById('status-tooltip');
    if (existingTooltip) {
        existingTooltip.remove();
        console.log('기존 툴팁 제거됨');
    }

    // 툴팁 텍스트 가져오기
    const tooltipText = element.getAttribute('data-tooltip');
    console.log('툴팁 텍스트:', tooltipText);

    if (!tooltipText) {
        console.log('툴팁 텍스트가 없습니다!');
        return;
    }

    // 툴팁 요소 생성
    const tooltipDiv = document.createElement('div');
    tooltipDiv.id = 'status-tooltip';
    tooltipDiv.textContent = tooltipText;

    // 매우 기본적인 스타일 직접 적용 (CSS 문제 배제)
    tooltipDiv.style.position = 'fixed';
    tooltipDiv.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
    tooltipDiv.style.color = 'white';
    tooltipDiv.style.padding = '8px 12px';
    tooltipDiv.style.borderRadius = '4px';
    tooltipDiv.style.fontSize = '14px';
    tooltipDiv.style.zIndex = '99999';
    tooltipDiv.style.maxWidth = '300px';
    tooltipDiv.style.wordWrap = 'break-word';
    tooltipDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
    tooltipDiv.style.pointerEvents = 'none';

    // 🔧 수정: 더 정확한 위치 계산
    const rect = element.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    
    // 요소의 실제 화면상 위치 계산
    const left = rect.left + scrollLeft + (rect.width / 2);
    const top = rect.bottom + scrollTop + 8; // 요소 바로 아래 8px 간격

    tooltipDiv.style.left = left + 'px';
    tooltipDiv.style.top = top + 'px';
    tooltipDiv.style.transform = 'translateX(-50%)';

    // DOM에 추가
    document.body.appendChild(tooltipDiv);
    console.log('툴팁 DOM에 추가됨');
    console.log('툴팁 요소:', tooltipDiv);
    console.log('툴팁 위치:', { left, top });

    // 조금 후에 확인
    setTimeout(() => {
        const addedTooltip = document.getElementById('status-tooltip');
        console.log('DOM에서 툴팁 확인:', addedTooltip);
        if (addedTooltip) {
            console.log('툴팁 스타일:', {
                display: addedTooltip.style.display,
                visibility: addedTooltip.style.visibility,
                opacity: addedTooltip.style.opacity,
                position: addedTooltip.style.position,
                zIndex: addedTooltip.style.zIndex
            });
        }
    }, 100);
}

/**
 * 툴팁 숨기기
 */
function hideTooltip() {
    console.log('hideTooltip 호출됨');
    const tooltip = document.getElementById('status-tooltip');
    if (tooltip) {
        console.log('툴팁 제거됨');
        tooltip.remove();
    }
}

/**
 * 상태 도움말 모달 표시
 */
function showStatusHelpModal() {
    const modalContent = `
        <div class="status-explanation">
            <div class="status-item active-explain">
                <div class="status-icon-large">✅</div>
                <div class="status-content">
                    <h4>양호 (정상)</h4>
                    <p><strong>기준:</strong> 최근 7일 이내에 감정을 기록했으며, 부정적 감정이 심하지 않은 상태</p>
                    <div class="teacher-action">
                        <strong>교사 대응:</strong> 현재 상태를 유지할 수 있도록 꾸준한 격려와 관심을 보여주세요.
                    </div>
                </div>
            </div>

            <div class="status-item attention-explain">
                <div class="status-icon-large">⚠️</div>
                <div class="status-content">
                    <h4>주의 (관심 필요)</h4>
                    <p><strong>기준:</strong> 최근 7일 이내에 감정을 기록했지만, 다음 중 하나에 해당하는 경우</p>
                    <ul>
                        <li>부정적 감정(슬퍼/화가 나/걱정돼)을 <strong>강도 5(최고)로 1일 이상</strong> 기록</li>
                        <li>부정적 감정을 <strong>강도 4 이상으로 2일 이상</strong> 기록</li>
                    </ul>
                    <div class="teacher-action urgent">
                        <strong>교사 대응:</strong> 개별 상담을 통해 학생의 상황을 파악하고, 필요시 전문 상담사와 연계하세요.
                    </div>
                </div>
            </div>

            <div class="status-item inactive-explain">
                <div class="status-icon-large">😴</div>
                <div class="status-content">
                    <h4>미참여 (비활성)</h4>
                    <p><strong>기준:</strong> 7일 이상 감정 기록이 없는 상태</p>
                    <div class="teacher-action">
                        <strong>교사 대응:</strong> 학생이 앱 사용에 어려움이 있는지 확인하고, 감정 기록의 중요성을 안내해 주세요.
                    </div>
                </div>
            </div>
        </div>

        <div class="status-help-footer">
            <div class="help-note">
                <i class='bx bx-info-circle'></i>
                <span>이 기준은 학생의 심리적 상태를 조기에 파악하여 적절한 지원을 제공하기 위한 것입니다.</span>
            </div>
        </div>
    `;

    // 감정분석 탭과 동일한 방식으로 showModal 함수 사용
    if (typeof window.showModal === 'function') {
        window.showModal('📊 학생 마음 상태 기준 안내', modalContent, 'large');
    } else {
        // showModal 함수가 없는 경우 대체 방법
        alert('📊 학생 마음 상태 기준 안내\n\n양호: 최근 7일 이내 감정 기록, 부정적 감정 심하지 않음\n주의: 부정적 감정 강도 높음\n미참여: 7일 이상 감정 기록 없음');
    }
}

/**
 * 상태 도움말 모달 닫기
 */
function closeStatusHelpModal() {
    // 공통 모달 시스템 사용
    if (typeof window.hideModal === 'function') {
        window.hideModal();
    } else {
        // 대체 방법: 기존 방식으로 모달 제거
        const modal = document.querySelector('.status-help-modal');
        if (modal) {
            modal.remove();
        }
    }
}

// =================================================================
// 일괄 업로드 관련 함수들
// =================================================================

/**
 * 일괄 업로드 이벤트 설정
 */
function setupBulkUploadEvents() {
    const fileInput = document.getElementById('bulk-file-input');
    const dropArea = document.getElementById('file-drop-area');
    const fileSelectBtn = document.getElementById('bulk-file-select-btn');

    if (fileInput) {
        fileInput.addEventListener('change', handleBulkFileSelect);
    }

    // 파일 선택 버튼 이벤트
    if (fileSelectBtn && fileInput) {
        fileSelectBtn.addEventListener('click', function(event) {
            event.preventDefault();
            event.stopPropagation();
            console.log('파일 선택 버튼 클릭됨');
            fileInput.click();
        });
    }

    if (dropArea) {
        // 드래그 앤 드롭 이벤트
        dropArea.addEventListener('dragover', handleDragOver);
        dropArea.addEventListener('drop', handleFileDrop);
        dropArea.addEventListener('dragleave', handleDragLeave);
        
        // 클릭 이벤트 추가 - 드래그 영역 클릭 시 파일 선택창 열기
        dropArea.addEventListener('click', function(event) {
            // 버튼 클릭이 아닌 경우에만 파일 선택창 열기
            if (event.target && !event.target.closest('button')) {
                console.log('드래그 영역 클릭됨');
                if (fileInput) {
                    fileInput.click();
                }
            }
        });
    }
}

/**
 * 일괄등록 파일 선택 처리
 */
function handleBulkFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        processBulkFile(file);
    }
}

/**
 * 드래그 오버 처리
 */
function handleDragOver(event) {
    event.preventDefault();
    event.currentTarget.classList.add('drag-over');
}

/**
 * 드래그 떠남 처리
 */
function handleDragLeave(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');
}

/**
 * 파일 드롭 처리
 */
function handleFileDrop(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');

    const file = event.dataTransfer.files[0];
    if (file) {
        processBulkFile(file);
    }
}

/**
 * 일괄 파일 처리
 */
async function processBulkFile(file) {
    const progressSection = document.getElementById('upload-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    progressSection.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = '파일을 읽는 중...';

    try {
        // 파일 읽기
        const fileContent = await readFileContent(file);
        progressFill.style.width = '30%';
        progressText.textContent = '데이터를 처리하는 중...';

        // CSV 파싱
        const students = parseStudentData(fileContent, file.name);
        progressFill.style.width = '60%';
        progressText.textContent = '학생 정보를 저장하는 중...';

        // 데이터베이스에 저장
        const savedStudents = await saveBulkStudents(students);
        
        // 로컬 상태에 즉시 추가
        StudentManagement.students.push(...savedStudents);
        StudentManagement.filteredStudents = [...StudentManagement.students];
        
        progressFill.style.width = '100%';
        progressText.textContent = '완료!';

        setTimeout(() => {
            alert(`${students.length}명의 학생이 성공적으로 등록되었습니다.`);
            closeModal(document.querySelector('.modal-backdrop'));
            
            // 학생 목록 즉시 업데이트
            displayStudentListOptimized();
            updateStudentStatsBackground();
        }, 1000);

    } catch (error) {
        console.error('일괄 업로드 오류:', error);
        progressSection.style.display = 'none';
        alert('파일 업로드 중 오류가 발생했습니다: ' + error.message);
    }
}

/**
 * 파일 내용 읽기 (Excel 파일만 지원)
 */
function readFileContent(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const result = e.target.result;
                
                // Excel 파일 처리
                if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
                    const workbook = XLSX.read(result, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const csvData = XLSX.utils.sheet_to_csv(firstSheet);
                    console.log('Excel 파일을 CSV로 변환:', csvData);
                    resolve(csvData);
                } else {
                    reject(new Error('Excel 파일(.xlsx, .xls)만 지원됩니다.'));
                }
            } catch (error) {
                console.error('파일 처리 오류:', error);
                reject(new Error('Excel 파일 처리 중 오류가 발생했습니다: ' + error.message));
            }
        };
        
        reader.onerror = (e) => reject(new Error('파일 읽기 실패'));
        
        // Excel 파일을 ArrayBuffer로 읽기
        if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
            reader.readAsArrayBuffer(file);
        } else {
            reject(new Error('Excel 파일(.xlsx, .xls)만 지원됩니다.'));
        }
    });
}

/**
 * 학생 데이터 파싱 (개선된 버전)
 */
function parseStudentData(content, fileName) {
    const students = [];
    console.log('파일 파싱 시작:', fileName);
    console.log('원본 내용 (처음 200자):', content.substring(0, 200));
    
    // 줄 분리 및 정리
    const lines = content.split(/\r?\n/).filter(line => line.trim());
    console.log('총 라인 수:', lines.length);

    // 첫 번째 줄이 헤더인지 확인
    const firstLine = lines[0] || '';
    const startIndex = (firstLine.includes('번호') || firstLine.includes('이름') || firstLine.includes('number') || firstLine.includes('name')) ? 1 : 0;
    console.log('헤더 감지:', startIndex > 0 ? '있음' : '없음', '- 첫 번째 줄:', firstLine);

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        console.log(`라인 ${i + 1} 처리:`, line);

        // CSV 파싱 개선 - 따옴표와 쉼표 처리
        const columns = line.split(',').map(col => {
            // 따옴표 제거 및 공백 정리
            return col.trim().replace(/^["']|["']$/g, '').trim();
        });

        console.log('파싱된 컬럼들:', columns);

        if (columns.length >= 2) {
            const rawNumber = columns[0];
            const rawName = columns[1];
            const rawGender = columns.length >= 3 ? columns[2] : '';
            const rawPassword = columns.length >= 4 ? columns[3] : '';

            const student = {
                number: parseInt(rawNumber),
                name: rawName,
                gender: (rawGender === '남' || rawGender === '여' || rawGender === 'M' || rawGender === 'F') ? 
                       (rawGender === 'M' ? '남' : rawGender === 'F' ? '여' : rawGender) : '',
                password: rawPassword || (rawGender && rawGender !== '남' && rawGender !== '여' && rawGender !== 'M' && rawGender !== 'F' ? rawGender : generateDefaultPassword()),
                school: TeacherDashboard.teacherInfo.school,
                grade: TeacherDashboard.teacherInfo.grade,
                class: TeacherDashboard.teacherInfo.class,
                createdAt: new Date().toISOString()
            };

            // 유효성 검사
            if (!isNaN(student.number) && student.name && student.name.length > 0 && student.name !== '') {
                console.log('✅ 유효한 학생 정보:', student);
                students.push(student);
            } else {
                console.warn('❌ 유효하지 않은 학생 데이터:', {
                    rawData: columns,
                    parsed: student,
                    issues: {
                        invalidNumber: isNaN(student.number),
                        emptyName: !student.name || student.name.length === 0
                    }
                });
            }
        } else {
            console.warn('❌ 컬럼 수 부족:', columns);
        }
    }

    console.log(`파싱 완료: 총 ${students.length}명의 학생 데이터`);
    return students;
}

/**
 * 기본 비밀번호 생성
 */
function generateDefaultPassword() {
    return Math.floor(100000 + Math.random() * 900000).toString();  // 6자리로 변경
}

/**
 * 일괄 학생 저장
 */
async function saveBulkStudents(students) {
    const batch = [];

    for (const student of students) {
        // 중복 확인
        const existingStudent = StudentManagement.students.find(s => s.number === student.number);
        if (existingStudent) {
            throw new Error(`번호 ${student.number}번은 이미 존재합니다.`);
        }

        // 데이터베이스에 추가
        const docRef = await addDoc(collection(window.db, "students"), student);
        batch.push({ id: docRef.id, ...student });
    }

    return batch;
}

/**
 * 템플릿 다운로드 (Excel 파일)
 */
function downloadTemplate() {
    // 바로 Excel 템플릿 다운로드
    downloadExcelTemplate();
}

/**
 * Excel 템플릿 다운로드
 */
function downloadExcelTemplate() {
    const data = [
        ['번호', '이름', '성별', '비밀번호'],
        [1, '김철수', '남', '1234'],
        [2, '이영희', '여', '5678'],
        [3, '박민수', '남', '9012']
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '학생목록');
    
    // 파일 다운로드
    XLSX.writeFile(wb, '학생_일괄등록_템플릿.xlsx');
}


/**
 * 페이지네이션 숨기기
 */
function hidePagination() {
    const paginationEl = document.getElementById('student-pagination');
    if (paginationEl) {
        paginationEl.style.display = 'none';
    }
}

/**
 * updatePagination 함수 수정 (사용 안함)
 */
function updatePagination() {
    // 페이지네이션 제거됨 - 숨기기만 함
    hidePagination();
    return;
}

/**
 * goToPage 함수 수정 (사용 안함)
 */
function goToPage(page) {
    // 페이지네이션 제거됨 - 빈 함수
    return;
}

// 페이지네이션 변수들 초기화 (renderStudentsTab 함수에서 설정)
if (typeof StudentManagement.currentPage === 'undefined') {
    StudentManagement.currentPage = 1;
}
if (typeof StudentManagement.itemsPerPage === 'undefined') {
    StudentManagement.itemsPerPage = 999; // 모든 학생 표시
}

// 전역 함수에 hidePagination 추가
window.hidePagination = hidePagination;

/**
 * 학생 목록으로 돌아가기
 */
function goBackToStudentList() {
    renderStudentsTab();
}

// 전역 함수로 노출
window.renderStudentsTab = renderStudentsTab;
window.showStudentDetailByIndex = showStudentDetailByIndex;
window.showStudentDetail = showStudentDetail;
window.goBackToStudentList = goBackToStudentList;
window.showBulkUploadModal = showBulkUploadModal;
window.editStudent = editStudent;
window.handleEditStudent = handleEditStudent;
window.deleteStudent = deleteStudent;
window.handleStudentSearch = handleStudentSearch;
window.handleSortChange = handleSortChange;
window.toggleSortOrder = toggleSortOrder;
window.goToPage = goToPage;
window.generateRandomPassword = generateRandomPassword;
window.closeModal = closeModal;
window.getStudentWeeklyEmotions = getStudentWeeklyEmotions;
window.analyzeStudentEmotionPattern = analyzeStudentEmotionPattern;
window.generateRandomPasswordForEdit = generateRandomPasswordForEdit;
window.calculateStudentStats = calculateStudentStats;
window.getStatusTooltip = getStatusTooltip;
window.showTooltip = showTooltip;
window.hideTooltip = hideTooltip;
window.showStatusHelpModal = showStatusHelpModal;
window.closeStatusHelpModal = closeStatusHelpModal;
window.setupBulkUploadEvents = setupBulkUploadEvents;
window.downloadTemplate = downloadTemplate;
window.downloadExcelTemplate = downloadExcelTemplate;

/**
 * 모든 학생의 감정 데이터를 배치로 로드 (최적화) - 수정된 버전
 */
async function getBatchStudentEmotions(students) {
    if (!students || students.length === 0) return {};
    
    try {
        const emotionData = {};
        
        // 학교/학년/반 정보 가져오기
        const firstStudent = students[0];
        const school = firstStudent.school;
        const grade = firstStudent.grade;
        const classNum = firstStudent.class;
        
        console.log('🔍 감정 데이터 배치 조회 조건:', { school, grade, classNum });
        
        // 해당 반의 모든 감정 기록을 한 번에 조회 - 타입 수정
        const emotionsRef = collection(window.db, "emotions");
        
        // 🔧 수정: 숫자 타입으로 검색 (데이터베이스 통일 후)
        let emotionsQuery = query(
            emotionsRef,
            where("school", "==", school),
            where("grade", "==", parseInt(grade)), // 숫자로 검색
            where("class", "==", parseInt(classNum)), // 숫자로 검색
            orderBy("date", "desc"),
            limit(500) // 성능을 위해 최대 500개로 제한
        );
        
        let emotionsSnapshot = await getDocs(emotionsQuery);
        console.log('🔍 조회된 감정 기록 수 (숫자 검색):', emotionsSnapshot.size);
        
        // 숫자로 못 찾았으면 문자열로 다시 시도
        if (emotionsSnapshot.size === 0) {
            console.log('🔍 감정 데이터 숫자 검색 실패, 문자열로 재시도');
            emotionsQuery = query(
                emotionsRef,
                where("school", "==", school),
                where("grade", "==", String(grade)), // 문자열로 검색
                where("class", "==", String(classNum)), // 문자열로 검색
                orderBy("date", "desc"),
                limit(500)
            );
            emotionsSnapshot = await getDocs(emotionsQuery);
            console.log('🔍 조회된 감정 기록 수 (문자열 검색):', emotionsSnapshot.size);
        }
        
        // 학생별로 감정 데이터 정리
        students.forEach(student => {
            emotionData[student.id] = {
                recent: null,
                lastDate: null,
                totalCount: 0
            };
        });
        
        emotionsSnapshot.forEach(doc => {
            const emotion = doc.data();
            // studentNumber 또는 number 필드 모두 확인
            const studentNumber = emotion.studentNumber || emotion.number;
            const student = students.find(s => s.number === studentNumber || s.number === String(studentNumber));
            
            if (student) {
                const studentId = student.id;
                emotionData[studentId].totalCount++;
                
                // 가장 최근 감정 저장
                if (!emotionData[studentId].recent) {
                    emotionData[studentId].recent = emotion;
                    emotionData[studentId].lastDate = emotion.date;
                }
            }
        });
        
        console.log('🔍 처리된 학생별 감정 데이터:', Object.keys(emotionData).length);
        return emotionData;
    } catch (error) {
        console.error('배치 감정 데이터 로드 오류:', error);
        return {};
    }
}

/**
 * 모든 학생의 검사 데이터를 배치로 로드 (최적화) - 수정된 버전
 */
async function getBatchStudentTests(students) {
    if (!students || students.length === 0) return {};
    
    try {
        const testData = {};
        
        // 학교/학년/반 정보 가져오기
        const firstStudent = students[0];
        const school = firstStudent.school;
        const grade = firstStudent.grade;
        const classNum = firstStudent.class;
        
        console.log('🔍 검사 데이터 배치 조회 조건:', { school, grade, classNum });
        
        // 학생별로 검사 데이터 초기화
        students.forEach(student => {
            testData[student.id] = {
                sct: { date: null, status: 'no-test' },
                htp: { date: null, status: 'no-test' },
                personality: { date: null, status: 'no-test' },
                relationship: { date: null, status: 'no-test' }
            };
        });
        
        // SCT 검사 데이터 조회
        try {
            const sctRef = collection(window.db, "sct_tests");
            // 🔧 수정: 숫자 타입으로 먼저 검색
            let sctQuery = query(
                sctRef,
                where("student.school", "==", school),
                where("student.grade", "==", parseInt(grade)),
                where("student.class", "==", parseInt(classNum))
            );
            
            let sctSnapshot = await getDocs(sctQuery);
            console.log('🔍 조회된 SCT 검사 수 (숫자 검색):', sctSnapshot.size);
            
            // 숫자로 못 찾았으면 문자열로 다시 시도
            if (sctSnapshot.size === 0) {
                console.log('🔍 SCT 데이터 숫자 검색 실패, 문자열로 재시도');
                sctQuery = query(
                    sctRef,
                    where("student.school", "==", school),
                    where("student.grade", "==", String(grade)),
                    where("student.class", "==", String(classNum))
                );
                sctSnapshot = await getDocs(sctQuery);
                console.log('🔍 조회된 SCT 검사 수 (문자열 검색):', sctSnapshot.size);
            }
            
            sctSnapshot.forEach(doc => {
                const sctData = doc.data();
                // 🔧 수정: 학교, 학년, 반, 번호를 모두 확인하여 정확한 학생 매칭
                const student = students.find(s => 
                    s.number == sctData.student?.number &&
                    s.school == sctData.student?.school &&
                    s.grade == sctData.student?.grade &&
                    s.class == sctData.student?.class
                );
                
                if (student && sctData.date) {
                    const studentId = student.id;
                    if (!testData[studentId].sct.date || sctData.date > testData[studentId].sct.date) {
                        testData[studentId].sct.date = sctData.date;
                        testData[studentId].sct.status = calculateTestStatus(sctData.date);
                    }
                }
            });
        } catch (sctError) {
            console.warn('SCT 검사 데이터 조회 오류:', sctError);
        }
        
        // HTP 검사 데이터 조회
        try {
            const htpRef = collection(window.db, "htp_tests");
            // 🔧 수정: 숫자 타입으로 먼저 검색
            let htpQuery = query(
                htpRef,
                where("studentInfo.school", "==", school),
                where("studentInfo.grade", "==", parseInt(grade)),
                where("studentInfo.class", "==", parseInt(classNum))
            );
            
            let htpSnapshot = await getDocs(htpQuery);
            console.log('🔍 조회된 HTP 검사 수 (숫자 검색):', htpSnapshot.size);
            
            // 숫자로 못 찾았으면 문자열로 다시 시도
            if (htpSnapshot.size === 0) {
                console.log('🔍 HTP 데이터 숫자 검색 실패, 문자열로 재시도');
                htpQuery = query(
                    htpRef,
                    where("studentInfo.school", "==", school),
                    where("studentInfo.grade", "==", String(grade)),
                    where("studentInfo.class", "==", String(classNum))
                );
                htpSnapshot = await getDocs(htpQuery);
                console.log('🔍 조회된 HTP 검사 수 (문자열 검색):', htpSnapshot.size);
            }
            
            htpSnapshot.forEach(doc => {
                const htpData = doc.data();
                // 🔧 수정: 학교, 학년, 반, 번호를 모두 확인하여 정확한 학생 매칭
                const student = students.find(s => 
                    s.number == htpData.studentInfo?.number &&
                    s.school == htpData.studentInfo?.school &&
                    s.grade == htpData.studentInfo?.grade &&
                    s.class == htpData.studentInfo?.class
                );
                
                if (student && htpData.date) {
                    const studentId = student.id;
                    if (!testData[studentId].htp.date || htpData.date > testData[studentId].htp.date) {
                        testData[studentId].htp.date = htpData.date;
                        testData[studentId].htp.status = calculateTestStatus(htpData.date);
                    }
                }
            });
        } catch (htpError) {
            console.warn('HTP 검사 데이터 조회 오류:', htpError);
        }

        // 성격검사 데이터 조회 (다양한 방법으로 시도)
        try {
            const personalityRef = collection(window.db, "personalityResults");
            
            // 1차: 학교/학년/반 정보로 검색
            let personalityQuery = query(
                personalityRef,
                where("school", "==", school),
                where("grade", "==", grade),
                where("class", "==", classNum)
            );
            let personalitySnapshot = await getDocs(personalityQuery);
            console.log('🔍 성격검사 1차 조회 결과:', personalitySnapshot.size, '개');
            
            // 2차: studentInfo 필드로 검색 (1차에서 결과가 적은 경우)
            if (personalitySnapshot.size < students.length) {
                const personalityQuery2 = query(
                    personalityRef,
                    where("studentInfo.school", "==", school),
                    where("studentInfo.grade", "==", grade),
                    where("studentInfo.class", "==", classNum)
                );
                const personalitySnapshot2 = await getDocs(personalityQuery2);
                console.log('🔍 성격검사 2차 조회 결과:', personalitySnapshot2.size, '개');
                
                // 두 결과를 합치기
                personalitySnapshot2.forEach(doc => {
                    personalitySnapshot.docs.push(doc);
                });
            }
            
            personalitySnapshot.forEach(doc => {
                const personalityData = doc.data();
                console.log('🔍 성격검사 데이터:', personalityData);
                
                // 학생 번호 찾기 (다양한 필드명 시도)
                const studentNumber = personalityData.studentNumber || 
                                    personalityData.studentInfo?.number ||
                                    personalityData.student?.number;
                
                const student = students.find(s => s.number == studentNumber);
                
                if (student) {
                    const studentId = student.id;
                    const testDate = personalityData.createdAt || 
                                   personalityData.date || 
                                   personalityData.timestamp || 
                                   personalityData.testDate;
                    
                    if (testDate && (!testData[studentId].personality.date || 
                        new Date(testDate) > new Date(testData[studentId].personality.date))) {
                        testData[studentId].personality.date = testDate;
                        testData[studentId].personality.status = calculateTestStatus(testDate);
                        console.log('✅ 성격검사 데이터 설정:', student.name, testDate);
                    }
                }
            });
        } catch (personalityError) {
            console.warn('성격검사 데이터 조회 오류:', personalityError);
        }

        // 교우관계검사 데이터 조회 (다양한 방법으로 시도)
        try {
            const relationshipRef = collection(window.db, "relationshipResults");
            
            // 1차: 학교/학년/반 정보로 검색
            let relationshipQuery = query(
                relationshipRef,
                where("school", "==", school),
                where("grade", "==", grade),
                where("class", "==", classNum)
            );
            let relationshipSnapshot = await getDocs(relationshipQuery);
            console.log('🔍 교우관계검사 1차 조회 결과:', relationshipSnapshot.size, '개');
            
            // 2차: 다른 필드 구조로 검색 (1차에서 결과가 적은 경우)
            if (relationshipSnapshot.size < students.length) {
                // 개별 학생별로 검색 시도
                for (const student of students) {
                    const studentId = `${school}_${grade}_${classNum}_${student.number}`;
                    const relationshipQuery2 = query(
                        relationshipRef,
                        where("studentId", "==", studentId)
                    );
                    const relationshipSnapshot2 = await getDocs(relationshipQuery2);
                    
                    relationshipSnapshot2.forEach(doc => {
                        relationshipSnapshot.docs.push(doc);
                    });
                }
                console.log('🔍 교우관계검사 2차 조회 후 총:', relationshipSnapshot.docs.length, '개');
            }
            
            relationshipSnapshot.forEach(doc => {
                const relationshipData = doc.data();
                console.log('🔍 교우관계검사 데이터:', relationshipData);
                
                // 학생 번호 찾기 (다양한 필드명 시도)
                let studentNumber = relationshipData.studentNumber;
                
                // studentNumber가 없으면 다른 방법으로 찾기
                if (!studentNumber) {
                    if (relationshipData.student?.number) {
                        studentNumber = relationshipData.student.number;
                    } else if (relationshipData.studentId) {
                        // studentId에서 마지막 부분 추출 (학교_학년_반_번호)
                        const parts = relationshipData.studentId.split('_');
                        studentNumber = parts[parts.length - 1];
                    }
                }
                
                console.log('🔍 교우관계검사 학생번호 추출:', {
                    studentNumber: studentNumber,
                    studentId: relationshipData.studentId,
                    rawData: relationshipData
                });
                
                const student = students.find(s => s.number == studentNumber || s.number == parseInt(studentNumber));
                
                if (student) {
                    const studentId = student.id;
                    
                    // 날짜 필드 처리 (Firestore Timestamp 변환)
                    let testDate;
                    if (relationshipData.testDate) {
                        testDate = relationshipData.testDate.toDate ? relationshipData.testDate.toDate() : new Date(relationshipData.testDate);
                    } else if (relationshipData.createdAt) {
                        testDate = new Date(relationshipData.createdAt);
                    } else if (relationshipData.date) {
                        testDate = relationshipData.date.toDate ? relationshipData.date.toDate() : new Date(relationshipData.date);
                    } else if (relationshipData.timestamp) {
                        testDate = new Date(relationshipData.timestamp);
                    } else if (relationshipData.completedAt) {
                        testDate = relationshipData.completedAt.toDate ? relationshipData.completedAt.toDate() : new Date(relationshipData.completedAt);
                    }
                    
                    // 최신 날짜만 저장
                    if (testDate) {
                        const existingDate = testData[studentId].relationship.date;
                        if (!existingDate || testDate > new Date(existingDate)) {
                            testData[studentId].relationship.date = testDate;
                            testData[studentId].relationship.status = calculateTestStatus(testDate);
                            console.log('✅ 교우관계검사 데이터 설정:', student.name, testDate.toISOString(), relationshipData.month);
                        }
                    }
                }
            });
        } catch (relationshipError) {
            console.warn('교우관계검사 데이터 조회 오류:', relationshipError);
        }
        
        console.log('🔍 처리된 학생별 검사 데이터:', Object.keys(testData).length);
        return testData;
    } catch (error) {
        console.error('배치 검사 데이터 로드 오류:', error);
        return {};
    }
}

/**
 * 감정 카테고리 분류 함수 - 추가
 */
function getEmotionCategory(emotion) {
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    
    if (positiveEmotions.includes(emotion)) {
        return 'positive';
    } else if (negativeEmotions.includes(emotion)) {
        return 'negative';
    } else {
        return 'neutral';
    }
}

/**
 * 백그라운드에서 학생 통계 업데이트
 */
async function updateStudentStatsBackground() {
    try {
        const stats = await calculateStudentStats();
        
        // UI 업데이트
        const activeEl = document.getElementById('active-count');
        const attentionEl = document.getElementById('attention-count');
        const inactiveEl = document.getElementById('inactive-count');
        
        if (activeEl) activeEl.innerHTML = `${stats.active}<small>명</small>`;
        if (attentionEl) attentionEl.innerHTML = `${stats.attention}<small>명</small>`;
        if (inactiveEl) inactiveEl.innerHTML = `${stats.inactive}<small>명</small>`;
        
    } catch (error) {
        console.error('통계 업데이트 오류:', error);
        
        // 오류 시 오류 표시
        const activeEl = document.getElementById('active-count');
        const attentionEl = document.getElementById('attention-count');
        const inactiveEl = document.getElementById('inactive-count');
        
        if (activeEl) activeEl.innerHTML = '<span style="font-size: 0.8rem; color: #f44336;">오류</span>';
        if (attentionEl) attentionEl.innerHTML = '<span style="font-size: 0.8rem; color: #f44336;">오류</span>';
        if (inactiveEl) inactiveEl.innerHTML = '<span style="font-size: 0.8rem; color: #f44336;">오류</span>';
    }
}


