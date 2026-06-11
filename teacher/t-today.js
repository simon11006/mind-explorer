/**
 * 마음탐험대 - 오늘 마음 날씨 탭
 * 파일: teacher/t-today.js
 * 
 * 주요 기능:
 * - 오늘의 학급 현황 표시
 * - 실시간 감정 통계
 * - 긴급 알림 관리
 */

/**
 * 한국 시간대로 오늘 날짜 가져오기
 */
function getTodayDateKST() {
    const now = new Date();
    // 한국 시간대로 변환 (UTC+9)
    const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
    return koreaTime.toISOString().split('T')[0];
}

/**
 * 현재 선택된 날짜 (전역 변수)
 */
let selectedDate = getTodayDateKST();

/**
 * 오늘 마음 날씨 탭 렌더링 - 개선된 버전
 */
async function renderTodayTab(dateOverride = null) {
    console.log('🔍 오늘 마음 날씨 탭 렌더링 시작');
    
    const contentArea = document.getElementById('tab-content');
    
    // 콘텐츠 영역 최소 높이 유지
    contentArea.style.minHeight = 'calc(100vh - 200px)';
    
    // 날짜 설정 (매개변수로 전달되거나 현재 선택된 날짜 사용)
    if (dateOverride) {
        selectedDate = dateOverride;
    }
    const today = selectedDate;

    try {
        // Firebase 연결 상태 확인
        if (!window.db || !window.collection || !window.getDocs) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다. 페이지를 새로고침해주세요.');
        }

        // 교사 정보 확인
        if (!TeacherDashboard.teacherInfo) {
            throw new Error('교사 정보를 찾을 수 없습니다. 다시 로그인해주세요.');
        }

        console.log('👨‍🏫 교사 정보:', {
            name: TeacherDashboard.teacherInfo.name,
            school: TeacherDashboard.teacherInfo.school,
            grade: TeacherDashboard.teacherInfo.grade,
            class: TeacherDashboard.teacherInfo.class
        });

        // 필터 적용 - 관리자 모드 고려
        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        const school = TeacherDashboard.isAdminMode ? (filters.school || TeacherDashboard.teacherInfo.school || '') : (TeacherDashboard.teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || TeacherDashboard.teacherInfo.grade || '') : (TeacherDashboard.teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || TeacherDashboard.teacherInfo.class || '') : (TeacherDashboard.teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="today-emotions-container" style="min-height: calc(100vh - 250px);">
                    <div class="analysis-header">
                        <div class="header-content">
                            <div class="title-section">
                                <h2 class="page-title">
                                    <i class='bx bx-sun'></i> 오늘 마음 날씨
                                </h2>
                                <p class="page-subtitle">오늘 우리 반 학생들의 마음상태를 확인해보세요</p>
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

        console.log('🔍 적용된 필터:', { school, grade, classNum, date: today });

        // 데이터 로드 최적화 - 병렬 처리로 성능 향상
        console.log('📊 데이터 로드 시작...');
        

        
        const [students, todayEmotions, weekEmotions, counselingRequests, worryPosts, aiChatSessions, scheduledCounseling] = await Promise.all([
            getStudentsByClass(school, grade, classNum),
            getTodayEmotions(school, grade, classNum, today),
            getWeekEmotions(school, grade, classNum, today),
            getPendingCounselingRequests(school, grade, classNum),
            getUnansweredWorryPosts(school, grade, classNum),
            getTodayAIChatSessions(school, grade, classNum, today),
            getTodayScheduledCounseling(school, grade, classNum, today)
        ]);

        console.log('📊 데이터 로드 완료:', {
            students: students.length,
            todayEmotions: todayEmotions.length,
            weekEmotions: weekEmotions.length,
            counselingRequests: counselingRequests.length,
            worryPosts: worryPosts.length,
            aiChatSessions: aiChatSessions.length,
            scheduledCounseling: scheduledCounseling.length
        });

        // 통계 계산
        const stats = await calculateTodayStats(students, todayEmotions);
        const alerts = await generateAlerts(students, todayEmotions, counselingRequests, worryPosts);

        // 오늘 상담 신청 학생 목록 필터링
        const todayString = today; // YYYY-MM-DD 형식
        
        const todayCounselingRequests = counselingRequests.filter(request => {
            const getDateString = (request) => {
                if (request.requestDate) return request.requestDate.split('T')[0];
                if (request.date) {
                    if (typeof request.date === 'string') return request.date.split('T')[0];
                    if (request.date.toDate) return request.date.toDate().toISOString().split('T')[0];
                }
                if (request.createdAt) {
                    if (typeof request.createdAt === 'string') return request.createdAt.split('T')[0];
                    if (request.createdAt.toDate) return request.createdAt.toDate().toISOString().split('T')[0];
                }
                return '';
            };
            
            return getDateString(request) === todayString;
        });

        // 전역 변수 저장 (AI 추천용)
        window.currentStats = stats;
        window.currentEmotions = todayEmotions;

        // HTML 생성
        contentArea.innerHTML = `
            <div class="today-dashboard" style="min-height: calc(100vh - 250px);">
                <div class="dashboard-header teacher-header-unified app-shell__teacher-header">
                    <div class="header-content">
                        <div class="title-section">
                            <h2 class="dashboard-title">
                                <i class='bx bx-sun'></i> 오늘 마음 날씨
                            </h2>
                            <p class="header-subtitle">선택한 날짜의 우리 반 친구들의 마음을 확인해보세요</p>
                        </div>
                    </div>
                    <div class="header-actions">
                        <button 
                            id="screenshot-download-btn-unique" 
                            class="btn btn-primary" 
                            onclick="downloadTodayWeatherScreenshot()" 
                            title="오늘 마음 날씨 결과를 이미지로 다운로드"
                            style="
                                background: rgba(255, 255, 255, 0.2) !important;
                                border: 1px solid rgba(255, 255, 255, 0.2) !important;
                                color: white !important;
                                padding: 10px 16px !important;
                                border-radius: 8px !important;
                                font-weight: 600 !important;
                                font-size: 0.9rem !important;
                                display: inline-flex !important;
                                align-items: center !important;
                                gap: 8px !important;
                                transition: all 0.3s ease !important;
                                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1) !important;
                                cursor: pointer !important;
                                white-space: nowrap !important;
                            ">
                            <i class="bx bx-download"></i> 결과 다운로드
                        </button>
                    </div>
                    <div class="date-navigation">
                        <button class="btn btn-icon date-nav-btn" onclick="navigateDate('prev')" title="이전 날">
                            <i class='bx bx-chevron-left'></i>
                        </button>
                        <span class="date-display" onclick="showDatePicker()">${formatDateKoreanWithDay(today)}</span>
                        <button class="btn btn-icon date-nav-btn" onclick="navigateDate('next')" title="다음 날">
                            <i class='bx bx-chevron-right'></i>
                        </button>
                    </div>
                </div>

                <!-- 학급 현황 요약 카드 -->
                <div class="today-summary-cards">
                    <div class="today-summary-card total">
                        <div class="today-card-icon">
                            <i class='bx bx-group'></i>
                        </div>
                        <div class="today-card-content">
                            <h3>전체 학생</h3>
                            <div class="today-value-unit-container">
                                <div class="today-card-value">${stats.totalStudents}</div>
                                <div class="today-card-subtext">명</div>
                            </div>
                        </div>
                    </div>

                    <div class="today-summary-card participated">
                        <div class="today-card-icon">
                            <i class='bx bx-check-circle'></i>
                        </div>
                        <div class="today-card-content">
                            <h3>감정 기록</h3>
                            <div class="today-value-unit-container">
                                <div class="today-card-value">${stats.participatedStudents}</div>
                                <div class="today-card-subtext">명</div>
                            </div>
                            <div class="today-card-subtext">${stats.participationRate}%</div>
                        </div>
                    </div>

                    <div class="today-summary-card attention">
                        <div class="today-card-icon">
                            <i class='bx bx-error-circle'></i>
                        </div>
                        <div class="today-card-content">
                            <h3>관심 필요</h3>
                            <div class="today-value-unit-container">
                                <div class="today-card-value">${stats.attentionNeeded}</div>
                                <div class="today-card-subtext">명</div>
                            </div>
                        </div>
                    </div>

                    <div class="today-summary-card pending">
                        <div class="today-card-icon">
                            <i class='bx bx-time-five'></i>
                        </div>
                        <div class="today-card-content">
                            <h3>대기 중</h3>
                             <div class="today-value-unit-container">
                                <div class="today-card-value">${stats.notParticipated.length}</div>
                                <div class="today-card-subtext">명</div>
                            </div>
                            <div class="today-card-subtext">
                                ${stats.totalStudents === 0 ? '등록된 학생 없음' : '미참여 학생'}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 긴급 알림 섹션 -->
                <div class="alerts-section">
                    <h3 class="section-title">
                        <i class='bx bx-bell'></i> 긴급 알림
                        <span class="alert-count">${alerts.length}</span>
                    </h3>
                    <div class="alerts-container">
                        ${alerts.length > 0 ? 
                            alerts.map(alert => createAlertCard(alert)).join('') :
                            `<div class="no-alerts">
                                <p>🎉 오늘은 특별한 알림이 없습니다!</p>
                                <p class="alert-note">부정 감정(슬퍼, 화가 나, 걱정돼, 외로워)을 강도 5로 기록한 학생이 있으면 알림이 표시됩니다.</p>
                            </div>`
                        }
                    </div>
                </div>

                <!-- 오늘의 감정 분포 -->
                <div class="dashboard-grid">
                    <div class="dashboard-card">
                        <h3 class="today-section-title">
                            <i class='bx bx-pie-chart-alt-2'></i> 오늘의 감정 분포
                            <span class="count-badge">${stats.participatedStudents}명</span>
                        </h3>
                        <div class="chart-container">
                            <canvas id="today-emotion-chart"></canvas>
                        </div>
                    </div>

                    <!-- 미참여 학생 목록 -->
                    <div class="dashboard-card">
                        <h3 class="today-section-title">
                            <i class='bx bx-user-x'></i> 미참여 학생
                            <span class="count-badge">${stats.notParticipated.length}명</span>
                        </h3>
                        <div class="student-list student-grid-3">
                            ${stats.totalStudents === 0 ? 
                                '<p class="empty-message">📝 등록된 학생이 없습니다.</p>' :
                                stats.notParticipated.length > 0 ? 
                                    stats.notParticipated.map(student => `
                                        <div class="student-item-compact">
                                            <span class="student-number">${student.number}번</span>
                                            <span class="student-name">${student.name}</span>
                                        </div>
                                    `).join('') :
                                    '<p class="empty-message">모든 학생이 참여했습니다! 🎉</p>'
                            }
                        </div>
                    </div>
                </div>

                <!-- 상담 관련 2열 그리드 -->
                <div class="counseling-two-column-grid">
                    <!-- 왼쪽: 오늘 상담 신청 학생 목록 -->
                    <div class="counseling-requests-section">
                        <h3 class="section-title">
                            <i class='bx bx-message-dots'></i> 오늘 상담 신청 학생
                            <span class="alert-count">${todayCounselingRequests.length}</span>
                        </h3>
                        <div class="counseling-requests-grid-compact">
                            ${todayCounselingRequests.length > 0 ? 
                                todayCounselingRequests.map(request => createCounselingRequestCard(request)).join('') :
                                '<div class="empty-counseling-message">오늘 상담 신청한 학생이 없습니다.</div>'
                            }
                        </div>
                    </div>

                    <!-- 오른쪽: 오늘 예정된 상담 -->
                    <div class="scheduled-counseling-section">
                        <h3 class="section-title">
                            <i class='bx bx-calendar-check'></i> 오늘 예정된 상담
                            <span class="alert-count" id="scheduled-counseling-count">0</span>
                        </h3>
                        <div class="scheduled-counseling-list" id="scheduled-counseling-container">
                            <!-- 예정된 상담 목록이 여기에 동적으로 추가됩니다 -->
                        </div>
                    </div>
                </div>

                <!-- AI 마음돌봄이와 대화한 학생 목록 -->
                <div class="ai-chat-students-section">
                    <h3 class="section-title">
                        <i class='bx bx-bot'></i> AI 마음돌봄이와 대화한 학생
                        <span class="alert-count" id="ai-chat-count">${aiChatSessions.length}</span>
                    </h3>
                    <div class="ai-chat-students-grid" id="ai-chat-students-container">
                        <!-- AI 상담 학생 카드들이 여기에 동적으로 추가됩니다 -->
                    </div>
                </div>

                <!-- 주간 감정 추이 -->
                <div class="dashboard-card full-width" style="margin-bottom: 30px;">
                    <h3 class="today-section-title">
                        <i class='bx bx-line-chart'></i> 최근 한달 감정 추이
                    </h3>
                    <div class="chart-container" style="margin-bottom: 0; height: 400px;">
                        <canvas id="week-emotion-trend"></canvas>
                    </div>
                    <div class="chart-description" style="text-align: center; margin-top: -20px; margin-bottom: 10px; padding: 10px; color: #666; font-size: 14px;">
                        <p style="margin: 0; padding: 5px 0;"><strong>감정 건강도:</strong> (긍정% - 부정%) | +는 좋음(파랑), -는 주의(핑크), 0은 보통</p>
                    </div>
                </div>

                <!-- 오늘의 AI 학급활동 추천 -->
                <div class="ai-recommendation-section">
                    <div class="section-header">
                        <h3 class="section-title">
                            <i class='bx bx-brain'></i> 오늘의 AI 학급활동 추천
                            <span class="ai-badge">AI</span>
                        </h3>
                        ${todayEmotions.length > 0 ? `
                            <button class="btn btn-secondary btn-refresh" onclick="refreshAIRecommendation()">
                                <i class='bx bx-refresh'></i> 새로운 추천
                            </button>
                        ` : ''}
                    </div>
                    ${todayEmotions.length > 0 ? `
                        <div id="ai-recommendation-content" class="ai-recommendation-content">
                            <div class="loading-recommendation">
                                <div class="loading-spinner"></div>
                                <p>오늘 학생들의 감정을 분석하여 맞춤형 활동을 추천하고 있습니다...</p>
                            </div>
                        </div>
                    ` : `
                        <div class="no-emotions-section">
                            <div class="no-emotions-card">
                                <div class="no-emotions-icon">📭</div>
                                <h3>오늘 등록된 감정기록이 없습니다</h3>
                                <p>학생들이 감정을 기록하면 AI가 맞춤형 학급활동을 추천해드릴게요!</p>
                            </div>
                        </div>
                    `}
                </div>
            </div>
        `;

        // 스크린샷 버튼 이벤트 즉시 설정 (HTML 생성 직후)
        if (window.setupScreenshotButtonNow) {
            const success = window.setupScreenshotButtonNow();
            console.log('✅ 오늘 마음 날씨 HTML 생성 완료 - 스크린샷 버튼 이벤트 설정:', success ? '성공' : '재시도 예정');
            
            // 혹시 실패한 경우를 위한 백업 (매우 짧은 지연)
            if (!success) {
                setTimeout(() => {
                    if (window.todayWeatherScreenshot && !window.todayWeatherScreenshot.buttonSetupComplete) {
                        const retrySuccess = window.setupScreenshotButtonNow();
                        if (retrySuccess) {
                            console.log('🔄 스크린샷 버튼 이벤트 백업 설정: 성공');
                        }
                    }
                }, 10);
            }
        }

        // 차트 그리기 최적화 - 필수 차트 먼저, AI는 나중에
        setTimeout(() => {
            drawTodayEmotionChart(stats.emotionGroups);
            drawWeekEmotionTrend(weekEmotions);
        }, 50);
        
        // AI 상담 기록 로드 (비동기로 처리하여 메인 렌더링을 차단하지 않음)
        setTimeout(() => {
            loadAIChatStudentCards(aiChatSessions);
            loadScheduledCounselingCards(scheduledCounseling);
        }, 100);
        
        // AI 추천은 비동기로 나중에 처리 (UI 블록 방지)
        if (todayEmotions.length > 0) {
            setTimeout(() => {
                generateAIRecommendation();
            }, 200);
        }

    } catch (error) {
        console.error('❌ 오늘 마음 날씨 탭 로드 오류:', error);
        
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
                <h3>오늘 마음 날씨를 불러올 수 없어요</h3>
                <p class="error-message">${errorMessage}</p>
                <p class="error-solution">${solution}</p>
                <div class="error-actions">
                    <button class="btn btn-primary" onclick="renderTodayTab()" style="margin-right: 10px;">
                        🔄 다시 시도
                    </button>
                    <button class="btn btn-secondary" onclick="location.reload()">
                        🔄 페이지 새로고침
                    </button>
                </div>
                <details class="error-details" style="margin-top: 20px;">
                    <summary style="cursor: pointer; color: #666;">기술적 세부사항</summary>
                    <pre style="background: #f5f5f5; padding: 10px; margin-top: 10px; font-size: 0.8rem;">${error.stack || error.message}</pre>
                </details>
            </div>
        `;
    }
}

/**
 * 선택된 날짜의 감정 데이터 가져오기
 */
async function getTodayEmotions(school, grade, classNum, targetDate = null) {
    try {
        const date = targetDate || selectedDate || getTodayDate();
        const emotionsRef = collection(window.db, "emotions");
        
        // 쿼리 조건을 배열로 구성하여 한 번에 처리
        const conditions = [where("date", "==", date)];
        if (school) conditions.push(where("school", "==", school));
        if (grade) conditions.push(where("grade", "==", grade));
        if (classNum) conditions.push(where("class", "==", classNum));
        
        const q = query(emotionsRef, ...conditions);
        const snapshot = await getDocs(q);
        
        // 더 빠른 데이터 변환
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
    } catch (error) {
        console.error('❌ 오늘 감정 데이터 조회 오류:', error);
        return [];
    }
}

async function getWeekEmotions(school, grade, classNum, targetDate = null) {
    try {
        const weekDates = getPast10Weekdays(targetDate, 20);
        
        // 병렬 처리로 성능 향상
        const emotionPromises = weekDates.map(date => 
            getDailyEmotions(date, school, grade, classNum)
        );
        
        const allEmotions = await Promise.all(emotionPromises);
        
        return weekDates.map((date, index) => ({
            date: date,
            emotions: allEmotions[index]
        }));
    } catch (error) {
        if (window.location.hostname === 'localhost') {
            console.error('주간 감정 데이터 조회 오류:', error);
        }
        return [];
    }
}

// 과거 평일 날짜 가져오기 (선택된 날짜 기준) - 최적화됨
function getPast10Weekdays(targetDate = null, count = 20) {
    const dates = [];

    // 기준 날짜 설정 (targetDate가 있으면 사용, 없으면 오늘)
    let baseDate;
    if (targetDate) {
        baseDate = new Date(targetDate);
    } else {
        const now = new Date();
        // 한국 시간대로 변환하여 오늘 날짜 정확히 설정
        const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
        baseDate = new Date(koreaTime.getUTCFullYear(), koreaTime.getUTCMonth(), koreaTime.getUTCDate());
    }

    let daysCollected = 0;
    let daysBack = 0;

    // 기준 날짜부터 과거로 count일의 평일 찾기
    while (daysCollected < count && daysBack <= count * 2) {
        const pastDate = new Date(baseDate);
        pastDate.setDate(baseDate.getDate() - daysBack);

        const dayOfWeek = pastDate.getDay();
        
        // 평일이면 추가 (월~금: 1~5)
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
            const dateString = pastDate.getFullYear() + '-' + 
                              String(pastDate.getMonth() + 1).padStart(2, '0') + '-' + 
                              String(pastDate.getDate()).padStart(2, '0');
            dates.unshift(dateString); // 오래된 날짜가 앞에 오도록
            daysCollected++;
        }

        daysBack++;
    }

    return dates;
}

/**
 * 일별 감정 데이터 가져오기
 */
async function getDailyEmotions(date, school, grade, classNum) {
    try {
        const emotionsRef = collection(window.db, "emotions");
        
        // 쿼리 조건을 배열로 구성하여 한 번에 처리
        const conditions = [where("date", "==", date)];
        if (school) conditions.push(where("school", "==", school));
        if (grade) conditions.push(where("grade", "==", grade));
        if (classNum) conditions.push(where("class", "==", classNum));
        
        const q = query(emotionsRef, ...conditions);
        const snapshot = await getDocs(q);
        
        // 더 빠른 데이터 변환
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
    } catch (error) {
        if (window.location.hostname === 'localhost') {
            console.error('일별 감정 데이터 조회 오류:', error);
        }
        return [];
    }
}

/**
 * 대기 중인 상담 요청 가져오기
 */
async function getPendingCounselingRequests(school, grade, classNum) {
    try {
        const counselingRef = collection(window.db, "counselingRequests");
        
        const conditions = [where("status", "==", "requested")];
        if (school) conditions.push(where("school", "==", school));
        if (grade) conditions.push(where("grade", "==", grade));
        if (classNum) conditions.push(where("class", "==", classNum));
        
        const q = query(counselingRef, ...conditions);
        const snapshot = await getDocs(q);
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
    } catch (error) {
        console.error('상담 요청 조회 오류:', error);
        return [];
    }
}

/**
 * 답변 대기 중인 고민 게시글 가져오기
 */
async function getUnansweredWorryPosts(school, grade, classNum) {
    try {
        const postsRef = collection(window.db, "worryPosts");
        
        const conditions = [where("hasTeacherReply", "==", false)];
        if (school) conditions.push(where("school", "==", school));
        if (grade) conditions.push(where("grade", "==", grade));
        if (classNum) conditions.push(where("class", "==", classNum));
        
        const q = query(postsRef, ...conditions);
        const snapshot = await getDocs(q);
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
    } catch (error) {
        if (window.location.hostname === 'localhost') {
            console.error('고민 게시글 조회 오료:', error);
        }
        return [];
    }
}

/**
 * 오늘의 AI 상담 세션 가져오기
 */
async function getTodayAIChatSessions(school, grade, classNum, targetDate) {
    try {
        console.log('🔍 AI 상담 세션 조회 시작:', { school, grade, classNum, targetDate });
        
        // 필수 매개변수 유효성 검사
        if (!school || !grade || !classNum || !targetDate) {
            console.warn('⚠️ AI 상담 세션 조회: 필수 매개변수가 누락됨', {
                school, grade, classNum, targetDate
            });
            return [];
        }
        
        // 해당 학급의 모든 학생 ID 패턴 생성
        const studentIdPrefix = `${school}_${grade}_${classNum}_`;
        
        // 오늘 날짜 범위 설정 (한국 시간 기준)
        const startOfDay = new Date(targetDate + 'T00:00:00+09:00');
        const endOfDay = new Date(targetDate + 'T23:59:59+09:00');
        
        // 날짜 객체 유효성 검사
        if (isNaN(startOfDay.getTime()) || isNaN(endOfDay.getTime())) {
            console.error('❌ 잘못된 날짜 형식:', targetDate);
            return [];
        }
        
        console.log('📅 검색 범위:', {
            start: startOfDay.toISOString(),
            end: endOfDay.toISOString(),
            studentIdPrefix
        });

        // Firebase 쿼리 - 최근 AI 채팅 세션들을 가져와서 필터링
        const q = window.query(
            window.collection(window.db, 'aiChatSessions'),
            window.limit(100) // 최근 100개 세션 가져오기
        );

        const snapshot = await window.getDocs(q);
        const allSessions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // 해당 학급 학생들의 오늘 세션만 필터링
        const todaySessions = allSessions.filter(session => {
            // 학생 ID 체크
            if (!session.studentId || typeof session.studentId !== 'string') {
                return false;
            }
            
            // 학급 체크
            if (!session.studentId.startsWith(studentIdPrefix)) {
                return false;
            }
            
            // 날짜 체크
            if (!session.startTime) {
                return false;
            }
            
            const sessionDate = new Date(session.startTime);
            return sessionDate >= startOfDay && sessionDate <= endOfDay;
        });

        // JavaScript에서 시간순 정렬 (최신순)
        todaySessions.sort((a, b) => {
            const timeA = new Date(a.startTime || 0);
            const timeB = new Date(b.startTime || 0);
            return timeB - timeA;
        });

        console.log(`✅ AI 상담 세션 ${todaySessions.length}개 로드됨`);
        console.log('📋 세션 목록:', todaySessions.map(s => ({ 
            studentId: s.studentId, 
            startTime: s.startTime,
            messageCount: s.messages?.length || 0 
        })));
        return todaySessions;
        
    } catch (error) {
        console.error('❌ AI 상담 세션 로드 오류:', error);
        return [];
    }
}

/**
 * 오늘의 통계 계산
 */
async function calculateTodayStats(students, todayEmotions) {
    const totalStudents = students.length;
    const participatedStudents = todayEmotions.length;
    const participationRate = totalStudents > 0 ? 
        Math.round((participatedStudents / totalStudents) * 100) : 0;

    // 미참여 학생 찾기 및 번호순 정렬
    const participatedIds = new Set(todayEmotions.map(e => e.studentNumber));
    const notParticipated = students
        .filter(s => !participatedIds.has(s.number))
        .sort((a, b) => a.number - b.number); // 번호 순으로 오름차순 정렬

    // 감정별 그룹화
    const emotionGroups = {};
    todayEmotions.forEach(emotion => {
        if (!emotionGroups[emotion.emotion]) {
            emotionGroups[emotion.emotion] = [];
        }
        emotionGroups[emotion.emotion].push(emotion);
    });

    // 관심 필요 학생 (부정적 감정 + 높은 강도)
    const negativeEmotions = ['슬퍼', '화가 나', '짜증나', '걱정돼'];
    let attentionNeeded = todayEmotions.filter(e => 
                        negativeEmotions.includes(e.emotion) && e.intensity === 5
    ).length;

    // AI 돌봄이 긴급 상황 학생도 관심 필요 학생에 포함
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (teacherInfo) {
            const today = new Date();
            const todayStr = today.toISOString().split('T')[0];
            const aiSessions = await getTodayAIChatSessions(teacherInfo.school, teacherInfo.grade, teacherInfo.class, todayStr);
            
            // 긴급 상황 감지된 AI 세션 중 감정 기록으로 이미 카운트되지 않은 학생 추가
            const emotionStudentNumbers = new Set(todayEmotions.filter(e => 
                negativeEmotions.includes(e.emotion) && e.intensity === 5
            ).map(e => e.studentNumber));
            
            const aiEmergencyStudents = aiSessions.filter(session => {
                if (!checkSessionEmergency(session)) return false;
                
                const studentNumber = session.studentNumber || session.studentId?.split('_')[3];
                return !emotionStudentNumbers.has(studentNumber);
            });
            
            attentionNeeded += aiEmergencyStudents.length;
        }
    } catch (error) {
        console.error('AI 긴급 상황 통계 계산 오류:', error);
    }

    return {
        totalStudents,
        participatedStudents,
        participationRate,
        notParticipated,
        emotionGroups,
        attentionNeeded,
        pendingActions: notParticipated.length
    };
}

/**
 * 알림 생성 - 고민 게시글 제외, 감정 위험 신호 + AI 긴급 상황 포함
 */
async function generateAlerts(students, todayEmotions, counselingRequests, worryPosts) {
    const alerts = [];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워']; // emotion-module.js와 일치

    // 고강도 부정 감정 알림만 포함
    todayEmotions.forEach(emotion => {
        if (negativeEmotions.includes(emotion.emotion) && (emotion.intensity === 5 || parseInt(emotion.intensity) === 5)) {
            alerts.push({
                type: 'emotion',
                level: 'high',
                studentName: emotion.studentName,
                studentNumber: emotion.studentNumber,
                message: `${emotion.emotion} (강도: ${emotion.intensity})를 기록했습니다.`,
                reason: emotion.reason || '',
                action: 'counseling'
            });
        }
    });

    // AI 돌봄이와의 대화에서 긴급 상황 감지된 학생 추가
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (teacherInfo) {
            const today = new Date();
            const todayStr = today.toISOString().split('T')[0];
            const aiSessions = await getTodayAIChatSessions(teacherInfo.school, teacherInfo.grade, teacherInfo.class, todayStr);
            
            aiSessions.forEach(session => {
                if (checkSessionEmergency(session)) {
                    // 이미 감정 알림이 있는 학생인지 확인 (중복 방지)
                    const existingAlert = alerts.find(alert => 
                        alert.studentNumber === session.studentNumber || 
                        alert.studentName === session.studentName
                    );
                    
                    if (!existingAlert) {
                        // 긴급 상황 분석 - 통합된 함수 사용
                        const emergencyAnalysis = getEmergencyAnalysis(session);
                        
                        const emergencyReason = emergencyAnalysis.hasKeywords 
                            ? `위험 키워드: ${emergencyAnalysis.foundKeywords.join(', ')}`
                            : emergencyAnalysis.aiSeverity 
                            ? 'AI가 심각한 상황으로 판단'
                            : 'AI 대화에서 위험 신호 감지';
                        
                        alerts.push({
                            type: 'ai_emergency',
                            level: 'high',
                            studentName: session.studentName,
                            studentNumber: session.studentNumber || session.studentId?.split('_')[3],
                            message: 'AI 돌봄이와의 대화에서 긴급 상황이 감지되었습니다.',
                            reason: emergencyReason,
                            action: 'counseling'
                        });
                    }
                }
            });
        }
    } catch (error) {
        console.error('AI 긴급 상황 알림 생성 오류:', error);
    }

    // 고민 게시글 알림 제외됨 (요청에 따라)
    // 상담 요청도 긴급 알림에서 제외됨

    // 중요도 순으로 정렬
    return alerts.sort((a, b) => {
        const levelOrder = { high: 0, medium: 1, low: 2 };
        return levelOrder[a.level] - levelOrder[b.level];
    });
}

/**
 * 알림 카드 생성
 */
function createAlertCard(alert) {
    const levelClass = {
        high: 'alert-high',
        medium: 'alert-medium',
        low: 'alert-low'
    };

    const actionButtons = {
        counseling: `<button class="btn btn-primary btn-sm" onclick="scheduleCounseling('${alert.studentNumber}')">상담 예약</button>`,
        schedule: `<button class="btn btn-primary btn-sm" onclick="viewCounselingRequest('${alert.studentNumber}')">요청 확인</button>`,
        reply: `<button class="btn btn-primary btn-sm" onclick="goToWorryBoard()">답변하기</button>`
    };

    const emotionIcon = alert.type === 'emotion' ? '😟' : 
                       alert.type === 'counseling' ? '💬' : 
                       alert.type === 'ai_emergency' ? '🤖🚨' : '📝';

    return `
        <div class="alert-card ${levelClass[alert.level]}">
            <!-- 왼쪽: 학생 정보 -->
            <div class="alert-left">
                <div class="alert-icon">
                    ${emotionIcon}
                </div>
                <div class="student-info">
                    <div class="student-name">${alert.studentNumber}번 ${alert.studentName || ''}</div>
                    <div class="student-message">${alert.message}</div>
                </div>
            </div>
            
            <!-- 가운데: 학생의 이야기 -->
            <div class="alert-center">
                ${alert.reason ? `
                    <div class="student-story-text">
                        "${alert.reason}"
                    </div>
                ` : `
                    <div class="no-reason">
                        <span>작성된 내용이 없습니다</span>
                    </div>
                `}
            </div>
            
            <!-- 오른쪽: 액션 버튼 -->
            <div class="alert-right">
                ${actionButtons[alert.action] || ''}
            </div>
        </div>
    `;
}

/**
 * 오늘의 감정 분포 차트 그리기
 */
function drawTodayEmotionChart(emotionGroups) {
    const ctx = document.getElementById('today-emotion-chart');
    if (!ctx) return;

    const emotions = Object.keys(emotionGroups);
    const data = emotions.map(emotion => emotionGroups[emotion].length);
    const colors = emotions.map(emotion => getEmotionColor(emotion));

    // 데이터가 없으면 "데이터 없음" 차트 표시
    if (emotions.length === 0) {
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['감정 기록 없음'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#e0e0e0'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                ...getChartDefaultOptions(),
                plugins: {
                    ...getChartDefaultOptions().plugins,
                    legend: {
                        display: false
                    }
                }
            }
        });
        return;
    }

    const totalCount = data.reduce((sum, count) => sum + count, 0);

    const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: emotions,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            ...getChartDefaultOptions(),
            plugins: {
                ...getChartDefaultOptions().plugins,
                legend: {
                    position: 'right',
                    labels: {
                        boxWidth: 25,
                        boxHeight: 16,
                        padding: 16,
                        font: {
                            size: 16
                        },
                        generateLabels: function(chart) {
                            const data = chart.data;
                            return data.labels.map((label, i) => {
                                const value = data.datasets[0].data[i];
                                return {
                                    text: `${getEmotionIcon(label)} ${label} (${value}명)`,
                                    fillStyle: data.datasets[0].backgroundColor[i],
                                    hidden: false,
                                    index: i
                                };
                            });
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = totalCount > 0 ? Math.round((value / totalCount) * 100) : 0;
                            return `${getEmotionIcon(label)} ${label}: ${value}명 (${percentage}%)`;
                        }
                    }
                }
            },
            onClick: (event, elements) => {
                if (elements.length > 0) {
                    const elementIndex = elements[0].index;
                    const clickedEmotion = emotions[elementIndex];
                    const clickedStudents = emotionGroups[clickedEmotion];
                    // 마우스 클릭 좌표 전달
                    const mouseX = event.native.clientX;
                    const mouseY = event.native.clientY;
                    showEmotionStudentsList(clickedEmotion, clickedStudents, mouseX, mouseY);
                }
            },
            onHover: (event, elements) => {
                event.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                const dataset = chart.data.datasets[0];
                const total = dataset.data.reduce((sum, value) => sum + value, 0);

                // 도넛 가운데에 안내 텍스트 표시
                const centerX = chart.chartArea.left + (chart.chartArea.right - chart.chartArea.left) / 2;
                const centerY = chart.chartArea.top + (chart.chartArea.bottom - chart.chartArea.top) / 2;

                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                
                // 메인 텍스트
                ctx.font = 'bold 15px Arial';
                ctx.fillStyle = '#2c3e50';
                ctx.fillText('클릭하여', centerX, centerY - 12);
                
                // 서브 텍스트
                ctx.font = 'bold 15px Arial';
                ctx.fillStyle = '#3498db';
                ctx.fillText('학생 보기', centerX, centerY + 8);
                
                ctx.restore();

                // 각 섹션의 퍼센트 표시
                chart.data.datasets.forEach((dataset, datasetIndex) => {
                    const meta = chart.getDatasetMeta(datasetIndex);

                    meta.data.forEach((element, index) => {
                        const value = dataset.data[index];
                        const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

                        if (percentage >= 5) {
                            const {x, y} = element.tooltipPosition();

                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.font = 'bold 14px Arial';
                            ctx.fillStyle = '#000';
                            ctx.strokeStyle = '#fff';
                            ctx.lineWidth = 3;

                            ctx.strokeText(percentage + '%', x, y);
                            ctx.fillText(percentage + '%', x, y);

                            ctx.restore();
                        }
                    });
                });
            }
        }]
    });
}

/**
 * 주간 감정 추이 차트 그리기
 */
function drawWeekEmotionTrend(weekEmotions) {
    const ctx = document.getElementById('week-emotion-trend');
    if (!ctx) return;

    const labels = weekEmotions.map(day => {
        const date = new Date(day.date);
        const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
        const month = date.getMonth() + 1;
        const dayNum = date.getDate();
        const weekday = weekdays[date.getDay()];
        return `${month}/${dayNum}(${weekday})`;
    });

    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];

    const emotionData = weekEmotions.map(day => {
        const positive = day.emotions.filter(e => positiveEmotions.includes(e.emotion)).length;
        const neutral = day.emotions.filter(e => neutralEmotions.includes(e.emotion)).length;
        const negative = day.emotions.filter(e => negativeEmotions.includes(e.emotion)).length;
        const total = positive + neutral + negative;

        const positivePercent = total > 0 ? Math.round((positive / total) * 100) : 0;
        const neutralPercent = total > 0 ? Math.round((neutral / total) * 100) : 0;
        const negativePercent = total > 0 ? Math.round((negative / total) * 100) : 0;

        const healthIndex = positivePercent - negativePercent;

        return {
            positive, neutral, negative, total,
            positivePercent, neutralPercent, negativePercent,
            healthIndex
        };
    });

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    type: 'bar',
                    label: '긍정적 감정',
                    data: emotionData.map(d => d.positivePercent),
                    backgroundColor: 'rgba(102, 187, 106, 0.8)',
                    borderColor: 'rgba(102, 187, 106, 1)',
                    borderWidth: 1,
                    stack: 'emotions',
                    order: 3
                },
                {
                    type: 'bar',
                    label: '중립적 감정',
                    data: emotionData.map(d => d.neutralPercent),
                    backgroundColor: 'rgba(255, 193, 7, 0.8)',
                    borderColor: 'rgba(255, 193, 7, 1)',
                    borderWidth: 1,
                    stack: 'emotions',
                    order: 3
                },
                {
                    type: 'bar',
                    label: '부정적 감정',
                    data: emotionData.map(d => d.negativePercent),
                    backgroundColor: 'rgba(239, 108, 108, 0.8)',
                    borderColor: 'rgba(239, 108, 108, 1)',
                    borderWidth: 1,
                    stack: 'emotions',
                    order: 3
                },
                {
                    type: 'line',
                    label: '감정 건강도 (파랑: +, 핑크: -)',
                    data: emotionData.map(d => d.healthIndex),
                    borderColor: '#3F51B5',
                    backgroundColor: 'rgba(63, 81, 181, 0.1)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.3,
                    yAxisID: 'y1',
                    pointBackgroundColor: function(context) {
                        const value = context.parsed?.y || 0;
                        return value >= 0 ? '#3F51B5' : '#E91E63';
                    },
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    order: 1,
                    segment: {
                        borderColor: function(ctx) {
                            const startValue = ctx.p0.parsed.y;
                            const endValue = ctx.p1.parsed.y;
                            const avgValue = (startValue + endValue) / 2;
                            return avgValue >= 0 ? '#3F51B5' : '#E91E63';
                        }
                    }
                }
            ]
        },
        options: {
            ...getChartDefaultOptions(),
            responsive: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                ...getChartDefaultOptions().plugins,
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        afterTitle: function(context) {
                            const index = context[0].dataIndex;
                            const data = emotionData[index];
                            return `참여 학생: ${data.total}명`;
                        },
                        label: function(context) {
                            const datasetLabel = context.dataset.label;
                            const value = context.parsed.y;

                            if (datasetLabel === '감정 건강도 (파랑: +, 핑크: -)') {
                                return `감정 건강도: ${value > 0 ? '+' : ''}${value}점`;
                            } else {
                                const index = context.dataIndex;
                                const data = emotionData[index];
                                let count = 0;

                                if (datasetLabel === '긍정적 감정') count = data.positive;
                                else if (datasetLabel === '중립적 감정') count = data.neutral;
                                else if (datasetLabel === '부정적 감정') count = data.negative;

                                return `${datasetLabel}: ${value}% (${count}명)`;
                            }
                        }
                    }
                },
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        filter: function(item, chart) {
                            // 기준선은 범례에서 숨김
                            return item.text !== '기준선';
                        }
                    },
                    onClick: function(e, legendItem, legend) {
                        const index = legendItem.datasetIndex;
                        const chart = legend.chart;

                        // 감정 건강도는 개별적으로 토글
                        if (legendItem.text === '감정 건강도 (파랑: +, 핑크: -)') {
                            const meta = chart.getDatasetMeta(index);
                            meta.hidden = meta.hidden === null ? !chart.data.datasets[index].hidden : null;
                        } 
                        // 감정 3개는 동시에 토글
                        else {
                            const emotionDatasets = [0, 1, 2]; // 긍정, 중립, 부정
                            const firstMeta = chart.getDatasetMeta(0);
                            const shouldHide = firstMeta.hidden === null ? !chart.data.datasets[0].hidden : null;

                            emotionDatasets.forEach(i => {
                                const meta = chart.getDatasetMeta(i);
                                meta.hidden = shouldHide;
                            });
                        }

                        chart.update();
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    title: {
                        display: true,
                        text: '날짜'
                    }
                },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: '감정 비율 (%)'
                    },
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: '감정 건강도'
                    },
                    min: -100,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value > 0 ? '+' + value : value;
                        }
                    },
                    grid: {
                        drawOnChartArea: true, // false에서 true로 변경
                        color: function(context) {
                            // 0선만 회색으로 표시
                            if (context.tick.value === 0) {
                                return '#999999'; // 0선은 회색으로
                            }
                            return 'rgba(0, 0, 0, 0.05)'; // 다른 격자선은 거의 투명하게
                        },
                        lineWidth: function(context) {
                            // 0선만 굵게 표시
                            if (context.tick.value === 0) {
                                return 1.5; // 0선은 굵게
                            }
                            return 1; // 다른 격자선은 기본 두께
                        },
                        borderDash: function(context) {
                            // 0선만 점선으로 표시
                            if (context.tick.value === 0) {
                                return [8, 4]; // 점선 패턴
                            }
                            return []; // 다른 격자선은 실선
                        }
                    }
                }
            }
        }
    });
}

/**
 * 날짜 한국어 포맷 (요일 포함)
 */
function formatDateKoreanWithDay(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    const weekday = weekdays[date.getDay()];

    return `${year}년 ${month}월 ${day}일 (${weekday})`;
}

// =======================
// 액션 함수들
// =======================

function refreshTodayTab() {
    renderTodayTab();
}

function sendReminder(studentId) {
    alert('알림 기능은 준비 중입니다.');
}

async function scheduleCounseling(studentNumber) {
    try {
        // 특정 학생번호가 있으면 해당 학생으로 프리셋, 없으면 일반 새 상담예약
        if (studentNumber) {
            await showScheduleFormWithStudent(studentNumber);
        } else {
            await showNewScheduleForm();
        }
    } catch (error) {
        console.error('상담 예약 모달 표시 오류:', error);
        showAlert('상담 예약 모달을 표시하는 중 오류가 발생했습니다.');
    }
}

function viewCounselingRequest(studentNumber) {
    loadTab('counseling');
}

function goToWorryBoard() {
    loadTab('counseling');
}

function viewStudentProfile(studentNumber) {
    window.selectedStudent = studentNumber;
    loadTab('students');
}

// =======================
// 캐시 유틸리티 함수들
// =======================

/**
 * 감정 데이터의 해시 생성 (캐시 키용) - UTF-8 안전한 방식
 */
function generateDataHash(emotions) {
    if (!emotions || emotions.length === 0) return 'empty';
    
    // 감정 데이터의 핵심 정보로 해시 생성
    const hashData = emotions.map(e => `${e.emotion}_${e.intensity}_${e.date}`).sort().join('|');
    
    // btoa 대신 간단한 해시 생성 (한글 안전)
    let hash = 0;
    for (let i = 0; i < hashData.length; i++) {
        const char = hashData.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // 32비트 정수로 변환
    }
    
    // 양수로 변환하고 16진수 문자열로 반환
    return Math.abs(hash).toString(16).substring(0, 16);
}

// =======================
// AI 추천 관련 함수들
// =======================

/**
 * AI 학급활동 추천 생성 (캐시 적용)
 */
async function generateAIRecommendation(forceRefresh = false) {
    try {
        if (!window.currentStats || !window.currentEmotions) {
            console.log('통계 데이터가 없어 AI 추천을 생성할 수 없습니다.');
            return;
        }

        const stats = window.currentStats;
        const emotions = window.currentEmotions;

        // 안전한 캐시 키 생성
        let cacheKey;
        try {
            const dataHash = generateDataHash(emotions);
            cacheKey = `ai_recommendation_${selectedDate}_${dataHash}`;
            console.log('✅ 캐시 키 생성 성공:', cacheKey);
        } catch (hashError) {
            console.warn('해시 생성 실패, 기본 캐시 키 사용:', hashError);
            cacheKey = `ai_recommendation_${selectedDate}_fallback`;
        }
        
        // 캐시된 결과 확인 (강제 새로고침이 아닌 경우만)
        if (!forceRefresh) {
            const cachedRecommendation = TeacherDashboard.cache.get(cacheKey);
            if (cachedRecommendation) {
                console.log('💾 캐시된 AI 추천 사용');
                displayRecommendation(cachedRecommendation);
                return;
            }
        }

        console.log('🔄 새로운 AI 추천 생성');

        // 감정 분석 데이터 준비
        const analysisData = prepareEmotionAnalysis(stats, emotions);
        console.log('📊 분석 데이터 준비 완료');

        // Gemini API 호출
        const recommendation = await callGeminiForRecommendation(analysisData);

        // 결과를 캐시에 저장 (30분 유효)
        if (recommendation) {
            TeacherDashboard.cache.set(cacheKey, recommendation);
            console.log('💾 AI 추천 결과 캐시됨');
        }

        // UI 업데이트
        displayRecommendation(recommendation);

    } catch (error) {
        console.error('AI 추천 생성 오류:', error);
        console.error('오류 스택:', error.stack);
        displayRecommendationError();
    }
}

/**
 * 감정 분석 데이터 준비
 */
function prepareEmotionAnalysis(stats, emotions) {
    const totalStudents = stats.totalStudents;
    const participatedStudents = stats.participatedStudents;
    const participationRate = stats.participationRate;

    // 감정별 통계
    const emotionStats = {};
    emotions.forEach(emotion => {
        if (!emotionStats[emotion.emotion]) {
            emotionStats[emotion.emotion] = {
                count: 0,
                totalIntensity: 0,
                reasons: []
            };
        }
        emotionStats[emotion.emotion].count++;
        emotionStats[emotion.emotion].totalIntensity += emotion.intensity;
        if (emotion.reason) {
            emotionStats[emotion.emotion].reasons.push(emotion.reason);
        }
    });

    // 감정별 평균 강도 계산
    Object.keys(emotionStats).forEach(emotion => {
        emotionStats[emotion].averageIntensity = 
            emotionStats[emotion].totalIntensity / emotionStats[emotion].count;
    });

    return {
        totalStudents,
        participatedStudents,
        participationRate,
        emotionStats,
        date: getTodayDate()
    };
}

/**
 * Gemini API 호출하여 추천 받기
 */
async function callGeminiForRecommendation(analysisData) {
    // 🆕 통일된 API 키 관리 함수 사용
    let apiKey;
    try {
        apiKey = await window.getActiveApiKey();
        console.log('✅ 통일된 API 키 관리 시스템 사용 (AI 추천):', apiKey.substring(0, 10) + '...');
    } catch (error) {
        console.warn('API 키 조회 실패, 기본 키 사용:', error);
        apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;



    const prompt = createRecommendationPrompt(analysisData);

    const requestBody = {
        contents: [{
            parts: [{
                text: prompt
            }]
        }],
        generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1000,
            thinkingConfig: { thinkingBudget: 0 }
        }
    };

    // 글로벌 API 큐 시스템 사용 (429 오류 방지)
    if (window.GeminiAPIQueue && window.GeminiAPIQueue.waitForTurn) {
    await window.GeminiAPIQueue.waitForTurn();
    } else {
        // 큐가 없으면 간단한 지연
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        if (response.status === 429) {
            console.warn('API 요청 한도 초과 (429 오류) - AI 추천');
            throw new Error('API 요청이 많아 잠시 대기 중입니다. 잠시 후 다시 시도해주세요.');
        } else {
            throw new Error(`API 호출 실패: ${response.status}`);
        }
    }

    const data = await response.json();
    const recommendation = data.candidates[0].content.parts[0].text;

    return parseRecommendation(recommendation);
}

/**
 * 추천 프롬프트 생성
 */
function createRecommendationPrompt(analysisData) {
    const { totalStudents, participatedStudents, participationRate, emotionStats, date } = analysisData;

    let emotionSummary = '';
    Object.keys(emotionStats).forEach(emotion => {
        const stat = emotionStats[emotion];
        emotionSummary += `${emotion}: ${stat.count}명 (평균 강도: ${stat.averageIntensity.toFixed(1)}/5)\n`;
        if (stat.reasons.length > 0) {
            emotionSummary += `  주요 이유: ${stat.reasons.slice(0, 3).join(', ')}\n`;
        }
    });

    return `
초등학교 교사를 위한 학급활동 추천을 요청합니다.

**오늘의 학급 현황 (${date}):**
- 전체 학생: ${totalStudents}명
- 감정 기록 참여: ${participatedStudents}명 (${participationRate}%)

**학생들의 감정 분포:**
${emotionSummary}

**요청사항:**
위 데이터를 바탕으로 오늘 학급에서 진행하면 좋을 활동 3가지를 추천해주세요.

**응답 형식 (정확히 이 형식으로 답변해주세요):**
[제목1] 활동 제목
[설명1] 활동에 대한 간단한 설명 (2-3줄)
[이유1] 현재 학급 감정 상태와 연결한 추천 이유 (1-2줄)

[제목2] 활동 제목
[설명2] 활동에 대한 간단한 설명 (2-3줄)
[이유2] 현재 학급 감정 상태와 연결한 추천 이유 (1-2줄)

[제목3] 활동 제목
[설명3] 활동에 대한 간단한 설명 (2-3줄)
[이유3] 현재 학급 감정 상태와 연결한 추천 이유 (1-2줄)

**주의사항:**
- 초등학생 수준에 맞는 활동으로 추천
- 교실에서 쉽게 진행할 수 있는 활동
- 현재 감정 상태를 개선하는 데 도움이 되는 활동
- 한국의 초등학교 환경에 적합한 활동
`;
}

/**
 * API 응답 파싱
 */
function parseRecommendation(text) {
    const activities = [];
    const sections = text.split('[제목');

    for (let i = 1; i < Math.min(sections.length, 4); i++) {
        const section = sections[i];
        const titleMatch = section.match(/^(\d+)\]\s*(.+)/);
        const descMatch = section.match(/\[설명\d+\]\s*([^[]+)/);
        const reasonMatch = section.match(/\[이유\d+\]\s*([^[]+)/);

        if (titleMatch && descMatch && reasonMatch) {
            activities.push({
                title: titleMatch[2].trim(),
                description: descMatch[1].trim(),
                reason: reasonMatch[1].trim()
            });
        }
    }

    return activities.length > 0 ? activities : getDefaultRecommendations();
}

/**
 * 기본 추천 활동 (API 실패 시 사용)
 */
function getDefaultRecommendations() {
    return [
        {
            title: '감정 나누기 원탁 회의',
            description: '모둠별로 앉아서 오늘의 기분과 그 이유를 자유롭게 나누는 시간을 가져보세요. 서로의 감정을 공유하고 공감하는 활동입니다.',
            reason: '학생들의 다양한 감정을 표현하고 서로 이해할 수 있는 기회를 제공합니다.'
        },
        {
            title: '마음 건강 체조',
            description: '간단한 스트레칭과 심호흡을 통해 몸과 마음을 이완시키는 활동입니다. 음악과 함께 진행하면 더욱 효과적입니다.',
            reason: '스트레스를 해소하고 긍정적인 에너지를 충전할 수 있습니다.'
        },
        {
            title: '칭찬 릴레이',
            description: '학생들이 서로에게 진심 어린 칭찬을 전하는 활동입니다. 각자 좋은 점을 찾아 칭찬 쪽지를 써서 전달해보세요.',
            reason: '자존감을 높이고 학급 분위기를 밝게 만들어 줍니다.'
        }
    ];
}

/**
 * 추천 결과 화면에 표시
 */
function displayRecommendation(activities) {
    const contentDiv = document.getElementById('ai-recommendation-content');
    if (!contentDiv) return;

    // 활동별 테마 정보
    const themes = [
        {
            className: 'theme-emotion',
            icon: 'bx-heart',
            emoji: '💝',
            category: '감정\n케어', // 2글자씩 줄바꿈
            color: '#FF6B9D'
        },
        {
            className: 'theme-communication',
            icon: 'bx-conversation',
            emoji: '💬',
            category: '소통\n협력', // 2글자씩 줄바꿈
            color: '#4ECDC4'
        },
        {
            className: 'theme-creative',
            icon: 'bx-palette',
            emoji: '🎨',
            category: '창의\n놀이', // 2글자씩 줄바꿈
            color: '#BA68C8'
        }
    ];

    const html = `
        <div class="recommendation-intro">
            <p class="intro-text">
                <i class='bx bx-bulb'></i>
                오늘 학생들의 감정을 분석하여 맞춤형 학급활동을 추천해드립니다.
            </p>
        </div>
        <div class="activities-grid-container">
            ${activities.map((activity, index) => {
                const theme = themes[index] || themes[0];

                return `
                    <div class="activity-card-compact ${theme.className}">
                        <div class="card-header">
                            <div class="title-row">
                                <span class="activity-emoji">${theme.emoji}</span>
                                <h4 class="activity-title">${activity.title}</h4>
                            </div>
                            <span class="activity-category">${theme.category}</span>
                        </div>
                        <div class="card-body">
                            <p class="activity-description">${activity.description}</p>
                            <div class="activity-reason">
                                <i class='bx bx-lightbulb'></i>
                                <span><strong>추천 이유:</strong> ${activity.reason}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
        <div class="recommendation-footer">
            <p class="footer-note">
                <i class='bx bx-info-circle'></i>
                AI 추천은 참고용이며, 학급 상황에 맞게 조정하여 활용하시기 바랍니다.
            </p>
        </div>
    `;

    contentDiv.innerHTML = html;
}

/**
 * 추천 오류 표시
 */
function displayRecommendationError() {
    const contentDiv = document.getElementById('ai-recommendation-content');
    if (!contentDiv) return;

    contentDiv.innerHTML = `
        <div class="recommendation-error">
            <i class='bx bx-error-circle'></i>
            <p>AI 추천을 생성하는 중 오류가 발생했습니다.</p>
            <button class="btn btn-primary" onclick="generateAIRecommendation()">
                다시 시도
            </button>
        </div>
    `;
}

/**
 * AI 추천 새로고침 (캐시 강제 삭제)
 */
function refreshAIRecommendation() {
    const contentDiv = document.getElementById('ai-recommendation-content');
    if (contentDiv) {
        contentDiv.innerHTML = `
            <div class="loading-recommendation">
                <div class="loading-spinner"></div>
                <p>새로운 추천을 생성하고 있습니다...</p>
            </div>
        `;
    }
    
    // 🔧 기존 캐시 강제 삭제
    try {
        if (window.currentEmotions) {
            const dataHash = generateDataHash(window.currentEmotions);
            const cacheKey = `ai_recommendation_${selectedDate}_${dataHash}`;
            TeacherDashboard.cache.clear(cacheKey);
            console.log('🗑️ AI 추천 캐시 삭제:', cacheKey);
        }
        
        // fallback 캐시도 삭제
        const fallbackCacheKey = `ai_recommendation_${selectedDate}_fallback`;
        TeacherDashboard.cache.clear(fallbackCacheKey);
        console.log('🗑️ AI 추천 fallback 캐시 삭제:', fallbackCacheKey);
        
    } catch (error) {
        console.warn('캐시 삭제 중 오류 (계속 진행):', error);
    }
    
    // 🔄 새로운 AI 추천 강제 생성
    generateAIRecommendation(true);
}

/**
 * 감정별 학생 명단을 모달로 표시
 */
function showEmotionStudentsList(emotion, students, mouseX = null, mouseY = null) {
    const totalCount = getTotalEmotionCount();
    const percentage = totalCount > 0 ? Math.round((students.length / totalCount) * 100) : 0;
    
    const modalHtml = `
        <div class="emotion-modal-backdrop" onclick="closeEmotionModal()">
            <div class="emotion-modal-popup" onclick="event.stopPropagation()">
                <div class="emotion-modal-header">
                    <h3>${getEmotionIcon(emotion)} ${emotion}</h3>
                    <div class="emotion-modal-stats">
                        <span class="emotion-count">${students.length}명</span>
                        <span class="emotion-percentage">(${percentage}%)</span>
                    </div>
                    <button class="modal-close-btn" onclick="closeEmotionModal()">
                        <i class='bx bx-x'></i>
                    </button>
                </div>
                <div class="emotion-modal-body">
                    <div class="students-grid">
                        ${students.map(student => `
                            <div class="student-emotion-card">
                                <div class="student-basic-info">
                                    <div class="student-number">${student.studentNumber}번</div>
                                    <div class="student-name">${student.studentName}</div>
                                </div>
                                <div class="emotion-intensity">
                                    <span class="intensity-label">강도:</span>
                                    <span class="intensity-value">${student.intensity}</span>
                                    <div class="intensity-bar">
                                        <div class="intensity-fill" style="width: ${(student.intensity / 5) * 100}%"></div>
                                    </div>
                                </div>
                                ${student.reason ? `
                                    <div class="student-reason">"${student.reason}"</div>
                                ` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
`;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // 모달을 화면 가운데에 표시
    const modal = document.querySelector('.emotion-modal-backdrop');
    
    if (modal) {
        // 모달의 기본 최대 높이를 6-7명 정도 보이도록 설정 (약 600px)
        const maxModalHeight = 600;
        modal.style.maxHeight = maxModalHeight + 'px';
        modal.style.overflowY = 'auto';
        
        // 현재 뷰포트 중앙 배치 (절대 위치 계산)
        setTimeout(() => {
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            
            // 현재 스크롤 위치 계산
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
            const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
            
            console.log(`현재 스크롤: ${scrollLeft}, ${scrollTop}, 뷰포트: ${viewportWidth}x${viewportHeight}`);
            
            // 절대 위치로 현재 보이는 화면에 모달 배치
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
                z-index: 999999 !important;
                padding: 20px !important;
                box-sizing: border-box !important;
                margin: 0 !important;
                border: none !important;
                outline: none !important;
                overflow: auto !important;
            `;
            
            // 모달 컨테이너 중앙 배치
            const modalContainer = modal.querySelector('.emotion-modal-popup');
            if (modalContainer) {
                modalContainer.style.cssText = `
                    max-width: 400px !important;
                    width: 90vw !important;
                    max-height: 80vh !important;
                    overflow-y: auto !important;
                    margin: 0 auto !important;
                    background: white !important;
                    border-radius: 12px !important;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
                    position: relative !important;
                    z-index: 1000000 !important;
                    display: flex !important;
                    flex-direction: column !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    transform: translateY(0) !important;
                `;
            }
            
            // 스크롤 방지 (현재 위치 유지)
            document.body.style.overflow = 'hidden';
            
            // 스크롤 위치 유지 (화면이 위로 이동하는 것 방지)
            setTimeout(() => {
                window.scrollTo({
                    top: scrollTop,
                    left: scrollLeft,
                    behavior: 'instant'
                });
                console.log(`스크롤 위치 복원: ${scrollTop}`);
            }, 10);
            
            console.log(`모달 표시 완료. 현재 뷰포트에 모달 배치됨`);
        }, 50); // 모달 렌더링 완료 후 위치 조정
        
        // 페이지 전체에 클릭 이벤트 리스너 추가
        setTimeout(() => {
            document.addEventListener('click', handleOutsideClick);
        }, 100); // 약간의 지연을 두어 현재 클릭 이벤트와 구분
    }
}

/**
 * 감정 모달 닫기
 */
function closeEmotionModal() {
    const modal = document.querySelector('.emotion-modal-backdrop');
    if (modal) {
        modal.remove();
        // 배경 스크롤 복원
        document.body.style.overflow = '';
        // 외부 클릭 이벤트 리스너 제거
        document.removeEventListener('click', handleOutsideClick);
    }
}

/**
 * 모달 외부 클릭 핸들러
 */
function handleOutsideClick(event) {
    const modal = document.querySelector('.emotion-modal-backdrop');
    if (modal && !modal.contains(event.target)) {
        closeEmotionModal();
    }
}

/**
 * 전체 감정 기록 수 계산
 */
function getTotalEmotionCount() {
    const chart = Chart.getChart('today-emotion-chart');
    if (chart && chart.data && chart.data.datasets[0]) {
        return chart.data.datasets[0].data.reduce((sum, count) => sum + count, 0);
    }
    return 0;
}

/**
 * 날짜 네비게이션 (이전/다음 날로 이동) - 한국 시간대 고려
 */
function navigateDate(direction) {
    const currentDate = new Date(selectedDate + 'T00:00:00');
    
    if (direction === 'prev') {
        currentDate.setDate(currentDate.getDate() - 1);
    } else if (direction === 'next') {
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // 미래 날짜는 한국 시간대 기준 오늘까지만 허용
    const now = new Date();
    const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
    const todayDateOnly = new Date(koreaTime.getUTCFullYear(), koreaTime.getUTCMonth(), koreaTime.getUTCDate());
    const targetDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
    
    if (targetDateOnly > todayDateOnly) {
        alert('미래 날짜는 선택할 수 없습니다.');
        return;
    }
    
    // 새로운 날짜로 데이터 다시 로드
    const newDateString = formatDate(currentDate);
    selectedDate = newDateString;
    renderTodayTab();
}

/**
 * 날짜 선택기 표시 - 인라인 달력 방식
 */
function showDatePicker() {
    // 기존 달력이 있다면 제거
    const existingPicker = document.querySelector('.inline-date-picker');
    if (existingPicker) {
        existingPicker.remove();
        return; // 토글 방식으로 닫기
    }

    // 날짜 표시 요소 찾기
    const dateDisplay = document.querySelector('.date-display');
    if (!dateDisplay) return;

    // 달력 컨테이너 생성
    const picker = document.createElement('div');
    picker.className = 'inline-date-picker';
    picker.style.cssText = `
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        padding: 15px;
        z-index: 1000;
        margin-top: 5px;
        min-width: 250px;
    `;

    picker.innerHTML = `
        <div style="margin-bottom: 10px;">
            <label style="display: block; margin-bottom: 5px; color: #666; font-size: 0.9rem; font-weight: 500;">날짜 선택</label>
            <input type="date" id="inline-date-input" value="${selectedDate}" max="${getTodayDate()}" 
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem;">
        </div>
        <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" class="picker-cancel-btn" style="padding: 6px 12px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer; font-size: 0.9rem;">취소</button>
            <button type="button" class="picker-confirm-btn" style="padding: 6px 12px; border: none; background: #007bff; color: white; border-radius: 4px; cursor: pointer; font-size: 0.9rem;">확인</button>
        </div>
    `;

    // 날짜 표시 요소의 부모에 상대 위치 설정
    const dateNavigation = dateDisplay.parentElement;
    dateNavigation.style.position = 'relative';
    
    // 달력을 날짜 표시 요소 바로 아래에 추가
    dateNavigation.appendChild(picker);

    // 이벤트 리스너 추가
    const dateInput = picker.querySelector('#inline-date-input');
    const cancelBtn = picker.querySelector('.picker-cancel-btn');
    const confirmBtn = picker.querySelector('.picker-confirm-btn');

    // 취소 버튼
    cancelBtn.addEventListener('click', () => {
        picker.remove();
    });

    // 확인 버튼
    confirmBtn.addEventListener('click', () => {
        const newDate = dateInput.value;
        if (newDate && newDate !== selectedDate) {
            selectedDate = newDate;
            renderTodayTab();
        }
        picker.remove();
    });

    // Enter 키로 확인
    dateInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const newDate = dateInput.value;
            if (newDate && newDate !== selectedDate) {
                selectedDate = newDate;
                renderTodayTab();
            }
            picker.remove();
        } else if (e.key === 'Escape') {
            picker.remove();
        }
    });

    // 외부 클릭 시 닫기
    const handleOutsideClick = (e) => {
        if (!picker.contains(e.target) && !dateDisplay.contains(e.target)) {
            picker.remove();
            document.removeEventListener('click', handleOutsideClick);
        }
    };
    
    // 약간의 딜레이 후에 외부 클릭 이벤트 추가 (현재 클릭 이벤트와 겹치지 않도록)
    setTimeout(() => {
        document.addEventListener('click', handleOutsideClick);
    }, 100);

    // 입력 필드에 포커스
    setTimeout(() => {
        dateInput.focus();
    }, 100);
}

/**
 * 날짜에 일수 더하기 유틸리티
 */
function addDays(dateString, days) {
    const date = new Date(dateString);
    date.setDate(date.getDate() + days);
    return formatDate(date);
}

/**
 * Date 객체를 YYYY-MM-DD 형식으로 변환
 */
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 오늘 우리반 감정상태 분석 생성 (제미나이 AI 사용, 캐시 적용)
 */
async function generateClassEmotionAnalysis(stats, emotions, targetDate) {
    console.log('=== generateClassEmotionAnalysis 함수 시작 (제미나이 AI 분석) ===');
    
    const contentContainer = document.getElementById('class-emotion-analysis-content');
    
    try {
        // 캐시 키 생성 (날짜 + 감정 데이터 해시)
        const cacheKey = `emotion_analysis_${targetDate}_${generateDataHash(emotions)}`;
        
        // 캐시된 결과 확인
        const cachedAnalysis = TeacherDashboard.cache.get(cacheKey);
        if (cachedAnalysis) {
            console.log('💾 캐시된 감정 분석 사용');
            displayAIEmotionAnalysis(cachedAnalysis);
            return;
        }

        console.log('🔄 새로운 감정 분석 생성');

        // 감정 분석 데이터 준비
        const analysisData = prepareClassEmotionAnalysis(stats, emotions, targetDate);
        
        // 데이터 확인 로그
        console.log('감정 분석 데이터:', analysisData);
        console.log('감정 분포:', analysisData.emotionDistribution);
        console.log('감정 요약:', analysisData.emotionSummary);
        
        // 제미나이 AI로 분석 요청
        const aiAnalysisText = await callGeminiForEmotionAnalysis(analysisData);
        
        // 결과를 캐시에 저장
        if (aiAnalysisText) {
            TeacherDashboard.cache.set(cacheKey, aiAnalysisText);
            console.log('💾 감정 분석 결과 캐시됨');
        }
        
        // AI 분석 결과 표시
        displayAIEmotionAnalysis(aiAnalysisText);
        
    } catch (error) {
        console.error('감정상태 분석 생성 오류:', error);
        console.error('오류 상세:', error.message);
        
        try {
            // 오류 시 기본 분석으로 폴백
            const analysisData = prepareClassEmotionAnalysis(stats, emotions, targetDate);
            const fallbackText = generateEmotionAnalysisText(analysisData);
            displayFallbackEmotionAnalysis(fallbackText);
        } catch (fallbackError) {
            console.error('폴백 분석도 실패:', fallbackError);
            displayClassAnalysisError();
        }
    }
}

/**
 * 감정상태 분석 데이터 준비
 */
function prepareClassEmotionAnalysis(stats, emotions, targetDate) {
    const analysisData = {
        date: targetDate,
        totalStudents: stats.totalStudents,
        participatedStudents: stats.participatedStudents,
        participationRate: stats.participationRate,
        emotionDistribution: stats.emotionGroups,
        attentionNeeded: stats.attentionNeeded,
        notParticipated: stats.notParticipated.length,
        dominantEmotion: getDominantEmotion(stats.emotionGroups),
        emotionSummary: getEmotionSummary(stats.emotionGroups),
        healthScore: calculateEmotionHealthScore(stats.emotionGroups)
    };

    return analysisData;
}

/**
 * 주요 감정 찾기
 */
function getDominantEmotion(emotionGroups) {
    let maxCount = 0;
    let dominantEmotion = '';
    
    for (const [emotion, data] of Object.entries(emotionGroups)) {
        if (data.count > maxCount) {
            maxCount = data.count;
            dominantEmotion = emotion;
        }
    }
    
    return { emotion: dominantEmotion, count: maxCount };
}

/**
 * 감정 요약 생성
 */
function getEmotionSummary(emotionGroups) {
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    let neutralCount = 0;
    
    for (const [emotion, data] of Object.entries(emotionGroups)) {
        if (positiveEmotions.includes(emotion)) {
            positiveCount += data.count;
        } else if (negativeEmotions.includes(emotion)) {
            negativeCount += data.count;
        } else {
            neutralCount += data.count;
        }
    }
    
    const total = positiveCount + negativeCount + neutralCount;
    
    return {
        positive: { count: positiveCount, percentage: total > 0 ? Math.round((positiveCount / total) * 100) : 0 },
        negative: { count: negativeCount, percentage: total > 0 ? Math.round((negativeCount / total) * 100) : 0 },
        neutral: { count: neutralCount, percentage: total > 0 ? Math.round((neutralCount / total) * 100) : 0 }
    };
}

/**
 * 감정 건강도 점수 계산
 */
function calculateEmotionHealthScore(emotionGroups) {
    const summary = getEmotionSummary(emotionGroups);
    const healthScore = summary.positive.percentage - summary.negative.percentage;
    
    let status = '';
    let color = '';
    
    if (healthScore >= 20) {
        status = '매우 좋음';
        color = '#4CAF50';
    } else if (healthScore >= 0) {
        status = '양호';
        color = '#8BC34A';
    } else if (healthScore >= -20) {
        status = '주의';
        color = '#FF9800';
    } else {
        status = '관심 필요';
        color = '#F44336';
    }
    
    return { score: healthScore, status, color };
}

/**
 * 감정상태 분석 결과 표시
 */
function displayClassEmotionAnalysis(analysisData) {
    const contentContainer = document.getElementById('class-emotion-analysis-content');
    
    const analysisText = generateEmotionAnalysisText(analysisData);
    
    contentContainer.innerHTML = `
        <div class="emotion-analysis-text-container">
            <div class="analysis-icon">
                <i class='bx bx-brain'></i>
            </div>
            <div class="analysis-content">
                ${analysisText}
            </div>
        </div>
    `;
}

/**
 * 감정상태 분석 텍스트 생성
 */
function generateEmotionAnalysisText(analysisData) {
    const { 
        totalStudents, 
        participatedStudents, 
        participationRate, 
        dominantEmotion, 
        emotionSummary, 
        healthScore,
        notParticipated 
    } = analysisData;

    let analysisText = '';

    // 1. 기본 현황 설명
    if (participatedStudents === 0) {
        analysisText = `
            <p class="analysis-paragraph">
                <strong>📊 참여 현황:</strong> 
                오늘은 아직 감정을 기록한 학생이 없습니다. 전체 ${totalStudents}명의 학생들이 감정 기록을 기다리고 있어요.
            </p>
            <p class="analysis-paragraph">
                <strong>💡 제안:</strong> 
                학생들에게 오늘의 감정을 기록하도록 안내해주시면 좋겠습니다.
            </p>
        `;
    } else {
        // 2. 참여율 분석
        let participationComment = '';
        if (participationRate >= 90) {
            participationComment = '매우 높은 참여율을 보이고 있습니다! 👍';
        } else if (participationRate >= 70) {
            participationComment = '양호한 참여율을 보이고 있습니다.';
        } else if (participationRate >= 50) {
            participationComment = '보통 수준의 참여율입니다.';
        } else {
            participationComment = '참여율이 낮은 편입니다. 학생들의 참여를 독려해보세요.';
        }

        analysisText += `
            <p class="analysis-paragraph">
                <strong>📊 참여 현황:</strong> 
                전체 ${totalStudents}명 중 ${participatedStudents}명이 감정을 기록했습니다(${participationRate}%). ${participationComment}
            </p>
        `;

        // 3. 주요 감정 분석
        if (dominantEmotion.emotion) {
            const dominantPercent = Math.round((dominantEmotion.count / participatedStudents) * 100);
            const emotionIcon = getEmotionIcon(dominantEmotion.emotion);
            
            analysisText += `
                <p class="analysis-paragraph">
                    <strong>🎯 주요 감정:</strong> 
                    가장 많은 학생들이 선택한 감정은 "${emotionIcon} ${dominantEmotion.emotion}"입니다. 
                    총 ${dominantEmotion.count}명(${dominantPercent}%)의 학생이 이 감정을 표현했어요.
                </p>
            `;
        }

        // 4. 감정 분포 분석
        const { positive, negative, neutral } = emotionSummary;
        let distributionComment = '';

        if (positive.percentage >= 60) {
            distributionComment = '우리반이 전반적으로 긍정적인 분위기입니다! 😊';
        } else if (negative.percentage >= 40) {
            distributionComment = '부정적인 감정을 느끼는 학생들이 많습니다. 관심과 배려가 필요해보입니다. 😟';
        } else if (positive.percentage >= 40) {
            distributionComment = '긍정적인 학생들이 많지만, 다양한 감정들이 고루 분포되어 있습니다.';
        } else {
            distributionComment = '학생들의 감정이 고르게 분포되어 있습니다.';
        }

        analysisText += `
            <p class="analysis-paragraph">
                <strong>🌈 감정 분포:</strong> 
                긍정적 감정 ${positive.percentage}%, 보통 감정 ${neutral.percentage}%, 부정적 감정 ${negative.percentage}%로 나타났습니다. ${distributionComment}
            </p>
        `;

        // 5. 감정 건강도 분석
        let healthComment = '';
        let healthIcon = '';

        if (healthScore.score >= 20) {
            healthComment = '매우 건강한 감정 상태를 보이고 있습니다!';
            healthIcon = '💚';
        } else if (healthScore.score >= 0) {
            healthComment = '안정적인 감정 상태입니다.';
            healthIcon = '💙';
        } else if (healthScore.score >= -20) {
            healthComment = '주의 깊게 살펴볼 필요가 있습니다.';
            healthIcon = '💛';
        } else {
            healthComment = '전문적인 관심과 지원이 필요한 상황입니다.';
            healthIcon = '❤️';
        }

        analysisText += `
            <p class="analysis-paragraph">
                <strong>${healthIcon} 감정 건강도:</strong> 
                ${healthScore.score > 0 ? '+' : ''}${healthScore.score}점으로 "${healthScore.status}" 수준입니다. ${healthComment}
            </p>
        `;

        // 6. 미참여 학생 안내
        if (notParticipated > 0) {
            analysisText += `
                <p class="analysis-paragraph">
                    <strong>👥 미참여 학생:</strong> 
                    ${notParticipated}명의 학생이 아직 감정을 기록하지 않았습니다. 이들의 마음상태도 확인해보시기 바랍니다.
                </p>
            `;
        }

        // 7. 추천 사항
        let recommendations = [];
        
        if (participationRate < 70) {
            recommendations.push('전체 학생들의 참여를 독려해주세요');
        }
        
        if (negative.percentage >= 30) {
            recommendations.push('부정적 감정을 느끼는 학생들과의 개별 대화 시간을 가져보세요');
        }
        
        if (positive.percentage >= 60) {
            recommendations.push('긍정적인 분위기를 유지하고 격려해주세요');
        }
        
        if (healthScore.score < -10) {
            recommendations.push('학급 전체의 정서적 지원 프로그램을 고려해보세요');
        }

        if (recommendations.length > 0) {
            analysisText += `
                <p class="analysis-paragraph recommendation">
                    <strong>💡 교사 제안:</strong> 
                    ${recommendations.join(', ')}.
                </p>
            `;
        }
    }

    return analysisText;
}

/**
 * 제미나이 AI로 감정상태 분석 요청
 */
async function callGeminiForEmotionAnalysis(analysisData) {
    console.log('=== 제미나이 AI 감정상태 분석 요청 시작 ===');
    
    const prompt = createEmotionAnalysisPrompt(analysisData);
    
    try {
        // 🆕 통일된 API 키 관리 함수 사용
        let apiKey;
        try {
            apiKey = await window.getActiveApiKey();
            console.log('✅ 통일된 API 키 관리 시스템 사용 (감정분석):', apiKey.substring(0, 10) + '...');
        } catch (error) {
            console.warn('API 키 조회 실패, 기본 키 사용:', error);
            apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        }

        console.log('API 요청 프롬프트:', prompt.substring(0, 200) + '...');

        // 글로벌 API 큐 시스템 사용 (429 오류 방지)
        await window.GeminiAPIQueue.waitForTurn();

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 1024,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        console.log('API 응답 상태:', response.status);

        if (!response.ok) {
            if (response.status === 429) {
                console.warn('API 요청 한도 초과 (429 오류) - 오늘 마음날씨');
                throw new Error('API 요청이 많아 잠시 대기 중입니다. 잠시 후 다시 시도해주세요.');
            } else {
                const errorData = await response.text();
                console.error('Gemini API 오류 응답:', errorData);
                throw new Error(`API 요청 실패: ${response.status} - ${errorData}`);
            }
        }

        const data = await response.json();
        console.log('Gemini API 전체 응답:', data);

        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
            const analysisText = data.candidates[0].content.parts[0].text;
            console.log('생성된 감정분석:', analysisText);
            return analysisText;
        } else {
            console.error('AI 응답 구조가 예상과 다름:', data);
            throw new Error('AI 응답에서 분석 내용을 찾을 수 없습니다');
        }

    } catch (error) {
        console.error('제미나이 API 호출 오류:', error);
        throw error;
    }
}

/**
 * 감정상태 분석을 위한 프롬프트 생성
 */
function createEmotionAnalysisPrompt(analysisData) {
    const { 
        totalStudents, 
        participatedStudents, 
        participationRate, 
        dominantEmotion, 
        emotionSummary, 
        healthScore,
        notParticipated,
        emotionDistribution
    } = analysisData;

    // 개별 감정 분포 정보 (더 자세하게)
    let emotionDetails = '';
    if (Object.keys(emotionDistribution).length === 0) {
        emotionDetails = '- 아직 감정 기록이 없습니다.\n';
    } else {
        for (const [emotion, data] of Object.entries(emotionDistribution)) {
            if (data.count > 0) {
                const percentage = participatedStudents > 0 ? Math.round((data.count / participatedStudents) * 100) : 0;
                emotionDetails += `- ${emotion}: ${data.count}명 (${percentage}%)\n`;
            }
        }
    }

    // 주요 감정 정보
    const dominantInfo = dominantEmotion.emotion ? 
        `주요 감정: ${dominantEmotion.emotion} (${dominantEmotion.count}명)` : 
        '주요 감정: 없음';

    const prompt = `
당신은 초등학교 교사를 위한 학급 감정상태 분석 전문가입니다. 
오늘 우리 반 학생들의 감정 데이터를 분석하여, 교사가 쉽게 이해할 수 있는 자연스러운 문장으로 설명해주세요.

## 오늘의 감정 데이터:
- 전체 학생 수: ${totalStudents}명
- 감정 기록 학생 수: ${participatedStudents}명
- 참여율: ${participationRate}%
- 미참여 학생: ${notParticipated}명

## 감정 분포:
${emotionDetails}

## 감정 요약:
- 긍정적 감정: ${emotionSummary.positive.percentage}% (${emotionSummary.positive.count}명)
- 보통 감정: ${emotionSummary.neutral.percentage}% (${emotionSummary.neutral.count}명)
- 부정적 감정: ${emotionSummary.negative.percentage}% (${emotionSummary.negative.count}명)

## ${dominantInfo}

## 감정 건강도:
- 점수: ${healthScore.score > 0 ? '+' : ''}${healthScore.score}점
- 상태: ${healthScore.status}

## 분석 요청사항:
1. 참여 현황에 대한 분석과 평가
2. 주요 감정과 전반적인 감정 분포 해석  
3. 감정 건강도의 의미와 평가
4. 우려사항이나 특별히 주목할 점

## 작성 가이드라인:
- 교사가 읽기 쉬운 자연스러운 문장으로 작성
- 전문적이지만 따뜻하고 건설적인 톤
- 구체적인 수치와 함께 해석 제공
- 이모지를 적절히 사용하여 친근함 표현
- 3-4개의 문단으로 구성 (각 문단은 2-3문장)
- 제안이나 조언은 하지 말고 분석과 관찰 내용만 작성

분석을 시작해주세요:
`;

    return prompt;
}

/**
 * AI 감정상태 분석 결과 표시
 */
function displayAIEmotionAnalysis(aiAnalysisText) {
    const contentContainer = document.getElementById('class-emotion-analysis-content');
    
    // AI 응답 텍스트를 문단으로 분리하고 포맷팅
    const formattedText = formatAIAnalysisText(aiAnalysisText);
    
    contentContainer.innerHTML = `
        <div class="emotion-analysis-text-container">
            <div class="analysis-icon ai-icon">
                <i class='bx bx-brain'></i>
            </div>
            <div class="analysis-content">
                <div class="ai-analysis-header">
                    <span class="ai-badge">🤖 AI 분석</span>
                    <span class="analysis-timestamp">방금 분석됨</span>
                </div>
                ${formattedText}
            </div>
        </div>
    `;
}

/**
 * AI 분석 텍스트 포맷팅
 */
function formatAIAnalysisText(text) {
    // 텍스트를 문단으로 분리
    const paragraphs = text.split('\n').filter(p => p.trim().length > 0);
    
    return paragraphs.map(paragraph => {
        // 굵은 텍스트나 특수 형식 처리
        const formattedParagraph = paragraph
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')  // **텍스트** -> <strong>텍스트</strong>
            .replace(/\*(.*?)\*/g, '<em>$1</em>');  // *텍스트* -> <em>텍스트</em>
        
        return `<p class="analysis-paragraph">${formattedParagraph}</p>`;
    }).join('');
}

/**
 * 폴백 감정상태 분석 표시 (AI 실패 시)
 */
function displayFallbackEmotionAnalysis(fallbackText) {
    const contentContainer = document.getElementById('class-emotion-analysis-content');
    
    contentContainer.innerHTML = `
        <div class="emotion-analysis-text-container">
            <div class="analysis-icon">
                <i class='bx bx-brain'></i>
            </div>
            <div class="analysis-content">
                <div class="fallback-notice">
                    <span class="fallback-badge">📊 기본 분석</span>
                    <span class="fallback-message">AI 분석을 일시적으로 사용할 수 없어 기본 분석을 제공합니다</span>
                </div>
                ${fallbackText}
            </div>
        </div>
    `;
}

/**
 * 감정상태 분석 오류 표시
 */
function displayClassAnalysisError() {
    const contentContainer = document.getElementById('class-emotion-analysis-content');
    
    contentContainer.innerHTML = `
        <div class="analysis-error">
            <i class='bx bx-error-circle'></i>
            <p>감정상태 분석을 불러오는 중 오류가 발생했습니다.</p>
            <button class="btn btn-primary btn-sm" onclick="generateClassEmotionAnalysis(window.currentStats, window.currentEmotions, selectedDate)">
                다시 시도
            </button>
        </div>
    `;
}

/**
 * 상담 요청 카드 생성 (컴팩트 버전)
 */
function createCounselingRequestCard(request) {
    const urgencyClass = {
        'urgent': 'urgent',
        'high': 'high',
        'normal': 'normal'
    };

    return `
        <div class="counseling-request-card-compact ${urgencyClass[request.urgency] || 'normal'}">
            <div class="compact-student-info">
                <div class="compact-avatar">${getStudentEmoji(request.studentNumber)}</div>
                <div class="compact-details">
                    <div class="compact-name">${request.studentNumber}번 ${request.studentName}</div>
                    <div class="compact-topic">${request.topic}</div>
                </div>
            </div>
            <div class="compact-actions">
                <button class="btn-compact btn-schedule" onclick="scheduleFromToday('${request.id}')">
                    일정잡기
                </button>
            </div>
        </div>
    `;
}

/**
 * 오늘 탭에서 상담 일정잡기
 */
async function scheduleFromToday(requestId) {
    try {
        // 상담 요청 데이터 가져오기
        const filters = TeacherDashboard.filters;
        const school = filters.school || TeacherDashboard.teacherInfo.school;
        const grade = filters.grade || TeacherDashboard.teacherInfo.grade;
        const classNum = filters.class || TeacherDashboard.teacherInfo.class;
        
        const counselingRequests = await getPendingCounselingRequests(school, grade, classNum);
        const request = counselingRequests.find(r => r.id === requestId);
        
        if (!request) {
            showAlert('상담 요청을 찾을 수 없습니다.');
            return;
        }
        
        // 상담 예약 모달 표시
        showScheduleModal(request);
        
    } catch (error) {
        console.error('상담 예약 시작 오류:', error);
        showAlert('상담 예약을 시작하는 중 오류가 발생했습니다.');
    }
}

/**
 * 오늘 탭에서 즉시 상담 진행
 */
async function conductImmediateFromToday(requestId) {
    try {
        // 상담 요청 데이터 가져오기
        const filters = TeacherDashboard.filters;
        const school = filters.school || TeacherDashboard.teacherInfo.school;
        const grade = filters.grade || TeacherDashboard.teacherInfo.grade;
        const classNum = filters.class || TeacherDashboard.teacherInfo.class;
        
        const counselingRequests = await getPendingCounselingRequests(school, grade, classNum);
        const request = counselingRequests.find(r => r.id === requestId);
        
        if (!request) {
            showAlert('상담 요청을 찾을 수 없습니다.');
            return;
        }
        
        // 즉시 상담용 가상 스케줄 객체 생성
        const schedule = {
            id: `immediate_${Date.now()}`,
            studentNumber: request.studentNumber,
            studentName: request.studentName,
            school: request.school,
            grade: request.grade,
            class: request.class,
            topic: request.topic,
            originalEmotion: request.emotion,
            originalReason: request.reason,
            date: getTodayDate(),
            time: getCurrentTime(),
            location: '교실',
            status: 'immediate',
            originalRequestId: requestId
        };
        
        // 상담 진행 모달 표시
        showImmediateCounselingModal(schedule);
        
    } catch (error) {
        console.error('즉시 상담 시작 오류:', error);
        showAlert('상담을 시작하는 중 오류가 발생했습니다.');
    }
}

/**
 * 즉시 상담 모달 표시
 */
function showImmediateCounselingModal(schedule) {
    const modalContent = `
        <div class="counseling-conduct-container-v2">
            <!-- 헤더 정보 (한 줄로 압축) -->
            <div class="conduct-header">
                <div class="student-basic">
                    <span class="student-emoji">${getStudentEmoji(schedule.studentNumber)}</span>
                    <div class="student-info">
                        <h3>${schedule.studentNumber}번 ${schedule.studentName}</h3>
                        <span class="topic-label">${schedule.topic}</span>
                    </div>
                </div>
                <div class="datetime-info">
                    <div class="date-time">${formatDateKoreanWithDay(schedule.date)} ${schedule.time}</div>
                    <div class="location">📍 ${schedule.location}</div>
                </div>
            </div>

            <!-- 학생의 원래 감정 상태 표시 -->
            ${schedule.originalEmotion ? `
                <div class="student-emotion-info">
                    <div class="emotion-header">
                        <span class="emotion-icon">💭</span>
                        <span class="emotion-title">학생의 현재 감정 상태</span>
                    </div>
                    <div class="emotion-content">
                        <span class="emotion-badge">${getEmotionIcon(schedule.originalEmotion)} ${schedule.originalEmotion}</span>
                        ${schedule.originalReason ? `<span class="emotion-reason">"${schedule.originalReason}"</span>` : ''}
                    </div>
                </div>
            ` : ''}

            <form onsubmit="submitImmediateCounseling(event, '${schedule.originalRequestId}', '${schedule.id}', '${schedule.studentNumber}', '${schedule.studentName}', '${schedule.topic}')">
                <!-- 학생 정보를 hidden 필드로 전달 -->
                <input type="hidden" name="studentNumber" value="${schedule.studentNumber}">
                <input type="hidden" name="studentName" value="${schedule.studentName}">
                <input type="hidden" name="originalTopic" value="${schedule.topic}">
                <div class="conduct-form">
                    <!-- 상담 일시 입력 -->
                    <div class="form-row">
                        <div class="form-col">
                            <label>상담 날짜 <span class="required">*</span></label>
                            <input type="date" name="date" value="${getTodayDate()}" required>
                        </div>
                        <div class="form-col">
                            <label>상담 시간 <span class="required">*</span></label>
                            <select name="time" required>
                                ${getTimeOptions(getCurrentTime())}
                            </select>
                        </div>
                    </div>

                    <div class="form-section">
                        <label>상담 장소 <span class="required">*</span></label>
                        <input type="text" name="location" value="교실" required>
                    </div>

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
                            <input type="date" name="nextDate" min="${getTodayDate()}">
                            <small class="form-hint">추가 상담이 필요한 경우만</small>
                        </div>
                    </div>
                </div>

                <div class="conduct-actions">
                    <button type="submit" class="btn-conduct-primary">
                        ✅ 상담 완료
                    </button>
                    <button type="button" class="btn-conduct-cancel" onclick="hideModal()">
                        취소
                    </button>
                </div>
            </form>
        </div>
    `;

    showModal('즉시 상담 진행', modalContent, 'medium');
}

/**
 * 즉시 상담 완료 제출
 */
async function submitImmediateCounseling(event, originalRequestId, scheduleId, studentNumber, studentName, originalTopic) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('상담 기록 저장 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        const filters = TeacherDashboard.filters;
        
        // 폼 데이터에서 학생 정보 가져오기 (hidden 필드에서)
        const finalStudentNumber = data.studentNumber || studentNumber;
        const finalStudentName = data.studentName || studentName;
        const finalTopic = data.originalTopic || originalTopic;
        
        console.log('상담 완료 처리 - 학생 정보:', {
            studentNumber: finalStudentNumber,
            studentName: finalStudentName,
            topic: finalTopic
        });
        
        // 상담 기록 저장
        const counselingRecord = {
            id: scheduleId,
            studentNumber: parseInt(finalStudentNumber),
            studentName: finalStudentName,
            school: filters.school || teacherInfo.school,
            grade: filters.grade || teacherInfo.grade,
            class: filters.class || teacherInfo.class,
            teacherId: teacherInfo.id,
            teacherName: teacherInfo.name,
            date: data.date || getTodayDate(),
            time: data.time || getCurrentTime(),
            location: data.location || '교실',
            topic: finalTopic || '즉시 상담',
            summary: data.summary,
            result: data.result,
            studentCondition: data.studentCondition || null,
            notes: data.notes || null,
            followUpNeeded: data.result === 'follow-up',
            nextDate: data.nextDate || null,
            status: 'completed',
            originalRequestId: originalRequestId,
            createdAt: new Date().toISOString(),
            completedAt: new Date().toISOString()
        };

        // Firebase에 저장 - 예정된 상담인 경우 기존 문서 업데이트, 즉시 상담인 경우 새 문서 생성
        if (scheduleId.startsWith('immediate_')) {
            // 즉시 상담인 경우 새 문서 생성
            await addDoc(collection(window.db, "counselingRecords"), counselingRecord);
        } else {
            // 예정된 상담인 경우 기존 문서 업데이트
            const scheduleDoc = window.doc(window.db, "counselingRecords", scheduleId);
            await window.updateDoc(scheduleDoc, {
                status: 'completed',
                summary: data.summary,
                result: data.result,
                studentCondition: data.studentCondition || null,
                notes: data.notes || null,
                followUpNeeded: data.result === 'follow-up',
                nextDate: data.nextDate || null,
                completedAt: new Date().toISOString(),
                updatedBy: teacherInfo.name
            });
        }

        // 원래 상담 요청 삭제
        if (originalRequestId) {
            try {
                const requestDoc = doc(window.db, "counselingRequests", originalRequestId);
                await deleteDoc(requestDoc);
            } catch (error) {
                console.error('상담 요청 삭제 오류:', error);
                // 상담 기록은 성공했으므로 계속 진행
            }
        }

        showAlert('즉시 상담이 완료되었습니다!');
        hideModal();

        // 오늘 마음날씨 탭 새로고침
        renderTodayTab();

    } catch (error) {
        console.error('즉시 상담 저장 오류:', error);
        showAlert('상담 기록 저장 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

/**
 * 한국 시간대로 현재 시간 가져오기 (HH:MM 형식)
 */
function getCurrentTime() {
    const now = new Date();
    // 한국 시간대로 변환 (UTC+9)
    const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
    const hours = String(koreaTime.getUTCHours()).padStart(2, '0');
    const minutes = String(koreaTime.getUTCMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * 상담 요청 데이터 가져오기
 */
async function getPendingCounselingRequests(school, grade, classNum) {
    try {
        const counselingRef = collection(window.db, "counselingRequests");
        
        const conditions = [where("status", "==", "requested")];
        if (school) conditions.push(where("school", "==", school));
        if (grade) conditions.push(where("grade", "==", grade));
        if (classNum) conditions.push(where("class", "==", classNum));
        
        const q = query(counselingRef, ...conditions);
        const snapshot = await getDocs(q);
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
    } catch (error) {
        console.error('상담 요청 조회 오류:', error);
        return [];
    }
}

// 기존 함수들은 하단의 새로운 구현으로 대체됨

/**
 * 날짜를 한국어로 포맷팅 (요일 포함)
 */
function formatDateKoreanWithDay(dateStr) {
    const date = new Date(dateStr);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const dayName = days[date.getDay()];
    
    return `${date.getMonth() + 1}월 ${date.getDate()}일 (${dayName})`;
}

/**
 * 한국 시간대로 오늘 날짜 가져오기 (YYYY-MM-DD 형식)
 */
function getTodayDate() {
    const now = new Date();
    // 한국 시간대로 변환 (UTC+9)
    const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
    return koreaTime.toISOString().split('T')[0];
}

/**
 * 상담 예약 모달 표시
 */
function showScheduleModal(request) {
    const modalContent = `
        <div class="counseling-form-container">
            <h3>📅 상담 예약</h3>

            <div class="student-info-card">
                <div class="student-avatar">${getStudentEmoji(request.studentNumber)}</div>
                <div class="student-details">
                    <h4>${request.studentNumber}번 ${request.studentName}</h4>
                    <p><strong>주제:</strong> ${request.topic}</p>
                    ${request.emotion ? `<p><strong>감정:</strong> ${getEmotionIcon(request.emotion)} ${request.emotion}</p>` : ''}
                    ${request.reason ? `<p><strong>이유:</strong> "${request.reason}"</p>` : ''}
                </div>
            </div>

            <form onsubmit="submitScheduleForm(event, '${request.id}')">
                <div class="form-row">
                    <div class="form-group">
                        <label>상담 날짜 <span class="required">*</span></label>
                        <input type="date" name="date" required 
                               value="${getTodayDate()}">
                    </div>

                    <div class="form-group">
                        <label>상담 시간 <span class="required">*</span></label>
                        <select name="time" required>
                            ${getTimeOptions()}
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label>상담 장소 <span class="required">*</span></label>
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

    showModal('상담 일정 등록', modalContent, 'medium');
}

/**
 * 시간 옵션 생성
 */
function getTimeOptions(selectedTime = null) {
    const times = [
        '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'
    ];
    
    return times.map(time => {
        const isSelected = selectedTime && time === selectedTime ? 'selected' : '';
        return `<option value="${time}" ${isSelected}>${time}</option>`;
    }).join('');
}

/**
 * 상담 예약 제출
 */
async function submitScheduleForm(event, requestId) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('상담 일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        
        // 상담 요청 데이터 가져오기
        const filters = TeacherDashboard.filters;
        const school = filters.school || teacherInfo.school;
        const grade = filters.grade || teacherInfo.grade;
        const classNum = filters.class || teacherInfo.class;
        
        const counselingRequests = await getPendingCounselingRequests(school, grade, classNum);
        const request = counselingRequests.find(r => r.id === requestId);
        
        if (!request) {
            throw new Error('상담 요청을 찾을 수 없습니다.');
        }

        // 상담 기록 생성
        const counselingRecord = {
            studentNumber: request.studentNumber,
            studentName: request.studentName,
            school: school,
            grade: grade,
            class: classNum,
            teacherId: teacherInfo.id,
            teacherName: teacherInfo.name,
            date: data.date,
            time: data.time,
            location: data.location,
            topic: request.topic,
            preparation: data.preparation || null,
            status: 'scheduled',
            originalRequestId: requestId,
            originalEmotion: request.emotion,
            originalReason: request.reason,
            createdAt: new Date().toISOString()
        };

        // Firebase에 저장
        await addDoc(collection(window.db, "counselingRecords"), counselingRecord);

        // 원래 상담 요청 삭제
        try {
            const requestDoc = doc(window.db, "counselingRequests", requestId);
            await deleteDoc(requestDoc);
        } catch (error) {
            console.error('상담 요청 삭제 오류:', error);
            // 상담 기록은 성공했으므로 계속 진행
        }

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 오늘 마음날씨 탭 새로고침
        renderTodayTab();

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert('상담 일정 등록 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

/**
 * 새 상담예약 모달 표시 (학생 선택 가능)
 */
async function showNewScheduleForm() {
    // 학생 옵션을 먼저 로드
    const studentOptions = await getStudentOptionsForToday();
    
    const modalContent = `
        <div class="counseling-form-container">
            <h3>📅 새 상담 예약</h3>

            <form onsubmit="submitNewScheduleFromToday(event)">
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
                        ${getCounselingTopicOptionsForToday()}
                    </select>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>상담 날짜 <span class="required">*</span></label>
                        <input type="date" name="date" required 
                               value="${getTodayDate()}">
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
 * 특정 학생으로 프리셋된 상담예약 모달 표시
 */
async function showScheduleFormWithStudent(studentNumber) {
    // 학생 정보 가져오기
    const filters = TeacherDashboard.filters;
    const school = filters.school || TeacherDashboard.teacherInfo.school;
    const grade = filters.grade || TeacherDashboard.teacherInfo.grade;
    const classNum = filters.class || TeacherDashboard.teacherInfo.class;
    
    const students = await getStudentsByClass(school, grade, classNum);
    const student = students.find(s => s.number == studentNumber);
    
    if (!student) {
        showAlert('학생 정보를 찾을 수 없습니다.');
        return;
    }
    
    const modalContent = `
        <div class="counseling-form-container">
            <h3>📅 상담 예약</h3>

            <div class="student-info-card">
                <div class="student-avatar">${getStudentEmoji(student.number)}</div>
                <div class="student-details">
                    <h4>${student.number}번 ${student.name}</h4>
                    <p><strong>긴급 알림</strong>에서 상담 예약</p>
                </div>
            </div>

            <form onsubmit="submitScheduleFormWithStudent(event, '${student.number}', '${student.name}')">
                <div class="form-group">
                    <label>상담 주제 <span class="required">*</span></label>
                    <select name="topic" required>
                        <option value="">선택하세요</option>
                        ${getCounselingTopicOptionsForToday()}
                    </select>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>상담 날짜 <span class="required">*</span></label>
                        <input type="date" name="date" required 
                               value="${getTodayDate()}">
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

    showModal('', modalContent, 'medium');
}

/**
 * 오늘 탭용 학생 옵션 가져오기
 */
async function getStudentOptionsForToday() {
    const teacherInfo = TeacherDashboard.teacherInfo;
    const filters = TeacherDashboard.filters;
    
    if (!teacherInfo) {
        return '<option value="">교사 정보를 찾을 수 없습니다</option>';
    }

    const currentSchool = filters.school || teacherInfo.school;
    const currentGrade = filters.grade || teacherInfo.grade;
    const currentClass = filters.class || teacherInfo.class;

    try {
        const students = await getStudentsByClass(currentSchool, currentGrade, currentClass);
        
        if (students.length === 0) {
            return `<option value="">해당 반(${currentGrade}학년 ${currentClass}반) 학생 정보가 없습니다</option>`;
        }

        students.sort((a, b) => parseInt(a.number) - parseInt(b.number));

        return students.map(student => 
            `<option value="${student.number}|${student.name}">${student.number}번 ${student.name}</option>`
        ).join('');
        
    } catch (error) {
        console.error('학생 목록 조회 오류:', error);
        return `<option value="">학생 목록 조회 중 오류가 발생했습니다</option>`;
    }
}

/**
 * 오늘 탭용 상담 주제 옵션
 */
function getCounselingTopicOptionsForToday() {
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
 * 새 상담 일정 제출 (학생 선택형)
 */
async function submitNewScheduleFromToday(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    const [studentNumber, studentName] = data.student.split('|');

    showLoading('일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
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

        await addDoc(collection(window.db, "counselingRecords"), counselingRecord);

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 오늘 마음날씨 탭 새로고침
        renderTodayTab();

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert(`일정 등록 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

/**
 * 특정 학생 상담 일정 제출
 */
async function submitScheduleFormWithStudent(event, studentNumber, studentName) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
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

        await addDoc(collection(window.db, "counselingRecords"), counselingRecord);

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 오늘 마음날씨 탭 새로고침
        renderTodayTab();

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert(`일정 등록 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

/**
 * 전체 학생에게 감정 기록 알림 보내기
 */
function sendReminderToAll() {
    showAlert('전체 학생에게 감정 기록 알림을 보냈습니다.');
    // 실제 알림 기능은 추후 구현
}



// 전역 함수로 노출
window.renderTodayTab = renderTodayTab;
window.refreshTodayTab = refreshTodayTab;
window.sendReminder = sendReminder;
window.scheduleCounseling = scheduleCounseling;
window.viewCounselingRequest = viewCounselingRequest;
window.goToWorryBoard = goToWorryBoard;
window.viewStudentProfile = viewStudentProfile;
window.generateAIRecommendation = generateAIRecommendation;
window.refreshAIRecommendation = refreshAIRecommendation;
window.showEmotionStudentsList = showEmotionStudentsList;
window.closeEmotionModal = closeEmotionModal;
window.navigateDate = navigateDate;
window.showDatePicker = showDatePicker;
window.generateClassEmotionAnalysis = generateClassEmotionAnalysis;
window.createCounselingRequestCard = createCounselingRequestCard;
window.scheduleFromToday = scheduleFromToday;
window.conductImmediateFromToday = conductImmediateFromToday;
window.showNewScheduleForm = showNewScheduleForm;
window.showScheduleFormWithStudent = showScheduleFormWithStudent;
window.submitNewScheduleFromToday = submitNewScheduleFromToday;
window.submitScheduleFormWithStudent = submitScheduleFormWithStudent;
window.sendReminderToAll = sendReminderToAll;
window.getStudentEmoji = getStudentEmoji;
window.getEmotionIcon = getEmotionIcon;

/**
 * AI 상담 학생 카드 생성
 */
function createAIChatStudentCard(session) {
    const studentInfo = parseStudentId(session.studentId);
    const startTime = new Date(session.startTime);
    const dateString = startTime.toLocaleDateString('ko-KR', { 
        month: 'short', 
        day: 'numeric',
        weekday: 'short'
    });
    
    
    // 긴급도 체크
    const isEmergency = checkSessionEmergency(session);
    const emergencyClass = isEmergency ? 'emergency' : '';
    
    // 감정 컨텍스트 정보
    const emotionInfo = session.emotionContext ? `
        <div class="emotion-context">
            <span class="emotion-badge ${getEmotionCategory(session.emotionContext.emotion)}">
                ${getEmotionIcon(session.emotionContext.emotion)} ${session.emotionContext.emotion} (${session.emotionContext.intensity})
            </span>
        </div>
    ` : '';

    return `
        <div class="mindcare-ai-card ${emergencyClass}" onclick="viewAIChatSession('${session.id}')">
            <div class="mindcare-top-section">
                <div class="mindcare-avatar">🤖</div>
                <div class="mindcare-student-area">
                    <div class="mindcare-student-name">${studentInfo.number}번 ${session.studentName}</div>
                </div>
                <div class="mindcare-timestamp">${dateString}</div>
                ${isEmergency ? '<div class="mindcare-emergency">🚨</div>' : ''}
            </div>
            
            <div class="mindcare-action-section">
                ${session.emotionContext && session.emotionContext.emotion ? `
                    <div class="mindcare-emotion-badge ${getEmotionCategory(session.emotionContext.emotion)}">
                        ${getEmotionIcon(session.emotionContext.emotion)} ${session.emotionContext.emotion}
                    </div>
                ` : ''}
                <button class="mindcare-detail-btn" onclick="event.stopPropagation(); viewAIChatSession('${session.id}')">
                    상세보기
                </button>
            </div>
        </div>
    `;
}

/**
 * 채팅 요약 생성 (카드용)
 */
function getChatSummary(session) {
    // 감정탐험대에서 작성한 감정 이유가 있으면 그것을 표시
    if (session.emotionContext && session.emotionContext.reason) {
        const reason = session.emotionContext.reason;
        // 길이가 너무 길면 줄임
        const displayReason = reason.length > 40 ? reason.substring(0, 40) + '...' : reason;
        return `<span class="chat-summary-text">${displayReason}</span>`;
    }
    
    // 감정 이유가 없으면 대화 내용이 있는지 확인
    if (!session.messages || session.messages.length === 0) {
        return '<span class="no-summary">대화 내용이 없습니다.</span>';
    }
    
    // 학생의 메시지들 추출
    const userMessages = session.messages.filter(msg => msg.role === 'user');
    if (userMessages.length === 0) {
        return '<span class="no-summary">학생 메시지가 없습니다.</span>';
    }
    
    // 첫 번째 학생 메시지를 요약으로 사용
    const firstMessage = userMessages[0].content;
    const displayMessage = firstMessage.length > 40 ? firstMessage.substring(0, 40) + '...' : firstMessage;
    
    return `<span class="chat-summary-text">${displayMessage}</span>`;
}

/**
 * 학생 ID 파싱
 */
function parseStudentId(studentId) {
    const parts = studentId.split('_');
    return {
        school: parts[0] || '',
        grade: parts[1] || '',
        class: parts[2] || '',
        number: parts[3] || ''
    };
}

/**
 * 세션 긴급도 체크
 */
function checkSessionEmergency(session) {
    if (!session.messages || session.messages.length === 0) return false;
    
    // 확장된 긴급 키워드 체크
    const emergencyKeywords = [
        // 자해/자살 관련
        '자해', '죽고싶', '죽음', '자살', '죽어버리고', '사라지고싶', '끝내고싶', '목숨', '생을마감',
        '칼', '약물과다', '번지점프', '투신', '목매달', '손목', '베어', '상처내',
        
        // 폭력/괴롭힘 관련  
        '괴롭힘', '폭력', '때린다', '맞는다', '구타', '폭행', '성폭력', '성추행', '성희롱',
        '따돌림', '왕따', '집단괴롭힘', '사이버불링', '협박', '위협', '갈취', '돈뺏',
        
        // 정신적 위험 상황
        '위험', '도움', '살려', '구해', '무서워', '두려워', '공포', '악몽', '환각', '환청',
        '우울증', '공황장애', '조울증', '정신병', '미쳐', '정신이상', '머리가이상',
        
        // 가정/사회적 위험
        '가정폭력', '아동학대', '성학대', '방치', '버려', '집나가', '가출', '노숙',
        '술', '담배', '마약', '약물', '중독', '도박', '불법', '범죄',
        
        // 극단적 감정 표현
        '절망', '포기', '의미없', '소용없', '희망없', '막막', '답답', '숨막', '질식',
        '혼자', '외로', '버림받', '사랑받지못', '쓸모없', '존재가치없'
    ];
    
    const allText = session.messages.map(msg => msg.content).join(' ').toLowerCase();
    
    // 1. 키워드 기반 긴급 상황 체크
    const hasEmergencyKeyword = emergencyKeywords.some(keyword => allText.includes(keyword));
    
    // 2. AI 심각성 판단 체크
    const aiSeverityCheck = checkAISeverityLevel(session);
    
    return hasEmergencyKeyword || aiSeverityCheck;
}

/**
 * AI가 대화의 심각성을 판단하는 함수
 */
function checkAISeverityLevel(session) {
    if (!session.messages || session.messages.length < 4) return false; // 최소 대화량 필요
    
    try {
        // AI 응답에서 심각성 지표 찾기
        const aiMessages = session.messages.filter(msg => msg.sender === 'ai');
        const aiResponses = aiMessages.map(msg => msg.content.toLowerCase()).join(' ');
        
        // AI가 심각한 상황으로 판단했을 때 사용하는 표현들
        const severityIndicators = [
            '전문가의 도움', '상담사', '심리상담', '정신건강', '의료진', '병원',
            '매우 걱정', '심각하게 생각', '즉시 도움', '긴급하게', '위험한 상황',
            '안전이 우려', '전문적인 치료', '즉각적인 개입', '응급상황',
            '부모님께 말씀', '선생님께 도움', '신뢰할 수 있는 어른',
            '생명이 소중', '혼자 견디지 말고', '반드시 도움을 요청'
        ];
        
        // 연속된 심각한 응답 패턴 체크
        const hasSeverityIndicators = severityIndicators.some(indicator => 
            aiResponses.includes(indicator)
        );
        
        // 학생의 반복적인 부정적 표현 패턴 체크
        const studentMessages = session.messages.filter(msg => msg.sender === 'user');
        const studentText = studentMessages.map(msg => msg.content.toLowerCase()).join(' ');
        
        const negativePatterns = [
            '안돼', '싫어', '못하겠어', '힘들어', '괴로워', '아파', '슬퍼',
            '화나', '짜증', '스트레스', '우울', '불안', '걱정', '무서워'
        ];
        
        const negativeCount = negativePatterns.filter(pattern => 
            studentText.includes(pattern)
        ).length;
        
        // 대화 길이 대비 부정적 표현 비율이 높으면 심각한 상황으로 판단
        const negativeRatio = negativeCount / studentMessages.length;
        const isHighNegativeRatio = negativeRatio > 0.4 && studentMessages.length >= 5;
        
        return hasSeverityIndicators || isHighNegativeRatio;
        
    } catch (error) {
        console.error('AI 심각성 판단 중 오류:', error);
        return false;
    }
}

/**
 * 긴급 상황 분석 결과를 반환하는 헬퍼 함수
 */
function getEmergencyAnalysis(session) {
    if (!session.messages || session.messages.length === 0) {
        return { hasKeywords: false, foundKeywords: [], aiSeverity: false };
    }
    
    // 확장된 긴급 키워드 목록
    const emergencyKeywords = [
        // 자해/자살 관련
        '자해', '죽고싶', '죽음', '자살', '죽어버리고', '사라지고싶', '끝내고싶', '목숨', '생을마감',
        '칼', '약물과다', '번지점프', '투신', '목매달', '손목', '베어', '상처내',
        
        // 폭력/괴롭힘 관련  
        '괴롭힘', '폭력', '때린다', '맞는다', '구타', '폭행', '성폭력', '성추행', '성희롱',
        '따돌림', '왕따', '집단괴롭힘', '사이버불링', '협박', '위협', '갈취', '돈뺏',
        
        // 정신적 위험 상황
        '위험', '도움', '살려', '구해', '무서워', '두려워', '공포', '악몽', '환각', '환청',
        '우울증', '공황장애', '조울증', '정신병', '미쳐', '정신이상', '머리가이상',
        
        // 가정/사회적 위험
        '가정폭력', '아동학대', '성학대', '방치', '버려', '집나가', '가출', '노숙',
        '술', '담배', '마약', '약물', '중독', '도박', '불법', '범죄',
        
        // 극단적 감정 표현
        '절망', '포기', '의미없', '소용없', '희망없', '막막', '답답', '숨막', '질식',
        '혼자', '외로', '버림받', '사랑받지못', '쓸모없', '존재가치없'
    ];
    
    const allText = session.messages.map(msg => msg.content).join(' ').toLowerCase();
    const foundKeywords = emergencyKeywords.filter(keyword => allText.includes(keyword));
    const hasKeywords = foundKeywords.length > 0;
    const aiSeverity = checkAISeverityLevel(session);
    
    return {
        hasKeywords,
        foundKeywords,
        aiSeverity
    };
}

/**
 * 감정 카테고리 가져오기
 */
function getEmotionCategory(emotion) {
    const categories = {
        '행복해': 'positive',
        '기뻐': 'positive',
        '즐거워': 'positive',
        '뿌듯해': 'positive',
        '사랑해': 'positive',
        '고마워': 'positive',
        '슬퍼': 'negative',
        '화나': 'negative',
        '짜증나': 'negative',
        '무서워': 'negative',
        '걱정돼': 'negative',
        '외로워': 'negative',
        '부끄러워': 'neutral',
        '놀라워': 'neutral',
        '궁금해': 'neutral'
    };
    return categories[emotion] || 'neutral';
}

/**
 * AI 상담 세션 상세보기
 */
function viewAIChatSession(sessionId) {
    console.log('AI 상담 세션 상세보기:', sessionId);
    
    // 모달이나 새 탭에서 상담 내용 표시
    showAIChatSessionModal(sessionId);
}

/**
 * AI 상담 세션 상세보기 모달
 */
async function showAIChatSessionModal(sessionId) {
    try {
        // 세션 데이터 가져오기
        const sessionDoc = await window.getDoc(window.doc(window.db, 'aiChatSessions', sessionId));
        
        if (!sessionDoc.exists()) {
            alert('상담 세션을 찾을 수 없습니다.');
            return;
        }
        
        const session = sessionDoc.data();
        const studentInfo = parseStudentId(session.studentId);
        
        // 모달을 먼저 표시하고 요약은 나중에 로드
        const loadingSummary = `
            <div class="summary-loading">
                <div class="loading-spinner"></div>
                <div class="loading-text">🤖 AI가 대화를 분석하고 있어요...</div>
            </div>
        `;
        
        const modalContent = `
            <div class="ai-chat-session-modal">
                <div class="session-header">
                    <div class="header-left">
                        <span class="student-info">${studentInfo.number}번 ${session.studentName}</span>
                    </div>
                    <div class="header-right">
                        <span class="chat-time">📅 ${new Date(session.startTime).toLocaleString('ko-KR', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                        })}</span>
                        ${checkSessionEmergency(session) ? `
                            <button class="emergency-header-btn" onclick="showEmergencyInfo('${sessionId}')" title="긴급 상황 감지됨">
                                🚨 긴급 상황
                            </button>
                        ` : ''}
                    </div>
                </div>
                
                <div class="session-tabs">
                    <button class="tab-btn active" onclick="switchSessionTab('summary', event)">요약</button>
                    <button class="tab-btn" onclick="switchSessionTab('chat', event)">전체 대화</button>
                </div>
                
                <div id="summary-tab" class="tab-content active">
                        <div id="summary-content-area">
                            ${loadingSummary}
                    </div>
                </div>
                
                <div id="chat-tab" class="tab-content">
                    <div class="chat-messages-view">
                        ${renderChatMessages(session.messages || [])}
                    </div>
                </div>
                
                <div style="text-align: center; padding: 20px; display: flex; justify-content: center; gap: 10px;">
                    <button class="btn btn-secondary" onclick="hideModal()">닫기</button>
                    <button class="btn btn-danger" onclick="deleteChatSession('${sessionId}', '${session.studentName}')" title="이 AI 상담 기록을 삭제합니다">🗑️ 삭제</button>
                </div>
            </div>
        `;
        
        // 모달 먼저 표시 (빠른 응답)
        window.showModal('AI 상담 세션 상세보기', modalContent, 'large');
        
        // AI 분석 요약 로드 (캐시 우선 확인)
        loadCachedSummaryOrGenerate(session, sessionId);
        
    } catch (error) {
        console.error('AI 상담 세션 모달 오류:', error);
        alert('상담 세션을 불러올 수 없습니다.');
    }
}

/**
 * 세션 탭 전환
 */
function switchSessionTab(tabName, event) {
    // 탭 버튼 활성화
    document.querySelectorAll('.ai-chat-session-modal .session-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // 탭 콘텐츠 표시/숨김
    document.querySelectorAll('.ai-chat-session-modal .tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }
}

/**
 * 채팅 메시지 렌더링
 */
function renderChatMessages(messages) {
    if (!messages || messages.length === 0) {
        return '<p class="no-messages">대화 내용이 없습니다.</p>';
    }
    
    return messages.map(message => {
        const time = new Date(message.timestamp).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const isUser = message.role === 'user';
        
        return `
            <div class="message-item ${isUser ? 'user' : 'ai'}">
                <div class="message-header">
                    <span class="sender ${isUser ? 'user' : 'ai'}">${isUser ? '👤 학생' : '🤖 AI 마음돌봄이'}</span>
                    <span class="time">${time}</span>
                </div>
                <div class="message-bubble">
                <div class="message-content">
                    ${message.content.replace(/\n/g, '<br>')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * 캐시된 요약 로드 또는 새로 생성
 */
async function loadCachedSummaryOrGenerate(session, sessionId) {
        const summaryArea = document.getElementById('summary-content-area');
        if (!summaryArea) return;
        
    try {
        // 캐시된 요약이 있는지 확인 (임시로 캐시 무시하여 새 포맷 테스트)
        // if (session.aiSummary && session.aiSummary.content) {
        //     summaryArea.innerHTML = formatAISummary(session.aiSummary.content);
        //     return;
        // }
        
        // 새로운 요약 생성
        console.log('🔄 새로운 AI 요약 생성 시작...');
        const summary = await generateChatSummary(session);
        console.log('✅ AI 요약 생성 완료:', summary.substring(0, 100) + '...');
        
        // 요약을 Firebase에 저장
        await window.updateDoc(window.doc(window.db, 'aiChatSessions', sessionId), {
            aiSummary: {
                content: summary,
                generatedAt: new Date().toISOString()
            }
        });
        
        summaryArea.innerHTML = formatAISummary(summary, session);
        
    } catch (error) {
        console.error('요약 생성 오류:', error);
        summaryArea.innerHTML = `
            <div class="summary-error">
                <p>⚠️ 요약을 생성할 수 없습니다.</p>
                <p>잠시 후 다시 시도해주세요.</p>
                </div>
        `;
    }
}

/**
 * AI 요약 텍스트를 3개 섹션으로 깔끔하게 포맷팅
 */
function formatAISummary(text, session = null) {
    // 긴급 상황 체크 및 섹션 생성
    let emergencySection = '';
    if (session && checkSessionEmergency(session)) {
        const emergencyAnalysis = getEmergencyAnalysis(session);
        
        const emergencyReason = emergencyAnalysis.hasKeywords 
            ? `위험 키워드 감지: ${emergencyAnalysis.foundKeywords.join(', ')}`
            : emergencyAnalysis.aiSeverity 
            ? 'AI가 심각한 상황으로 판단'
            : '대화 내용에서 위험 신호 감지';
            
        emergencySection = `
            <div class="emergency-alert-section compact">
                <div class="emergency-content-inline">
                    <span class="emergency-icon">🚨</span>
                    <div class="emergency-text">
                        <strong class="emergency-title">긴급 상황 감지:</strong>
                        <span class="emergency-reason">${emergencyReason}</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    // 마크다운 문법 제거
    let formatted = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/#{1,6}\s/g, '')
        .replace(/^\d+\.\s/gm, '')
        .replace(/^-\s/gm, '')
        .trim();
    
    // 3개 섹션으로 분리
    const sections = formatted.split('\n\n').filter(section => section.trim());
    let concernSection = '';
    let emotionSection = '';
    let recommendationSection = '';
    
    sections.forEach((section, index) => {
        const lines = section.split('\n').filter(line => line.trim());
        
        if (lines.length > 0) {
            const firstLine = lines[0].trim();
            if (firstLine.includes(':')) {
                const [title, ...contentParts] = firstLine.split(':');
                const content = contentParts.join(':').trim();
                
                // 섹션별 아이콘과 색상
                let icon = '📋';
                let colorClass = 'default';
                
                const titleLower = title.toLowerCase();
                if (titleLower.includes('주요') || titleLower.includes('고민')) {
                    icon = '💭';
                    colorClass = 'concern';
                } else if (titleLower.includes('감정') || titleLower.includes('상태')) {
                    icon = '💝';
                    colorClass = 'emotion';
                } else if (titleLower.includes('교사') || titleLower.includes('권장') || titleLower.includes('조치')) {
                    icon = '👨‍🏫';
                    colorClass = 'recommendation';
                }
                
                const sectionHtml = `
                    <div class="simple-summary-section ${colorClass}">
                        <div class="section-content">
                            <h4 class="section-title">
                                <span class="section-icon">${icon}</span>
                                ${title.trim().replace(/<\/?strong>/g, '')}
                            </h4>
                            <p class="section-text">${content.replace(/<\/?strong>/g, '')}</p>
                            ${lines.length > 1 ? lines.slice(1).map(line => `<p class="section-text">• ${line.trim().replace(/<\/?strong>/g, '')}</p>`).join('') : ''}
                </div>
            </div>
        `;
        
                // 섹션별로 분류
                if (titleLower.includes('주요') || titleLower.includes('고민')) {
                    concernSection = sectionHtml;
                } else if (titleLower.includes('감정') || titleLower.includes('상태')) {
                    emotionSection = sectionHtml;
                } else if (titleLower.includes('교사') || titleLower.includes('권장') || titleLower.includes('조치')) {
                    recommendationSection = sectionHtml;
                }
            }
        }
    });
    
    // 결과 조합: 긴급 상황 섹션을 맨 위에, 그 다음 주요 고민과 감정 상태를 한 줄에, 교사 권장사항은 별도 줄에
    let result = '';
    
    // 긴급 상황 섹션이 있으면 맨 위에 표시
    if (emergencySection) {
        result += emergencySection;
    }
    
    if (concernSection && emotionSection) {
        result += `<div class="summary-row">${concernSection}${emotionSection}</div>`;
    }
    if (recommendationSection) {
        result += recommendationSection;
    }
    
    console.log('🎨 formatAISummary 결과 (새 레이아웃):', result);
    console.log('⏰ 타임스탬프:', new Date().toLocaleTimeString());
    return result;
}

/**
 * 채팅 요약 생성
 */
async function generateChatSummary(session) {
    if (!session.messages || session.messages.length === 0) {
        return '대화 내용이 없습니다.';
    }
    
    // 대화 내용 구성
    const conversation = session.messages.map(msg => {
        const role = msg.role === 'user' ? '학생' : 'AI 마음돌봄이';
        return `${role}: ${msg.content}`;
    }).join('\n');
    
    const prompt = `
다음은 초등학생과 AI 마음돌봄이 상담사 간의 대화입니다. 
교사가 학생의 상태를 파악할 수 있도록 정확히 3개 섹션으로 요약해주세요.

대화 내용:
${conversation}

다음 형식으로 정확히 작성해주세요:

주요 고민: 학생이 표현한 핵심 고민사항을 2-3문장으로 명확하게 요약

감정 상태: 학생의 현재 감정 상태와 변화를 간단히 설명

교사 조치 권장사항: 담임교사가 취해야 할 구체적인 행동이나 관심사항을 명확하게 제시

각 섹션은 반드시 위의 제목으로 시작하고, 콜론(:) 뒤에 내용을 작성해주세요.
간결하고 교육적으로 적절한 언어로 작성해주세요.
`;
    
    try {
        const summary = await window.callGeminiAPI(prompt, {
            temperature: 0.3,
            maxOutputTokens: 500
        });
        
        return summary || '요약을 생성할 수 없습니다.';
    } catch (error) {
        console.error('AI 요약 생성 오류:', error);
        return '요약 생성 중 오류가 발생했습니다.';
    }
}

/**
 * 학생 이모지 가져오기
 */
function getStudentEmoji(studentNumber) {
    const emojis = ['👦', '👧', '🧑', '👶', '🧒', '👩', '👨', '🙂', '😊', '🤗'];
    return emojis[studentNumber % emojis.length];
}

/**
 * 감정 아이콘 가져오기
 */
function getEmotionIcon(emotion) {
    const emotionIcons = {
        // 기존 감정 상태
        '매우 좋음': '😊',
        '좋음': '🙂',
        '보통': '😐',
        '나쁨': '😞',
        '매우 나쁨': '😢',
        // 새로운 감정들
        '행복해': '😊',
        '편안해': '😌',
        '기대돼': '😃',
        '지루해': '😑',
        '궁금해': '🤔',
        '피곤해': '😴',
        '슬퍼': '😢',
        '화가 나': '😠',
        '걱정돼': '😰',
        '뿌듯해': '😎',
        '고민돼': '🤷‍♀️',
        '외로워': '😔'
    };
    
    return emotionIcons[emotion] || '😐';
}

/**
 * 긴급 상황 정보 표시
 */
function showEmergencyInfo(sessionId) {
    console.log('긴급 상황 정보 표시:', sessionId);
    
    // 긴급 상황 키워드 분석 결과 표시
    const session = window.currentAIChatSessions?.find(s => s.id === sessionId);
    if (!session) return;
    
    const emergencyAnalysis = getEmergencyAnalysis(session);
    
    const reasons = emergencyAnalysis.hasKeywords 
        ? `감지된 위험 키워드: ${emergencyAnalysis.foundKeywords.join(', ')}`
        : emergencyAnalysis.aiSeverity 
        ? 'AI가 심각한 상황으로 판단'
        : '대화 내용에서 위험 신호가 감지되었습니다.';
    
    alert(`🚨 긴급 상황 감지\n\n${reasons}\n\n이 학생에게 즉시 관심과 지원이 필요할 수 있습니다.`);
}

/**
 * 채팅 세션 삭제
 */
async function deleteChatSession(sessionId, studentName) {
    if (!confirm(`${studentName} 학생의 AI 상담 기록을 삭제하시겠습니까?\n삭제된 기록은 복구할 수 없습니다.`)) {
        return;
    }
    
    try {
        await window.deleteDoc(window.doc(window.db, 'aiChatSessions', sessionId));
        alert('AI 상담 기록이 삭제되었습니다.');
        
        // 모달 닫기
        if (typeof window.hideModal === 'function') {
            window.hideModal();
        }
        
        // 현재 위치에 따라 적절한 새로고침 수행
        if (window.currentDetailStudent) {
            // 학생 상세보기에서 삭제한 경우 - AI 상담 기록만 새로고침
            console.log('🔄 학생 상세보기에서 AI 상담 기록 새로고침');
            if (typeof window.loadAIChatRecords === 'function') {
                window.loadAIChatRecords(
                    window.currentDetailStudent.id, 
                    window.currentDetailStudent.name,
                    window.aiRecordsCurrentDate || new Date()
                );
            }
        } else {
            // 오늘 마음날씨 탭에서 삭제한 경우 - 전체 탭 새로고침
            console.log('🔄 오늘 마음날씨 탭 새로고침');
            if (typeof renderTodayTab === 'function') {
                renderTodayTab();
            }
        }
    } catch (error) {
        console.error('세션 삭제 오류:', error);
        alert('기록 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * AI 상담 학생 카드 로드
 */
function loadAIChatStudentCards(aiChatSessions) {
    const container = document.getElementById('ai-chat-students-container');
    const countElement = document.getElementById('ai-chat-count');
    
    if (!container || !countElement) {
        console.warn('AI 상담 컨테이너를 찾을 수 없음');
        return;
    }

    // 카운트 업데이트
    countElement.textContent = aiChatSessions.length;

    if (aiChatSessions.length === 0) {
        container.innerHTML = `
            <div class="empty-ai-chat-message">
                <p>🤖 오늘 AI 마음돌봄이와 대화한 학생이 없습니다.</p>
                <p style="font-size: 0.9em; margin-top: 8px;">학생들이 감정을 기록한 후 "다른 도움이 필요해요"를 선택하면 AI 상담을 이용할 수 있습니다.</p>
            </div>
        `;
        return;
    }

    // 모든 세션을 시간순으로 정렬 (최신순)
    const sortedSessions = aiChatSessions.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

    // 각 세션마다 개별 카드 생성
    const cards = sortedSessions.map(session => {
        return createAIChatStudentCard(session);
    });

    container.innerHTML = cards.join('');
}

/**
 * 오늘의 AI 채팅 세션 가져오기
 */
async function getTodayAIChatSessions(school, grade, classNum, targetDate) {
    try {
        console.log('🔍 AI 채팅 세션 조회:', { school, grade, classNum, targetDate });
        
        // 필수 매개변수 유효성 검사
        if (!school || !grade || !classNum || !targetDate) {
            console.warn('⚠️ AI 채팅 세션 조회: 필수 매개변수가 누락됨', {
                school, grade, classNum, targetDate
            });
            return [];
        }
        
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            console.error('Firebase 함수들이 로드되지 않음');
            return [];
        }

        // 해당 학급의 모든 학생 ID 패턴 생성
        const studentIdPattern = `${school}_${grade}_${classNum}_`;
        
        // 날짜 범위 설정 (해당 날짜 00:00:00 ~ 23:59:59)
        const startOfDay = new Date(targetDate + 'T00:00:00+09:00');
        const endOfDay = new Date(targetDate + 'T23:59:59+09:00');
        
        // 날짜 객체 유효성 검사
        if (isNaN(startOfDay.getTime()) || isNaN(endOfDay.getTime())) {
            console.error('❌ 잘못된 날짜 형식:', targetDate);
            return [];
        }
        
        console.log('📅 검색 날짜 범위:', { 
            start: startOfDay.toISOString(), 
            end: endOfDay.toISOString() 
        });

        // Firebase 쿼리 실행
        const sessionsQuery = window.query(
            window.collection(window.db, 'aiChatSessions'),
            window.where('startTime', '>=', startOfDay.toISOString()),
            window.where('startTime', '<=', endOfDay.toISOString())
        );
        
        const querySnapshot = await window.getDocs(sessionsQuery);
        let sessions = [];
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            // 학급 필터링 (studentId가 해당 학급 패턴과 일치하는지 확인)
            if (data.studentId && data.studentId.startsWith(studentIdPattern)) {
                sessions.push({
                    id: doc.id,
                    ...data
                });
            }
        });

        console.log('📊 발견된 AI 채팅 세션:', sessions.length);
        return sessions;

    } catch (error) {
        console.error('❌ AI 채팅 세션 쿼리 오류:', error);
        console.error('쿼리 매개변수:', { school, grade, classNum, targetDate });
        if (error.message && error.message.includes('undefined')) {
            console.error('⚠️ undefined 값이 Firebase 쿼리에 전달됨');
        }
        return [];
    }
}

// AI 관련 함수들을 전역으로 내보내기
window.createAIChatStudentCard = createAIChatStudentCard;
window.viewAIChatSession = viewAIChatSession;
window.showAIChatSessionModal = showAIChatSessionModal;
window.switchSessionTab = switchSessionTab;
window.showEmergencyInfo = showEmergencyInfo;
window.deleteChatSession = deleteChatSession;
window.loadAIChatStudentCards = loadAIChatStudentCards;
window.getTodayAIChatSessions = getTodayAIChatSessions;
window.parseStudentId = parseStudentId;
window.getChatSummary = getChatSummary;
window.checkSessionEmergency = checkSessionEmergency;
window.checkAISeverityLevel = checkAISeverityLevel;
window.getEmergencyAnalysis = getEmergencyAnalysis;
window.getEmotionCategory = getEmotionCategory;
window.renderChatMessages = renderChatMessages;
window.loadCachedSummaryOrGenerate = loadCachedSummaryOrGenerate;
window.formatAISummary = formatAISummary;
window.generateChatSummary = generateChatSummary;

/**
 * 오늘 예정된 상담 가져오기
 */
async function getTodayScheduledCounseling(school, grade, classNum, targetDate) {
    try {
        console.log('📅 오늘 예정된 상담 조회 시작:', { school, grade, classNum, targetDate });
        
        if (!window.db || !window.collection || !window.getDocs || !window.query || !window.where) {
            console.error('Firebase 함수들이 초기화되지 않음');
            return [];
        }

        // 상담 기록에서 오늘 날짜로 예정된 상담 찾기 (counselingRecords 컬렉션 사용)
        const counselingRef = window.collection(window.db, 'counselingRecords');
        const conditions = [
            window.where('status', '==', 'scheduled'),
            window.where('date', '==', targetDate)
        ];
        
        // 필터 조건 추가
        if (school) conditions.push(window.where('school', '==', school));
        if (grade) conditions.push(window.where('grade', '==', grade));
        if (classNum) conditions.push(window.where('class', '==', classNum));
        
        const q = window.query(counselingRef, ...conditions);
        const snapshot = await window.getDocs(q);
        const scheduledSessions = [];

        snapshot.forEach(doc => {
            const data = doc.data();
            scheduledSessions.push({
                id: doc.id,
                ...data
            });
        });

        console.log('📅 예정된 상담 조회 완료:', scheduledSessions.length, '건');
        return scheduledSessions;

    } catch (error) {
        console.error('예정된 상담 조회 중 오류:', error);
        return [];
    }
}

/**
 * 예정된 상담 카드 로드
 */
function loadScheduledCounselingCards(scheduledSessions) {
    const container = document.getElementById('scheduled-counseling-container');
    const countElement = document.getElementById('scheduled-counseling-count');
    
    if (!container || !countElement) {
        console.warn('예정된 상담 컨테이너를 찾을 수 없음');
        return;
    }

    // 카운트 업데이트
    countElement.textContent = scheduledSessions.length;

    if (scheduledSessions.length === 0) {
        container.innerHTML = `
            <div class="empty-scheduled-message">
                <p>📅 오늘 예정된 상담이 없습니다.</p>
                <p style="font-size: 0.9em; margin-top: 4px; color: #666;">상담 신청을 승인하면 예정된 상담으로 표시됩니다.</p>
            </div>
        `;
        return;
    }

    // 시간순으로 정렬 (빠른 시간순)
    const sortedSessions = scheduledSessions.sort((a, b) => {
        const timeA = a.time || '00:00';
        const timeB = b.time || '00:00';
        return timeA.localeCompare(timeB);
    });

    // 각 예정된 상담마다 개별 카드 생성
    const cards = sortedSessions.map(session => {
        return createScheduledCounselingCard(session);
    });

    container.innerHTML = cards.join('');
}

/**
 * 예정된 상담 카드 생성 - 상담 신청 카드와 동일한 구조
 */
function createScheduledCounselingCard(session) {
    const time = session.time || '시간 미정';
    const studentName = session.studentName || '학생명 없음';
    const studentNumber = session.studentNumber || '';
    const topic = session.topic || '상담 주제 없음';
    const location = session.location || '상담실';
    
    return `
        <div class="counseling-request-card-compact scheduled-card" onclick="viewScheduledCounseling('${session.id}')">
            <div class="compact-student-info">
                <div class="compact-avatar">
                    <i class='bx bx-user'></i>
                </div>
                <div class="compact-details">
                    <div class="compact-name">${studentName} ${studentNumber ? `(${studentNumber}번)` : ''}</div>
                </div>
            </div>
            <div class="scheduled-plain-text">
                <span class="plain-text">${time}</span>
                <span class="plain-text">${location}</span>
                <span class="plain-text">${topic}</span>
            </div>
            <div class="compact-actions">
                <button class="btn-compact btn-start" onclick="event.stopPropagation(); startCounseling('${session.id}')">
                    <i class='bx bx-play'></i> 상담 시작
                </button>
                <button class="btn-compact btn-reschedule" onclick="event.stopPropagation(); rescheduleCounseling('${session.id}')">
                    <i class='bx bx-calendar-edit'></i> 일정 변경
                </button>
            </div>
        </div>
    `;
}

/**
 * 예정된 상담 상세 보기
 */
function viewScheduledCounseling(sessionId) {
    console.log('예정된 상담 상세 보기:', sessionId);
    // TODO: 상담 상세 정보 모달 구현
}

/**
 * 상담 시작
 */
async function startCounseling(sessionId) {
    try {
        // 예정된 상담 데이터 가져오기
        const filters = TeacherDashboard.filters;
        const school = filters.school || TeacherDashboard.teacherInfo.school;
        const grade = filters.grade || TeacherDashboard.teacherInfo.grade;
        const classNum = filters.class || TeacherDashboard.teacherInfo.class;
        
        const scheduledSessions = await getTodayScheduledCounseling(school, grade, classNum, getTodayDateKST());
        const session = scheduledSessions.find(s => s.id === sessionId);
        
        if (!session) {
            showAlert('상담 일정을 찾을 수 없습니다.');
            return;
        }
        
        // 상담 진행 모달 표시 (즉시 상담과 동일한 모달 사용)
        showImmediateCounselingModal(session);
        
    } catch (error) {
        console.error('상담 시작 오류:', error);
        showAlert('상담을 시작하는 중 오류가 발생했습니다.');
    }
}

/**
 * 상담 일정 변경
 */
async function rescheduleCounseling(sessionId) {
    try {
        // 예정된 상담 데이터 가져오기
        const filters = TeacherDashboard.filters;
        const school = filters.school || TeacherDashboard.teacherInfo.school;
        const grade = filters.grade || TeacherDashboard.teacherInfo.grade;
        const classNum = filters.class || TeacherDashboard.teacherInfo.class;
        
        const scheduledSessions = await getTodayScheduledCounseling(school, grade, classNum, getTodayDateKST());
        const session = scheduledSessions.find(s => s.id === sessionId);
        
        if (!session) {
            showAlert('상담 일정을 찾을 수 없습니다.');
            return;
        }
        
        // 일정 변경 모달 표시
        showRescheduleModal(session);
        
    } catch (error) {
        console.error('상담 일정 변경 오류:', error);
        showAlert('일정 변경 중 오류가 발생했습니다.');
    }
}

/**
 * 일정 변경 모달 표시
 */
function showRescheduleModal(session) {
    const modalContent = `
        <div class="counseling-form-container">
            <div class="student-info-card">
                <div class="student-avatar">${getStudentEmoji(session.studentNumber)}</div>
                <div class="student-details">
                    <h4>${session.studentNumber}번 ${session.studentName}</h4>
                    <p><strong>주제:</strong> ${session.topic}</p>
                    <p><strong>현재 일정:</strong> ${session.date} ${session.time} (${session.location})</p>
                </div>
            </div>

            <form onsubmit="submitRescheduleForm(event, '${session.id}')">
                <div class="form-row">
                    <div class="form-group">
                        <label>새 상담 날짜 <span class="required">*</span></label>
                        <input type="date" name="date" required 
                               value="${session.date}">
                    </div>

                    <div class="form-group">
                        <label>새 상담 시간 <span class="required">*</span></label>
                        <select name="time" required>
                            ${getTimeOptions(session.time)}
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label>새 상담 장소 <span class="required">*</span></label>
                    <input type="text" name="location" value="${session.location}" required>
                </div>

                <div class="form-group">
                    <label>변경 사유</label>
                    <textarea name="reason" rows="2" 
                              placeholder="일정 변경 사유를 입력하세요"></textarea>
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        📅 일정 변경
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        취소
                    </button>
                </div>
            </form>
        </div>
    `;

    showModal('📅 상담 일정 변경', modalContent, 'medium');
}

/**
 * 일정 변경 제출
 */
async function submitRescheduleForm(event, sessionId) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('일정 변경 중...');

    try {
        // Firebase에서 해당 상담 기록 업데이트
        const docRef = window.doc(window.db, 'counselingRecords', sessionId);
        await window.updateDoc(docRef, {
            date: data.date,
            time: data.time,
            location: data.location,
            rescheduleReason: data.reason || null,
            updatedAt: new Date().toISOString(),
            updatedBy: TeacherDashboard.teacherInfo.name
        });

        showAlert('상담 일정이 변경되었습니다!');
        hideModal();

        // 오늘 마음날씨 탭 새로고침
        renderTodayTab();

    } catch (error) {
        console.error('일정 변경 오류:', error);
        showAlert(`일정 변경 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// 예정된 상담 관련 함수들을 전역으로 내보내기
window.getTodayScheduledCounseling = getTodayScheduledCounseling;
window.loadScheduledCounselingCards = loadScheduledCounselingCards;
window.createScheduledCounselingCard = createScheduledCounselingCard;
window.viewScheduledCounseling = viewScheduledCounseling;
window.startCounseling = startCounseling;
window.rescheduleCounseling = rescheduleCounseling;
window.showRescheduleModal = showRescheduleModal;
window.submitRescheduleForm = submitRescheduleForm;

// =======================
// 간단한 API 오류 처리 (429 오류 방지용)
// =======================

// Gemini API Queue 초기화
if (!window.GeminiAPIQueue) {
    window.GeminiAPIQueue = {
        async waitForTurn() {
            // 간단한 1초 지연으로 429 오류만 방지
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    };
}

/* 중복된 showAIChatSessionModal 함수 제거됨 */

/* 중복된 showAIChatSessionModal 함수 완전 제거됨 */

/**
 * 세션 탭 전환
 */
function switchSessionTab(tabName, event) {
    // 탭 버튼 활성화
    document.querySelectorAll('.ai-chat-session-modal .session-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // 탭 콘텐츠 표시/숨김
    document.querySelectorAll('.ai-chat-session-modal .tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }
}

/**
 * 채팅 메시지 렌더링
 */
function renderChatMessages(messages) {
    if (!messages || messages.length === 0) {
        return '<p class="no-messages">대화 내용이 없습니다.</p>';
    }
    
    return messages.map(message => {
        const time = new Date(message.timestamp).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const isUser = message.role === 'user';
        
        return `
            <div class="message-item ${isUser ? 'user' : 'ai'}">
                <div class="message-header">
                    <span class="sender ${isUser ? 'user' : 'ai'}">${isUser ? '👤 학생' : '🤖 AI 마음돌봄이'}</span>
                    <span class="time">${time}</span>
                </div>
                <div class="message-bubble">
                    <div class="message-content">
                        ${message.content.replace(/\n/g, '<br>')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * AI 요약 로드 (캐시 우선 확인)
 */
/* 중복된 loadCachedSummaryOrGenerate 함수 제거됨 */

/**
 * 간단한 요약 생성
 */
/* generateSimpleSummary 함수 제거됨 - 더 이상 사용되지 않음 */


/* 중복된 전역 함수 노출 제거됨 - 이미 위에서 노출됨 */