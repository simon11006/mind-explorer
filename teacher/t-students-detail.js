/**
 * 마음탐험대 - 교사 학생 상세 화면 및 분석
 * 파일: teacher/t-students-detail.js
 * 
 * 주요 기능:
 * - 학생 상세 5탭 화면 구조
 * - 감정 분석 및 차트 렌더링
 * - AI 분석 및 관찰 포인트
 * - 고민게시판 활동 분석
 * - 소통 레벨 및 배지 시스템
 */

// 상담 & 소통 탭 상태 관리
let CounselingDetailState = {
    currentDate: new Date(),
    selectedStudent: null
};

/**
 * 학생 상세 정보 표시 - 새로운 5탭 구조 (교체된 함수명)
 */
async function showStudentDetailFull(student) {
    // 현재 학생 정보를 전역 변수에 저장 (월별 네비게이션에서 사용)
    window.currentDetailStudent = student;
    
    const contentArea = document.getElementById('tab-content');
    StudentManagement.selectedStudent = student;

    // 🔒 교사 권한 검증: 현재 교사가 해당 학생의 상세 정보를 볼 권한이 있는지 확인
    const currentTeacher = window.TeacherDashboard?.teacherInfo || window.AppState?.currentUser;
    if (currentTeacher && !window.TeacherDashboard?.isAdminMode) {
        if (student.school !== currentTeacher.school ||
            student.grade != currentTeacher.grade ||
            student.class != currentTeacher.class) {
            
            console.error('⚠️ 권한 없음: 다른 학교/학년/반 학생의 상세 정보 접근 시도');
            console.error('교사 정보:', {
                school: currentTeacher.school,
                grade: currentTeacher.grade,
                class: currentTeacher.class
            });
            console.error('학생 정보:', {
                school: student.school,
                grade: student.grade,
                class: student.class,
                number: student.number,
                name: student.name
            });
            
            alert('⚠️ 접근 권한이 없습니다.\n본인이 담당하는 학급의 학생 정보만 확인할 수 있습니다.');
            if (typeof window.renderStudentsTab === 'function') {
                window.renderStudentsTab();
            }
            return;
        }
    }

    // 페이지 상단으로 스크롤 이동
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 기본 데이터 로드
    const emotionHistory = await getStudentEmotionHistory(student);
    const testResults = await getStudentTestResults(student);
    const recentEmotion = emotionHistory.length > 0 ? emotionHistory[0] : null;

    // 현재 월 기준 활동 점수 계산
    const currentMonth = new Date().getMonth() + 1; // 1-12월
    const currentYear = new Date().getFullYear();
    const currentMonthString = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    
    // 현재 월 감정 기록 필터링
    const currentMonthEmotions = emotionHistory.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        const emotionMonthString = `${emotionDate.getFullYear()}-${String(emotionDate.getMonth() + 1).padStart(2, '0')}`;
        return emotionMonthString === currentMonthString;
    });
    
    // 현재 월 검사 결과 필터링
    const currentMonthSCT = testResults.sct.filter(test => {
        const testDate = new Date(test.date);
        const testMonthString = `${testDate.getFullYear()}-${String(testDate.getMonth() + 1).padStart(2, '0')}`;
        return testMonthString === currentMonthString;
    });
    
    const currentMonthHTP = testResults.htp.filter(test => {
        const testDate = new Date(test.date);
        const testMonthString = `${testDate.getFullYear()}-${String(testDate.getMonth() + 1).padStart(2, '0')}`;
        return testMonthString === currentMonthString;
    });
    
    const activityScore = Math.min(100, currentMonthEmotions.length * 5 + currentMonthSCT.length * 10 + currentMonthHTP.length * 10);

    // 상담 & 소통 탭 초기화
    CounselingDetailState.selectedStudent = student;
    CounselingDetailState.currentDate = new Date();
    
    // 상담 & 소통 데이터 로딩 (DOM 생성 후 실행)
    setTimeout(async () => {
        try {
            console.log('🔄 상담 소통 탭 초기 데이터 로딩 시작');
            
            // DOM 요소가 생성되었는지 확인
            const counselingTab = document.getElementById('counseling-tab');
            const summaryCards = document.getElementById('compact-counseling-stats');
            const worryContainer = document.getElementById('worry-activity-container');
            
            console.log('📋 DOM 요소 확인:', {
                counselingTab: !!counselingTab,
                summaryCards: !!summaryCards,
                worryContainer: !!worryContainer
            });
            
            if (counselingTab && summaryCards && worryContainer) {
            // 현재 월의 데이터로 초기화
            await loadMonthlyCounselingData(student);
            await loadMonthlyWorryActivity(student);
                console.log('✅ 상담 소통 탭 초기 데이터 로딩 완료');
            } else {
                console.warn('⚠️ 상담 소통 탭 DOM 요소가 아직 준비되지 않음');
                // 조금 더 기다린 후 재시도
                setTimeout(async () => {
                    try {
                        await loadMonthlyCounselingData(student);
                        await loadMonthlyWorryActivity(student);
                    } catch (retryError) {
                        console.error('상담 소통 데이터 재시도 오류:', retryError);
                        await renderWorryBoardActivity(student);
                    }
                }, 500);
            }
        } catch (error) {
            console.error('상담 & 소통 데이터 로드 오류:', error);
            // 에러 상태 표시
            showCounselingDataError(error);
            // 기존 방식으로 폴백
            await renderWorryBoardActivity(student);
        }
    }, 300); // DOM 생성을 위해 시간 증가

    // 상태 평가
    const emotionData = await getStudentRecentEmotion(student);
    const status = await evaluateStudentStatus(student, emotionData);
    const statusText = {
        'active': '활동 중',
        'attention': '관심 필요',
        'inactive': '미활동'
    };

    contentArea.innerHTML = `
        <div class="student-detail-new">
            <!-- 상단 헤더 -->
            <div class="detail-header">
                <button class="btn btn-secondary" onclick="goBackToStudentList()">
                    <i class='bx bx-arrow-back'></i> 목록으로
                </button>
            </div>

            <!-- 학생 개요 카드 -->
            <div class="student-detail-overview-card">
                <div class="student-detail-header-compact">
                    <div class="student-detail-avatar-small">
                        ${AppState.currentUser && AppState.currentUser.avatar ? 
                            getAvatarIcon(AppState.currentUser.avatar) : '👤'}
                    </div>
                    <div class="student-detail-info-inline">
                        <span class="student-detail-name-inline">${student.number}번 ${student.name} 학생</span>
                        <span class="student-detail-school-inline">📚 ${student.school} ${student.grade}학년 ${student.class}반</span>
                    </div>
                    <div class="student-status-badge">
                        <div class="status-indicator ${status}" 
                             data-debug-status="${status}"
                             data-tooltip="${getStatusTooltipText(status)}"
                             onmouseenter="showDetailTooltip(this)"
                             onmouseleave="hideDetailTooltip()"
                             style="cursor: help;">
                            <div class="status-icon" data-debug-icon="${getStatusIcon(status)}">${getStatusIcon(status)}</div>
                            <div class="status-text" data-debug-text="${statusText[status]}">${statusText[status]}</div>
                        </div>
                    </div>
                </div>

                <div class="student-quick-stats">
                    <div class="quick-stat-item">
                        <div class="stat-icon">🎯</div>
                        <div class="stat-content">
                            <div class="stat-value">${activityScore}</div>
                            <div class="stat-label">
                                활동점수(${currentMonth}월)
                                <span class="help-icon" onclick="showActivityScoreGuide()" title="점수 해석 가이드">❓</span>
                            </div>
                        </div>
                    </div>
                    <div class="quick-stat-item">
                        <div class="stat-icon">📊</div>
                        <div class="stat-content">
                            <div class="stat-value">${currentMonthEmotions.length}</div>
                            <div class="stat-label">감정기록(${currentMonth}월)</div>
                        </div>
                    </div>
                    <div class="quick-stat-item">
                        <div class="stat-icon">🧪</div>
                        <div class="stat-content">
                            <div class="stat-value">${testResults.sct.length + testResults.htp.length + testResults.personality.length + testResults.relationship.length}</div>
                            <div class="stat-label">검사완료</div>
                        </div>
                    </div>
                    <div class="quick-stat-item ${recentEmotion ? 'has-emotion' : ''}">
                        <div class="stat-icon">${recentEmotion ? getEmotionIcon(recentEmotion.emotion) : '💭'}</div>
                        <div class="stat-content">
                            <div class="stat-value">${recentEmotion ? recentEmotion.emotion : '없음'}</div>
                            <div class="stat-label">최근감정 ${recentEmotion ? `(${formatRelativeDate(recentEmotion.date)})` : ''}</div>
                        </div>
                    </div>
                </div>

                <div class="student-progress-bar">
                    <div class="progress-label">이번 달 활동 참여도</div>
                    <div class="progress-track">
                        <div class="progress-fill static-progress" style="width: ${Math.min(100, (currentMonthEmotions.length / 20) * 100)}%"></div>
                    </div>
                    <div class="progress-text">${currentMonthEmotions.length}/20일 완료</div>
                </div>
            </div>

            <!-- 탭 네비게이션 -->
                <div class="detail-tabs">
                    <button class="detail-tab active" data-tab="emotions">📊 감정 대시보드</button>
                    <button class="detail-tab" data-tab="tests">🎨 개별검사기록(학생용)</button>
                    <button class="detail-tab" data-tab="counseling">💬 상담 & 소통</button>
                </div>

                <!-- 탭 컨텐츠 -->
                <div class="detail-tab-content">
                    <!-- 감정 대시보드 -->
                    <div id="emotions-tab" class="tab-pane active">
                        <!-- 감정 요약 대시보드 -->
                        <div class="student-emotion-dashboard">
                            <div class="student-stats-grid">
                                <div class="student-stat-card monthly-summary">
                                    <div class="stat-card-icon">📊</div>
                                    <div class="stat-card-content">
                                        <div class="stat-card-title">이번 달</div>
                                        <div class="stat-card-value" id="monthly-emotion-summary">계산 중...</div>
                                        <div class="stat-card-trend" id="monthly-trend">-</div>
                                    </div>
                                </div>
                                <div class="student-stat-card stability-summary">
                                    <div class="stat-card-icon">⚖️</div>
                                    <div class="stat-card-content">
                                        <div class="stat-card-title">
                                            감정 안정성
                                            <span class="help-icon" onclick="showEmotionStabilityGuide()" title="감정 안정성 설명">❓</span>
                                        </div>
                                        <div class="stat-card-value" id="emotion-stability">-</div>
                                        <div class="stability-stars" id="stability-stars">☆☆☆☆☆</div>
                                    </div>
                                </div>
                                <div class="student-stat-card alert-summary">
                                    <div class="stat-card-icon">🚨</div>
                                    <div class="stat-card-content">
                                        <div class="stat-card-title">
                                            주의 신호
                                            <span class="help-icon" onclick="showAlertGuide()" title="주의 신호 설명">❓</span>
                                        </div>
                                        <div class="stat-card-value" id="attention-alerts">확인 중...</div>
                                        <div class="stat-card-detail" id="alert-detail">-</div>
                                    </div>
                                </div>
                                <div class="student-stat-card growth-summary">
                                    <div class="stat-card-icon">🌟</div>
                                    <div class="stat-card-content">
                                        <div class="stat-card-title">
                                            성장 포인트
                                            <span class="help-icon" onclick="showGrowthPointGuide()" title="성장 포인트 설명">❓</span>
                                        </div>
                                        <div class="stat-card-value" id="growth-points">분석 중...</div>
                                        <div class="stat-card-detail" id="growth-detail">-</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- 내 감정의 흐름 차트 섹션 -->
                        <div class="tab-section">
                            <h3>📈 내 감정의 흐름</h3>
                            <div id="emotion-flow-chart-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>감정 흐름을 분석하는 중...</p>
                                </div>
                            </div>
                        </div>

                        <!-- AI 상담 기록 섹션 -->
                        <div class="tab-section">
                            <div class="section-header">
                                <h3>🤖 AI 마음돌봄이 상담 기록</h3>
                                <div class="month-navigation">
                                    <button id="prev-ai-month" class="nav-btn" onclick="changeAIRecordsMonth(-1)">◀</button>
                                    <span id="current-ai-month" class="current-month">이번 달</span>
                                    <button id="next-ai-month" class="nav-btn" onclick="changeAIRecordsMonth(1)">▶</button>
                                </div>
                            </div>
                            <div id="ai-chat-records-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>AI 상담 기록을 불러오는 중...</p>
                                </div>
                            </div>
                        </div>

                        <!-- 감정 기록 달력 섹션 -->
                        <div class="tab-section">
                            <h3>📅 감정 기록 달력</h3>
                            <div id="emotion-calendar-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>감정 기록을 불러오는 중...</p>
                                </div>
                            </div>
                        </div>

                        <!-- 감정 분석 리포트 섹션 -->
                        <div class="tab-section">
                            <h3>🎯 감정 분석 리포트 (최근 1개월)</h3>
                            <div id="emotion-analysis-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>감정을 분석하는 중...</p>
                                </div>
                            </div>
                        </div>

                        <!-- 월별 감정 일기장 섹션 -->
                        <div class="tab-section">
                            <h3>📝 나의 감정 일기장</h3>
                            <div id="emotion-diary-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>감정 일기를 불러오는 중...</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 검사 결과 -->
                    <div id="tests-tab" class="tab-pane">
                        <!-- 생각 탐험수첩 검사(SCT) -->
                        <div class="tab-section">
                        <div class="test-section-container sct-section">
                            <div class="test-section-header">
                                <h3>📝 생각 탐험수첩 검사(SCT)</h3>
                                <span class="test-count">총 ${testResults.sct.length}개의 검사 기록</span>
                            </div>

                            <div class="test-cards-container">
                                ${testResults.sct.length > 0 ? 
                                    testResults.sct.map((test, index) => {
                                        const isLatest = index === 0; // 첫 번째 기록(최신)만 NEW 표시
                                        
                                        // 🔧 학생 대시보드와 동일한 날짜 처리 방식 적용
                                        let dateDisplay;
                                        try {
                                            // 실제 검사 날짜를 YYYY-MM-DD 형식으로 변환
                                            if (test.date) {
                                                // date 필드가 있으면 우선 사용
                                                const examDate = new Date(test.date);
                                                if (!isNaN(examDate.getTime())) {
                                                    dateDisplay = test.date.includes('-') ? test.date : examDate.toISOString().split('T')[0];
                                                } else {
                                                    // timestamp 사용
                                                    const testDate = test.timestamp ? new Date(test.timestamp) : new Date();
                                                    dateDisplay = testDate.toISOString().split('T')[0];
                                                }
                                            } else {
                                                // date 필드가 없으면 timestamp 사용
                                                const testDate = test.timestamp ? new Date(test.timestamp) : new Date();
                                                dateDisplay = testDate.toISOString().split('T')[0];
                                            }
                                        } catch (error) {
                                            console.error('SCT 날짜 변환 오류:', error);
                                            dateDisplay = '날짜 미상';
                                        }
                                        const formattedDate = dateDisplay;

                                        return `
                                            <div class="test-record-card sct-card">
                                                ${isLatest ? '<div class="new-badge">NEW!</div>' : ''}
                                                <button class="delete-test-btn" onclick="deleteTestRecord('${test.id}', 'sct', '${test.student.name}')" title="검사 기록 삭제">
                                                    <i class='bx bx-x'></i>
                                                </button>
                                                <div class="test-date">${formattedDate}</div>
                                                <div class="test-info">
                                                    <div class="test-icon">📝 생각탐험수첩 (SCT 검사)</div>
                                                    <div class="test-status">
                                                        <span class="status-check">✓</span>
                                                        <span class="status-text">검사 완료!</span>
                                                    </div>
                                                </div>
                                                <button class="test-result-btn" onclick="viewSCTResult('${test.id}')">
                                                    결과보기
                                                </button>
                                            </div>
                                        `;
                                    }).join('') : 
                                    `<div class="empty-test-state">
                                        <div class="empty-test-icon">📝</div>
                                        <p>아직 생각 탐험수첩 검사를 완료하지 않았습니다.</p>
                                    </div>`
                                }
                            </div>
                            </div>
                        </div>

                        <!-- 마음 그림여행 검사(HTP) -->
                        <div class="tab-section">
                        <div class="test-section-container htp-section">
                            <div class="test-section-header">
                                <h3>🎨 마음 그림여행 검사(HTP)</h3>
                                <span class="test-count">총 ${testResults.htp.length}개의 검사 기록</span>
                            </div>

                            <div class="test-cards-container">
                                ${testResults.htp.length > 0 ? 
                                    testResults.htp.map((test, index) => {
                                        const isLatest = index === 0; // 첫 번째 기록(최신)만 NEW 표시
                                        
                                        // 🔧 학생 대시보드와 동일한 날짜 처리 방식 적용
                                        let dateDisplay;
                                        try {
                                            // 실제 검사 날짜를 YYYY-MM-DD 형식으로 변환
                                            if (test.date) {
                                                // date 필드가 있으면 우선 사용
                                                const examDate = new Date(test.date);
                                                if (!isNaN(examDate.getTime())) {
                                                    dateDisplay = test.date.includes('-') ? test.date : examDate.toISOString().split('T')[0];
                                                } else {
                                                    // timestamp 사용
                                                    const testDate = test.timestamp ? new Date(test.timestamp) : new Date();
                                                    dateDisplay = testDate.toISOString().split('T')[0];
                                                }
                                            } else {
                                                // date 필드가 없으면 timestamp 사용
                                                const testDate = test.timestamp ? new Date(test.timestamp) : new Date();
                                                dateDisplay = testDate.toISOString().split('T')[0];
                                            }
                                        } catch (error) {
                                            console.error('HTP 날짜 변환 오류:', error);
                                            dateDisplay = '날짜 미상';
                                        }
                                        const formattedDate = dateDisplay;

                                        return `
                                            <div class="test-record-card htp-card">
                                                ${isLatest ? '<div class="new-badge">NEW!</div>' : ''}
                                                <button class="delete-test-btn" onclick="deleteTestRecord('${test.id}', 'htp', '${test.studentInfo.name}')" title="검사 기록 삭제">
                                                    <i class='bx bx-x'></i>
                                                </button>
                                                <div class="test-date">${formattedDate}</div>
                                                <div class="test-info">
                                                    <div class="test-icon">🎨 마음그림여행 (HTP 검사)</div>
                                                    <div class="test-status">
                                                        <span class="status-check">✓</span>
                                                        <span class="status-text">검사 완료!</span>
                                                    </div>
                                                </div>
                                                <button class="test-result-btn" onclick="viewHTPResult('${test.id}')">
                                                    결과보기
                                                </button>
                                            </div>
                                        `;
                                    }).join('') : 
                                    `<div class="empty-test-state">
                                        <div class="empty-test-icon">🎨</div>
                                        <p>아직 마음 그림여행 검사를 완료하지 않았습니다.</p>
                                    </div>`
                                }
                            </div>
                            </div>
                        </div>
                        </div>

                        <!-- 성격돋보기 검사(Big Five) -->
                        <div class="tab-section">
                        <div class="test-section-container personality-section">
                            <div class="test-section-header">
                                <h3>🔍 성격돋보기 검사(Big Five)</h3>
                                <span class="test-count">총 ${testResults.personality.length}개의 검사 기록</span>
                            </div>

                            <div class="test-cards-container">
                                ${testResults.personality.length > 0 ? 
                                    testResults.personality.map((test, index) => {
                                        const isLatest = index === 0; // 첫 번째 기록(최신)만 NEW 표시
                                        
                                        // 날짜 처리
                                        let dateDisplay;
                                        try {
                                            const testDate = test.timestamp ? new Date(test.timestamp) : new Date();
                                            dateDisplay = testDate.toISOString().split('T')[0];
                                        } catch (error) {
                                            console.error('성격돋보기 날짜 변환 오류:', error);
                                            dateDisplay = '날짜 미상';
                                        }
                                        const formattedDate = dateDisplay;

                                        return `
                                            <div class="test-record-card personality-card">
                                                ${isLatest ? '<div class="new-badge">NEW!</div>' : ''}
                                                <button class="delete-test-btn" onclick="deleteTestRecord('${test.id}', 'personality', '${test.name}')" title="검사 기록 삭제">
                                                    <i class='bx bx-x'></i>
                                                </button>
                                                <div class="test-date">${formattedDate}</div>
                                                <div class="test-info">
                                                    <div class="test-icon">🔍 성격돋보기 (Big Five 검사)</div>
                                                    <div class="test-status">
                                                        <span class="status-check">✓</span>
                                                        <span class="status-text">검사 완료!</span>
                                                    </div>
                                                </div>
                                                <button class="test-result-btn" onclick="viewPersonalityResultFromTeacher('${test.id}')">
                                                    결과보기
                                                </button>
                                            </div>
                                        `;
                                    }).join('') : 
                                    `<div class="empty-test-state">
                                        <div class="empty-test-icon">🔍</div>
                                        <p>아직 성격돋보기 검사를 완료하지 않았습니다.</p>
                                    </div>`
                                }
                            </div>
                        </div>
                        </div>

                        <!-- 교우관계지도 검사(Relationship Map) -->
                        <div class="tab-section">
                        <div class="test-section-container relationship-section">
                            <div class="test-section-header">
                                <h3>🗺️ 교우관계지도 검사</h3>
                                <span class="test-count">총 ${testResults.relationship.length}개의 검사 기록</span>
                            </div>

                            <div class="test-cards-container">
                                ${testResults.relationship.length > 0 ? 
                                    testResults.relationship.map((test, index) => {
                                        const isLatest = index === 0; // 첫 번째 기록(최신)만 NEW 표시
                                        
                                        // 날짜 처리 (여러 필드 확인)
                                        let dateDisplay;
                                        try {
                                            // completedAt이 이미 설정되어 있음 (getStudentTestResults에서)
                                            let testDate;
                                            if (test.completedAt) {
                                                // Firestore Timestamp 객체 처리
                                                testDate = test.completedAt.toDate ? test.completedAt.toDate() : new Date(test.completedAt);
                                            } else if (test.testDate) {
                                                testDate = test.testDate.toDate ? test.testDate.toDate() : new Date(test.testDate);
                                            } else if (test.createdAt) {
                                                testDate = new Date(test.createdAt);
                                            } else if (test.timestamp) {
                                                testDate = new Date(test.timestamp);
                                            } else {
                                                testDate = new Date();
                                            }
                                            
                                            dateDisplay = testDate.toISOString().split('T')[0];
                                            console.log(`📅 교우관계 검사 날짜: ${dateDisplay} (index: ${index})`, {
                                                completedAt: test.completedAt,
                                                testDate: test.testDate,
                                                createdAt: test.createdAt,
                                                month: test.month
                                            });
                                        } catch (error) {
                                            console.error('교우관계 날짜 변환 오류:', error);
                                            dateDisplay = '날짜 미상';
                                        }
                                        const formattedDate = dateDisplay;

                                        return `
                                            <div class="test-record-card relationship-card">
                                                ${isLatest ? '<div class="new-badge">NEW!</div>' : ''}
                                                <button class="delete-test-btn" onclick="deleteTestRecord('${test.id}', 'relationship', '${test.studentName || test.name || '학생'}')" title="검사 기록 삭제">
                                                    <i class='bx bx-x'></i>
                                                </button>
                                                <div class="test-date">${formattedDate}</div>
                                                <div class="test-info">
                                                    <div class="test-icon">🗺️ 교우관계지도 검사</div>
                                                    <div class="test-status">
                                                        <span class="status-check">✓</span>
                                                        <span class="status-text">검사 완료!</span>
                                                    </div>
                                                </div>
                                                <button class="test-result-btn" onclick="viewRelationshipResultTeacher('${test.id}')">
                                                    결과보기
                                                </button>
                                            </div>
                                        `;
                                    }).join('') : 
                                    `<div class="empty-test-state">
                                        <div class="empty-test-icon">🗺️</div>
                                        <p>아직 교우관계지도 검사를 완료하지 않았습니다.</p>
                                    </div>`
                                }
                            </div>
                        </div>
                        </div>
                    </div>

                    <!-- 상담 & 소통 -->
                    <div id="counseling-tab" class="tab-pane">
                        <div class="counseling-content-wrapper">
                        <!-- 월별 네비게이션 -->
                        <div class="monthly-navigation">
                            <button class="nav-btn prev-month" onclick="changeCounselingMonth(-1)">
                                <i class='bx bx-chevron-left'></i>
                            </button>
                            <h2 class="current-month-title" id="counseling-month-title">
                                ${new Date().getFullYear()}년 ${new Date().getMonth() + 1}월
                            </h2>
                            <button class="nav-btn next-month" onclick="changeCounselingMonth(1)">
                                <i class='bx bx-chevron-right'></i>
                            </button>
                        </div>

                        <!-- 상담 이력 섹션 -->
                        <div class="tab-section">
                            <h3>💬 상담 이력</h3>
                            <div class="compact-counseling-stats" id="compact-counseling-stats">
                                <div class="compact-stat-card requested">
                                    <div class="stat-icon">📝</div>
                                    <div class="stat-content">
                                        <div class="stat-title">요청한 상담</div>
                                        <div class="stat-value">-건</div>
                                    </div>
                                </div>
                                <div class="compact-stat-card pending">
                                    <div class="stat-icon">⏳</div>
                                    <div class="stat-content">
                                        <div class="stat-title">미완료 상담</div>
                                        <div class="stat-value">-건</div>
                                    </div>
                                </div>
                                <div class="compact-stat-card completed">
                                    <div class="stat-icon">✅</div>
                                    <div class="stat-content">
                                        <div class="stat-title">완료된 상담</div>
                                        <div class="stat-value">-건</div>
                                    </div>
                                </div>
                                <div class="compact-stat-card scheduled">
                                    <div class="stat-icon">📅</div>
                                    <div class="stat-content">
                                        <div class="stat-title">예정된 상담</div>
                                        <div class="stat-value">-건</div>
                                    </div>
                                </div>
                            </div>

                            <div class="counseling-records-container" id="counseling-records-container">
                                <h4>📋 상담 기록</h4>
                                <div class="empty-counseling-state">
                                    <div class="empty-counseling-icon">💬</div>
                                    <p>아직 상담 기록이 없습니다.</p>
                                    <p>상담 관리 모듈이 완성되면 여기에 표시됩니다.</p>
                                </div>
                            </div>
                        </div>

                        <!-- 고민게시판 활동 섹션 -->
                        <div class="tab-section">
                            <h3>📝 고민게시판 활동</h3>
                            <div id="worry-activity-container">
                                <div class="loading-container">
                                    <div class="loading-spinner"></div>
                                    <p>고민게시판 활동을 분석하는 중...</p>
                                </div>
                            </div>
                        </div>
                        </div>
                        <!-- counseling-content-wrapper 종료 -->
                    </div>
                    <!-- counseling-tab 종료 -->
                </div>
                <!-- detail-tab-content 종료 -->
        </div>
        <!-- student-detail-new 종료 -->
    `;

    // 탭 전환 이벤트
    setupDetailTabEvents();
    
    // 초기 탭 상태 강제 설정 (감정대시보드만 표시)
    setTimeout(() => {
        const allTabPanes = document.querySelectorAll('.tab-pane');
        allTabPanes.forEach(pane => {
            if (pane.id === 'emotions-tab') {
                pane.classList.add('active');
                pane.style.display = 'block';
                console.log('✅ 감정대시보드 탭 강제 활성화');
            } else {
                pane.classList.remove('active');
                pane.style.display = 'none';
                console.log('🚫 다른 탭 강제 숨김:', pane.id);
            }
        });
        
        // 탭 버튼도 확인
        const allTabButtons = document.querySelectorAll('.detail-tab');
        allTabButtons.forEach(btn => {
            if (btn.dataset.tab === 'emotions') {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 초기 로드 시 detail-tab-content 배경 설정 (감정대시보드가 기본)
        const detailTabContent = document.querySelector('.detail-tab-content');
        if (detailTabContent) {
            detailTabContent.classList.remove('counseling-active');
            console.log('🎨 초기 로드: detail-tab-content 배경 복원');
        }

        // 초기 로드 시 검사 컨테이너들 완전히 숨김 (감정대시보드가 기본이므로)
        const personalityContainers = document.querySelectorAll('.personality-section');
        const relationshipContainers = document.querySelectorAll('.relationship-section');
        
        personalityContainers.forEach(container => {
            container.style.display = 'none';
            container.style.visibility = 'hidden';
        });
        relationshipContainers.forEach(container => {
            container.style.display = 'none';
            container.style.visibility = 'hidden';
        });
        
        console.log('🔒 초기 로드: 검사 컨테이너들 완전히 숨김 완료');
    }, 100);

    // 모든 컨텐츠 로드 완료 후 스크롤을 상단으로 이동
    requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    });

    // 감정 데이터 렌더링 - 학생용 스타일로 개선
    setTimeout(() => {
        console.log('감정 데이터 렌더링 시작, 감정 기록 수:', emotionHistory.length);

        // 감정 요약 대시보드 업데이트 (감정 기록이 없어도 업데이트)
        try {
            updateEmotionSummaryDashboard(emotionHistory);
        } catch (error) {
            console.error('감정 요약 대시보드 업데이트 오류:', error);
        }

        // 감정 흐름 차트 렌더링
        const flowChartContainer = document.getElementById('emotion-flow-chart-container');
        if (flowChartContainer) {
            try {
                if (emotionHistory.length > 0) {
                    renderEmotionFlowChart(emotionHistory, 'emotion-flow-chart-container');
                } else {
                    flowChartContainer.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-chart-icon">📈</div>
                            <p>아직 감정 기록이 없습니다.</p>
                            <p>학생이 감정을 기록하면 흐름 차트가 표시됩니다.</p>
                        </div>
                    `;
                }
            } catch (error) {
                console.error('감정 흐름 차트 렌더링 오류:', error);
                flowChartContainer.innerHTML = `<p>차트 로딩 중 오류가 발생했습니다.</p>`;
            }
        }

        // 감정 캘린더 렌더링 (간소화된 버전)
        const calendarContainer = document.getElementById('emotion-calendar-container');
        if (calendarContainer) {
            try {
                if (emotionHistory.length > 0) {
                    renderEmotionCalendarInDetail(emotionHistory, 'emotion-calendar-container');
                } else {
                    calendarContainer.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-calendar-icon">📅</div>
                            <p>아직 감정 기록이 없습니다.</p>
                            <p>학생이 감정을 기록하면 이곳에 달력으로 표시됩니다.</p>
                        </div>
                    `;
                }
            } catch (error) {
                console.error('캘린더 렌더링 오류:', error);
                calendarContainer.innerHTML = `<p>캘린더 로딩 중 오류가 발생했습니다.</p>`;
            }
        }

        // 감정 분석 리포트 렌더링 (AI 기반)
        const analysisContainer = document.getElementById('emotion-analysis-container');
        if (analysisContainer) {
            try {
                if (emotionHistory.length > 0) {
                    renderTeacherEmotionAnalysis(emotionHistory, analysisContainer, student);
                } else {
                    analysisContainer.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-analysis-icon">🎯</div>
                            <p>분석할 감정 데이터가 없습니다.</p>
                            <p>학생의 감정 기록이 쌓이면 상세한 분석 리포트를 제공해드립니다.</p>
                        </div>
                    `;
                }
            } catch (error) {
                console.error('감정 분석 렌더링 오류:', error);
                analysisContainer.innerHTML = `<p>분석 로딩 중 오류가 발생했습니다.</p>`;
            }
        }

        // 월별 감정 일기장 렌더링
        const diaryContainer = document.getElementById('emotion-diary-container');
        if (diaryContainer) {
            try {
                if (emotionHistory.length > 0) {
                    renderMonthlyEmotionDiary(emotionHistory, diaryContainer);
                } else {
                    diaryContainer.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-diary-icon">📝</div>
                            <p>아직 감정 일기가 없습니다.</p>
                            <p>학생이 감정과 함께 기록한 내용들이 이곳에 표시됩니다.</p>
                        </div>
                    `;
                }
            } catch (error) {
                console.error('감정 일기 렌더링 오류:', error);
                diaryContainer.innerHTML = `<p>일기 로딩 중 오류가 발생했습니다.</p>`;
            }
        }

        // AI 상담 기록 렌더링 (비동기로 백그라운드에서 처리)
        const aiChatContainer = document.getElementById('ai-chat-records-container');
        if (aiChatContainer) {
            // AI 기록 현재 날짜를 이번 달로 초기화
            aiRecordsCurrentDate = new Date();
            window.aiRecordsCurrentDate = aiRecordsCurrentDate;
            
            // 백그라운드에서 비동기로 처리하여 메인 렌더링을 차단하지 않음
            loadAIChatRecords(student.id, student.name).catch(error => {
                console.error('AI 상담 기록 렌더링 오류:', error);
                if (aiChatContainer) {
                    aiChatContainer.innerHTML = `<p>AI 상담 기록 로딩 중 오류가 발생했습니다.</p>`;
                }
            });
        }

        console.log('감정 데이터 렌더링 완료');
        
        // 모든 차트와 컨텐츠 렌더링 완료 후 다시 한번 스크롤을 상단으로 이동
        requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
    }, 300);
}

/**
 * 감정 캘린더 렌더링 (간소화된 교사용 버전)
 */
function renderEmotionCalendarInDetail(emotions, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 달력 상태 관리
    if (!window.calendarState) {
        window.calendarState = { viewDate: new Date() };
    }

    const viewDate = window.calendarState.viewDate;
    const currentYear = viewDate.getFullYear();
    const currentMonth = viewDate.getMonth();
    const today = new Date();

    // 월의 첫날과 마지막날
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    // 감정 데이터를 날짜별로 매핑
    const emotionsByDate = {};
    emotions.forEach(emotion => {
        const date = new Date(emotion.date);
        if (date.getFullYear() === currentYear && date.getMonth() === currentMonth) {
            const day = date.getDate();
            emotionsByDate[day] = emotion;
        }
    });

    // 월 이름 배열
    const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

    let html = '';

    // 이전 달의 빈 날짜들
    for (let i = 0; i < startingDayOfWeek; i++) {
        html += `<div class="calendar-day-compact empty"></div>`;
    }

    // 현재 달의 날짜들
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = (day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear());
        const emotion = emotionsByDate[day];

        const dayOfWeek = new Date(currentYear, currentMonth, day).getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

        // 감정 카테고리에 따른 배경색 결정
        let emotionCategory = '';
        if (emotion) {
            const positiveEmotions = ['행복해', '편안해', '기대돼'];
            const negativeEmotions = ['슬퍼', '화가 나', '걱정돼'];
            
            if (positiveEmotions.includes(emotion.emotion)) {
                emotionCategory = 'positive';
            } else if (negativeEmotions.includes(emotion.emotion)) {
                emotionCategory = 'negative';
            } else {
                emotionCategory = 'neutral';
            }
        }

        html += `
            <div class="calendar-day-compact ${isToday ? 'today' : ''} ${emotion ? 'has-emotion' : ''} ${emotionCategory}">
                <div class="day-number">${day}</div>
                ${emotion ? `
                    <div class="day-emotion">${getEmotionIcon(emotion.emotion)}</div>
                    <div class="emotion-name">${emotion.emotion}</div>
                ` : ''}
            </div>
        `;
    }

    container.innerHTML = `
    <div class="compact-calendar-container">
        <div class="calendar-header-compact">
            <button class="prev-month-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; padding: 5px 10px; color: #1976D2;">◀</button>
            <h4 style="margin: 0; flex: 1; text-align: center;">${currentYear}년 ${monthNames[currentMonth]} 감정 기록</h4>
            <button class="next-month-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; padding: 5px 10px; color: #1976D2;">▶</button>
        </div>
        <div class="calendar-weekdays-compact">
            <div>일</div><div>월</div><div>화</div><div>수</div><div>목</div><div>금</div><div>토</div>
        </div>
        <div class="calendar-days-compact">
            ${html}
        </div>
    </div>

    <style>
    .compact-calendar-container {
        max-width: none;
        width: 100%;
        margin: 0;
        background: white;
        border-radius: 12px;
        padding: 20px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .calendar-header-compact {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 15px;
        padding: 10px;
        background: #E3F2FD;
        border-radius: 8px;
    }
        .calendar-header-compact h4 {
            margin: 0;
            color: #1976D2;
            font-size: 1.1rem;
        }
        .calendar-weekdays-compact {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 2px;
            margin-bottom: 8px;
            text-align: center;
            font-weight: 600;
            font-size: 0.9rem;
            color: #666;
        }
        .calendar-days-compact {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 2px;
        }
        .calendar-day-compact {
            aspect-ratio: 1;
            min-height: 60px;
            background: #f8f9fa;
            border-radius: 6px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            position: relative;
            border: 1px solid #e9ecef;
        }
        .calendar-day-compact.has-emotion {
            border-width: 2px;
        }
        .calendar-day-compact.positive {
            background: rgba(77, 182, 172, 0.3);
            border-color: #4DB6AC;
        }
        .calendar-day-compact.negative {
            background: rgba(255, 99, 132, 0.3);
            border-color: #FF6384;
        }
        .calendar-day-compact.neutral {
            background: rgba(158, 158, 158, 0.3);
            border-color: #9E9E9E;
        }
        .calendar-day-compact.today {
            border: 2px solid #1976d2;
            box-shadow: 0 2px 8px rgba(25, 118, 210, 0.3);
        }
        .calendar-day-compact.empty {
            background: transparent;
            border: none;
        }
        .calendar-day-compact .day-number {
            position: absolute;
            top: 4px;
            left: 6px;
            font-size: 0.75rem;
            font-weight: 500;
            color: #666;
        }
        .calendar-day-compact .day-emotion {
            font-size: 1.82rem;
            margin-bottom: 2px;
        }
        .calendar-day-compact .emotion-name {
            font-size: 0.65rem;
            font-weight: 600;
            text-align: center;
            line-height: 1;
        }
        .calendar-day-compact.positive .emotion-name {
            color: #4DB6AC;
        }
        .calendar-day-compact.negative .emotion-name {
            color: #FF6384;
        }
        .calendar-day-compact.neutral .emotion-name {
            color: #9E9E9E;
        }
        </style>
    `;
    // 이전/다음 달 버튼 이벤트 리스너 추가
    const prevBtn = container.querySelector('.prev-month-btn');
    const nextBtn = container.querySelector('.next-month-btn');

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            const newDate = new Date(window.calendarState.viewDate);
            newDate.setMonth(newDate.getMonth() - 1);
            window.calendarState.viewDate = newDate;

            const student = StudentManagement.selectedStudent;
            if (student) {
                getStudentEmotionHistory(student).then(allEmotions => {
                    renderEmotionCalendarInDetail(allEmotions, containerId);
                });
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            const newDate = new Date(window.calendarState.viewDate);
            newDate.setMonth(newDate.getMonth() + 1);
            window.calendarState.viewDate = newDate;

            const student = StudentManagement.selectedStudent;
            if (student) {
                getStudentEmotionHistory(student).then(allEmotions => {
                    renderEmotionCalendarInDetail(allEmotions, containerId);
                });
            }
        });
    }
}

/**
 * 교사용 감정 분석 리포트 렌더링 (AI 기반)
 */
async function renderTeacherEmotionAnalysis(emotions, container, student) {
    // 로딩 표시
    container.innerHTML = `
        <div class="loading-container">
            <div class="loading-spinner"></div>
            <p>AI가 감정을 분석하고 있습니다...</p>
        </div>
    `;

    try {
        // 감정 데이터 분석
        const analysis = analyzeStudentEmotions(emotions);

        // AI 관찰 포인트 생성
        const aiObservations = await generateAIObservations(emotions, student);

        // AI 기반 교사 권장사항 생성
        const aiRecommendations = await generateAITeacherRecommendations(emotions, student);

        let analysisHTML = `
        <div class="teacher-emotion-analysis-new">
            <!-- AI 관찰 포인트 -->
            <div class="ai-observations-card">
                <h4>🤖 AI 관찰 포인트</h4>
                <div class="ai-observations-content">
                    ${aiObservations}
                </div>
            </div>

            <!-- 교사 권장사항 -->
            <div class="teacher-recommendations-card">
                <h4>💡 AI 교사 권장사항</h4>
                <div class="ai-badge" style="background: #E3F2FD; color: #1976D2; padding: 4px 8px; border-radius: 12px; font-size: 0.8rem; display: inline-block; margin-bottom: 12px;">
                    🤖 AI가 감정 패턴을 분석하여 제안한 맞춤형 권장사항
                </div>
                <div class="recommendations-list">
                    ${aiRecommendations.map(rec => `
                        <div class="recommendation-item">
                            <span class="rec-bullet">•</span>
                            <span class="rec-text">${rec}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>

            <style>
            .teacher-emotion-analysis-new {
                display: flex;
                flex-direction: column;
                gap: 20px;
            }
            .ai-observations-content {
                background: #F3E5F5;
                padding: 15px;
                border-radius: 8px;
                line-height: 1.6;
                color: #4A148C;
            }
            .emotion-patterns-card h4 {
                margin: 0 0 15px 0;
                color: #333;
                font-size: 1.1rem;
            }
            .ai-observations-card, .teacher-recommendations-card {
                background: white;
                border-radius: 12px;
                padding: 20px;
                border: 1px solid #e9ecef;
                box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            }
            .teacher-recommendations-card {
                background: #E8F5E9;
                border-left: 4px solid #4CAF50;
            }
            .teacher-recommendations-card h4 {
                margin: 0 0 15px 0;
                color: #2E7D32;
                font-size: 1.1rem;
            }
            .recommendations-list {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .recommendation-item {
                display: flex;
                align-items: flex-start;
                gap: 10px;
            }
            .rec-bullet {
                color: #4CAF50;
                font-size: 1.2rem;
                font-weight: bold;
                margin-top: 2px;
            }
            .rec-text {
                color: #2E7D32;
                line-height: 1.5;
                flex: 1;
            }
            </style>
        `;

        container.innerHTML = analysisHTML;

    } catch (error) {
        console.error('감정 분석 오류:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>감정 분석 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="retryAnalysis()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * AI 관찰 포인트 생성 (Gemini API 활용) - 임시 비활성화
 */
async function generateAIObservations(emotions, student) {
    try {
        // 최근 1개월 감정 데이터 준비
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

        const recentEmotions = emotions.filter(emotion => {
            const emotionDate = new Date(emotion.date);
            return emotionDate >= oneMonthAgo;
        }).slice(0, 20); // 최근 20개만

        if (recentEmotions.length === 0) {
            return "최근 감정 기록이 없어 분석할 수 없습니다.";
        }



        // 감정 데이터를 텍스트로 변환
        const emotionSummary = recentEmotions.map(e => 
            `${e.date}: ${e.emotion} (강도: ${e.intensity}${e.reason ? `, 사유: ${e.reason}` : ''})`
        ).join('\n');

        // Gemini API 호출
        const prompt = `
다음은 초등학교 ${student.grade}학년 ${student.name} 학생의 최근 감정 기록입니다.

${emotionSummary}

이 데이터를 바탕으로 교사 관점에서 다음을 간단히 분석해주세요:
1. 전반적인 감정 상태
2. 주목할 만한 패턴이나 변화
3. 교사가 주의 깊게 살펴봐야 할 점

초등학교 교사가 이해하기 쉽도록 3-4문장으로 간단히 작성해주세요.
`;

        // 🆕 통일된 API 키 관리 함수 사용
        let apiKey;
        try {
            apiKey = await window.getActiveApiKey();
            console.log('✅ 통일된 API 키 관리 시스템 사용 (AI 관찰 포인트):', apiKey.substring(0, 10) + '...');
        } catch (error) {
            console.warn('API 키 조회 실패, 기본 키 사용:', error);
            apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        }
        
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
                }]
            })
        });

        // 응답 상태 확인
        if (!response.ok) {
            if (response.status === 429) {
                console.warn('API 요청 한도 초과 (429 오류)');
                return "AI 분석 요청이 많아 잠시 대기 중입니다. 잠시 후 다시 시도해주세요.";
            } else {
                console.error(`API 요청 실패: ${response.status} ${response.statusText}`);
                return `AI 분석 요청 중 오류가 발생했습니다 (${response.status}). 잠시 후 다시 시도해주세요.`;
            }
        }

        const data = await response.json();

        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        } else {
            console.warn('AI 응답 데이터 구조 이상:', data);
            return "AI 분석 응답을 처리하는 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.";
        }

    } catch (error) {
        console.error('AI 관찰 포인트 생성 오류:', error);
        return "AI 분석을 불러오는 중 오류가 발생했습니다. 수동으로 감정 패턴을 확인해주세요.";
    }
}

/**
 * AI 기반 교사 권장사항 생성
 */
async function generateAITeacherRecommendations(emotions, student) {
    try {
        // 최근 1개월 감정 데이터 준비
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

        const recentEmotions = emotions.filter(emotion => {
            const emotionDate = new Date(emotion.date);
            return emotionDate >= oneMonthAgo;
        });

        if (recentEmotions.length === 0) {
            return ['학생이 꾸준히 감정을 기록할 수 있도록 격려해주세요.'];
        }

        // 감정 통계 계산
        const analysis = analyzeStudentEmotions(emotions);
        
        // 감정 데이터를 텍스트로 변환
        const emotionSummary = recentEmotions.slice(0, 15).map(e => 
            `${e.date}: ${e.emotion} (강도: ${e.intensity}${e.reason ? `, 사유: ${e.reason}` : ''})`
        ).join('\n');

        const prompt = `
다음은 초등학교 ${student.grade}학년 ${student.name} 학생의 최근 감정 기록입니다.

감정 기록:
${emotionSummary}

통계 정보:
- 총 기록 수: ${analysis.totalRecords}개
- 기록 일수: ${analysis.recordDays}일
- 긍정 감정 비율: ${analysis.positiveRatio}%
- 평균 감정 강도: ${analysis.averageIntensity}/5
- 주요 감정: ${analysis.topEmotions.map(e => `${e.name}(${e.count}회)`).join(', ')}

교사 관점에서 이 학생에게 필요한 구체적인 권장사항을 3-4개 제시해주세요.
각 권장사항은 실제로 교실에서 실행 가능한 구체적인 방법이어야 합니다.

출력 형식: 각 권장사항을 한 줄씩, 번호나 기호 없이 작성해주세요.
예시:
개별 상담을 통해 학생의 고민을 들어보세요
긍정적인 역할을 맡겨 자신감을 높여주세요
`;

        // 🆕 통일된 API 키 관리 함수 사용
        let apiKey;
        try {
            apiKey = await window.getActiveApiKey();
            console.log('✅ 통일된 API 키 관리 시스템 사용 (AI 권장사항):', apiKey.substring(0, 10) + '...');
        } catch (error) {
            console.warn('API 키 조회 실패, 기본 키 사용:', error);
            apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        }
        
        // 글로벌 API 큐 시스템 사용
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
                }]
            })
        });

        if (!response.ok) {
            console.error(`API 요청 실패: ${response.status}`);
            // 폴백: 기존 하드코딩된 권장사항 사용
            return generateFallbackRecommendations(analysis);
        }

        const data = await response.json();

        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const aiText = data.candidates[0].content.parts[0].text;
            const recommendations = aiText.split('\n')
                .map(line => line.trim())
                .filter(line => line && !line.match(/^\d+\./) && !line.match(/^-/))
                .slice(0, 4); // 최대 4개까지

            return recommendations.length > 0 ? recommendations : generateFallbackRecommendations(analysis);
        } else {
            return generateFallbackRecommendations(analysis);
        }

    } catch (error) {
        console.error('AI 권장사항 생성 오류:', error);
        const analysis = analyzeStudentEmotions(emotions);
        return generateFallbackRecommendations(analysis);
    }
}

/**
 * 폴백 권장사항 생성 (AI 실패시 사용)
 */
function generateFallbackRecommendations(analysis) {
    const recommendations = [];

    if (analysis.positiveRatio < 40) {
        recommendations.push('개별 상담을 통해 학생의 고민이나 어려움을 파악해보세요.');
        recommendations.push('긍정적인 경험을 늘릴 수 있는 활동이나 역할을 제공해보세요.');
    } else if (analysis.positiveRatio >= 70) {
        recommendations.push('현재 좋은 감정 상태를 유지하고 있으니 꾸준히 격려해주세요.');
        recommendations.push('다른 학생들에게 긍정적인 영향을 줄 수 있는 역할을 맡겨보세요.');
    }

    if (analysis.recordDays < 10) {
        recommendations.push('감정 기록 습관을 형성할 수 있도록 지속적으로 안내해주세요.');
    }

    if (analysis.totalRecords < 10) {
        recommendations.push('감정 기록이 부족합니다. 학생이 참여할 수 있도록 동기부여를 해주세요.');
    }

    if (analysis.averageIntensity >= 4.5) {
        recommendations.push('감정 강도가 매우 높은 편입니다. 감정 조절 방법을 지도해주세요.');
    }

    return recommendations.length > 0 ? recommendations : ['학생의 감정 상태를 지속적으로 관찰하고 격려해주세요.'];
}

/**
 * 월별 감정 일기장 렌더링
 */
function renderMonthlyEmotionDiary(emotions, container) {
    // 현재 날짜 기준으로 월 계산
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    // 월 옵션 생성 (최근 6개월)
    const monthOptions = [];
    for (let i = 0; i < 6; i++) {
        const date = new Date(currentYear, currentMonth - i, 1);
        monthOptions.push({
            value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
            text: `${date.getFullYear()}년 ${date.getMonth() + 1}월`
        });
    }

    // 선택된 월 (기본값: 현재 월)
    const selectedMonth = container.dataset.selectedMonth || `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

    // 선택된 월에 해당하는 감정만 필터링
    const [selectedYear, selectedMonthNum] = selectedMonth.split('-').map(Number);
    const filteredEmotions = emotions.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        return emotionDate.getFullYear() === selectedYear && 
               emotionDate.getMonth() === selectedMonthNum - 1;
    });

    // 날짜별로 그룹화하고 정렬
    const emotionsByDate = {};
    filteredEmotions.forEach(emotion => {
        const date = emotion.date;
        if (!emotionsByDate[date]) {
            emotionsByDate[date] = [];
        }
        emotionsByDate[date].push(emotion);
    });

    // 날짜순으로 정렬 (최신순)
    const sortedDates = Object.keys(emotionsByDate).sort((a, b) => new Date(b) - new Date(a));

    let diaryHTML = `
        <div class="emotion-diary">
            <!-- 월별 선택 드롭다운 -->
            <div class="diary-controls">
                <label for="month-selector">📅 조회 월:</label>
                <select id="month-selector" onchange="changeEmotionDiaryMonth('${container.id}', this.value)">
                    ${monthOptions.map(option => `
                        <option value="${option.value}" ${option.value === selectedMonth ? 'selected' : ''}>
                            ${option.text}
                        </option>
                    `).join('')}
                </select>
                <span class="diary-count">총 ${filteredEmotions.length}개 기록</span>
            </div>

            <!-- 감정 기록 그리드 (3개씩) -->
            <div class="diary-entries-grid">
    `;

    if (sortedDates.length === 0) {
        diaryHTML += `
            <div class="empty-diary-message">
                <div class="empty-icon">📝</div>
                <p>선택한 월에 감정 기록이 없습니다.</p>
            </div>
        `;
    } else {
        sortedDates.forEach(date => {
            const dayEmotions = emotionsByDate[date];
            const mainEmotion = dayEmotions[0]; // 해당 날짜의 첫 번째 감정

            const dateObj = new Date(date);
            const isRecent = (new Date() - dateObj) / (1000 * 60 * 60 * 24) <= 7;

            diaryHTML += `
                <div class="diary-entry-card ${isRecent ? 'recent' : ''}" data-emotion-id="${mainEmotion.id}">
                    <!-- 삭제 버튼 -->
                    <button class="delete-emotion-btn" onclick="deleteEmotionRecord('${mainEmotion.id}')" title="이 감정 기록 삭제">
                        <i class='bx bx-x'></i>
                    </button>

                    <div class="diary-date">
                        <div class="date-badge">
                            <div class="month">${dateObj.getMonth() + 1}월</div>
                            <div class="day">${dateObj.getDate()}</div>
                        </div>
                        <div class="weekday">${['일', '월', '화', '수', '목', '금', '토'][dateObj.getDay()]}요일</div>
                    </div>

                    <div class="diary-content">
                        <div class="emotion-header">
                            <span class="emotion-icon">${getEmotionIcon(mainEmotion.emotion)}</span>
                            <span class="emotion-name">${mainEmotion.emotion}</span>
                            <span class="emotion-intensity">강도 ${mainEmotion.intensity}/5</span>
                        </div>
                        ${mainEmotion.reason ? `
                            <div class="emotion-reason">
                                💭 "${mainEmotion.reason}"
                            </div>
                        ` : ''}
                        ${dayEmotions.length > 1 ? `
                            <div class="other-emotions">
                                <span class="other-label">다른 감정:</span>
                                ${dayEmotions.slice(1).map(e => 
                                    `<span class="other-emotion">${getEmotionIcon(e.emotion)} ${e.emotion}</span>`
                                ).join('')}
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        });
    }

    diaryHTML += `
            </div>
        </div>
    `;

    container.innerHTML = diaryHTML;
}

/**
 * 감정 흐름 차트 렌더링 (교사용 - 학생 대시보드와 동일)
 */
function renderEmotionFlowChart(emotions, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 최근 한 달 데이터 사용 (학생 대시보드와 동일)
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const recentEmotions = emotions.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        return emotionDate >= oneMonthAgo;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    if (recentEmotions.length === 0) {
        container.innerHTML = `
            <div class="empty-chart-state">
                <div class="empty-chart-icon">📈</div>
                <p>최근 한 달간 감정 기록이 없습니다.</p>
                <p>학생이 감정을 기록하면 흐름 차트가 표시됩니다.</p>
            </div>
        `;
        return;
    }

    // 긍정/부정 감정 분류 - 새로운 감정 포함
    const positiveEmotions = ['행복해', '기대돼', '편안해', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];

    // 데이터 변환 (날짜 표시 개선)
    const formattedDates = recentEmotions.map(e => {
        const date = new Date(e.date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
    });

    // 감정 점수 계산 (학생 대시보드와 동일)
    const emotionScores = recentEmotions.map(e => {
        const score = parseInt(e.intensity) || 3;
        if (positiveEmotions.includes(e.emotion)) {
            return score;
        } else if (negativeEmotions.includes(e.emotion)) {
            return -score;
        } else {
            // 중립 감정은 정확히 0으로 처리
            return 0;
        }
    });

    // 감정 아이콘 추가
    const emotionIcons = recentEmotions.map(e => getEmotionIcon(e.emotion));

    // 실제 이미지와 일치하는 색상 사용 (학생 대시보드와 동일)
    const positiveLineColor = '#4DB6AC'; // 청록색 (선)
    const positiveAreaColor = 'rgba(77, 182, 172, 0.2)'; // 매우 연한 청록색 (긍정 영역)
    const negativeAreaColor = 'rgba(255, 99, 132, 0.2)'; // 매우 연한 빨간색 (부정 영역)
    const negativePointColor = '#FF6384'; // 빨간색 (부정 포인트)
    const neutralPointColor = '#9E9E9E'; // 회색 (중립 포인트)

    // 차트 컨테이너 생성
    const chartWrapper = document.createElement('div');
    chartWrapper.className = 'chart-inner-wrapper';
    chartWrapper.style.height = '200px';
    chartWrapper.style.marginBottom = '20px';

    // 캔버스 생성
    const chartCanvas = document.createElement('canvas');
    chartCanvas.id = `emotion-chart-${containerId}`;
    chartWrapper.appendChild(chartCanvas);

    // 컨테이너에 추가
    container.innerHTML = '';
    container.appendChild(chartWrapper);

    // 차트 생성 (학생 대시보드와 동일)
    new Chart(chartCanvas, {
        type: 'line',
        data: {
            labels: formattedDates,
            datasets: [
                // 메인 그래프 선
                {
                    label: '감정 흐름',
                    data: emotionScores,
                    borderColor: positiveLineColor,
                    borderWidth: 2,
                    fill: {
                        target: '+1', // 다음 데이터셋 방향으로 채우기
                        above: positiveAreaColor,
                        below: negativeAreaColor
                    },
                    tension: 0.3,
                    pointStyle: 'circle',
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    // 각 데이터 포인트의 배경색 설정
                    pointBackgroundColor: function(context) {
                        const value = context.dataset.data[context.dataIndex];
                        if (value < 0) return negativePointColor;
                        if (value === 0) return neutralPointColor;
                        return positiveLineColor;
                    },
                    // 각 데이터 포인트의 경계선 색상 설정
                    pointBorderColor: 'white',
                    pointBorderWidth: 2
                },
                // 기준선 (보이지 않는 데이터셋, 영역 채우기 기준점)
                {
                    data: Array(formattedDates.length).fill(0),
                    borderColor: 'transparent',
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            aspectRatio: 3,
            plugins: {
                title: {
                    display: false,
                },
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    titleColor: '#333',
                    bodyColor: '#333',
                    borderColor: '#ddd',
                    borderWidth: 1,
                    cornerRadius: 8,
                    boxPadding: 5,
                    callbacks: {
                        title: function(context) {
                            const index = context[0].dataIndex;
                            return recentEmotions[index].date;
                        },
                        label: function(context) {
                            if (context.dataset.label !== '감정 흐름') return null;

                            const index = context.dataIndex;
                            const emotion = recentEmotions[index].emotion;
                            const intensity = Math.abs(context.raw);
                            const category = positiveEmotions.includes(emotion) ? '긍정적' : 
                                             negativeEmotions.includes(emotion) ? '부정적' : '중립적';
                            return [
                                `${emotionIcons[index]} ${emotion} (${category} 감정)`, 
                                `강도: ${Math.abs(intensity)}`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    suggestedMin: -5,
                    suggestedMax: 5,
                    ticks: {
                        stepSize: 1,
                        callback: function(value) {
                            if (value === 0) return '중립';
                            if (value === 5) return '긍정';
                            if (value === -5) return '부정';
                            return Math.abs(value);
                        },
                        font: {
                            size: 12
                        }
                    },
                    grid: {
                        color: function(context) {
                            if (context.tick.value === 0) {
                                return 'rgba(0, 0, 0, 0.2)'; // 중립선은 더 진하게
                            }
                            return 'rgba(200, 200, 200, 0.2)';
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(200, 200, 200, 0.2)'
                    },
                    ticks: {
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });

    // 차트 아래에 범례 추가 (학생 대시보드와 동일)
    const chartLegend = document.createElement('div');
    chartLegend.className = 'emotion-chart-legend';
    chartLegend.style.cssText = `
        display: flex;
        justify-content: center;
        gap: 20px;
        margin-top: 15px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 8px;
        flex-wrap: wrap;
    `;

    // 범례 아이템 생성
    const legendItems = [
        { color: positiveLineColor, text: '긍정적 감정 (행복해, 편안해, 기대돼)' },
        { color: negativePointColor, text: '부정적 감정 (슬퍼, 화가 나, 짜증나)' },
        { color: neutralPointColor, text: '중립적 감정 (놀랐어, 걱정돼 등)' }
    ];

    legendItems.forEach(item => {
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.style.cssText = `
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.9rem;
            color: #555;
        `;

        const legendColor = document.createElement('div');
        legendColor.className = 'legend-color';
        legendColor.style.cssText = `
            width: 16px;
            height: 16px;
            border-radius: 50%;
            flex-shrink: 0;
            background-color: ${item.color};
        `;

        const legendText = document.createElement('span');
        legendText.textContent = item.text;

        legendItem.appendChild(legendColor);
        legendItem.appendChild(legendText);
        chartLegend.appendChild(legendItem);
    });

    // 범례를 차트 컨테이너에 추가
    container.appendChild(chartLegend);
}

/**
 * 고민게시판 활동 분석
 */
async function analyzeWorryBoardActivity(student) {
    try {
        console.log('고민게시판 활동 분석 시작:', student.name);

        // 학생이 작성한 게시글 조회
        const worryPostsRef = collection(window.db, "worryPosts");
        const myPostsQuery = query(
            worryPostsRef,
            where("authorId", "==", student.id),
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );
        const myPostsSnapshot = await getDocs(myPostsQuery);
        const myPosts = myPostsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // 같은 반 모든 게시글 조회 (댓글 활동 분석용)
        const allPostsQuery = query(
            worryPostsRef,
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );
        const allPostsSnapshot = await getDocs(allPostsQuery);
        const allPosts = allPostsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // 통계 계산
        const myPostsCount = myPosts.length;

        // 내가 받은 댓글 수 (내 게시글의 모든 댓글)
        const receivedCommentsCount = myPosts.reduce((total, post) => {
            return total + (post.comments ? post.comments.length : 0);
        }, 0);

        // 내가 작성한 댓글 수
        let myCommentsCount = 0;
        let helpfulCommentsCount = 0; // 도움됨 표시받은 댓글

        allPosts.forEach(post => {
            if (post.comments) {
                post.comments.forEach(comment => {
                    if (comment.authorId === student.id) {
                        myCommentsCount++;
                        if (comment.liked) {
                            helpfulCommentsCount++;
                        }
                    }
                });
            }
        });

        // 내가 받은 반응 수 (모든 반응의 총합)
        const receivedReactionsCount = myPosts.reduce((total, post) => {
            if (post.reactions) {
                return total + Object.values(post.reactions).reduce((sum, count) => sum + count, 0);
            }
            return total + (post.likes || 0);
        }, 0);

        // 해결된 고민 수
        const solvedPostsCount = myPosts.filter(post => post.solved).length;

        return {
            myPostsCount,
            receivedCommentsCount,
            myCommentsCount,
            helpfulCommentsCount,
            receivedReactionsCount,
            solvedPostsCount,
            recentPosts: myPosts.slice(0, 5).sort((a, b) => new Date(b.date) - new Date(a.date))
        };

    } catch (error) {
        console.error('고민게시판 활동 분석 오류:', error);
        return {
            myPostsCount: 0,
            receivedCommentsCount: 0,
            myCommentsCount: 0,
            helpfulCommentsCount: 0,
            receivedReactionsCount: 0,
            solvedPostsCount: 0,
            recentPosts: []
        };
    }
}

/**
 * 소통 레벨 계산
 */
function calculateCommunicationLevel(activity) {
    // 점수 계산 (글 작성 10점, 댓글 작성 5점, 도움됨 20점, 반응받기 2점, 해결 15점)
    const score = (activity.myPostsCount * 10) + 
                  (activity.myCommentsCount * 5) + 
                  (activity.helpfulCommentsCount * 20) + 
                  (activity.receivedReactionsCount * 2) + 
                  (activity.solvedPostsCount * 15);

    let level = 1;
    let levelName = '새싹 소통러';
    let levelIcon = '🌱';
    let nextLevelScore = 50;

    if (score >= 300) {
        level = 6;
        levelName = '소통 마스터';
        levelIcon = '👑';
        nextLevelScore = null;
    } else if (score >= 200) {
        level = 5;
        levelName = '소통 전문가';
        levelIcon = '⭐';
        nextLevelScore = 300;
    } else if (score >= 120) {
        level = 4;
        levelName = '소통 고수';
        levelIcon = '🎯';
        nextLevelScore = 200;
    } else if (score >= 70) {
        level = 3;
        levelName = '소통 달인';
        levelIcon = '🚀';
        nextLevelScore = 120;
    } else if (score >= 30) {
        level = 2;
        levelName = '소통 도전자';
        levelIcon = '🔥';
        nextLevelScore = 70;
    }

    // 배지 계산
    const badges = [];
    if (activity.myPostsCount >= 10) badges.push({ name: '고민 나눔이', icon: '📝', desc: '10개 이상의 고민 공유' });
    if (activity.helpfulCommentsCount >= 5) badges.push({ name: '도움 천사', icon: '😇', desc: '5개 이상의 도움되는 댓글' });
    if (activity.myCommentsCount >= 20) badges.push({ name: '소통왕', icon: '💬', desc: '20개 이상의 댓글 작성' });
    if (activity.solvedPostsCount >= 5) badges.push({ name: '문제 해결사', icon: '🎯', desc: '5개 이상의 고민 해결' });
    if (activity.receivedReactionsCount >= 50) badges.push({ name: '인기왕', icon: '❤️', desc: '50개 이상의 반응 받기' });

    return {
        level,
        levelName,
        levelIcon,
        score,
        nextLevelScore,
        progress: nextLevelScore ? Math.min(100, (score / nextLevelScore) * 100) : 100,
        badges
    };
}

/**
 * 고민게시판 활동 렌더링
 */
async function renderWorryBoardActivity(student) {
    const container = document.getElementById('worry-activity-container');
    if (!container) return;

    try {
        const activity = await analyzeWorryBoardActivity(student);
        const commLevel = calculateCommunicationLevel(activity);

        container.innerHTML = `
            <!-- 활동 통계 카드 -->
            <div class="compact-worry-stats">
                <div class="compact-worry-card posts">
                    <div class="worry-icon">📝</div>
                    <div class="worry-content">
                        <div class="worry-title">작성한 고민</div>
                        <div class="worry-value">${activity.myPostsCount}개</div>
                        <div class="worry-detail">해결된 고민: ${activity.solvedPostsCount}개</div>
                    </div>
                </div>
                <div class="compact-worry-card comments">
                    <div class="worry-icon">💬</div>
                    <div class="worry-content">
                        <div class="worry-title">받은 댓글</div>
                        <div class="worry-value">${activity.receivedCommentsCount}개</div>
                        <div class="worry-detail">내 고민에 달린 조언</div>
                    </div>
                </div>
                <div class="compact-worry-card my-comments">
                    <div class="worry-icon">🤝</div>
                    <div class="worry-content">
                        <div class="worry-title">작성한 댓글</div>
                        <div class="worry-value">${activity.myCommentsCount}개</div>
                        <div class="worry-detail">친구들에게 조언</div>
                    </div>
                </div>
                <div class="compact-worry-card helpful">
                    <div class="worry-icon">⭐</div>
                    <div class="worry-content">
                        <div class="worry-title">도움됐어요</div>
                        <div class="worry-value">${activity.helpfulCommentsCount}개</div>
                        <div class="worry-detail">친구들이 고마워한 조언</div>
                    </div>
                </div>
                <div class="compact-worry-card reactions">
                    <div class="worry-icon">❤️</div>
                    <div class="worry-content">
                        <div class="worry-title">받은 반응</div>
                        <div class="worry-value">${activity.receivedReactionsCount}개</div>
                        <div class="worry-detail">공감과 응원</div>
                    </div>
                </div>
            </div>

            <!-- 최근 활동 목록 -->
            <div class="recent-worry-activities">
                <h4>📋 최근 작성한 고민</h4>
                ${activity.recentPosts.length > 0 ? `
                    <div class="recent-posts-list">
                        ${activity.recentPosts.map(post => `
                            <div class="recent-post-item">
                                <div class="post-title-section">
                                    <span class="post-title">${post.title}</span>
                                    ${post.solved ? '<span class="solved-badge-small">해결완료</span>' : ''}
                                </div>
                                <div class="post-meta">
                                    <span class="post-date">${formatRelativeDate(post.date)}</span>
                                    <span class="post-comments">💬 ${post.comments ? post.comments.length : 0}개</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : `
                    <div class="empty-recent-posts">
                        <div class="empty-icon">📝</div>
                        <p>아직 작성한 고민이 없습니다.</p>
                    </div>
                `}
            </div>
        `;



    } catch (error) {
        console.error('고민게시판 활동 렌더링 오류:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>활동 분석 중 오류가 발생했습니다.</p>
                <button class="btn btn-primary" onclick="retryWorryAnalysis()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 소통 레벨 렌더링
 */
function renderCommunicationLevel(commLevel) {
    const container = document.getElementById('communication-level-container');
    if (!container) return;

    container.innerHTML = `
        <!-- 소통 레벨 카드 -->
        <div class="communication-level-card">
            <div class="level-main-info">
                <div class="level-icon">${commLevel.levelIcon}</div>
                <div class="level-details">
                    <div class="level-name">${commLevel.levelName}</div>
                    <div class="level-number">Level ${commLevel.level}</div>
                    <div class="level-score">현재 점수: ${commLevel.score}점</div>
                </div>
                ${commLevel.nextLevelScore ? `
                    <div class="level-next-info">
                        <div>다음 레벨까지</div>
                        <div style="font-weight: 600; margin-top: 2px;">${commLevel.nextLevelScore - commLevel.score}점 남음</div>
                    </div>
                ` : `
                    <div class="level-next-info">
                        <div style="font-weight: 600; color: #FFD700;">🎉 최고 레벨! 🎉</div>
                    </div>
                `}
            </div>

            ${commLevel.nextLevelScore ? `
                <div class="level-progress-section">
                    <div class="progress-bar">
                        <div class="progress-fill static-progress" style="width: ${commLevel.progress}%"></div>
                    </div>
                </div>
            ` : ''}
        </div>

        <!-- 배지 섹션 -->
        <div class="badges-section">
            <h4>🏆 획득한 배지</h4>
            ${commLevel.badges.length > 0 ? `
                <div class="badges-grid">
                    ${commLevel.badges.map(badge => `
                        <div class="badge-item">
                            <div class="badge-icon">${badge.icon}</div>
                            <div class="badge-info">
                                <div class="badge-name">${badge.name}</div>
                                <div class="badge-desc">${badge.desc}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="empty-badges">
                    <div class="empty-badge-icon">🏆</div>
                    <p>아직 획득한 배지가 없습니다.</p>
                    <p>친구들과 소통하며 배지를 모아보세요!</p>
                </div>
            `}
        </div>
    `;
}

/**
 * 학생 감정 히스토리 조회
 */
async function getStudentEmotionHistory(student) {
    try {
        const emotionsRef = collection(window.db, "emotions");
        const q = query(
            emotionsRef,
            where("studentNumber", "==", student.number),
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );

        const snapshot = await getDocs(q);
        const emotions = [];

        snapshot.forEach(doc => {
            emotions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // JavaScript로 날짜 기준 정렬
        emotions.sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return dateB - dateA; // 최신 날짜가 먼저 오도록
        });

        return emotions.slice(0, 50); // 최근 50개로 늘림
    } catch (error) {
        console.error('감정 히스토리 조회 오류:', error);
        return [];
    }
}

/**
 * 학생 검사 결과 조회 (실제 필드명으로 수정)
 */
async function getStudentTestResults(student) {
    try {
        // SCT 검사 결과
        const sctRef = collection(window.db, "sct_tests");
        let sctQ = query(
            sctRef,
            where("student.number", "==", student.number),
            where("student.school", "==", student.school),
            where("student.grade", "==", student.grade),
            where("student.class", "==", student.class)
        );
        let sctSnapshot = await getDocs(sctQ);

        // 🔧 검사 기록이 없을 때 문자열 타입으로 재시도
        if (sctSnapshot.empty) {
            console.log("🔄 SCT 기록 없음, 문자열 타입으로 재시도 중...");
            const gradeStr = String(student.grade);
            const numberStr = String(student.number);
            
            try {
                const sctRetryQ = query(
                    sctRef,
                    where("student.number", "==", numberStr),
                    where("student.school", "==", student.school),
                    where("student.grade", "==", gradeStr),
                    where("student.class", "==", student.class)
                );
                sctSnapshot = await getDocs(sctRetryQ);
                console.log(`🔄 SCT 재시도 결과: ${sctSnapshot.size}개`);
            } catch (retryError) {
                console.error("SCT 재시도 조회 오류:", retryError);
            }
        }

        const sctResults = [];
        sctSnapshot.forEach(doc => {
            const data = doc.data();
            // 🔧 SCT 특화: date 필드를 우선 사용, 그 다음 timestamp > createdAt > completedAt
            const timeField = data.date || data.timestamp || data.createdAt || data.completedAt || data.testDate;
            sctResults.push({
                id: doc.id,
                ...data,
                completedAt: timeField
            });
        });

        // HTP 검사 결과
        const htpRef = collection(window.db, "htp_tests");
        let htpQ = query(
            htpRef,
            where("studentInfo.number", "==", student.number),
            where("studentInfo.school", "==", student.school),
            where("studentInfo.grade", "==", student.grade),
            where("studentInfo.class", "==", student.class)
        );
        let htpSnapshot = await getDocs(htpQ);

        // 🔧 HTP 검사 기록이 없을 때 문자열 타입으로 재시도
        if (htpSnapshot.empty) {
            console.log("🔄 HTP 기록 없음, 문자열 타입으로 재시도 중...");
            const gradeStr = String(student.grade);
            const numberStr = String(student.number);
            
            try {
                const htpRetryQ = query(
                    htpRef,
                    where("studentInfo.number", "==", numberStr),
                    where("studentInfo.school", "==", student.school),
                    where("studentInfo.grade", "==", gradeStr),
                    where("studentInfo.class", "==", student.class)
                );
                htpSnapshot = await getDocs(htpRetryQ);
                console.log(`🔄 HTP 재시도 결과: ${htpSnapshot.size}개`);
            } catch (retryError) {
                console.error("HTP 재시도 조회 오류:", retryError);
            }
        }

        const htpResults = [];
        htpSnapshot.forEach(doc => {
            const data = doc.data();
            // 시간 정보가 포함된 필드를 우선적으로 사용 (timestamp > createdAt > completedAt > date)
            const timeField = data.timestamp || data.createdAt || data.completedAt || data.date;
            htpResults.push({
                id: doc.id,
                ...data,
                completedAt: timeField
            });
        });

        // 날짜와 시간을 모두 고려한 정렬 (최신 순)
        // 같은 날짜/시간일 경우 문서 ID로 2차 정렬
        sctResults.sort((a, b) => {
            const dateA = new Date(a.completedAt);
            const dateB = new Date(b.completedAt);
            if (dateB.getTime() === dateA.getTime()) {
                // 같은 시간이면 문서 ID로 정렬 (더 최신 ID가 일반적으로 더 늦음)
                return b.id.localeCompare(a.id);
            }
            return dateB - dateA;
        });
        
        htpResults.sort((a, b) => {
            const dateA = new Date(a.completedAt);
            const dateB = new Date(b.completedAt);
            if (dateB.getTime() === dateA.getTime()) {
                // 같은 시간이면 문서 ID로 정렬 (더 최신 ID가 일반적으로 더 늦음)
                return b.id.localeCompare(a.id);
            }
            return dateB - dateA;
        });

        // 성격돋보기 검사 결과
        const personalityRef = collection(window.db, "personalityResults");
        let personalityQ = query(
            personalityRef,
            where("studentNumber", "==", student.number),
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );
        let personalitySnapshot = await getDocs(personalityQ);

        // 🔧 성격돋보기 검사 기록이 없을 때 문자열 타입으로 재시도
        if (personalitySnapshot.empty) {
            console.log("🔄 성격돋보기 기록 없음, 문자열 타입으로 재시도 중...");
            const gradeStr = String(student.grade);
            const numberStr = String(student.number);
            
            try {
                const personalityRetryQ = query(
                    personalityRef,
                    where("studentNumber", "==", numberStr),
                    where("school", "==", student.school),
                    where("grade", "==", gradeStr),
                    where("class", "==", student.class)
                );
                personalitySnapshot = await getDocs(personalityRetryQ);
                console.log(`🔄 성격돋보기 재시도 결과: ${personalitySnapshot.size}개`);
            } catch (retryError) {
                console.error("성격돋보기 재시도 조회 오류:", retryError);
            }
        }

        const personalityResults = [];
        personalitySnapshot.forEach(doc => {
            const data = doc.data();
            const timeField = data.timestamp || data.createdAt || data.completedAt;
            personalityResults.push({
                id: doc.id,
                ...data,
                completedAt: timeField
            });
        });

        // 성격돋보기 결과 정렬 (최신 순)
        personalityResults.sort((a, b) => {
            const dateA = new Date(a.completedAt);
            const dateB = new Date(b.completedAt);
            if (dateB.getTime() === dateA.getTime()) {
                return b.id.localeCompare(a.id);
            }
            return dateB - dateA;
        });

        // 교우관계 검사 결과
        const relationshipRef = collection(window.db, "relationshipResults");
        
        // studentId 형식으로 조회 (실제 저장 방식에 맞춤)
        const classNumber = student.class || student.className || '1';
        const studentId = `${student.school}_${student.grade}_${classNumber}_${student.number}`;
        
        console.log(`🔍 교우관계 검사 조회 - studentId: ${studentId}`);
        
        let relationshipQ = query(
            relationshipRef,
            where("studentId", "==", studentId)
        );
        let relationshipSnapshot = await getDocs(relationshipQ);
        
        console.log(`🔍 교우관계 검사 결과: ${relationshipSnapshot.size}개`);
        
        // 🔧 디버깅: 전체 relationshipResults 컬렉션 확인 (데이터가 없을 때만)
        if (relationshipSnapshot.empty) {
            console.log("🔧 전체 교우관계 결과 컬렉션 확인 중...");
            try {
                const allRelationshipQ = query(
                    relationshipRef,
                    limit(5) // 최대 5개만 확인
                );
                const allSnapshot = await getDocs(allRelationshipQ);
                console.log(`🔧 전체 교우관계 결과 컬렉션 문서 수: ${allSnapshot.size}개`);
                
                allSnapshot.forEach((doc, index) => {
                    const data = doc.data();
                    console.log(`🔧 교우관계 결과 샘플 ${index + 1}:`, {
                        id: doc.id,
                        studentId: data.studentId,
                        studentNumber: data.studentNumber,
                        school: data.school,
                        grade: data.grade,
                        class: data.class,
                        allFields: Object.keys(data)
                    });
                });
            } catch (debugError) {
                console.error("🔧 디버깅 쿼리 오류:", debugError);
            }
        }

        // 🔧 studentId로 찾지 못하면 개별 필드로 재시도
        if (relationshipSnapshot.empty) {
            console.log("🔄 교우관계 기록 없음, 개별 필드로 재시도 중...");
            const gradeStr = String(student.grade);
            const numberStr = String(student.number);
            
            try {
                const relationshipRetryQ = query(
                    relationshipRef,
                    where("studentNumber", "==", student.number),
                    where("school", "==", student.school),
                    where("grade", "==", student.grade),
                    where("class", "==", student.class)
                );
                relationshipSnapshot = await getDocs(relationshipRetryQ);
                console.log(`🔄 교우관계 개별 필드 재시도 결과: ${relationshipSnapshot.size}개`);
                
                // 문자열 타입으로도 시도
                if (relationshipSnapshot.empty) {
                    const relationshipRetryQ2 = query(
                        relationshipRef,
                        where("studentNumber", "==", numberStr),
                        where("school", "==", student.school),
                        where("grade", "==", gradeStr),
                        where("class", "==", student.class)
                    );
                    relationshipSnapshot = await getDocs(relationshipRetryQ2);
                    console.log(`🔄 교우관계 문자열 타입 재시도 결과: ${relationshipSnapshot.size}개`);
                }
            } catch (retryError) {
                console.error("교우관계 재시도 조회 오류:", retryError);
            }
        }

        const relationshipResults = [];
        relationshipSnapshot.forEach(doc => {
            const data = doc.data();
            
            // 날짜 필드 처리 (우선순위: testDate > createdAt > timestamp)
            let completedDate;
            if (data.testDate) {
                // Firestore Timestamp 또는 Date 객체 처리
                completedDate = data.testDate.toDate ? data.testDate.toDate() : new Date(data.testDate);
            } else if (data.createdAt) {
                completedDate = new Date(data.createdAt);
            } else if (data.timestamp) {
                completedDate = new Date(data.timestamp);
            } else {
                completedDate = new Date();
            }
            
            console.log(`🔍 교우관계 검사 데이터:`, {
                id: doc.id,
                studentId: data.studentId,
                studentNumber: data.studentNumber,
                month: data.month,
                testDate: data.testDate,
                createdAt: data.createdAt,
                '→ completedDate': completedDate.toISOString()
            });
            
            relationshipResults.push({
                id: doc.id,
                ...data,
                completedAt: completedDate
            });
        });

        // 교우관계 결과 정렬 (최신 순)
        relationshipResults.sort((a, b) => {
            const dateA = a.completedAt instanceof Date ? a.completedAt : new Date(a.completedAt);
            const dateB = b.completedAt instanceof Date ? b.completedAt : new Date(b.completedAt);
            
            if (dateB.getTime() === dateA.getTime()) {
                return b.id.localeCompare(a.id);
            }
            return dateB - dateA;
        });

        console.log('SCT 검사 결과 정렬 완료:', sctResults.length, '개');
        console.log('HTP 검사 결과 정렬 완료:', htpResults.length, '개');
        console.log('성격돋보기 검사 결과 정렬 완료:', personalityResults.length, '개');
        console.log('교우관계 검사 결과 정렬 완료:', relationshipResults.length, '개');

        return {
            sct: sctResults,
            htp: htpResults,
            personality: personalityResults,
            relationship: relationshipResults
        };
    } catch (error) {
        console.error('검사 결과 조회 오류:', error);
        return { sct: [], htp: [], personality: [], relationship: [] };
    }
}

// =======================
// 유틸리티 및 분석 함수들
// =======================

/**
 * 학생 감정 데이터 분석 함수
 */
function analyzeStudentEmotions(emotions) {
    // 최근 1개월(30일) 데이터만 필터링
    const oneMonthAgo = new Date();
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

    const recentEmotions = emotions.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        return emotionDate >= oneMonthAgo;
    });

    console.log(`전체 감정 기록: ${emotions.length}개, 최근 1개월: ${recentEmotions.length}개`);

    // 데이터가 없으면 빈 분석 반환
    if (recentEmotions.length === 0) {
        return {
            totalRecords: 0,
            recordDays: 0,
            positiveRatio: 0,
            averageIntensity: 0,
            topEmotions: []
        };
    }

    // 기본 통계 (최근 1개월 기준)
    const totalRecords = recentEmotions.length;
    const recordDays = new Set(recentEmotions.map(e => e.date)).size;

    // 감정별 카운트 - 최신 감정 목록 적용
    const emotionCounts = {};
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];

    let positiveCount = 0;
    let totalIntensity = 0;

    recentEmotions.forEach(emotion => {
        emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
        if (positiveEmotions.includes(emotion.emotion)) {
            positiveCount++;
        }
        totalIntensity += emotion.intensity || 3;
    });

    const positiveRatio = Math.round((positiveCount / totalRecords) * 100);
    const averageIntensity = Math.round((totalIntensity / totalRecords) * 10) / 10;

    // 상위 감정 3개
    const topEmotions = Object.entries(emotionCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }));

    return {
        totalRecords,
        recordDays,
        positiveRatio,
        averageIntensity,
        topEmotions
    };
}

/**
 * 이번 달 감정 가져오기
 */
function getMonthlyEmotions(emotions) {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const currentMonthString = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    
    return emotions.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        const emotionMonthString = `${emotionDate.getFullYear()}-${String(emotionDate.getMonth() + 1).padStart(2, '0')}`;
        return emotionMonthString === currentMonthString;
    });
}

/**
 * 지난 달 감정 가져오기
 */
function getPreviousMonthEmotions(emotions) {
    const currentDate = new Date();
    const previousMonth = currentDate.getMonth() === 0 ? 12 : currentDate.getMonth();
    const previousYear = currentDate.getMonth() === 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();
    const previousMonthString = `${previousYear}-${String(previousMonth).padStart(2, '0')}`;

    return emotions.filter(emotion => {
        const emotionDate = new Date(emotion.date);
        const emotionMonthString = `${emotionDate.getFullYear()}-${String(emotionDate.getMonth() + 1).padStart(2, '0')}`;
        return emotionMonthString === previousMonthString;
    });
}

/**
 * 감정 안정성 계산 (월별) - 수정된 버전
 */
function calculateEmotionStability(emotions) {
    // 현재 월 감정만 사용
    const monthlyEmotions = getMonthlyEmotions(emotions);
    
    if (monthlyEmotions.length === 0) {
        return { level: '분석 대기중', stars: 0 };
    }
    
    if (monthlyEmotions.length < 3) {
        return { level: '데이터 부족', stars: 1 };
    }

    const emotionVariance = calculateEmotionVariance(monthlyEmotions);

    // 적절한 기준으로 다시 조정 (차트 변동성 고려)
    if (isNaN(emotionVariance) || emotionVariance < 1.0) {
        return { level: '매우 안정적', stars: 5 };
    } else if (emotionVariance < 1.8) {
        return { level: '안정적', stars: 4 };
    } else if (emotionVariance < 2.8) {
        return { level: '보통', stars: 3 };
    } else if (emotionVariance < 3.8) {
        return { level: '다소 불안정', stars: 2 };
    } else {
        return { level: '불안정', stars: 1 };
    }
}

/**
 * 감정 분산 계산 - 수정된 버전 (중립 감정 포함)
 */
function calculateEmotionVariance(emotions) {
    if (!emotions || emotions.length === 0) {
        return 0;
    }

    // 최신 감정 목록으로 업데이트
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];

    const emotionScores = emotions.map(e => {
        const intensity = parseInt(e.intensity) || 3;
        
        if (positiveEmotions.includes(e.emotion)) {
            return intensity; // 긍정 감정: 1-5
        } else if (negativeEmotions.includes(e.emotion)) {
            return -intensity; // 부정 감정: -1 ~ -5
        } else if (neutralEmotions.includes(e.emotion)) {
            // 중립 감정: 강도에 따라 -1 ~ 1 범위로 조정
            return (intensity - 3) * 0.5; // 강도 1,2 -> 음수, 3 -> 0, 4,5 -> 양수
        } else {
            // 기타 감정은 중립으로 처리
            return 0;
        }
    });

    // NaN 방지를 위한 안전한 계산
    if (emotionScores.length === 0) {
        return 0;
    }

    const mean = emotionScores.reduce((sum, score) => sum + score, 0) / emotionScores.length;
    
    if (emotionScores.length === 1) {
        return 0; // 데이터가 1개면 분산은 0
    }

    const variance = emotionScores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / emotionScores.length;
    const standardDeviation = Math.sqrt(variance);

    // NaN 체크
    return isNaN(standardDeviation) ? 0 : standardDeviation;
}

/**
 * 감정 주의 신호 분석 (30일 기준 - 교사용 대시보드와 일관성) - 수정된 버전
 */
function analyzeEmotionAlerts(emotions) {
    // 최근 30일 감정만 사용
    const monthlyEmotions = getMonthlyEmotions(emotions);
    
    if (monthlyEmotions.length === 0) {
        return {
            count: 0,
            summary: '데이터 없음',
            classification: 'normal',
            riskCount: 0,
            positiveCount: 0,
            negativeCount: 0,
            participationRate: 0
        };
    }

    // 최신 감정 목록으로 업데이트
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    
    // 위험 신호 계산 (교사용 대시보드 기준: 부정감정 + 강도5)
    const riskSignals = monthlyEmotions.filter(e => 
        negativeEmotions.includes(e.emotion) && (e.intensity || 3) === 5
    );
    const riskCount = riskSignals.length;
    
    // 연속적인 부정 감정 패턴 확인
    const consecutiveNegative = checkConsecutiveNegativeEmotions(monthlyEmotions.sort((a, b) => new Date(a.date) - new Date(b.date)));

    // 긍정/부정/중립 감정 수 계산
    const positiveCount = monthlyEmotions.filter(e => positiveEmotions.includes(e.emotion)).length;
    const negativeCount = monthlyEmotions.filter(e => negativeEmotions.includes(e.emotion)).length;
    const neutralCount = monthlyEmotions.filter(e => neutralEmotions.includes(e.emotion)).length;

    // 참여율 계산 (30일 기준)
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // 첫 기록일 찾기
    const firstRecordDate = monthlyEmotions.length > 0 ? 
        new Date(Math.min(...monthlyEmotions.map(e => new Date(e.date)))) : today;
    
    // 참여 기간 계산 (최대 30일)
    const participationStartDate = firstRecordDate > thirtyDaysAgo ? firstRecordDate : thirtyDaysAgo;
    const participationDays = Math.ceil((today - participationStartDate) / (1000 * 60 * 60 * 24)) + 1;
    const recordDays = new Set(monthlyEmotions.map(e => e.date)).size;
    const participationRate = participationDays > 0 ? Math.round((recordDays / Math.min(participationDays, 30)) * 100) : 0;

    // 분류 결정 (개선된 기준 - 차트 변동성 반영)
    let classification = 'normal';
    let summary = '';

    // 위험군 (위험 신호 5건 이상 또는 연속 부정 감정 3일 이상 또는 부정 비율 70% 이상)
    if (riskCount >= 5 || consecutiveNegative >= 3 || (negativeCount > positiveCount * 2 && monthlyEmotions.length >= 5)) {
        classification = 'at-risk';
        summary = `위험군 (위험신호 ${riskCount}건${consecutiveNegative >= 3 ? `, 연속부정 ${consecutiveNegative}일` : ''})`;
    }
    // 관심 필요 (참여율 50% 미만 또는 부정 감정이 많음)
    else if (participationRate < 50 || (negativeCount > positiveCount && monthlyEmotions.length >= 5)) {
        classification = 'attention';
        summary = participationRate < 50 ? `관심형 (참여율 ${participationRate}%)` : `관심형 (부정감정 우세)`;
    }
    // 개선 중 (긍정 감정이 부정 감정보다 많고 위험 신호 2건 이하)
    else if (positiveCount > negativeCount && riskCount <= 2) {
        classification = 'improving';
        summary = '개선형 (긍정적 변화)';
    }
    // 안정적 상태 (긍정 비율 60% 이상이고 위험 신호 1건 이하)
    else if (positiveCount >= monthlyEmotions.length * 0.6 && riskCount <= 1) {
        classification = 'stable';
        summary = '안정적 상태';
    }
    // 일반 상태
    else {
        classification = 'normal';
        summary = '일반적 상태';
    }

    return {
        count: riskCount,
        summary: summary,
        classification: classification,
        riskCount: riskCount,
        positiveCount: positiveCount,
        negativeCount: negativeCount,
        participationRate: participationRate
    };
}

/**
 * 연속 부정감정 확인 - 업데이트된 버전
 */
function checkConsecutiveNegativeEmotions(emotions) {
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    let maxConsecutive = 0;
    let currentConsecutive = 0;

    emotions.forEach(emotion => {
        if (negativeEmotions.includes(emotion.emotion)) {
            currentConsecutive++;
            maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
        } else {
            currentConsecutive = 0;
        }
    });

    return maxConsecutive;
}

/**
 * 성장 포인트 분석 - 감정 분석 탭과 동일한 5가지 분류 기준 적용
 */
function analyzeGrowthPoints(emotions) {
    // 최근 30일 감정만 사용
    const monthlyEmotions = getMonthlyEmotions(emotions);
    
    if (monthlyEmotions.length === 0) {
        return { main: '데이터 없음', detail: '감정 기록이 없습니다' };
    }
    
    // 감정 분석 탭과 동일한 학생 분류 로직 적용
    const studentProfile = createStudentProfileForClassification(emotions, monthlyEmotions);
    const classification = classifyStudentForGrowthPoints(studentProfile);
    
    // 추가 통계 정보
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const riskCount = monthlyEmotions.filter(e => 
        negativeEmotions.includes(e.emotion) && (e.intensity || 3) === 5
    ).length;
    
    // 분류별 결과 반환 (감정 분석 탭과 동일)
    switch (classification) {
        case 'at-risk':
            return { 
                main: '🔴 위험형', 
                detail: `위험신호 ${riskCount}건 - 즉시 상담 필요` 
            };
        case 'attention':
            return { 
                main: '🟡 관심형', 
                detail: studentProfile.statistics.participationRate < 50 ? 
                    `참여율 ${studentProfile.statistics.participationRate}% - 지속적 관찰 필요` : 
                    '부정 트렌드 - 지속적 관찰 필요'
            };
        case 'improving':
            return { 
                main: '📈 개선형', 
                detail: '긍정적 변화 - 격려와 지원 지속' 
            };
        case 'stable':
            return { 
                main: '🟢 안정형', 
                detail: `일관성 ${Math.round(studentProfile.trends.consistency)}점 - 모범적 감정 관리` 
            };
        case 'normal':
        default:
            return { 
                main: '⚪ 일반형', 
                detail: '평균적 감정 상태 - 현 상태 유지' 
            };
    }
}

/**
 * 학생 분류를 위한 프로파일 생성 (감정 분석 탭과 동일한 로직)
 */
function createStudentProfileForClassification(allEmotions, recentEmotions) {
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // 통계 계산
    const statistics = {
        totalRecords: allEmotions.length,
        recentPositiveCount: recentEmotions.filter(e => positiveEmotions.includes(e.emotion)).length,
        recentNegativeCount: recentEmotions.filter(e => negativeEmotions.includes(e.emotion)).length,
        recentNeutralCount: recentEmotions.filter(e => neutralEmotions.includes(e.emotion)).length,
        riskCount: recentEmotions.filter(e => 
            negativeEmotions.includes(e.emotion) && (e.intensity || 3) === 5
        ).length,
        participationRate: 0
    };
    
    // 참여율 계산 (처음 기록일 vs 30일 중 더 최근 날짜 기준)
    if (recentEmotions.length > 0) {
        const firstRecordDate = recentEmotions.length > 0 ? 
            new Date(Math.min(...recentEmotions.map(e => new Date(e.date)))) : today;
        const participationStartDate = firstRecordDate > thirtyDaysAgo ? firstRecordDate : thirtyDaysAgo;
        const participationDays = Math.ceil((today - participationStartDate) / (1000 * 60 * 60 * 24)) + 1;
        const recordDays = new Set(recentEmotions.map(e => e.date)).size;
        statistics.participationRate = participationDays > 0 ? 
            Math.round((recordDays / Math.min(participationDays, 30)) * 100) : 0;
    }
    
    // 트렌드 계산 (부정률 변화 추이)
    const trends = { recentTrend: 0, consistency: 0 };
    
    if (recentEmotions.length >= 6) {
        const halfPoint = Math.floor(recentEmotions.length / 2);
        const earlier = recentEmotions.slice(0, halfPoint);
        const later = recentEmotions.slice(halfPoint);

        const earlierNegative = earlier.filter(r => negativeEmotions.includes(r.emotion)).length;
        const laterNegative = later.filter(r => negativeEmotions.includes(r.emotion)).length;

        const earlierNegativeRate = earlier.length > 0 ? earlierNegative / earlier.length : 0;
        const laterNegativeRate = later.length > 0 ? laterNegative / later.length : 0;

        // 부정률이 20%p 이상 증가하면 하락 트렌드
        if (laterNegativeRate > earlierNegativeRate + 0.2) trends.recentTrend = -1;
        // 부정률이 20%p 이상 감소하면 상승 트렌드
        else if (laterNegativeRate < earlierNegativeRate - 0.2) trends.recentTrend = 1;
        else trends.recentTrend = 0;
    }
    
    // 일관성 점수 계산 (감정 강도 + 감정 종류 변화 고려)
    if (recentEmotions.length >= 5) {
        const intensities = recentEmotions.map(r => parseInt(r.intensity) || 3);
        const emotionScores = recentEmotions.map(r => {
            if (positiveEmotions.includes(r.emotion)) return 1;
            if (negativeEmotions.includes(r.emotion)) return -1;
            return 0; // 중립
        });

        const intensityVariance = calculateVarianceForClassification(intensities);
        const emotionVariance = calculateVarianceForClassification(emotionScores);

        // 두 분산을 고려한 종합 일관성 점수 (0-100)
        const combinedVariance = (intensityVariance * 0.4) + (emotionVariance * 0.6);
        trends.consistency = Math.max(0, Math.min(100, 100 - (combinedVariance * 25)));
    }
    
    return { statistics, trends, recentRecords: recentEmotions };
}

/**
 * 학생 분류 (감정 분석 탭과 동일한 기준)
 */
function classifyStudentForGrowthPoints(profile) {
    const stats = profile.statistics;
    const trends = profile.trends;
    const recentRecords = profile.recentRecords || [];

    // 위험군 (최근 30일 위험 신호 5건 이상 또는 최근 30일 지속적 부정 감정)
    if (stats.riskCount >= 5 || 
        (stats.recentNegativeCount > stats.recentPositiveCount && recentRecords.length >= 5)) {
        return 'at-risk';
    }

    // 관심 필요 (최근 30일 참여율 낮음 또는 부정 트렌드)
    if (stats.participationRate < 50 || trends.recentTrend === -1) {
        return 'attention';
    }

    // 개선 중 (최근 30일 긍정적 트렌드)
    if (trends.recentTrend === 1 && stats.recentPositiveCount > stats.recentNegativeCount) {
        return 'improving';
    }

    // 안정적 (강화된 기준: 일관성 + 긍정률 + 참여율)
    if (trends.consistency >= 80 && 
        stats.recentPositiveCount >= stats.recentNegativeCount * 1.5 &&
        stats.participationRate >= 80) {
        return 'stable';
    }

    return 'normal';
}

/**
 * 분산 계산 함수 (분류용)
 */
function calculateVarianceForClassification(values) {
    if (values.length === 0) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    
    return Math.sqrt(variance);
}

/**
 * 감정 요약 대시보드 업데이트
 */
function updateEmotionSummaryDashboard(emotions) {
    // 감정 기록이 없는 경우 처리
    if (!emotions || emotions.length === 0) {
        // 이번 달 감정 요약
        const monthlyElement = document.getElementById('monthly-emotion-summary');
        if (monthlyElement) {
            monthlyElement.innerHTML = `
                <span class="no-data">기록 없음</span>
            `;
        }

        // 트렌드
        const trendElement = document.getElementById('monthly-trend');
        if (trendElement) {
            trendElement.innerHTML = `
                <span class="no-data-trend">감정을 기록해주세요</span>
            `;
        }

        // 감정 안정성
        const stabilityElement = document.getElementById('emotion-stability');
        if (stabilityElement) {
            stabilityElement.textContent = '분석 대기중';
        }
        const starsElement = document.getElementById('stability-stars');
        if (starsElement) {
            starsElement.innerHTML = '☆☆☆☆☆';
        }

        // 주의 신호
        const alertsElement = document.getElementById('attention-alerts');
        if (alertsElement) {
            alertsElement.textContent = '분석 불가';
        }
        const alertDetailElement = document.getElementById('alert-detail');
        if (alertDetailElement) {
            alertDetailElement.textContent = '감정 기록이 필요합니다';
        }

        // 성장 포인트
        const growthElement = document.getElementById('growth-points');
        if (growthElement) {
            growthElement.textContent = '분석 대기중';
        }
        const growthDetailElement = document.getElementById('growth-detail');
        if (growthDetailElement) {
            growthDetailElement.textContent = '감정 기록을 시작해보세요';
        }
        return;
    }

    // 이번 달 감정 분석 - 최신 감정 목록 적용
    const monthlyEmotions = getMonthlyEmotions(emotions);
    const monthlyPositive = monthlyEmotions.filter(e => ['행복해', '편안해', '기대돼', '뿌듯해'].includes(e.emotion)).length;
    const monthlyTotal = monthlyEmotions.length;
    const monthlyPercentage = monthlyTotal > 0 ? Math.round((monthlyPositive / monthlyTotal) * 100) : 0;

    const monthlyElement = document.getElementById('monthly-emotion-summary');
    if (monthlyElement) {
        if (monthlyTotal === 0) {
            monthlyElement.innerHTML = `
                <span class="no-data">이번 달 기록 없음</span>
            `;
        } else {
            monthlyElement.innerHTML = `
                <span class="percentage ${monthlyPercentage >= 70 ? 'positive' : monthlyPercentage >= 40 ? 'neutral' : 'negative'}">
                    ${monthlyPercentage}%
                </span> 긍정적
            `;
        }
    }

    // 트렌드 계산 - 최신 감정 목록 적용
    const prevMonthEmotions = getPreviousMonthEmotions(emotions);
    const prevPositive = prevMonthEmotions.filter(e => ['행복해', '편안해', '기대돼', '뿌듯해'].includes(e.emotion)).length;
    const prevTotal = prevMonthEmotions.length;
    const prevPercentage = prevTotal > 0 ? Math.round((prevPositive / prevTotal) * 100) : 0;
    const trendDiff = monthlyPercentage - prevPercentage;

    const trendElement = document.getElementById('monthly-trend');
    if (trendElement) {
        if (monthlyTotal === 0 && prevTotal === 0) {
            trendElement.innerHTML = `
                <span class="no-data-trend">비교할 데이터 없음</span>
            `;
        } else if (monthlyTotal === 0) {
            trendElement.innerHTML = `
                <span class="no-data-trend">이번 달 기록 없음</span>
            `;
        } else if (prevTotal === 0) {
            trendElement.innerHTML = `
                <span class="trend new">🆕 첫 기록</span>
            `;
        } else {
            trendElement.innerHTML = `
                <span class="trend ${trendDiff > 0 ? 'up' : trendDiff < 0 ? 'down' : 'same'}">
                    ${trendDiff > 0 ? '↗️' : trendDiff < 0 ? '↘️' : '→'} ${Math.abs(trendDiff)}%
                </span>
            `;
        }
    }

    // 감정 안정성 계산
    const stability = calculateEmotionStability(emotions);
    const stabilityElement = document.getElementById('emotion-stability');
    if (stabilityElement) {
        stabilityElement.textContent = stability.level;
    }
    const starsElement = document.getElementById('stability-stars');
    if (starsElement) {
        starsElement.innerHTML = '★'.repeat(stability.stars) + '☆'.repeat(5 - stability.stars);
    }

    // 주의 신호 분석
    const alerts = analyzeEmotionAlerts(emotions);
    const alertsElement = document.getElementById('attention-alerts');
    if (alertsElement) {
        alertsElement.textContent = alerts.count > 0 ? `${alerts.count}개 발견` : '없음';
    }
    const alertDetailElement = document.getElementById('alert-detail');
    if (alertDetailElement) {
        alertDetailElement.textContent = alerts.summary;
    }

    // 성장 포인트 계산
    const growth = analyzeGrowthPoints(emotions);
    const growthElement = document.getElementById('growth-points');
    if (growthElement) {
        growthElement.textContent = growth.main;
    }
    const growthDetailElement = document.getElementById('growth-detail');
    if (growthDetailElement) {
        growthDetailElement.textContent = growth.detail;
    }
}

/**
 * 상세 화면 탭 이벤트 설정
 */
function setupDetailTabEvents() {
    const tabButtons = document.querySelectorAll('.detail-tab');
    const tabPanes = document.querySelectorAll('.tab-pane');

    console.log('🔧 탭 이벤트 설정:', {
        tabButtons: tabButtons.length,
        tabPanes: tabPanes.length
    });

    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            console.log('🔄 탭 전환:', this.dataset.tab);
            
            // 모든 탭 비활성화 (더 강력한 방식)
            tabButtons.forEach(btn => {
                btn.classList.remove('active');
            });
            
            tabPanes.forEach(pane => {
                pane.classList.remove('active');
                pane.style.display = 'none'; // 강제로 숨김
            });

            // 클릭한 탭 활성화
            this.classList.add('active');
            const tabId = this.dataset.tab + '-tab';
            const targetPane = document.getElementById(tabId);
            
            console.log('🎯 활성화할 탭:', tabId, '존재여부:', !!targetPane);
            
            if (targetPane) {
                targetPane.classList.add('active');
                targetPane.style.display = 'block'; // 강제로 표시
                console.log('✅ 탭 활성화 완료:', tabId);
            } else {
                console.error('❌ 탭을 찾을 수 없음:', tabId);
            }

            // detail-tab-content 배경 처리
            const detailTabContent = document.querySelector('.detail-tab-content');
            if (detailTabContent) {
                if (this.dataset.tab === 'counseling') {
                    detailTabContent.classList.add('counseling-active');
                    console.log('🎨 상담 소통 탭: detail-tab-content 배경 제거');
                } else {
                    detailTabContent.classList.remove('counseling-active');
                    console.log('🎨 다른 탭: detail-tab-content 배경 복원');
                }
            }

            // 검사 컨테이너들을 올바른 탭에서만 표시
            const personalityContainers = document.querySelectorAll('.personality-section');
            const relationshipContainers = document.querySelectorAll('.relationship-section');
            
            if (this.dataset.tab === 'tests') {
                // 개별검사기록 탭에서만 검사 컨테이너 표시
                personalityContainers.forEach(container => {
                    container.style.display = 'block';
                    container.style.visibility = 'visible';
                });
                relationshipContainers.forEach(container => {
                    container.style.display = 'block';
                    container.style.visibility = 'visible';
                });
                console.log('✅ 개별검사기록 탭: 검사 컨테이너들 표시');
            } else {
                // 다른 탭에서는 검사 컨테이너 완전히 숨김
                personalityContainers.forEach(container => {
                    container.style.display = 'none';
                    container.style.visibility = 'hidden';
                });
                relationshipContainers.forEach(container => {
                    container.style.display = 'none';
                    container.style.visibility = 'hidden';
                });
                console.log('🚫 다른 탭: 검사 컨테이너들 숨김');
            }

            // 상담 소통 탭이 클릭된 경우 데이터 로딩 확인
            if (this.dataset.tab === 'counseling') {
                console.log('💬 상담 소통 탭 활성화 - 데이터 로딩 확인');
                
                // 즉시 데이터 상태 확인
                const summaryCards = document.getElementById('compact-counseling-stats');
                const worryContainer = document.getElementById('worry-activity-container');
                
                if (summaryCards && worryContainer) {
                    // 데이터가 로딩되지 않은 상태인지 확인
                    const statValues = summaryCards.querySelectorAll('.stat-value');
                    const hasEmptyData = Array.from(statValues).some(val => 
                        val.textContent.includes('-건') || val.textContent.includes('로딩')
                    );
                    
                    const hasLoadingSpinner = worryContainer.innerHTML.includes('분석하는 중') || 
                                            worryContainer.innerHTML.includes('loading-spinner');
                    
                    if (hasEmptyData || hasLoadingSpinner) {
                        console.log('🔄 상담 소통 데이터 즉시 로딩 시작');
                        setTimeout(async () => {
                            await ensureCounselingDataLoaded();
                        }, 100);
                    } else {
                        console.log('✅ 상담 소통 데이터 이미 로딩됨');
                    }
                } else {
                    console.warn('⚠️ 상담 소통 탭 요소를 찾을 수 없음');
                }
            }
            
            // 탭 전환 후 스크롤을 상단으로 이동
            setTimeout(() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 100);
        });
    });
}

/**
 * 상담 소통 탭 데이터 로딩 확인 및 재시도
 */
async function ensureCounselingDataLoaded() {
    if (!CounselingDetailState.selectedStudent) {
        console.warn('⚠️ 선택된 학생 정보가 없습니다');
        return;
    }
    
    try {
        console.log('🔍 상담 소통 데이터 로딩 상태 확인 시작');
        
        // 상담 통계 카드가 로딩 상태인지 확인
        const summaryCards = document.getElementById('compact-counseling-stats');
        const worryContainer = document.getElementById('worry-activity-container');
        
        console.log('📋 요소 존재 확인:', {
            summaryCards: !!summaryCards,
            worryContainer: !!worryContainer
        });
        
        let needsReload = false;
        
        if (summaryCards) {
            const statValues = summaryCards.querySelectorAll('.stat-value');
            console.log('📊 통계 카드 값들:', Array.from(statValues).map(val => val.textContent));
            
            const hasLoadingText = Array.from(statValues).some(val => 
                val.textContent.includes('-건') || 
                val.textContent.includes('로딩') ||
                val.textContent.trim() === '' ||
                val.textContent.includes('오류')
            );
            if (hasLoadingText) {
                needsReload = true;
                console.log('📊 상담 통계 카드에 로딩 필요한 데이터 발견');
            }
        } else {
            console.warn('⚠️ 상담 통계 카드 요소를 찾을 수 없음');
            needsReload = true;
        }
        
        if (worryContainer) {
            const hasLoadingContent = worryContainer.innerHTML.includes('분석하는 중') ||
                                    worryContainer.innerHTML.includes('loading-spinner') ||
                                    worryContainer.innerHTML.includes('error-state');
            if (hasLoadingContent) {
                needsReload = true;
                console.log('📝 고민게시판 활동에 로딩 필요한 상태 발견');
            }
        } else {
            console.warn('⚠️ 고민게시판 활동 컨테이너를 찾을 수 없음');
            needsReload = true;
        }
        
        if (needsReload) {
            console.log('🔄 상담 소통 데이터 재로딩 시작');
            
            // 병렬로 데이터 로딩
            const [counselingResult, worryResult] = await Promise.allSettled([
                loadMonthlyCounselingData(CounselingDetailState.selectedStudent),
                loadMonthlyWorryActivity(CounselingDetailState.selectedStudent)
            ]);
            
            if (counselingResult.status === 'rejected') {
                console.error('상담 데이터 로딩 실패:', counselingResult.reason);
            }
            
            if (worryResult.status === 'rejected') {
                console.error('고민게시판 활동 로딩 실패:', worryResult.reason);
            }
            
            console.log('✅ 상담 소통 데이터 재로딩 완료');
        } else {
            console.log('✅ 상담 소통 데이터 이미 로딩됨');
        }
    } catch (error) {
        console.error('상담 소통 데이터 확인 오류:', error);
        
        // 폴백으로 기본 렌더링 시도
        try {
            await renderWorryBoardActivity(CounselingDetailState.selectedStudent);
        } catch (fallbackError) {
            console.error('폴백 렌더링도 실패:', fallbackError);
        }
    }
}

/**
 * 상대 날짜 포맷 (수정된 버전 - 음수 방지)
 */
function formatRelativeDate(dateString) {
    if (!dateString) return '기록 없음';
    
    // 한국 시간대(KST) 기준으로 안전한 날짜 파싱
    let date;
    if (dateString.includes('T')) {
        // ISO 형식인 경우 그대로 파싱
        date = new Date(dateString);
    } else {
        // YYYY-MM-DD 형식인 경우 한국 시간으로 명시적 파싱
        const [year, month, day] = dateString.split('-').map(Number);
        date = new Date(year, month - 1, day); // 로컬 시간으로 생성
    }
    
    // 현재 날짜도 로컬 시간 기준으로 계산
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const diffDays = Math.floor((today - compareDate) / (1000 * 60 * 60 * 24));
    
    console.log(`날짜 비교: ${dateString} -> 차이: ${diffDays}일`); // 디버깅용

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
 * 가정통신문 생성
 */
function generateParentReport(studentId) {
    alert('가정통신문 생성 기능 준비 중입니다.');
}

/**
 * SCT 결과 보기 (학생용 결과지 표시)
 */
async function viewSCTResult(testId) {
    // 🆕 원래 사용자 정보 저장 (함수 시작에서 저장)
    const originalUser = window.AppState?.currentUser;
    
    try {
        // SCT 검사 결과 가져오기
        const sctTestRef = doc(window.db, "sct_tests", testId);
        const sctTestDoc = await getDoc(sctTestRef);

        if (!sctTestDoc.exists()) {
            alert('검사 결과를 찾을 수 없습니다.');
            return;
        }

        const testData = sctTestDoc.data();

                    // SCT 분석 결과가 있는지 확인
        if (testData.analysis) {
            console.log('교사용에서 학생용 SCT 결과 표시');
            
            // 🆕 교사용 모드 플래그 설정
            window.isTeacherViewMode = true;
            
            // 🆕 학생 정보를 AppState에 임시로 설정 (제목 표시용)
            window.AppState = window.AppState || {};
            window.AppState.currentUser = {
                ...originalUser,
                name: testData.student?.name || '학생',
                school: testData.student?.school || originalUser?.school,
                grade: testData.student?.grade || originalUser?.grade,
                class: testData.student?.class || originalUser?.class,
                number: testData.student?.number || originalUser?.number
            };
            
            // SCT 상태 설정
            window.SCTState = window.SCTState || {};
            window.SCTState.currentQuestionIndex = 0;
            window.SCTState.answers = testData.responses || {};
            window.SCTState.analysisResults = testData.analysis;

            // SCT 모듈 화면으로 전환
            const sctModuleScreen = document.getElementById('sct-module');
            const sctResultScreen = document.getElementById('sct-result');

            if (sctModuleScreen && sctResultScreen) {
                // 페이지 스크롤을 맨 위로
                window.scrollTo({ top: 0, behavior: 'auto' });
                
                // 모든 화면 숨기기
                const screens = document.querySelectorAll('.screen, .module-screen');
                screens.forEach(screen => {
                    screen.classList.add('hidden');
                    screen.style.display = 'none';
                });
                
                // SCT 모듈 화면 표시
                sctModuleScreen.classList.remove('hidden');
                sctModuleScreen.style.display = 'block';

                // SCT 모듈 내 컨텐츠 숨기기
                const sctContents = sctModuleScreen.querySelectorAll('.module-content');
                sctContents.forEach(content => {
                    content.classList.add('hidden');
                });

                // 결과 화면만 표시
                sctResultScreen.classList.remove('hidden');
                sctResultScreen.scrollTop = 0;

                // 교사용 SCT 결과 표시 - 재분석 버튼 비활성화
                const testDate = testData.date;
                if (typeof window.displayTeacherSctResults === 'function') {
                    // 🆕 학생 데이터 전달
                    const studentData = {
                        name: testData.student?.name || '학생',
                        school: testData.student?.school,
                        grade: testData.student?.grade,
                        class: testData.student?.class,
                        number: testData.student?.number
                    };
                    window.displayTeacherSctResults(testData.analysis, testDate, true, testId, studentData);
                } else if (typeof window.displaySctResults === 'function') {
                    window.displaySctResults(testData.analysis, testDate, true);
                    // 교사용 처리: 재분석 버튼 숨기기 및 성찰일기 읽기 전용으로 변경
                    setTimeout(() => {
                        const reanalyzeContainer = document.getElementById('sct-reanalyze-container');
                        if (reanalyzeContainer) {
                            reanalyzeContainer.style.display = 'none';
                            console.log('교사용 SCT - 재분석 버튼 숨김');
                        }
                        
                        // 성찰일기를 읽기 전용으로 변경
                        if (typeof window.makeReflectionReadOnlyForTeacher === 'function') {
                            window.makeReflectionReadOnlyForTeacher(testId);
                            console.log('교사용 SCT - 성찰일기 읽기 전용으로 변경');
                        }
                    }, 200);
                } else if (typeof window.prepareStudentResults === 'function') {
                    window.SCTState.analysisResults = testData.analysis;
                    window.prepareStudentResults(testData.analysis, testDate, true);
                    // 교사용 처리: 재분석 버튼 숨기기 및 성찰일기 읽기 전용으로 변경
                    setTimeout(() => {
                        const reanalyzeContainer = document.getElementById('sct-reanalyze-container');
                        if (reanalyzeContainer) {
                            reanalyzeContainer.style.display = 'none';
                            console.log('교사용 SCT - 재분석 버튼 숨김');
                        }
                        
                        // 성찰일기를 읽기 전용으로 변경
                        if (typeof window.makeReflectionReadOnlyForTeacher === 'function') {
                            window.makeReflectionReadOnlyForTeacher(testId);
                            console.log('교사용 SCT - 성찰일기 읽기 전용으로 변경');
                        }
                    }, 200);
                } else {
                    alert('SCT 결과 표시 함수를 찾을 수 없습니다.');
                }

                // 돌아가기 버튼을 교사 화면으로 돌아가도록 설정
                const backButton = document.getElementById('sct-back-btn');
                if (backButton) {
                    const newBackButton = backButton.cloneNode(true);
                    backButton.parentNode.replaceChild(newBackButton, backButton);

                    newBackButton.addEventListener('click', function() {
                        // 🆕 원래 사용자 정보 복원
                        if (originalUser) {
                            window.AppState.currentUser = originalUser;
                        }
                        
                        // 교사 대시보드의 학생관리 탭으로 돌아가기
                        window.location.hash = '#teacher-dashboard';
                        if (typeof showScreen === 'function') {
                            showScreen('teacher-dashboard');
                        }
                        
                        // 학생관리 탭이 활성화되도록 설정
                        setTimeout(() => {
                            if (window.TeacherDashboard && typeof window.TeacherDashboard.showTab === 'function') {
                                window.TeacherDashboard.showTab('students');
                            }
                        }, 100);
                    });
                }
            } else {
                alert('SCT 결과 화면을 표시할 수 없습니다.');
            }
        } else {
            alert('분석 결과가 없습니다.');
        }
    } catch (error) {
        console.error('SCT 결과 조회 오류:', error);
        alert('검사 결과를 불러오는 중 오류가 발생했습니다.');
        
        // 🆕 에러 발생 시에도 원래 사용자 정보 복원
        if (originalUser) {
            window.AppState.currentUser = originalUser;
        }
    }
}

/**
 * HTP 결과 보기 (학생용 결과지 표시)
 */
async function viewHTPResult(testId) {
    // 🆕 원래 사용자 정보 저장 (함수 시작에서 저장)
    const originalUser = window.AppState?.currentUser;
    
    try {
        // HTP 검사 결과 가져오기
        const htpTestRef = doc(window.db, "htp_tests", testId);
        const htpTestDoc = await getDoc(htpTestRef);

        if (!htpTestDoc.exists()) {
            alert('검사 결과를 찾을 수 없습니다.');
            return;
        }

        const testData = htpTestDoc.data();

        // HTP 분석 결과가 있는지 확인
        if (testData.analysis) {
            console.log('교사용에서 학생용 HTP 결과 표시');
            
            // 🆕 교사용 모드 플래그 설정
            window.isTeacherViewMode = true;
            
            // 🆕 학생 정보를 AppState에 임시로 설정 (제목 표시용)
            window.AppState = window.AppState || {};
            window.AppState.currentUser = {
                ...originalUser,
                name: testData.studentInfo?.name || '학생',
                school: testData.studentInfo?.school || originalUser?.school,
                grade: testData.studentInfo?.grade || originalUser?.grade,
                class: testData.studentInfo?.class || originalUser?.class,
                number: testData.studentInfo?.number || originalUser?.number
            };
            
            // HTP 상태 설정
            window.HtpState = window.HtpState || {};
            window.HtpState.currentStep = 'result';
            window.HtpState.drawings = testData.drawings;
            window.HtpState.answers = testData.answers;
            window.HtpState.analysisResult = testData.analysis;

            // HTP 모듈 화면으로 전환
            const htpModuleScreen = document.getElementById('htp-module');
            const htpResultScreen = document.getElementById('htp-result');

            if (htpModuleScreen && htpResultScreen) {
                // 페이지 스크롤을 맨 위로
                window.scrollTo({ top: 0, behavior: 'auto' });
                
                // 모든 화면 숨기기
                const screens = document.querySelectorAll('.screen, .module-screen');
                screens.forEach(screen => {
                    screen.classList.add('hidden');
                    screen.style.display = 'none';
                });
                
                // HTP 모듈 화면 표시
                htpModuleScreen.classList.remove('hidden');
                htpModuleScreen.style.display = 'block';

                // HTP 모듈 내 컨텐츠 숨기기
                const htpContents = htpModuleScreen.querySelectorAll('.module-content');
                htpContents.forEach(content => {
                    content.classList.add('hidden');
                });

                // 결과 화면만 표시
                htpResultScreen.classList.remove('hidden');
                htpResultScreen.scrollTop = 0;

                // 교사용 HTP 결과 표시 - 재분석 버튼 비활성화
                const htpTestDate = testData.date;
                if (typeof window.displayTeacherHtpResults === 'function') {
                    // 🆕 학생 데이터 전달
                    const studentData = {
                        name: testData.studentInfo?.name || '학생',
                        school: testData.studentInfo?.school,
                        grade: testData.studentInfo?.grade,
                        class: testData.studentInfo?.class,
                        number: testData.studentInfo?.number
                    };
                    window.displayTeacherHtpResults(testData.analysis, htpTestDate, testId, studentData);
                } else if (typeof window.displayHtpResults === 'function') {
                    window.displayHtpResults(testData.analysis, htpTestDate);
                    // 재분석 버튼 숨기기
                    setTimeout(() => {
                        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
                        if (reanalyzeBtn) {
                            reanalyzeBtn.style.display = 'none';
                            console.log('교사용 HTP - 재분석 버튼 숨김');
                        }
                    }, 200);
                } else if (typeof window.displayStudentResults === 'function') {
                    const studentName = testData.studentInfo?.name || '학생';
                    const studentInfo = testData.studentInfo ? 
                        `${testData.studentInfo.grade}학년 ${testData.studentInfo.class}반 ${testData.studentInfo.number}번` : '';
                    window.displayStudentResults(testData.analysis, studentName, studentInfo, htpTestDate);
                    // 재분석 버튼 숨기기
                    setTimeout(() => {
                        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
                        if (reanalyzeBtn) {
                            reanalyzeBtn.style.display = 'none';
                            console.log('교사용 HTP - 재분석 버튼 숨김');
                        }
                    }, 200);
                } else {
                    alert('HTP 결과 표시 함수를 찾을 수 없습니다.');
                }

                // 돌아가기 버튼을 교사 화면으로 돌아가도록 설정
                const backButton = document.getElementById('htp-back-btn');
                if (backButton) {
                    const newBackButton = backButton.cloneNode(true);
                    backButton.parentNode.replaceChild(newBackButton, backButton);

                    newBackButton.addEventListener('click', function() {
                        // 🆕 원래 사용자 정보 복원
                        if (originalUser) {
                            window.AppState.currentUser = originalUser;
                        }
                        
                        // 교사 대시보드의 학생관리 탭으로 돌아가기
                        window.location.hash = '#teacher-dashboard';
                        if (typeof showScreen === 'function') {
                            showScreen('teacher-dashboard');
                        }
                        
                        // 학생관리 탭이 활성화되도록 설정
                        setTimeout(() => {
                            if (window.TeacherDashboard && typeof window.TeacherDashboard.showTab === 'function') {
                                window.TeacherDashboard.showTab('students');
                            }
                        }, 100);
                    });
                }
            } else {
                alert('HTP 결과 화면을 표시할 수 없습니다.');
            }
        } else {
            alert('분석 결과가 없습니다.');
        }
    } catch (error) {
        console.error('HTP 결과 조회 오류:', error);
        alert('검사 결과를 불러오는 중 오류가 발생했습니다.');
        
        // 🆕 에러 발생 시에도 원래 사용자 정보 복원
        if (originalUser) {
            window.AppState.currentUser = originalUser;
        }
    }
}

/**
 * 아바타 아이콘 가져오기
 */
function getAvatarIcon(avatar) {
    const avatarIcons = {
        // 기존 캐릭터
        'explorer': '🧭',
        'scientist': '🔬',
        'artist': '🎨',
        'astronaut': '🚀',
        
        // 직업 캐릭터
        'doctor': '👩‍⚕️',
        'chef': '👨‍🍳',
        'teacher': '👨‍🏫',
        'police': '👮‍♂️',
        
        // 취미 캐릭터
        'musician': '🎵',
        'athlete': '🏃‍♂️',
        'bear': '🐻',
        'gamer': '🎮',
        
        // 판타지 캐릭터
        'wizard': '🧙‍♂️',
        'ninja': '🥷',
        
        // 동물 캐릭터
        'cat': '🐱',
        'dog': '🐶'
    };
    return avatarIcons[avatar] || '👤';
}

/**
 * 상태 아이콘 가져오기
 */
function getStatusIcon(status) {
    const statusIcons = {
        'active': '✅',
        'attention': '⚠️',
        'inactive': '😴'
    };
    return statusIcons[status] || '❓';
}



/**
 * 감정 일기장 월 변경
 */
function changeEmotionDiaryMonth(containerId, selectedMonth) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.dataset.selectedMonth = selectedMonth;

    // 학생 감정 데이터 다시 로드하여 렌더링
    const student = StudentManagement.selectedStudent;
    if (student) {
        getStudentEmotionHistory(student).then(emotions => {
            renderMonthlyEmotionDiary(emotions, container);
        });
    }
}

/**
 * 감정 기록 삭제
 */
async function deleteEmotionRecord(emotionId) {
    if (!confirm('이 감정 기록을 삭제하시겠습니까?')) {
        return;
    }

    try {
        await deleteDoc(doc(window.db, "emotions", emotionId));
        alert('감정 기록이 삭제되었습니다.');

        // 일기장 다시 렌더링
        const container = document.getElementById('emotion-diary-container');
        const student = StudentManagement.selectedStudent;
        if (container && student) {
            getStudentEmotionHistory(student).then(emotions => {
                renderMonthlyEmotionDiary(emotions, container);
            });
        }

    } catch (error) {
        console.error('감정 기록 삭제 오류:', error);
        alert('감정 기록 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 분석 재시도 함수
 */
function retryAnalysis() {
    const student = StudentManagement.selectedStudent;
    const analysisContainer = document.getElementById('emotion-analysis-container');
    if (student && analysisContainer) {
        getStudentEmotionHistory(student).then(emotions => {
            renderTeacherEmotionAnalysis(emotions, analysisContainer, student);
        });
    }
}

/**
 * 고민게시판 분석 재시도
 */
function retryWorryAnalysis() {
    const student = StudentManagement.selectedStudent;
    if (student) {
        renderWorryBoardActivity(student);
    }
}

/**
 * 교우관계 검사 결과 보기 (교사용 - 전체 화면으로 학생용 보고서 표시)
 */
async function viewRelationshipResultTeacher(testId) {
    console.log('교우관계 검사 결과 조회:', testId);
    
    // 현재 선택된 학생 정보 가져오기
    const currentStudent = StudentManagement.selectedStudent;
    if (!currentStudent) {
        alert('학생 정보를 찾을 수 없습니다.');
        return;
    }
    
    try {
        showLoading('교우관계 보고서를 불러오는 중...');
        
        // 파이어베이스에서 교우관계 검사 데이터 조회
        const relationshipData = await getRelationshipTestData(testId);
        
        if (!relationshipData) {
            alert('교우관계 검사 데이터를 찾을 수 없습니다.');
            return;
        }
        
        // 원래 사용자 정보 저장 (교사)
        const originalUser = { 
            ...window.AppState.currentUser,
            userType: 'teacher' // 교사임을 표시
        };
        
        // 임시로 학생 정보로 AppState 설정 (교사가 학생 결과를 보고 있음을 표시)
        window.AppState.currentUser = {
            name: currentStudent.name,
            studentNumber: currentStudent.number,
            number: currentStudent.number,
            school: currentStudent.school,
            grade: currentStudent.grade,
            class: currentStudent.class,
            isTeacherViewingStudent: true // 교사가 학생 결과를 보고 있음을 표시
        };
        
        // RelationshipModule.lastResult 임시 설정
        const originalLastResult = window.RelationshipModule ? window.RelationshipModule.lastResult : null;
        
        if (window.RelationshipModule) {
            // RelationshipModule.currentUser도 교사 모드로 설정
            window.RelationshipModule.currentUser = {
                name: currentStudent.name,
                studentNumber: currentStudent.number,
                number: currentStudent.number,
                school: currentStudent.school,
                grade: currentStudent.grade,
                class: currentStudent.class,
                isTeacherViewingStudent: true // 교사가 학생 결과를 보고 있음을 표시
            };
            
            // 성격돋보기 결과 별도 조회 (교사용)
            let personalityResult = null;
            try {
                const personalityRef = window.collection(window.db, "personalityResults");
                const personalityQuery = window.query(
                    personalityRef,
                    window.where("studentNumber", "==", currentStudent.number),
                    window.where("school", "==", currentStudent.school),
                    window.where("grade", "==", currentStudent.grade),
                    window.where("class", "==", currentStudent.class)
                );
                const personalitySnapshot = await window.getDocs(personalityQuery);
                
                if (!personalitySnapshot.empty) {
                    // 가장 최신 성격돋보기 결과 사용
                    const personalityDocs = [];
                    personalitySnapshot.forEach(doc => {
                        personalityDocs.push({ id: doc.id, ...doc.data() });
                    });
                    personalityDocs.sort((a, b) => {
                        const dateA = new Date(a.timestamp || a.createdAt || a.completedAt);
                        const dateB = new Date(b.timestamp || b.createdAt || b.completedAt);
                        return dateB - dateA;
                    });
                    personalityResult = personalityDocs[0];
                    console.log('✅ 교사용 성격돋보기 데이터 조회 성공:', personalityResult);
                    // RelationshipModule.personalityResult에도 설정
                    window.RelationshipModule.personalityResult = personalityResult;
                } else {
                    console.log('📝 성격돋보기 결과 없음');
                    window.RelationshipModule.personalityResult = null;
                }
            } catch (error) {
                console.error('❌ 성격돋보기 데이터 조회 오류:', error);
                window.RelationshipModule.personalityResult = null;
            }
            
            // 검사 날짜 정보 추출 및 포맷팅
            const testDate = relationshipData.testDate || relationshipData.timestamp || relationshipData.createdAt;
            let validDate = null;
            
            console.log('🔍 교사 대시보드 날짜 데이터 확인:', {
                'relationshipData.testDate': relationshipData.testDate,
                'relationshipData.timestamp': relationshipData.timestamp, 
                'relationshipData.createdAt': relationshipData.createdAt,
                'testDate (선택됨)': testDate,
                'testDate 타입': typeof testDate
            });
            
            if (testDate) {
                try {
                    let date;
                    
                    // Firebase Timestamp 객체인 경우
                    if (testDate.toDate && typeof testDate.toDate === 'function') {
                        date = testDate.toDate();
                        console.log('🔍 Firebase Timestamp 변환:', date);
                    } 
                    // 문자열이나 숫자인 경우
                    else {
                        date = new Date(testDate);
                        console.log('🔍 일반 Date 생성:', date);
                    }
                    
                    if (!isNaN(date.getTime())) {
                        validDate = date;
                        console.log('✅ 유효한 날짜 설정:', validDate);
                    } else {
                        console.warn('⚠️ 유효하지 않은 날짜, 현재 날짜 사용');
                        validDate = new Date();
                    }
                } catch (error) {
                    console.error('❌ 검사일 변환 오류:', error);
                    validDate = new Date();
                }
            } else {
                console.warn('⚠️ 날짜 데이터 없음, 현재 날짜 사용');
                validDate = new Date();
            }
            
            window.RelationshipModule.lastResult = {
                choices: relationshipData.choices || relationshipData.selectedFriends || {},
                personalityResult: personalityResult || relationshipData.personalityResult || null, // 별도 조회한 성격돋보기 결과 우선 사용
                testDate: validDate, // 검증된 Date 객체 설정
                relationshipStyle: relationshipData.relationshipStyle || relationshipData.analysis?.relationshipStyle, // 관계 스타일 추가
                analysis: relationshipData.analysis, // 분석 결과 추가
                friendRecommendations: relationshipData.friendRecommendations || null, // 저장된 친구 추천 데이터 추가
                personalityLinked: relationshipData.personalityLinked || !!personalityResult, // 성격돋보기 연결 상태
                studentInfo: {
                    name: currentStudent.name,
                    number: currentStudent.number,
                    school: currentStudent.school,
                    grade: currentStudent.grade,
                    class: currentStudent.class
                }
            };
            
            console.log('✅ RelationshipModule.lastResult 설정 완료:', window.RelationshipModule.lastResult);
            console.log('🔍 choices 데이터 상세:', {
                'relationshipData.choices': relationshipData.choices,
                'relationshipData.selectedFriends': relationshipData.selectedFriends,
                '최종 choices': window.RelationshipModule.lastResult.choices,
                'choices 키 개수': Object.keys(window.RelationshipModule.lastResult.choices).length
            });
        }
        
        // 교우관계 모듈 화면으로 전환 (SCT 방식과 동일)
        const relationshipModuleScreen = document.getElementById('relationship-module');
        const relationshipResultScreen = document.getElementById('relationship-result');
        
        if (relationshipModuleScreen && relationshipResultScreen) {
            // 모든 화면 숨기기
            document.querySelectorAll('.screen').forEach(screen => {
                screen.classList.add('hidden');
            });
            
            // 교우관계 모듈 화면 표시
            relationshipModuleScreen.classList.remove('hidden');
            relationshipModuleScreen.style.display = 'block';
            
            // 교우관계 모듈 내 컨텐츠 숨기기
            const relationshipContents = relationshipModuleScreen.querySelectorAll('.module-content');
            relationshipContents.forEach(content => {
                content.classList.add('hidden');
            });
            
            // 결과 화면만 표시 (바로 결과 화면으로)
            relationshipResultScreen.classList.remove('hidden');
            relationshipResultScreen.style.display = 'block';
            relationshipResultScreen.style.visibility = 'visible';
            relationshipResultScreen.scrollTop = 0;
            
            // 학생용 교우관계 결과 표시
            setTimeout(async () => {
                if (window.showRelationshipResult && typeof window.showRelationshipResult === 'function') {
                    await window.showRelationshipResult();
                    
                    // 교사용 돌아가기 버튼 추가 (SCT 방식과 동일)
                    // 교사 대시보드에서만 실행되도록 조건 추가
                    setTimeout(() => {
                        // 현재 화면이 교사 대시보드인지 확인
                        const isTeacherDashboard = window.AppState && 
                                                 window.AppState.currentScreen && 
                                                 (window.AppState.currentScreen.includes('teacher') || 
                                                  window.AppState.currentUser.isTeacherViewingStudent);
                        
                        if (isTeacherDashboard && originalUser && originalUser.userType === 'teacher') {
                            console.log('🎓 교사 대시보드에서 교사용 버튼 생성');
                            createRelationshipTeacherViewButton(originalUser);
                        } else {
                            console.log('🎓 학생 대시보드 - 교사용 버튼 생성 건너뛰기');
                        }
                    }, 500);
                } else {
                    alert('교우관계 결과 표시 함수를 찾을 수 없습니다.');
                    // 원래 사용자 정보 복원
                    window.AppState.currentUser = originalUser;
                    if (window.RelationshipModule) {
                        window.RelationshipModule.lastResult = originalLastResult;
                    }
                }
            }, 100);
        } else {
            alert('교우관계 결과 화면을 찾을 수 없습니다.');
        }
        
    } catch (error) {
        console.error('교우관계 보고서 조회 오류:', error);
        alert('교우관계 보고서를 불러오는 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

/**
 * 교우관계 교사용 돌아가기 버튼 생성 (SCT 방식과 동일)
 */
function createRelationshipTeacherViewButton(originalUser) {
    // 현재 실행 컨텍스트 확인 - 학생 대시보드에서 실행되면 중단
    const currentUser = window.AppState && window.AppState.currentUser;
    const isStudentContext = !originalUser || 
                            originalUser.userType !== 'teacher' ||
                            (currentUser && !currentUser.isTeacherViewingStudent && 
                             !window.AppState.currentScreen.includes('teacher'));
    
    if (isStudentContext) {
        console.log('🎓 학생 컨텍스트에서 호출됨 - 교사용 버튼 생성 중단');
        return;
    }
    
    const resultContainer = document.getElementById('relationship-result');
    if (!resultContainer) {
        console.warn('⚠️ relationship-result 컨테이너를 찾을 수 없음');
        return;
    }
    
    // 기존의 모든 돌아가기 버튼들 제거
    const existingActions = resultContainer.querySelector('.relationship-result-actions');
    if (existingActions) {
        existingActions.remove();
    }
    
    // 교사 모드에서만 기존 "대시보드로 돌아가기" 버튼들 숨기기
    if (originalUser && originalUser.userType === 'teacher') {
        const existingBackButtons = resultContainer.querySelectorAll('button');
        existingBackButtons.forEach(button => {
            if (button.textContent.includes('대시보드로 돌아가기') || 
                button.textContent.includes('첫 화면으로') ||
                button.id === 'relationship-result-back') {
                console.log('교사 모드 - 기존 돌아가기 버튼 숨김:', button.textContent);
                button.style.display = 'none'; // 제거하지 않고 숨김
            }
        });
        
        // result-actions 클래스를 가진 기존 액션 영역도 숨기기
        const existingResultActions = resultContainer.querySelector('.result-actions');
        if (existingResultActions) {
            console.log('교사 모드 - 기존 result-actions 영역 숨김');
            existingResultActions.style.display = 'none'; // 제거하지 않고 숨김
        }
    }
    
    // 교사 모드에서만 교사용 돌아가기 버튼 추가
    if (originalUser && originalUser.userType === 'teacher') {
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'relationship-result-actions';
        buttonContainer.innerHTML = `
            <div class="action-buttons">
                <button id="relationship-back-to-teacher-btn" class="btn btn-secondary">
                    <i class='bx bx-arrow-back'></i> 교사 대시보드로 돌아가기
                </button>
            </div>
            <style>
                .relationship-result-actions {
                    margin-top: 30px;
                    padding: 20px;
                    text-align: center;
                    border-top: 2px solid #e0e7ff;
                    background: #f8faff;
                }
                .action-buttons {
                    display: flex;
                    justify-content: center;
                    gap: 15px;
                }
            </style>
        `;
        
        resultContainer.appendChild(buttonContainer);
        
        // 교사 화면 돌아가기 버튼 이벤트 (SCT와 동일한 로직)
        const backBtn = document.getElementById('relationship-back-to-teacher-btn');
        if (backBtn) {
            backBtn.addEventListener('click', function() {
                handleRelationshipTeacherReturn(originalUser);
            });
        }
        
        console.log('✅ 교사 모드 - 교사용 돌아가기 버튼 추가 완료');
    } else {
        console.log('✅ 학생 모드 - 기존 돌아가기 버튼 유지');
    }
    
    // 교사용에서만 성격돋보기 검사하기 버튼 비활성화 및 안내 메시지
    // 교사가 학생 상세보기에서 온 경우에만 적용
    if (originalUser && originalUser.userType === 'teacher') {
        
        // 기존 성격돋보기 검사하기 버튼 (결과 내부의)
        const personalityTestBtn = document.getElementById('go-to-personality-test');
        if (personalityTestBtn) {
            console.log('✅ 교사 모드 - 성격돋보기 검사하기 버튼을 교사용으로 수정');
            
            // 버튼 비활성화
            personalityTestBtn.disabled = true;
            personalityTestBtn.style.opacity = '0.6';
            personalityTestBtn.style.cursor = 'not-allowed';
            
            // 기존 이벤트 제거
            const newBtn = personalityTestBtn.cloneNode(true);
            personalityTestBtn.parentNode.replaceChild(newBtn, personalityTestBtn);
            
            // 교사용 안내 메시지 이벤트 추가
            newBtn.addEventListener('click', function() {
                alert('📚 교사용 안내\n\n성격돋보기 검사는 학생이 직접 해야 합니다.\n학생에게 성격돋보기 검사를 하도록 안내해주세요.\n\n💡 학생 대시보드 → 성격돋보기 검사');
            });
            
            // 버튼 텍스트도 수정
            newBtn.innerHTML = '🔍 학생에게 성격돋보기 검사 안내하기';
            
            console.log('✅ 성격돋보기 버튼 교사용 안내로 수정 완료');
        }
    } else {
        console.log('✅ 학생 모드 - 성격돋보기 버튼 원래 기능 유지');
    }
    
    console.log('✅ 교우관계 교사 화면 돌아가기 버튼 생성 완료');
}

/**
 * 교우관계 교사용 돌아가기 처리 (SCT와 동일)
 */
function handleRelationshipTeacherReturn(originalUser) {
    console.log('🎓 교우관계 교사 화면으로 돌아가기 처리');
    
    // 원래 사용자 정보 복원
    if (originalUser) {
        window.AppState.currentUser = originalUser;
    }
    
    // SCT와 동일한 방식으로 처리
    window.AppState.currentTestId = null;
    showScreen('teacher-dashboard');
    
    // 학생 관리 탭 활성화 (SCT와 동일)
    setTimeout(() => {
        const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
        if (studentManagementTab) {
            studentManagementTab.click();
            console.log('학생 관리 탭 활성화');
        }
    }, 100);
}

/**
 * 교우관계 결과 화면을 교사용으로 수정 (더 이상 사용하지 않음)
 */
function modifyRelationshipResultForTeacher(originalUser) {
    console.log('교우관계 결과 화면을 교사용으로 수정');
    
    try {
        // 특정 ID를 가진 버튼 찾기 (relationship-result-back)
        const specificBackButton = document.getElementById('relationship-result-back');
        if (specificBackButton) {
            console.log('✅ relationship-result-back 버튼 찾음');
            
            // 버튼 텍스트 변경
            specificBackButton.innerHTML = '<i class="bx bx-arrow-back"></i> 교사용 대시보드로 돌아가기';
            
            // 기존 이벤트 리스너 제거
            const newButton = specificBackButton.cloneNode(true);
            specificBackButton.parentNode.replaceChild(newButton, specificBackButton);
            
            // 새로운 이벤트 리스너 추가
            newButton.addEventListener('click', () => {
                console.log('교사용 대시보드로 돌아가기 클릭 (relationship-result-back)');
                
                // 원래 사용자 정보 복원
                window.AppState.currentUser = originalUser;
                
                // SCT와 동일한 방식으로 교사 대시보드로 돌아가기
                window.AppState.currentTestId = null;
                showScreen('teacher-dashboard');
                
                // 학생 관리 탭 활성화 (SCT와 동일)
                setTimeout(() => {
                    const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                    if (studentManagementTab) {
                        studentManagementTab.click();
                        console.log('학생 관리 탭 활성화');
                    }
                }, 100);
            });
            
            console.log('✅ relationship-result-back 버튼 교사용으로 수정 완료');
        }
        
        // 일반적인 "대시보드로 돌아가기" 또는 "첫 화면으로" 버튼들도 수정
        const backButtons = document.querySelectorAll('button');
        backButtons.forEach(button => {
            if ((button.textContent.includes('대시보드로 돌아가기') || 
                 button.textContent.includes('첫 화면으로')) &&
                button.id !== 'relationship-result-back') {
                
                console.log('✅ 일반 돌아가기 버튼 찾음:', button.textContent);
                
                // 버튼 텍스트 변경
                button.innerHTML = '<i class="bx bx-arrow-back"></i> 교사용 대시보드로 돌아가기';
                
                // 기존 이벤트 리스너 제거
                const newButton = button.cloneNode(true);
                button.parentNode.replaceChild(newButton, button);
                
                // 새로운 이벤트 리스너 추가
                newButton.addEventListener('click', () => {
                    console.log('교사용 대시보드로 돌아가기 클릭 (일반 버튼)');
                    
                    // 원래 사용자 정보 복원
                    window.AppState.currentUser = originalUser;
                    
                    // SCT와 동일한 방식으로 교사 대시보드로 돌아가기
                    window.AppState.currentTestId = null;
                    showScreen('teacher-dashboard');
                    
                    // 학생 관리 탭 활성화 (SCT와 동일)
                    setTimeout(() => {
                        const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                        if (studentManagementTab) {
                            studentManagementTab.click();
                            console.log('학생 관리 탭 활성화');
                        }
                    }, 100);
                });
                
                console.log('✅ 일반 돌아가기 버튼 교사용으로 수정 완료');
            }
        });
        
        // onclick 속성으로 설정된 버튼들도 수정
        const onclickButtons = document.querySelectorAll('[onclick*="goBackToDashboard"]');
        onclickButtons.forEach(button => {
            console.log('✅ onclick 돌아가기 버튼 찾음');
            
            button.removeAttribute('onclick');
            button.innerHTML = '<i class="bx bx-arrow-back"></i> 교사용 대시보드로 돌아가기';
            button.addEventListener('click', () => {
                console.log('교사용 대시보드로 돌아가기 클릭 (onclick 수정)');
                
                // 원래 사용자 정보 복원
                window.AppState.currentUser = originalUser;
                
                // SCT와 동일한 방식으로 교사 대시보드로 돌아가기
                window.AppState.currentTestId = null;
                showScreen('teacher-dashboard');
                
                // 학생 관리 탭 활성화 (SCT와 동일)
                setTimeout(() => {
                    const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                    if (studentManagementTab) {
                        studentManagementTab.click();
                        console.log('학생 관리 탭 활성화');
                    }
                }, 100);
            });
        });
        
    } catch (error) {
        console.error('교우관계 결과 화면 교사용 수정 오류:', error);
    }
}

/**
 * 성격돋보기 교사용 돌아가기 버튼 생성 (SCT 방식과 동일)
 */
function createPersonalityTeacherViewButton(originalUser) {
    const resultContainer = document.getElementById('personality-result');
    if (!resultContainer) {
        console.warn('⚠️ personality-result 컨테이너를 찾을 수 없음');
        return;
    }
    
    // 기존의 모든 돌아가기 버튼들과 액션 영역 제거
    const existingActions = resultContainer.querySelector('.personality-result-actions');
    if (existingActions) {
        existingActions.remove();
    }
    
    // 기존 "학생 대시보드로 돌아가기" 버튼들 숨기기 (제거하지 않고 숨김)
    const existingBackButtons = resultContainer.querySelectorAll('button');
    existingBackButtons.forEach(button => {
        if (button.textContent.includes('학생 대시보드로 돌아가기') || 
            button.onclick && button.onclick.toString().includes('validateAndReturnToDashboardFromPersonality')) {
            console.log('기존 성격돋보기 돌아가기 버튼 숨김:', button.textContent);
            button.style.display = 'none'; // 제거하지 않고 숨김
        }
    });
    
    // result-actions 클래스를 가진 기존 액션 영역도 숨기기 (제거하지 않고 숨김)
    const existingResultActions = resultContainer.querySelector('.result-actions');
    if (existingResultActions) {
        console.log('기존 성격돋보기 result-actions 영역 숨김');
        existingResultActions.style.display = 'none'; // 제거하지 않고 숨김
    }
    
    // SCT와 동일한 스타일로 새로운 교사용 버튼 생성
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'personality-result-actions';
    buttonContainer.innerHTML = `
        <div class="action-buttons">
            <button id="personality-back-to-teacher-btn" class="btn btn-secondary">
                <i class='bx bx-arrow-back'></i> 교사 대시보드로 돌아가기
            </button>
        </div>
        <style>
            .personality-result-actions {
                margin-top: 30px;
                padding: 20px;
                text-align: center;
                border-top: 2px solid #e0e7ff;
                background: #f8faff;
            }
            .action-buttons {
                display: flex;
                justify-content: center;
                gap: 15px;
            }
        </style>
    `;
    
    resultContainer.appendChild(buttonContainer);
    
    // 교사 화면 돌아가기 버튼 이벤트 (SCT와 동일한 로직)
    const backBtn = document.getElementById('personality-back-to-teacher-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            handlePersonalityTeacherReturn(originalUser);
        });
    }
    
    console.log('✅ 성격돋보기 교사 화면 돌아가기 버튼 생성 완료');
}

/**
 * 성격돋보기 교사용 돌아가기 처리 (SCT와 동일)
 */
function handlePersonalityTeacherReturn(originalUser) {
    console.log('🎓 성격돋보기 교사 화면으로 돌아가기 처리');
    
    // 원래 사용자 정보 복원
    if (originalUser) {
        window.AppState.currentUser = originalUser;
    }
    
    // SCT와 동일한 방식으로 처리
    window.AppState.currentTestId = null;
    showScreen('teacher-dashboard');
    
    // 학생 관리 탭 활성화 (SCT와 동일)
    setTimeout(() => {
        const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
        if (studentManagementTab) {
            studentManagementTab.click();
            console.log('학생 관리 탭 활성화');
        }
    }, 100);
}

/**
 * 파이어베이스에서 교우관계 검사 데이터 조회
 */
async function getRelationshipTestData(testId) {
    try {
        const docRef = doc(window.db, "relationshipResults", testId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            };
        } else {
            console.log('교우관계 검사 데이터를 찾을 수 없음:', testId);
            return null;
        }
    } catch (error) {
        console.error('교우관계 검사 데이터 조회 오류:', error);
        return null;
    }
}

/**
 * 더 이상 사용하지 않는 함수 (전체 화면 방식으로 변경됨)
 */
async function showStudentRelationshipReportModal_DEPRECATED(relationshipData, student) {
    console.log('학생용 교우관계 보고서 표시 (교사용):', relationshipData);
    
    // 기존 모달이 있다면 제거
    const existingModal = document.getElementById('student-relationship-report-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // 학생용 보고서 데이터로 RelationshipModule.lastResult 임시 설정
    const originalLastResult = window.RelationshipModule ? window.RelationshipModule.lastResult : null;
    
    if (window.RelationshipModule) {
        window.RelationshipModule.lastResult = {
            choices: relationshipData.selectedFriends || {},
            personalityResult: relationshipData.personalityResult || null,
            studentInfo: {
                name: student.name,
                number: student.number,
                school: student.school,
                grade: student.grade,
                class: student.class
            }
        };
    }
    
    // 기존 학생용 보고서 HTML 생성 함수 사용
    let reportHTML = '';
    if (window.generateResultHTML && typeof window.generateResultHTML === 'function') {
        reportHTML = window.generateResultHTML();
        
        // 교사용으로 하단 버튼 수정
        reportHTML = reportHTML.replace(
            /🏠 대시보드로 돌아가기/g,
            '🏠 교사용 대시보드로 돌아가기'
        );
        
        // 버튼 클릭 이벤트도 교사용으로 수정
        reportHTML = reportHTML.replace(
            /onclick="goBackToDashboard\(\)"/g,
            'onclick="closeStudentRelationshipReportModal()"'
        );
        
    } else {
        // 대안: 간단한 보고서 생성
        reportHTML = await generateStudentRelationshipReportForTeacher(relationshipData, student);
    }
    
    // 원래 lastResult 복원
    if (window.RelationshipModule) {
        window.RelationshipModule.lastResult = originalLastResult;
    }
    
    // 모달에 표시
    showStudentReportInModal(reportHTML, student);
}

/**
 * 교사용 학생 교우관계 보고서 HTML 생성 (대안용)
 */
async function generateStudentRelationshipReportForTeacher(relationshipData, student) {
    console.log('교사용 학생 교우관계 보고서 HTML 생성 (대안):', relationshipData);
    
    // 간단한 보고서 HTML (기존 generateResultHTML 함수를 사용할 수 없을 때의 대안)
    return `
        <div class="error-message" style="text-align: center; padding: 40px;">
            <h3>⚠️ 보고서 생성 오류</h3>
            <p>학생용 교우관계 보고서를 불러올 수 없습니다.</p>
            <p>relationship-module.js의 generateResultHTML 함수를 확인해주세요.</p>
            <button class="btn btn-secondary" onclick="closeStudentRelationshipReportModal()">
                교사용 대시보드로 돌아가기
            </button>
        </div>
    `;
}

/**
 * 보고서 HTML을 모달에 표시
 */
function showStudentReportInModal(reportHTML, student) {
    // 모달 래퍼 HTML - 기존 relationship-module의 스타일을 그대로 사용
    const modalHTML = `
        <div id="student-relationship-report-modal" class="modal-overlay" onclick="closeStudentRelationshipReportModal(event)">
            <div class="modal-content relationship-report-modal large" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h2>🗺️ ${student.name} 학생 교우관계 보고서</h2>
                    <button class="modal-close-btn" onclick="closeStudentRelationshipReportModal()">
                        <i class='bx bx-x'></i>
                    </button>
                </div>
                <div class="modal-body" style="padding: 0; overflow-y: auto; max-height: 70vh;">
                    ${reportHTML}
                </div>
            </div>
        </div>
    `;
    
    // 모달을 body에 추가
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // 모달 표시
    const modal = document.getElementById('student-relationship-report-modal');
    modal.style.display = 'flex';
    
    // 애니메이션을 위한 약간의 지연
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
    
    // ESC 키로 닫기
    document.addEventListener('keydown', function escKeyHandler(e) {
        if (e.key === 'Escape') {
            closeStudentRelationshipReportModal();
            document.removeEventListener('keydown', escKeyHandler);
        }
    });
}

/**
 * 학생용 교우관계 보고서 모달 닫기
 */
function closeStudentRelationshipReportModal(event) {
    if (event && event.target !== event.currentTarget) {
        return;
    }
    
    const modal = document.getElementById('student-relationship-report-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

/**
 * 교우관계 보고서 인쇄
 */
function printRelationshipReport() {
    window.print();
}

/**
 * 검사 기록 삭제 함수
 */
async function deleteTestRecord(testId, testType, studentName) {
    const testTypeName = testType === 'sct' ? 'SCT' : 
                        testType === 'htp' ? 'HTP' : 
                        testType === 'personality' ? '성격돋보기' :
                        testType === 'relationship' ? '교우관계지도' : '검사';

    if (!confirm(`${studentName} 학생의 ${testTypeName} 검사 기록을 삭제하시겠습니까?\n\n※ 삭제된 검사 기록, AI 분석 결과, 종합 보고서는 복구할 수 없습니다.`)) {
        return;
    }

    try {
        // 로딩 표시
        showLoading('검사 기록을 삭제하는 중...');

        // 1. 검사 기록 삭제 (Firebase에서 삭제)
        const collection = testType === 'sct' ? 'sct_tests' : 
                          testType === 'htp' ? 'htp_tests' : 
                          testType === 'personality' ? 'personalityResults' :
                          testType === 'relationship' ? 'relationshipResults' : 'unknown';
        await deleteDoc(doc(window.db, collection, testId));
        console.log(`${testTypeName} 검사 기록 삭제 완료: ${testId}`);

        // 2. AI 분석 결과도 삭제 (Firebase에서 삭제)
        if (window.deleteAIAnalysisResult) {
            await window.deleteAIAnalysisResult(testId, testType);
            console.log(`${testTypeName} AI 분석 결과 삭제 완료: ${testId}`);
        }

        // 3. 종합 보고서도 삭제 (SCT나 HTP 중 하나가 없으면 종합분석 무의미)
        const student = StudentManagement.selectedStudent;
        if (student) {
            console.log(`🗑️ ${studentName} 학생의 종합분석 보고서 삭제 시작 (개별 검사 기록 삭제에 따른)`);
            
            // 🔧 새로운 방식의 종합분석 보고서 삭제 함수 사용
            if (window.deleteSingleStudentComprehensiveReport) {
                const comprehensiveDeleteResult = await window.deleteSingleStudentComprehensiveReport(student);
                console.log(`🗑️ 종합분석 보고서 삭제 결과: ${comprehensiveDeleteResult}`);
            } else if (window.deleteComprehensiveReport) {
                // 대안: 기존 함수 사용
                await window.deleteComprehensiveReport(student.number, student);
                console.log(`학생 ${student.number} 종합 보고서 삭제 완료 (기존 방식)`);
            } else {
                console.warn(`⚠️ 종합분석 보고서 삭제 함수를 찾을 수 없음`);
            }
        }

        // 4. 캐시에서도 삭제 (메모리 정리)
        if (window.TestsState && window.TestsState.aiResults) {
            delete window.TestsState.aiResults[`${testId}_${testType}`];
            if (student) {
                delete window.TestsState.aiResults[`${student.number}_comprehensive`];
            }
        }
        
        // 5. OverviewModule 캐시에서도 삭제 (추가)
        if (window.OverviewModule?.state?.aiResults && student) {
            delete window.OverviewModule.state.aiResults[`${testId}_${testType}`];
            delete window.OverviewModule.state.aiResults[`${student.number}_comprehensive`];
            delete window.OverviewModule.state.aiResults[`comprehensive_${student.number}`];
            
            // 학교별 키 패턴도 삭제
            if (student.school) {
                const sanitizedSchool = student.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
                delete window.OverviewModule.state.aiResults[`comprehensive_${sanitizedSchool}_${student.grade}_${student.class}_${student.number}`];
            }
            
            console.log(`🗑️ OverviewModule 캐시에서도 관련 데이터 삭제 완료`);
        }

        // 성공 메시지
        alert(`${testTypeName} 검사 기록과 관련 데이터가 모두 삭제되었습니다.`);

        // 검사 기록 삭제 후 개별 검사 기록 탭 유지
        // 학생 상세 화면 새로고침
        if (student) {
            await showStudentDetail(student);
            
            // 삭제 후 개별 검사 기록 탭으로 돌아가기
            setTimeout(() => {
                // 🔧 수정: 학생 상세 화면의 탭만 선택하도록 더 구체적인 선택자 사용
                const testsTabButton = document.querySelector('.student-detail-tabs .detail-tab[data-tab="tests"]');
                if (testsTabButton) {
                    // 모든 학생 상세 탭 비활성화
                    document.querySelectorAll('.student-detail-tabs .detail-tab').forEach(tab => tab.classList.remove('active'));
                    document.querySelectorAll('.student-detail-content .tab-pane').forEach(pane => pane.classList.remove('active'));
                    
                    // 개별 검사 기록 탭 활성화
                    testsTabButton.classList.add('active');
                    const testsPane = document.getElementById('tests-tab');
                    if (testsPane) {
                        testsPane.classList.add('active');
                    }
                } else {
                    // 대안: 클래스명으로 찾기
                    const alternativeTestsTab = document.querySelector('.detail-tab[data-tab="tests"]');
                    if (alternativeTestsTab && !alternativeTestsTab.closest('.teacher-tabs')) {
                        // 메인 대시보드 탭이 아닌 경우에만 활성화
                        document.querySelectorAll('.detail-tab').forEach(tab => tab.classList.remove('active'));
                        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
                        
                        alternativeTestsTab.classList.add('active');
                        const testsPane = document.getElementById('tests-tab');
                        if (testsPane) {
                            testsPane.classList.add('active');
                        }
                    }
                }
            }, 150);
        }

    } catch (error) {
        console.error(`${testTypeName} 검사 기록 삭제 오류:`, error);
        alert(`검사 기록 삭제 중 오류가 발생했습니다.\n${error.message}`);
    } finally {
        hideLoading();
    }
}

/**
 * 학생 목록으로 돌아가기 함수
 * 탭 상태를 올바르게 설정하여 검사 결과 탭이 파란색으로 남아있는 문제 해결
 */
function goBackToStudentList() {
    // 교사 대시보드의 현재 탭을 'students'로 설정
    if (window.TeacherDashboard) {
        window.TeacherDashboard.currentTab = 'students';
    }
    
    // 모든 탭 버튼의 active 상태 초기화
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
        // 학생 관리 탭 버튼만 active로 설정
        if (btn.dataset.tab === 'students') {
            btn.classList.add('active');
        }
    });
    
    // 학생 관리 탭 콘텐츠 렌더링
    renderStudentsTab();
}

/**
 * 검사 결과 탭으로 돌아가기 함수
 * HTP, SCT 검사 결과에서 "목록으로" 버튼 클릭 시 탭 상태를 올바르게 설정
 */
function goBackToTestsTab() {
    // 교사 대시보드의 현재 탭을 'tests'로 설정
    if (window.TeacherDashboard) {
        window.TeacherDashboard.currentTab = 'tests';
    }
    
    // 모든 탭 버튼의 active 상태 초기화
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
        // 검사 결과 탭 버튼만 active로 설정
        if (btn.dataset.tab === 'tests') {
            btn.classList.add('active');
        }
    });
    
    // 검사 결과 탭 콘텐츠 렌더링
    if (typeof showTestsOverview === 'function') {
        showTestsOverview();
    } else if (typeof renderTestsTab === 'function') {
        renderTestsTab();
    }
}

// 전역 함수로 등록
window.goBackToStudentList = goBackToStudentList;
window.goBackToTestsTab = goBackToTestsTab;
window.viewRelationshipResultTeacher = viewRelationshipResultTeacher;

// 로딩 표시 함수들
function showLoading(message = '처리 중...') {
    const loadingEl = document.getElementById('loading');
    const loadingText = document.getElementById('loading-text');

    if (loadingEl && loadingText) {
        loadingText.textContent = message;
        loadingEl.classList.remove('hidden');
    }
}

function hideLoading() {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.add('hidden');
    }
}

// 전역 함수로 노출
window.deleteTestRecord = deleteTestRecord;

// 전역 함수로 노출
// 함수명 충돌 방지 - 조건부 전역 노출
if (!window.showStudentDetail || typeof window.showStudentDetail !== 'function') {
    window.showStudentDetail = showStudentDetailFull;
}
window.showStudentDetailFull = showStudentDetailFull;
window.setupDetailTabEvents = setupDetailTabEvents;
window.formatRelativeDate = formatRelativeDate;
window.generateParentReport = generateParentReport;
window.updateEmotionSummaryDashboard = updateEmotionSummaryDashboard;
window.getMonthlyEmotions = getMonthlyEmotions;
window.getPreviousMonthEmotions = getPreviousMonthEmotions;
window.calculateEmotionStability = calculateEmotionStability;
window.analyzeEmotionAlerts = analyzeEmotionAlerts;
window.analyzeGrowthPoints = analyzeGrowthPoints;
window.analyzeStudentEmotions = analyzeStudentEmotions;
window.renderTeacherEmotionAnalysis = renderTeacherEmotionAnalysis;
window.generateAIObservations = generateAIObservations;
window.generateAITeacherRecommendations = generateAITeacherRecommendations;
window.generateFallbackRecommendations = generateFallbackRecommendations;
window.renderMonthlyEmotionDiary = renderMonthlyEmotionDiary;
window.renderEmotionCalendarInDetail = renderEmotionCalendarInDetail;
window.retryAnalysis = retryAnalysis;
window.changeEmotionDiaryMonth = changeEmotionDiaryMonth;
window.deleteEmotionRecord = deleteEmotionRecord;
window.renderEmotionFlowChart = renderEmotionFlowChart;
window.analyzeWorryBoardActivity = analyzeWorryBoardActivity;
window.calculateCommunicationLevel = calculateCommunicationLevel;
window.renderWorryBoardActivity = renderWorryBoardActivity;
window.renderCommunicationLevel = renderCommunicationLevel;
window.retryWorryAnalysis = retryWorryAnalysis;
window.viewSCTResult = viewSCTResult;
window.viewHTPResult = viewHTPResult;
window.getAvatarIcon = getAvatarIcon;
window.getStatusIcon = getStatusIcon;

/**
 * 활동점수 해석 가이드 표시
 */
function showActivityScoreGuide() {
    const currentMonth = new Date().getMonth() + 1;
    
    const guideContent = `
        <div class="activity-score-guide">
            <h3>📊 ${currentMonth}월 활동점수 해석 가이드</h3>
            
            <div class="score-calculation">
                <h4>💡 점수 계산 방식</h4>
                <div class="calculation-item">
                    <span class="calc-icon">📝</span>
                    <span class="calc-text">감정 기록: 1회당 <strong>5점</strong></span>
                </div>
                <div class="calculation-item">
                    <span class="calc-icon">🧠</span>
                    <span class="calc-text">생각탐험수첩 (SCT 검사): 1회당 <strong>10점</strong></span>
                </div>
                <div class="calculation-item">
                    <span class="calc-icon">🎨</span>
                    <span class="calc-text">마음그림여행 (HTP 검사): 1회당 <strong>10점</strong></span>
                </div>
                <div class="calculation-item max-score">
                    <span class="calc-icon">🎯</span>
                    <span class="calc-text">최대 점수: <strong>100점</strong></span>
                </div>
            </div>
            
            <div class="score-levels">
                <h4>📈 점수별 해석</h4>
                <div class="level-item excellent">
                    <div class="level-range">80-100점</div>
                    <div class="level-desc">
                        <strong>🌟 매우 활발</strong><br>
                        감정기록 16회 + 검사 완료<br>
                        <span class="level-comment">심리적 건강 관리에 매우 적극적</span>
                    </div>
                </div>
                <div class="level-item good">
                    <div class="level-range">60-79점</div>
                    <div class="level-desc">
                        <strong>⭐ 활발</strong><br>
                        감정기록 12회 + 검사 일부<br>
                        <span class="level-comment">꾸준한 활동 참여</span>
                    </div>
                </div>
                <div class="level-item normal">
                    <div class="level-range">40-59점</div>
                    <div class="level-desc">
                        <strong>📊 보통</strong><br>
                        감정기록 8회 정도<br>
                        <span class="level-comment">적절한 수준의 참여</span>
                    </div>
                </div>
                <div class="level-item low">
                    <div class="level-range">20-39점</div>
                    <div class="level-desc">
                        <strong>📉 낮음</strong><br>
                        감정기록 4회 정도<br>
                        <span class="level-comment">참여 격려 필요</span>
                    </div>
                </div>
                <div class="level-item very-low">
                    <div class="level-range">0-19점</div>
                    <div class="level-desc">
                        <strong>🔴 매우 낮음</strong><br>
                        감정기록 1-3회<br>
                        <span class="level-comment">적극적인 지원 필요</span>
                    </div>
                </div>
            </div>
            
            <div class="guide-note">
                <p><strong>💡 참고사항:</strong></p>
                <ul>
                    <li>활동점수는 학생의 심리적 웰빙 활동 참여도를 나타냅니다</li>
                    <li>월별로 계산되어 매월 새롭게 시작됩니다</li>
                    <li>점수가 낮다고 문제가 있는 것은 아니며, 참여 격려의 지표입니다</li>
                </ul>
            </div>
            
            <div class="guide-actions">
                <button class="btn btn-primary" onclick="closeActivityScoreGuide()">확인</button>
            </div>
        </div>
    `;
    
    showCenteredModal(guideContent, 'activity-guide-modal', 'closeActivityScoreGuide');
}

/**
 * 활동점수 가이드 모달 닫기
 */
function closeActivityScoreGuide() {
    const modal = document.querySelector('.activity-guide-modal');
    if (modal) {
        modal.remove();
    }
    // 스크롤 복원
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
}

/**
 * 감정 안정성 가이드 표시
 */
function showEmotionStabilityGuide() {
    const currentMonth = new Date().getMonth() + 1;
    
    const guideContent = `
        <div class="emotion-guide">
            <h3>⚖️ 감정 안정성 (${currentMonth}월 기준)</h3>
            
            <div class="guide-explanation">
                <h4>💡 감정 안정성이란?</h4>
                <p>학생의 감정 상태가 얼마나 일관되고 안정적인지를 나타내는 지표입니다.</p>
                <p>감정의 변동폭과 패턴을 분석하여 학생의 심리적 안정성을 평가합니다.</p>
            </div>
            
            <div class="guide-levels">
                <h4>⭐ 안정성 단계별 설명</h4>
                <div class="stability-level excellent">
                    <div class="level-stars">⭐⭐⭐⭐⭐</div>
                    <div class="level-content">
                        <strong>매우 안정</strong>
                        <p>감정 변화가 매우 일관되고 균형적입니다. 스트레스 상황에서도 감정을 잘 조절하고 있습니다.</p>
                    </div>
                </div>
                <div class="stability-level good">
                    <div class="level-stars">⭐⭐⭐⭐☆</div>
                    <div class="level-content">
                        <strong>안정적</strong>
                        <p>대체로 안정된 감정 상태를 유지하고 있습니다. 간헐적인 변화가 있지만 건강한 범위입니다.</p>
                    </div>
                </div>
                <div class="stability-level normal">
                    <div class="level-stars">⭐⭐⭐☆☆</div>
                    <div class="level-content">
                        <strong>보통</strong>
                        <p>감정 변화가 중간 정도입니다. 상황에 따라 감정이 변하지만 심각하지는 않습니다.</p>
                    </div>
                </div>
                <div class="stability-level unstable">
                    <div class="level-stars">⭐⭐☆☆☆</div>
                    <div class="level-content">
                        <strong>불안정</strong>
                        <p>감정 변화가 크고 예측하기 어렵습니다. 학생에게 추가적인 관심과 지원이 필요합니다.</p>
                    </div>
                </div>
                <div class="stability-level very-unstable">
                    <div class="level-stars">⭐☆☆☆☆</div>
                    <div class="level-content">
                        <strong>매우 불안정</strong>
                        <p>감정 변화가 매우 극심합니다. 즉시 상담이나 전문적인 도움이 필요할 수 있습니다.</p>
                    </div>
                </div>
            </div>
            
            <div class="guide-note" style="display: flex; flex-direction: column;">
                <div class="note-header" style="margin-bottom: 10px;">
                    <h4 style="margin: 0; font-weight: bold;">📋 참고사항</h4>
                </div>
                <div class="note-content">
                    <ul style="margin: 0; padding-left: 20px;">
                        <li>이번 달 감정 기록을 바탕으로 계산됩니다</li>
                        <li>최소 3개 이상의 감정 기록이 필요합니다</li>
                        <li>감정의 종류와 강도 변화를 종합적으로 분석합니다</li>
                        <li>일시적인 변화는 자연스러운 현상이므로 지속적인 관찰이 중요합니다</li>
                    </ul>
                </div>
            </div>
            
            <div class="guide-actions">
                <button class="btn btn-primary" onclick="closeEmotionGuide()">확인</button>
            </div>
        </div>
    `;
    
    showGuideModal(guideContent);
}

/**
 * 주의 신호 가이드 표시
 */
function showAlertGuide() {
    const currentMonth = new Date().getMonth() + 1;
    
    const guideContent = `
        <div class="emotion-guide">
            <h3>🚨 주의 신호 (${currentMonth}월 기준)</h3>
            
            <div class="guide-explanation">
                <h4>💡 주의 신호란?</h4>
                <p>학생의 감정 상태에서 교사의 관심이나 개입이 필요한 위험 신호를 탐지하는 지표입니다.</p>
                <p>부정적 감정의 패턴을 분석하여 조기에 문제를 발견하고 대응할 수 있도록 돕니다.</p>
            </div>
            
            <div class="alert-types">
                <h4>🔍 주의 신호 분류 기준</h4>
                <div class="alert-type">
                    <div class="alert-icon">🟥</div>
                    <div class="alert-content">
                        <strong>위험군</strong>
                        <p>위험 신호 5건 이상 또는 연속 부정 감정 3일 이상 또는 부정 비율 70% 이상</p>
                        <div class="alert-action">→ 즉시 개별 상담이나 전문가 연계를 고려해주세요</div>
                    </div>
                </div>
                <div class="alert-type">
                    <div class="alert-icon">🟨</div>
                    <div class="alert-content">
                        <strong>관심 필요</strong>
                        <p>참여율 50% 미만이거나 부정 감정이 긍정 감정보다 많은 경우</p>
                        <div class="alert-action">→ 학생과의 소통을 늘리고 변화를 관찰해주세요</div>
                    </div>
                </div>
                <div class="alert-type">
                    <div class="alert-icon">🟢</div>
                    <div class="alert-content">
                        <strong>안정적 상태</strong>
                        <p>긍정 비율 60% 이상이고 위험 신호 1건 이하로 건강한 상태</p>
                        <div class="alert-action">→ 건강한 상태입니다. 현재의 긍정적 분위기를 유지해주세요</div>
                    </div>
                </div>
            </div>
            
            <div class="guide-note" style="display: flex; flex-direction: column;">
                <div class="note-header" style="margin-bottom: 10px;">
                    <h4 style="margin: 0; font-weight: bold;">📋 참고사항</h4>
                </div>
                <div class="note-content">
                    <ul style="margin: 0; padding-left: 20px;">
                        <li>최근 30일 감정 기록을 바탕으로 분석됩니다</li>
                        <li>교사용 대시보드의 감정 패턴별 학생 분류와 동일한 기준을 적용합니다</li>
                        <li>위험 신호 = 부정 감정(슬퍼, 화가 나, 걱정돼, 외로워) + 강도 5</li>
                        <li>학생의 개별적 상황과 맥락을 함께 고려해주세요</li>
                    </ul>
                </div>
            </div>
            
            <div class="guide-actions">
                <button class="btn btn-primary" onclick="closeEmotionGuide()">확인</button>
            </div>
        </div>
    `;
    
    showGuideModal(guideContent);
}

/**
 * 성장 포인트 가이드 표시
 */
function showGrowthPointGuide() {
    const currentMonth = new Date().getMonth() + 1;
    
    const guideContent = `
        <div class="emotion-guide">
            <h3>🌟 성장 포인트 (${currentMonth}월 기준)</h3>
            
            <div class="guide-explanation">
                <h4>💡 성장 포인트란?</h4>
                <p>학생의 감정 패턴을 분석하여 현재 상태를 파악하고, 성장과 발전을 위한 맞춤형 조언을 제공하는 지표입니다.</p>
                <p>교사용 대시보드의 감정 패턴별 학생 분류와 동일한 기준으로 학생의 성장 단계를 평가합니다.</p>
            </div>
            
            <div class="growth-levels">
                <h4>📈 성장 단계별 특징 (30일 기준)</h4>
                <div class="growth-level excellent">
                    <div class="growth-badge positive">🟢 안정형</div>
                    <div class="growth-content">
                        <strong>일관성 80점 이상 + 긍정률 60% 이상 + 참여율 80% 이상</strong>
                        <p>일관되게 안정적인 감정 상태를 유지하며 모범적인 참여를 보입니다.</p>
                        <div class="growth-tip">💡 현재의 긍정적 에너지를 다른 학생들과 나누도록 격려해주세요</div>
                    </div>
                </div>
                <div class="growth-level good">
                    <div class="growth-badge balanced">📈 개선형</div>
                    <div class="growth-content">
                        <strong>부정 감정 비율 20%p 이상 감소 + 긍정률 상승세</strong>
                        <p>최근 긍정적인 변화를 보이고 있어 격려가 필요한 시점입니다.</p>
                        <div class="growth-tip">💡 개선되는 패턴을 인정하고 지속적으로 격려해주세요</div>
                    </div>
                </div>
                <div class="growth-level recovery">
                    <div class="growth-badge recovery">⚪ 일반형</div>
                    <div class="growth-content">
                        <strong>위 분류에 해당하지 않는 평균적 감정 상태</strong>
                        <p>일반적인 범위 내의 감정 상태로 특별한 개입은 필요하지 않습니다.</p>
                        <div class="growth-tip">💡 현재 상태를 유지하면서 긍정적 경험을 늘려가세요</div>
                    </div>
                </div>
                <div class="growth-level attention">
                    <div class="growth-badge attention">🟡 관심형</div>
                    <div class="growth-content">
                        <strong>참여율 50% 미만 또는 부정 감정 비율 20%p 이상 증가</strong>
                        <p>지속적인 관찰과 관심이 필요한 상태입니다.</p>
                        <div class="growth-tip">💡 학생과의 소통을 늘리고 변화를 관찰해주세요</div>
                    </div>
                </div>
                <div class="growth-level starting">
                    <div class="growth-badge starting">🔴 위험형</div>
                    <div class="growth-content">
                        <strong>위험 신호 5건 이상 또는 지속적 부정 감정 패턴</strong>
                        <p>즉시 상담이나 특별한 관심이 필요한 상태입니다.</p>
                        <div class="growth-tip">💡 개별 상담을 통해 학생의 어려움을 들어보고 전문가 연계를 고려해주세요</div>
                    </div>
                </div>
            </div>
            
            <div class="guide-usage">
                <h4>🎯 성장 포인트 활용법</h4>
                <div class="usage-item">
                    <span class="usage-icon">👥</span>
                    <div class="usage-text">
                        <strong>개별 상담 자료</strong>
                        <p>교사용 대시보드와 동일한 분류 기준으로 학생 상태를 객관적으로 설명</p>
                    </div>
                </div>
                <div class="usage-item">
                    <span class="usage-icon">📊</span>
                    <div class="usage-text">
                        <strong>일관된 모니터링</strong>
                        <p>전체 학급 분석과 개별 학생 분석 간 일관성 있는 평가 기준 적용</p>
                    </div>
                </div>
                <div class="usage-item">
                    <span class="usage-icon">🎨</span>
                    <div class="usage-text">
                        <strong>맞춤형 지원</strong>
                        <p>분류별 특성에 맞는 차별화된 교육적 개입 및 지원 방안 수립</p>
                    </div>
                </div>
            </div>
            
            <div class="guide-note" style="display: flex; flex-direction: column;">
                <div class="note-header" style="margin-bottom: 10px;">
                    <h4 style="margin: 0; font-weight: bold;">📋 참고사항</h4>
                </div>
                <div class="note-content">
                    <ul style="margin: 0; padding-left: 20px;">
                        <li>최근 30일 감정 기록을 바탕으로 계산됩니다</li>
                        <li>교사용 대시보드의 감정 패턴별 학생 분류와 동일한 기준을 적용합니다</li>
                        <li>위험 신호 = 부정 감정(슬퍼, 화가 나, 걱정돼, 외로워) + 강도 5</li>
                        <li>일관성 점수는 감정 강도와 종류 변화를 종합 고려합니다</li>
                    </ul>
                </div>
            </div>
            
            <div class="guide-actions">
                <button class="btn btn-primary" onclick="closeEmotionGuide()">확인</button>
            </div>
        </div>
    `;
    
    showGuideModal(guideContent);
}

/**
 * 가이드 모달 표시 공통 함수
 */
function showGuideModal(content) {
    showCenteredModal(content, 'emotion-guide-modal', 'closeEmotionGuide');
}

/**
 * 중앙 위치 모달 표시 공통 함수 (학생 수정 모달 방식 사용)
 */
function showCenteredModal(content, modalClass, closeFunction) {
    // 기존 모달이 있다면 제거
    const existingModal = document.querySelector(`.${modalClass}`);
    if (existingModal) {
        existingModal.remove();
    }

    // 모달 생성
    const modal = document.createElement('div');
    modal.className = modalClass;
    
    // 현재 스크롤 위치를 고려한 절대 위치 설정
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const currentScrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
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
            max-width: 600px;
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
                <h3 style="margin: 0; font-size: 1.1rem;">도움말</h3>
                <button onclick="${closeFunction}()" style="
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
                ${content}
            </div>
        </div>
    `;
    
    // body와 html 스크롤 모두 방지
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // 모달을 body에 추가
    document.body.appendChild(modal);
}

/**
 * 감정 가이드 모달 닫기
 */
function closeEmotionGuide() {
    const modal = document.querySelector('.emotion-guide-modal');
    if (modal) {
        modal.remove();
    }
    // 스크롤 복원
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
}

/**
 * 상담 & 소통 탭 월 변경
 */
function changeCounselingMonth(direction) {
    const currentDate = new Date(CounselingDetailState.currentDate);
    currentDate.setMonth(currentDate.getMonth() + direction);
    CounselingDetailState.currentDate = currentDate;
    
    // 월 제목 업데이트
    const monthTitle = document.getElementById('counseling-month-title');
    if (monthTitle) {
        monthTitle.textContent = `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월`;
    }
    
    // 해당 월의 데이터 다시 로드
    if (CounselingDetailState.selectedStudent) {
        loadMonthlyCounselingData(CounselingDetailState.selectedStudent);
        loadMonthlyWorryActivity(CounselingDetailState.selectedStudent);
    }
}

/**
 * 월별 상담 데이터 로드 및 표시
 */
async function loadMonthlyCounselingData(student) {
    try {
        console.log('🔄 상담 데이터 로딩 시작:', student.name);
        
        // 로딩 상태 표시
        showCounselingLoadingState();
        
        const currentDate = CounselingDetailState.currentDate;
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        
        // 월별 상담 데이터 가져오기
        const monthlyCounselingData = await getMonthlyCounselingData(student, year, month);
        
        console.log('📊 상담 데이터 로드 완료:', monthlyCounselingData);
        
        // 상담 요약 카드 업데이트
        updateCounselingSummaryCards(monthlyCounselingData);
        
        // 상담 기록 리스트 업데이트
        updateCounselingRecordsList(monthlyCounselingData.records);
        
    } catch (error) {
        console.error('월별 상담 데이터 로드 오류:', error);
        showCounselingDataError(error);
    }
}

/**
 * 월별 고민게시판 활동 로드 및 표시
 */
async function loadMonthlyWorryActivity(student) {
    console.log('📝 고민게시판 활동 로딩 시작:', student.name);
    
    const container = document.getElementById('worry-activity-container');
    if (!container) {
        console.error('❌ worry-activity-container 요소를 찾을 수 없습니다');
        return;
    }

    try {
        // 로딩 상태 표시
        container.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>고민게시판 활동을 분석하는 중...</p>
            </div>
        `;

        const currentDate = CounselingDetailState.currentDate;
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        
        console.log(`📅 고민게시판 활동 조회 기간: ${year}년 ${month}월`);
        
        // 월별 고민게시판 활동 데이터 가져오기
        const monthlyActivity = await getMonthlyWorryActivity(student, year, month);
        
        console.log('📊 고민게시판 활동 데이터:', monthlyActivity);
        
        // 고민게시판 활동 컨테이너 업데이트
        renderMonthlyWorryActivity(monthlyActivity);
        
        console.log('✅ 고민게시판 활동 로딩 완료');
        
    } catch (error) {
        console.error('월별 고민게시판 활동 로드 오류:', error);
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <p>활동 분석 중 오류가 발생했습니다.</p>
                    <p class="error-detail">${error.message || '알 수 없는 오류'}</p>
                    <button class="btn btn-primary" onclick="loadMonthlyWorryActivity(CounselingDetailState.selectedStudent)">다시 시도</button>
                </div>
            `;
        }
    }
}

/**
 * 월별 상담 데이터 가져오기 - 실제 Firebase 데이터 조회
 */
async function getMonthlyCounselingData(student, year, month) {
    try {
        console.log(`🔍 상담 데이터 조회 시작: ${student.name} (${year}년 ${month}월)`);
        console.log(`🎯 학생 정보:`, {
            number: student.number,
            name: student.name,
            school: student.school,
            grade: student.grade,
            class: student.class
        });
        
        // 해당 월의 시작일과 마지막일 계산
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        
        console.log(`📅 조회 기간: ${startDateStr} ~ ${endDateStr}`);
        
        // 1. 상담 기록 데이터 조회 (상담 관리 탭과 동일한 방식)
        const recordsRef = collection(window.db, "counselingRecords");
        const recordsQuery = query(
            recordsRef,
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );
        
        const recordsSnapshot = await getDocs(recordsQuery);
        const requestedRecords = []; // 요청한 상담 (requested, pending 상태)
        const incompleteRecords = []; // 미완료 상담 (예약되었지만 날짜가 지난 상담)
        const scheduledRecords = []; // 예정된 상담 (미래 날짜)
        const completedRecords = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0); // 오늘 날짜의 시작 시간으로 설정
        
        console.log(`📊 전체 상담 기록 수: ${recordsSnapshot.size}개`);
        
        // 해당 학급의 모든 상담 기록을 확인하고 해당 학생 것만 필터링
        recordsSnapshot.forEach(doc => {
            const data = { id: doc.id, ...doc.data() };
            
            // 해당 학생의 기록인지 확인 (이름 또는 번호로 매칭)
            const isTargetStudent = (
                data.studentName === student.name ||
                data.studentNumber == student.number ||
                (data.studentNumber && data.studentNumber.toString() === student.number.toString())
            );
            
            if (isTargetStudent) {
                console.log(`✅ ${student.name} 학생의 상담 기록 발견:`, data);
                
                // 상담 날짜가 해당 월에 포함되는지 확인
                const recordDate = new Date(data.date);
                const recordYear = recordDate.getFullYear();
                const recordMonth = recordDate.getMonth() + 1;
                const isInTargetMonth = recordYear === year && recordMonth === month;
                
                console.log(`📅 날짜 확인: ${data.date} (${recordYear}년 ${recordMonth}월) -> 조회 월: ${year}년 ${month}월 -> ${isInTargetMonth ? '해당 월' : '다른 월'}`);
                
                if (isInTargetMonth) {
                    if (data.status === 'completed') {
                        completedRecords.push(data);
                    } else if (data.status === 'scheduled') {
                        // 예약된 상담의 날짜 확인
                        const scheduledDate = new Date(data.date);
                        scheduledDate.setHours(0, 0, 0, 0);
                        
                        if (scheduledDate < today) {
                            // 예약되었지만 날짜가 지난 상담 = 미완료
                            incompleteRecords.push(data);
                            console.log(`⏳ 미완료 상담 (날짜 지남): ${data.date} - ${data.topic || '일반상담'}`);
                        } else {
                            // 미래 날짜 = 예정된 상담
                            scheduledRecords.push(data);
                            console.log(`📅 예정된 상담: ${data.date} - ${data.topic || '일반상담'}`);
                        }
                    } else if (data.status === 'requested' || data.status === 'pending') {
                        // 요청 상태는 요청한 상담으로 분류
                        requestedRecords.push(data);
                        console.log(`📋 요청한 상담: ${data.status} - ${data.topic || '일반상담'}`);
                    }
                } else {
                    console.log(`📅 다른 월 기록: ${data.date} (상태: ${data.status})`);
                }
            }
        });
        
        // 2. 상담 요청 데이터도 별도로 조회
        const requestsRef = collection(window.db, "counselingRequests");
        const requestsQuery = query(
            requestsRef,
            where("school", "==", student.school),
            where("grade", "==", student.grade),
            where("class", "==", student.class)
        );
        
        const requestsSnapshot = await getDocs(requestsQuery);
        console.log(`📊 전체 상담 요청 수: ${requestsSnapshot.size}개`);
        
        requestsSnapshot.forEach(doc => {
            const data = { id: doc.id, ...doc.data() };
            
            // 해당 학생의 요청인지 확인
            const isTargetStudent = (
                data.studentName === student.name ||
                data.studentNumber == student.number ||
                (data.studentNumber && data.studentNumber.toString() === student.number.toString())
            );
            
            if (isTargetStudent) {
                console.log(`✅ ${student.name} 학생의 상담 요청 발견:`, data);
                
                // 요청 날짜가 해당 월에 포함되는지 확인
                const requestDate = new Date(data.date || data.createdAt || data.timestamp);
                const requestYear = requestDate.getFullYear();
                const requestMonth = requestDate.getMonth() + 1;
                const isInTargetMonth = requestYear === year && requestMonth === month;
                
                console.log(`📅 요청 날짜 확인: ${data.date || data.createdAt} (${requestYear}년 ${requestMonth}월) -> ${isInTargetMonth ? '해당 월' : '다른 월'}`);
                
                if (isInTargetMonth && (data.status === 'requested' || data.status === 'pending')) {
                    // 상담 요청은 요청한 상담으로 분류
                    requestedRecords.push(data);
                    console.log(`📋 요청한 상담 (별도 컬렉션): ${data.status} - ${data.topic || '일반상담'}`);
                }
            }
        });
        
        console.log(`📊 ${student.name} 학생의 ${year}년 ${month}월 상담 현황:`, {
            requested: requestedRecords.length,
            incomplete: incompleteRecords.length,
            completed: completedRecords.length,
            scheduled: scheduledRecords.length
        });
        
        // 상세 로그 출력
        if (requestedRecords.length > 0) {
            console.log(`📝 요청한 상담들:`, requestedRecords.map(r => ({
                date: r.date || r.createdAt,
                topic: r.topic,
                status: r.status
            })));
        }
        
        if (incompleteRecords.length > 0) {
            console.log(`⏳ 미완료 상담들 (날짜 지남):`, incompleteRecords.map(r => ({
                date: r.date,
                topic: r.topic,
                status: r.status
            })));
        }
        
        if (completedRecords.length > 0) {
            console.log(`✅ 완료된 상담 기록들:`, completedRecords.map(r => ({
                date: r.date,
                topic: r.topic,
                status: r.status,
                summary: r.summary
            })));
        }
        
        if (scheduledRecords.length > 0) {
            console.log(`📅 예정된 상담들:`, scheduledRecords.map(r => ({
                date: r.date,
                topic: r.topic,
                status: r.status
            })));
        }
        
        // 모든 상담 관련 데이터 합치기
        const allRecords = [...requestedRecords, ...incompleteRecords, ...completedRecords, ...scheduledRecords];
        
        console.log(`📋 최종 반환 데이터:`, {
            requested: requestedRecords.length,
            incomplete: incompleteRecords.length,
            completed: completedRecords.length,
            scheduled: scheduledRecords.length,
            totalRecords: allRecords.length
        });
        
        return {
            requested: requestedRecords.length,
            incomplete: incompleteRecords.length,
            completed: completedRecords.length,
            scheduled: scheduledRecords.length,
            records: allRecords
        };
        
    } catch (error) {
        console.error('월별 상담 데이터 조회 오류:', error);
        return {
            requested: 0,
            incomplete: 0,
            completed: 0,
            scheduled: 0,
            records: []
        };
    }
}

/**
 * 월별 고민게시판 활동 가져오기
 */
async function getMonthlyWorryActivity(student, year, month) {
    try {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        
        // 기존의 analyzeWorryBoardActivity 함수를 월별로 필터링하여 사용
        const allActivity = await analyzeWorryBoardActivity(student);
        
        // 해당 월의 데이터만 필터링
        const monthlyPosts = allActivity.recentPosts.filter(post => {
            const postDate = new Date(post.date);
            return postDate >= startDate && postDate <= endDate;
        });
        
        // 월별 통계 계산 (원래 형태에 맞게 수정)
        const receivedCommentsCount = monthlyPosts.reduce((sum, post) => sum + (post.comments ? post.comments.length : 0), 0);
        const helpfulCount = monthlyPosts.reduce((sum, post) => sum + (post.helpfulCount || 0), 0);
        const myCommentsCount = 0; // 실제로는 해당 학생이 다른 고민에 남긴 댓글 수
        // 받은 반응 수 (모든 반응의 총합)
        const totalReactions = monthlyPosts.reduce((sum, post) => {
            if (post.reactions) {
                return sum + Object.values(post.reactions).reduce((total, count) => total + count, 0);
            }
            return sum + (post.likes || 0);
        }, 0);
        const solvedPostsCount = monthlyPosts.filter(post => post.solved).length; // 해결된 고민 수 계산
        
        return {
            ...allActivity,
            recentPosts: monthlyPosts,
            postsCount: monthlyPosts.length,
            myPostsCount: monthlyPosts.length,
            myCommentsCount,
            receivedCommentsCount,
            helpfulCount,
            helpfulCommentsCount: helpfulCount,
            totalReactions,
            receivedReactionsCount: totalReactions,
            solvedPostsCount,
            monthInfo: `${year}년 ${month}월`
        };
    } catch (error) {
        console.error('월별 고민게시판 활동 조회 오류:', error);
        return {
            recentPosts: [],
            postsCount: 0,
            myCommentsCount: 0,
            receivedCommentsCount: 0,
            helpfulCount: 0,
            totalReactions: 0,
            solvedPostsCount: 0,
            monthInfo: `${year}년 ${month}월`
        };
    }
}

/**
 * 상담 요약 카드 업데이트
 */
function updateCounselingSummaryCards(data) {
    const summaryCards = document.getElementById('compact-counseling-stats');
    if (!summaryCards) {
        console.warn('상담 요약 카드 컨테이너를 찾을 수 없습니다.');
        return;
    }
    
    const cards = summaryCards.querySelectorAll('.compact-stat-card');
    if (cards.length >= 4) {
        // 요청한 상담 (requested) - 첫 번째 카드
        const requestedCard = cards[0].querySelector('.stat-value');
        if (requestedCard) {
            requestedCard.textContent = `${data.requested || 0}건`;
        }
        
        // 미완료 상담 (pending) - 두 번째 카드
        const pendingCard = cards[1].querySelector('.stat-value');
        if (pendingCard) {
            pendingCard.textContent = `${data.pending || 0}건`;
        }
        
        // 완료된 상담 (completed) - 세 번째 카드
        const completedCard = cards[2].querySelector('.stat-value');
        if (completedCard) {
            completedCard.textContent = `${data.completed || 0}건`;
        }
        
        // 예정된 상담 (scheduled) - 네 번째 카드
        const scheduledCard = cards[3].querySelector('.stat-value');
        if (scheduledCard) {
            scheduledCard.textContent = `${data.scheduled || 0}건`;
        }
        
        console.log('📊 상담 요약 카드 업데이트 완료:', {
            requested: data.requested || 0,
            pending: data.pending || 0,
            completed: data.completed || 0,
            scheduled: data.scheduled || 0
        });
    } else {
        console.warn('상담 요약 카드가 충분하지 않습니다. 발견된 카드 수:', cards.length);
    }
}

/**
 * 상담 기록 리스트 업데이트
 */
function updateCounselingRecordsList(records) {
    const container = document.getElementById('counseling-records-container');
    if (!container) return;
    
    const currentDate = CounselingDetailState.currentDate;
    const monthText = `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월`;
    
    // 완료된 상담만 필터링
    const completedRecords = records.filter(record => record.status === 'completed');
    
    console.log(`📋 상담 기록 필터링: 전체 ${records.length}건 중 완료된 상담 ${completedRecords.length}건`);
    
    if (completedRecords.length === 0) {
        container.innerHTML = `
            <h4>📋 상담 기록 (${monthText})</h4>
            <div class="empty-counseling-state">
                <div class="empty-counseling-icon">💬</div>
                <p>${monthText}에는 완료된 상담 기록이 없습니다.</p>
                <p>다른 월을 확인해보세요.</p>
            </div>
        `;
    } else {
        container.innerHTML = `
            <h4>📋 상담 기록 (${monthText}) - ${completedRecords.length}건</h4>
            <div class="counseling-records-list">
                ${completedRecords.map(record => renderCounselingRecord(record)).join('')}
            </div>
        `;
    }
}

/**
 * 개별 상담 기록 렌더링
 */
function renderCounselingRecord(record) {
    return `
        <div class="counseling-record-item">
            <div class="record-date">${formatDateKorean(record.date)}</div>
            <div class="record-content">
                <div class="record-topic">${record.topic}</div>
                <div class="record-summary">${record.summary || '상담 요약 없음'}</div>
            </div>
            <div class="record-status">
                <span class="status-badge ${record.status}">${getCounselingStatusText(record.status)}</span>
            </div>
        </div>
    `;
}

/**
 * 상담 상태 텍스트 반환
 */
function getCounselingStatusText(status) {
    const statusTexts = {
        'requested': '요청됨',
        'pending': '대기중',
        'scheduled': '예정됨',
        'completed': '완료됨',
        'cancelled': '취소됨'
    };
    return statusTexts[status] || status;
}

/**
 * 월별 고민게시판 활동 렌더링
 */
function renderMonthlyWorryActivity(activity) {
    const container = document.getElementById('worry-activity-container');
    if (!container) {
        console.error('❌ worry-activity-container 요소를 찾을 수 없습니다');
        return;
    }
    
    const currentDate = CounselingDetailState.currentDate;
    const monthText = `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월`;
    
    console.log('🎨 고민게시판 활동 렌더링 시작:', {
        monthText,
        activity,
        containerExists: !!container
    });
    
    container.innerHTML = `

        
        <div class="compact-worry-stats">
            <div class="compact-worry-card posts">
                <div class="worry-icon">📝</div>
                <div class="worry-content">
                    <div class="worry-title">작성한 고민</div>
                    <div class="worry-value">${activity.myPostsCount}개</div>
                    <div class="worry-detail">해결된 고민: ${activity.solvedPostsCount || 0}개</div>
                </div>
            </div>
            
            <div class="compact-worry-card comments">
                <div class="worry-icon">💬</div>
                <div class="worry-content">
                    <div class="worry-title">받은 댓글</div>
                    <div class="worry-value">${activity.receivedCommentsCount || 0}개</div>
                    <div class="worry-detail">내 고민에 달린 조언</div>
                </div>
            </div>
            
            <div class="compact-worry-card my-comments">
                <div class="worry-icon">🤝</div>
                <div class="worry-content">
                    <div class="worry-title">작성한 댓글</div>
                    <div class="worry-value">${activity.myCommentsCount || 0}개</div>
                    <div class="worry-detail">친구들에게 조언</div>
                </div>
            </div>
            
            <div class="compact-worry-card helpful">
                <div class="worry-icon">⭐</div>
                <div class="worry-content">
                    <div class="worry-title">도움됐어요</div>
                    <div class="worry-value">${activity.helpfulCommentsCount || 0}개</div>
                    <div class="worry-detail">친구들이 고마워한 조언</div>
                </div>
            </div>
            
            <div class="compact-worry-card reactions">
                <div class="worry-icon">❤️</div>
                <div class="worry-content">
                    <div class="worry-title">받은 반응</div>
                    <div class="worry-value">${activity.receivedReactionsCount || 0}개</div>
                    <div class="worry-detail">공감과 응원</div>
                </div>
            </div>
        </div>

        <div class="recent-worry-activities">
            <h4>📋 이번 달에 작성한 고민목록</h4>
            ${activity.recentPosts.length > 0 ? `
                <div class="recent-posts-list">
                    ${activity.recentPosts.map(post => `
                        <div class="recent-post-item">
                            <div class="post-title-section">
                                <span class="post-title" style="font-size: 1rem !important;">${post.title}</span>
                                ${post.solved ? '<span class="solved-badge-small">해결완료</span>' : ''}
                            </div>
                            <div class="post-meta">
                                <span class="post-date">${formatRelativeDate(post.date)}</span>
                                <span class="post-comments">💬 ${post.comments ? post.comments.length : 0}개</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="empty-recent-posts">
                    <div class="empty-icon">📋</div>
                    <p>이번 달에는 작성한 고민이 없습니다.</p>
                </div>
            `}
        </div>
    `;
    
    console.log('✅ 고민게시판 활동 HTML 렌더링 완료');
    console.log('📋 생성된 HTML 길이:', container.innerHTML.length);
}

/**
 * 상태 텍스트 가져오기
 */
function getStatusText(status) {
    const statusMap = {
        'pending': '진행중',
        'completed': '완료',
        'scheduled': '예정',
        'cancelled': '취소'
    };
    return statusMap[status] || status;
}

/**
 * 🆕 추가: 상태별 툴팁 텍스트 생성
 */
function getStatusTooltipText(status) {
    const tooltipMap = {
        'active': '✅ 양호 (정상): 최근 7일 이내에 감정을 기록했으며, 부정적 감정이 심하지 않은 상태입니다.',
        'attention': '⚠️ 주의 (관심 필요): 최근 7일 이내에 감정을 기록했지만, 부정적 감정(슬퍼/화가 나/걱정돼)을 강도 4 이상으로 기록한 상태입니다. 개별 상담이 필요할 수 있습니다.',
        'inactive': '😴 미참여 (비활성): 7일 이상 감정 기록이 없는 상태입니다. 앱 사용에 어려움이 있는지 확인이 필요합니다.'
    };

    return tooltipMap[status] || '마음 상태 정보 없음';
}

/**
 * 🆕 추가: 학생 상세보기 전용 툴팁 함수
 */
function showDetailTooltip(element) {
    // 기존 툴팁 제거
    const existingTooltip = document.getElementById('detail-tooltip');
    if (existingTooltip) {
        existingTooltip.remove();
    }

    // 툴팁 텍스트 가져오기
    const tooltipText = element.getAttribute('data-tooltip') || element.getAttribute('title');
    if (!tooltipText) return;

    // 툴팁 요소 생성
    const tooltipDiv = document.createElement('div');
    tooltipDiv.id = 'detail-tooltip';
    tooltipDiv.textContent = tooltipText;
    tooltipDiv.className = 'status-tooltip show';

    // 위치 계산 (요소 바로 위에 표시)
    const rect = element.getBoundingClientRect();
    const left = rect.left + (rect.width / 2);
    const top = rect.top - 10; // 요소 바로 위

    tooltipDiv.style.position = 'fixed';
    tooltipDiv.style.left = left + 'px';
    tooltipDiv.style.top = top + 'px';
    tooltipDiv.style.transform = 'translate(-50%, -100%)';
    tooltipDiv.style.zIndex = '10001';

    document.body.appendChild(tooltipDiv);
}

function hideDetailTooltip() {
    const tooltip = document.getElementById('detail-tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}

// 전역 함수로 노출
window.showActivityScoreGuide = showActivityScoreGuide;
window.closeActivityScoreGuide = closeActivityScoreGuide;
window.showEmotionStabilityGuide = showEmotionStabilityGuide;
window.showAlertGuide = showAlertGuide;
window.showGrowthPointGuide = showGrowthPointGuide;
window.closeEmotionGuide = closeEmotionGuide;
window.showDetailTooltip = showDetailTooltip;
window.hideDetailTooltip = hideDetailTooltip;
window.getStatusTooltipText = getStatusTooltipText;

/**
 * 교사에서 성격돋보기 결과 보기
 */
async function viewPersonalityResultFromTeacher(testId) {
    try {
        console.log('교사에서 성격돋보기 결과 조회 시작:', testId);

        // 현재 사용자 정보 저장 (교사)
        const originalUser = { ...window.AppState.currentUser };
        
        // 성격돋보기 결과 조회
        const testRef = doc(window.db, "personalityResults", testId);
        const testDoc = await getDoc(testRef);

        if (!testDoc.exists()) {
            alert('성격돋보기 결과를 찾을 수 없습니다.');
            return;
        }

        const testData = testDoc.data();
        
        if (testData && testData.scores) {
            // 임시로 학생 정보로 변경
            window.AppState.currentUser = {
                school: testData.school,
                grade: testData.grade,
                class: testData.class,
                number: testData.studentNumber,
                name: testData.name
            };

            // 성격돋보기 결과 화면 표시
            if (typeof window.viewPersonalityResult === 'function') {
                showScreen('personality-result');
                
                setTimeout(() => {
                    // 성격돋보기 결과 표시
                    window.viewPersonalityResult(testId);
                    
                    // 성찰일기를 읽기 전용으로 변경
                    setTimeout(() => {
                        // 성찰일기 텍스트영역을 읽기 전용으로 설정
                        const reflectionTextareas = document.querySelectorAll('#reflection-text, #reflection-text-2');
                        reflectionTextareas.forEach(textarea => {
                            if (textarea) {
                                textarea.readOnly = true;
                                textarea.style.backgroundColor = '#f8f9fa';
                                textarea.style.cursor = 'default';
                            }
                        });
                        
                        // 저장 버튼 숨기기
                        const saveButtons = document.querySelectorAll('.personality-reflection-save, .btn-save');
                        saveButtons.forEach(btn => {
                            if (btn) btn.style.display = 'none';
                        });
                        
                        console.log('교사용 성격돋보기 - 성찰일기 읽기 전용으로 변경');
                        
                        // 교사용 돌아가기 버튼 추가 (SCT 방식과 동일)
                        createPersonalityTeacherViewButton(originalUser);
                    }, 500);
                }, 200);
            } else {
                alert('성격돋보기 결과 표시 함수를 찾을 수 없습니다.');
            }

            // 기존 돌아가기 버튼 처리 로직 제거 (새로운 createPersonalityTeacherViewButton 사용)
        } else {
            alert('분석 결과가 없습니다.');
        }
    } catch (error) {
        console.error('성격돋보기 결과 조회 오류:', error);
        alert('검사 결과를 불러오는 중 오류가 발생했습니다.');
    }
}

// 전역 함수로 등록
window.viewPersonalityResultFromTeacher = viewPersonalityResultFromTeacher;

// AI 기록 월별 네비게이션 상태
let aiRecordsCurrentDate = new Date();

/**
 * AI 상담 기록 월별 변경
 */
function changeAIRecordsMonth(direction) {
    console.log('🔄 월 변경 요청:', direction);
    
    const currentStudent = window.currentDetailStudent;
    if (!currentStudent) {
        console.error('❌ currentDetailStudent가 없습니다');
        return;
    }
    
    // 월 변경
    if (direction === 1) {
        aiRecordsCurrentDate.setMonth(aiRecordsCurrentDate.getMonth() + 1);
    } else {
        aiRecordsCurrentDate.setMonth(aiRecordsCurrentDate.getMonth() - 1);
    }
    
    // 전역 변수도 업데이트
    window.aiRecordsCurrentDate = aiRecordsCurrentDate;
    
    // 월 표시 업데이트
    const monthSpan = document.getElementById('current-ai-month');
    if (monthSpan) {
        const now = new Date();
        const isCurrentMonth = aiRecordsCurrentDate.getFullYear() === now.getFullYear() && 
                              aiRecordsCurrentDate.getMonth() === now.getMonth();
        
        if (isCurrentMonth) {
            monthSpan.textContent = '이번 달';
        } else {
            monthSpan.textContent = `${aiRecordsCurrentDate.getFullYear()}년 ${aiRecordsCurrentDate.getMonth() + 1}월`;
        }
    }
    
    console.log('🔄 해당 월 기록 로드 시작...');
    loadAIChatRecords(currentStudent.id, currentStudent.name, aiRecordsCurrentDate);
}

/**
 * AI 상담 기록 로드 및 표시
 */
async function loadAIChatRecords(studentId, studentName, targetDate = null) {
    const container = document.getElementById('ai-chat-records-container');
    if (!container) return;

    // Firebase 함수들이 로드되었는지 확인
    if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
        console.error('Firebase 함수들이 아직 로드되지 않았습니다.');
        container.innerHTML = `
            <div class="error-state">
                <p>⚠️ 데이터베이스 연결을 확인하는 중입니다.</p>
                <p>잠시 후 다시 시도해주세요.</p>
            </div>
        `;
        return;
    }

    try {
        console.log('🔍 AI 상담 기록 조회 시작:', { studentId, studentName });
        
        // 현재 학생 정보에서 실제 studentId 패턴 생성
        const currentStudent = window.currentDetailStudent;
        console.log('📋 현재 학생 정보:', currentStudent);
        
        // 학생 정보에서 학교, 학년, 반, 번호 추출
        let searchStudentId = studentId; // 기본값
        
        if (currentStudent) {
            // 학생 정보에서 패턴 생성 시도
            const school = currentStudent.school || window.TeacherDashboard?.teacherInfo?.school || '';
            const grade = currentStudent.grade || '';
            const classNum = currentStudent.class || currentStudent.classNum || '';
            const number = currentStudent.number || '';
            
            if (school && grade && classNum && number) {
                searchStudentId = `${school}_${grade}_${classNum}_${number}`;
                console.log('🎯 생성된 학생 ID 패턴:', searchStudentId);
            }
        }
        
        // Firebase에서 해당 학생의 AI 상담 기록 조회 (디버깅 강화)
        console.log('🔍 검색할 studentId:', studentId);
        
        // 먼저 모든 AI 상담 기록을 가져와서 구조 확인
        const allSessionsQuery = window.query(
            window.collection(window.db, 'aiChatSessions'),
            window.limit(10) // 최근 10개만 샘플로
        );
        
        const allSnapshot = await window.getDocs(allSessionsQuery);
        console.log('📋 전체 AI 상담 기록 샘플:');
        allSnapshot.forEach((doc, index) => {
            const data = doc.data();
            console.log(`${index + 1}. 문서 ID: ${doc.id}`);
            console.log('   데이터 구조:', {
                studentId: data.studentId,
                studentName: data.studentName,
                startTime: data.startTime,
                keys: Object.keys(data)
            });
        });
        
        // 이제 해당 학생의 기록 검색 (두 가지 방법으로 시도)
        console.log('🔍 검색 시도 1: 원본 studentId =', studentId);
        console.log('🔍 검색 시도 2: 패턴 studentId =', searchStudentId);
        
        // 먼저 패턴 ID로 검색
        let sessionsQuery = window.query(
            window.collection(window.db, 'aiChatSessions'),
            window.where('studentId', '==', searchStudentId),
            window.limit(20) // 최근 20개 기록만
        );
        
        let querySnapshot = await window.getDocs(sessionsQuery);
        
        // 패턴 ID로 찾지 못했으면 원본 ID로 재시도
        if (querySnapshot.empty && searchStudentId !== studentId) {
            console.log('🔄 패턴 ID로 찾지 못함, 원본 ID로 재시도...');
            sessionsQuery = window.query(
                window.collection(window.db, 'aiChatSessions'),
                window.where('studentId', '==', studentId),
                window.limit(20)
            );
            querySnapshot = await window.getDocs(sessionsQuery);
        }
        
        // 여전히 찾지 못했으면 studentName으로 검색
        if (querySnapshot.empty && studentName) {
            console.log('🔄 studentId로 찾지 못함, studentName으로 재시도...', studentName);
            sessionsQuery = window.query(
                window.collection(window.db, 'aiChatSessions'),
                window.where('studentName', '==', studentName),
                window.limit(20)
            );
            querySnapshot = await window.getDocs(sessionsQuery);
        }
        
        let sessions = [];
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            console.log('✅ 매칭된 세션:', { id: doc.id, studentId: data.studentId, studentName: data.studentName });
            sessions.push({
                id: doc.id,
                ...data
            });
        });
        
        // 날짜별 필터링 (targetDate가 있는 경우)
        if (targetDate) {
            const targetYear = targetDate.getFullYear();
            const targetMonth = targetDate.getMonth();
            
            sessions = sessions.filter(session => {
                if (!session.startTime) return false;
                const sessionDate = new Date(session.startTime);
                return sessionDate.getFullYear() === targetYear && 
                       sessionDate.getMonth() === targetMonth;
            });
        }
        
        // 시간순 정렬 (최신순)
        sessions.sort((a, b) => {
            const dateA = new Date(a.startTime || 0);
            const dateB = new Date(b.startTime || 0);
            return dateB - dateA;
        });
        
        console.log(`📋 AI 상담 기록 ${sessions.length}개 발견`);
        
        if (sessions.length === 0) {
            const monthText = targetDate ? 
                (targetDate.getFullYear() === new Date().getFullYear() && 
                 targetDate.getMonth() === new Date().getMonth() ? '이번 달' : 
                 `${targetDate.getFullYear()}년 ${targetDate.getMonth() + 1}월`) : 
                '전체 기간';
            
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-ai-icon">🤖</div>
                    <p>AI 마음돌봄이와의 대화 기록이 없습니다.</p>
                    <p>학생이 AI 상담을 진행하면 이곳에 기록이 표시됩니다.</p>
                </div>
            `;
            return;
        }

        // AI 상담 기록 카드 생성 (오늘마음 날씨 탭의 카드 재사용)
        const cardPromises = sessions.map(async (session) => {
            return window.createAIChatStudentCard ? 
                await window.createAIChatStudentCard(session) : 
                createSimpleAIChatCard(session);
        });
        
        const cards = await Promise.all(cardPromises);

        container.innerHTML = `
            <div class="ai-chat-records-grid">
                ${cards.join('')}
            </div>
        `;

    } catch (error) {
        console.error('AI 상담 기록 로드 오류:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>⚠️ AI 상담 기록을 불러올 수 없습니다.</p>
                <p>잠시 후 다시 시도해주세요.</p>
            </div>
        `;
    }
}

/**
 * 간단한 AI 상담 카드 생성 (fallback)
 */
function createSimpleAIChatCard(session) {
    const startTime = new Date(session.startTime);
    const dateString = startTime.toLocaleDateString('ko-KR', { 
        month: 'short', 
        day: 'numeric',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // 감정 컨텍스트 정보
    const emotionInfo = session.emotionContext ? `
        <div class="emotion-context">
            <span class="emotion-badge">
                ${session.emotionContext.emotion} (강도: ${session.emotionContext.intensity})
            </span>
        </div>
    ` : '';

    // 대화 요약
    let summary = '대화 내용이 없습니다.';
    if (session.emotionContext && session.emotionContext.reason) {
        const reason = session.emotionContext.reason;
        summary = reason.length > 50 ? reason.substring(0, 50) + '...' : reason;
    } else if (session.messages && session.messages.length > 0) {
        const userMessages = session.messages.filter(msg => msg.role === 'user');
        if (userMessages.length > 0) {
            const firstMessage = userMessages[0].content;
            summary = firstMessage.length > 50 ? firstMessage.substring(0, 50) + '...' : firstMessage;
        }
    }

    return `
        <div class="simple-ai-chat-card">
            <div class="card-header">
                <div class="ai-icon">🤖</div>
                <div class="session-time">${dateString}</div>
            </div>
            ${emotionInfo}
            <div class="chat-summary">
                <p>${summary}</p>
            </div>
            <div class="card-actions">
                <button class="btn-small" onclick="viewAIChatSession('${session.id}')">
                    대화 내용 보기
                </button>
            </div>
        </div>
    `;
}

/**
 * 상담 데이터 로딩 상태 표시
 */
function showCounselingLoadingState() {
    const summaryCards = document.getElementById('compact-counseling-stats');
    const recordsContainer = document.getElementById('counseling-records-container');
    
    if (summaryCards) {
        const cards = summaryCards.querySelectorAll('.compact-stat-card .stat-value');
        cards.forEach(card => {
            card.textContent = '로딩...';
        });
    }
    
    if (recordsContainer) {
        recordsContainer.innerHTML = `
            <h4>📋 상담 기록</h4>
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>상담 기록을 불러오는 중...</p>
            </div>
        `;
    }
}

/**
 * 상담 데이터 에러 상태 표시
 */
function showCounselingDataError(error) {
    const summaryCards = document.getElementById('compact-counseling-stats');
    const recordsContainer = document.getElementById('counseling-records-container');
    
    console.error('상담 데이터 에러:', error);
    
    if (summaryCards) {
        const cards = summaryCards.querySelectorAll('.compact-stat-card .stat-value');
        cards.forEach(card => {
            card.textContent = '오류';
        });
    }
    
    if (recordsContainer) {
        recordsContainer.innerHTML = `
            <h4>📋 상담 기록</h4>
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <p>상담 기록을 불러올 수 없습니다.</p>
                <p class="error-detail">${error.message || '알 수 없는 오류가 발생했습니다.'}</p>
                <button class="btn btn-primary" onclick="loadMonthlyCounselingData(CounselingDetailState.selectedStudent)">
                    다시 시도
                </button>
            </div>
        `;
    }
}

// 전역 함수 및 변수 노출
window.changeAIRecordsMonth = changeAIRecordsMonth;
window.loadAIChatRecords = loadAIChatRecords;
window.aiRecordsCurrentDate = aiRecordsCurrentDate;
window.showCounselingLoadingState = showCounselingLoadingState;
window.showCounselingDataError = showCounselingDataError;
window.ensureCounselingDataLoaded = ensureCounselingDataLoaded;
window.loadMonthlyWorryActivity = loadMonthlyWorryActivity;
window.loadMonthlyCounselingData = loadMonthlyCounselingData;