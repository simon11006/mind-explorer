/**
 * 마음탐험대 - 상담 관리 탭 (개선된 버전)
 * 파일: teacher/t-counseling.js
 * 
 * 주요 기능:
 * 1. 상담 요청함 (학생 요청 실시간 확인, 삭제 기능)
 * 2. 월간 캘린더 일정 관리
 * 3. 상담 진행 및 기록
 * 4. 상담 후 관리 (follow-up)
 */

/**
 * 상담 상태를 동적으로 결정하는 함수
 */
function getConsultationStatus(consultationDate, isCompleted) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const consultDate = new Date(consultationDate);
    consultDate.setHours(0, 0, 0, 0);
    
    if (isCompleted) {
        return 'completed'; // 완료된 상담
    } else if (consultDate < today) {
        return 'pending'; // 미완료 상담 (날짜 지남)
    } else {
        return 'scheduled'; // 예정된 상담 (미래 날짜)
    }
}

// 상담 관리 상태
let CounselingState = {
    counselingRequests: [],
    counselingRecords: [],
    selectedRequest: null,
    viewMode: 'requests', // 'requests', 'schedule', 'records'
    currentDate: new Date(),
    selectedDate: null,
    timeSlots: [],
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    autoRefreshInterval: null,
    isTabActive: false
};


/**
 * 상담 관리 탭 렌더링 (메인 함수) - 개선된 버전
 */
async function renderCounselingTab() {
    const contentArea = document.getElementById('tab-content');

    try {
        // Firebase 연결 상태 확인
        if (!window.db || !window.collection || !window.getDocs) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다. 페이지를 새로고침해주세요.');
        }

        // 콘텐츠 영역 최소 높이 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
        
        // 탭 활성화 상태 설정
        CounselingState.isTabActive = true;

        // 교사 정보 가져오기
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            throw new Error('교사 정보를 찾을 수 없습니다. 다시 로그인해주세요.');
        }

        console.log('👨‍🏫 교사 정보:', {
            name: teacherInfo.name,
            school: teacherInfo.school,
            grade: teacherInfo.grade,
            class: teacherInfo.class
        });

        // 필터 적용
        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        const school = TeacherDashboard.isAdminMode ? (filters.school || teacherInfo.school || '') : (teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || teacherInfo.grade || '') : (teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || teacherInfo.class || '') : (teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="counseling-container" style="min-height: calc(100vh - 250px);">
                    <div class="analysis-header">
                        <div class="header-content">
                            <div class="title-section">
                                <h2 class="page-title">
                                    <i class='bx bx-user-voice'></i> 상담 관리
                                </h2>
                                <p class="page-subtitle">우리 반 학생들의 상담 기록을 관리해보세요</p>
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


        // 학생 아바타 캐시 업데이트 (병렬 실행)
        const avatarCachePromise = updateStudentAvatarCache().catch(error => {
            console.warn('⚠️ 아바타 캐시 업데이트 실패:', error);
        });
        
        // 상담 데이터 로드
        await loadCounselingData(school, grade, classNum);

        // 아바타 캐시 완료 대기
        await avatarCachePromise;

        // 메인 UI 렌더링
        renderMainUI();

        // 자동 새로고침 시작
        startAutoRefresh();


    } catch (error) {
        console.error('❌ 상담 관리 탭 로드 오류:', error);
        
        // 상세한 오류 정보를 포함한 에러 화면
        contentArea.innerHTML = `
            <div class="error-container" style="min-height: calc(100vh - 250px);">
                <div class="error-icon">😔</div>
                <h3>상담 관리를 불러올 수 없어요</h3>
                <p>${error.message}</p>
                <div class="error-details">
                    <p style="font-size: 0.9rem; color: #666; margin-top: 10px;">
                        문제가 지속되면 페이지를 새로고침해보세요.
                    </p>
                </div>
                <button class="btn btn-primary" onclick="renderCounselingTab()" style="margin-top: 15px;">
                    🔄 다시 시도
                </button>
                <button class="btn btn-secondary" onclick="location.reload()" style="margin-top: 10px;">
                    🔄 페이지 새로고침
                </button>
            </div>
        `;
    }
}

/**
 * 상담 데이터 로드
 */
async function loadCounselingData(school, grade, classNum) {
    console.log('🔄 상담 데이터 로드 시작:', { school, grade, classNum });
    
    try {
        // 학생 데이터가 없으면 먼저 로드 (최신 이름 표시를 위해)
        if (!window.StudentManagement || !window.StudentManagement.students || window.StudentManagement.students.length === 0) {
            console.log('📚 학생 데이터 먼저 로드 중...');
            try {
                if (typeof window.getStudentsByClass === 'function') {
                    const students = await window.getStudentsByClass(school, grade, classNum);
                    if (!window.StudentManagement) {
                        window.StudentManagement = {};
                    }
                    window.StudentManagement.students = students;
                    console.log('✅ 학생 데이터 로드 완료:', students.length, '명');
                }
            } catch (studentLoadError) {
                console.warn('⚠️ 학생 데이터 로드 실패:', studentLoadError);
                // 학생 데이터 로드 실패해도 상담 데이터는 계속 로드
            }
        } else {
            console.log('✅ 학생 데이터 이미 로드됨:', window.StudentManagement.students.length, '명');
        }
        
        // 상담 요청 데이터 로드
        const requests = await getCounselingRequests(school, grade, classNum);
        
        // 상담 기록 데이터 로드
        const records = await getCounselingRecords(school, grade, classNum);
        
        // 중복 제거 및 데이터 정리
        const uniqueRequests = new Map();
        const uniqueRecords = new Map();

        
        // 요청 데이터 중복 제거
        requests.forEach(request => {
            const key = `${request.studentName}_${request.date}_${request.topic}`;
            if (!uniqueRequests.has(key) || request.id) {
                uniqueRequests.set(key, request);
            }
        });
        
        // 기록 데이터 중복 제거 및 유효성 검사 (최신 updatedAt 우선)
        let deletedCount = 0;
        let duplicateCount = 0;
        
        for (const record of records) {
            // 필수 필드 검증
            if (!record.studentName || !record.date || !record.id) {
                continue;
            }

            // Firebase에서 실제 존재 여부 확인 (삭제된 문서 제외)
            try {
                const docRef = window.doc(window.db, "counselingRecords", record.id);
                const docSnapshot = await window.getDoc(docRef);
                
                if (!docSnapshot.exists()) {
                    deletedCount++;
                    continue;
                }
            } catch (error) {
                continue;
            }

            const key = record.id;
            
            if (!uniqueRecords.has(key)) {
                uniqueRecords.set(key, record);
            } else {
                duplicateCount++;
                // 🔧 중복 발견 시 최신 updatedAt을 가진 것을 선택
                const existing = uniqueRecords.get(key);
                const existingTime = new Date(existing.updatedAt || existing.createdAt || 0);
                const newTime = new Date(record.updatedAt || record.createdAt || 0);
                
                if (newTime > existingTime) {
                    uniqueRecords.set(key, record);
                }
            }
        }
        
        // 정리된 데이터를 상태에 저장
        CounselingState.counselingRequests = Array.from(uniqueRequests.values());
        CounselingState.counselingRecords = Array.from(uniqueRecords.values());
        
        console.log('📊 상담 데이터 로드 완료:', {
            requests: CounselingState.counselingRequests.length,
            records: CounselingState.counselingRecords.length
        });

        // 정리 작업 요약 (필요한 경우에만)
        if (deletedCount > 0 || duplicateCount > 0) {
            console.log('🧹 데이터 정리 완료:', {
                삭제된일정: deletedCount,
                중복제거: duplicateCount
            });
        }
        
    } catch (error) {
        console.error('❌ 상담 데이터 로드 오류:', error);
        // 오류 발생 시 빈 배열로 초기화
        CounselingState.counselingRequests = [];
        CounselingState.counselingRecords = [];
    }
}

/**
 * 메인 UI 렌더링
 */
function renderMainUI() {
    const contentArea = document.getElementById('tab-content');

    contentArea.innerHTML = `
        <div class="counseling-main-container" style="min-height: calc(100vh - 250px);">
            <!-- 헤더 -->
            <div class="counseling-header teacher-header-unified app-shell__teacher-header">
                <div class="header-content">
                    <div class="header-text">
                        <h2><i class='bx bx-conversation'></i> 상담 관리</h2>
                        <p>학생들의 마음 상담을 관리해보세요</p>
                    </div>
                </div>
                <div class="header-stats">
                    <div class="stat-item">
                        <div class="stat-number" style="color: #FFFFFF !important; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5) !important; font-weight: 700 !important;">${getNewRequestsCount()}</div>
                        <div class="stat-label" style="color: #FFFFFF !important; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4) !important; font-weight: 600 !important;">새 요청</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-number" style="color: #FFFFFF !important; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5) !important; font-weight: 700 !important;">${getTodayScheduleCount()}</div>
                        <div class="stat-label" style="color: #FFFFFF !important; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4) !important; font-weight: 600 !important;">오늘 일정</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-number" style="color: #FFFFFF !important; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5) !important; font-weight: 700 !important;">${getMonthlyCount()}</div>
                        <div class="stat-label" style="color: #FFFFFF !important; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4) !important; font-weight: 600 !important;">이번 달</div>
                    </div>
                </div>
            </div>

            <!-- 탭 네비게이션 -->
            <div class="counseling-tabs">
                <button class="tab-btn active" data-view="requests" onclick="switchCounselingView('requests')">
                    <i class="icon">📬</i>
                    <span>상담 요청함</span>
                    ${getNewRequestsCount() > 0 ? `<span class="badge">${getNewRequestsCount()}</span>` : ''}
                </button>
                <button class="tab-btn" data-view="schedule" onclick="switchCounselingView('schedule')">
                    <i class="icon">📅</i>
                    <span>월간 일정</span>
                </button>
                <button class="tab-btn" data-view="records" onclick="switchCounselingView('records')">
                    <i class="icon">📝</i>
                    <span>상담 기록</span>
                </button>
            </div>

            <!-- 콘텐츠 영역 -->
            <div class="counseling-content" id="counseling-content">
                ${renderRequestsView()}
            </div>
        </div>
    `;
}

/**
 * 상담 요청함 뷰 렌더링 (2열 레이아웃)
 */
function renderRequestsView() {
    const pendingRequests = CounselingState.counselingRequests.filter(r => r.status === 'requested');

    if (pendingRequests.length === 0) {
        return `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <h3>새로운 상담 요청이 없어요</h3>
                <p>학생들이 상담을 요청하면 여기에 표시됩니다</p>
            </div>
        `;
    }

    // 긴급도별로 정렬 (긴급 → 일반)
    pendingRequests.sort((a, b) => {
        const urgencyOrder = { 'urgent': 3, 'high': 2, 'normal': 1 };
        return (urgencyOrder[b.urgency] || 1) - (urgencyOrder[a.urgency] || 1);
    });

    return `
        <div class="requests-container">
            <div class="requests-header">
                <h3>📬 새로운 상담 요청 (${pendingRequests.length}건)</h3>
                <div class="requests-actions">
                    <button class="btn btn-outline" onclick="refreshRequests()">
                        <i class="icon">🔄</i> 새로고침
                    </button>
                    <button class="btn btn-success" onclick="handleShowScheduleForm()">
                        ➕ 새 상담 예약
                    </button>
                </div>
            </div>

            <div class="requests-grid">
                ${pendingRequests.map(request => renderRequestCard(request)).join('')}
            </div>
        </div>
    `;
}

/**
 * 상담 요청 카드 렌더링 (시간 처리 개선)
 */
function renderRequestCard(request) {
    const urgencyClass = request.urgency || 'normal';
    const urgencyText = getUrgencyText(request.urgency);

    // 시간 정보 우선순위: createdAt > date > clientTimestamp
    let timeSource = request.createdAt || request.date;

    // 만약 timeSource가 날짜만 있는 형식이면 (YYYY-MM-DD), 시간을 추가
    if (timeSource && !timeSource.includes('T') && !timeSource.includes(' ')) {
        // 날짜만 있는 경우, 오전 9시로 가정 (기본값)
        timeSource = timeSource + 'T09:00:00.000Z';
    }

    const timeAgo = getTimeAgo(timeSource);
    const actualDate = formatActualDate(timeSource);

    // 실시간으로 학생 정보 조회하여 최신 이름 가져오기
    let displayName = request.studentName;
    if (window.StudentManagement && window.StudentManagement.students) {
        const student = window.StudentManagement.students.find(s => 
            s.school === request.school &&
            String(s.grade) === String(request.grade) &&
            String(s.class) === String(request.class) &&
            s.number === request.studentNumber
        );
        if (student) {
            displayName = student.name; // 최신 이름 사용
        }
    }

    return `
        <div class="counseling-request-card-new ${urgencyClass}" data-request-id="${request.id || request.date}">
            <!-- 카드 헤더 -->
            <div class="card-header-new">
                <div class="student-info-new">
                    ${getStudentAvatarWithStyle(displayName, request.studentNumber, 'student-avatar-new')}
                    <span class="student-name-new">${request.studentNumber}번 ${displayName}</span>
                    <span class="urgency-badge-new ${urgencyClass}">${urgencyText}</span>
                </div>
                <div class="card-actions-new">
                    <span class="time-display-new">${timeAgo}</span>
                    <button class="delete-btn-new" onclick="deleteRequest('${request.id || request.date}')" title="삭제">
                        ✖️
                    </button>
                </div>
            </div>

            <!-- 카드 콘텐츠 -->
            <div class="card-content-new">
                <div class="info-row-new">
                    <span class="info-label-new">상담주제:</span>
                    <span class="info-value-new">${request.topic || '일반 상담'}</span>
                    ${request.emotion ? `
                        <span class="emotion-compact">
                            ${getEmotionIcon(request.emotion)} ${request.emotion}
                            ${request.intensity ? `<span class="intensity-compact">(${request.intensity}/5)</span>` : ''}
                        </span>
                    ` : ''}
                </div>

                ${request.reason ? `
                    <div class="request-content-new">
                        "${request.reason}"
                    </div>
                ` : ''}

                <div class="date-info-new">
                    ${actualDate}
                </div>
            </div>

            <!-- 일정잡기 버튼 -->
            <button class="schedule-btn-new" onclick="scheduleRequest('${request.id || request.date}')">
                📅 일정잡기
            </button>
        </div>
    `;
}

/**
 * 실제 신청 날짜 포맷 (더 정확하게)
 */
function formatActualDate(dateString) {
    if (!dateString) return '시간 정보 없음';

    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();

    const period = hours >= 12 ? '오후' : '오전';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);

    return `${year}.${month}.${day} ${period} ${displayHours}:${minutes.toString().padStart(2, '0')} 신청`;
}

/**
 * 시간차 계산 (개선된 버전)
 */
function getTimeAgo(dateString) {
    if (!dateString) return '시간 정보 없음';

    try {
        const date = new Date(dateString);

        // 유효하지 않은 날짜 체크
        if (isNaN(date.getTime())) {
            console.warn('유효하지 않은 날짜:', dateString);
            return '시간 정보 오류';
        }

        const now = new Date();
        const diffMs = now - date;

        // 음수인 경우 (미래 시간) 처리
        if (diffMs < 0) {
            return '방금 전';
        }

        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays > 0) return `${diffDays}일 전`;
        if (diffHours > 0) return `${diffHours}시간 전`;
        if (diffMinutes > 0) return `${diffMinutes}분 전`;
        return '방금 전';

    } catch (error) {
        console.error('시간 계산 오류:', error, dateString);
        return '시간 정보 오류';
    }
}

/**
 * 월간 캘린더 뷰 렌더링
 */
function renderScheduleView() {
    return `
        <div class="schedule-container">
            <div class="schedule-header">
                <h3>📅 월간 상담 일정</h3>
                <div class="calendar-navigation">
                    <button class="btn btn-sm" onclick="changeMonth(-1)">◀ 이전 달</button>
                    <span class="current-month">${CounselingState.currentYear}년 ${CounselingState.currentMonth + 1}월</span>
                    <button class="btn btn-sm" onclick="changeMonth(1)">다음 달 ▶</button>
                </div>
            </div>

            <!-- 범례와 새 상담 예약 버튼을 달력 위쪽으로 이동 -->
            <div class="schedule-legend-top">
                <div class="schedule-legend">
                    <div class="legend-item">
                        <span class="legend-color scheduled"></span>
                        <span>예정된 상담</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-color completed"></span>
                        <span>완료된 상담</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-color pending"></span>
                        <span>미완료 상담</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-color today"></span>
                        <span>오늘</span>
                    </div>
                </div>
                <div class="quick-actions-top">
                    <button class="btn btn-primary" onclick="handleShowScheduleForm()">
                        ➕ 새 상담 예약
                    </button>
                </div>
            </div>

            <div class="schedule-content">
                <div class="calendar-container">
                    ${renderMonthlyCalendar()}
                </div>
            </div>
        </div>
    `;
}

/**
 * 월간 캘린더 렌더링 (상담 진행 기능 추가)
 */
function renderMonthlyCalendar() {
    const year = CounselingState.currentYear;
    const month = CounselingState.currentMonth;

    // 해당 월의 첫째 날과 마지막 날
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // 캘린더 시작 날짜 (일요일부터 시작)
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    // 오늘 날짜
    const today = new Date();
    const todayStr = formatDate(today);

    let html = `
        <div class="calendar-grid-v2">
            <div class="calendar-header-compact" style="display: grid; grid-template-columns: repeat(7, 1fr); background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                <div class="day-header-compact sunday" style="padding: 4px 2px !important; text-align: center; font-weight: 700; font-size: 0.8rem; color: #ff6b6b !important; min-height: 24px !important; height: 24px !important; line-height: 16px;">일</div>
                <div class="day-header-compact" style="padding: 4px 2px !important; text-align: center; font-weight: 600; font-size: 0.8rem; color: white; min-height: 24px !important; height: 24px !important; line-height: 16px;">월</div>
                <div class="day-header-compact" style="padding: 4px 2px !important; text-align: center; font-weight: 600; font-size: 0.8rem; color: white; min-height: 24px !important; height: 24px !important; line-height: 16px;">화</div>
                <div class="day-header-compact" style="padding: 4px 2px !important; text-align: center; font-weight: 600; font-size: 0.8rem; color: white; min-height: 24px !important; height: 24px !important; line-height: 16px;">수</div>
                <div class="day-header-compact" style="padding: 4px 2px !important; text-align: center; font-weight: 600; font-size: 0.8rem; color: white; min-height: 24px !important; height: 24px !important; line-height: 16px;">목</div>
                <div class="day-header-compact" style="padding: 4px 2px !important; text-align: center; font-weight: 600; font-size: 0.8rem; color: white; min-height: 24px !important; height: 24px !important; line-height: 16px;">금</div>
                <div class="day-header-compact saturday" style="padding: 4px 2px !important; text-align: center; font-weight: 700; font-size: 0.8rem; color: #4dabf7 !important; min-height: 24px !important; height: 24px !important; line-height: 16px;">토</div>
            </div>
            <div class="calendar-body-v2">
    `;

    // 6주간 표시
    for (let week = 0; week < 6; week++) {
        html += '<div class="calendar-week-v2">';

        for (let day = 0; day < 7; day++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + (week * 7) + day);

            const dateStr = formatDate(currentDate);
            const isCurrentMonth = currentDate.getMonth() === month;
            const isToday = dateStr === todayStr;
            const isPast = currentDate < today && !isToday;
            const isWeekend = day === 0 || day === 6;

            // 해당 날짜의 상담 일정 가져오기 (시간순 정렬)
            const daySchedules = CounselingState.counselingRecords
                .filter(record => record.date === dateStr)
                .map(record => {
                    // 상담 상태를 동적으로 계산
                    const actualStatus = getConsultationStatus(record.date, record.status === 'completed');
                    return { ...record, status: actualStatus };
                })
                .sort((a, b) => {
                    // 시간을 비교하여 정렬 (08:30, 09:00, 10:30 순서)
                    return a.time.localeCompare(b.time);
                });

            let dayClass = 'calendar-day-v2';
            if (!isCurrentMonth) dayClass += ' other-month';
            if (isToday) dayClass += ' today';
            if (isPast) dayClass += ' past';
            if (isWeekend) dayClass += ' weekend';
            if (daySchedules.length > 0) dayClass += ' has-schedule';

            // 상담 일정 개수에 따른 표시자 (미완료된 상담만)
            let scheduleIndicator = '';
            if (daySchedules.length > 0) {
                const scheduledCount = daySchedules.filter(s => s.status === 'scheduled').length;
                
                // 예정된 상담이 있는 경우만 표시
                if (scheduledCount > 0) {
                    scheduleIndicator = `<div class="schedule-indicator scheduled">${scheduledCount}</div>`;
                }
            }

            html += `
                <div class="${dayClass}" data-date="${dateStr}" onclick="selectCalendarDate('${dateStr}')">
                    <div class="day-number-v2">
                        ${currentDate.getDate()}
                        ${scheduleIndicator}
                    </div>
                    <div class="day-schedules-v2">
                        ${daySchedules.slice(0, 2).map(schedule => `
                            <div class="schedule-item-v2 ${schedule.status}" 
                                 onclick="event.stopPropagation(); handleScheduleClick('${schedule.id}', '${schedule.status}')" 
                                 title="${schedule.studentName} - ${schedule.topic}">
                                <div class="schedule-content-inline">
                                    <span class="schedule-time-v2">${schedule.time}</span>
                                    <span class="schedule-student-v2">${schedule.studentName}</span>
                                </div>
                                <div class="schedule-status-dot ${schedule.status}"></div>
                            </div>
                        `).join('')}
                        ${daySchedules.length > 2 ? `
                            <div class="schedule-more-v2" onclick="event.stopPropagation(); showDaySchedules('${dateStr}')">
                                +${daySchedules.length - 2}개 더
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        html += '</div>';
    }

    html += '</div></div>';

    return html;
}

/**
 * 캘린더의 상담 일정 클릭 처리
 */
function handleScheduleClick(scheduleId, status) {
    const schedule = CounselingState.counselingRecords.find(r => r.id === scheduleId);

    if (!schedule) {
        showAlert('상담 일정을 찾을 수 없습니다.');
        return;
    }

    // 상담 날짜가 지났는지 확인
    const scheduleDate = new Date(schedule.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    scheduleDate.setHours(0, 0, 0, 0);
    const isPastDate = scheduleDate < today;

    if (status === 'scheduled') {
        if (isPastDate) {
            // 지난 날짜의 예정된 상담 → 상담 기록 작성 (늦은 기록)
            showConductCounselingModal(schedule, true); // 두 번째 매개변수로 지난 상담임을 표시
        } else {
            // 예정된 상담 → 상담 진행
            showConductCounselingModal(schedule);
        }
    } else if (status === 'pending') {
        // 미완료 상담 → 상담 기록 작성 (늦은 기록)
        showConductCounselingModal(schedule, true);
    } else if (status === 'completed') {
        // 완료된 상담 → 기록 보기/수정
        showCompletedCounselingModal(schedule);
    }
}

/**
 * 상담 진행 모달 표시 (개선된 컴팩트 UI)
 */
function showConductCounselingModal(schedule, isPastCounseling = false) {
    const modalContent = `
        <div class="counseling-conduct-container-v2">
            <!-- 헤더 정보 (한 줄로 압축) -->
            <div class="conduct-header">
                <div class="student-basic">
                    ${getStudentAvatarWithStyle(schedule.studentName, schedule.studentNumber, 'student-emoji')}
                    <div class="student-info">
                        <h3>${schedule.studentNumber}번 ${schedule.studentName}</h3>
                        <span class="topic-label">${schedule.topic}</span>
                    </div>
                </div>
                <div class="datetime-info">
                    <div class="date-time">
                        ${formatDateKorean(schedule.date)} ${schedule.time}
                        ${isPastCounseling ? '<span style="color: #ff6b6b; font-size: 0.9em; margin-left: 8px;">(늦은 기록)</span>' : ''}
                    </div>
                    <div class="location">📍 ${schedule.location}</div>
                </div>
            </div>

            <!-- 사전 준비사항 표시 -->
            ${schedule.preparation ? `
                <div class="preparation-info">
                    <div class="prep-header">
                        <span class="prep-icon">📋</span>
                        <span class="prep-title">사전 준비사항</span>
                    </div>
                    <div class="prep-content">${schedule.preparation}</div>
                </div>
            ` : ''}

            <!-- 추가 정보 (있는 경우만 표시) -->
            ${(schedule.originalEmotion || schedule.originalReason) ? `
                <div class="context-info">
                    ${schedule.originalEmotion ? `
                        <span class="context-item">
                            <span class="context-icon">💭</span>
                            <span class="context-text">감정: ${getEmotionIcon(schedule.originalEmotion)} ${schedule.originalEmotion}</span>
                        </span>
                    ` : ''}
                    ${schedule.originalReason ? `
                        <span class="context-item">
                            <span class="context-icon">💬</span>
                            <span class="context-text">"${schedule.originalReason}"</span>
                        </span>
                    ` : ''}
                </div>
            ` : ''}

            <!-- 상담 기록 폼 (컴팩트 레이아웃) -->
            <form onsubmit="submitCounselingConduct(event, '${schedule.id}')">
                <div class="conduct-form">
                    <!-- 상담 내용 (전체 폭) -->
                    <div class="form-section">
                        <label class="section-label">상담 내용 요약 <span class="required">*</span></label>
                        <textarea name="summary" rows="3" 
                                  placeholder="오늘 상담한 주요 내용을 간단히 작성해주세요" required></textarea>
                    </div>

                    <!-- 결과 및 평가 (2열) -->
                    <div class="form-row">
                        <div class="form-col">
                            <label>상담 결과 <span class="required">*</span></label>
                            <select name="result" required>
                                <option value="">선택하세요</option>
                                <option value="resolved">✅ 문제 해결됨</option>
                                <option value="improved">📈 개선됨</option>
                                <option value="ongoing">👀 지속 관찰 필요</option>
                                <option value="follow-up">🔄 추가 상담 필요</option>
                            </select>
                        </div>
                        <div class="form-col">
                            <label>학생 상태</label>
                            <select name="studentCondition">
                                <option value="">선택하세요</option>
                                <option value="excellent">😊 매우 좋음</option>
                                <option value="good">🙂 좋음</option>
                                <option value="normal">😐 보통</option>
                                <option value="concern">😟 우려</option>
                                <option value="serious">😰 심각</option>
                            </select>
                        </div>
                    </div>

                    <!-- 메모 및 후속 조치 -->
                    <div class="form-row">
                        <div class="form-col">
                            <label>추가 메모</label>
                            <textarea name="notes" rows="2" 
                                      placeholder="특이사항, 학부모 상담 필요 여부 등"></textarea>
                        </div>
                        <div class="form-col">
                            <label>다음 상담 예정일</label>
                            <input type="date" name="nextDate" min="${getCurrentDate()}">
                            <small class="form-hint">추가 상담이 필요한 경우만</small>
                        </div>
                    </div>
                </div>

                <div class="conduct-actions">
                    <button type="submit" class="btn-conduct-primary">
                        ✅ 상담 완료
                    </button>
                    <button type="button" class="btn-conduct-danger" onclick="deleteScheduledRecord('${schedule.id}')">
                        🗑️ 일정 삭제
                    </button>
                    <button type="button" class="btn-conduct-cancel" onclick="hideModal()">
                        닫기
                    </button>
                </div>
            </form>
        </div>
    `;

    showModal(isPastCounseling ? '상담 기록 작성 (늦은 기록)' : '상담 진행', modalContent, 'medium');
}

/**
 * 완료된 상담 보기 모달
 */
function showCompletedCounselingModal(schedule) {
    const modalContent = `
        <div class="counseling-view-container">
            <h3>📋 상담 기록 보기</h3>

            <div class="schedule-info-card completed">
                ${getStudentAvatarWithStyle(schedule.studentName, schedule.studentNumber, 'schedule-avatar')}
                <div class="schedule-details">
                    <h4>${schedule.studentNumber}번 ${schedule.studentName}</h4>
                    <p><strong>일시:</strong> ${formatDateKorean(schedule.date)} ${schedule.time}</p>
                    <p><strong>장소:</strong> ${schedule.location}</p>
                    <p><strong>주제:</strong> ${schedule.topic}</p>
                </div>
            </div>

            <div class="record-details">
                <div class="detail-item">
                    <strong>상담 내용:</strong>
                    <p>${schedule.summary || '기록 없음'}</p>
                </div>

                <div class="detail-item">
                    <strong>상담 결과:</strong>
                    <p>${getResultText(schedule.result)}</p>
                </div>

                ${schedule.studentCondition ? `
                    <div class="detail-item">
                        <strong>학생 상태:</strong>
                        <p>${getConditionText(schedule.studentCondition)}</p>
                    </div>
                ` : ''}

                ${schedule.notes ? `
                    <div class="detail-item">
                        <strong>특이사항:</strong>
                        <p>${schedule.notes}</p>
                    </div>
                ` : ''}
            </div>

            <div class="form-actions">
                <button class="btn btn-outline" onclick="editCounselingRecord('${schedule.id}')">
                    ✏️ 기록 수정
                </button>
                ${schedule.followUpNeeded ? `
                    <button class="btn btn-primary" onclick="scheduleFollowUp('${schedule.id}')">
                        📅 추가 상담 예약
                    </button>
                ` : ''}
                <button class="btn btn-danger" onclick="deleteCompletedRecord('${schedule.id}')">
                    🗑️ 기록 삭제
                </button>
                <button class="btn btn-secondary" onclick="hideModal()">
                    닫기
                </button>
            </div>
        </div>
    `;

    showModal('상담 기록', modalContent, 'medium');
}

/**
 * 상담 진행 완료 제출 (오류 수정 버전)
 */
async function submitCounselingConduct(event, scheduleId) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('상담 기록 저장 중...');

    try {
        // 먼저 해당 문서가 존재하는지 확인
        const scheduleDoc = window.doc(window.db, "counselingRecords", scheduleId);
        const docSnap = await window.getDoc(scheduleDoc);

        if (!docSnap.exists()) {
            // 문서가 없으면 에러 메시지 표시
            throw new Error('상담 기록을 찾을 수 없습니다. 다시 시도해주세요.');
        }

        // 문서가 존재하면 업데이트
        await window.updateDoc(scheduleDoc, {
            status: 'completed',
            summary: data.summary,
            result: data.result,
            studentCondition: data.studentCondition || null,
            notes: data.notes || null,
            followUpNeeded: data.result === 'follow-up',
            nextDate: data.nextDate || null,
            completedAt: new Date().toISOString(),
            updatedBy: TeacherDashboard.teacherInfo?.name || 'Unknown'
        });

        showAlert('상담이 완료되었습니다!');
        hideModal();

        // 데이터 새로고침
        const teacherInfo = TeacherDashboard.teacherInfo;
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        // 월간 캘린더 뷰로 이동
        switchCounselingView('schedule');

        // 헤더 통계 즉시 업데이트
        updateHeaderStats();

        // 1.5초 후 상담 기록 탭으로 이동
        setTimeout(() => {
            switchCounselingView('records');
        }, 1500);

    } catch (error) {
        console.error('상담 완료 처리 오류:', error);

        // 더 구체적인 에러 메시지 제공
        if (error.code === 'not-found') {
            showAlert('상담 기록을 찾을 수 없습니다. 페이지를 새로고침하고 다시 시도해주세요.');
        } else if (error.code === 'permission-denied') {
            showAlert('권한이 없습니다. 다시 로그인해주세요.');
        } else {
            showAlert(`처리 중 오류가 발생했습니다: ${error.message}`);
        }
    } finally {
        hideLoading();
    }
}

/**
 * 상담 결과 텍스트 변환
 */
function getResultText(result) {
    const texts = {
        resolved: '문제 해결됨',
        improved: '개선됨',
        ongoing: '지속 관찰 필요',
        'follow-up': '추가 상담 필요'
    };
    return texts[result] || result;
}

/**
 * 학생 상태 텍스트 변환
 */
function getConditionText(condition) {
    const texts = {
        excellent: '😊 매우 좋음',
        good: '🙂 좋음',
        normal: '😐 보통',
        concern: '😟 우려',
        serious: '😰 심각'
    };
    return texts[condition] || condition;
}

/**
 * 상담 기록 뷰 렌더링
 */
function renderRecordsView() {
    // 현재 보고 있는 월 (기본값: 이번 달)
    if (!CounselingState.recordsCurrentYear) {
        const now = new Date();
        CounselingState.recordsCurrentYear = now.getFullYear();
        CounselingState.recordsCurrentMonth = now.getMonth();
    }

    // 해당 월의 완료된 상담 기록만 필터링
    const monthlyRecords = CounselingState.counselingRecords
        .filter(record => {
            if (record.status !== 'completed') return false;
            
            const recordDate = new Date(record.date);
            return recordDate.getFullYear() === CounselingState.recordsCurrentYear &&
                   recordDate.getMonth() === CounselingState.recordsCurrentMonth;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date)); // 오름차순 정렬

    const monthName = getMonthName(CounselingState.recordsCurrentYear, CounselingState.recordsCurrentMonth);

    if (monthlyRecords.length === 0) {
        return `
            <div class="records-container">
                <div class="records-header-with-nav">
                    <div class="records-title-with-nav">
                        <div class="records-nav-section">
                            <button class="nav-btn" onclick="changeRecordsMonth(-1)">◀</button>
                            <h3>📝 ${monthName} 상담 기록</h3>
                            <button class="nav-btn" onclick="changeRecordsMonth(1)">▶</button>
                        </div>
                        <div class="records-filter">
                            <select onchange="filterRecordsByType(this.value)">
                                <option value="all">전체 보기</option>
                                <option value="follow-up">추가 상담 필요</option>
                                <option value="resolved">문제 해결됨</option>
                                <option value="improved">개선됨</option>
                                <option value="ongoing">지속 관찰</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <h3>${monthName}에 완료된 상담 기록이 없어요</h3>
                    <p>다른 월을 확인해보세요</p>
                </div>
            </div>
        `;
    }

    return `
        <div class="records-container">
            <div class="records-header-with-nav">
                <div class="records-title-with-nav">
                    <div class="records-nav-section">
                        <button class="nav-btn" onclick="changeRecordsMonth(-1)">◀</button>
                        <div class="records-title-section">
                            <h3>📝 ${monthName} 상담 기록 (${monthlyRecords.length}건)</h3>
                        </div>
                        <button class="nav-btn" onclick="changeRecordsMonth(1)">▶</button>
                    </div>
                    <div class="records-filter">
                        <select onchange="filterRecordsByType(this.value)">
                            <option value="all">전체 보기</option>
                            <option value="follow-up">추가 상담 필요</option>
                            <option value="resolved">문제 해결됨</option>
                            <option value="improved">개선됨</option>
                            <option value="ongoing">지속 관찰</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="records-grid">
                ${monthlyRecords.map(record => renderRecordCard(record)).join('')}
            </div>
        </div>
    `;
}

/**
 * 상담 기록 카드 렌더링 (디자인 개선)
 */
function renderRecordCard(record) {
    const statusClass = record.followUpNeeded ? 'follow-up' : 'completed';
    
    // 상담주제에 맞는 아이콘 가져오기
    function getTopicIcon(topic) {
        const topicIcons = {
            "감정문제": "😊",
            "친구관계": "👫", 
            "학업어려움": "📚",
            "가족문제": "👪",
            "진로상담": "🚀",
            "기타": "✨"
        };
        return topicIcons[topic] || "💬";
    }

    // 실시간으로 학생 정보 조회하여 최신 이름 가져오기
    let displayName = record.studentName;
    if (window.StudentManagement && window.StudentManagement.students) {
        const student = window.StudentManagement.students.find(s => 
            s.school === record.school &&
            String(s.grade) === String(record.grade) &&
            String(s.class) === String(record.class) &&
            s.number === record.studentNumber
        );
        if (student) {
            displayName = student.name; // 최신 이름 사용
        }
    }

    return `
        <div class="record-card-horizontal ${statusClass}" data-record-id="${record.id}">
            <!-- 왼쪽: 학생 정보 (세로 가운데 정렬) -->
            <div class="record-left-section">
                <div class="student-info-horizontal">
                    ${getStudentAvatarWithStyle(displayName, record.studentNumber, 'student-avatar-medium')}
                    <div class="student-details-horizontal">
                        <h4 class="student-name-horizontal">${record.studentNumber}번 ${displayName}</h4>
                        <span class="record-date-horizontal">${formatDateKorean(record.date)} ${record.time || '시간미기록'}</span>
                    </div>
                </div>
            </div>

            <!-- 중간: 상담 내용 -->
            <div class="record-middle-section">
                <div class="topic-result-row">
                    <!-- 상담주제 (아이콘 + 흰색 텍스트) -->
                    <div class="topic-badge-horizontal">
                        <span class="topic-icon">${getTopicIcon(record.topic)}</span>
                        <span class="topic-text">${record.topic}</span>
                    </div>
                    
                    <!-- 상담결과 (주제 오른쪽) -->
                    ${record.result ? `
                        <div class="result-badge-horizontal">
                            ${getResultIcon(record.result)} ${getResultText(record.result)}
                        </div>
                    ` : ''}
                </div>
                
                <div class="summary-content-horizontal">
                    <p class="summary-text-horizontal">${record.summary || '상담 내용이 기록되지 않았습니다.'}</p>
                </div>
            </div>

            <!-- 오른쪽: 액션 버튼들 -->
            <div class="record-right-section">
                <div class="record-actions-horizontal">
                    <button class="btn-action primary" onclick="viewRecordDetailModal('${record.id}')" title="상세보기">
                        📄 상세보기
                    </button>
                    
                    ${record.followUpNeeded ? `
                        <button class="btn-action secondary" onclick="scheduleFollowUp('${record.id}')" title="추가 상담">
                            📅 추가상담
                        </button>
                    ` : ''}
                    
                    <button class="btn-action danger" onclick="deleteRecord('${record.id}')" title="기록 삭제">
                        🗑️
                    </button>
                </div>
                
                <!-- 후속조치 알림 -->
                ${record.followUpNeeded ? `
                    <div class="followup-indicator">
                        <span class="followup-text">추가 상담 필요</span>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * 뷰 전환
 */
function switchCounselingView(viewName) {
    // 탭 버튼 활성화 상태 변경
    document.querySelectorAll('.counseling-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === viewName) {
            btn.classList.add('active');
        }
    });

    // 상태 업데이트
    CounselingState.viewMode = viewName;

    // 콘텐츠 렌더링
    const contentArea = document.getElementById('counseling-content');
    if (!contentArea) return;

    switch(viewName) {
        case 'requests':
            contentArea.innerHTML = renderRequestsView();
            break;
        case 'schedule':
            contentArea.innerHTML = renderScheduleView();
            break;
        case 'records':
            contentArea.innerHTML = renderRecordsView();
            break;
        default:
            contentArea.innerHTML = renderRequestsView();
    }
}

/**
 * 상담 요청 삭제
 */
async function deleteRequest(requestId) {
    const request = CounselingState.counselingRequests.find(r => 
        (r.id || r.date) === requestId
    );

    if (!request) {
        showAlert('상담 요청을 찾을 수 없습니다.');
        return;
    }

    const confirmDelete = confirm(`${request.studentName} 학생의 상담 요청을 삭제하시겠습니까?\n\n주제: ${request.topic}\n\n⚠️ 삭제하면 복구할 수 없습니다.`);

    if (!confirmDelete) return;

    showLoading('요청 삭제 중...');

    try {
        // Firebase에서 삭제
        if (request.id) {
            const requestDoc = window.doc(window.db, "counselingRequests", request.id);
            await window.deleteDoc(requestDoc);
        }

        hideLoading();
        showAlert('상담 요청이 삭제되었습니다.');
        
        // 상담 데이터만 새로고침
        const teacherInfo = TeacherDashboard.teacherInfo;
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );
        
        // UI 업데이트
        updateHeaderStats();
        switchCounselingView('requests');

    } catch (error) {
        console.error('상담 요청 삭제 오류:', error);
        hideLoading();
        showAlert('삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 상담 일정 잡기
 */
async function scheduleRequest(requestId) {
    const request = CounselingState.counselingRequests.find(r => 
        (r.id || r.date) === requestId
    );

    if (!request) {
        showAlert('상담 요청을 찾을 수 없습니다.');
        return;
    }

    // 선택된 요청 저장
    CounselingState.selectedRequest = request;

    // 상담 폼 표시
    showCounselingForm(request, false);
}

/**
 * 즉시 상담 시작
 */
async function startImmediateCounseling(requestId) {
    const request = CounselingState.counselingRequests.find(r => 
        (r.id || r.date) === requestId
    );

    if (!request) {
        showAlert('상담 요청을 찾을 수 없습니다.');
        return;
    }

    // 즉시 상담 기록 작성 폼 표시
    showCounselingForm(request, true);
}

/**
 * 새 상담 예약 폼 표시
 */
async function showScheduleForm(selectedDate = null) {
    // 학생 옵션을 먼저 로드
    const studentOptions = await getStudentOptions();
    
    // 날짜 설정: 선택된 날짜가 있으면 해당 날짜, 없으면 오늘 날짜
    const defaultDate = selectedDate || getCurrentDate();
    
    const modalContent = `
        <div class="counseling-form-container">
            <form onsubmit="submitNewSchedule(event)">
                <div class="form-group">
                    <label>학생 선택 <span class="required">*</span></label>
                    <select name="student" required>
                        <option value="">학생을 선택하세요</option>
                        ${studentOptions}
                    </select>
                </div>

                <div class="form-group">
                    <label>상담 주제 <span class="required">*</span></label>
                    <select name="topic" required>
                        <option value="">선택하세요</option>
                        ${getCounselingTopicOptions()}
                    </select>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>상담 날짜 <span class="required">*</span></label>
                        <input type="date" name="date" required 
                               value="${defaultDate}">
                    </div>

                    <div class="form-group">
                        <label>상담 시간 <span class="required">*</span></label>
                        <select name="time" required>
                            ${getTimeOptions()}
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label>상담 장소</label>
                    <input type="text" name="location" value="교실" required>
                </div>

                <div class="form-group">
                    <label>사전 준비사항</label>
                    <textarea name="preparation" rows="3" 
                              placeholder="상담 전 준비할 내용이나 전달사항"></textarea>
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        📅 일정 등록
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        취소
                    </button>
                </div>
            </form>
        </div>
    `;

    showModal('새 상담 예약', modalContent, 'medium');
}

/**
 * 상담 주제 옵션 생성 (학생용과 동일)
 */
function getCounselingTopicOptions() {
    const topics = [
        { value: "감정문제", icon: "😊", text: "감정 문제" },
        { value: "친구관계", icon: "👫", text: "친구 관계" },
        { value: "학업어려움", icon: "📚", text: "학업 어려움" },
        { value: "가족문제", icon: "👪", text: "가족 문제" },
        { value: "진로상담", icon: "🚀", text: "진로 상담" },
        { value: "기타", icon: "✨", text: "기타" }
    ];

    return topics.map(topic => 
        `<option value="${topic.value}">${topic.icon} ${topic.text}</option>`
    ).join('');
}

/**
 * 상담 폼 표시
 */
function showCounselingForm(request, isImmediate = false) {
    const modalContent = `
        <div class="counseling-form-container">
            <div class="student-info-card">
                <div class="student-avatar">${getStudentAvatar(request.studentName)}</div>
                <div class="student-details">
                    <h4>${request.studentNumber}번 ${request.studentName}</h4>
                    <p><strong>주제:</strong> ${request.topic}</p>
                    ${request.emotion ? `<p><strong>감정:</strong> ${getEmotionIcon(request.emotion)} ${request.emotion}</p>` : ''}
                    ${request.reason ? `<p><strong>이유:</strong> "${request.reason}"</p>` : ''}
                </div>
            </div>

            <form onsubmit="submitCounselingForm(event, '${request.id || request.date}', ${isImmediate})">
                ${isImmediate ? `
                    <div class="form-row">
                        <div class="form-group">
                            <label>상담 일시 <span class="required">*</span></label>
                            <input type="date" name="date" required 
                                   value="${getCurrentDate()}">
                        </div>
                        <div class="form-group">
                            <label>상담 시간 <span class="required">*</span></label>
                            <select name="time" required>
                                ${getTimeOptions(getCurrentTime())}
                            </select>
                        </div>
                    </div>
                ` : `
                    <div class="form-row">
                        <div class="form-group">
                            <label>상담 날짜</label>
                            <input type="date" name="date" required 
                                   value="${formatDate(CounselingState.selectedDate || new Date())}">
                        </div>
                        <div class="form-group">
                            <label>상담 시간</label>
                            <select name="time" required>
                                ${getTimeOptions()}
                            </select>
                        </div>
                    </div>
                `}

                <div class="form-group">
                    <label>상담 장소</label>
                    <input type="text" name="location" value="교실" required>
                </div>

                ${isImmediate ? `
                    <div class="form-group">
                        <label>상담 내용 요약</label>
                        <textarea name="summary" rows="4" 
                                  placeholder="상담 내용을 간단히 요약해주세요" required></textarea>
                    </div>

                    <div class="form-group">
                        <label>상담 결과</label>
                        <select name="result" required>
                            <option value="">선택하세요</option>
                            <option value="resolved">문제 해결됨</option>
                            <option value="improved">개선됨</option>
                            <option value="ongoing">지속 관찰 필요</option>
                            <option value="follow-up">추가 상담 필요</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>다음 상담 예정일 (추가 상담이 필요한 경우)</label>
                        <input type="date" name="nextDate" min="${getCurrentDate()}">
                    </div>
                ` : `
                    <div class="form-group">
                        <label>사전 준비사항</label>
                        <textarea name="preparation" rows="3" 
                                  placeholder="상담 전 준비할 내용이나 전달사항"></textarea>
                    </div>
                `}

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        ${isImmediate ? '✅ 상담 완료 기록' : '📅 일정 등록'}
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        취소
                    </button>
                </div>
            </form>
        </div>
    `;

    showModal(isImmediate ? '상담 기록 작성' : '상담 일정 등록', modalContent, 'medium');
}

/**
 * 새 상담 일정 제출 (ID 생성 개선)
 */
async function submitNewSchedule(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    const [studentNumber, studentName] = data.student.split('|');

    showLoading('일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;

        // 고유한 ID 생성 (타임스탬프 + 랜덤)
        const uniqueId = `counseling_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const counselingRecord = {
            studentNumber: studentNumber,
            studentName: studentName,
            school: TeacherDashboard.filters.school || teacherInfo.school,
            grade: TeacherDashboard.filters.grade || teacherInfo.grade,
            class: TeacherDashboard.filters.class || teacherInfo.class,
            teacherId: teacherInfo.id,
            teacherName: teacherInfo.name,
            date: data.date,
            time: data.time,
            location: data.location,
            topic: data.topic,
            preparation: data.preparation,
            status: 'scheduled',
            createdAt: new Date().toISOString(),
            createdBy: teacherInfo.name
        };

        // Firebase에 저장 (doc ID 명시적으로 설정)
        await window.setDoc(window.doc(window.db, "counselingRecords", uniqueId), counselingRecord);

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 데이터 새로고침
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        // 월간 캘린더 뷰로 이동
        switchCounselingView('schedule');

        // 헤더 통계 즉시 업데이트
        updateHeaderStats();

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert(`일정 등록 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

/**
 * 상담 폼 제출
 */
async function submitCounselingForm(event, requestId, isImmediate) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading(isImmediate ? '상담 기록 저장 중...' : '일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        const request = CounselingState.counselingRequests.find(r => 
            (r.id || r.date) === requestId
        );

        if (!request) {
            throw new Error('상담 요청을 찾을 수 없습니다.');
        }

        // 고유한 ID 생성
        const uniqueId = `counseling_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // 상담 기록 저장
        const counselingRecord = {
            studentNumber: request.studentNumber,
            studentName: request.studentName,
            school: request.school || TeacherDashboard.filters.school || teacherInfo.school,
            grade: request.grade || TeacherDashboard.filters.grade || teacherInfo.grade,
            class: request.class || TeacherDashboard.filters.class || teacherInfo.class,
            teacherId: teacherInfo.id,
            teacherName: teacherInfo.name,
            date: data.date,
            time: data.time,
            location: data.location,
            topic: request.topic,
            originalEmotion: request.emotion,
            originalReason: request.reason,
            status: isImmediate ? 'completed' : 'scheduled',
            createdAt: new Date().toISOString(),
            createdBy: teacherInfo.name
        };

        if (isImmediate) {
            counselingRecord.summary = data.summary;
            counselingRecord.result = data.result;
            counselingRecord.followUpNeeded = data.result === 'follow-up';
            counselingRecord.nextDate = data.nextDate;
            counselingRecord.completedAt = new Date().toISOString();
        } else {
            counselingRecord.preparation = data.preparation;
        }

        // Firebase에 저장 (고유 ID 사용)
        await window.setDoc(window.doc(window.db, "counselingRecords", uniqueId), counselingRecord);

        // 상담 요청 상태 업데이트
        if (request.id) {
            const requestDoc = window.doc(window.db, "counselingRequests", request.id);
            await window.updateDoc(requestDoc, {
                status: isImmediate ? 'completed' : 'scheduled',
                scheduledDate: data.date,
                scheduledTime: data.time,
                assignedTeacher: teacherInfo.name,
                updatedAt: new Date().toISOString()
            });
        }

        showAlert(isImmediate ? '상담이 완료되었습니다!' : '상담 일정이 등록되었습니다!');
        hideModal();

        // 데이터 새로고침
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        // 현재 뷰 새로고침 - 일정잡기 후에는 월간 캘린더로 이동
        if (isImmediate) {
            switchCounselingView('records');
        } else {
            switchCounselingView('schedule');
        }

        // 헤더 통계 즉시 업데이트
        updateHeaderStats();

        console.log('✅ 상담 일정 등록 완료:', uniqueId);
        console.log('📊 현재 로드된 상담 기록 수:', CounselingState.counselingRecords.length);
        console.log('🔍 등록된 일정 확인:', CounselingState.counselingRecords.find(r => r.id === uniqueId || r.date === data.date));

    } catch (error) {
        console.error('상담 처리 오류:', error);
        showAlert(`처리 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// =========================
// 캘린더 관련 함수들
// =========================

function changeMonth(direction) {
    CounselingState.currentMonth += direction;

    if (CounselingState.currentMonth > 11) {
        CounselingState.currentMonth = 0;
        CounselingState.currentYear++;
    } else if (CounselingState.currentMonth < 0) {
        CounselingState.currentMonth = 11;
        CounselingState.currentYear--;
    }

    switchCounselingView('schedule');
}

function selectCalendarDate(dateStr) {
    const selectedDate = new Date(dateStr);
    CounselingState.selectedDate = selectedDate;

    // 해당 날짜의 상담 일정 표시
    const daySchedules = CounselingState.counselingRecords.filter(record => 
        record.date === dateStr
    );

    if (daySchedules.length > 0) {
        const scheduleList = daySchedules.map(schedule => 
            `• ${schedule.time} - ${schedule.studentName} (${schedule.topic})`
        ).join('\n');

        showAlert(`${formatDateKorean(dateStr)} 상담 일정:\n\n${scheduleList}`);
    } else {
        const confirmAdd = confirm(`${formatDateKorean(dateStr)}에 새 상담을 예약하시겠습니까?`);
        if (confirmAdd) {
            // 선택된 날짜를 전달하여 상담 예약 폼 표시
            handleShowScheduleForm(dateStr);
        }
    }
}

// =========================
// 데이터 조회 함수들
// =========================

/**
 * 상담 요청 가져오기
 */
async function getCounselingRequests(school, grade, classNum) {
    try {
        const requestsRef = window.collection(window.db, "counselingRequests");
        let q = requestsRef;

        if (school) q = window.query(q, window.where("school", "==", school));
        if (grade) q = window.query(q, window.where("grade", "==", grade));
        if (classNum) q = window.query(q, window.where("class", "==", classNum));

        q = window.query(q, window.orderBy("date", "desc"));

        const snapshot = await window.getDocs(q);
        const requests = [];

        snapshot.forEach(doc => {
            requests.push({
                id: doc.id,
                ...doc.data()
            });
        });

        return requests;
    } catch (error) {
        console.error('상담 요청 조회 오류:', error);
        return [];
    }
}

/**
 * 상담 기록 가져오기 (정리된 버전)
 */
async function getCounselingRecords(school, grade, classNum) {
    try {
        const recordsRef = window.collection(window.db, "counselingRecords");
        const q = window.query(
            recordsRef,
            window.where("school", "==", school),
            window.where("grade", "==", grade),
            window.where("class", "==", classNum)
        );

        const snapshot = await window.getDocs(q);
        const records = [];
        const seenIds = new Set(); // 중복 제거를 위한 Set

        snapshot.forEach(doc => {
            // 문서 ID 중복 확인
            if (seenIds.has(doc.id)) {
                console.warn('중복된 상담 기록 발견:', doc.id);
                return;
            }
            
            const data = doc.data();
            
            // 기본 필수 필드 검증
            if (!data.studentName || !data.date) {
                console.warn('필수 필드가 없는 상담 기록:', doc.id, data);
                return;
            }
            
            seenIds.add(doc.id);
            records.push({
                id: doc.id,
                ...data
            });
        });

        console.log(`📊 조회된 상담 기록: ${records.length}개 (중복 제거 완료)`);
        
        return records;
        
    } catch (error) {
        console.error('상담 기록 조회 오류:', error);
        return [];
    }
}

// =========================
// 유틸리티 함수들
// =========================

function getNewRequestsCount() {
    return CounselingState.counselingRequests.filter(r => r.status === 'requested').length;
}

function getTodayScheduleCount() {
    const today = getCurrentDate();
    return CounselingState.counselingRecords.filter(r => 
        r.date === today && r.status === 'scheduled'
    ).length;
}

function getMonthlyCount() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    return CounselingState.counselingRecords.filter(r => {
        const recordDate = new Date(r.date);
        return recordDate.getMonth() === currentMonth && 
               recordDate.getFullYear() === currentYear;
    }).length;
}

function getUrgencyText(urgency) {
    const texts = {
        urgent: '긴급',
        high: '중요',
        normal: '일반'
    };
    return texts[urgency] || '일반';
}

function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays > 0) return `${diffDays}일 전`;
    if (diffHours > 0) return `${diffHours}시간 전`;
    return '방금 전';
}

function getEmotionIcon(emotion) {
    const icons = {
        // 기존 9개 감정
        '행복해': '😊',
        '편안해': '😌',
        '기대돼': '😃',
        '지루해': '😑',
        '궁금해': '🤔',
        '피곤해': '😴',
        '슬퍼': '😢',
        '화가 나': '😠',
        '걱정돼': '😰',
        
        // 새로운 3개 감정 (5-6학년용)
        '뿌듯해': '😎',
        '고민돼': '🤷‍♀️',
        '외로워': '😔'
    };
    return icons[emotion] || '😐';
}

// 학생 아바타 캐시
const studentAvatarCache = new Map();

function getStudentAvatar(studentName) {
    const avatars = ['👦', '👧', '🧒', '👶'];
    const index = studentName.charCodeAt(0) % avatars.length;
    return avatars[index];
}

/**
 * 학생의 실제 아바타 HTML 반환 (캐시된 정보 사용)
 */
function getStudentAvatarWithStyle(studentName, studentNumber, additionalClass = '') {
    const cacheKey = `${studentName}_${studentNumber}`;
    
    // 캐시에서 확인
    if (studentAvatarCache.has(cacheKey)) {
        const cached = studentAvatarCache.get(cacheKey);
        return `<div class="${additionalClass}" style="background-color: ${cached.background}; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; font-size: 1.2rem; text-align: center; line-height: 1; vertical-align: middle; position: relative; font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif; transform: translateY(-1px);">${cached.icon}</div>`;
    }
    
    // 기본 아바타 반환
    return `<div class="${additionalClass}" style="background-color: #6c5ce7; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; font-size: 1.2rem; text-align: center; line-height: 1; vertical-align: middle; position: relative; font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif; transform: translateY(-1px);">${getStudentAvatar(studentName)}</div>`;
}

/**
 * 학생 아바타 캐시 업데이트
 */
async function updateStudentAvatarCache() {
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) return;

        const studentsRef = window.collection(window.db, "students");
        const q = window.query(studentsRef,
            window.where("school", "==", teacherInfo.school),
            window.where("grade", "==", teacherInfo.grade),
            window.where("class", "==", teacherInfo.class)
        );
        
        const snapshot = await window.getDocs(q);
        
        snapshot.forEach(doc => {
            const studentData = doc.data();
            const cacheKey = `${studentData.name}_${studentData.number}`;
            
            studentAvatarCache.set(cacheKey, {
                icon: studentData.avatar ? getAvatarIcon(studentData.avatar) : getStudentAvatar(studentData.name),
                background: studentData.theme ? getThemeColor(studentData.theme) : '#6c5ce7',
                hasCustom: !!(studentData.avatar && studentData.theme)
            });
        });
        

        
    } catch (error) {
        console.error('학생 아바타 캐시 업데이트 오류:', error);
    }
}

/**
 * 학생의 실제 아바타 정보를 가져오는 함수 (아이콘 + 배경색)
 */
async function getStudentRealAvatar(studentName, studentNumber, school, grade, classNum) {
    try {
        // Firebase에서 학생 정보 조회
        const studentsRef = window.collection(window.db, "students");
        const q = window.query(studentsRef,
            window.where("school", "==", school),
            window.where("grade", "==", grade),
            window.where("class", "==", classNum),
            window.where("name", "==", studentName),
            window.where("number", "==", studentNumber)
        );
        
        const snapshot = await window.getDocs(q);
        
        if (!snapshot.empty) {
            const studentData = snapshot.docs[0].data();
            
            // 아바타 정보가 있으면 반환
            if (studentData.avatar && studentData.theme) {
                return {
                    icon: getAvatarIcon(studentData.avatar),
                    background: getThemeColor(studentData.theme),
                    hasCustom: true
                };
            }
        }
        
        // 기본 아바타 반환
        return {
            icon: getStudentAvatar(studentName),
            background: '#6c5ce7', // 기본 보라색
            hasCustom: false
        };
        
    } catch (error) {
        console.error('학생 아바타 정보 로드 오류:', error);
        return {
            icon: getStudentAvatar(studentName),
            background: '#6c5ce7',
            hasCustom: false
        };
    }
}

/**
 * 아바타 아이콘 매핑
 */
function getAvatarIcon(avatarType) {
    const avatarMap = {
        'boy': '👦',
        'girl': '👧', 
        'child': '🧒',
        'baby': '👶',
        'student-boy': '👨‍🎓',
        'student-girl': '👩‍🎓',
        'default': '🧒'
    };
    return avatarMap[avatarType] || avatarMap['default'];
}

/**
 * 테마 색상 매핑
 */
function getThemeColor(theme) {
    const themeMap = {
        'purple': '#6c5ce7',
        'blue': '#74b9ff', 
        'green': '#00b894',
        'orange': '#e17055',
        'pink': '#fd79a8',
        'red': '#e84393',
        'yellow': '#fdcb6e',
        'dark': '#2d3436',
        'default': '#6c5ce7'
    };
    return themeMap[theme] || themeMap['default'];
}

/**
 * 학생 아바타 HTML 생성 (실제 설정 반영)
 */
function renderStudentAvatar(studentName, studentNumber, school, grade, classNum, size = 'medium') {
    const id = `avatar-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // 비동기로 실제 아바타 로드
    getStudentRealAvatar(studentName, studentNumber, school, grade, classNum).then(avatarInfo => {
        const element = document.getElementById(id);
        if (element) {
            element.innerHTML = avatarInfo.icon;
            element.style.backgroundColor = avatarInfo.background;
            element.style.color = 'white';
            if (avatarInfo.hasCustom) {
                element.title = `${studentName}의 맞춤 아바타`;
            }
        }
    });
    
    // 일단 기본 아바타로 표시하고 나중에 업데이트
    const defaultIcon = getStudentAvatar(studentName);
    const sizeClass = size === 'small' ? 'student-avatar-small' : 
                     size === 'large' ? 'student-avatar-large' : 'student-avatar-medium';
    
    return `<div id="${id}" class="${sizeClass}" style="background-color: #6c5ce7; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center;">${defaultIcon}</div>`;
}

function formatDateKorean(date) {
    const d = new Date(date);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function formatDate(date) {
    const d = new Date(date);
    // 로컬 시간대로 변환하여 날짜 오차 방지
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentDate() {
    const now = new Date();
    // 로컬 시간대로 변환하여 날짜 오차 방지
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentTime() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * 시간 옵션 생성 (5분 단위, 08:30~17:00)
 */
function getTimeOptions(selectedTime = null) {
    const options = [];

    // 08:30부터 17:00까지, 5분 단위
    for (let hour = 8; hour <= 17; hour++) {
        // 시작 분 설정 (8시는 30분부터, 나머지는 0분부터)
        let startMinute = (hour === 8) ? 30 : 0;
        // 끝 분 설정 (17시는 0분까지, 나머지는 55분까지)
        let endMinute = (hour === 17) ? 0 : 55;

        for (let minute = startMinute; minute <= endMinute; minute += 5) {
            const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
            const isSelected = selectedTime && timeStr === selectedTime ? 'selected' : '';
            options.push(`<option value="${timeStr}" ${isSelected}>${timeStr}</option>`);
        }
    }

    return options.join('');
}

async function getStudentOptions() {
    // 교사 정보와 필터 정보 가져오기
    const teacherInfo = TeacherDashboard.teacherInfo;
    const filters = TeacherDashboard.filters;
    
    if (!teacherInfo) {
        return '<option value="">교사 정보를 찾을 수 없습니다</option>';
    }

    // 현재 선택된 학교, 학년, 반 정보
    const currentSchool = filters.school || teacherInfo.school;
    const currentGrade = filters.grade || teacherInfo.grade;
    const currentClass = filters.class || teacherInfo.class;

    try {
        // 실제 데이터베이스에서 해당 반 학생들 가져오기
        const students = await getStudentsByClass(currentSchool, currentGrade, currentClass);
        
        // 학생 데이터가 없으면 기본 메시지
        if (students.length === 0) {
            return `<option value="">해당 반(${currentGrade}학년 ${currentClass}반) 학생 정보가 없습니다</option>`;
        }

        // 번호순으로 정렬
        students.sort((a, b) => parseInt(a.number) - parseInt(b.number));

        return students.map(student => 
            `<option value="${student.number}|${student.name}">${student.number}번 ${student.name}</option>`
        ).join('');
        
    } catch (error) {
        console.error('학생 목록 조회 오류:', error);
        return `<option value="">학생 목록 조회 중 오류가 발생했습니다</option>`;
    }
}

// 간단한 액션 함수들
/**
 * 자동 새로고침 시작
 */
function startAutoRefresh() {
    // 기존 인터벌 정리
    if (CounselingState.autoRefreshInterval) {
        clearInterval(CounselingState.autoRefreshInterval);
    }

    // 30초마다 자동 새로고침 (탭이 활성화된 경우에만)
    CounselingState.autoRefreshInterval = setInterval(async () => {
        if (CounselingState.isTabActive) {
            await refreshCounselingData();
        }
    }, 30000);
}

/**
 * 자동 새로고침 중지
 */
function stopAutoRefresh() {
    if (CounselingState.autoRefreshInterval) {
        clearInterval(CounselingState.autoRefreshInterval);
        CounselingState.autoRefreshInterval = null;
    }
    CounselingState.isTabActive = false;
}

/**
 * 상담 데이터만 새로고침 (UI는 현재 뷰 유지)
 */
async function refreshCounselingData() {
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) return;

        const filters = TeacherDashboard.filters;
        const school = filters.school || teacherInfo.school;
        const grade = filters.grade || teacherInfo.grade;
        const classNum = filters.class || teacherInfo.class;

        // 이전 데이터 저장 (변화 감지용)
        const prevRequestsCount = CounselingState.counselingRequests.filter(r => r.status === 'requested').length;
        const prevTodayCount = getTodayScheduleCount();

        // 데이터 새로고침
        await loadCounselingData(school, grade, classNum);

        // 변화 감지 및 UI 업데이트
        const newRequestsCount = CounselingState.counselingRequests.filter(r => r.status === 'requested').length;
        const newTodayCount = getTodayScheduleCount();

        // 데이터 변화가 있으면 현재 뷰 새로고침
        if (prevRequestsCount !== newRequestsCount || prevTodayCount !== newTodayCount) {
            updateCurrentView();
            updateHeaderStats();
        }

    } catch (error) {
        console.error('상담 데이터 새로고침 오류:', error);
    }
}

/**
 * 현재 활성 뷰만 업데이트
 */
function updateCurrentView() {
    const contentArea = document.getElementById('counseling-content');
    if (!contentArea) return;

    switch(CounselingState.viewMode) {
        case 'requests':
            contentArea.innerHTML = renderRequestsView();
            break;
        case 'schedule':
            contentArea.innerHTML = renderScheduleView();
            break;
        case 'records':
            contentArea.innerHTML = renderRecordsView();
            break;
    }
}

/**
 * 헤더 통계 업데이트
 */
function updateHeaderStats() {
    const statNumbers = document.querySelectorAll('.header-stats .stat-number');
    const tabBadge = document.querySelector('.tab-btn[data-view="requests"] .badge');
    
    if (statNumbers.length >= 3) {
        statNumbers[0].textContent = getNewRequestsCount();
        statNumbers[1].textContent = getTodayScheduleCount();
        statNumbers[2].textContent = getMonthlyCount();
    }

    // 요청함 탭 배지 업데이트
    const requestsTab = document.querySelector('.tab-btn[data-view="requests"]');
    if (requestsTab) {
        const newRequestsCount = getNewRequestsCount();
        const existingBadge = requestsTab.querySelector('.badge');
        
        if (newRequestsCount > 0) {
            if (existingBadge) {
                existingBadge.textContent = newRequestsCount;
            } else {
                requestsTab.innerHTML += `<span class="badge">${newRequestsCount}</span>`;
            }
        } else if (existingBadge) {
            existingBadge.remove();
        }
    }
}

/**
 * 새로고침 버튼 클릭 핸들러
 */
function refreshRequests() {
    refreshCounselingData();
}

function viewRequestDetail(requestId) {
    const request = CounselingState.counselingRequests.find(r => (r.id || r.date) === requestId);
    if (request) {
        const detailInfo = `
학생: ${request.studentName} (${request.studentNumber}번)
주제: ${request.topic}
${request.emotion ? `감정: ${request.emotion}` : ''}
${request.reason ? `이유: ${request.reason}` : ''}
요청 시간: ${getTimeAgo(request.date)}
        `.trim();

        showAlert(detailInfo);
    }
}

function viewRecordDetail(recordId) {
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    if (record) {
        const detailInfo = `
학생: ${record.studentName}
날짜: ${formatDateKorean(record.date)} ${record.time}
주제: ${record.topic}
${record.summary ? `내용: ${record.summary}` : ''}
${record.result ? `결과: ${record.result}` : ''}
        `.trim();

        showAlert(detailInfo);
    }
}

/**
 * 상담 기록 삭제
 */
async function deleteRecord(recordId) {
    console.log('🗑️ 상담 기록 삭제 시작 (기존 버전):', recordId);
    
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    
    if (!record) {
        console.error('❌ 기록을 찾을 수 없음:', recordId);
        showAlert('상담 기록을 찾을 수 없습니다.');
        return;
    }

    console.log('📋 삭제할 기록 정보:', {
        id: record.id,
        studentName: record.studentName,
        date: record.date,
        status: record.status
    });

    const confirmDelete = confirm(`${record.studentName} 학생의 상담 기록을 삭제하시겠습니까?\n\n날짜: ${formatDateKorean(record.date)} ${record.time}\n주제: ${record.topic}\n\n⚠️ 삭제하면 복구할 수 없습니다.`);
    
    if (!confirmDelete) {
        console.log('사용자가 삭제를 취소함');
        return;
    }

    showLoading('상담 기록 삭제 중...');

    try {
        // Firebase에서 삭제 전에 문서 존재 확인
        console.log('🔍 Firebase에서 문서 존재 확인:', recordId);
        const recordDoc = window.doc(window.db, "counselingRecords", recordId);
        const docSnapshot = await window.getDoc(recordDoc);
        
        if (!docSnapshot.exists()) {
            console.warn('⚠️ 문서가 이미 존재하지 않음');
            showAlert('이미 삭제된 기록입니다. 목록을 새로고침합니다.');
        } else {
            // Firebase에서 삭제
            console.log('🗑️ Firebase에서 삭제 실행');
            await window.deleteDoc(recordDoc);
            console.log('✅ Firebase 삭제 성공');
            showAlert('상담 기록이 삭제되었습니다.');
        }

        // 로컬 상태에서 즉시 제거
        console.log('📊 로컬 상태에서 기록 제거');
        const beforeCount = CounselingState.counselingRecords.length;
        CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);
        const afterCount = CounselingState.counselingRecords.length;
        console.log(`로컬 상태 업데이트: ${beforeCount} → ${afterCount}`);

        // 데이터 새로고침 및 UI 업데이트
        const teacherInfo = TeacherDashboard.teacherInfo;
        
        console.log('🔄 데이터 새로고침 시작');
        // 서버에서 최신 데이터 다시 로드
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        // 모든 뷰 업데이트
        console.log('🔄 UI 업데이트 중');
        updateHeaderStats();
        switchCounselingView('records');
        
        // 캐시 무효화를 위한 완전한 재로드
        setTimeout(() => {
            if (CounselingState.viewMode === 'schedule') {
                switchCounselingView('schedule');
            }
            updateHeaderStats();
            console.log('✅ 상담 기록 삭제 완료 (기존 버전)');
        }, 200);

    } catch (error) {
        console.error('❌ 상담 기록 삭제 오류:', error);
        
        if (error.code === 'not-found' || error.code === 'permission-denied') {
            showAlert('이미 삭제된 기록입니다. 목록을 새로고침합니다.');
            // 로컬 상태에서 제거
            CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);
            // 데이터 새로고침
            const teacherInfo = TeacherDashboard.teacherInfo;
            await loadCounselingData(
                TeacherDashboard.filters.school || teacherInfo.school,
                TeacherDashboard.filters.grade || teacherInfo.grade,
                TeacherDashboard.filters.class || teacherInfo.class
            );
            switchCounselingView('records');
        } else if (error.message && error.message.includes('offline')) {
            showAlert('네트워크 연결을 확인하고 다시 시도해주세요.');
        } else {
            showAlert(`삭제 중 오류가 발생했습니다: ${error.message || '알 수 없는 오류'}`);
        }
    } finally {
        hideLoading();
    }
}

/**
 * 상담 보고서 형식의 상세보기 모달
 */
function viewRecordDetailModal(recordId) {
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    
    if (!record) {
        showAlert('상담 기록을 찾을 수 없습니다.');
        return;
    }

    // 실시간으로 학생 정보 조회하여 최신 이름 가져오기
    let displayName = record.studentName;
    if (window.StudentManagement && window.StudentManagement.students) {
        const student = window.StudentManagement.students.find(s => 
            s.school === record.school &&
            String(s.grade) === String(record.grade) &&
            String(s.class) === String(record.class) &&
            s.number === record.studentNumber
        );
        if (student) {
            displayName = student.name; // 최신 이름 사용
        }
    }

    const modalContent = `
        <div class="counseling-report-container-v2">
            <div class="report-header-v2">
                <div class="report-title-v2">
                    <h2>개별상담 보고서</h2>
                    <div class="report-subtitle">${record.studentNumber}번 ${displayName} 학생</div>
                </div>
                <div class="report-meta">
                    <div>상담일: ${formatDateKorean(record.date)}</div>
                    <div>교사: ${record.teacherName || '미기록'}</div>
                </div>
            </div>

            <div class="report-overview">
                <div class="overview-item">
                    <div class="overview-label">상담 일시</div>
                    <div class="overview-value">${formatDateKorean(record.date)}</div>
                </div>
                <div class="overview-item">
                    <div class="overview-label">상담 시간</div>
                    <div class="overview-value">${record.time || '미기록'}</div>
                </div>
                <div class="overview-item">
                    <div class="overview-label">상담 장소</div>
                    <div class="overview-value">${record.location || '상담실'}</div>
                </div>
            </div>

            <!-- 상담 주제 및 내용 (전체 폭) -->
            <div class="report-card full-width">
                <div class="report-card-header">🎯 상담 주제 및 내용</div>
                <div class="report-card-body">
                    <div class="topic-display">${record.topic}</div>
                    <p class="content-text">${record.summary || record.content || '상담 내용 기록 없음'}</p>
                </div>
            </div>

            <!-- 상담 결과 -->
            <div class="report-item-row">
                <div class="report-item-title">📋 상담 결과</div>
                <div class="report-item-content">${record.result ? getResultText(record.result) : '결과 미기록'}</div>
            </div>

            <!-- 학생 상태 -->
            <div class="report-item-row">
                <div class="report-item-title">😊 학생 상태</div>
                <div class="report-item-content">${record.studentCondition ? getConditionText(record.studentCondition) : '상태 미기록'}</div>
            </div>

            <!-- 추가 관찰사항 -->
            ${record.notes ? `
                <div class="report-item-row">
                    <div class="report-item-title">📝 추가 관찰사항</div>
                    <div class="report-item-content">${record.notes}</div>
                </div>
            ` : ''}

            <!-- 사전 감정상태 (필요시만) -->
            ${record.originalEmotion ? `
                <div class="report-item-row">
                    <div class="report-item-title">💭 사전 감정상태</div>
                    <div class="report-item-content">
                        ${getEmotionIcon(record.originalEmotion)} ${record.originalEmotion}
                        ${record.emotionIntensity ? ` (강도: ${record.emotionIntensity}/5)` : ''}
                    </div>
                </div>
            ` : ''}

            ${record.followUpNeeded || record.nextDate ? `
                <div class="followup-section">
                    <div class="followup-title">
                        <i class="fas fa-clipboard-list"></i>
                        후속 조치 사항
                    </div>
                    <div class="followup-items">
                        ${record.followUpNeeded ? `
                            <div class="followup-item-v2">
                                <i class="fas fa-arrow-right"></i>
                                <span>추가 상담이 필요합니다</span>
                            </div>
                        ` : ''}
                        ${record.nextDate ? `
                            <div class="followup-item-v2">
                                <i class="fas fa-arrow-right"></i>
                                <span>다음 상담 예정일: ${formatDateKorean(record.nextDate)}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            ` : ''}

            <div class="report-actions">
                <div class="report-info">
                    📄 보고서 생성일: ${formatDateKorean(record.createdAt || record.date)}
                </div>
                <div class="report-buttons">
                    <button onclick="editCounselingRecord('${record.id}')" class="btn-report-v2 primary">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button onclick="hideModal()" class="btn-report-v2 secondary">
                        <i class="fas fa-times"></i> 닫기
                    </button>
                </div>
            </div>
        </div>
    `;

    showModal('', modalContent, 'large');
}

function scheduleFollowUp(recordId) {
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    if (record) {
        // 기존 학생 정보로 새 상담 요청 생성
        const followUpRequest = {
            studentNumber: record.studentNumber,
            studentName: record.studentName,
            school: record.school,
            grade: record.grade,
            class: record.class,
            topic: record.topic + ' (추가 상담)',
            urgency: 'high'
        };

        showCounselingForm(followUpRequest, false);
    }
}

function filterRecords(filterType) {
    const contentArea = document.getElementById('counseling-content');
    if (!contentArea) return;

    let filteredRecords = CounselingState.counselingRecords
        .filter(record => record.status === 'completed'); // 완료된 상담만

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

    switch(filterType) {
        case 'this-week':
            filteredRecords = filteredRecords.filter(record => {
                const recordDate = new Date(record.date);
                return recordDate >= oneWeekAgo;
            });
            break;
        case 'this-month':
            filteredRecords = filteredRecords.filter(record => {
                const recordDate = new Date(record.date);
                return recordDate >= oneMonthAgo;
            });
            break;
        case 'follow-up':
            filteredRecords = filteredRecords.filter(record => record.followUpNeeded);
            break;
        case 'all':
        default:
            // 모든 완료된 기록 (이미 필터링됨)
            break;
    }

    // 날짜순 정렬 및 최신 20개만
    filteredRecords = filteredRecords
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 20);

    if (filteredRecords.length === 0) {
        contentArea.innerHTML = `
            <div class="records-container">
                <div class="records-header">
                    <h3>📝 상담 기록</h3>
                    <div class="records-filter">
                        <select onchange="filterRecords(this.value)" value="${filterType}">
                            <option value="all" ${filterType === 'all' ? 'selected' : ''}>전체 보기</option>
                            <option value="this-week" ${filterType === 'this-week' ? 'selected' : ''}>이번 주</option>
                            <option value="this-month" ${filterType === 'this-month' ? 'selected' : ''}>이번 달</option>
                            <option value="follow-up" ${filterType === 'follow-up' ? 'selected' : ''}>추가 상담 필요</option>
                        </select>
                    </div>
                </div>
                <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <h3>해당 조건의 상담 기록이 없어요</h3>
                    <p>다른 필터를 선택해보세요</p>
                </div>
            </div>
        `;
        return;
    }

    contentArea.innerHTML = `
        <div class="records-container">
            <div class="records-header">
                <h3>📝 상담 기록 (${filteredRecords.length}건)</h3>
                <div class="records-filter">
                    <select onchange="filterRecords(this.value)">
                        <option value="all" ${filterType === 'all' ? 'selected' : ''}>전체 보기</option>
                        <option value="this-week" ${filterType === 'this-week' ? 'selected' : ''}>이번 주</option>
                        <option value="this-month" ${filterType === 'this-month' ? 'selected' : ''}>이번 달</option>
                        <option value="follow-up" ${filterType === 'follow-up' ? 'selected' : ''}>추가 상담 필요</option>
                    </select>
                </div>
            </div>

            <div class="records-grid">
                ${filteredRecords.map(record => renderRecordCard(record)).join('')}
            </div>
        </div>
    `;
}

/**
 * 학생 이모지 아바타 (누락된 함수)
 */
function getStudentEmoji(studentNumber) {
    const emojis = ['👦', '👧', '🧒', '👶', '🙋‍♂️', '🙋‍♀️', '👨‍🎓', '👩‍🎓'];
    return emojis[parseInt(studentNumber) % emojis.length];
}

/**
 * 실제 신청 날짜 포맷 (누락된 함수)
 */
function formatActualDate(dateString) {
    if (!dateString) return '시간 정보 없음';

    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();

    const period = hours >= 12 ? '오후' : '오전';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);

    return `${year}.${month}.${day} ${period} ${displayHours}:${minutes.toString().padStart(2, '0')} 신청`;
}

/**
 * 긴급도 아이콘 (누락된 함수)
 */
function getUrgencyIcon(urgency) {
    const icons = {
        urgent: '🚨',
        high: '⚠️',
        normal: '📝'
    };
    return icons[urgency] || '📝';
}

/**
 * 감정 강도 바 (누락된 함수)
 */
function getEmotionIntensityBar(intensity) {
    if (!intensity) return '';

    const maxStars = 5;
    const filledStars = '⭐'.repeat(parseInt(intensity));
    const emptyStars = '☆'.repeat(maxStars - parseInt(intensity));

    return `<span class="intensity-bar" title="강도: ${intensity}">${filledStars}${emptyStars}</span>`;
}

/**
 * 상담 결과 아이콘 반환
 */
function getResultIcon(result) {
    const icons = {
        resolved: '✅',
        improved: '📈',
        ongoing: '👀',
        'follow-up': '🔄'
    };
    return icons[result] || '📝';
}

/**
 * 학생 상태 아이콘 반환
 */
function getConditionIcon(condition) {
    const icons = {
        excellent: '😊',
        good: '🙂',
        normal: '😐',
        concern: '😟',
        serious: '😰'
    };
    return icons[condition] || '😐';
}

/**
 * 결과 상태에 따른 클래스 반환
 */
function getResultClass(result) {
    const resultMap = {
        'resolved': 'resolved',
        'improved': 'improved', 
        'ongoing': 'ongoing',
        'follow-up': 'follow-up'
    };
    return resultMap[result] || 'ongoing';
}

/**
 * 학생 상태에 따른 클래스 반환
 */
function getConditionClass(condition) {
    const conditionMap = {
        'excellent': 'excellent',
        'good': 'good',
        'normal': 'normal',
        'concern': 'concern',
        'serious': 'serious'
    };
    return conditionMap[condition] || 'normal';
}

/**
 * 하루 일정 표시 모달
 */
function showDaySchedules(dateStr) {
    const daySchedules = CounselingState.counselingRecords
        .filter(record => record.date === dateStr)
        .map(record => {
            // 상담 상태를 동적으로 계산
            const actualStatus = getConsultationStatus(record.date, record.status === 'completed');
            return { ...record, status: actualStatus };
        })
        .sort((a, b) => {
            // 시간을 비교하여 정렬 (08:30, 09:00, 10:30 순서)
            return a.time.localeCompare(b.time);
        });

    if (daySchedules.length === 0) {
        showAlert('해당 날짜에 상담 일정이 없습니다.');
        return;
    }

    const modalContent = `
        <div class="day-schedules-container">
            <div class="day-schedules-list">
                ${daySchedules.map(schedule => `
                    <div class="day-schedule-item ${schedule.status}" 
                         onclick="handleScheduleClick('${schedule.id}', '${schedule.status}')">
                        <div class="schedule-time-large">${schedule.time}</div>
                        <div class="schedule-info">
                            <h4>${schedule.studentName} (${schedule.studentNumber}번)</h4>
                            <p>${schedule.topic}</p>
                            <span class="status-label ${schedule.status}">
                                ${schedule.status === 'scheduled' ? '예정' : schedule.status === 'pending' ? '미완료' : '완료'}
                            </span>
                        </div>
                    </div>
                `).join('')}
            </div>
            <button class="close-modal-btn" onclick="hideModal()" title="닫기">
                닫기
            </button>
        </div>
    `;

    showModal(`${formatDateKorean(dateStr)} 상담 일정`, modalContent, 'medium');
}

/**
 * 보고서 인쇄 함수 (비활성화)
 */
function printReport() {
    // 인쇄 기능 비활성화
    console.log('인쇄 기능이 비활성화되었습니다.');
}

/**
 * 상담 기록 수정 함수 (placeholder)
 */
function editCounselingRecord(recordId) {
    console.log('✏️ 상담 기록 수정 시작:', recordId);
    
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    if (!record) {
        console.error('❌ 상담 기록을 찾을 수 없음:', recordId);
        showAlert('상담 기록을 찾을 수 없습니다.');
        return;
    }

    console.log('📋 수정할 기록:', {
        id: record.id,
        studentName: record.studentName,
        date: record.date,
        time: record.time,
        location: record.location
    });

    hideModal(); // 현재 보고서 모달 닫기
    
    setTimeout(() => {
        showEditCounselingModal(record);
    }, 300);
}

/**
 * 상담 기록 수정 모달 표시
 */
function showEditCounselingModal(record) {
    const modalContent = `
        <div class="counseling-conduct-container">
            <div class="schedule-info-card-slim">
                <div class="schedule-header-slim">
                    ${getStudentAvatarWithStyle(record.studentName, record.studentNumber, 'schedule-avatar-slim')}
                    <div class="schedule-title-slim">${record.studentNumber}번 ${record.studentName}</div>
                </div>
                <div class="schedule-info-slim">
                    주제: ${record.topic}
                </div>
            </div>

            <form id="edit-counseling-form" onsubmit="submitEditCounseling(event, '${record.id}')">
                <!-- 상담 일시 수정 추가 -->
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit-date">상담 날짜 <span class="required">*</span></label>
                        <input 
                            type="date" 
                            id="edit-date" 
                            name="date" 
                            value="${record.date}" 
                            required>
                    </div>
                    <div class="form-group">
                        <label for="edit-time">상담 시간 <span class="required">*</span></label>
                        <select id="edit-time" name="time" required>
                            ${getTimeOptions(record.time)}
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label for="edit-location">상담 장소 <span class="required">*</span></label>
                    <input 
                        type="text" 
                        id="edit-location" 
                        name="location" 
                        value="${record.location || '교실'}" 
                        required>
                </div>

                <div class="form-section">
                    <label for="edit-summary">상담 내용 <span class="required">*</span></label>
                    <textarea 
                        id="edit-summary" 
                        name="summary" 
                        rows="4" 
                        placeholder="상담에서 나눈 주요 내용을 기록해주세요"
                        required>${record.summary || record.content || ''}</textarea>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="edit-result">상담 결과 <span class="required">*</span></label>
                        <select id="edit-result" name="result" required>
                            <option value="">결과를 선택하세요</option>
                            <option value="resolved" ${record.result === 'resolved' ? 'selected' : ''}>✅ 문제 해결됨</option>
                            <option value="improved" ${record.result === 'improved' ? 'selected' : ''}>📈 개선됨</option>
                            <option value="ongoing" ${record.result === 'ongoing' ? 'selected' : ''}>👀 지속 관찰 필요</option>
                            <option value="follow-up" ${record.result === 'follow-up' ? 'selected' : ''}>🔄 추가 상담 필요</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="edit-condition">학생 상태</label>
                        <select id="edit-condition" name="studentCondition">
                            <option value="">상태를 선택하세요</option>
                            <option value="excellent" ${record.studentCondition === 'excellent' ? 'selected' : ''}>😊 매우 좋음</option>
                            <option value="good" ${record.studentCondition === 'good' ? 'selected' : ''}>🙂 좋음</option>
                            <option value="normal" ${record.studentCondition === 'normal' ? 'selected' : ''}>😐 보통</option>
                            <option value="concern" ${record.studentCondition === 'concern' ? 'selected' : ''}>😟 우려</option>
                            <option value="serious" ${record.studentCondition === 'serious' ? 'selected' : ''}>😰 심각</option>
                        </select>
                    </div>
                </div>

                <div class="form-section">
                    <label for="edit-notes">추가 관찰사항</label>
                    <textarea 
                        id="edit-notes" 
                        name="notes" 
                        rows="3" 
                        placeholder="특이사항이나 추가 관찰사항을 기록해주세요">${record.notes || ''}</textarea>
                </div>

                <div id="edit-followup-section" style="display: ${record.result === 'follow-up' ? 'block' : 'none'};">
                    <div class="form-section">
                        <label for="edit-next-date">다음 상담 예정일</label>
                        <input 
                            type="date" 
                            id="edit-next-date" 
                            name="nextDate" 
                            value="${record.nextDate || ''}"
                            min="${new Date().toISOString().split('T')[0]}">
                    </div>
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        💾 수정 완료
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        취소
                    </button>
                </div>
            </form>
        </div>

        <script>
            // 상담 결과 변경시 추가 상담 섹션 표시/숨김
            document.getElementById('edit-result').addEventListener('change', function() {
                const followUpSection = document.getElementById('edit-followup-section');
                if (this.value === 'follow-up') {
                    followUpSection.style.display = 'block';
                } else {
                    followUpSection.style.display = 'none';
                }
            });
        </script>
    `;

    showModal('상담 기록 수정', modalContent, 'large');
}

/**
 * 상담 기록 수정 제출
 */
async function submitEditCounseling(event, recordId) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('상담 기록 수정 중...');

    try {
        const recordDoc = doc(window.db, "counselingRecords", recordId);
        
        // 수정할 데이터 준비
        const updateData = {
            date: data.date,
            time: data.time,
            location: data.location,
            summary: data.summary,
            result: data.result,
            studentCondition: data.studentCondition || null,
            notes: data.notes || null,
            followUpNeeded: data.result === 'follow-up',
            nextDate: data.nextDate || null,
            updatedAt: new Date().toISOString(),
            updatedBy: TeacherDashboard.teacherInfo?.name || 'Unknown'
        };
        
        console.log('🔄 Firebase 업데이트 요청 데이터:', {
            recordId: recordId,
            문서경로: `counselingRecords/${recordId}`,
            date: updateData.date,
            time: updateData.time,
            location: updateData.location,
            updatedAt: updateData.updatedAt
        });
        
        console.log('🌐 Firebase Console에서 확인 가능:', 
            `https://console.firebase.google.com/project/reademotion-916b4/firestore/data/counselingRecords/${recordId}`);

        // 🔧 문서 존재 여부 확인 후 업데이트 또는 생성
        try {
            // 문서가 존재하는지 확인
            const docSnapshot = await window.getDoc(recordDoc);
            
            if (docSnapshot.exists()) {
                // 🔍 업데이트 직전 Firebase 원본 데이터 확인
                const currentData = docSnapshot.data();
                console.log('📋 업데이트 직전 Firebase 원본:', {
                    id: recordId,
                    현재date: currentData.date,
                    현재time: currentData.time,
                    현재location: currentData.location,
                    현재updatedAt: currentData.updatedAt
                });
                
                console.log('📤 업데이트할 데이터 (최종 확인):', updateData);
                
                // 문서가 존재하면 업데이트
                await window.updateDoc(recordDoc, updateData);
                console.log('✅ 기존 상담 기록 업데이트 완료:', recordId);
                
                // 🔧 업데이트 확인 (필수)
                const updatedSnapshot = await window.getDoc(recordDoc);
                if (updatedSnapshot.exists()) {
                    const updatedData = updatedSnapshot.data();
                    console.log('🔍 Firebase 업데이트 확인:', {
                        date: updatedData.date,
                        time: updatedData.time,
                        location: updatedData.location,
                        updatedAt: updatedData.updatedAt
                    });
                    
                    // 🚨 중요: 실제 저장된 값과 요청한 값이 다르면 경고
                    if (updatedData.date !== updateData.date) {
                        console.error('🚨 Firebase 날짜 저장 실패!', {
                            요청한값: updateData.date,
                            실제저장값: updatedData.date
                        });
                    }
                    if (updatedData.time !== updateData.time) {
                        console.error('🚨 Firebase 시간 저장 실패!', {
                            요청한값: updateData.time,
                            실제저장값: updatedData.time
                        });
                    }
                } else {
                    console.error('🚨 Firebase 업데이트 후 문서를 찾을 수 없음!');
                }
            } else {
                // 문서가 존재하지 않으면 로컬 상태에서 기존 데이터를 가져와서 새로 생성
                const existingRecord = CounselingState.counselingRecords.find(r => r.id === recordId);
                if (existingRecord) {
                    const newRecordData = {
                        ...existingRecord,
                        ...updateData,
                        id: recordId // ID 보장
                    };
                    await window.setDoc(recordDoc, newRecordData);
                    console.log('✅ 새 상담 기록 생성 완료:', recordId);
                } else {
                    throw new Error('로컬 상태에서도 상담 기록을 찾을 수 없습니다.');
                }
            }
        } catch (docError) {
            console.error('📋 문서 확인/업데이트 오류:', docError);
            throw docError;
        }

        // 로컬 상태 업데이트
        const recordIndex = CounselingState.counselingRecords.findIndex(r => r.id === recordId);
        if (recordIndex !== -1) {
            CounselingState.counselingRecords[recordIndex] = {
                ...CounselingState.counselingRecords[recordIndex],
                ...updateData
            };
            console.log('✅ 로컬 상태 업데이트 완료');
        }

        showAlert('상담 기록이 수정되었습니다!');
        hideModal();
        updateCurrentView();
        
        // 🔧 잠깐 자동 새로고침 중단 (수정 직후 덮어쓰기 방지)
        const wasActive = CounselingState.isTabActive;
        stopAutoRefresh();
        
        // 3초 후 자동 새로고침 재시작
        setTimeout(() => {
            if (wasActive) {
                startAutoRefresh();
                console.log('✅ 자동 새로고침 재시작 (수정 작업 완료 후)');
            }
        }, 3000);

    } catch (error) {
        console.error('❌ 상담 기록 수정 오류:', error);
        
        // 오류 타입에 따른 적절한 메시지 표시
        let errorMessage = '상담 기록 수정 중 오류가 발생했습니다.';
        
        if (error.message.includes('No document to update')) {
            errorMessage = '상담 기록을 찾을 수 없습니다. 새로운 기록으로 저장을 시도합니다.';
        } else if (error.message.includes('로컬 상태에서도')) {
            errorMessage = '상담 기록 데이터를 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.';
        } else if (error.code === 'permission-denied') {
            errorMessage = '상담 기록 수정 권한이 없습니다.';
        } else if (error.code === 'unavailable') {
            errorMessage = '서버에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.';
        }
        
        showAlert(errorMessage);
    } finally {
        hideLoading();
    }
}

/**
 * 월 이름 반환 함수
 */
function getMonthName(year, month) {
    const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', 
                       '7월', '8월', '9월', '10월', '11월', '12월'];
    return `${year}년 ${monthNames[month]}`;
}

/**
 * 상담 기록 월 변경 함수
 */
function changeRecordsMonth(direction) {
    // 현재 월 업데이트
    CounselingState.recordsCurrentMonth += direction;
    
    // 년도 경계 처리
    if (CounselingState.recordsCurrentMonth < 0) {
        CounselingState.recordsCurrentMonth = 11;
        CounselingState.recordsCurrentYear--;
    } else if (CounselingState.recordsCurrentMonth > 11) {
        CounselingState.recordsCurrentMonth = 0;
        CounselingState.recordsCurrentYear++;
    }
    
    // 화면 새로고침
    switchCounselingView('records');
}

/**
 * 상담 결과 타입별 필터링 함수
 */
function filterRecordsByType(filterType) {
    const contentArea = document.getElementById('counseling-content');
    if (!contentArea) return;

    // 현재 월의 완료된 상담 기록 가져오기
    let filteredRecords = CounselingState.counselingRecords
        .filter(record => {
            if (record.status !== 'completed') return false;
            
            const recordDate = new Date(record.date);
            return recordDate.getFullYear() === CounselingState.recordsCurrentYear &&
                   recordDate.getMonth() === CounselingState.recordsCurrentMonth;
        });

    // 타입별 필터링
    switch(filterType) {
        case 'follow-up':
            filteredRecords = filteredRecords.filter(record => record.followUpNeeded);
            break;
        case 'resolved':
            filteredRecords = filteredRecords.filter(record => record.result === 'resolved');
            break;
        case 'improved':
            filteredRecords = filteredRecords.filter(record => record.result === 'improved');
            break;
        case 'ongoing':
            filteredRecords = filteredRecords.filter(record => record.result === 'ongoing');
            break;
        case 'all':
        default:
            // 모든 기록 (이미 필터링됨)
            break;
    }

    // 날짜순 정렬 (오름차순)
    filteredRecords = filteredRecords.sort((a, b) => new Date(a.date) - new Date(b.date));

    const monthName = getMonthName(CounselingState.recordsCurrentYear, CounselingState.recordsCurrentMonth);

    if (filteredRecords.length === 0) {
        contentArea.innerHTML = `
            <div class="records-container">
                <div class="records-header-with-nav">
                    <div class="records-title-with-nav">
                        <div class="records-nav-section">
                            <button class="nav-btn" onclick="changeRecordsMonth(-1)">◀</button>
                            <div class="records-title-section">
                                <h3>📝 ${monthName} 상담 기록</h3>
                            </div>
                            <button class="nav-btn" onclick="changeRecordsMonth(1)">▶</button>
                        </div>
                        <div class="records-filter">
                            <select onchange="filterRecordsByType(this.value)">
                                <option value="all" ${filterType === 'all' ? 'selected' : ''}>전체 보기</option>
                                <option value="follow-up" ${filterType === 'follow-up' ? 'selected' : ''}>추가 상담 필요</option>
                                <option value="resolved" ${filterType === 'resolved' ? 'selected' : ''}>문제 해결됨</option>
                                <option value="improved" ${filterType === 'improved' ? 'selected' : ''}>개선됨</option>
                                <option value="ongoing" ${filterType === 'ongoing' ? 'selected' : ''}>지속 관찰</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <h3>해당 조건의 상담 기록이 없어요</h3>
                    <p>다른 필터를 선택해보세요</p>
                </div>
            </div>
        `;
        return;
    }

    contentArea.innerHTML = `
        <div class="records-container">
            <div class="records-header-with-nav">
                <div class="records-title-with-nav">
                    <div class="records-nav-section">
                        <button class="nav-btn" onclick="changeRecordsMonth(-1)">◀</button>
                        <div class="records-title-section">
                            <h3>📝 ${monthName} 상담 기록 (${filteredRecords.length}건)</h3>
                        </div>
                        <button class="nav-btn" onclick="changeRecordsMonth(1)">▶</button>
                    </div>
                    <div class="records-filter">
                        <select onchange="filterRecordsByType(this.value)">
                            <option value="all" ${filterType === 'all' ? 'selected' : ''}>전체 보기</option>
                            <option value="follow-up" ${filterType === 'follow-up' ? 'selected' : ''}>추가 상담 필요</option>
                            <option value="resolved" ${filterType === 'resolved' ? 'selected' : ''}>문제 해결됨</option>
                            <option value="improved" ${filterType === 'improved' ? 'selected' : ''}>개선됨</option>
                            <option value="ongoing" ${filterType === 'ongoing' ? 'selected' : ''}>지속 관찰</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="records-grid">
                ${filteredRecords.map(record => renderRecordCard(record)).join('')}
            </div>
        </div>
    `;
}

/**
 * 예정된 상담 기록 삭제 (캘린더에서 호출)
 */
async function deleteScheduledRecord(recordId) {
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    
    if (!record) {
        showAlert('상담 일정을 찾을 수 없습니다.');
        return;
    }

    // 현재 날짜와 비교하여 적절한 메시지 표시
    const today = new Date();
    const scheduleDate = new Date(record.date);
    const isPastDate = scheduleDate < today;
    
    const actionText = isPastDate ? '지난 일정을 삭제' : '예정된 상담을 취소';
    const warningText = isPastDate ? 
        '지난 상담 일정을 삭제하시겠습니까?' : 
        '예정된 상담을 취소하시겠습니까?';

    const confirmDelete = confirm(`${record.studentName} 학생의 ${actionText}하시겠습니까?\n\n날짜: ${formatDateKorean(record.date)} ${record.time}\n주제: ${record.topic}\n\n⚠️ ${warningText}\n삭제된 일정은 복구할 수 없습니다.`);
    
    if (!confirmDelete) {
        return;
    }

    showLoading('상담 일정 삭제 중...');

    try {
        // Firebase에서 삭제 전에 문서 존재 확인
        const recordDoc = window.doc(window.db, "counselingRecords", recordId);
        const docSnapshot = await window.getDoc(recordDoc);
        
        if (!docSnapshot.exists()) {
            console.warn('⚠️ 일정이 이미 존재하지 않음 - 로컬 상태에서 제거합니다');
            showAlert('이미 삭제된 일정입니다. 화면에서 제거합니다.');
        } else {
            // Firebase에서 삭제
            await window.deleteDoc(recordDoc);
            console.log('✅ Firebase에서 일정 삭제 완료');
            showAlert(isPastDate ? '지난 상담 일정이 삭제되었습니다.' : '상담이 취소되었습니다.');
        }

        // 모달 닫기
        hideModal();

        // 로컬 상태에서 강제로 제거 (이미 삭제된 경우에도)
        const beforeCount = CounselingState.counselingRecords.length;
        CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);
        const afterCount = CounselingState.counselingRecords.length;
        console.log(`🗑️ 로컬 상태에서 제거: ${beforeCount} → ${afterCount}`);

        // 통계 업데이트
        updateHeaderStats();

        // 현재 뷰 상태 보존 및 캘린더 UI 강제 새로고침
        const currentView = document.querySelector('.counseling-tabs .tab-btn.active')?.dataset.view || 'schedule';
        CounselingState.viewMode = currentView; // 현재 뷰 모드 명시적 설정
        
        if (currentView === 'schedule') {
            // 월간 캘린더를 즉시 다시 렌더링
            const scheduleContainer = document.querySelector('.counseling-content');
            if (scheduleContainer) {
                scheduleContainer.innerHTML = renderScheduleView();
            }
        }

        // 백그라운드에서 데이터 새로고침 (동기화를 위해) - 현재 탭 상태 보존
        setTimeout(async () => {
            try {
                // 현재 활성 탭 저장
                const currentActiveTab = document.querySelector('.counseling-tabs .tab-btn.active')?.dataset.view || 'schedule';
                
                const teacherInfo = TeacherDashboard.teacherInfo;
                await loadCounselingData(
                    TeacherDashboard.filters.school || teacherInfo.school,
                    TeacherDashboard.filters.grade || teacherInfo.grade,
                    TeacherDashboard.filters.class || teacherInfo.class
                );
                updateHeaderStats();
                
                // 현재 탭 상태 복원 (월간 일정 탭 유지)
                if (currentActiveTab === 'schedule') {
                    switchCounselingView('schedule');
                }
                
                console.log('🔄 백그라운드 데이터 새로고침 완료 - 탭 상태 보존:', currentActiveTab);
            } catch (error) {
                console.warn('백그라운드 새로고침 실패:', error);
            }
        }, 500);

    } catch (error) {
        console.error('상담 일정 삭제 오류:', error);
        if (error.code === 'permission-denied') {
            showAlert('삭제 권한이 없습니다. 관리자에게 문의하세요.');
        } else if (error.message && error.message.includes('offline')) {
            showAlert('네트워크 연결을 확인하고 다시 시도해주세요.');
        } else {
            showAlert(`삭제 중 오류가 발생했습니다: ${error.message || '알 수 없는 오류'}`);
        }
    } finally {
        hideLoading();
    }
}

/**
 * 완료된 상담 기록 삭제 
 */
async function deleteCompletedRecord(recordId) {
    console.log('🗑️ 완료된 상담 기록 삭제 시작:', recordId);
    
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    
    if (!record) {
        showAlert('상담 기록을 찾을 수 없습니다.');
        return;
    }

    const confirmDelete = confirm(`${record.studentName} 학생의 상담 기록을 삭제하시겠습니까?\n\n날짜: ${formatDateKorean(record.date)} ${record.time}\n주제: ${record.topic}\n\n⚠️ 삭제된 기록은 복구할 수 없습니다.`);
    
    if (!confirmDelete) {
        return;
    }

    showLoading('상담 기록 삭제 중...');

    try {
        // Firebase에서 삭제
        const recordDoc = window.doc(window.db, "counselingRecords", recordId);
        await window.deleteDoc(recordDoc);

        // 로컬 상태에서 제거
        CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);

        showAlert('상담 기록이 삭제되었습니다.');
        hideModal();

        // 데이터 새로고침
        const teacherInfo = TeacherDashboard.teacherInfo;
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        updateHeaderStats();
        switchCounselingView('records');

    } catch (error) {
        console.error('❌ 상담 기록 삭제 오류:', error);
        showAlert(`삭제 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

/**
 * 시간차 계산 (개선된 버전)
 */
function getTimeAgo(dateString) {
    if (!dateString) return '시간 정보 없음';

    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;

    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays > 0) return `${diffDays}일 전`;
    if (diffHours > 0) return `${diffHours}시간 전`;
    if (diffMinutes > 0) return `${diffMinutes}분 전`;
    return '방금 전';
}

/**
 * 시간 옵션 생성 (5분 단위, 08:30~17:00) - 수정된 버전
 */
function getTimeOptions() {
    const options = [];

    // 08:30부터 17:00까지, 5분 단위
    for (let hour = 8; hour <= 17; hour++) {
        // 시작 분 설정 (8시는 30분부터, 나머지는 0분부터)
        let startMinute = (hour === 8) ? 30 : 0;
        // 끝 분 설정 (17시는 0분까지, 나머지는 55분까지)
        let endMinute = (hour === 17) ? 0 : 55;

        for (let minute = startMinute; minute <= endMinute; minute += 5) {
            const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
            options.push(`<option value="${timeStr}">${timeStr}</option>`);
        }
    }

    return options.join('');
}

/**
 * 새 상담 예약 폼 표시 래퍼 함수 (비동기 처리)
 */
function handleShowScheduleForm(selectedDate = null) {
    console.log('🔍 handleShowScheduleForm 호출됨:', selectedDate);
    
    // selectedDate가 전달되면 해당 날짜로, 아니면 기본 동작
    showScheduleForm(selectedDate).catch(error => {
        console.error('❌ 상담 예약 폼 표시 오류:', error);
        showAlert('상담 예약 폼을 불러오는 중 오류가 발생했습니다.');
    });
}

/**
 * 특정 학생이 미리 선택된 상담 일정 등록 모달 표시 (감정분석 탭에서 호출)
 */
async function showScheduleFormForStudent(studentNumber, studentName, selectedDate = null) {
    try {
        // 날짜 설정: 선택된 날짜가 있으면 해당 날짜, 없으면 오늘 날짜
        const defaultDate = selectedDate || getCurrentDate();
        
        const modalContent = `
            <div class="counseling-form-container">
                <div class="student-info-card">
                    ${getStudentAvatarWithStyle(studentName, studentNumber, 'student-avatar')}
                    <div class="student-details">
                        <h4>${studentNumber}번 ${studentName}</h4>
                        <p><strong>주제:</strong> 감정 관련 상담</p>
                    </div>
                </div>

                <form onsubmit="submitScheduleForStudent(event, '${studentNumber}', '${studentName}')">
                    <div class="form-group">
                        <label>상담 주제 <span class="required">*</span></label>
                        <select name="topic" required>
                            <option value="">선택하세요</option>
                            ${getCounselingTopicOptions()}
                        </select>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>상담 날짜 <span class="required">*</span></label>
                            <input type="date" name="date" required 
                                   value="${defaultDate}">
                        </div>

                        <div class="form-group">
                            <label>상담 시간 <span class="required">*</span></label>
                            <select name="time" required>
                                ${getTimeOptions()}
                            </select>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>상담 장소</label>
                        <input type="text" name="location" value="교실" required>
                    </div>

                    <div class="form-group">
                        <label>사전 준비사항</label>
                        <textarea name="preparation" rows="3" 
                                  placeholder="상담 전 준비할 내용이나 전달사항"></textarea>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">
                            📅 일정 등록
                        </button>
                        <button type="button" class="btn btn-secondary" onclick="hideModal()">
                            취소
                        </button>
                    </div>
                </form>
            </div>
        `;

        showModal('상담 예약', modalContent, 'medium');

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert('상담 일정을 등록하는 중 오류가 발생했습니다.');
    }
}

/**
 * 특정 학생의 상담 일정 제출
 */
async function submitScheduleForStudent(event, preselectedNumber, preselectedName) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;

        // 고유한 ID 생성
        const uniqueId = `counseling_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const counselingRecord = {
            studentNumber: preselectedNumber,
            studentName: preselectedName,
            school: TeacherDashboard.filters.school || teacherInfo.school,
            grade: TeacherDashboard.filters.grade || teacherInfo.grade,
            class: TeacherDashboard.filters.class || teacherInfo.class,
            topic: data.topic,
            date: data.date,
            time: data.time,
            location: data.location,
            preparation: data.preparation || '',
            status: 'scheduled',
            teacherName: teacherInfo.name,
            teacherId: teacherInfo.id,
            createdAt: new Date().toISOString(),
            createdDate: getCurrentDate()
        };

        await window.addDoc(window.collection(window.db, "counselingRecords"), counselingRecord);

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 헤더 통계 실시간 업데이트
        if (TeacherDashboard.activeTab === 'counseling') {
            await refreshCounselingData();
            updateHeaderStats();
        }

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert(`일정 등록 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// 필수 유틸리티 함수들 추가 (app.js에서 정의된 함수들이 로드되지 않을 경우를 대비)
if (typeof showLoading === 'undefined') {
    window.showLoading = function(message = '로딩 중...') {
        console.log('🔄 로딩:', message);
        // 실제 로딩 UI가 없으면 콘솔 로그로 대체
    };
}

if (typeof hideLoading === 'undefined') {
    window.hideLoading = function() {
        console.log('✅ 로딩 완료');
        // 실제 로딩 UI가 없으면 콘솔 로그로 대체
    };
}

if (typeof showAlert === 'undefined') {
    window.showAlert = function(message) {
        alert(message);
    };
}

// 전역 함수로 노출
window.renderCounselingTab = renderCounselingTab;
window.switchCounselingView = switchCounselingView;
window.scheduleRequest = scheduleRequest;
window.startImmediateCounseling = startImmediateCounseling;
window.deleteRequest = deleteRequest;
window.deleteRecord = deleteRecord;
window.showScheduleForm = showScheduleForm;
window.showScheduleFormForStudent = showScheduleFormForStudent;
window.handleShowScheduleForm = handleShowScheduleForm;
window.submitCounselingForm = submitCounselingForm;
window.submitNewSchedule = submitNewSchedule;
window.submitScheduleForStudent = submitScheduleForStudent;
window.refreshRequests = refreshRequests;
window.changeMonth = changeMonth;
window.selectCalendarDate = selectCalendarDate;
window.viewRequestDetail = viewRequestDetail;
window.viewRecordDetail = viewRecordDetail;
window.viewRecordDetailModal = viewRecordDetailModal;
window.scheduleFollowUp = scheduleFollowUp;
window.filterRecords = filterRecords;
window.showDaySchedules = showDaySchedules;
window.printReport = printReport;
window.editCounselingRecord = editCounselingRecord;
window.deleteScheduledRecord = deleteScheduledRecord;
window.deleteCompletedRecord = deleteCompletedRecord;
window.changeRecordsMonth = changeRecordsMonth;
window.filterRecordsByType = filterRecordsByType;
window.startAutoRefresh = startAutoRefresh;
window.stopAutoRefresh = stopAutoRefresh;
window.refreshCounselingData = refreshCounselingData;
window.getResultClass = getResultClass;
window.getConditionClass = getConditionClass;

// 디버깅용: 수동 삭제 함수 (콘솔에서 사용)
window.debugDeleteCounseling = async function(studentName, date, time) {
    try {

        
        // 해당 조건의 상담 기록 찾기
        const recordsRef = window.collection(window.db, "counselingRecords");
        const q = window.query(recordsRef);
        const snapshot = await window.getDocs(q);
        
        let foundRecords = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.studentName === studentName && data.date === date && data.time === time) {
                foundRecords.push({
                    id: doc.id,
                    ...data
                });
            }
        });
        
        console.log(`📋 발견된 기록: ${foundRecords.length}개`, foundRecords);
        
        if (foundRecords.length === 0) {
            console.log('❌ 해당 조건의 상담 기록을 찾을 수 없음');
            return;
        }
        
        // 모든 중복 기록 삭제
        for (const record of foundRecords) {
            console.log('🗑️ 삭제 중:', record.id);
            const scheduleDoc = window.doc(window.db, "counselingRecords", record.id);
            await window.deleteDoc(scheduleDoc);
            console.log('✅ 삭제 완료:', record.id);
        }
        

        
        // 상담관리 탭 새로고침
        if (window.refreshCounselingData) {
            await window.refreshCounselingData();
        }
        
    } catch (error) {
        console.error('수동 삭제 오류:', error);
    }
};

// 디버깅용: 특정 학생의 모든 상담 기록 조회
window.debugListCounseling = async function(studentName) {
    try {
        console.log('🔍 상담 기록 조회:', studentName);
        
        const recordsRef = window.collection(window.db, "counselingRecords");
        const q = window.query(recordsRef);
        const snapshot = await window.getDocs(q);
        
        let foundRecords = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.studentName === studentName) {
                foundRecords.push({
                    firebaseId: doc.id,
                    ...data
                });
            }
        });
        
        console.log(`📋 ${studentName} 학생의 상담 기록: ${foundRecords.length}개`);
        console.table(foundRecords);
        
        return foundRecords;
        
    } catch (error) {
        console.error('❌ 조회 오류:', error);
        return [];
    }
};

/**
 * 상담 완료 기록 삭제 (완료된 상담 모달에서 호출)
 */
async function deleteCompletedRecord(recordId) {
    console.log('🗑️ 상담 기록 삭제 시작:', recordId);
    
    const record = CounselingState.counselingRecords.find(r => r.id === recordId);
    
    if (!record) {
        console.error('❌ 기록을 찾을 수 없음:', recordId);
        showAlert('상담 기록을 찾을 수 없습니다.');
        return;
    }

    console.log('📋 삭제할 기록 정보:', {
        id: record.id,
        studentName: record.studentName,
        date: record.date,
        status: record.status
    });

    const confirmDelete = confirm(`${record.studentName} 학생의 상담 기록을 완전히 삭제하시겠습니까?\n\n날짜: ${formatDateKorean(record.date)} ${record.time}\n주제: ${record.topic}\n\n⚠️ 삭제된 기록은 복구할 수 없습니다.`);
    
    if (!confirmDelete) {
        console.log('사용자가 삭제를 취소함');
        return;
    }

    showLoading('상담 기록 삭제 중...');

    try {
        // Firebase에서 삭제 전에 문서 존재 확인
        console.log('🔍 Firebase에서 문서 존재 확인:', recordId);
        const recordDoc = window.doc(window.db, "counselingRecords", recordId);
        const docSnapshot = await window.getDoc(recordDoc);
        
        if (!docSnapshot.exists()) {
            console.warn('⚠️ 문서가 이미 존재하지 않음');
            showAlert('이미 삭제된 기록입니다. 목록을 새로고침합니다.');
        } else {
            // Firebase에서 삭제
            console.log('🗑️ Firebase에서 삭제 실행');
            await window.deleteDoc(recordDoc);
            console.log('✅ Firebase 삭제 성공');
            showAlert('상담 기록이 삭제되었습니다.');
        }

        // 모달 닫기
        hideModal();

        // 로컬 상태에서 즉시 제거
        console.log('📊 로컬 상태에서 기록 제거');
        const beforeCount = CounselingState.counselingRecords.length;
        CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);
        const afterCount = CounselingState.counselingRecords.length;
        console.log(`로컬 상태 업데이트: ${beforeCount} → ${afterCount}`);

        // 데이터 새로고침 및 UI 업데이트
        const teacherInfo = TeacherDashboard.teacherInfo;
        
        console.log('🔄 데이터 새로고침 시작');
        // 서버에서 최신 데이터 다시 로드
        await loadCounselingData(
            TeacherDashboard.filters.school || teacherInfo.school,
            TeacherDashboard.filters.grade || teacherInfo.grade,
            TeacherDashboard.filters.class || teacherInfo.class
        );

        // 모든 뷰 업데이트
        console.log('🔄 UI 업데이트 중');
        updateHeaderStats();
        switchCounselingView('records'); // 상담 기록 탭으로 이동
        
        // 캐시 무효화를 위한 완전한 재로드
        setTimeout(() => {
            updateHeaderStats();
            // 월간 일정도 업데이트
            if (CounselingState.viewMode === 'schedule') {
                switchCounselingView('schedule');
            }
            console.log('✅ 상담 기록 삭제 완료');
        }, 200);

    } catch (error) {
        console.error('❌ 상담 기록 삭제 오류:', error);
        
        if (error.code === 'not-found' || error.code === 'permission-denied') {
            showAlert('이미 삭제된 기록입니다. 목록을 새로고침합니다.');
            // 로컬 상태에서 제거
            CounselingState.counselingRecords = CounselingState.counselingRecords.filter(r => r.id !== recordId);
            // 데이터 새로고침
            const teacherInfo = TeacherDashboard.teacherInfo;
            await loadCounselingData(
                TeacherDashboard.filters.school || teacherInfo.school,
                TeacherDashboard.filters.grade || teacherInfo.grade,
                TeacherDashboard.filters.class || teacherInfo.class
            );
            switchCounselingView('records');
        } else if (error.message && error.message.includes('offline')) {
            showAlert('네트워크 연결을 확인하고 다시 시도해주세요.');
        } else {
            showAlert(`삭제 중 오류가 발생했습니다: ${error.message || '알 수 없는 오류'}`);
        }
    } finally {
        hideLoading();
    }
}

// 새로운 함수들을 전역으로 노출
window.deleteCompletedRecord = deleteCompletedRecord;
window.deleteScheduledRecord = deleteScheduledRecord;