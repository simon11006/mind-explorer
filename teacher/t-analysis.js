/**
 * 마음탐험대 - 감정 분석 탭 (장기 트렌드 & 전략적 인사이트)
 * 파일: teacher/t-analysis.js
 * 
 * 주요 기능:
 * - 장기 트렌드 분석 (3월부터 현재까지)
 * - 감정 패턴별 학생 분류
 * - 교육적 인사이트 & AI 예측
 * - 과거 데이터 네비게이션
 */

// 감정 분석 전용 상태 관리
window.AnalysisModule = window.AnalysisModule || {};
window.AnalysisModule.state = {
    currentView: 'month', // 'month' 또는 'week'
    selectedDate: new Date(), // 현재 선택된 월/주
    minDate: new Date(new Date().getFullYear(), 2, 1), // 올해 3월 1일
    maxDate: new Date(), // 현재 날짜
    emotionData: [],
    students: [],
    longTermAnalysis: null,
    studentProfiles: {},
    isLoading: false
};

// 차트 인스턴스 관리
window.AnalysisModule.charts = {
    positivityTrend: null,
    weekdayPattern: null,
    riskTrend: null,
    emotionDistribution: null
};

/**
 * 감정 분석 탭 렌더링 (메인 함수) - 개선된 버전
 */
async function renderAnalysisTab() {
    console.log('🔍 감정분석 탭 렌더링 시작');
    const contentArea = document.getElementById('tab-content');

    try {
        // Firebase 연결 상태 확인
        if (!window.db || !window.collection || !window.getDocs) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다. 페이지를 새로고침해주세요.');
        }

        // AI 전략 생성 플래그 초기화 (탭 로드 시)
        window.AnalysisModule.state.aiStrategyGenerating = false;
        delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
        console.log('📂 감정분석 탭 로드 - AI 플래그 초기화');
        
        // 콘텐츠 영역 최소 높이 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
        
        // 기본 정보 설정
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

        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        const school = TeacherDashboard.isAdminMode ? (filters.school || teacherInfo.school || '') : (teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || teacherInfo.grade || '') : (teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || teacherInfo.class || '') : (teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="analysis-container" style="min-height: calc(100vh - 250px);">
                    <div class="analysis-header">
                        <div class="header-content">
                            <div class="title-section">
                                <h2 class="page-title">
                                    <i class='bx bx-bar-chart-alt-2'></i> 감정 분석
                                </h2>
                                <p class="page-subtitle">우리 반 학생들의 감정 패턴을 분석해보세요</p>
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

        console.log('🔍 적용된 필터:', { school, grade, classNum });

        // 학생 목록 로드
        console.log('📊 학생 목록 로드 시작...');
        window.AnalysisModule.state.students = await getStudentsByClass(school, grade, classNum);
        console.log(`📊 학생 목록 로드 완료: ${window.AnalysisModule.state.students.length}명`);

        // HTML 구조 생성
        contentArea.innerHTML = createAnalysisHTML();

        // 초기 데이터 로드
        console.log('📊 감정분석 데이터 로드 시작...');
        await loadAnalysisData();

        // 이벤트 리스너 설정
        setupAnalysisEvents();

        console.log('✅ 감정분석 탭 렌더링 완료');

    } catch (error) {
        console.error('❌ 감정 분석 탭 로드 오류:', error);
        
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
                <h3>감정 분석을 불러올 수 없어요</h3>
                <p class="error-message">${errorMessage}</p>
                <p class="error-solution">${solution}</p>
                <div class="error-actions">
                    <button class="btn btn-primary" onclick="renderAnalysisTab()" style="margin-right: 10px;">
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
 * HTML 구조 생성
 */
function createAnalysisHTML() {
    return `
        <div class="analysis-container" style="min-height: calc(100vh - 250px);">
            <!-- 헤더 -->
            <div class="analysis-header teacher-header-unified app-shell__teacher-header">
                <div class="header-content">
                    <div class="title-section">
                        <h2 class="page-title">
                            <i class='bx bx-trending-up'></i> 감정 분석 - 장기 트렌드
                        </h2>
                        <p class="page-subtitle">학급의 감정 패턴을 깊이 분석하여 교육적 인사이트를 제공합니다</p>
                    </div>
                </div>
                <div class="header-actions">
                    <button class="btn btn-primary btn-sm download-btn" onclick="window.downloadAnalysisScreenshot()" title="결과 다운로드">
                        <i class='bx bx-download'></i> 결과 다운로드
                    </button>
                </div>
            </div>

            <!-- 1. 장기 트렌드 대시보드 -->
            <div class="trend-dashboard section-card" style="margin-bottom: 10px;">
                <h3 class="section-title">
                    <i class='bx bx-line-chart'></i> 장기 트렌드 대시보드
                </h3>

               <!-- 핵심 지표 카드 -->
               <div class="key-metrics" id="key-metrics" style="margin-bottom: 10px;">
                   <div class="loading-container">
                       <div class="loading-spinner"></div>
                   </div>
               </div>

                <!-- 트렌드 차트들 -->
                <div class="trend-charts" style="margin-bottom: 10px;">
                    <!-- 긍정률 변화 추이 -->
                    <div class="chart-container">
                        <h4 class="chart-title" id="positivity-chart-title">📈 긍정률 변화 추이 (최근 6개월)</h4>
                        <div class="chart-canvas-container">
                            <canvas id="positivity-trend-chart"></canvas>
                        </div>
                    </div>

                    <!-- 위험 신호 발생 빈도 -->
                    <div class="chart-container">
                        <h4 class="chart-title">🚨 위험 신호 발생 빈도 (최근 6개월)</h4>
                        <div class="chart-canvas-container">
                            <canvas id="risk-trend-chart"></canvas>
                    </div>
                    </div>

                    <!-- 요일별/일별 감정 패턴 -->
                    <div class="chart-container">
                        <h4 class="chart-title" id="pattern-chart-title">📅 요일별 감정 패턴 (최근 1개월)</h4>
                        <div class="chart-canvas-container">
                            <canvas id="weekday-pattern-chart"></canvas>
                        </div>
                    </div>            

                   <!-- 월별 감정 분포 차트 -->
                   <div class="chart-container">
                       <div class="emotion-chart-header">
                           <h4 class="chart-title">🎭 월별 감정분포 현황</h4>
                           <div class="month-navigator">
                               <button id="prev-emotion-month" class="nav-btn" onclick="changeEmotionMonth(-1)">◀</button>
                               <span id="current-emotion-month" class="current-month">6월</span>
                               <button id="next-emotion-month" class="nav-btn" onclick="changeEmotionMonth(1)">▶</button>
                           </div>
                       </div>
                       <div class="chart-canvas-container">
                           <canvas id="emotion-distribution-chart"></canvas>
                       </div>
                   </div>
                </div>
            </div>

            <!-- 2. 감정 패턴별 학생 분류 -->
            <div class="student-profiles section-card">
                <h3 class="section-title">
                    👥 감정 패턴별 학생 분류 <span class="period-indicator">(최근 1개월)</span>
                </h3>

                <!-- 패턴별 탭 메뉴 -->
                <div class="profile-tabs">
                    <button class="profile-tab-btn active" data-tab="at-risk" onclick="showPatternTab('at-risk')">
                        🔴 위험형 <span class="criteria-btn" onclick="event.stopPropagation(); showCriteria('at-risk')" title="분류 기준 보기">❓</span>
                    </button>
                    <button class="profile-tab-btn" data-tab="attention" onclick="showPatternTab('attention')">
                        🟡 관심형 <span class="criteria-btn" onclick="event.stopPropagation(); showCriteria('attention')" title="분류 기준 보기">❓</span>
                    </button>
                    <button class="profile-tab-btn" data-tab="improving" onclick="showPatternTab('improving')">
                        📈 개선형 <span class="criteria-btn" onclick="event.stopPropagation(); showCriteria('improving')" title="분류 기준 보기">❓</span>
                    </button>
                    <button class="profile-tab-btn" data-tab="stable" onclick="showPatternTab('stable')">
                        🟢 안정형 <span class="criteria-btn" onclick="event.stopPropagation(); showCriteria('stable')" title="분류 기준 보기">❓</span>
                    </button>
                    <button class="profile-tab-btn" data-tab="normal" onclick="showPatternTab('normal')">
                        ⚪ 일반형 <span class="criteria-btn" onclick="event.stopPropagation(); showCriteria('normal')" title="분류 기준 보기">❓</span>
                    </button>
                </div>

                <!-- 패턴별 콘텐츠 -->
                <div class="profile-content" id="profile-content">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>학생 패턴을 분석 중입니다...</p>
                    </div>
                </div>

                <!-- 위험신호 설명 (간격 조정됨) -->
                <div class="risk-explanation">
                    <p>
                        <strong>💡 위험신호란?</strong> 학생 카드에 표시되는 빨간색 숫자는 최근 한 달 내 부정 감정(슬퍼, 화가 나, 짜증나, 걱정돼)을 강도 5단계로 기록한 횟수입니다. 이는 해당 학생이 심리적 어려움을 겪고 있을 가능성을 나타내는 지표로 활용됩니다.
                    </p>
                </div>
            </div>

            <!-- 3. 맞춤형 활동 제안 (개선된 레이아웃) -->
            <div class="activity-recommendation section-card">
                <div class="activity-header">
                    <h3 class="section-title">
                        <i class='bx bx-palette' style="color: #4CAF50;"></i> 맞춤형 활동 제안
                    </h3>
                    <button class="btn btn-refresh" onclick="regenerateAIPredictions()">
                        <i class='bx bx-refresh'></i> 새로고침
                    </button>
                </div>

                <div class="activity-intro">
                    <p class="activity-description" style="margin-bottom: 4px; font-size: 1.05em;">
                        <i class='bx bx-lightbulb'></i>
                        최근 한 달 학급 감정을 분석하여 학생들의 정서적 성장을 돕는 맞춤형 활동을 제안합니다
                    </p>
                    <p class="activity-tip" style="color: #666; font-size: 0.85em; margin-top: 0; margin-bottom: 0;">
                        💡 분석 내용이 완전하지 않은 경우, 새로고침 버튼을 눌러주세요
                    </p>
                </div>

                <div class="activity-content" id="strategy-content">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>학급 상황에 맞는 활동을 분석하고 있습니다...</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * 에러 HTML 생성
 */
function createErrorHTML(errorMessage) {
    return `
        <div class="error-container" style="min-height: calc(100vh - 250px);">
            <i class='bx bx-error-circle'></i>
            <h3>감정 분석을 불러올 수 없습니다</h3>
            <p>오류: ${errorMessage}</p>
            <button class="btn btn-primary" onclick="renderAnalysisTab()">다시 시도</button>
        </div>
    `;
}

/**
 * 이벤트 리스너 설정
 */
function setupAnalysisEvents() {
    // 기간 선택 드롭다운 토글
    const periodSelector = document.getElementById('period-selector');
    const periodDropdown = document.getElementById('period-dropdown');

    if (periodSelector && periodDropdown) {
        periodSelector.addEventListener('click', () => {
            periodDropdown.classList.toggle('hidden');
            generatePeriodOptions();
        });

        // 외부 클릭시 드롭다운 닫기
        document.addEventListener('click', (e) => {
            if (!periodSelector.contains(e.target)) {
                periodDropdown.classList.add('hidden');
            }
        });
    }
}

/**
 * 분석 데이터 로드 (메인 데이터 로딩 함수)
 */
async function loadAnalysisData() {
    if (window.AnalysisModule.state.isLoading) return;

    window.AnalysisModule.state.isLoading = true;

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        const filters = TeacherDashboard.filters;
        const school = filters.school || teacherInfo.school;
        const grade = filters.grade || teacherInfo.grade;
        const classNum = filters.class || teacherInfo.class;

        // 현재 기간 표시 업데이트
        updateCurrentPeriodDisplay();

        // 1. 장기 감정 데이터 로드
        const emotionData = await loadLongTermEmotionData(school, grade, classNum);
        window.AnalysisModule.state.emotionData = emotionData;

        // 2. 장기 트렌드 분석
        const longTermAnalysis = analyzeLongTermTrends(emotionData);
        window.AnalysisModule.state.longTermAnalysis = longTermAnalysis;

        // 3. 학생별 프로파일 생성
        const studentProfiles = generateStudentProfiles(emotionData);
        window.AnalysisModule.state.studentProfiles = studentProfiles;

        // 4. UI 업데이트
        updateKeyMetrics(longTermAnalysis);
        drawAllTrendCharts(longTermAnalysis);
        updateStudentProfiles(studentProfiles);
        generateAIStrategy(longTermAnalysis, studentProfiles);

    } catch (error) {
        console.error('분석 데이터 로드 오류:', error);
        showAnalysisError(error.message);
    } finally {
        window.AnalysisModule.state.isLoading = false;
    }
}

/**
 * 장기 감정 데이터 로드
 */
async function loadLongTermEmotionData(school, grade, classNum) {
    try {
        const emotionsRef = collection(window.db, "emotions");
        const startDate = formatDate(window.AnalysisModule.state.minDate);
        const endDate = formatDate(new Date());

        // 기본 쿼리 조건
        let constraints = [
            where("date", ">=", startDate),
            where("date", "<=", endDate)
        ];

        // 필터 조건 추가
        if (school) constraints.push(where("school", "==", school));
        if (grade) constraints.push(where("grade", "==", grade));
        if (classNum) constraints.push(where("class", "==", classNum));

        const q = query(emotionsRef, ...constraints, orderBy("date", "asc"));
        const snapshot = await getDocs(q);

        const emotions = [];
        snapshot.forEach(doc => {
            emotions.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log(`로드된 감정 데이터: ${emotions.length}건`);
        return emotions;

    } catch (error) {
        console.error('장기 감정 데이터 로드 오류:', error);
        return [];
    }
}

/**
 * 장기 트렌드 분석
 */
function analyzeLongTermTrends(emotionData) {
    const analysis = {
        // 기본 통계
        totalRecords: emotionData.length,
        uniqueStudents: new Set(emotionData.map(e => e.studentNumber)).size,
        dateRange: {
            start: window.AnalysisModule.state.minDate,
            end: new Date()
        },

        // 월별 데이터
        monthlyData: {},

        // 주별 데이터  
        weeklyData: {},

        // 요일별 패턴
        weekdayPattern: {
            '월': { positive: 0, negative: 0, neutral: 0 },
            '화': { positive: 0, negative: 0, neutral: 0 },
            '수': { positive: 0, negative: 0, neutral: 0 },
            '목': { positive: 0, negative: 0, neutral: 0 },
            '금': { positive: 0, negative: 0, neutral: 0 },
            '토': { positive: 0, negative: 0, neutral: 0 },
            '일': { positive: 0, negative: 0, neutral: 0 }
        },

        // 감정 분포
        emotionDistribution: {},

        // 위험 신호 추이
        riskTrend: {},

        // 종합 점수
        overallHealth: 0,
        positivityTrend: 0, // -1: 하향, 0: 유지, 1: 상향
        currentPositivityRate: 0
    };

    // 감정 분류 정의 - 새로운 감정 포함
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

    // 감정 분포 초기화 - 새로운 감정 포함
    const allEmotions = ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'];
    allEmotions.forEach(emotion => {
        analysis.emotionDistribution[emotion] = 0;
    });

    // 최근 1개월 날짜 계산
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    // 데이터 분석
    emotionData.forEach(record => {
        const date = new Date(record.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const weekKey = getWeekKey(date);
        const weekday = weekdays[date.getDay()];

        // 요일별 패턴은 최근 1개월만 계산
        const isRecentMonth = date >= oneMonthAgo;

        // 월별 데이터 집계
        if (!analysis.monthlyData[monthKey]) {
            analysis.monthlyData[monthKey] = {
                positive: 0, negative: 0, neutral: 0, total: 0,
                riskCount: 0, participants: new Set()
            };
        }

        // 주별 데이터 집계
        if (!analysis.weeklyData[weekKey]) {
            analysis.weeklyData[weekKey] = {
                positive: 0, negative: 0, neutral: 0, total: 0,
                riskCount: 0, participants: new Set()
            };
        }

        // 위험 신호 추이 초기화
        if (!analysis.riskTrend[monthKey]) {
            analysis.riskTrend[monthKey] = 0;
        }

        // 감정 분류 및 집계
        const emotion = record.emotion;
        const intensity = parseInt(record.intensity) || 3;

        // 감정 분포
        if (analysis.emotionDistribution.hasOwnProperty(emotion)) {
            analysis.emotionDistribution[emotion]++;
        }

        // 위험 신호 감지 (부정 감정 + 최고 강도)
        const isRisk = negativeEmotions.includes(emotion) && intensity === 5;

        if (positiveEmotions.includes(emotion)) {
            analysis.monthlyData[monthKey].positive++;
            analysis.weeklyData[weekKey].positive++;
            if (isRecentMonth) analysis.weekdayPattern[weekday].positive++;
        } else if (negativeEmotions.includes(emotion)) {
            analysis.monthlyData[monthKey].negative++;
            analysis.weeklyData[weekKey].negative++;
            if (isRecentMonth) analysis.weekdayPattern[weekday].negative++;

            if (isRisk) {
                analysis.monthlyData[monthKey].riskCount++;
                analysis.weeklyData[weekKey].riskCount++;
                analysis.riskTrend[monthKey]++;
            }
         } else if (neutralEmotions.includes(emotion)) {
                analysis.monthlyData[monthKey].neutral++;
                analysis.weeklyData[weekKey].neutral++;
                if (isRecentMonth) analysis.weekdayPattern[weekday].neutral++;
            } else {
                // 기타 감정도 중립으로 처리
                analysis.monthlyData[monthKey].neutral++;
                analysis.weeklyData[weekKey].neutral++;
                if (isRecentMonth) analysis.weekdayPattern[weekday].neutral++;
            }

        // 총계 및 참여자 수
        analysis.monthlyData[monthKey].total++;
        analysis.monthlyData[monthKey].participants.add(record.studentNumber);
        analysis.weeklyData[weekKey].total++;
        analysis.weeklyData[weekKey].participants.add(record.studentNumber);
    });

    // 현재 긍정률 계산
    const totalPositive = Object.values(analysis.emotionDistribution)
        .reduce((sum, count, index) => {
            const emotion = allEmotions[index];
            return positiveEmotions.includes(emotion) ? sum + count : sum;
        }, 0);

    analysis.currentPositivityRate = analysis.totalRecords > 0 ? 
        Math.round((totalPositive / analysis.totalRecords) * 100) : 0;

    // 이번달 참여율 계산
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const thisMonthParticipants = analysis.monthlyData[currentMonthKey] ? 
        analysis.monthlyData[currentMonthKey].participants.size : 0;

    analysis.thisMonthParticipationRate = window.AnalysisModule.state.students.length > 0 ? 
        Math.round((thisMonthParticipants / window.AnalysisModule.state.students.length) * 100) : 0;

    // 긍정률 트렌드 계산 (최근 3개월 비교)
    const recentMonths = Object.keys(analysis.monthlyData).sort().slice(-3);
    if (recentMonths.length >= 2) {
        const earlyRate = calculateMonthPositivityRate(analysis.monthlyData[recentMonths[0]]);
        const recentRate = calculateMonthPositivityRate(analysis.monthlyData[recentMonths[recentMonths.length - 1]]);

        if (recentRate > earlyRate + 5) analysis.positivityTrend = 1;
        else if (recentRate < earlyRate - 5) analysis.positivityTrend = -1;
        else analysis.positivityTrend = 0;
    }

    // 종합 건강도 점수 계산 (사용자 지정 방식)
    analysis.overallHealth = calculateOverallHealth(analysis);

    return analysis;
}

/**
 * 주 키 생성 (YYYY-WW 형식)
 */
function getWeekKey(date) {
    const year = date.getFullYear();
    const firstDay = new Date(year, 0, 1);
    const weekNumber = Math.ceil(((date - firstDay) / 86400000 + firstDay.getDay() + 1) / 7);
    return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

/**
 * 월별 긍정률 계산
 */
function calculateMonthPositivityRate(monthData) {
    const total = monthData.positive + monthData.negative + monthData.neutral;
    return total > 0 ? Math.round((monthData.positive / total) * 100) : 0;
}

/**
 * 종합 건강도 점수 계산 (사용자 지정 방식)
 */
function calculateOverallHealth(analysis) {
    // 학생이 없거나 감정 기록이 없는 경우 0 반환
    if (!window.AnalysisModule.state.students || window.AnalysisModule.state.students.length === 0) {
        return 0;
    }
    
    if (!analysis.totalRecords || analysis.totalRecords === 0) {
        return 0;
    }

    // 사용자 지정 5단계 계산 방법 (최근 1개월, 주말 제외)
    
    // 1단계: 감정 안전성 (30점) 🛡️
    const safetyScore = calculateSafetyScore(analysis);
    
    // 2단계: 참여 활발성 (25점) 🙋‍♀️
    const participationScore = calculateParticipationScore(analysis);
    
    // 3단계: 긍정도 (25점) 😊
    const positivityScore = calculatePositivityScore(analysis);
    
    // 4단계: 감정 다양성 (10점) 🎨
    const diversityScore = calculateDiversityScore(analysis);
    
    // 5단계: 꾸준함 (10점) 📅
    const consistencyScore = calculateConsistencyScoreWeekdays(analysis);
    
    // 최종 점수 계산 (0-100점)
    const finalScore = safetyScore + participationScore + positivityScore + diversityScore + consistencyScore;
    
    return Math.max(0, Math.min(100, Math.round(finalScore)));
}

/**
 * 1단계: 감정 안전성 점수 계산 (30점)
 * 계산식: 30점 - (위험신호 개수 × 1점) = 점수 (최소 0점)
 */
function calculateSafetyScore(analysis) {
    // 위험 신호 계산: 슬픔, 화남, 무서움 등 부정 감정의 지속 패턴
    const riskEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    
    // 최근 1개월간 위험 신호 개수 계산
    let riskSignalCount = 0;
    
    // 위험 신호는 부정 감정 + 강도 5로 정의
    Object.values(analysis.riskTrend || {}).forEach(count => {
        riskSignalCount += count;
    });
    
    // 계산식 적용: 30점 - (위험신호 × 1점)
    const safetyScore = Math.max(0, 30 - (riskSignalCount * 1));
    
    return safetyScore;
}

/**
 * 2단계: 참여 활발성 점수 계산 (25점)
 * 계산식: 참여율(%) × 0.25 = 점수
 */
function calculateParticipationScore(analysis) {
    const studentCount = window.AnalysisModule.state.students.length;
    if (studentCount === 0) return 0;
    
    // 참여율 계산 (주말 제외한 최근 1개월 기준)
    const participationRate = (analysis.uniqueStudents / studentCount) * 100;
    
    // 계산식 적용: 참여율(%) × 0.25
    const participationScore = Math.min(25, participationRate * 0.25);
    
    return participationScore;
}

/**
 * 3단계: 긍정도 점수 계산 (25점)
 * 계산식: (긍정감정% + 중립감정%) × 0.25 = 점수
 */
function calculatePositivityScore(analysis) {
    if (analysis.totalRecords === 0) return 0;
    
    // 긍정 + 중립 감정 비율 계산
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    
    let positiveCount = 0;
    let neutralCount = 0;
    
    Object.entries(analysis.emotionDistribution || {}).forEach(([emotion, count]) => {
        if (positiveEmotions.includes(emotion)) {
            positiveCount += count;
        } else if (neutralEmotions.includes(emotion)) {
            neutralCount += count;
        }
    });
    
    const positiveNeutralRate = ((positiveCount + neutralCount) / analysis.totalRecords) * 100;
    
    // 계산식 적용: (긍정감정% + 중립감정%) × 0.25
    const positivityScore = Math.min(25, positiveNeutralRate * 0.25);
    
    return positivityScore;
}

/**
 * 4단계: 감정 다양성 점수 계산 (10점)
 * 계산식: 표현된 감정 종류 수 × 2 = 점수 (최대 10점)
 */
function calculateDiversityScore(analysis) {
    // 표현된 감정 종류 수 계산
    const expressedEmotionTypes = Object.keys(analysis.emotionDistribution || {}).filter(emotion => {
        return analysis.emotionDistribution[emotion] > 0;
    }).length;
    
    // 계산식 적용: 표현된 감정 종류 수 × 2 (최대 10점)
    const diversityScore = Math.min(10, expressedEmotionTypes * 2);
    
    return diversityScore;
}

/**
 * 5단계: 꾸준함 점수 계산 (10점) - 주말 제외
 * 계산식: 연속 참여 일수 비율 × 10 = 점수
 */
function calculateConsistencyScoreWeekdays(analysis) {
    // 최근 1개월간 평일(월-금)만 계산
    const today = new Date();
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    // 평일 개수 계산 (주말 제외)
    let weekdayCount = 0;
    let recordedWeekdays = 0;
    
    const current = new Date(oneMonthAgo);
    const recordedDates = new Set();
    
    // 기록된 날짜들을 Set에 추가 (월별 데이터에서 추정)
    Object.entries(analysis.monthlyData || {}).forEach(([monthKey, data]) => {
        const [year, month] = monthKey.split('-');
        const monthDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        
        if (monthDate >= oneMonthAgo) {
            // 해당 월의 기록 수를 기반으로 활동 날짜 수 추정
            if (data.total > 0) {
                const estimatedDays = Math.min(22, Math.ceil(data.total / 1.5)); // 평일 기준 추정
                for (let i = 0; i < estimatedDays; i++) {
                    recordedDates.add(`${monthKey}-${i}`);
                }
            }
        }
    });
    
    // 최근 1개월간 평일 개수 계산
    while (current <= today) {
        const dayOfWeek = current.getDay();
        if (dayOfWeek >= 1 && dayOfWeek <= 5) { // 월요일(1) ~ 금요일(5)
            weekdayCount++;
        }
        current.setDate(current.getDate() + 1);
    }
    
    // 기록된 평일 수 (추정값)
    recordedWeekdays = Math.min(weekdayCount, recordedDates.size);
    
    if (weekdayCount === 0) return 0;
    
    // 연속 참여 일수 비율 계산
    const participationRatio = recordedWeekdays / weekdayCount;
    
    // 계산식 적용: 연속 참여 일수 비율 × 10
    const consistencyScore = Math.min(10, participationRatio * 10);
    
    return consistencyScore;
}

/**
 * 꾸준함 점수 계산 (지속적인 감정 기록 패턴)
 */
function calculateConsistencyScore(analysis) {
    // 최근 30일간 일별 기록 분포 확인
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // 최근 30일 중 감정 기록이 있는 날짜 계산
    const recordDays = new Set();
    
    // 월별 데이터에서 최근 1개월 범위의 기록 추출
    Object.entries(analysis.monthlyData || {}).forEach(([monthKey, data]) => {
        const [year, month] = monthKey.split('-');
        const monthDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        
        // 최근 1개월 범위에 포함되는 월인지 확인
        if (monthDate >= thirtyDaysAgo) {
            // 해당 월에 기록이 있으면 기록일 수 추정 (실제 일별 데이터가 없으므로 근사치)
            if (data.total > 0) {
                // 월별 총 기록 수를 기반으로 활동일 수 추정 (주 5일 × 4주 = 20일 최대)
                const estimatedActiveDays = Math.min(20, Math.ceil(data.total / 2)); // 하루 평균 2개 기록 가정
                for (let i = 0; i < estimatedActiveDays; i++) {
                    recordDays.add(i); // 단순 카운트용
                }
            }
        }
    });
    
    const activeDays = recordDays.size;
    const maxPossibleDays = 20; // 월-금, 4주 기준
    
    // 꾸준함 점수 계산
    if (activeDays === 0) return 0;
    
    let consistencyScore = 0;
    
    // 활동일 비율에 따른 점수 (0-7점)
    const activityRatio = activeDays / maxPossibleDays;
    consistencyScore += Math.min(7, activityRatio * 7);
    
    // 참여 학생 분산도 (0-3점) - 특정 학생만 계속 기록하지 않고 고르게 참여하는지
    const uniqueStudents = analysis.uniqueStudents || 1;
    const totalStudents = window.AnalysisModule.state.students.length;
    const participationSpread = totalStudents > 0 ? uniqueStudents / totalStudents : 0;
    
    if (participationSpread >= 0.7) consistencyScore += 3; // 70% 이상 참여
    else if (participationSpread >= 0.5) consistencyScore += 2; // 50% 이상 참여
    else if (participationSpread >= 0.3) consistencyScore += 1; // 30% 이상 참여
    
    return Math.min(10, Math.round(consistencyScore));
}

/**
 * 평일 개수 계산 함수
 */
function countWeekdays(startDate, endDate) {
    let count = 0;
    const current = new Date(startDate);

    while (current <= endDate) {
        const dayOfWeek = current.getDay();
        // 월요일(1) ~ 금요일(5)만 카운트
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
            count++;
        }
        current.setDate(current.getDate() + 1);
    }

    return count;
}

/**
 * 학생별 프로파일 생성
 */
function generateStudentProfiles(emotionData) {
    const profiles = {};
    const students = window.AnalysisModule.state.students;

    // 최근 30일 기준 날짜 계산
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 학생별 기본 프로파일 초기화
    students.forEach(student => {
        profiles[student.number] = {
            number: student.number,
            name: student.name,
            records: [],
            recentRecords: [], // 최근 30일 기록
            statistics: {
                totalRecords: 0,
                positiveCount: 0,
                negativeCount: 0,
                neutralCount: 0,
                recentPositiveCount: 0, // 최근 30일 긍정
                recentNegativeCount: 0, // 최근 30일 부정
                recentNeutralCount: 0,  // 최근 30일 중립
                averageIntensity: 0,
                dominantEmotion: null,
                riskCount: 0, // 최근 30일 위험 신호
                participationRate: 0
            },
            trends: {
                recentTrend: 0, // -1: 악화, 0: 유지, 1: 개선
                consistency: 0, // 0-100: 일관성 점수
                lastEmotionDate: null
            },
            classification: 'normal', // 'attention', 'improving', 'stable', 'at-risk'
            timeline: []
        };
    });

    // 감정 데이터 분석
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];

    emotionData.forEach(record => {
        const studentNumber = record.studentNumber;
        if (!profiles[studentNumber]) return;

        const profile = profiles[studentNumber];
        const emotion = record.emotion;
        const intensity = parseInt(record.intensity) || 3;
        const date = new Date(record.date);
        const isRecentMonth = date >= thirtyDaysAgo;

        // 전체 기록 추가
        profile.records.push(record);
        profile.statistics.totalRecords++;

        // 최근 30일 기록 추가
        if (isRecentMonth) {
            profile.recentRecords.push(record);
        }

        // 전체 감정 분류
        if (positiveEmotions.includes(emotion)) {
            profile.statistics.positiveCount++;
            if (isRecentMonth) profile.statistics.recentPositiveCount++;
        } else if (negativeEmotions.includes(emotion)) {
            profile.statistics.negativeCount++;
            if (isRecentMonth) profile.statistics.recentNegativeCount++;

            // 위험 신호 (최근 30일만, 부정 감정 + 높은 강도)
            if (isRecentMonth && intensity === 5) {
                profile.statistics.riskCount++;
            }
            } else if (neutralEmotions.includes(emotion)) {
                profile.statistics.neutralCount++;
                if (isRecentMonth) profile.statistics.recentNeutralCount++;
            } else {
                // 기타 감정도 중립으로 처리
                profile.statistics.neutralCount++;
                if (isRecentMonth) profile.statistics.recentNeutralCount++;
            }

        // 타임라인 항목 추가
        profile.timeline.push({
            date: record.date,
            emotion: emotion,
            intensity: intensity,
            reason: record.reason || '',
                            isRisk: negativeEmotions.includes(emotion) && intensity === 5 && isRecentMonth
        });

        // 최근 감정 날짜 업데이트
        if (!profile.trends.lastEmotionDate || date > new Date(profile.trends.lastEmotionDate)) {
            profile.trends.lastEmotionDate = record.date;
        }
    });

    // 학생별 통계 및 분류 계산 (최근 30일 기준)
    Object.values(profiles).forEach(profile => {
        if (profile.statistics.totalRecords > 0) {
            // 평균 강도 계산 (전체 기간)
            const totalIntensity = profile.records.reduce((sum, r) => sum + (parseInt(r.intensity) || 3), 0);
            profile.statistics.averageIntensity = (totalIntensity / profile.statistics.totalRecords).toFixed(1);

            // 주요 감정 찾기 (최근 30일 기준)
            const emotionCounts = {};
            (profile.recentRecords || []).forEach(r => {
                emotionCounts[r.emotion] = (emotionCounts[r.emotion] || 0) + 1;
            });

            let maxCount = 0;
            Object.entries(emotionCounts).forEach(([emotion, count]) => {
                if (count > maxCount) {
                    maxCount = count;
                    profile.statistics.dominantEmotion = emotion;
                }
            });

            // 전체 감정이 없으면 전체 기간에서 찾기
            if (!profile.statistics.dominantEmotion) {
                const allEmotionCounts = {};
                profile.records.forEach(r => {
                    allEmotionCounts[r.emotion] = (allEmotionCounts[r.emotion] || 0) + 1;
                });
                let allMaxCount = 0;
                Object.entries(allEmotionCounts).forEach(([emotion, count]) => {
                    if (count > allMaxCount) {
                        allMaxCount = count;
                        profile.statistics.dominantEmotion = emotion;
                    }
                });
            }

            // 참여율 계산 (처음 기록일 vs 30일 중 더 최근 날짜 기준)
            let participationStartDate = thirtyDaysAgo;

            // 처음 기록한 날짜 찾기
            if (profile.records.length > 0) {
                const sortedRecords = [...profile.records].sort((a, b) => new Date(a.date) - new Date(b.date));
                const firstRecordDate = new Date(sortedRecords[0].date);

                // 처음 기록일이 30일보다 최근이면 처음 기록일을 기준으로 함
                if (firstRecordDate > thirtyDaysAgo) {
                    participationStartDate = firstRecordDate;
                }
            }

            const weekdaysInPeriod = countWeekdays(participationStartDate, today);

            // 해당 기간 동안의 기록 필터링
            const periodRecords = profile.records.filter(r => {
                const recordDate = new Date(r.date);
                return recordDate >= participationStartDate && recordDate <= today;
            });

            // 참여율 = (해당 기간 기록 수 / 평일 개수) * 100, 최대 100%
            profile.statistics.participationRate = weekdaysInPeriod > 0 ? 
                Math.min(100, Math.round((periodRecords.length / weekdaysInPeriod) * 100)) : 0;

            // 최근 트렌드 계산 (부정률 증가 기준으로 변경)
            const recentRecords = profile.recentRecords || [];
            if (recentRecords.length >= 6) {
                const halfPoint = Math.floor(recentRecords.length / 2);
                const earlier = recentRecords.slice(0, halfPoint);
                const later = recentRecords.slice(halfPoint);

                const earlierNegative = earlier.filter(r => negativeEmotions.includes(r.emotion)).length;
                const laterNegative = later.filter(r => negativeEmotions.includes(r.emotion)).length;

                const earlierNegativeRate = earlier.length > 0 ? earlierNegative / earlier.length : 0;
                const laterNegativeRate = later.length > 0 ? laterNegative / later.length : 0;

                // 부정률이 20%p 이상 증가하면 하락 트렌드 (관심형 대상)
                if (laterNegativeRate > earlierNegativeRate + 0.2) profile.trends.recentTrend = -1;
                // 부정률이 20%p 이상 감소하면 상승 트렌드 (개선형 대상)
                else if (laterNegativeRate < earlierNegativeRate - 0.2) profile.trends.recentTrend = 1;
                else profile.trends.recentTrend = 0;
            }

            // 개선된 일관성 점수 계산 (감정 강도 + 감정 종류 변화 고려)
            if (recentRecords.length >= 5) {
                const intensities = recentRecords.map(r => parseInt(r.intensity) || 3);
                const emotionScores = recentRecords.map(r => {
                    if (positiveEmotions.includes(r.emotion)) return 1;
                    if (negativeEmotions.includes(r.emotion)) return -1;
                    return 0; // 중립
                });

                const intensityVariance = calculateVariance(intensities);
                const emotionVariance = calculateVariance(emotionScores);

                // 두 분산을 고려한 종합 일관성 점수 (0-100)
                const combinedVariance = (intensityVariance * 0.4) + (emotionVariance * 0.6);
                profile.trends.consistency = Math.max(0, Math.min(100, 100 - (combinedVariance * 25)));
            }

            // 학생 분류 (최근 30일 기준)
            profile.classification = classifyStudent(profile);
        }

        // 타임라인 정렬 (최신순)
        profile.timeline.sort((a, b) => new Date(b.date) - new Date(a.date));
    });

    return profiles;
}

/**
 * 분산 계산
 */
function calculateVariance(numbers) {
    const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
    const squaredDiffs = numbers.map(num => Math.pow(num - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / numbers.length;
}

/**
 * 학생 분류 (최근 30일 기준)
 */
function classifyStudent(profile) {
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
 * 현재 기간 표시 업데이트
 */
function updateCurrentPeriodDisplay() {
    const currentPeriodText = document.getElementById('current-period-text');
    if (!currentPeriodText) return;

    const selectedDate = window.AnalysisModule.state.selectedDate;
    const view = window.AnalysisModule.state.currentView;

    if (view === 'month') {
        const year = selectedDate.getFullYear();
        const month = selectedDate.getMonth() + 1;
        currentPeriodText.textContent = `${year}년 ${month}월`;
    } else {
        const weekStart = new Date(selectedDate);
        weekStart.setDate(selectedDate.getDate() - selectedDate.getDay() + 1); // 월요일
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6); // 일요일

        const startMonth = weekStart.getMonth() + 1;
        const startDay = weekStart.getDate();
        const endMonth = weekEnd.getMonth() + 1;
        const endDay = weekEnd.getDate();

        currentPeriodText.textContent = `${startMonth}/${startDay} - ${endMonth}/${endDay}`;
    }

    // 네비게이션 버튼 상태 업데이트
    updateNavigationButtons();
}

/**
 * 네비게이션 버튼 상태 업데이트
 */
function updateNavigationButtons() {
    const prevBtn = document.getElementById('prev-period');
    const nextBtn = document.getElementById('next-period');

    if (!prevBtn || !nextBtn) return;

    const selectedDate = window.AnalysisModule.state.selectedDate;
    const minDate = window.AnalysisModule.state.minDate;
    const maxDate = window.AnalysisModule.state.maxDate;

    // 이전 버튼 (최소 날짜보다 이른지 확인)
    prevBtn.disabled = selectedDate <= minDate;

    // 다음 버튼 (최대 날짜보다 늦은지 확인)  
    nextBtn.disabled = selectedDate >= maxDate;
}

/**
 * 기간 옵션 생성
 */
function generatePeriodOptions() {
    const dropdown = document.getElementById('period-dropdown');
    if (!dropdown) return;

    const view = window.AnalysisModule.state.currentView;
    const minDate = window.AnalysisModule.state.minDate;
    const maxDate = new Date();

    let options = [];

    if (view === 'month') {
        // 월별 옵션 생성
        const current = new Date(minDate);
        while (current <= maxDate) {
            const year = current.getFullYear();
            const month = current.getMonth() + 1;
            const key = `${year}-${String(month).padStart(2, '0')}`;
            const label = `${year}년 ${month}월`;

            options.push({ key, label, date: new Date(current) });
            current.setMonth(current.getMonth() + 1);
        }
    } else {
        // 주별 옵션 생성 (최근 12주)
        const current = new Date(maxDate);
        for (let i = 0; i < 12; i++) {
            const weekStart = new Date(current);
            weekStart.setDate(current.getDate() - current.getDay() + 1);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);

            const startMonth = weekStart.getMonth() + 1;
            const startDay = weekStart.getDate();
            const endMonth = weekEnd.getMonth() + 1;
            const endDay = weekEnd.getDate();

            const key = `${weekStart.getFullYear()}-W${getWeekNumber(weekStart)}`;
            const label = `${startMonth}/${startDay} - ${endMonth}/${endDay}`;

            options.unshift({ key, label, date: new Date(weekStart) });
            current.setDate(current.getDate() - 7);
        }
    }

    // HTML 생성
    dropdown.innerHTML = options.map(option => `
        <div class="period-option" onclick="selectPeriod('${option.date.toISOString()}')">
            ${option.label}
        </div>
    `).join('');
}

/**
 * 주 번호 계산
 */
function getWeekNumber(date) {
    const firstDay = new Date(date.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((date - firstDay) / 86400000 + firstDay.getDay() + 1) / 7);
    return String(weekNumber).padStart(2, '0');
}

/**
 * 핵심 지표 업데이트
 */
function updateKeyMetrics(analysis) {
    const container = document.getElementById('key-metrics');
    if (!container) return;

    // 학생이 없거나 감정 기록이 없는 경우 특별 처리
    if (!window.AnalysisModule.state.students || window.AnalysisModule.state.students.length === 0) {
        container.innerHTML = `
            <div class="no-data-message">
                <div class="no-data-icon">👥</div>
                <h3>등록된 학생이 없습니다</h3>
                <p>학생을 먼저 등록해 주세요.</p>
                <a href="#students" class="btn btn-primary" onclick="TeacherDashboard.showTab('students')">학생 관리로 이동</a>
            </div>
        `;
        return;
    }

    if (!analysis.totalRecords || analysis.totalRecords === 0) {
        container.innerHTML = `
            <div class="no-data-message">
                <div class="no-data-icon">📊</div>
                <h3>감정 기록이 없습니다</h3>
                <p>학생들의 감정 기록이 쌓이면 분석 결과를 보여드립니다.</p>
            </div>
        `;
        return;
    }

    const trendIcon = analysis.positivityTrend === 1 ? '📈' : 
                     analysis.positivityTrend === -1 ? '📉' : '➡️';

    const trendText = analysis.positivityTrend === 1 ? '상승' : 
                     analysis.positivityTrend === -1 ? '하락' : '유지';

    const healthLevel = analysis.overallHealth >= 85 ? '매우 건강' :
                       analysis.overallHealth >= 70 ? '건강함' :
                       analysis.overallHealth >= 55 ? '양호함' :
                       analysis.overallHealth >= 40 ? '관심 필요' : '개입 필요';

    const healthColor = analysis.overallHealth >= 85 ? '#4CAF50' :
                       analysis.overallHealth >= 70 ? '#8BC34A' :
                       analysis.overallHealth >= 55 ? '#CDDC39' :
                       analysis.overallHealth >= 40 ? '#FFC107' : '#F44336';

    // 이번달 참여 학생 수 및 감정 기록 수 계산
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const thisMonthParticipants = analysis.monthlyData[currentMonthKey] ? 
        analysis.monthlyData[currentMonthKey].participants.size : 0;

    const thisMonthRecords = analysis.monthlyData[currentMonthKey] ? 
        analysis.monthlyData[currentMonthKey].total : 0;

    container.innerHTML = `
        <div class="metric-card">
            <div class="metric-icon">🏆</div>
            <div class="metric-content">
                <div class="metric-value" style="color: ${healthColor}">${analysis.overallHealth}점</div>
                <div class="metric-label">
                    학급 감정 건강도 
                    <button class="health-info-btn" onclick="showHealthScoreInfo()" title="계산 방법 보기">
                        <i class='bx bx-help-circle'></i>
                    </button>
                </div>
                <div class="metric-sub">${healthLevel}</div>
            </div>
        </div>

        <div class="metric-card">
            <div class="metric-icon">😊</div>
            <div class="metric-content">
                <div class="metric-value">${analysis.currentPositivityRate}%</div>
                <div class="metric-label">현재 긍정률</div>
                <div class="metric-sub">${trendIcon} ${trendText} 추세</div>
            </div>
        </div>

        <div class="metric-card">
            <div class="metric-icon">👥</div>
            <div class="metric-content">
                <div class="metric-value">${analysis.thisMonthParticipationRate}%</div>
                <div class="metric-label">이번달 참여율</div>
                <div class="metric-sub">${thisMonthParticipants}명 참여</div>
            </div>
        </div>

        <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
                <div class="metric-value">${thisMonthRecords}건</div>
                <div class="metric-label">이번달 감정 기록</div>
                <div class="metric-sub">${currentMonth}월 기록</div>
            </div>
        </div>
    `;
}

/**
 * 모든 트렌드 차트 그리기
 */
function drawAllTrendCharts(analysis) {
    // 기존 차트 파괴
    destroyAllCharts();

    // 데이터가 없으면 차트를 그리지 않음
    if (!analysis.totalRecords || analysis.totalRecords === 0) {
        return;
    }

    drawPositivityTrendChart(analysis.monthlyData);
    drawWeekdayPatternChart(analysis.weekdayPattern);
    drawRiskTrendChart(analysis.riskTrend);
    drawEmotionDistributionChart(analysis.emotionDistribution);
}

/**
 * 모든 차트 파괴
 */
function destroyAllCharts() {
    Object.keys(window.AnalysisModule.charts).forEach(key => {
        if (window.AnalysisModule.charts[key]) {
            window.AnalysisModule.charts[key].destroy();
            window.AnalysisModule.charts[key] = null;
        }
    });
}

/**
 * 긍정률 변화 추이 차트
 */
function drawPositivityTrendChart(monthlyData) {
    const ctx = document.getElementById('positivity-trend-chart');
    if (!ctx) return;

    // 현재 날짜 기준으로 6개월 전 계산
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    // 6개월 전 날짜 계산
    let startMonth = currentMonth - 5;
    let startYear = currentYear;

    if (startMonth <= 0) {
        startMonth += 12;
        startYear -= 1;
    }

    // 3월보다 이전이면 3월부터 시작
    if (startYear < currentYear || (startYear === currentYear && startMonth < 3)) {
        startMonth = 3;
        startYear = currentYear;
    }

    // 표시할 모든 월 생성 (데이터가 없어도 포함)
    const allMonths = [];
    let tempMonth = startMonth;
    let tempYear = startYear;

    while (tempYear < currentYear || (tempYear === currentYear && tempMonth <= currentMonth)) {
        const monthKey = `${tempYear}-${String(tempMonth).padStart(2, '0')}`;
        allMonths.push(monthKey);

        tempMonth++;
        if (tempMonth > 12) {
            tempMonth = 1;
            tempYear++;
        }
    }

    // 각 월의 긍정률 계산 (데이터가 없으면 0)
    const positivityRates = allMonths.map(month => {
        const data = monthlyData[month];
        if (!data) return 0;

        const total = data.positive + data.negative + data.neutral;
        return total > 0 ? Math.round((data.positive / total) * 100) : 0;
    });

    const labels = allMonths.map(month => {
        const [year, monthNum] = month.split('-');
        return `${monthNum}월`;
    });

    window.AnalysisModule.charts.positivityTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '긍정률 (%)',
                data: positivityRates,
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#4CAF50',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `긍정률: ${context.parsed.y}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: '긍정률 (%)'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

/**
 * 요일별 감정 패턴 차트
 */
function drawWeekdayPatternChart(weekdayPattern) {
    const ctx = document.getElementById('weekday-pattern-chart');
    if (!ctx) return;

    const weekdays = ['월', '화', '수', '목', '금'];
    const positiveData = weekdays.map(day => {
        const total = weekdayPattern[day].positive + weekdayPattern[day].negative + weekdayPattern[day].neutral;
        return total > 0 ? Math.round((weekdayPattern[day].positive / total) * 100) : 0;
    });
    const negativeData = weekdays.map(day => {
        const total = weekdayPattern[day].positive + weekdayPattern[day].negative + weekdayPattern[day].neutral;
        return total > 0 ? Math.round((weekdayPattern[day].negative / total) * 100) : 0;
    });
    const neutralData = weekdays.map(day => {
        const total = weekdayPattern[day].positive + weekdayPattern[day].negative + weekdayPattern[day].neutral;
        return total > 0 ? Math.round((weekdayPattern[day].neutral / total) * 100) : 0;
    });

    // 모든 데이터의 최대값을 찾아서 Y축 최대값 계산
    const allData = [...positiveData, ...negativeData, ...neutralData];
    const maxDataValue = Math.max(...allData);
    const yAxisMax = maxDataValue + 5; // 최대값보다 5 높게 설정

    window.AnalysisModule.charts.weekdayPattern = new Chart(ctx, {
        type: 'line',
        data: {
            labels: weekdays,
            datasets: [
                {
                    label: '긍정 감정 (%)',
                    data: positiveData,
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#4CAF50',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                },
                {
                    label: '부정 감정 (%)',
                    data: negativeData,
                    borderColor: '#F44336',
                    backgroundColor: 'rgba(244, 67, 54, 0.1)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#F44336',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                },
                {
                    label: '중립 감정 (%)',
                    data: neutralData,
                    borderColor: '#9E9E9E',
                    backgroundColor: 'rgba(158, 158, 158, 0.1)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#9E9E9E',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                y: {
                    beginAtZero: true,
                    max: yAxisMax, // 동적으로 계산된 최대값 사용
                    title: {
                        display: true,
                        text: '비율 (%)'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                }
            }
        }
    });
}

/**
 * 위험 신호 발생 빈도 차트
 */
function drawRiskTrendChart(riskTrend) {
    const ctx = document.getElementById('risk-trend-chart');
    if (!ctx) return;

    // 3월부터 현재까지 모든 월 생성
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    const allMonths = [];
    for (let month = 3; month <= currentMonth; month++) {
        const monthKey = `${currentYear}-${String(month).padStart(2, '0')}`;
        allMonths.push(monthKey);
    }

    const riskCounts = allMonths.map(month => riskTrend[month] || 0);

    const labels = allMonths.map(month => {
        const [year, monthNum] = month.split('-');
        return `${monthNum}월`;
    });

    // 최대값을 데이터에 맞게 동적으로 계산
    const maxValue = Math.max(...riskCounts);
    const yAxisMax = maxValue > 0 ? Math.ceil(maxValue * 1.2) : 10; // 최대값의 120%로 설정하여 여유 공간 확보

    window.AnalysisModule.charts.riskTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '위험 신호 건수',
                data: riskCounts,
                borderColor: '#F44336',
                backgroundColor: 'rgba(244, 67, 54, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: riskCounts.map(count => 
                    count >= 5 ? '#F44336' : 
                    count >= 3 ? '#FF9800' : '#4CAF50'
                ),
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const level = context.parsed.y >= 5 ? '높음' : 
                                        context.parsed.y >= 3 ? '보통' : '낮음';
                            return `위험 신호: ${context.parsed.y}건 (${level})`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: yAxisMax, // 동적으로 계산된 최대값 사용
                    title: {
                        display: true,
                        text: '위험 신호 건수'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    // 틱 설정을 추가하여 정수값만 표시
                    ticks: {
                        stepSize: Math.max(1, Math.ceil(yAxisMax / 10)), // 적절한 간격으로 틱 설정
                        callback: function(value) {
                            return Number.isInteger(value) ? value : '';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

/**
 * 감정 분포 차트 (퍼센트 표시 추가)
 */
// 현재 표시 중인 월 상태 추가
window.AnalysisModule.state.currentEmotionMonth = new Date().getMonth() + 1;
window.AnalysisModule.state.currentEmotionYear = new Date().getFullYear();

function drawEmotionDistributionChart(emotionDistribution) {
    const ctx = document.getElementById('emotion-distribution-chart');
    if (!ctx) return;

    // 현재 월 표시 업데이트
    updateCurrentEmotionMonthDisplay();

    // 현재 선택된 월의 데이터 계산
    updateEmotionDistributionChart();
}

function updateCurrentEmotionMonthDisplay() {
    const monthDisplay = document.getElementById('current-emotion-month');
    if (!monthDisplay) return;

    const month = window.AnalysisModule.state.currentEmotionMonth;
    monthDisplay.textContent = `${month}월`;

    // 네비게이션 버튼 상태 업데이트
    const prevBtn = document.getElementById('prev-emotion-month');
    const nextBtn = document.getElementById('next-emotion-month');

    if (prevBtn && nextBtn) {
        // 3월 이전으로는 갈 수 없음
        prevBtn.disabled = month <= 3;

        // 현재 월 이후로는 갈 수 없음
        const currentMonth = new Date().getMonth() + 1;
        nextBtn.disabled = month >= currentMonth;
    }
}

function changeEmotionMonth(direction) {
    const currentMonth = new Date().getMonth() + 1;

    window.AnalysisModule.state.currentEmotionMonth += direction;

    // 범위 제한
    if (window.AnalysisModule.state.currentEmotionMonth < 3) {
        window.AnalysisModule.state.currentEmotionMonth = 3;
    }
    if (window.AnalysisModule.state.currentEmotionMonth > currentMonth) {
        window.AnalysisModule.state.currentEmotionMonth = currentMonth;
    }

    // 표시 업데이트
    updateCurrentEmotionMonthDisplay();
    updateEmotionDistributionChart();
}

/**
 * 감정 분포 월 선택 드롭다운 생성
 */
function generateEmotionMonthSelector() {
    const selector = document.getElementById('emotion-month-selector');
    if (!selector) return;

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    let options = '';
    for (let month = 3; month <= currentMonth; month++) {
        const monthKey = `${currentYear}-${String(month).padStart(2, '0')}`;
        const isSelected = month === currentMonth ? 'selected' : '';
        options += `<option value="${monthKey}" ${isSelected}>${month}월</option>`;
    }

    selector.innerHTML = options;
}

/**
 * 감정 분포 차트 업데이트
 */
function updateEmotionDistributionChart() {
    const ctx = document.getElementById('emotion-distribution-chart');
    if (!ctx) return;

    const selectedMonth = window.AnalysisModule.state.currentEmotionMonth;
    const selectedYear = window.AnalysisModule.state.currentEmotionYear;
    const selectedMonthKey = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

    // 선택된 월의 감정 데이터 필터링
    const selectedMonthEmotions = window.AnalysisModule.state.emotionData.filter(record => {
        const recordDate = new Date(record.date);
        const recordMonthKey = `${recordDate.getFullYear()}-${String(recordDate.getMonth() + 1).padStart(2, '0')}`;
        return recordMonthKey === selectedMonthKey;
    });

    // 선택된 월의 감정 분포 계산
    const selectedMonthDistribution = {};
    
    // 현재 교사의 학년 정보 가져오기
    const teacherInfo = TeacherDashboard.teacherInfo;
    const filters = TeacherDashboard.filters;
    const currentGrade = parseInt(filters.grade || teacherInfo.grade) || 4;
    
    // 학년에 따른 감정 목록 설정
    let allEmotions;
    if (currentGrade >= 5) {
        // 5-6학년: 12개 감정
        allEmotions = [
            '행복해', '편안해', '기대돼', '뿌듯해',
            '지루해', '궁금해', '피곤해', '고민돼',
            '슬퍼', '화가 나', '걱정돼', '외로워'
        ];
    } else {
        // 3-4학년: 9개 감정
        allEmotions = ['행복해', '편안해', '기대돼', '지루해', '궁금해', '피곤해', '슬퍼', '화가 나', '걱정돼'];
    }
    
    allEmotions.forEach(emotion => {
        selectedMonthDistribution[emotion] = 0;
    });

    selectedMonthEmotions.forEach(record => {
        if (selectedMonthDistribution.hasOwnProperty(record.emotion)) {
            selectedMonthDistribution[record.emotion]++;
        }
    });

    const emotions = Object.keys(selectedMonthDistribution);
    const counts = Object.values(selectedMonthDistribution);
    const colors = emotions.map(emotion => getEmotionColor(emotion));

    // 기존 차트가 있으면 파괴
    if (window.AnalysisModule.charts.emotionDistribution) {
        window.AnalysisModule.charts.emotionDistribution.destroy();
    }

    // 새 차트 생성
    window.AnalysisModule.charts.emotionDistribution = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: emotions,
            datasets: [{
                data: counts,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: -10, // 위쪽 패딩을 더 줄여서 차트를 아래로 이동
                    bottom: 20, // 아래쪽 패딩을 늘려서 차트를 더 아래로
                    left: -5,
                    right: 0
                }
            },
            plugins: {
                legend: {
                    position: 'right',
                    align: 'end', /* 범례를 아래쪽으로 이동 */
                    labels: {
                        padding: 15, /* 패딩을 더 늘려서 범례를 더 아래로 */
                        font: { size: 11 },
                        usePointStyle: true,
                        boxWidth: 12,
                        boxHeight: 12
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
                            const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                            return `${context.label}: ${context.parsed}건 (${percentage}%)`;
                        }
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                chart.data.datasets.forEach((dataset, i) => {
                    const meta = chart.getDatasetMeta(i);
                    if (!meta.hidden) {
                        meta.data.forEach((element, index) => {
                            const total = dataset.data.reduce((sum, val) => sum + val, 0);
                            const percentage = total > 0 ? ((dataset.data[index] / total) * 100).toFixed(1) : 0;

                            if (percentage >= 5) {
                                ctx.fillStyle = '#fff';
                                ctx.font = 'bold 12px Arial';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';

                                const position = element.tooltipPosition();
                                ctx.fillText(percentage + '%', position.x, position.y);
                            }
                        });
                    }
                });
            }
        }]
    });

    // 차트 생성 후 컨테이너 스타일 강제 적용 (요일별 감정패턴과 완전히 동일하게)
    setTimeout(() => {
        const chartContainer = ctx.closest('.chart-canvas-container');
        if (chartContainer) {
            chartContainer.style.height = '260px'; // 컨테이너 크기에 맞춰 캔버스 높이 증가
            chartContainer.style.position = 'relative';
            chartContainer.style.width = '100%';
            chartContainer.style.order = '2';
            chartContainer.style.boxSizing = 'border-box';
            chartContainer.style.minHeight = '260px'; // 컨테이너 크기에 맞춰 최소 높이 증가
            chartContainer.style.display = 'flex';
            chartContainer.style.alignItems = 'flex-start'; // 위쪽 정렬로 강제 설정
            chartContainer.style.justifyContent = 'center';
            chartContainer.style.paddingTop = '0px'; // 위쪽 패딩 제거
        }
        
        // 캔버스 자체 스타일 적용 - 크기 300px로 고정
        ctx.style.width = '300px'; // 고정 너비 300px
        ctx.style.height = '300px'; // 고정 높이 300px
        ctx.style.maxWidth = '300px'; // 최대 너비 제한
        ctx.style.maxHeight = '300px'; // 최대 높이 제한
        ctx.style.marginTop = '-15px'; // 위쪽 마진을 더 줄여서 아래로 이동
        ctx.style.position = 'relative';
        ctx.style.top = '-10px'; // 위쪽 이동량을 더 줄임
        ctx.style.transform = 'translateY(-5px)'; // CSS 변환 이동량을 더 줄임
        ctx.style.alignSelf = 'flex-start'; // 위쪽 정렬
        
        // 캔버스의 부모 컨테이너도 조정 (요일별 감정패턴과 완전히 동일하게)
        const parentContainer = ctx.closest('.chart-container');
        if (parentContainer) {
            parentContainer.style.background = '#f8f9fa'; // 요일별 감정패턴과 동일한 배경색
            parentContainer.style.borderRadius = '10px'; // 요일별 감정패턴과 동일한 테두리
            parentContainer.style.border = '1px solid #e0e0e0'; // 요일별 감정패턴과 동일한 테두리
            parentContainer.style.height = '320px'; // 크기를 늘려서 조정
            parentContainer.style.minHeight = '320px'; // 크기를 늘려서 조정
            parentContainer.style.padding = '12px'; // 요일별 감정패턴과 동일한 패딩
            parentContainer.style.overflow = 'hidden'; // 요일별 감정패턴과 동일하게 hidden
            parentContainer.style.boxSizing = 'border-box';
            parentContainer.style.position = 'relative';
            parentContainer.style.display = 'flex';
            parentContainer.style.flexDirection = 'column';
            parentContainer.style.justifyContent = 'flex-start';
            parentContainer.style.alignItems = 'stretch';
            
            // 감정분포 차트 전용 클래스 추가
            parentContainer.classList.add('emotion-distribution-container');
        }
        
        // 차트 헤더 여백 조정 - 요일별 감정패턴과 비슷한 여백으로
        const chartHeader = parentContainer.querySelector('.emotion-chart-header');
        if (chartHeader) {
            chartHeader.style.marginBottom = '8px'; // 헤더 아래 여백을 요일별 감정패턴과 비슷하게
            chartHeader.style.marginTop = '0px'; // 헤더 위 여백을 기본값으로
            chartHeader.style.paddingTop = '0px'; // 위쪽 패딩 제거
            chartHeader.style.paddingBottom = '0px'; // 아래쪽 패딩도 제거
            chartHeader.style.position = 'relative'; // 상대 위치 설정
            chartHeader.style.top = '0px'; // 추가 이동 제거
        }
    }, 100);
}

/**
 * 학생 프로파일 업데이트
 */
function updateStudentProfiles(studentProfiles) {
    // 학생이 없거나 감정 기록이 없는 경우 처리
    if (!window.AnalysisModule.state.students || window.AnalysisModule.state.students.length === 0) {
        const profileContent = document.getElementById('profile-content');
        if (profileContent) {
            profileContent.innerHTML = `
                <div class="no-data-message">
                    <div class="no-data-icon">👥</div>
                    <h3>등록된 학생이 없습니다</h3>
                    <p>학생을 먼저 등록해 주세요.</p>
                    <a href="#students" class="btn btn-primary" onclick="TeacherDashboard.showTab('students')">학생 관리로 이동</a>
                </div>
            `;
        }
        return;
    }

    const hasData = Object.values(studentProfiles).some(profile => profile.statistics.totalRecords > 0);
    if (!hasData) {
        const profileContent = document.getElementById('profile-content');
        if (profileContent) {
            profileContent.innerHTML = `
                <div class="no-data-message">
                    <div class="no-data-icon">📊</div>
                    <h3>감정 기록이 없습니다</h3>
                    <p>학생들의 감정 기록이 쌓이면 학생별 패턴 분석을 보여드립니다.</p>
                </div>
            `;
        }
        return;
    }

    // 기본적으로 위험형 학생 탭을 표시
    showPatternTab('at-risk');
}

/**
 * 패턴 탭 표시
 */
function showPatternTab(patternType) {
    // 탭 버튼 활성화
    document.querySelectorAll('.profile-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === patternType) {
            btn.classList.add('active');
        }
    });

    const content = document.getElementById('profile-content');
    if (!content) return;

    const profiles = window.AnalysisModule.state.studentProfiles;
    showPatternStudents(content, profiles, patternType);
}

/**
 * 패턴별 학생 표시
 */
function showPatternStudents(container, profiles, patternType) {
    const patternStudents = Object.values(profiles).filter(p => p.classification === patternType);

    // 패턴별 정보
    const patternInfo = {
        'at-risk': {
            name: '위험형',
            icon: '🔴',
            description: '즉시 관심과 지원이 필요한 학생들입니다',
            emptyMessage: '현재 위험형으로 분류된 학생이 없습니다'
        },
        'attention': {
            name: '관심형',
            icon: '🟡',
            description: '지속적인 관찰과 관심이 필요한 학생들입니다',
            emptyMessage: '현재 관심형으로 분류된 학생이 없습니다'
        },
        'improving': {
            name: '개선형',
            icon: '📈',
            description: '최근 긍정적인 변화를 보이고 있는 학생들입니다',
            emptyMessage: '현재 개선형으로 분류된 학생이 없습니다'
        },
        'stable': {
            name: '안정형',
            icon: '🟢',
            description: '일관되게 안정적인 감정 상태를 유지하는 학생들입니다',
            emptyMessage: '현재 안정형으로 분류된 학생이 없습니다'
        },
        'normal': {
            name: '일반형',
            icon: '⚪',
            description: '평균적인 감정 상태를 보이는 학생들입니다',
            emptyMessage: '현재 일반형으로 분류된 학생이 없습니다'
        }
    };

    const info = patternInfo[patternType];

    if (patternStudents.length === 0) {
        container.innerHTML = `
            <div class="no-pattern-students">
                <div class="no-pattern-content">
                    <div class="pattern-status-icon">${info.icon}</div>
                    <div class="pattern-status-text">
                        <h4 class="pattern-status-title">${info.emptyMessage}</h4>
                        <p class="pattern-status-desc">${info.description}</p>
                    </div>
                </div>
                <div class="pattern-status-badge ${patternType}">
                    <span class="badge-text">${info.name} 0명</span>
                </div>
            </div>
        `;
        return;
    }

    // 우선순위별 정렬
    patternStudents.sort((a, b) => {
        if (patternType === 'at-risk') {
            return b.statistics.riskCount - a.statistics.riskCount;
        } else if (patternType === 'improving') {
            return b.statistics.positiveCount - a.statistics.positiveCount;
        } else {
            return b.statistics.totalRecords - a.statistics.totalRecords;
        }
    });

    container.innerHTML = `
        <div class="pattern-students">
            <div class="section-header">
                <h4>${info.icon} ${info.name} (${patternStudents.length}명)</h4>
                <p>${info.description}</p>
            </div>

            <div class="students-grid">
                ${patternStudents.map(student => `
                    <div class="emotion-analysis-student-card ${student.classification}">
                        <div class="emotion-analysis-card-header">
                            <div class="emotion-analysis-name-area">
                                <h5 class="emotion-analysis-name-text">${student.number}번 ${student.name}</h5>
                                <span class="emotion-analysis-classification-tag ${student.classification}">
                                    ${info.icon} ${info.name}
                                </span>
                            </div>
                        </div>
                        <div class="emotion-analysis-risk-indicator">
                            <span class="emotion-analysis-risk-count ${student.statistics.riskCount === 0 ? 'no-risk' : ''}">위험신호: ${student.statistics.riskCount}건</span>
                        </div>

                        <div class="emotion-analysis-card-body">
                            <div class="emotion-analysis-stats-row-compact">
                                <span class="emotion-analysis-stat-compact">참여율: <strong class="${student.statistics.participationRate < 50 ? 'low' : ''}">${student.statistics.participationRate}%</strong></span>
                                <span class="emotion-analysis-stat-separator">|</span>
                                <span class="emotion-analysis-stat-compact">주요감정: <strong>${student.statistics.dominantEmotion ? 
                                    `${getEmotionIcon(student.statistics.dominantEmotion)} ${student.statistics.dominantEmotion}` : 
                                    '기록없음'}</strong></span>
                                <span class="emotion-analysis-stat-separator">|</span>
                                <span class="emotion-analysis-stat-compact">총기록: <strong>${student.statistics.recentPositiveCount + student.statistics.recentNegativeCount + student.statistics.recentNeutralCount}건</strong></span>
                            </div>

                            ${(student.statistics.recentPositiveCount + student.statistics.recentNegativeCount + student.statistics.recentNeutralCount) > 0 ? `
                                <div class="emotion-analysis-emotion-ratio">
                                    <div class="emotion-analysis-ratio-bar">
                                        <div class="emotion-analysis-positive-bar" style="width: ${(student.statistics.recentPositiveCount / Math.max(student.statistics.recentPositiveCount + student.statistics.recentNegativeCount + student.statistics.recentNeutralCount, 1) * 100).toFixed(1)}%"></div>
                                        <div class="emotion-analysis-negative-bar" style="width: ${(student.statistics.recentNegativeCount / Math.max(student.statistics.recentPositiveCount + student.statistics.recentNegativeCount + student.statistics.recentNeutralCount, 1) * 100).toFixed(1)}%"></div>
                                    </div>
                                    <div class="emotion-analysis-ratio-labels">
                                        <span class="emotion-analysis-positive-label">긍정 ${student.statistics.recentPositiveCount}건</span>
                                        <span class="emotion-analysis-negative-label">부정 ${student.statistics.recentNegativeCount}건</span>
                                    </div>
                                </div>
                            ` : ''}
                        </div>

                        <div class="emotion-analysis-card-buttons">
                            <button class="emotion-analysis-action-btn emotion-analysis-detail-btn" onclick="showStudentDetailModal('${student.number}')">
                                <i class='bx bx-user-detail'></i> 상세 보기
                            </button>
                            <button class="emotion-analysis-action-btn emotion-analysis-schedule-btn" onclick="scheduleCounselingForStudent('${student.number}')">
                                <i class='bx bx-calendar-plus'></i> 상담 일정잡기
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

/**
 * 분석 데이터의 해시 생성 (캐시 키용)
 */
function generateAnalysisDataHash(analysis, profiles) {
    try {
        // 분석 데이터의 핵심 정보로 해시 생성
        const analysisKey = `${analysis.totalRecords}_${analysis.positivityRate}_${analysis.riskCount}`;
        const profilesKey = Object.keys(profiles).length + '_' + Object.values(profiles).map(p => p.classification).sort().join('');
        const hashData = analysisKey + '_' + profilesKey;
        return btoa(hashData).substring(0, 16); // 16자리로 줄임
    } catch (error) {
        console.warn('해시 생성 오류:', error);
        return Date.now().toString(); // 오류 시 타임스탬프 사용
    }
}

/**
 * AI 전략 생성 (개선된 레이아웃)
 */
async function generateAIStrategy(analysis, profiles) {
    const container = document.getElementById('strategy-content');
    if (!container) return;

    // 🆕 중복 호출 방지 로직 (타임아웃 포함)
    if (window.AnalysisModule.state.aiStrategyGenerating) {
        // 5분 이상 지난 경우 강제로 플래그 해제
        const now = Date.now();
        const generateStartTime = window.AnalysisModule.state.aiStrategyGenerateStartTime || 0;
        if (now - generateStartTime > 5 * 60 * 1000) { // 5분
            console.log('AI 전략 생성 타임아웃 - 플래그 강제 해제');
            window.AnalysisModule.state.aiStrategyGenerating = false;
            delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
        } else {
            console.log('AI 전략 생성이 이미 진행 중입니다.');
            return;
        }
    }
    
    // 캐시 키 생성 (학급 정보 + 감정 데이터 해시)
    const teacherInfo = TeacherDashboard.teacherInfo;
    const filters = TeacherDashboard.filters;
    const classInfo = `${filters.school || teacherInfo.school}_${filters.grade || teacherInfo.grade}_${filters.class || teacherInfo.class}`;
    const dataHash = generateAnalysisDataHash(analysis, profiles);
    const cacheKey = `ai_strategy_${classInfo}_${dataHash}`;
    
    // 캐시된 결과 확인
    const cachedStrategy = TeacherDashboard.cache.get(cacheKey);
    if (cachedStrategy) {
        console.log('💾 캐시된 AI 전략 사용');
        container.innerHTML = cachedStrategy;
        return;
    }

    console.log('🔄 새로운 AI 전략 생성');
    window.AnalysisModule.state.aiStrategyGenerating = true;
    window.AnalysisModule.state.aiStrategyGenerateStartTime = Date.now();



    // 학생이 없거나 감정 기록이 없는 경우 분석 제외
    if (!window.AnalysisModule.state.students || window.AnalysisModule.state.students.length === 0) {
        container.innerHTML = `
            <div class="no-data-message">
                <div class="no-data-icon">👥</div>
                <h3>맞춤형 활동 제안을 위해 학생 등록이 필요합니다</h3>
                <p>학생을 먼저 등록해 주세요.</p>
                <a href="#students" class="btn btn-primary" onclick="TeacherDashboard.showTab('students')">학생 관리로 이동</a>
            </div>
        `;
        return;
    }

    if (!analysis.totalRecords || analysis.totalRecords === 0) {
        container.innerHTML = `
            <div class="no-data-message">
                <div class="no-data-icon">📝</div>
                <h3>감정 기록이 충분하지 않습니다</h3>
                <p>학생들의 감정 기록이 쌓이면 맞춤형 활동을 제안해드립니다.</p>
                <div class="activity-preview">
                    <h4>📚 일반적인 활동 추천</h4>
                    <ul>
                        <li>🎨 감정 표현 그림 그리기</li>
                        <li>🗣️ 감정 나누기 시간</li>
                        <li>🧘‍♀️ 마음 안정 호흡법</li>
                        <li>🎯 긍정적 목표 세우기</li>
                    </ul>
                </div>
            </div>
        `;
        return;
    }

    try {
        // 로딩 상태 표시 (CSS 클래스로 중앙 정렬)
        container.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p id="strategy-loading-main">🤖 학급 맞춤형 활동을 분석하고 있습니다...</p>
                <p class="loading-sub-text" id="strategy-loading-sub">AI가 학급 데이터를 종합적으로 분석 중입니다</p>
            </div>
        `;

        // 재시도 상태 업데이트를 위한 함수
        window.updateStrategyLoadingStatus = function(message, subMessage) {
            const mainElement = document.getElementById('strategy-loading-main');
            const subElement = document.getElementById('strategy-loading-sub');
            if (mainElement) mainElement.textContent = message;
            if (subElement) subElement.textContent = subMessage;
        };

        // AI 분석을 위한 데이터 준비
        const prompt = createImprovedStrategyPrompt(analysis, profiles);

        // AI 호출 (재시도 로직 포함)
        const strategy = await callGeminiForStrategy(prompt);

        if (strategy) {
            const strategyHTML = formatImprovedStrategyContent(strategy, analysis, profiles);
            container.innerHTML = strategyHTML;
            
            // 결과를 캐시에 저장
            TeacherDashboard.cache.set(cacheKey, strategyHTML);
            console.log('💾 AI 전략 결과 캐시됨');
            console.log('감정분석 AI 전략 생성 및 표시 완료');
        } else {
            console.warn('AI 전략 생성 실패 - 대체 전략 사용');
            const fallbackHTML = generateImprovedFallbackStrategy(analysis, profiles);
            container.innerHTML = fallbackHTML;
            
            // 대체 전략도 캐시에 저장
            TeacherDashboard.cache.set(cacheKey, fallbackHTML);
        }

    } catch (error) {
        console.error('AI 전략 생성 오류:', error);
        
        // 사용자에게 알림 표시 (선택사항)
        if (error.message.includes('503') || error.message.includes('서버')) {
            console.warn('서버 일시적 문제로 인한 대체 전략 사용');
        }
        
        const fallbackHTML = generateImprovedFallbackStrategy(analysis, profiles);
        container.innerHTML = fallbackHTML;
        
        // 오류 시에도 대체 전략을 캐시에 저장
        TeacherDashboard.cache.set(cacheKey, fallbackHTML);
    } finally {
        // 🆕 작업 완료 후 플래그 해제
        window.AnalysisModule.state.aiStrategyGenerating = false;
        delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
    }
}

/**
 * 분석 결과 내보내기
 */
window.AnalysisModule.exportAnalysis = function() {
    try {
        const analysis = window.AnalysisModule.state.longTermAnalysis;
        if (!analysis) {
            alert('분석 데이터가 없습니다.');
            return;
        }

        // 현재 날짜로 파일명 생성
        const currentDate = new Date().toISOString().split('T')[0];
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const schoolInfo = currentUser.school || '학교';
        const gradeClass = `${currentUser.grade || ''}학년${currentUser.class || ''}반`;
        
        const fileName = `${schoolInfo}_${gradeClass}_감정분석_${currentDate}.txt`;
        
        // AI 분석 내용 가져오기
        const aiContent = document.querySelector('.ai-content')?.textContent || 'AI 분석 내용을 찾을 수 없습니다.';
        
        // 내보낼 데이터 구성
        const exportData = `
========================================
감정 분석 보고서
========================================
생성일시: ${new Date().toLocaleDateString('ko-KR')} ${new Date().toLocaleTimeString('ko-KR')}
학교: ${schoolInfo}
학급: ${gradeClass}

========================================
전체 통계
========================================
• 전체 학생 수: ${window.AnalysisModule.state.students.length}명
• 감정 건강도: ${analysis.overallHealth}점
• 긍정률: ${analysis.currentPositivityRate}%
• 위험군 학생: ${Object.values(window.AnalysisModule.state.studentProfiles || {}).filter(p => p.classification === 'at-risk').length}명

========================================
AI 분석 및 추천 활동
========================================
${aiContent}

========================================
보고서 끝
========================================
        `.trim();

        // 파일 다운로드
        const blob = new Blob([exportData], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        alert('분석 결과가 성공적으로 내보내졌습니다.');
    } catch (error) {
        console.error('분석 결과 내보내기 오류:', error);
        alert('분석 결과 내보내기에 실패했습니다.');
    }
};

/**
 * 분석 새로고침
 */
window.AnalysisModule.refreshAnalysis = function() {
    if (confirm('분석을 새로고침하시겠습니까? 새로운 AI 분석이 생성됩니다.')) {
        // AI 생성 플래그 초기화
        window.AnalysisModule.state.aiStrategyGenerating = false;
        delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
        
        // 분석 새로고침
        if (typeof loadAnalysisData === 'function') {
            loadAnalysisData();
        } else {
            location.reload();
        }
    }
};

/**
 * 개선된 AI 전략 프롬프트 생성
 */
function createImprovedStrategyPrompt(analysis, profiles) {
    const teacherInfo = TeacherDashboard.teacherInfo;
    const riskStudents = Object.values(profiles).filter(p => p.classification === 'at-risk').length;
    const attentionStudents = Object.values(profiles).filter(p => p.classification === 'attention').length;

    // 최근 한 달 데이터만 필터링
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const recentEmotions = window.AnalysisModule.state.emotionData.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate >= oneMonthAgo;
    });

    // 최근 한 달 감정 분포 계산
    const recentEmotionDistribution = {};
    const allEmotions = ['행복해', '편안해', '기대돼', '슬퍼', '화가 나', '짜증나', '놀랐어', '걱정돼'];
    allEmotions.forEach(emotion => {
        recentEmotionDistribution[emotion] = 0;
    });

    recentEmotions.forEach(record => {
        if (recentEmotionDistribution.hasOwnProperty(record.emotion)) {
            recentEmotionDistribution[record.emotion]++;
        }
    });

    // 월별 추이 데이터 생성
    const monthlyTrend = [];
    const currentDate = new Date();
    for (let i = 2; i >= 0; i--) {
        const targetDate = new Date(currentDate);
        targetDate.setMonth(currentDate.getMonth() - i);
        const monthKey = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
        const monthData = analysis.monthlyData[monthKey];

        if (monthData) {
            const total = monthData.positive + monthData.negative + monthData.neutral;
            const positivityRate = total > 0 ? Math.round((monthData.positive / total) * 100) : 0;
            monthlyTrend.push(`${targetDate.getMonth() + 1}월: 긍정률 ${positivityRate}%`);
        }
    }

    // 최근 한 달 학생 응답 내용 분석 (주말 제외)
    const oneMonthAgoForResponses = new Date();
    oneMonthAgoForResponses.setMonth(oneMonthAgoForResponses.getMonth() - 1);
    
    const recentResponses = recentEmotions
        .filter(e => {
            const emotionDate = new Date(e.date);
            const dayOfWeek = emotionDate.getDay(); // 0 = 일요일, 6 = 토요일
            const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5; // 월-금만 포함
            return emotionDate >= oneMonthAgoForResponses && isWeekday && e.reason && e.reason.trim().length > 0;
        })
        .map(e => `${e.emotion}: "${e.reason}"`)
        .join(', ');

    // 감정별 세부 분석 - 새로운 감정 포함
    const emotionAnalysis = [];
    const analysisEmotions = ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'];
    analysisEmotions.forEach(emotion => {
        const count = recentEmotionDistribution[emotion] || 0;
        const percentage = recentEmotions.length > 0 ? Math.round((count / recentEmotions.length) * 100) : 0;
        if (count > 0) {
            emotionAnalysis.push(`${emotion}: ${count}건 (${percentage}%)`);
        }
    });

    return `
초등학교 ${teacherInfo.grade}학년 ${teacherInfo.class}반의 최근 한 달 감정 분석을 기반으로 다음 세 가지 내용을 제공해주세요:

## 현재 상황
- 학급 규모: ${window.AnalysisModule.state.students.length}명
- 감정 건강도: ${analysis.overallHealth}점/100점
- 이번달 참여율: ${analysis.thisMonthParticipationRate}%
- 위험군 학생: ${riskStudents}명
- 관심 필요 학생: ${attentionStudents}명

## 감정별 세부 현황
${emotionAnalysis.join(', ')}

## 학생들의 실제 응답 내용 (최근 1개월, 평일만)
${recentResponses || '응답 내용이 없습니다'}

## 과거 추이 데이터
${monthlyTrend.join(', ')}

## 요청사항

**1. 학급 상황 분석 (3~4문장)**
위의 감정별 현황과 학생들의 실제 응답 내용을 바탕으로 현재 학급의 감정 상태를 분석하고 앞으로의 방향성을 예측해주세요.
- 각 감정(행복해, 편안해, 기대돼, 지루해, 궁금해, 피곤해, 슬퍼, 화가 나, 걱정돼)의 비중과 학생 응답 내용을 종합적으로 고려
- 단순한 긍정/부정 비율이 아닌 감정의 질적 특성과 맥락을 분석
- 현재 학급의 주요 감정 패턴과 특징, 학생 응답에서 드러나는 감정의 원인과 배경, 앞으로 예상되는 변화와 관리 방향
- 각 문장은 완전한 문장으로 작성

**2. 맞춤형 추천활동 (정확히 2개)**
현재 학급의 감정 상태와 학생 응답 내용을 고려한 활동:
각 활동마다 다음 형식으로 작성:
- 활동명: (간결하고 매력적인 이름)
- 설명: (1-2문장 설명)
- 단계1: (구체적인 첫 번째 단계)
- 단계2: (구체적인 두 번째 단계)  
- 단계3: (구체적인 세 번째 단계)

조건: 초등학생용, 교실에서 실행 가능, 마크다운 문법 금지

## 중요 제한사항
- 반드시 위의 2개 항목(학급 상황 분석, 맞춤형 추천활동)만 작성해주세요
- 학부모 알림장, 상담 제안, 기타 추가 내용은 절대 포함하지 마세요
- 응답은 2개 섹션으로만 구성해주세요
`;
    }

/**
 * 개선된 Gemini API 호출 (전략용) - 재시도 로직 포함
 */
    async function callGeminiForStrategy(prompt) {
        const maxRetries = 3; // 최대 재시도 횟수
        const baseDelay = 2000; // 기본 대기 시간 (2초)
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`감정분석 AI 전략 생성 시도 ${attempt}/${maxRetries}`);
                
                // 🆕 통일된 API 키 관리 함수 사용
                let apiKey;
                try {
                    apiKey = await window.getActiveApiKey();
                    console.log('✅ 통일된 API 키 관리 시스템 사용 (감정분석 AI 전략):', apiKey.substring(0, 10) + '...');
                } catch (error) {
                    console.warn('API 키 조회 실패, 기본 키 사용:', error);
                    apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                }

                const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
                
                console.log('감정분석 AI 전략 API 키 사용:', apiKey.substring(0, 10) + '...');

                // 글로벌 API 큐 시스템 사용 (429 오류 방지)
                if (window.GeminiAPIQueue && window.GeminiAPIQueue.waitForTurn) {
                    await window.GeminiAPIQueue.waitForTurn();
                }

                // API 호출
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [{
                                text: prompt
                            }]
                        }],
                        generationConfig: {
                            temperature: 0.8,
                            maxOutputTokens: 3000,
                            thinkingConfig: { thinkingBudget: 0 }
                        }
                    })
                });

                // 응답 상태 확인
                if (!response.ok) {
                    const errorMessage = `API 오류: ${response.status}`;
                    
                                            if (response.status === 429) {
                            console.warn(`API 요청 한도 초과 (429 오류) - 시도 ${attempt}/${maxRetries}`);
                            
                            // 🆕 교사 API 한도 초과 시 관리자 API로 fallback 시도
                            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                            if (currentUser.userType === 'teacher' && attempt === 1) {
                                try {
                                    console.log('🔄 교사 API 한도 초과 - 관리자 API로 fallback 시도 (t-analysis)');
                                    const adminApiKey = window.AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                                    const adminResponse = await fetch(`${API_URL}?key=${adminApiKey}`, {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                        },
                                        body: JSON.stringify(requestBody)
                                    });
                                    
                                    if (adminResponse.ok) {
                                        const adminData = await adminResponse.json();
                                        if (adminData.candidates && adminData.candidates[0] && adminData.candidates[0].content) {
                                            console.log('✅ 관리자 API로 성공적으로 처리됨 (t-analysis)');
                                            return adminData.candidates[0].content.parts[0].text;
                                        }
                                    } else {
                                        console.warn('⚠️ 관리자 API도 한도 초과 또는 오류:', adminResponse.status);
                                    }
                                } catch (adminError) {
                                    console.warn('⚠️ 관리자 API fallback 실패 (t-analysis):', adminError.message);
                                }
                            }
                            
                            // 429 오류의 경우 더 긴 대기 시간
                            if (attempt < maxRetries) {
                                const delay = baseDelay * 2 * attempt; // 지수적 증가
                                console.log(`${delay/1000}초 후 재시도...`);
                                // 사용자에게 상태 알림
                                if (window.updateStrategyLoadingStatus) {
                                    window.updateStrategyLoadingStatus(
                                        '요청량이 많아 대기 중입니다...', 
                                        `${delay/1000}초 후 다시 시도합니다 (${attempt}/${maxRetries})`
                                    );
                                }
                                await new Promise(resolve => setTimeout(resolve, delay));
                                continue;
                            }
                            throw new Error('API 요청 한도가 초과되었습니다. 잠시 후 다시 시도해주세요.');
                        } else if (response.status === 503) {
                            console.warn(`서버 일시적 사용 불가 (503 오류) - 시도 ${attempt}/${maxRetries}`);
                            // 503 오류의 경우 재시도
                            if (attempt < maxRetries) {
                                const delay = baseDelay * attempt; // 선형 증가
                                console.log(`${delay/1000}초 후 재시도...`);
                                // 사용자에게 상태 알림
                                if (window.updateStrategyLoadingStatus) {
                                    window.updateStrategyLoadingStatus(
                                        '서버 연결 중 문제가 발생했습니다...', 
                                        `${delay/1000}초 후 다시 시도합니다 (${attempt}/${maxRetries})`
                                    );
                                }
                                await new Promise(resolve => setTimeout(resolve, delay));
                                continue;
                            }
                            throw new Error('서버가 일시적으로 사용 불가능합니다. 잠시 후 다시 시도해주세요.');
                        } else if (response.status >= 500) {
                            // 기타 5xx 오류도 재시도
                            console.warn(`서버 오류 (${response.status}) - 시도 ${attempt}/${maxRetries}`);
                            if (attempt < maxRetries) {
                                const delay = baseDelay * attempt;
                                console.log(`${delay/1000}초 후 재시도...`);
                                // 사용자에게 상태 알림
                                if (window.updateStrategyLoadingStatus) {
                                    window.updateStrategyLoadingStatus(
                                        '서버 오류로 재시도 중입니다...', 
                                        `${delay/1000}초 후 다시 시도합니다 (${attempt}/${maxRetries})`
                                    );
                                }
                                await new Promise(resolve => setTimeout(resolve, delay));
                                continue;
                            }
                            throw new Error(`서버 오류가 발생했습니다 (${response.status}). 잠시 후 다시 시도해주세요.`);
                        } else {
                        // 4xx 오류는 재시도하지 않음
                        throw new Error(errorMessage);
                    }
                }

                // 응답 데이터 파싱
                const data = await response.json();

                if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                    const result = data.candidates[0].content.parts[0].text;
                    console.log(`감정분석 AI 전략 생성 성공 (시도 ${attempt}/${maxRetries})`);
                    return result;
                }

                // 유효한 응답이 없는 경우
                console.warn(`유효하지 않은 응답 형식 - 시도 ${attempt}/${maxRetries}`);
                if (attempt < maxRetries) {
                    const delay = baseDelay;
                    console.log(`${delay/1000}초 후 재시도...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }

                return null;

            } catch (error) {
                console.error(`감정분석 AI 전략 생성 오류 (시도 ${attempt}/${maxRetries}):`, error);
                
                // 네트워크 오류나 기타 오류인 경우 재시도
                if (attempt < maxRetries && 
                    (error.name === 'TypeError' || // 네트워크 오류
                     error.message.includes('fetch') || // fetch 관련 오류
                     error.message.includes('503') || // 503 오류
                     error.message.includes('502') || // 502 오류
                     error.message.includes('서버'))) { // 서버 관련 오류
                    
                    const delay = baseDelay * attempt;
                    console.log(`${delay/1000}초 후 재시도...`);
                    // 사용자에게 상태 알림
                    if (window.updateStrategyLoadingStatus) {
                        window.updateStrategyLoadingStatus(
                            '연결 문제로 재시도 중입니다...', 
                            `${delay/1000}초 후 다시 시도합니다 (${attempt}/${maxRetries})`
                        );
                    }
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                
                // 재시도할 수 없는 오류이거나 마지막 시도인 경우
                if (attempt === maxRetries) {
                    console.error('감정분석 AI 전략 생성 최종 실패 - 대체 전략 사용');
                }
                
                return null;
            }
        }
        
        return null;
    }

/**
 * 개선된 AI 전략 내용 포맷팅
 */
function formatImprovedStrategyContent(strategy, analysis, profiles) {
    const riskStudents = Object.values(profiles).filter(p => p.classification === 'at-risk').length;
    const attentionStudents = Object.values(profiles).filter(p => p.classification === 'attention').length;

    // 이번달 참여율 계산
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const thisMonthParticipants = analysis.monthlyData[currentMonthKey] ? 
        analysis.monthlyData[currentMonthKey].participants.size : 0;

    const thisMonthParticipationRate = window.AnalysisModule.state.students.length > 0 ? 
        Math.round((thisMonthParticipants / window.AnalysisModule.state.students.length) * 100) : 0;

    console.log('AI 전체 응답:', strategy); // 디버깅용

    // 🆕 AI 응답에서 학급 상황 분석 부분을 원본 그대로 추출
    let nextMonthPrediction = "현재 데이터를 분석하여 향후 동향을 예측하고 있습니다.";

         // 학급 상황 분석 부분 찾기 - 패턴 매칭으로 찾되 텍스트는 자르지 않음
     const sectionPatterns = [
         /##\s*학급\s*상황\s*분석\s*([\s\S]*?)(?=##\s*맞춤형|$)/i,
         /\*\*학급\s*상황\s*분석\*\*\s*([\s\S]*?)(?=\*\*맞춤형|$)/i,
         /학급\s*상황\s*분석[:\s]*([\s\S]*?)(?=맞춤형|활동|##|$)/i,
         /##\s*1\.?\s*학급\s*상황\s*분석\s*([\s\S]*?)(?=##\s*2\.|$)/i,
         /\*\*1\.?\s*학급\s*상황\s*분석\*\*\s*([\s\S]*?)(?=\*\*2\.|$)/i
     ];

     for (let i = 0; i < sectionPatterns.length; i++) {
         const pattern = sectionPatterns[i];
         const match = strategy.match(pattern);
         
         if (match && match[1] && match[1].trim().length > 50) {
             // 원본 텍스트를 그대로 사용하고 마크다운 정리 및 줄바꿈을 HTML <br> 태그로 변환
             nextMonthPrediction = match[1].trim()
                 .replace(/\*\*/g, '') // ** 제거
                 .replace(/\*/g, '') // * 제거
                 .replace(/#{1,6}\s*/g, '') // # 제거
                 .replace(/\n/g, '<br>'); // 줄바꿈을 <br>로 변환
             console.log('학급 상황 분석 원본 추출 성공');
             console.log('추출된 텍스트 길이:', nextMonthPrediction.length);
             console.log('추출된 텍스트 미리보기:', nextMonthPrediction.substring(0, 100) + '...');
             break;
         }
     }

    // 활동 섹션 추출
    let activities = [];

    // 활동명으로 분할해서 찾기
    const activitySections = strategy.split(/활동명:|활동\s*\d+/);

    for (let i = 1; i < Math.min(activitySections.length, 3); i++) {
        const section = activitySections[i];
        if (!section || section.trim().length < 10) continue;

        // 각 항목 추출
        const nameMatch = section.match(/([^:\n]+?)(?:[\n\r]|설명:|$)/);
        const descMatch = section.match(/설명[:\s]*([^\n]+)/);
        const step1Match = section.match(/단계1[:\s]*([^\n]+)/);
        const step2Match = section.match(/단계2[:\s]*([^\n]+)/);
        const step3Match = section.match(/단계3[:\s]*([^\n]+)/);
        const timeMatch = section.match(/시간[:\s]*([^\n]+)/);
        const targetMatch = section.match(/대상[:\s]*([^\n]+)/);

        const activity = {
            name: nameMatch ? nameMatch[1].trim().replace(/[#*\-\[\]]/g, '') : `활동 ${i}`,
            description: descMatch ? descMatch[1].trim().replace(/[#*\-\[\]]/g, '') : '학생들의 감정 표현을 돕는 활동입니다.',
            step1: step1Match ? step1Match[1].trim().replace(/[#*\-\[\]]/g, '') : '활동 준비하기',
            step2: step2Match ? step2Match[1].trim().replace(/[#*\-\[\]]/g, '') : '활동 진행하기',
            step3: step3Match ? step3Match[1].trim().replace(/[#*\-\[\]]/g, '') : '활동 마무리하기',
            time: timeMatch ? timeMatch[1].trim().replace(/[#*\-\[\]]/g, '') : '30분',
            target: targetMatch ? targetMatch[1].trim().replace(/[#*\-\[\]]/g, '') : '전체 학급'
        };

        activities.push(activity);
    }

    // 활동이 부족하면 기본 활동으로 채우기
    if (activities.length < 2) {
        const defaultActivities = [
            {
                name: '감정 표현 미술시간',
                description: '자신의 감정을 색깔과 그림으로 표현하며 감정 인식 능력을 기릅니다.',
                step1: '오늘의 기분을 생각해보고 어울리는 색깔 선택하기',
                step2: '선택한 색깔로 자유롭게 그림 그리기',
                step3: '친구들과 그림을 보며 감정 나누기',
                time: '30분',
                target: '전체 학급'
            },
            {
                name: '마음 나눔 서클',
                description: '원형으로 앉아 오늘의 감정을 자유롭게 나누는 소통 시간입니다.',
                step1: '원형으로 앉아 편안한 분위기 만들기',
                step2: '차례대로 오늘의 기분과 이유 나누기',
                step3: '친구의 이야기에 따뜻한 격려 한 마디 건네기',
                time: '25분',
                target: '전체 학급'
            }
        ];

        while (activities.length < 2) {
            activities.push(defaultActivities[activities.length]);
        }
    }

    return `
        <div class="improved-activity-layout">
            <!-- 상단: 현재 상황 + 다음달 예측 (1×2) -->
            <div class="situation-prediction-grid">
                <div class="current-situation-card">
                    <h4><i class='bx bx-clipboard-data'></i> 현재 학급 상황</h4>
                    <div class="situation-stats">
                        <div class="stat-item">
                            <span class="stat-label">긍정률</span>
                            <span class="stat-value">${analysis.currentPositivityRate}%</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">위험군</span>
                            <span class="stat-value">${riskStudents}명</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">참여율</span>
                            <span class="stat-value">${thisMonthParticipationRate}%</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">관심필요</span>
                            <span class="stat-value">${attentionStudents}명</span>
                        </div>
                    </div>
                </div>

                <div class="next-month-prediction-card">
                    <h4><i class='bx bx-crystal-ball'></i> 학급 상황 분석</h4>
                    <div class="prediction-content">
                        <p>${nextMonthPrediction}</p>
                    </div>
                </div>
            </div>

            <!-- 하단: 맞춤형 추천활동 (1×2) -->
            <div class="recommended-activities-section">
                <h4 class="activities-title"><i class='bx bx-bulb'></i> 맞춤형 추천 활동</h4>

                <div class="activities-grid">
                    ${activities.slice(0, 2).map((activity, index) => `
                        <div class="activity-card">
                            <div class="activity-body">
                                <div class="activity-title" style="font-size: 1.5rem;">
                                    <span class="activity-title-icon">${index === 0 ? '🎨' : '🤝'}</span>
                                    <span class="activity-title-text">${activity.name}</span>
                                </div>

                                <p class="activity-description">${activity.description}</p>

                                <div class="activity-steps">
                                    <h6>📝 진행방법:</h6>
                                    <div class="step-item">1. ${activity.step1}</div>
                                    <div class="step-item">2. ${activity.step2}</div>
                                    <div class="step-item">3. ${activity.step3}</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="activity-footer-note">
                <p><i class='bx bx-info-circle'></i> 이 활동들은 최근 한 달 학급 감정을 분석하여 맞춤 제작된 활동입니다.</p>
            </div>
        </div>
    `;
}

/**
 * 개선된 기본 전략 생성 (AI 실패시)
 */
function generateImprovedFallbackStrategy(analysis, profiles) {
    const riskStudents = Object.values(profiles).filter(p => p.classification === 'at-risk').length;
    const attentionStudents = Object.values(profiles).filter(p => p.classification === 'attention').length;

    // 이번달 참여율 계산
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const thisMonthParticipants = analysis.monthlyData[currentMonthKey] ? 
        analysis.monthlyData[currentMonthKey].participants.size : 0;

    const thisMonthParticipationRate = window.AnalysisModule.state.students.length > 0 ? 
        Math.round((thisMonthParticipants / window.AnalysisModule.state.students.length) * 100) : 0;

    return `
        <div class="improved-activity-layout">
            <!-- 상단: 현재 상황 + 다음달 예측 (1×2) -->
            <div class="situation-prediction-grid">
                <div class="current-situation-card">
                    <h4><i class='bx bx-clipboard-data'></i> 현재 학급 상황</h4>
                    <div class="situation-stats">
                        <div class="stat-item">
                            <span class="stat-label">긍정률</span>
                            <span class="stat-value">${analysis.currentPositivityRate}%</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">위험군</span>
                            <span class="stat-value">${riskStudents}명</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">참여율</span>
                            <span class="stat-value">${thisMonthParticipationRate}%</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">관심필요</span>
                            <span class="stat-value">${attentionStudents}명</span>
                        </div>
                    </div>
                </div>

                <div class="next-month-prediction-card">
                    <h4><i class='bx bx-crystal-ball'></i> 학급 상황 분석</h4>
                    <div class="prediction-content">
                        <p>${nextMonthPrediction}</p>
                    </div>
                </div>
            </div>

            <!-- 하단: 맞춤형 추천활동 (1×2) -->
            <div class="recommended-activities-section">
                <h4 class="activities-title"><i class='bx bx-bulb'></i> 맞춤형 추천 활동</h4>

                <div class="activities-grid">
                    ${activities.slice(0, 2).map((activity, index) => `
                        <div class="activity-card">
                            <div class="activity-body">
                                <div class="activity-title" style="font-size: 1.5rem;">
                                    <span class="activity-title-icon">${index === 0 ? '🎨' : '🤝'}</span>
                                    <span class="activity-title-text">${activity.name}</span>
                                </div>

                                <p class="activity-description">${activity.description}</p>

                                <div class="activity-steps">
                                    <h6>📝 진행방법:</h6>
                                    <div class="step-item">1. ${activity.step1}</div>
                                    <div class="step-item">2. ${activity.step2}</div>
                                    <div class="step-item">3. ${activity.step3}</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="activity-footer-note">
                <p><i class='bx bx-info-circle'></i> 이 활동들은 최근 한 달 학급 감정을 분석하여 맞춤 제작된 활동입니다.</p>
            </div>
        </div>
    `;
}

// =======================
// 새로운 기능 함수들
// =======================

/**
 * 분류 기준 설명 표시
 */
function showCriteria(patternType) {
    const criteriaInfo = {
        'at-risk': {
            title: '🔴 위험형 분류 기준',
            criteria: [
                '최근 한 달 내 위험 신호 5건 이상 발생',
                '최근 한 달 내 부정 감정이 긍정 감정보다 많고 5건 이상 기록',
                '최근 한 달 내 지속적인 부정적 감정 패턴'
            ],
            description: '즉시 상담이나 특별한 관심이 필요한 학생들입니다.'
        },
        'attention': {
            title: '🟡 관심형 분류 기준',
            criteria: [
                '처음 기록일 기준 참여율이 50% 미만 (최대 30일)',
                '최근 부정 감정 비율이 20%p 이상 증가',
                '지속적인 부정적 패턴은 아니지만 주의 필요'
            ],
            description: '지속적인 관찰과 관심이 필요한 학생들입니다.'
        },
        'improving': {
            title: '📈 개선형 분류 기준',
            criteria: [
                '최근 부정 감정 비율이 20%p 이상 감소 (상승세)',
                '최근 한 달 내 긍정 감정이 부정 감정보다 많음',
                '개선되는 패턴을 보임'
            ],
            description: '긍정적인 변화를 보이고 있어 격려가 필요한 학생들입니다.'
        },
        'stable': {
            title: '🟢 안정형 분류 기준',
            criteria: [
                '최근 한 달 일관성 점수 80점 이상 (감정 강도와 종류 변화 고려)',
                '최근 한 달 내 긍정 감정이 부정 감정보다 50% 이상 많음',
                '참여율 80% 이상 (꾸준한 감정 기록)',
                '지속적으로 매우 안정적인 감정 패턴 유지'
            ],
            description: '감정 강도와 종류 모두에서 일관성을 보이며, 높은 참여율과 긍정적 감정을 유지하는 모범적인 학생들입니다.'
        },
        'normal': {
            title: '⚪ 일반형 분류 기준',
            criteria: [
                '위 분류에 해당하지 않는 학생',
                '최근 한 달 평균적인 감정 상태',
                '특별한 관심이나 개입이 필요하지 않음'
            ],
            description: '일반적인 범위 내의 감정 상태를 보이는 학생들입니다.'
        }
    };

    const info = criteriaInfo[patternType];

    const patternIcons = {
        'at-risk': '🔴',
        'attention': '🟡', 
        'improving': '📈',
        'stable': '🟢',
        'normal': '⚪'
    };

    const modalContent = `
        <div class="criteria-modal-content" data-pattern="${patternType}">
            <div class="criteria-modal-header ${patternType}">
                <h1 class="criteria-modal-title">
                    <span class="pattern-icon">${patternIcons[patternType]}</span>
                    ${info.title.replace(/[🔴🟡📈🟢⚪]\s*/, '')}
                </h1>
            </div>
            
            <div class="criteria-description">
                <p>${info.description}</p>
            </div>
            
            <div class="criteria-list">
                <h4>📋 분류 기준</h4>
                <ul>
                    ${info.criteria.map(criterion => `<li>${criterion}</li>`).join('')}
                </ul>
            </div>
            
            <div class="criteria-modal-actions">
                <button class="btn btn-primary" onclick="closeCriteriaModal()">확인했습니다</button>
            </div>
        </div>
    `;

    showCriteriaModal(modalContent);
}

/**
 * 분류 기준 모달 전용 표시 함수
 */
function showCriteriaModal(content) {
    // 기존 모달이 있다면 제거
    const existingModal = document.querySelector('.criteria-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // 새로운 모달 생성 (학생 수정 모달 방식 사용)
    const modal = document.createElement('div');
    modal.className = 'criteria-modal';
    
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
        <div class="modal-content-wrapper" style="
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            max-width: 600px;
            width: 100%;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
        " onclick="event.stopPropagation();">
            <div style="
                padding: 15px 20px;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <h3 style="margin: 0; font-size: 1.1rem;">감정 패턴 분류 기준</h3>
                <button onclick="closeCriteriaModal()" style="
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
    
    // 모달 배경 클릭 시 닫기
    modal.addEventListener('click', function(event) {
        if (event.target === modal) {
            closeCriteriaModal();
        }
    });

    // body와 html 스크롤 모두 방지
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // 모달을 body에 추가
    document.body.appendChild(modal);

    console.log('분류 기준 모달 표시 완료');
}

/**
 * 분류 기준 모달 닫기
 */
function closeCriteriaModal() {
    const modal = document.querySelector('.criteria-modal');
    if (modal) {
        modal.remove();
    }
    // 스크롤 복원
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
}

/**
 * 학생 상세보기 모달 표시 - 완전히 새로운 방식
 */
function showStudentDetailModal(studentNumber) {
    console.log('상세보기 모달 호출:', studentNumber);
    
    const student = window.AnalysisModule.state.studentProfiles[studentNumber];
    if (!student) {
        alert('학생 정보를 찾을 수 없습니다.');
        return;
    }

    // 기존 모달들 모두 제거
    removeAllModals();

    // 문자열과 숫자 모두 체크해서 필터링 (데이터 타입 불일치 해결)
    const emotionData = window.AnalysisModule.state.emotionData.filter(e => 
        e.studentNumber === studentNumber || 
        e.studentNumber === parseInt(studentNumber) || 
        e.studentNumber === studentNumber.toString()
    );

    // 최근 1개월 기준 날짜 계산
    const oneMonthAgoForRecords = new Date();
    oneMonthAgoForRecords.setMonth(oneMonthAgoForRecords.getMonth() - 1);
    
    // 최근 1개월 감정 데이터 (모든 요일 포함)
    const recentEmotionData = emotionData.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate >= oneMonthAgoForRecords;
    });
    
    // 최근 기록들 (최근 1개월, 주말 제외 - 타임라인 표시용)
    const recentRecords = student.timeline.filter(record => {
        const recordDate = new Date(record.date);
        const dayOfWeek = recordDate.getDay(); // 0 = 일요일, 6 = 토요일
        const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5; // 월-금만 포함
        return recordDate >= oneMonthAgoForRecords && isWeekday;
    });

    // 최근 1개월 통계 계산
    const recentStats = calculateRecentStats(recentEmotionData);

    // 해당 학생의 학년 정보 가져오기
    const studentInfo = window.AnalysisModule.state.students.find(s => s.number === studentNumber);
    const studentGrade = studentInfo ? parseInt(studentInfo.grade) : 4; // 기본값 4학년

    // 완전히 새로운 모달 생성
    createStudentDetailModal(student, recentStats, recentEmotionData, recentRecords, studentGrade);
}

/**
 * 모든 모달 제거
 */
function removeAllModals() {
    // 기존 모달들 찾아서 제거
    const modals = [
        'modal-backdrop',
        'student-detail-modal-analysis',
        'student-detail-modal-new'
    ];
    
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal) modal.remove();
    });
    
    // class 기반 모달들도 제거
    document.querySelectorAll('.modal-backdrop, .modal-overlay, [id*="modal"]').forEach(modal => {
        if (modal.id.includes('student') || modal.classList.contains('modal-backdrop')) {
            modal.remove();
        }
    });
    
    // 스타일도 제거
    const style = document.getElementById('student-detail-modal-style');
    if (style) style.remove();
    
    // 스크롤 복원
    document.body.style.overflow = '';
}

/**
 * 학생 상세 모달 생성
 */
function createStudentDetailModal(student, recentStats, recentEmotionData, recentRecords, studentGrade) {
    console.log('모달 생성 시작');
    
    // 새로운 모달 컨테이너 생성
    const modalId = 'student-detail-modal-new';
    const modal = document.createElement('div');
    modal.id = modalId;
    
    // 현재 스크롤 위치와 뷰포트 정보 가져오기
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    
    console.log(`현재 뷰포트 정보: 스크롤(${scrollLeft}, ${scrollTop}), 크기(${viewportWidth}x${viewportHeight})`);
    
    // 현재 보이는 화면을 기준으로 모달 위치 설정
    modal.style.position = 'absolute';
    modal.style.top = `${scrollTop}px`;
    modal.style.left = `${scrollLeft}px`;
    modal.style.width = `${viewportWidth}px`;
    modal.style.height = `${viewportHeight}px`;
    modal.style.backgroundColor = 'rgba(0, 0, 0, 0.6)';
    modal.style.zIndex = '99999';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.padding = '20px';
    modal.style.boxSizing = 'border-box';
    
    // 모달 내용 생성
    const content = createModalContent(student, recentStats, recentEmotionData, recentRecords, studentGrade);
    modal.innerHTML = content;
    
    // 이벤트 리스너 추가
    addModalEventListeners(modal, modalId);
    
    // DOM에 추가
    document.body.appendChild(modal);
    
    // 스크롤 방지
    document.body.style.overflow = 'hidden';
    
    console.log('모달 생성 완료 - 현재 뷰포트에 표시됨');
}

/**
 * 모달 내용 HTML 생성
 */
function createModalContent(student, recentStats, recentEmotionData, recentRecords, studentGrade) {
    return `
        <div class="modal-content-wrapper" style="
            background: white;
            border-radius: 16px;
            width: 100%;
            max-width: 800px;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        ">
            <!-- 헤더 -->
            <div class="modal-header-new" style="
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px 24px;
                border-radius: 16px 16px 0 0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <h3 style="margin: 0; font-size: 1.25rem; font-weight: 600;">
                    최근 1개월간의 ${student.name} 학생 상세정보
                </h3>
                <button onclick="closeStudentDetailModalNew()" style="
                    background: none;
                    border: none;
                    color: white;
                    font-size: 24px;
                    cursor: pointer;
                    padding: 0;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    transition: background 0.2s ease;
                " onmouseover="this.style.backgroundColor='rgba(255,255,255,0.2)'" onmouseout="this.style.backgroundColor='transparent'">
                    ×
                </button>
            </div>
            
            <!-- 본문 -->
            <div class="modal-body-new" style="padding: 24px;">
                ${createStudentOverview(student)}
                ${createStatsDashboard(recentStats, student)}
                ${createEmotionDistribution(recentEmotionData, studentGrade)}
                ${createRecentRecords(recentRecords)}
                ${createModalActions(student.number)}
            </div>
        </div>
    `;
}

/**
 * 학생 개요 섹션 생성
 */
function createStudentOverview(student) {
    return `
        <div class="student-overview-new" style="
            display: flex;
            align-items: center;
            gap: 20px;
            margin-bottom: 24px;
            padding: 20px;
            background: #f8fafc;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
        ">
            <div class="student-avatar-large-new" style="
                font-size: 3rem;
                width: 80px;
                height: 80px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border-radius: 50%;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            ">
                ${getStudentEmoji(student.number)}
            </div>
            <div class="student-info-detail-new" style="flex: 1;">
                <h4 style="
                    margin: 0 0 8px 0;
                    font-size: 1.5rem;
                    font-weight: 600;
                    color: #374151;
                ">
                    ${student.number}번 ${student.name}
                </h4>
                ${student.statistics.riskCount > 0 ? `
                    <span style="
                        background: #fee2e2;
                        color: #dc2626;
                        padding: 4px 12px;
                        border-radius: 12px;
                        font-size: 0.875rem;
                        font-weight: 500;
                        display: inline-block;
                        margin-bottom: 8px;
                    ">
                        ⚠️ 위험신호 ${student.statistics.riskCount}건
                    </span>
                ` : ''}
                <div style="
                    background: #eff6ff;
                    color: #3b82f6;
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 0.875rem;
                    font-weight: 500;
                    display: inline-block;
                ">
                    ${getPatternIcon(student.classification)} ${getPatternName(student.classification)}
                </div>
            </div>
            <div class="status-indicator-new" style="text-align: right;">
                ${getStudentStatusDisplay(student.classification)}
            </div>
        </div>
    `;
}

/**
 * 통계 대시보드 생성 - 세로 길이 50% 축소
 */
function createStatsDashboard(recentStats, student) {
    return `
        <div class="student-stats-dashboard-new" style="
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 12px;
            margin-bottom: 20px;
        ">
            <div class="stat-card-new" style="
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 10px;
                text-align: center;
            ">
                <div style="font-size: 1.5rem; margin-bottom: 4px;">📊</div>
                <div style="font-size: 1.5rem; font-weight: 700; color: #374151; margin-bottom: 2px;">
                    ${recentStats.totalRecords}
                </div>
                <div style="font-size: 0.75rem; color: #6b7280;">총 기록 수</div>
            </div>
            <div class="stat-card-new" style="
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 10px;
                text-align: center;
            ">
                <div style="font-size: 1.5rem; margin-bottom: 4px;">📈</div>
                <div style="font-size: 1.5rem; font-weight: 700; color: #374151; margin-bottom: 2px;">
                    ${student.statistics.participationRate}%
                </div>
                <div style="font-size: 0.75rem; color: #6b7280;">참여율</div>
            </div>
            <div class="stat-card-new" style="
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 10px;
                text-align: center;
            ">
                <div style="font-size: 1.5rem; margin-bottom: 4px;">😊</div>
                <div style="font-size: 1.5rem; font-weight: 700; color: #374151; margin-bottom: 2px;">
                    ${recentStats.positivityRate}%
                </div>
                <div style="font-size: 0.75rem; color: #6b7280;">긍정률</div>
            </div>
            <div class="stat-card-new" style="
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 10px;
                text-align: center;
            ">
                <div style="font-size: 1.5rem; margin-bottom: 4px;">⭐</div>
                <div style="font-size: 1.5rem; font-weight: 700; color: #374151; margin-bottom: 2px;">
                    ${recentStats.averageIntensity}
                </div>
                <div style="font-size: 0.75rem; color: #6b7280;">평균 강도</div>
            </div>
        </div>
    `;
}

/**
 * 감정 분포 섹션 생성
 */
function createEmotionDistribution(recentEmotionData, studentGrade) {
    return `
        <div class="emotion-distribution-container-new" style="
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            padding: 24px;
            margin-bottom: 24px;
        ">
            <h4 style="
                margin: 0 0 16px 0;
                font-size: 1.125rem;
                font-weight: 600;
                color: #374151;
                display: flex;
                align-items: center;
                gap: 8px;
            ">
                📊 감정 분포 (${studentGrade}학년5반)
            </h4>
            <div class="emotion-bars-new">
                ${generateEmotionBars(recentEmotionData, studentGrade)}
            </div>
        </div>
    `;
}

/**
 * 최근 기록 섹션 생성
 */
function createRecentRecords(recentRecords) {
    return `
        <div class="recent-records-container-new" style="
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            padding: 24px;
        ">
            <h4 style="
                margin: 0 0 16px 0;
                font-size: 1.125rem;
                font-weight: 600;
                color: #374151;
                display: flex;
                align-items: center;
                gap: 8px;
            ">
                📝 최근 감정 기록 (최근 ${recentRecords.length}개)
            </h4>
            <div class="timeline-items-new" style="max-height: 300px; overflow-y: auto;">
                ${recentRecords.map(record => `
                    <div class="timeline-item-new" style="
                        padding: 12px;
                        border: 1px solid #e5e7eb;
                        border-radius: 8px;
                        margin-bottom: 12px;
                        ${record.isRisk ? 'border-left: 4px solid #dc2626; background: #fef2f2;' : ''}
                    ">
                        <div style="font-size: 0.75rem; color: #6b7280; margin-bottom: 4px;">
                            ${formatDateKorean(record.date)}
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                            <span style="font-size: 1.25rem;">${getEmotionIcon(record.emotion)}</span>
                            <span style="font-weight: 500; color: #374151;">${record.emotion}</span>
                            <span style="font-size: 0.875rem; color: #6b7280;">강도 ${record.intensity}/5</span>
                            ${record.isRisk ? '<span style="background: #dc2626; color: white; padding: 2px 6px; border-radius: 12px; font-size: 0.75rem;">⚠️</span>' : ''}
                        </div>
                        ${record.reason ? `
                            <div style="
                                font-style: italic;
                                color: #6b7280;
                                font-size: 0.875rem;
                                padding: 8px 12px;
                                background: #f9fafb;
                                border-radius: 6px;
                            ">
                                "${record.reason}"
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

/**
 * 모달 액션 버튼 생성
 */
function createModalActions(studentNumber) {
    return `
        <div class="modal-actions-new" style="
            display: flex;
            justify-content: flex-end;
            gap: 12px;
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
        ">
            <button onclick="scheduleCounselingForStudent('${studentNumber}')" style="
                background: #3b82f6;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
            ">
                📅 상담 일정잡기
            </button>
            <button onclick="closeStudentDetailModalNew()" style="
                background: #6b7280;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
            ">
                닫기
            </button>
        </div>
    `;
}

/**
 * 모달 이벤트 리스너 추가
 */
function addModalEventListeners(modal, modalId) {
    // 모달 외부 클릭 시 닫기
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeStudentDetailModalNew();
        }
    });

    // ESC 키로 닫기
    const handleEscape = (e) => {
        if (e.key === 'Escape') {
            closeStudentDetailModalNew();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);
}

/**
 * 학생 상태 표시 함수
 */
function getStudentStatusDisplay(classification) {
    switch(classification) {
        case 'at-risk':
            return `<div style="
                background: #fee2e2;
                color: #dc2626;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 0.8rem;
                font-weight: 600;
                border: 1px solid #fca5a5;
            ">🚨 위험형</div>`;
        
        case 'attention':
            return `<div style="
                background: #fef3c7;
                color: #d97706;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 0.8rem;
                font-weight: 600;
                border: 1px solid #fcd34d;
            ">⚠️ 관심필요</div>`;
        
        case 'improving':
            return `<div style="
                background: #dbeafe;
                color: #2563eb;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 0.8rem;
                font-weight: 600;
                border: 1px solid #93c5fd;
            ">📈 개선중</div>`;
        
        case 'stable':
            return `<div style="
                background: #dcfce7;
                color: #16a34a;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 0.8rem;
                font-weight: 600;
                border: 1px solid #86efac;
            ">✅ 안정적</div>`;
        
        case 'normal':
        default:
            return `<div style="
                background: #f3f4f6;
                color: #4b5563;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 0.8rem;
                font-weight: 600;
                border: 1px solid #d1d5db;
            ">➖ 보통</div>`;
    }
}

/**
 * 새로운 학생 상세보기 모달 닫기
 */
function closeStudentDetailModalNew() {
    const modal = document.getElementById('student-detail-modal-new');
    if (modal) {
        modal.remove();
    }
    
    // 스크롤 복원
    document.body.style.overflow = '';
    
    console.log('모달 닫기 완료');
}

/**
 * 학생용 상담 일정잡기 (모달창으로 직접 처리)
 */
async function scheduleCounselingForStudent(studentNumber) {
    try {
        console.log('상담 일정잡기 함수 호출됨, 학생번호:', studentNumber);
        
        // 학생 정보 가져오기
        let studentName = `${studentNumber}번 학생`;
        
        // AnalysisModule이 존재하고 studentProfiles가 있는 경우에만 이름 가져오기
        if (window.AnalysisModule && window.AnalysisModule.state && window.AnalysisModule.state.studentProfiles) {
            const student = window.AnalysisModule.state.studentProfiles[studentNumber];
            if (student && student.name) {
                studentName = student.name;
            }
        }
        
        console.log('학생 이름:', studentName);
        
        // 직접 모달 생성 (상담관리 탭과 동일한 형태)
        const modalContent = `
            <div class="counseling-form-container">
                <h3>📅 상담 예약</h3>

                <div class="student-info-card">
                    <div class="student-avatar">${getStudentEmojiForAnalysis(studentNumber)}</div>
                    <div class="student-details">
                        <h4>${studentNumber}번 ${studentName}</h4>
                        <p><strong>주제:</strong> 감정 관련 상담</p>
                    </div>
                </div>

                <form id="schedule-form-analysis" onsubmit="submitScheduleFromAnalysis(event, '${studentNumber}', '${studentName}')">
                    <div class="form-group">
                        <label>상담 주제 <span class="required">*</span></label>
                        <select name="topic" required>
                            <option value="">선택하세요</option>
                            <option value="감정문제">😊 감정 문제</option>
                            <option value="친구관계">👫 친구 관계</option>
                            <option value="학업어려움">📚 학업 어려움</option>
                            <option value="가족문제">👪 가족 문제</option>
                            <option value="진로상담">🚀 진로 상담</option>
                            <option value="기타">✨ 기타</option>
                        </select>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>상담 날짜 <span class="required">*</span></label>
                            <input type="date" name="date" required 
                                   min="${getCurrentDateForAnalysis()}" 
                                   value="${getCurrentDateForAnalysis()}">
                        </div>

                        <div class="form-group">
                            <label>상담 시간 <span class="required">*</span></label>
                            <select name="time" required>
                                <option value="">시간 선택</option>
                                <option value="08:30">08:30</option>
                                <option value="09:00">09:00</option>
                                <option value="09:30">09:30</option>
                                <option value="10:00">10:00</option>
                                <option value="10:30">10:30</option>
                                <option value="11:00">11:00</option>
                                <option value="11:30">11:30</option>
                                <option value="13:00">13:00</option>
                                <option value="13:30">13:30</option>
                                <option value="14:00">14:00</option>
                                <option value="14:30">14:30</option>
                                <option value="15:00">15:00</option>
                                <option value="15:30">15:30</option>
                                <option value="16:00">16:00</option>
                                <option value="16:30">16:30</option>
                                <option value="17:00">17:00</option>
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

        console.log('모달 표시 중...');
        
        // showModal 함수가 존재하는지 확인
        if (typeof window.showModal === 'function') {
            window.showModal('', modalContent, 'medium');
            console.log('모달 표시 완료');
        } else {
            console.error('showModal 함수를 찾을 수 없습니다.');
            showAlert('모달을 표시할 수 없습니다. 페이지를 새로고침해보세요.');
        }

    } catch (error) {
        console.error('상담 일정잡기 오류:', error);
        showAlert('상담 일정을 등록하는 중 오류가 발생했습니다.');
    }
}

// 헬퍼 함수들 추가
function getCurrentDateForAnalysis() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}



function getCurrentDateForAnalysis() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

async function submitScheduleFromAnalysis(event, preselectedNumber, preselectedName) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    showLoading('일정 등록 중...');

    try {
        const teacherInfo = TeacherDashboard.teacherInfo;

        // 상담관리 탭과 동일한 형태로 상담 기록 생성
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
            createdDate: getCurrentDateForAnalysis()
        };

        // 상담관리 탭과 동일한 컬렉션에 저장
        await addDoc(collection(window.db, "counselingRecords"), counselingRecord);

        showAlert('상담 일정이 등록되었습니다!');
        hideModal();

        // 상담관리 탭이 활성화되어 있으면 화면 새로고침
        if (TeacherDashboard.activeTab === 'counseling' && window.refreshCounselingData) {
            await window.refreshCounselingData();
        }

    } catch (error) {
        console.error('상담 일정 등록 오류:', error);
        showAlert(`일정 등록 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// 헬퍼 함수들
function getPatternIcon(classification) {
    const icons = {
        'at-risk': '🔴',
        'attention': '🟡', 
        'improving': '📈',
        'stable': '🟢',
        'normal': '⚪'
    };
    return icons[classification] || '⚪';
}

function getPatternName(classification) {
    const names = {
        'at-risk': '위험형',
        'attention': '관심형',
        'improving': '개선형', 
        'stable': '안정형',
        'normal': '일반형'
    };
    return names[classification] || '일반형';
}

function calculateStudentMonthlyStats(emotionData) {
    // 월별 통계 계산 로직
    const monthlyStats = {};
    emotionData.forEach(record => {
        const month = record.date.substring(0, 7); // YYYY-MM
        if (!monthlyStats[month]) {
            monthlyStats[month] = { positive: 0, negative: 0, neutral: 0 };
        }
        // 감정 분류 로직
    });
    return monthlyStats;
}

/**
 * 최근 통계 계산 (최근 1개월 기준)
 */
function calculateRecentStats(recentEmotionData) {
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    let totalIntensity = 0;
    
    recentEmotionData.forEach(record => {
        const emotion = record.emotion;
        const intensity = parseInt(record.intensity) || 3;
        
        if (positiveEmotions.includes(emotion)) {
            positiveCount++;
        } else if (negativeEmotions.includes(emotion)) {
            negativeCount++;
        }
        
        totalIntensity += intensity;
    });
    
    const totalRecords = recentEmotionData.length;
    const positivityRate = totalRecords > 0 ? Math.round((positiveCount / totalRecords) * 100) : 0;
    const averageIntensity = totalRecords > 0 ? (totalIntensity / totalRecords).toFixed(1) : '0.0';
    
    return {
        totalRecords,
        positiveCount,
        negativeCount,
        positivityRate,
        averageIntensity
    };
}

function generateEmotionBars(emotionData, studentGrade = 4) {
    const emotionCounts = {};
    
    // 학년별 감정 목록 정의 (학생용 emotion-module.js와 동일)
    const gradeEmotions = {
        3: ['행복해', '편안해', '기대돼', '지루해', '궁금해', '피곤해', '슬퍼', '화가 나', '걱정돼'], // 9개
        4: ['행복해', '편안해', '기대돼', '지루해', '궁금해', '피곤해', '슬퍼', '화가 나', '걱정돼'], // 9개
        5: ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'], // 12개
        6: ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워']  // 12개
    };

    // 해당 학년에 맞는 감정 목록 선택
    const availableEmotions = gradeEmotions[studentGrade] || gradeEmotions[4]; // 기본값 4학년

    // 감정 카운트 초기화 (해당 학년 감정만)
    availableEmotions.forEach(emotion => {
        emotionCounts[emotion] = 0;
    });

    // 감정 데이터 집계 (해당 학년 감정만)
    emotionData.forEach(record => {
        if (availableEmotions.includes(record.emotion)) {
            emotionCounts[record.emotion]++;
        }
    });

    const total = Object.values(emotionCounts).reduce((sum, count) => sum + count, 0);

    return availableEmotions.map(emotion => {
        const count = emotionCounts[emotion];
        const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
            <div class="emotion-bar-item">
                <div class="emotion-label">
                    <span class="emotion-icon">${getEmotionIcon(emotion)}</span>
                    <span class="emotion-name">${emotion}</span>
                    <span class="emotion-count">${count}건</span>
                </div>
                <div class="emotion-bar">
                    <div class="emotion-bar-fill" style="width: ${percentage}%; background-color: ${getEmotionColor(emotion)};"></div>
                </div>
                <span class="emotion-percentage">${percentage}%</span>
            </div>
        `;
    }).join('');
}

function formatDateKorean(dateString) {
    const date = new Date(dateString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}/${day}`;
}

function getStudentEmoji(studentNumber) {
    const emojis = ['👦', '👧', '🧒', '👶', '🙋‍♂️', '🙋‍♀️', '👨‍🎓', '👩‍🎓'];
    return emojis[parseInt(studentNumber) % emojis.length];
}

function getStudentEmojiForAnalysis(studentNumber) {
    const emojis = ['👦', '👧', '🧒', '👶', '🙋‍♂️', '🙋‍♀️', '👨‍🎓', '👩‍🎓'];
    return emojis[parseInt(studentNumber) % emojis.length];
}

// =======================
// 이벤트 핸들러 함수들
// =======================

/**
 * 분석 뷰 변경 (월별/주별)
 */
function changeAnalysisView(view) {
    window.AnalysisModule.state.currentView = view;

    // 버튼 활성화 상태 변경
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === view) {
            btn.classList.add('active');
        }
    });

    // 데이터 다시 로드
    loadAnalysisData();
}

/**
 * 기간 네비게이션
 */
function navigatePeriod(direction) {
    const currentDate = window.AnalysisModule.state.selectedDate;
    const view = window.AnalysisModule.state.currentView;

    if (view === 'month') {
        currentDate.setMonth(currentDate.getMonth() + direction);
    } else {
        currentDate.setDate(currentDate.getDate() + (direction * 7));
    }

    // 범위 체크
    const minDate = window.AnalysisModule.state.minDate;
    const maxDate = window.AnalysisModule.state.maxDate;

    if (currentDate < minDate) {
        window.AnalysisModule.state.selectedDate = new Date(minDate);
    } else if (currentDate > maxDate) {
        window.AnalysisModule.state.selectedDate = new Date(maxDate);
    } else {
        window.AnalysisModule.state.selectedDate = new Date(currentDate);
    }

    // 데이터 다시 로드
    loadAnalysisData();
}

/**
 * 기간 선택
 */
function selectPeriod(dateString) {
    const selectedDate = new Date(dateString);
    window.AnalysisModule.state.selectedDate = selectedDate;

    // 드롭다운 닫기
    const dropdown = document.getElementById('period-dropdown');
    if (dropdown) {
        dropdown.classList.add('hidden');
    }

    // 데이터 다시 로드
    loadAnalysisData();
}

/**
 * AI 예측 새로고침 (캐시 초기화 포함)
 */
function regenerateAIPredictions() {
    const analysis = window.AnalysisModule.state.longTermAnalysis;
    const profiles = window.AnalysisModule.state.studentProfiles;

    if (analysis && profiles) {
        // AI 전략 관련 캐시 초기화
        const teacherInfo = TeacherDashboard.teacherInfo;
        const filters = TeacherDashboard.filters;
        const classInfo = `${filters.school || teacherInfo.school}_${filters.grade || teacherInfo.grade}_${filters.class || teacherInfo.class}`;
        
        // 해당 학급의 AI 전략 캐시 삭제
        Object.keys(TeacherDashboard.cache.lastUpdate).forEach(key => {
            if (key.startsWith(`ai_strategy_${classInfo}`)) {
                TeacherDashboard.cache.clear(key);
                console.log(`💨 캐시 삭제: ${key}`);
            }
        });
        
        // AI 생성 플래그 초기화 (혹시 남아있는 경우)
        window.AnalysisModule.state.aiStrategyGenerating = false;
        delete window.AnalysisModule.state.aiStrategyGenerateStartTime;
        
        console.log('🔄 캐시 초기화 후 AI 예측 재생성');
        generateAIStrategy(analysis, profiles);
    }
}

// =======================
// 액션 함수들
// =======================

/**
 * 학생 상세 보기
 */
function viewStudentDetail(studentNumber) {
    // 학생 관리 탭으로 이동하면서 해당 학생 선택
    window.selectedStudentNumber = studentNumber;
    loadTab('students');
}

/**
 * 상담 권유
 */
function recommendCounseling(studentNumber) {
    // 상담 관리 탭으로 이동
    window.selectedStudentForCounseling = studentNumber;
    loadTab('counseling');
}

/**
 * 학생 격려
 */
function encourageStudent(studentNumber) {
    const student = window.AnalysisModule.state.studentProfiles[studentNumber];
    if (student) {
        showAlert(`${student.name} 학생에게 격려 메시지를 보냅니다!`);
        // TODO: 실제 격려 메시지 전송 로직 추가
    }
    }

    /**
     * 학생 관찰
     */
    function monitorStudent(studentNumber) {
        const student = window.AnalysisModule.state.studentProfiles[studentNumber];
        if (student) {
            showAlert(`${student.name} 학생을 관찰 목록에 추가했습니다.`);
            // TODO: 실제 관찰 목록 기능 구현
        }
    }

    /**
     * 분석 오류 표시
     */
    function showAnalysisError(message) {
        const contentArea = document.getElementById('tab-content');
        if (contentArea) {
            contentArea.innerHTML = createErrorHTML(message);
        }
    }

    // 전역 함수로 노출
    window.renderAnalysisTab = renderAnalysisTab;
    window.changeAnalysisView = changeAnalysisView;
    window.navigatePeriod = navigatePeriod;
    window.selectPeriod = selectPeriod;
    window.showPatternTab = showPatternTab;
    window.regenerateAIPredictions = regenerateAIPredictions;
    window.viewStudentDetail = viewStudentDetail;
    window.recommendCounseling = recommendCounseling;
    window.encourageStudent = encourageStudent;
    window.monitorStudent = monitorStudent;
    window.showCriteria = showCriteria;
    window.showStudentDetailModal = showStudentDetailModal;
    window.scheduleCounselingForStudent = scheduleCounselingForStudent;
    window.submitScheduleFromAnalysis = submitScheduleFromAnalysis;
    window.updateEmotionDistributionChart = updateEmotionDistributionChart;
    window.changeEmotionMonth = changeEmotionMonth;
    window.updateCurrentEmotionMonthDisplay = updateCurrentEmotionMonthDisplay;

    console.log('감정 분석 탭 (장기 트렌드) 모듈 로드 완료');

/**
 * 학급 감정 건강도 설명 모달 표시 (전역 함수)
 */
window.showHealthScoreInfo = function() {
    const modalContent = `
        <div class="health-info-content">
            <div class="info-section">
                <h4><i class='bx bx-info-circle'></i> 학급 감정 건강도란?</h4>
                <p>최근 1개월간 학급 전체의 감정적 웰빙 상태를 종합적으로 평가한 지표입니다. 0-100점 척도로 표시됩니다.</p>
                <div class="period-highlight">
                    <i class='bx bx-calendar'></i> <strong>평가 기간:</strong> 최근 1개월 평일(월-금) 기준, 주말 제외
                </div>
            </div>

            <div class="info-section">
                <h4><i class='bx bx-calculator'></i> 🌟 학급 감정 건강도 계산법 (5단계)</h4>
                <div class="calculation-details">
                    <div class="calc-item">
                        <span class="calc-label">1단계: 감정 안전성 🛡️</span>
                        <span class="calc-points">최대 30점</span>
                        <div class="calc-desc"><strong>계산식:</strong> 30점 - (위험신호 개수 × 1점)<br/>
                        • 위험신호: 슬픔, 화남, 걱정 등 부정감정 강도 5<br/>
                        • 위험신호 0개 = 30점, 1개 = 29점, 30개 이상 = 0점</div>
                    </div>
                    <div class="calc-item">
                        <span class="calc-label">2단계: 참여 활발성 🙋‍♀️</span>
                        <span class="calc-points">최대 25점</span>
                        <div class="calc-desc"><strong>계산식:</strong> 참여율(%) × 0.25<br/>
                        • 참여율 80% = 20점, 100% = 25점</div>
                    </div>
                    <div class="calc-item">
                        <span class="calc-label">3단계: 긍정도 😊</span>
                        <span class="calc-points">최대 25점</span>
                        <div class="calc-desc"><strong>계산식:</strong> (긍정감정% + 중립감정%) × 0.25<br/>
                        • 긍정+중립 80% = 20점, 100% = 25점</div>
                    </div>
                    <div class="calc-item">
                        <span class="calc-label">4단계: 감정 다양성 🎨</span>
                        <span class="calc-points">최대 10점</span>
                        <div class="calc-desc"><strong>계산식:</strong> 표현된 감정 종류 수 × 2점<br/>
                        • 5가지 감정 = 10점, 3가지 감정 = 6점</div>
                    </div>
                    <div class="calc-item">
                        <span class="calc-label">5단계: 꾸준함 📅</span>
                        <span class="calc-points">최대 10점</span>
                        <div class="calc-desc"><strong>계산식:</strong> 연속 참여 일수 비율 × 10점<br/>
                        • 매일 참여(100%) = 10점, 80% 참여 = 8점</div>
                    </div>
                </div>
                <div class="calc-summary">
                    <strong>📊 총점 = 감정안전성 + 참여활발성 + 긍정도 + 감정다양성 + 꾸준함</strong>
                </div>
            </div>

            <div class="info-section">
                <h4><i class='bx bx-bar-chart'></i> 점수 해석 기준 (5단계)</h4>
                <div class="score-ranges">
                    <div class="score-range excellent">
                        <span class="range-score">85-100점</span>
                        <span class="range-label">매우 건강</span>
                        <div class="range-desc">학급의 감정 분위기가 매우 건강하고 안정적</div>
                    </div>
                    <div class="score-range very-good">
                        <span class="range-score">70-84점</span>
                        <span class="range-label">건강함</span>
                        <div class="range-desc">전반적으로 긍정적이고 안정적인 감정 환경</div>
                    </div>
                    <div class="score-range good">
                        <span class="range-score">55-69점</span>
                        <span class="range-label">양호함</span>
                        <div class="range-desc">평균 이상의 좋은 감정 상태, 소폭 개선 여지</div>
                    </div>
                    <div class="score-range normal">
                        <span class="range-score">40-54점</span>
                        <span class="range-label">관심 필요</span>
                        <div class="range-desc">지속적인 관심과 감정 지원이 필요한 상태</div>
                    </div>
                    <div class="score-range attention">
                        <span class="range-score">0-39점</span>
                        <span class="range-label">개입 필요</span>
                        <div class="range-desc">적극적인 감정 지원과 전문적 개입이 필요한 상태</div>
                    </div>
                </div>
            </div>

            <div class="info-section">
                <h4><i class='bx bx-lightbulb'></i> 활용 방법</h4>
                <ul class="usage-tips">
                    <li><strong>정기적 모니터링:</strong> 주간/월간 변화 추이를 통해 학급 분위기 파악</li>
                    <li><strong>조기 개입:</strong> 70점 이하일 때 감정 지원 활동 계획</li>
                    <li><strong>예방 관리:</strong> 85점 이상일 때도 지속적인 긍정 환경 유지</li>
                    <li><strong>안전성 중점:</strong> 위험신호가 많을 때 개별 상담 강화</li>
                    <li><strong>참여 독려:</strong> 참여율이 낮을 때 동기 부여 방안 모색</li>
                    <li><strong>다양성 증진:</strong> 다양한 감정 표현 활동 제공</li>
                    <li><strong>꾸준함 향상:</strong> 지속적인 감정 기록 습관 형성 지원</li>
                </ul>
            </div>

            <div class="info-section calculation-note">
                <h4><i class='bx bx-time'></i> 업데이트 주기</h4>
                <p>학급 감정 건강도는 평일(월-금) 감정 기록을 기준으로 실시간 업데이트됩니다. 
                보다 정확한 평가를 위해 최소 2주 이상의 충분한 평일 감정 기록이 축적된 후 참고하시기 바랍니다.</p>
            </div>
        </div>
    `;

    if (typeof window.showModal === 'function') {
        window.showModal('학급 감정 건강도 안내', modalContent, 'large');
    } else {
        alert('학급 감정 건강도는 최근 1개월간 평일 기준으로 감정안전성, 참여활발성, 긍정도, 다양성, 꾸준함을 종합하여 계산됩니다.');
    }
};

/**
 * 감정분석 탭 스크린샷 다운로드
 */
async function downloadAnalysisScreenshot() {
    try {
        // 로딩 효과 제거 - 바로 스크린샷 생성

        // 스크린샷 대상 요소 선택
        const targetElement = document.querySelector('.analysis-container');
        if (!targetElement) {
            throw new Error('스크린샷 대상을 찾을 수 없습니다.');
        }

        // 교사 정보 가져오기
        const teacherInfo = TeacherDashboard.teacherInfo;
        const schoolInfo = `${teacherInfo.school} ${teacherInfo.grade}학년 ${teacherInfo.class}반`;
        
        // 현재 날짜 정보
        const currentDate = new Date().toLocaleDateString('ko-KR');

        // html2canvas 옵션 설정
        const canvas = await html2canvas(targetElement, {
            scale: 2, // 고해상도
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#f8f9fa',
            width: targetElement.scrollWidth,
            height: targetElement.scrollHeight,
            scrollX: 0,
            scrollY: 0
        });

        // 캔버스를 이미지로 변환
        const imgData = canvas.toDataURL('image/png');
        
        // 다운로드 링크 생성
        const link = document.createElement('a');
        link.download = `감정분석_${schoolInfo}_${currentDate}.png`;
        link.href = imgData;
        
        // 다운로드 실행
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // 다운로드 완료

    } catch (error) {
        console.error('스크린샷 다운로드 오류:', error);
        alert('스크린샷 생성에 실패했습니다. 다시 시도해주세요.');
    }
}


// 전역 함수로 노출
window.downloadAnalysisScreenshot = downloadAnalysisScreenshot;

// closeCriteriaModal 전역 함수 등록
window.closeCriteriaModal = closeCriteriaModal;