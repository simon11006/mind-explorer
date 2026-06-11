/**
 * 마음탐험대 - 통합 웹앱
 * 메인 애플리케이션 JavaScript
 */

/**
 * ============================================================
 *  공용 보고서 인쇄 유틸리티 (iframe 방식)
 *  - CSS 충돌 없이 깨끗한 A4 세로 인쇄
 *  - SCT / HTP / 종합분석 / 성격검사 공통 사용
 * ============================================================
 */
window.printReportBySelector = function (reportSelector) {
    const reportEl = document.querySelector(reportSelector);
    if (!reportEl) {
        alert('보고서를 찾을 수 없습니다. 결과 보고서를 먼저 열어주세요.');
        return;
    }

    try {
        /* 1. 보고서 DOM 복제 & 정리 */
        const cloned = reportEl.cloneNode(true);
        cloned.querySelectorAll('.screen-only').forEach(el => el.remove());
        cloned.querySelectorAll('.print-only-header, .print-header.print-only').forEach(el => {
            el.style.cssText = 'display:block !important; visibility:visible !important;';
        });
        // score-tooltip 숨김 (인쇄에 불필요)
        cloned.querySelectorAll('.score-tooltip').forEach(el => el.remove());

        /* 2. 현재 페이지 스타일 수집 */
        const cssTexts = [];
        for (const sheet of document.styleSheets) {
            try {
                const rules = sheet.cssRules || sheet.rules;
                for (let i = 0; i < rules.length; i++) {
                    cssTexts.push(rules[i].cssText);
                }
            } catch (_e) {
                // cross-origin → 무시 (Boxicons·Google Fonts 등)
            }
        }
        const collectedCSS = cssTexts.join('\n');

        /* 3. 인쇄 전용 오버라이드 CSS */
        const overrideCSS = `
            /* ===== 페이지 설정 ===== */
            @page { size: A4 portrait; margin: 10mm; }

            /* ===== 전역 리셋 ===== */
            *, *::before, *::after {
                animation: none !important;
                transition: none !important;
                box-shadow: none !important;
            }
            html, body {
                margin: 0; padding: 0;
                font-family: 'Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif;
                font-size: 9pt;
                line-height: 1.4;
                color: #333;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }

            /* ===== 보고서 컨테이너 ===== */
            .htp-professional-report,
            .sct-result-report,
            .comprehensive-report-enhanced,
            .personality-professional-report {
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
                border: none !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                overflow: visible !important;
                position: static !important;
            }

            /* ===== SCT 전용 너비 리셋 ===== */
            .sct-result-report .comprehensive-analysis-section {
                width: 100% !important;
                max-width: 100% !important;
                margin: 6px 0 !important;
            }

            /* ===== 화면/인쇄 토글 ===== */
            .screen-only { display: none !important; }
            .print-only-header { display: block !important; }
            .print-header.print-only { display: block !important; }

            /* ===== 인쇄 전용 헤더 ===== */
            .print-only-header > div,
            .print-header {
                text-align: center;
                padding: 10px 0 8px 0;
                margin-bottom: 8px;
                border-bottom: 2px solid #333;
            }
            .print-only-header h1,
            .print-header h1 {
                font-size: 14pt;
                font-weight: 700;
                margin: 0 0 4px 0;
                color: #222;
            }
            .print-only-header div,
            .print-student-info {
                font-size: 9pt;
                color: #555;
            }
            .print-student-info {
                display: flex;
                justify-content: space-between;
                margin-top: 4px;
            }
            .print-student-info p { margin: 1px 0; }

            /* ===== 타이포그래피 ===== */
            h1 { font-size: 13pt; margin: 4px 0; }
            h2 { font-size: 11pt; margin: 3px 0; }
            h3 { font-size: 10pt; margin: 2px 0; }
            h4 { font-size: 9.5pt; margin: 2px 0; }
            p  { font-size: 9pt; margin: 2px 0; color: #333; }
            ul { margin: 3px 0; padding-left: 16px; }
            li { margin-bottom: 1px; font-size: 8.5pt; }

            /* ===== 공통 섹션 ===== */
            .risk-assessment-section,
            .comprehensive-analysis-section,
            .domain-analysis-section,
            .drawings-section,
            .support-recommendations-section,
            .test-information-section,
            .psychological-characteristics,
            .detailed-analysis,
            .key-insights-section,
            .action-summary-section,
            .practical-guides,
            .teacher-disclaimer,
            .guide-section,
            .analysis-section {
                margin: 6px 0 !important;
                padding: 10px !important;
                border: 1px solid #ccc !important;
                border-radius: 4px !important;
                box-shadow: none !important;
                background: #fff !important;
                overflow: visible !important;
                width: auto !important;
                max-width: 100% !important;
            }

            /* ===== 섹션 헤더 ===== */
            .section-header {
                padding: 5px 10px !important;
                margin-bottom: 5px !important;
                background: #f0f3f8 !important;
                border-bottom: 1px solid #ddd !important;
                border-radius: 3px !important;
                overflow: visible !important;
            }
            .section-header h2,
            .section-header h3,
            .section-header .section-title {
                font-size: 10.5pt !important;
                margin: 0 !important;
                color: #222 !important;
                font-weight: 700 !important;
            }

            /* ===== 섹션 콘텐츠 ===== */
            .section-content,
            .analysis-content {
                padding: 8px !important;
                overflow: visible !important;
            }

            /* ===== AI 분석 텍스트 (핵심: 반드시 보이도록) ===== */
            .overall-assessment,
            .analysis-text,
            .comprehensive-analysis {
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                overflow: visible !important;
                color: #333 !important;
                padding: 8px 10px !important;
                background: #fafbfc !important;
                border-left: 3px solid #4CAF50 !important;
                border-radius: 3px !important;
                margin: 4px 0 !important;
            }
            .overall-assessment p,
            .analysis-text p,
            .comprehensive-analysis p,
            .domain-content p,
            .domain-analysis,
            .domain-recommendations p,
            .guide-content p,
            .key-insight-text p,
            .insight-card p {
                color: #333 !important;
                font-size: 9pt !important;
                line-height: 1.5 !important;
                margin: 3px 0 !important;
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
            }
            strong { color: #222 !important; }

            /* ===== 점수 원형 ===== */
            .risk-score-display {
                display: flex !important;
                align-items: center !important;
                gap: 12px !important;
                flex-wrap: wrap !important;
                padding: 5px 0 !important;
            }
            .score-circle {
                width: 64px !important;
                height: 64px !important;
                min-width: 64px !important;
                min-height: 64px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                flex-direction: column !important;
                flex-shrink: 0 !important;
            }
            .comprehensive-score-circle {
                width: 64px !important;
                height: 64px !important;
                min-width: 64px !important;
                min-height: 64px !important;
            }
            .score-number-large,
            .main-score { font-size: 1.5rem !important; font-weight: 700 !important; }
            .score-denominator { font-size: 0.65rem !important; color: #888 !important; }
            .risk-level-badge {
                display: inline-block !important;
                padding: 2px 10px !important;
                font-size: 9pt !important;
                border-radius: 10px !important;
                font-weight: 600 !important;
            }
            .risk-description {
                font-size: 8.5pt !important;
                margin: 3px 0 !important;
                color: #555 !important;
            }

            /* ===== 척도 항목 2열 그리드 ===== */
            .risk-scale { margin-top: 6px !important; }
            .scale-items {
                display: grid !important;
                grid-template-columns: 1fr 1fr !important;
                gap: 2px 10px !important;
            }
            .scale-item {
                display: flex !important;
                align-items: center !important;
                gap: 5px !important;
                font-size: 8pt !important;
                padding: 1px 0 !important;
                color: #444 !important;
            }
            .scale-color {
                width: 10px !important;
                height: 10px !important;
                min-width: 10px !important;
                min-height: 10px !important;
                border-radius: 2px !important;
                flex-shrink: 0 !important;
                display: inline-block !important;
            }

            /* ===== 그리드 레이아웃 (2열) ===== */
            .characteristics-grid,
            .domain-grid,
            .profile-grid,
            .support-plans-grid,
            .recommendations-grid,
            .profile-areas-grid {
                display: grid !important;
                grid-template-columns: repeat(2, 1fr) !important;
                gap: 6px !important;
            }

            /* ===== 카드 공통 ===== */
            .characteristic-card,
            .domain-card,
            .profile-card,
            .section-card,
            .drawing-analysis-card,
            .recommendation-card,
            .profile-area-card,
            .action-item,
            .family-support-card {
                break-inside: avoid;
                padding: 6px 8px !important;
                margin-bottom: 4px !important;
                border: 1px solid #ddd !important;
                border-radius: 4px !important;
                box-shadow: none !important;
                background: #fff !important;
                overflow: visible !important;
            }

            /* ===== 영역 카드 헤더 ===== */
            .domain-header {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                margin-bottom: 4px !important;
            }
            .domain-header h4 { font-size: 9.5pt !important; margin: 0 !important; }
            .domain-score {
                font-size: 8pt !important;
                padding: 1px 6px !important;
                border-radius: 8px !important;
                color: #fff !important;
                font-weight: 600 !important;
            }
            .domain-content { overflow: visible !important; }
            .domain-recommendations {
                margin-top: 3px !important;
                padding-top: 3px !important;
                border-top: 1px dashed #ddd !important;
                font-size: 8.5pt !important;
            }

            /* ===== HTP 그림 분석 ===== */
            .drawing-container {
                break-inside: avoid;
                margin-bottom: 8px !important;
            }
            .drawing-content {
                display: grid !important;
                grid-template-columns: 170px 1fr !important;
                gap: 10px !important;
                align-items: start !important;
            }
            .drawing-image img {
                max-width: 160px !important;
                max-height: 130px !important;
                object-fit: contain !important;
                border: 1px solid #ddd !important;
                border-radius: 4px !important;
            }

            /* ===== 성격검사 프로필 카드 ===== */
            .report-content { padding: 6px !important; overflow: visible !important; }
            .profile-header {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                margin-bottom: 3px !important;
            }
            .profile-title-section { display: flex !important; align-items: center !important; gap: 4px !important; }
            .profile-icon { font-size: 11pt !important; }
            .profile-name { font-size: 9pt !important; font-weight: 600 !important; }
            .profile-score-small { font-size: 8.5pt !important; font-weight: 600 !important; }
            .profile-level-badge {
                display: inline-block !important;
                padding: 1px 8px !important;
                font-size: 8pt !important;
                border-radius: 8px !important;
                margin-bottom: 3px !important;
            }
            .profile-bar {
                height: 6px !important;
                min-height: 6px !important;
                max-height: 6px !important;
                background: #e9ecef !important;
                border-radius: 3px !important;
                margin: 3px 0 !important;
                overflow: hidden !important;
            }
            .profile-fill {
                height: 6px !important;
                min-height: 6px !important;
                max-height: 6px !important;
                border-radius: 3px !important;
            }
            .profile-details { overflow: visible !important; }
            .profile-description { font-size: 8.5pt !important; color: #555 !important; margin: 2px 0 !important; }
            .profile-characteristics { font-size: 8pt !important; }
            .profile-characteristics ul { margin: 2px 0 !important; padding-left: 14px !important; }
            .profile-characteristics li { margin-bottom: 1px !important; color: #444 !important; }

            /* ===== 종합분석 프로필 영역 ===== */
            .profile-area-card .area-content p { font-size: 8.5pt !important; color: #444 !important; }

            /* ===== 가이드/면책 ===== */
            .guide-content { padding: 8px !important; overflow: visible !important; }
            .teacher-disclaimer {
                font-size: 8pt !important;
                color: #666 !important;
                background: #f9f9f9 !important;
                padding: 8px !important;
            }

            /* ===== AI 배지 ===== */
            .ai-badge, .ai-indicator { font-size: 7pt !important; }

            /* ===== risk-content ===== */
            .risk-content { overflow: visible !important; }
        `;

        /* 4. 숨겨진 iframe 생성 */
        const iframe = document.createElement('iframe');
        iframe.id = '_print_iframe_';
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
        document.body.appendChild(iframe);

        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(
            '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">' +
            '<title>보고서 인쇄</title>' +
            '<style>' + collectedCSS + '</style>' +
            '<style>' + overrideCSS + '</style>' +
            '</head><body>' + cloned.outerHTML + '</body></html>'
        );
        iframeDoc.close();

        /* 5. 렌더링 대기 후 인쇄 */
        setTimeout(function () {
            try {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } catch (e) {
                console.error('iframe 인쇄 실패:', e);
                alert('인쇄에 실패했습니다. 브라우저의 팝업 차단을 확인해주세요.');
            }
            // 정리
            setTimeout(function () {
                var el = document.getElementById('_print_iframe_');
                if (el) el.parentNode.removeChild(el);
            }, 2000);
        }, 300);

    } catch (error) {
        console.error('인쇄 오류:', error);
        alert('인쇄 중 오류가 발생했습니다: ' + error.message);
    }
};

// 전역 상태 관리 객체
const AppState = {
    currentUser: null,
    isTeacher: false,
    isAdmin: false,
    currentScreen: 'login-screen',
    previousScreen: null,
    currentModule: null,
    currentTestId: null,
    apiKey: 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg',
    loadingCount: 0,
    userType: null // 'student' or 'teacher'
};

// window 객체에도 AppState 접근 가능하도록 설정
window.AppState = AppState;

// 앱 초기화 함수
document.addEventListener('DOMContentLoaded', function() {
    initApp();
    
    // 🆕 데스크톱에서 창 크기 변화 시 화면 유지 보장
    setupDesktopStabilityHandlers();
});

// 앱 초기화 함수
function initApp() {

    // Firebase 준비 완료 대기
    if (!window.db) {
        console.log("Firebase 준비 대기 중...");

        // Firebase 준비 완료 이벤트 리스너 등록
        window.addEventListener('firebaseReady', function(event) {
            setTimeout(() => {
                initAppAfterFirebase();
            }, 100);
        });

        // 5초 후에도 Firebase가 준비되지 않으면 오류 처리
        setTimeout(() => {
            if (!window.db) {
                console.error("Firebase 초기화 시간 초과");
                alert("데이터베이스 연결에 실패했습니다. 페이지를 새로고침 해주세요.");
            }
        }, 5000);

        return;
    }

    // Firebase가 이미 준비된 경우 바로 초기화
    initAppAfterFirebase();
}

// Firebase 준비 후 실제 앱 초기화 함수 - 개선된 버전
function initAppAfterFirebase() {
    
    // Firebase 초기화 확인
    if (!window.db) {
        console.error('❌ Firebase 데이터베이스가 초기화되지 않음');
        showFirebaseErrorDialog('데이터베이스 연결에 실패했습니다.');
        return;
    }

    // Firebase 함수 확인 및 재등록
    if (!window.collection || !window.query || !window.where || !window.getDocs || !window.addDoc) {
        console.warn('⚠️ Firebase 함수 일부 누락, 재등록 시도');
        
        try {
            // Firebase 함수들을 안전하게 등록
            const firebaseModules = {
                collection, query, where, getDocs, getDoc, setDoc, 
                addDoc, updateDoc, deleteDoc, doc, writeBatch, orderBy, limit
            };

            let registeredCount = 0;
            Object.entries(firebaseModules).forEach(([name, func]) => {
                if (typeof func !== 'undefined') {
                    window[name] = func;
                    registeredCount++;
                }
            });

            console.log(`🔧 Firebase 함수 ${registeredCount}개 재등록 완료`);

            // 재등록 후 다시 확인
            if (!window.collection || !window.query || !window.where || !window.getDocs) {
                throw new Error("Firebase 핵심 함수들이 여전히 누락되었습니다.");
            }

            console.log('✅ Firebase 함수 재등록 성공');

        } catch(e) {
            console.error('❌ Firebase 함수 재등록 실패:', e);
            showFirebaseErrorDialog('데이터베이스 연결에 문제가 있습니다.');
            return;
        }
    }

    // 간단한 연결 테스트 수행
    testFirebaseConnection()
        .then(testResult => {
            if (testResult.success) {
                console.log('✅ Firebase 연결 테스트 성공:', testResult.message);
                proceedWithAppInitialization();
            } else {
                console.error('❌ Firebase 연결 테스트 실패:', testResult.message);
                showFirebaseErrorDialog('데이터베이스 연결 테스트에 실패했습니다.');
            }
        })
        .catch(error => {
            console.error('❌ Firebase 연결 테스트 오류:', error);
            showFirebaseErrorDialog('데이터베이스 연결을 확인할 수 없습니다.');
        });
}

// 🎯 Firebase 검증 후 실제 앱 초기화 진행
function proceedWithAppInitialization() {
    console.log('🚀 앱 초기화 진행');
    
    try {

        // API 키 초기화 확인
        if (!window.AppState) {
            window.AppState = AppState;
        }

        if (!window.AppState.apiKey || window.AppState.apiKey.trim() === '') {
            // 기본값 설정 (관리자가 변경하지 않은 경우)
            window.AppState.apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        }

        // 현재 날짜 표시
        updateCurrentDate();

        // 이벤트 리스너 등록
        setupLoginEvents();
        setupTabEvents();
        setupDashboardEvents();

        // 아이디/비밀번호 찾기 이벤트 등록
        setTimeout(() => {
            handleFindIdForm();
            handleFindPasswordForm();
        }, 1000);

        // 프로필 이벤트 설정
        if (typeof window.setupProfileEvents === 'function') {
            window.setupProfileEvents();
        }

        // 모듈 초기화
        initializeModules();

        // 모달 시스템 초기화
        initializeModalSystem();

        // 로그인 상태 확인 및 복원
        checkLoginStatus();

        console.log('✅ 앱 초기화 완료');

        // 관리자 계정 초기화 확인 (앱 시작 시 한 번만)
        setTimeout(async () => {
            try {
                await window.getAdminAccountFromFirebase();
                console.log('관리자 계정 초기화 확인 완료');
            } catch (error) {
                console.error('관리자 계정 초기화 오류:', error);
            }
        }, 1000);
        
    } catch (error) {
        console.error('❌ 앱 초기화 중 오류:', error);
        showFirebaseErrorDialog('앱 초기화 중 오류가 발생했습니다.');
    }
}

// 🚨 Firebase 오류 다이얼로그 표시
function showFirebaseErrorDialog(message) {
    const errorDialog = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); z-index: 10000; display: flex; align-items: center; justify-content: center;">
            <div style="background: white; padding: 30px; border-radius: 10px; max-width: 500px; text-align: center; box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
                <div style="font-size: 3rem; margin-bottom: 20px;">🔥</div>
                <h3 style="color: #e74c3c; margin-bottom: 15px;">Firebase 연결 문제</h3>
                <p style="margin-bottom: 20px; line-height: 1.5;">${message}</p>
                <div style="margin-bottom: 20px;">
                    <p style="font-size: 0.9rem; color: #666;">가능한 원인:</p>
                    <ul style="text-align: left; font-size: 0.9rem; color: #666;">
                        <li>• 네트워크 연결 문제</li>
                        <li>• Firebase 서비스 일시 중단</li>
                        <li>• 브라우저 캐시 문제</li>
                        <li>• API 키 또는 설정 변경</li>
                    </ul>
                </div>
                <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
                    <button onclick="window.diagnoseFirebaseConnection()" style="padding: 8px 16px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 0.9rem;">
                        🔍 문제 진단
                    </button>
                    <button onclick="window.location.reload()" style="padding: 8px 16px; background: #2ecc71; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 0.9rem;">
                        🔄 새로고침
                    </button>
                    <button onclick="window.clearAppCache()" style="padding: 8px 16px; background: #f39c12; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 0.9rem;">
                        🧹 캐시 정리
                    </button>
                    <button onclick="window.fixFirebaseIssues()" style="padding: 8px 16px; background: #e74c3c; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 0.9rem;">
                        🔧 문제 해결
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', errorDialog);
}

// 모듈 초기화 함수 (안전한 방식)
function initializeModules() {
    // 안전한 초기화를 위해 약간의 지연 후 실행
    setTimeout(() => {
        // 학생 모듈 초기화
        try {
            if (typeof initEmotionModule === 'function') {
                initEmotionModule();
            }
        } catch (error) {
            // 모듈 초기화 오류는 조용히 처리
        }
        
        try {
            if (typeof initSctModule === 'function') {
                initSctModule();
            }
        } catch (error) {
            // 모듈 초기화 오류는 조용히 처리
        }
        
        try {
            if (typeof initHtpModule === 'function') {
                initHtpModule();
            }
        } catch (error) {
            // 모듈 초기화 오류는 조용히 처리
        }
        
        try {
            if (typeof initWorryModule === 'function') {
                initWorryModule();
            }
        } catch (error) {
            // 모듈 초기화 오류는 조용히 처리
        }
    }, 300);
}

// 교사 대시보드 초기화 함수
async function initializeTeacherDashboard() {
    console.log("교사 대시보드 초기화 시작");

    try {
        // 로딩 표시
        showLoading('교사 대시보드를 초기화하는 중...');

        // TeacherDashboard 전역 객체가 없으면 생성
        if (!window.TeacherDashboard) {
            window.TeacherDashboard = {
                currentTab: 'today',
                teacherInfo: AppState.currentUser,
                students: [],
                filters: {
                    school: '',
                    grade: '',
                    class: ''
                }
            };
        }

        // Firebase 연결 확인
        if (!window.db) {
            throw new Error("Firebase 데이터베이스가 초기화되지 않았습니다.");
        }

        // t-main.js 로딩 대기 및 초기화 함수 호출
        let initAttempts = 0;
        const maxAttempts = 10;
        
        const waitForTeacherMainModule = () => {
            return new Promise((resolve, reject) => {
                const checkModule = () => {
                    initAttempts++;
                    console.log(`교사 모듈 로딩 체크 시도 ${initAttempts}/${maxAttempts}`);
                    
                    if (typeof window.initializeTeacherDashboard === 'function') {
                        // t-main.js의 함수가 로드됨
                        console.log('✅ 교사 대시보드 함수 발견:', typeof window.initializeTeacherDashboard, window.initializeTeacherDashboard.name);
                        resolve();
                    } else if (initAttempts >= maxAttempts) {
                        reject(new Error("교사 대시보드 모듈 로딩 시간 초과"));
                    } else {
                        setTimeout(checkModule, 300);
                    }
                };
                checkModule();
            });
        };

        // 교사 모듈 로딩 대기
        await waitForTeacherMainModule();
        
        // t-main.js의 초기화 함수 호출
        console.log("t-main.js 모듈이 로드됨, 교사 대시보드 초기화 진행");
        const teacherMainInit = window.initializeTeacherDashboard;
        if (typeof teacherMainInit === 'function') {
            console.log('🚀 교사 대시보드 초기화 함수 실행 시작:', teacherMainInit.name);
            await teacherMainInit();
        } else {
            console.error('❌ 함수 타입:', typeof teacherMainInit);
            console.error('❌ 함수 내용:', teacherMainInit);
            throw new Error("교사 대시보드 초기화 함수를 찾을 수 없습니다.");
        }

        console.log("교사 대시보드 초기화 완료");
        
    } catch (error) {
        console.error("교사 대시보드 초기화 오류:", error);
        
        // 에러 발생 시 사용자에게 알림
        hideLoading();
        showAlert(`교사 대시보드 초기화에 실패했습니다.\n${error.message}\n\n페이지를 새로고침하거나 다시 로그인해주세요.`);
        
        // 3초 후 로그인 화면으로 돌아가기
        setTimeout(() => {
            showScreen('login-screen');
            // AppState 초기화
            AppState.currentUser = null;
            AppState.isTeacher = false;
            AppState.isAdmin = false;
            localStorage.removeItem('currentUser');
        }, 3000);
        
        return;
    } finally {
        // 로딩 숨김
        hideLoading();
    }
}



// =========================
// 모달 시스템 (수정된 버전)
// =========================

/**
 * 모달 시스템 초기화
 */
function initializeModalSystem() {
    console.log("모달 시스템 초기화 시작");

    // 기존 모달이 있는지 확인
    let modalBackdrop = document.getElementById('modal-backdrop');

    // 기존 모달이 없거나 제대로 구성되지 않은 경우 새로 생성
    if (!modalBackdrop) {
        console.log("모달 백드롭 생성 중...");
        modalBackdrop = document.createElement('div');
        modalBackdrop.id = 'modal-backdrop';
        modalBackdrop.className = 'modal-backdrop hidden';
        modalBackdrop.style.display = 'none';

        modalBackdrop.innerHTML = `
            <div class="modal-container medium">
                <div class="modal-header">
                    <h3 class="modal-title">제목</h3>
                    <button type="button" class="modal-close" onclick="hideModal()">×</button>
                </div>
                <div class="modal-body">
                    <!-- 모달 내용 -->
                </div>
            </div>
        `;

        document.body.appendChild(modalBackdrop);
        console.log("모달 백드롭 생성 완료");
    } else {
        // 🔧 기존 모달이 있어도 구조가 올바른지 확인하고 수정
        const modalContainer = modalBackdrop.querySelector('.modal-container');
        const modalTitle = modalBackdrop.querySelector('.modal-title');
        const modalBody = modalBackdrop.querySelector('.modal-body');
        
        if (!modalContainer || !modalTitle || !modalBody) {
            console.log("기존 모달 구조가 올바르지 않음. 재구성 중...");
            modalBackdrop.innerHTML = `
                <div class="modal-container medium">
                    <div class="modal-header">
                        <h3 class="modal-title">제목</h3>
                        <button type="button" class="modal-close" onclick="hideModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <!-- 모달 내용 -->
                    </div>
                </div>
            `;
        }
    }

    // 이벤트 리스너 등록 (기존 리스너 제거 후 새로 등록)
    const newModalBackdrop = document.getElementById('modal-backdrop');
    if (newModalBackdrop) {
        // 기존 이벤트 리스너 제거
        newModalBackdrop.replaceWith(newModalBackdrop.cloneNode(true));

        // 새로운 요소 참조
        const finalModalBackdrop = document.getElementById('modal-backdrop');

        // 백드롭 클릭 시 모달 닫기
        finalModalBackdrop.addEventListener('click', function(e) {
            if (e.target === finalModalBackdrop) {
                hideModal();
            }
        });

        console.log("모달 이벤트 리스너 등록 완료");
    }

    // ESC 키로 모달 닫기 (기존 리스너가 있을 수 있으므로 제거 후 등록)
    document.removeEventListener('keydown', modalEscapeHandler);
    document.addEventListener('keydown', modalEscapeHandler);

    console.log("모달 시스템 초기화 완료");
}

/**
 * ESC 키 핸들러
 */
function modalEscapeHandler(e) {
    if (e.key === 'Escape') {
        hideModal();
    }
}

/**
 * 모달 표시 (안전한 버전)
 * @param {string} title - 모달 제목
 * @param {string} content - 모달 내용 (HTML)
 * @param {string} size - 모달 크기 ('small', 'medium', 'large')
 */
function showModal(title, content, size = 'medium') {
    console.log(`모달 표시 시도: ${title}`);

    // 모달 백드롭 확인
    let modalBackdrop = document.getElementById('modal-backdrop');

    // 모달이 없으면 다시 초기화
    if (!modalBackdrop) {
        console.log("모달이 없어서 재초기화");
        initializeModalSystem();
        modalBackdrop = document.getElementById('modal-backdrop');
    }
    
    // 🔧 모달 구조가 올바른지 추가 확인
    if (modalBackdrop) {
        const modalContainer = modalBackdrop.querySelector('.modal-container');
        const modalTitle = modalBackdrop.querySelector('.modal-title');
        const modalBody = modalBackdrop.querySelector('.modal-body');
        
        if (!modalContainer || !modalTitle || !modalBody) {
            console.log("모달 구조가 불완전함. 초기화 재실행");
            initializeModalSystem();
            modalBackdrop = document.getElementById('modal-backdrop');
        }
    }

    if (!modalBackdrop) {
        console.error('모달 백드롭을 생성할 수 없습니다.');
        // 대체 방법으로 alert 사용
        alert(title + '\n\n' + content.replace(/<[^>]*>/g, ''));
        return;
    }

    // 🔧 이제 모달 구조가 보장되므로 안전하게 요소들 참조
    const modalContainer = modalBackdrop.querySelector('.modal-container');
    const modalTitle = modalBackdrop.querySelector('.modal-title');
    const modalBody = modalBackdrop.querySelector('.modal-body');

    // 모달 크기 설정
    modalContainer.className = `modal-container ${size}`;

    // 🔧 단순한 모달 크기 설정
    let maxWidth, width, maxHeight;
    
    // 크기별 설정 (단순화)
    switch(size) {
        case 'small':
            maxWidth = '450px';
            width = '90%';
            maxHeight = '80vh';
            break;
        case 'large':
            maxWidth = '900px';
            width = '95%';
            maxHeight = '90vh';
            break;
        case 'medium':
        default:
            maxWidth = '600px';
            width = '90%';
            maxHeight = '85vh';
            break;
    }
    
    modalContainer.style.cssText = `
        background: white !important;
        border-radius: 12px !important;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3) !important;
        max-width: ${maxWidth} !important;
        width: ${width} !important;
        max-height: ${maxHeight} !important;
        overflow-y: auto !important;
        margin: 0 auto !important;
        position: relative !important;
        z-index: 1 !important;
        min-height: 0 !important;
        transform: none !important;
        flex-shrink: 0 !important;
    `;

    // 모달 내용 설정
    modalTitle.textContent = title;
    modalBody.innerHTML = content;
    
    // 🔧 모달 내부 패딩 조정 (단순화)
    const modalHeader = modalBackdrop.querySelector('.modal-header');
    const padding = '20px';
    
    if (modalHeader) {
        modalHeader.style.cssText = `
            padding: ${padding} !important;
            border-bottom: 1px solid #e0e0e0 !important;
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
        `;
    }
    
    modalBody.style.cssText = `
        padding: ${padding} !important;
        overflow-y: auto !important;
    `;

    // 🔧 현재 보이는 화면(뷰포트) 기준으로 모달 배치
    console.log('모달 표시 - 현재 뷰포트 중앙 배치');
    
    // 현재 스크롤 위치 계산
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
    
    // 뷰포트 크기 계산
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    
    console.log(`현재 스크롤: ${scrollLeft}, ${scrollTop}, 뷰포트: ${viewportWidth}x${viewportHeight}`);
    
    // 절대 위치로 현재 보이는 화면에 모달 배치
    modalBackdrop.style.cssText = `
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

    
    // 🔧 추가: 모든 가능한 CSS 클래스 제거하여 충돌 방지 (admin-mode 포함)
    modalBackdrop.className = '';
    modalBackdrop.classList.add('modal-backdrop-active');
    
    // 🔧 관리자 모드의 영향을 받지 않도록 모달 컨테이너 스타일 강화
    modalContainer.classList.remove('admin-mode');
    modalContainer.style.cssText += `
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        color: #333 !important;
        line-height: 1.5 !important;
    `;
    
    modalBackdrop.classList.remove('hidden');

    // 🔧 스크롤 방지 (현재 위치 유지)
    document.body.style.overflow = 'hidden';
    
    console.log(`모달 표시 완료. 현재 뷰포트에 모달 배치됨`);

    console.log(`모달 표시 완료: ${title}`);
}

/**
 * 모달 숨기기 (안전한 버전)
 */
function hideModal() {
    console.log('모달 숨기기 시도');

    const modalBackdrop = document.getElementById('modal-backdrop');

    if (modalBackdrop) {
        modalBackdrop.classList.add('hidden');
        modalBackdrop.style.display = 'none';

        // 모달 내용 초기화
        const modalBody = modalBackdrop.querySelector('.modal-body');
        if (modalBody) {
            modalBody.innerHTML = '';
        }

        console.log('모달 숨김 완료');
    } else {
        console.warn('숨길 모달을 찾을 수 없습니다.');
    }

    // 🔧 스크롤 복원 (위치는 그대로 유지)
    document.body.style.overflow = '';
    
    console.log('스크롤 복원 완료');
}

/**
 * 확인 모달 표시 (안전한 버전)
 * @param {string} message - 확인 메시지
 * @param {function} onConfirm - 확인 버튼 클릭 시 실행할 함수
 * @param {function} onCancel - 취소 버튼 클릭 시 실행할 함수
 */
function showConfirmModal(message, onConfirm, onCancel) {
    const content = `
        <div style="text-align: center; padding: 20px;">
            <p style="font-size: 1.1rem; margin-bottom: 30px; line-height: 1.5;">${message}</p>
            <div style="display: flex; gap: 10px; justify-content: center;">
                <button type="button" class="btn btn-primary" onclick="confirmModalAction(true)">확인</button>
                <button type="button" class="btn btn-secondary" onclick="confirmModalAction(false)">취소</button>
            </div>
        </div>
    `;

    // 전역 콜백 함수 저장
    window._modalConfirmCallback = onConfirm;
    window._modalCancelCallback = onCancel;

    showModal('확인', content, 'small');
}

/**
 * 확인 모달 액션 처리
 */
function confirmModalAction(confirmed) {
    hideModal();

    if (confirmed && typeof window._modalConfirmCallback === 'function') {
        try {
            window._modalConfirmCallback();
        } catch (error) {
            console.error('확인 콜백 실행 오류:', error);
        }
    } else if (!confirmed && typeof window._modalCancelCallback === 'function') {
        try {
            window._modalCancelCallback();
        } catch (error) {
            console.error('취소 콜백 실행 오류:', error);
        }
    }

    // 콜백 함수 정리
    delete window._modalConfirmCallback;
    delete window._modalCancelCallback;
}

/**
 * 알림 모달 표시 (안전한 버전)
 * @param {string} message - 알림 메시지
 * @param {function} onOk - 확인 버튼 클릭 시 실행할 함수
 */
function showAlertModal(message, onOk) {
    // 현재 언어에 따른 직접 메시지 매핑
    let confirmText = '확인';
    
    if (window.I18n && window.I18n.currentLanguage) {
        if (window.I18n.currentLanguage === 'en') {
            confirmText = 'OK';
        } else if (window.I18n.currentLanguage === 'th') {
            confirmText = 'ตกลง';
        }
        // ko는 기본값 사용
    }
    
    const content = `
        <div style="text-align: center; padding: 20px;">
            <p style="font-size: 1.1rem; margin-bottom: 30px; line-height: 1.5;">${message}</p>
            <button type="button" class="btn btn-primary" onclick="alertModalAction()">${confirmText}</button>
        </div>
    `;

    // 전역 콜백 함수 저장
    window._modalAlertCallback = onOk;

    showModal('알림', content, 'small');
}

/**
 * 알림 모달 액션 처리
 */
function alertModalAction() {
    hideModal();

    if (typeof window._modalAlertCallback === 'function') {
        try {
            window._modalAlertCallback();
        } catch (error) {
            console.error('알림 콜백 실행 오류:', error);
        }
    }

    // 콜백 함수 정리
    delete window._modalAlertCallback;
}

// =========================
// =========================
// API 키 관리 함수들
// =========================

/**
 * 사용할 API 키 결정 (로그인 시 호출)
 * @param {Object} teacherData - 교사 데이터
 * @returns {string} - 사용할 API 키
 */
function determineActiveApiKey(teacherData) {
    const HARDCODED_FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg'; // 최종 대체 API 키
    
    // 교사 개인 API 키가 있고 유효한 경우 (1순위)
    if (teacherData && teacherData.apiKey && teacherData.apiKey.trim() && teacherData.apiKey.startsWith('AIza')) {
        console.log('✅ 교사 개인 API 키 사용:', teacherData.apiKey.substring(0, 10) + '...');
        return teacherData.apiKey.trim();
    } else {
        // 관리자가 설정한 기본 API 키 확인 (2순위)
        const adminSetApiKey = window.AppState?.apiKey;
        if (adminSetApiKey && adminSetApiKey.trim() && adminSetApiKey.startsWith('AIza')) {
            console.log('🔧 관리자 설정 기본 API 키 사용:', adminSetApiKey.substring(0, 10) + '...');
            return adminSetApiKey.trim();
        } else {
            console.log('📋 하드코딩된 대체 API 키 사용 (교사 개인 키 & 관리자 설정 키 없음)');
            return HARDCODED_FALLBACK_KEY;
        }
    }
}

/**
 * 모든 모듈에 API 키 설정 전파
 * @param {string} apiKey - 설정할 API 키
 */
function setGlobalApiKey(apiKey) {
    console.log('🔑 전역 API 키 설정:', apiKey.substring(0, 10) + '...');
    
    // AppState에도 업데이트 (관리자 설정 기본 키인 경우)
    if (!window.AppState.apiKey || window.AppState.apiKey !== apiKey) {
        window.AppState.apiKey = apiKey;
        console.log('🔧 AppState.apiKey 업데이트 완료');
    }
    
    // 기본 전역 함수 업데이트
    if (window.getActiveApiKey) {
        window._forcedApiKey = apiKey; // 강제 API 키 설정
    }
    
    // SCT 모듈 API 키 설정
    if (window.SCTModule && window.SCTModule.constants) {
        window.SCTModule.constants.GEMINI_API_KEY = apiKey;
        console.log('📝 SCT 모듈 API 키 업데이트 완료');
    }
    
    // HTP 모듈 API 키 설정 (전역 변수)
    if (typeof window !== 'undefined') {
        window.HTP_GEMINI_API_KEY = apiKey;
        console.log('🎨 HTP 모듈 API 키 업데이트 완료');
    }
    
    // Overview 모듈 API 키 설정
    if (typeof window !== 'undefined') {
        window.OVERVIEW_GEMINI_API_KEY = apiKey;
        console.log('📊 Overview 모듈 API 키 업데이트 완료');
    }
    
    console.log('🎯 모든 모듈 API 키 설정 완료!');
}

/**
 * 현재 설정된 API 키 확인 (개발용)
 */
function checkCurrentApiKeys() {
    return {
        forcedKey: !!window._forcedApiKey,
        sctModuleKey: !!window.SCTModule?.constants?.GEMINI_API_KEY,
        htpModuleKey: !!window.HTP_GEMINI_API_KEY,
        overviewModuleKey: !!window.OVERVIEW_GEMINI_API_KEY
    };
}

// =========================
// 기존 함수들 계속...
// =========================

// 🆕 세션 관리 시스템
function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function isValidSession() {
    const currentSessionId = sessionStorage.getItem('currentSessionId');
    const storedSessionId = localStorage.getItem('lastSessionId');
    
    // 세션 ID가 일치하는지 확인
    return currentSessionId && storedSessionId && currentSessionId === storedSessionId;
}

function createNewSession() {
    const sessionId = generateSessionId();
    sessionStorage.setItem('currentSessionId', sessionId);
    localStorage.setItem('lastSessionId', sessionId);
    return sessionId;
}

function clearSession() {
    sessionStorage.removeItem('currentSessionId');
    localStorage.removeItem('lastSessionId');
    
    // 🆕 학생 로그인 관련 캐시 클리어
    sessionStorage.removeItem('studentNumbersCache');
    sessionStorage.removeItem('lastStudentNumbersUpdate');
    
    // 🆕 감정 기록 관련 캐시 및 플래그 클리어
    sessionStorage.removeItem('emotionJustRecorded');
    delete window.emotionDataNeedsRefresh;
    delete window.isLoadingEmotionHistory;
    delete window.smoothEmotionLoad;
    delete window.emotionChartInstance;
    delete window.calendarState;
    
    // 감정 기록 관련 모든 sessionStorage 항목 클리어
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && (key.includes('emotion') || key.includes('chart') || key.includes('calendar'))) {
            keysToRemove.push(key);
        }
    }
    keysToRemove.forEach(key => sessionStorage.removeItem(key));
    
    // 🆕 감정 기록 탭 UI 완전 클리어
    const emotionHistoryTab = document.getElementById('emotion-history');
    if (emotionHistoryTab) {
        emotionHistoryTab.innerHTML = '';
        console.log('🧹 로그아웃 시 감정 기록 탭 UI 클리어');
    }
    
    console.log('🧹 학생 번호 목록 및 감정 기록 캐시 클리어 완료');
}

// 세션 관리 함수들을 전역으로 노출
window.generateSessionId = generateSessionId;
window.isValidSession = isValidSession;
window.createNewSession = createNewSession;
window.clearSession = clearSession;

// 🆕 페이지 포커스 시 세션 체크
window.addEventListener('focus', function() {
    // 로그인된 상태에서만 세션 체크
    if (localStorage.getItem('currentUser')) {
        if (!isValidSession()) {
            console.log('🚪 브라우저 재활성화 시 세션 만료 감지, 자동 로그아웃');
            logout();
        }
    }
});

// 🆕 페이지 가시성 변경 시 세션 체크
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && localStorage.getItem('currentUser')) {
        if (!isValidSession()) {
            console.log('🚪 페이지 재표시 시 세션 만료 감지, 자동 로그아웃');
            logout();
        }
    }
});

// 로그인 상태 확인 함수 (세션 관리 포함)
function checkLoginStatus() {
    try {
        const savedUserData = localStorage.getItem('currentUser');

        if (savedUserData) {
            // 세션 유효성 확인
            if (!isValidSession()) {
                console.log('🚪 세션이 만료되었습니다. 자동 로그아웃 처리');
                logout();
                return false;
            }

            AppState.currentUser = JSON.parse(savedUserData);
            AppState.isTeacher = AppState.currentUser.isTeacher || false;
            AppState.isAdmin = AppState.currentUser.isAdmin || false;
            AppState.userType = AppState.isAdmin ? 'admin' : (AppState.isTeacher ? 'teacher' : 'student');
        
            // 🆕 API 키 확인 및 설정
            if (AppState.isTeacher || AppState.isAdmin) {
                // 교사/관리자인 경우
                const finalApiKey = determineActiveApiKey(AppState.currentUser);
                AppState.apiKey = finalApiKey;
                setGlobalApiKey(finalApiKey);
                console.log('🔑 교사/관리자 로그인 상태 복원 시 API 키 설정 완료');
            } else {
                // 학생인 경우 담임교사의 API 키 확인
                console.log('🔍 학생 상태 복원, 담임교사 API 키 확인 중...');
                setTimeout(async () => {
                    try {
                        const teacherApiKey = await getTeacherApiKey(
                            AppState.currentUser.school, 
                            AppState.currentUser.grade, 
                            AppState.currentUser.class
                        );
                        if (teacherApiKey) {
                            console.log('✅ 담임교사 API 키 확인됨, 전역 API 키 설정');
                            setGlobalApiKey(teacherApiKey);
                        } else {
                            console.log('📋 담임교사 API 키 없음, 기본 공용 API 키 사용');
                            setGlobalApiKey('AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg');
                        }
                    } catch (error) {
                        console.warn('담임교사 API 키 확인 실패:', error);
                        setGlobalApiKey('AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg');
                    }
                }, 500); // 0.5초 후 API 키 설정
            }
        
            console.log("로그인 상태 복원됨:", AppState.currentUser.name);
        
            // 관리자 모드일 때 body에 클래스 추가
            if (AppState.isAdmin) {
                document.body.classList.add('admin-mode');
                console.log('관리자 모드로 복원됨');
            }
        
            if (AppState.isTeacher || AppState.isAdmin) {
                showScreen('teacher-dashboard');
        
                // 교사/관리자 대시보드 초기화
                setTimeout(() => {
                    initializeTeacherDashboard();
                }, 100);
            } else {
                showScreen('student-dashboard');
                setTimeout(async () => {
                    // 🔧 수정: student-dashboard.js의 함수 호출
                    if (typeof window.updateStudentDashboard === 'function') {
                        await window.updateStudentDashboard();
                    }
                }, 100);
            }

            // 저장된 테마와 아바타 적용
            if (AppState.currentUser && AppState.currentUser.theme) {
                applyUserTheme(AppState.currentUser.theme);
            }
            
            // 🔧 추가: 저장된 아바타도 적용
            if (AppState.currentUser && AppState.currentUser.avatar) {
                // student-dashboard.js의 applyUserAvatar 함수 사용
                if (typeof window.applyUserAvatar === 'function') {
                    window.applyUserAvatar(AppState.currentUser.avatar);
                }
            }
        } else {
            showScreen('login-screen');
            const studentTab = document.querySelector('#login-screen .tab-btn[data-tab="student-login"]');
            if (studentTab) {
                studentTab.click();
            }
        }
    } catch (error) {
        console.error("로그인 상태 확인 중 오류 발생:", error);
        // 오류 발생 시 세션 정리하고 로그인 화면으로
        clearSession();
        localStorage.removeItem('currentUser');
        showScreen('login-screen');
    }
}

// 현재 날짜 표시 함수
function updateCurrentDate() {
    const today = new Date();
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const formattedDate = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일 ${dayNames[today.getDay()]}요일`;

    const dateElements = document.querySelectorAll('#current-date');
    dateElements.forEach(el => {
        if (el) el.textContent = formattedDate;
    });
}

// 로그인 관련 이벤트 설정
function setupLoginEvents() {
    // 학생 로그인 폼
    const studentLoginForm = document.getElementById('student-login-form');
    if (studentLoginForm) {
        studentLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleStudentLogin();
        });
    }

    // 교사 로그인 폼
    const teacherLoginForm = document.getElementById('teacher-login-form');
    if (teacherLoginForm) {
        teacherLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleTeacherLogin();
        });
    }

    // 교사 회원가입 버튼 - 새로운 모달 방식 사용
    const registerTeacherBtn = document.getElementById('register-teacher-btn');
    if (registerTeacherBtn) {
        registerTeacherBtn.addEventListener('click', function() {
            console.log('회원가입 버튼 클릭됨');
            if (typeof showTeacherRegister === 'function') {
                showTeacherRegister();
            } else {
                console.error('showTeacherRegister 함수를 찾을 수 없습니다');
            }
        });
    }
    // 학년/반 선택 시 번호 업데이트
    setupStudentNumberUpdate();

    // 학교 입력란 자동완성
    setupSchoolAutoComplete();

}

// ===== NEIS 학교 검색 공통 모듈 =====

const _NEIS_API_KEY = 'ef71beced5f74218953288441b82f818';
const _NEIS_REGIONS = [
    {n:'서울',c:'B10'},{n:'부산',c:'C10'},{n:'대구',c:'D10'},{n:'인천',c:'E10'},
    {n:'광주',c:'F10'},{n:'대전',c:'G10'},{n:'울산',c:'H10'},{n:'세종',c:'I10'},
    {n:'경기',c:'J10'},{n:'강원',c:'K10'},{n:'충북',c:'M10'},{n:'충남',c:'N10'},
    {n:'전북',c:'P10'},{n:'전남',c:'Q10'},{n:'경북',c:'R10'},{n:'경남',c:'S10'},{n:'제주',c:'T10'}
];

// NEIS 검색 UI HTML 생성 (prefix별 고유 ID 사용)
window._buildNeisSearchUI = function(prefix, currentSchool) {
    const regionOpts = _NEIS_REGIONS.map(r => `<option value="${r.c}">${r.n}</option>`).join('');
    const selected = !!currentSchool;
    return `<div id="${prefix}-neis-wrap" style="border:1px solid #e0e4ef;border-radius:8px;padding:10px;background:#f8faff;margin-top:4px;">
        <div id="${prefix}-neis-search-row" style="display:${selected?'none':'flex'};gap:6px;align-items:center;flex-wrap:wrap;">
            <select id="${prefix}-neis-region" style="padding:7px 8px;border:1px solid #ddd;border-radius:6px;font-size:0.85rem;min-width:76px;background:white;">
                <option value="">전체</option>${regionOpts}
            </select>
            <input type="text" id="${prefix}-neis-input" placeholder="학교명 검색 (예: 탐험초)"
                   style="flex:1;min-width:140px;padding:7px 10px;border:1px solid #ddd;border-radius:6px;font-size:0.85rem;"
                   onkeydown="if(event.key==='Enter'){event.preventDefault();window._neisSearch('${prefix}');}">
            <button type="button" onclick="window._neisSearch('${prefix}')"
                    style="padding:7px 12px;background:#2563eb;color:white;border:none;border-radius:6px;cursor:pointer;font-size:0.85rem;white-space:nowrap;">
                🔍 검색
            </button>
        </div>
        <div id="${prefix}-neis-results" style="display:none;max-height:200px;overflow-y:auto;border:1px solid #ddd;border-radius:6px;background:white;margin-top:6px;box-shadow:0 2px 8px rgba(0,0,0,0.08);"></div>
        <div id="${prefix}-neis-selected" style="display:${selected?'flex':'none'};align-items:center;gap:8px;padding:8px 10px;background:#e8f5e9;border-radius:6px;font-size:0.85rem;color:#2e7d32;margin-top:4px;">
            ✅ <strong id="${prefix}-neis-sname">${currentSchool||''}</strong>
            <button type="button" onclick="window._neisClear('${prefix}')"
                    style="margin-left:auto;padding:3px 8px;background:white;border:1px solid #c8e6c9;border-radius:4px;color:#555;cursor:pointer;font-size:0.78rem;">
                다시 검색
            </button>
        </div>
    </div>`;
};

// NEIS API 학교 검색
window._neisSearch = async function(prefix) {
    const regionCode = document.getElementById(`${prefix}-neis-region`)?.value || '';
    const schoolName = document.getElementById(`${prefix}-neis-input`)?.value?.trim() || '';
    if (!schoolName) { alert('학교명을 입력하세요.'); return; }

    const btn = document.querySelector(`#${prefix}-neis-search-row button`);
    if (btn) { btn.disabled = true; btn.textContent = '검색중...'; }

    try {
        let url = `https://open.neis.go.kr/hub/schoolInfo?KEY=${_NEIS_API_KEY}&Type=json&pIndex=1&pSize=20&SCHUL_NM=${encodeURIComponent(schoolName)}`;
        if (regionCode) url += `&ATPT_OFCDC_SC_CODE=${regionCode}`;

        const res = await fetch(url);
        const data = await res.json();
        const resultsDiv = document.getElementById(`${prefix}-neis-results`);
        if (!resultsDiv) return;

        if (data.RESULT?.CODE === 'INFO-200' || !data.schoolInfo?.[1]?.row?.length) {
            resultsDiv.innerHTML = '<div style="padding:12px;color:#888;text-align:center;font-size:0.9rem;">검색 결과가 없습니다.</div>';
            resultsDiv.style.display = 'block';
            window[`_neisRes_${prefix}`] = [];
            return;
        }

        const schools = data.schoolInfo[1].row;
        window[`_neisRes_${prefix}`] = schools;

        resultsDiv.innerHTML = schools.map((s, i) => `
            <div onclick="window._neisSelect('${prefix}', ${i})"
                 style="padding:10px 12px;cursor:pointer;border-bottom:1px solid #f0f0f0;"
                 onmouseover="this.style.background='#f0f6ff'" onmouseout="this.style.background=''">
                <strong style="font-size:0.9rem;">${s.SCHUL_NM}</strong>
                <span style="font-size:0.78rem;color:#888;margin-left:6px;">${s.SCHUL_KND_SC_NM||''}</span>
                <div style="font-size:0.78rem;color:#aaa;margin-top:2px;">${s.LCTN_SC_NM||''} ${s.ORG_RDNMA||''}</div>
            </div>`).join('');
        resultsDiv.style.display = 'block';
    } catch(e) {
        console.error('NEIS 검색 오류:', e);
        alert('학교 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔍 검색'; }
    }
};

// NEIS 검색결과에서 학교 선택
window._neisSelect = function(prefix, index) {
    const school = window[`_neisRes_${prefix}`]?.[index];
    if (!school) return;

    // 학교명 정규화: "탐험초등학교" → "탐험초"
    let normalizedName = school.SCHUL_NM;
    if (normalizedName.endsWith('초등학교')) normalizedName = normalizedName.replace('초등학교', '초');
    else if (normalizedName.endsWith('초등')) normalizedName = normalizedName.replace('초등', '초');

    // NEIS 코드 저장
    window[`_neisData_${prefix}`] = {
        atptCode: school.ATPT_OFCDC_SC_CODE,
        schulCode: school.SD_SCHUL_CODE,
        schoolName: normalizedName,
        fullName: school.SCHUL_NM
    };

    // 동일 prefix의 기존 텍스트 입력 필드도 업데이트 (예: add-teacher-school, edit-teacher-school)
    const textInput = document.getElementById(`${prefix}-school`);
    if (textInput) textInput.value = normalizedName;

    // UI 업데이트
    const resultsDiv = document.getElementById(`${prefix}-neis-results`);
    const searchRow = document.getElementById(`${prefix}-neis-search-row`);
    const selDiv = document.getElementById(`${prefix}-neis-selected`);
    const selName = document.getElementById(`${prefix}-neis-sname`);

    if (resultsDiv) resultsDiv.style.display = 'none';
    if (searchRow) searchRow.style.display = 'none';
    if (selDiv) selDiv.style.display = 'flex';
    if (selName) selName.textContent = `${normalizedName} (${school.LCTN_SC_NM || school.ATPT_OFCDC_SC_CODE})`;
};

// 학교 선택 초기화 (다시 검색)
window._neisClear = function(prefix) {
    window[`_neisData_${prefix}`] = null;

    // 텍스트 입력 필드도 초기화
    const textInput = document.getElementById(`${prefix}-school`);
    if (textInput) textInput.value = '';

    const selDiv = document.getElementById(`${prefix}-neis-selected`);
    const resultsDiv = document.getElementById(`${prefix}-neis-results`);
    const searchRow = document.getElementById(`${prefix}-neis-search-row`);
    const inputEl = document.getElementById(`${prefix}-neis-input`);

    if (selDiv) selDiv.style.display = 'none';
    if (resultsDiv) resultsDiv.style.display = 'none';
    if (searchRow) searchRow.style.display = 'flex';
    if (inputEl) inputEl.value = '';
};

// Firebase에 schoolSettings 사전 저장 (급식 모듈 캐시 사전 준비) - 전역 노출
window._saveSchoolSettingsCache = async function _saveSchoolSettingsCache(school, grade, className, neisAtptCode, neisSchulCode) {
    if (!neisAtptCode || !neisSchulCode || !school || !grade || !className) return;
    try {
        const cacheKey = `${school}_${grade}_${className}`.replace(/[^a-zA-Z0-9가-힣_]/g, '');
        const cacheRef = window.doc(window.db, 'schoolSettings', cacheKey);
        await window.setDoc(cacheRef, {
            neisInfo: { SCHUL_NM: school, ATPT_OFCDC_SC_CODE: neisAtptCode, SD_SCHUL_CODE: neisSchulCode },
            savedAt: new Date().toISOString()
        });
        console.log('✅ schoolSettings 사전 저장 완료:', cacheKey);
    } catch(e) {
        console.warn('schoolSettings 사전 저장 실패:', e);
    }
};

/**
 * 교사 회원가입 모달 표시
 */
function showTeacherRegister() {
    console.log('교사 회원가입 모달 표시');
    
    const registerContent = `
        <div style="padding: 1rem 2rem; max-width: 600px;">
            <form id="modal-teacher-register-form">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">아이디 *</label>
                        <input type="text" id="modal-reg-teacher-id" placeholder="영문, 숫자 4-20자" required
                               style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">이름 *</label>
                        <input type="text" id="modal-reg-teacher-name" placeholder="실명 입력" required
                               style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    </div>
                </div>
                
                <div style="margin-bottom: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">이메일 *</label>
                    <input type="email" id="modal-reg-teacher-email" placeholder="example@school.kr" required
                           style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">비밀번호 *</label>
                        <input type="password" id="modal-reg-teacher-password" placeholder="영문, 숫자 4자 이상" required
                               style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">비밀번호 확인 *</label>
                        <input type="password" id="modal-reg-teacher-password-confirm" placeholder="비밀번호 재입력" required
                               style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    </div>
                </div>

                <div style="margin-bottom: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">학교 * <span style="font-size:0.8rem;color:#2563eb;font-weight:400;">NEIS에서 검색하여 선택해주세요</span></label>
                    ${window._buildNeisSearchUI('reg-teacher')}
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">학년 *</label>
                        <select id="modal-reg-teacher-grade" required
                                style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                            <option value="">선택</option>
                            <option value="3">3학년</option>
                            <option value="4">4학년</option>
                            <option value="5">5학년</option>
                            <option value="6">6학년</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">반 *</label>
                        <input type="number" id="modal-reg-teacher-class" placeholder="숫자" min="1" max="20" required
                               style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    </div>
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">보안질문 *</label>
                    <select id="modal-reg-teacher-security-question" required
                            style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem; margin-bottom: 0.75rem;">
                        <option value="">보안질문을 선택하세요</option>
                        <option value="pet">어린 시절 기르던 애완동물의 이름은?</option>
                        <option value="school">출신 초등학교의 이름은?</option>
                        <option value="teacher">가장 기억에 남는 선생님의 성함은?</option>
                        <option value="friend">가장 친한 친구의 이름은?</option>
                        <option value="food">가장 좋아하는 음식은?</option>
                        <option value="place">가장 기억에 남는 여행지는?</option>
                    </select>
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">보안질문 답변 *</label>
                    <input type="text" id="modal-reg-teacher-security-answer" placeholder="보안질문의 답변을 입력하세요" required
                        style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    <p style="font-size: 0.8rem; color: #666; margin-top: 0.25rem;">
                        아이디/비밀번호 찾기 시 사용됩니다. 정확하게 기억할 수 있는 답변을 입력해주세요.
                    </p>
                </div>

                <div style="margin-bottom: 1.5rem; border: 2px solid #e3f2fd; border-radius: 0.75rem; padding: 1.25rem; background: #f8fdff;">
                    <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.7rem;">
                        <span style="font-size: 1.5rem;">🚀</span>
                        <div>
                            <h4 style="margin: 0; font-size: 1rem; color: #1976d2; font-weight: 600;">AI 분석 성능 향상 (선택사항)</h4>
                            <p style="margin: 0; font-size: 0.85rem; color: #666;">개인 API 키로 더 안정적인 AI 분석을 경험하세요</p>
                        </div>
                    </div>
                    
                    <div style="background: white; border-radius: 0.8rem; padding: 0.75rem; margin-bottom: 0.5rem; border-left: 4px solid #4caf50;">
                        <h5 style="margin: 0 0 0.25rem 0; color: #2e7d32; font-size: 0.9rem; font-weight: 600;">📋 간단한 3단계 설정</h5>
                        <ol style="margin: 0; padding-left: 1.2rem; font-size: 0.8rem; color: #555; line-height: 1.4;">
                            <li style="margin-bottom: 0.15rem;"><strong>구글 계정으로 로그인</strong> → 아래 버튼 클릭</li>
                            <li style="margin-bottom: 0.15rem;"><strong>"API 키 만들기" 버튼</strong> 클릭</li>
                            <li><strong>생성된 키를 복사</strong>해서 아래에 붙여넣기</li>
                        </ol>
                    </div>
                    
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.75rem;">
                        <button type="button" onclick="window.open('https://aistudio.google.com/apikey', '_blank')"
                                style="padding: 0.6rem 1rem; font-size: 0.9rem; border: 1px solid #4285f4; background: #4285f4; color: white; border-radius: 0.5rem; cursor: pointer; display: flex; align-items: center; gap: 0.5rem; font-weight: 500;">
                            🔑 API 키 발급받기 (무료)
                        </button>
                        <span style="font-size: 0.8rem; color: #666;">← 새 창에서 열립니다</span>
                    </div>
                    
                    <input type="text" id="modal-reg-teacher-api-key" placeholder="여기에 발급받은 API 키를 붙여넣으세요 (예: AIzaSyB...)"
                        style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem; font-family: monospace; font-size: 0.9rem;">
                    
                    <div style="display: flex; align-items: start; gap: 0.5rem; margin-top: 0.75rem; padding: 0.75rem; background: #fff3e0; border-radius: 0.5rem; border-left: 4px solid #ff9800;">
                        <span style="font-size: 1rem;">💡</span>
                        <div style="font-size: 0.8rem; color: #e65100; line-height: 1.4;">
                            <strong>꼭 입력하지 않아도 됩니다!</strong><br>
                            • 입력 안 해도: 모든 기본 기능 정상 작동<br>
                            • 입력하면: AI 분석 속도 향상 + 더 안정적인 결과 제공
                        </div>
                    </div>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button type="button" onclick="hideModal()" 
                            style="padding: 0.75rem 1.5rem; border: 1px solid #ddd; background: white; border-radius: 0.5rem; cursor: pointer;">
                        취소
                    </button>
                    <button type="submit"
                            style="padding: 0.75rem 1.5rem; border: none; background: var(--admin-primary, #2563eb); color: white; border-radius: 0.5rem; cursor: pointer;">
                        회원가입
                    </button>
                </div>
            </form>
        </div>
    `;
    
    showModal('교사 회원가입', registerContent, 'medium');
    
    // 폼 이벤트 리스너 추가
    const modalForm = document.getElementById('modal-teacher-register-form');
    if (modalForm) {
        modalForm.addEventListener('submit', handleModalTeacherRegistration);
    }
}

/**
 * 모달 교사 회원가입 처리
 */
async function handleModalTeacherRegistration(event) {
    event.preventDefault();
    
    const id = document.getElementById('modal-reg-teacher-id').value.trim();
    const name = document.getElementById('modal-reg-teacher-name').value.trim();
    const email = document.getElementById('modal-reg-teacher-email').value.trim();
    const password = document.getElementById('modal-reg-teacher-password').value;
    const passwordConfirm = document.getElementById('modal-reg-teacher-password-confirm').value;
    const grade = document.getElementById('modal-reg-teacher-grade').value;
    const className = document.getElementById('modal-reg-teacher-class').value;
    const apiKey = document.getElementById('modal-reg-teacher-api-key').value.trim();
    const securityQuestion = document.getElementById('modal-reg-teacher-security-question').value;
    const securityAnswer = document.getElementById('modal-reg-teacher-security-answer').value.trim();

    // NEIS 학교 선택 확인
    const neisData = window['_neisData_reg-teacher'];
    if (!neisData) {
        alert('학교를 NEIS에서 검색하여 선택해주세요.\n(학교 입력란에서 학교명을 검색하고 목록에서 선택하세요)');
        return;
    }
    const school = neisData.schoolName;

    // 유효성 검사
    if (!id || !name || !email || !password || !grade || !className || !securityQuestion || !securityAnswer) {
        alert('필수 항목을 모두 입력해주세요.');
        return;
    }

    if (password !== passwordConfirm) {
        alert('비밀번호가 일치하지 않습니다.');
        return;
    }

    if (password.length < 4) {
        alert('비밀번호는 4자 이상이어야 합니다.');
        return;
    }

    try {
        showLoading('교사 계정을 생성하는 중...');

        const result = await registerTeacher(id, password, name, school, grade, className, apiKey, securityQuestion, securityAnswer, neisData.atptCode, neisData.schulCode, email);
        
        if (result.success) {
            hideModal();
            alert('교사 회원가입이 완료되었습니다!');
            
            // 교사 로그인 탭으로 전환
            const teacherTab = document.querySelector('#login-screen .tab-btn[data-tab="teacher-login"]');
            if (teacherTab) {
                teacherTab.click();
            }
        } else {
            alert(result.message || '회원가입에 실패했습니다.');
        }
    } catch (error) {
        console.error('교사 회원가입 오류:', error);
        alert('회원가입 처리 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 학생 번호 업데이트 설정
function setupStudentNumberUpdate() {
    const studentGradeSelect = document.getElementById('studentGrade');
    const studentClassSelect = document.getElementById('studentClass');
    const studentSchoolInput = document.getElementById('studentSchool');

    if (studentGradeSelect) {
        studentGradeSelect.addEventListener('change', function() {
            if (this.value && studentSchoolInput.value) {
                updateStudentClasses();
            }
        });
    }

    if (studentClassSelect) {
        studentClassSelect.addEventListener('change', function() {
            if (this.value && studentGradeSelect.value && studentSchoolInput.value) {
                updateStudentNumbers();
            }
        });
    }

    if (studentSchoolInput) {
        studentSchoolInput.addEventListener('blur', function() {
            if (studentGradeSelect.value && this.value) {
                updateStudentClasses();
            }
        });
    }
}

// 반 목록 업데이트
async function updateStudentClasses() {
    const school = document.getElementById('studentSchool').value;
    const grade = document.getElementById('studentGrade').value;
    const classSelect = document.getElementById('studentClass');
    const numberSelect = document.getElementById('studentNumber');

    if (!school || !grade || !classSelect) return;

    // 반/번호 초기화
    classSelect.innerHTML = '<option value="">선택</option>';
    if (numberSelect) numberSelect.innerHTML = '<option value="">선택</option>';

    const cacheKey = `classes-${school}-${grade}`;
    const cached = sessionStorage.getItem(cacheKey);
    const cachedTime = sessionStorage.getItem(`${cacheKey}-time`);
    if (cached && cachedTime && Date.now() - parseInt(cachedTime) < 5 * 60 * 1000) {
        renderClassOptions(JSON.parse(cached), classSelect);
        return;
    }

    try {
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            throw new Error("Firebase 미초기화");
        }
        const q = window.query(
            window.collection(window.db, "students"),
            window.where("school", "==", school),
            window.where("grade", "==", grade)
        );
        const snap = await window.getDocs(q);
        const classSet = new Set();
        snap.forEach(doc => {
            const c = doc.data().class;
            if (c) classSet.add(c);
        });
        const classes = Array.from(classSet).sort((a, b) => parseInt(a) - parseInt(b));
        sessionStorage.setItem(cacheKey, JSON.stringify(classes));
        sessionStorage.setItem(`${cacheKey}-time`, Date.now().toString());
        renderClassOptions(classes, classSelect);
    } catch (e) {
        console.error('반 목록 가져오기 오류:', e);
    }
}

function renderClassOptions(classes, classSelect) {
    const fragment = document.createDocumentFragment();
    const def = document.createElement('option');
    def.value = '';
    def.textContent = '선택';
    fragment.appendChild(def);
    classes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = `${c}반`;
        fragment.appendChild(opt);
    });
    classSelect.innerHTML = '';
    classSelect.appendChild(fragment);
}

// 학교 자동완성 설정
function setupSchoolAutoComplete() {
    const studentSchoolInput = document.getElementById('studentSchool');
    if (studentSchoolInput) {
        studentSchoolInput.addEventListener('blur', function() {
            if (this.value.length > 0 && !this.value.endsWith('초')) {
                if (this.value.endsWith('초등학교')) {
                    this.value = this.value.replace('초등학교', '초');
                } else if (this.value.endsWith('초등')) {
                    this.value = this.value.replace('초등', '초');
                } else {
                    const confirmAdd = confirm(`'${this.value}'에 '초'를 붙일까요?`);
                    if (confirmAdd) {
                        this.value = this.value + '초';
                    }
                }
            }
        });
    }
}

// 학생 로그인 처리
async function handleStudentLogin() {
    const school = document.getElementById('studentSchool').value;
    const grade = document.getElementById('studentGrade').value;
    const className = document.getElementById('studentClass').value;
    const number = document.getElementById('studentNumber').value;
    const password = document.getElementById('studentPassword').value;

    // 반 번호 유효성 검사 추가
    if (!school || !grade || !className || !number || !password) {
        showAlert('모든 항목을 입력해주세요.');
        return;
    }



    showLoading('로그인 중...');

    try {
        // 디버깅을 위한 로그 추가
        console.log('학생 로그인 시도:', { school, grade, className, number, password });
        
        const result = await studentLogin(school, grade, className, number, password);

        if (result.success) {
            // 다국어 시스템 언어 설정 저장 (로그인 시점)
            const currentLanguageFromSelector = document.getElementById('language-selector')?.value || 'ko';
            localStorage.setItem('studentLanguage', currentLanguageFromSelector);
            localStorage.setItem('selectedLanguage', currentLanguageFromSelector);
            console.log('🌐 로그인 시 언어 설정 저장:', currentLanguageFromSelector, '(studentLanguage, selectedLanguage)');

            // 🔄 학교명 변경 대응: 로그인 직후 최신 학생 정보 가져오기
            let studentData = result.data;
            
            try {
                console.log('🔄 로그인 시 최신 학생 정보 조회 중...');
                const studentsRef = window.collection(window.db, "students");
                
                // 먼저 기본 정보로 검색
                let studentQuery = window.query(studentsRef,
                    window.where("school", "==", school),
                    window.where("grade", "==", grade),
                    window.where("class", "==", className),
                    window.where("number", "==", number)
                );
                let studentSnapshot = await window.getDocs(studentQuery);
                
                // 숫자형으로도 검색 시도
                if (studentSnapshot.empty) {
                    const numberInt = parseInt(number);
                    studentQuery = window.query(studentsRef,
                        window.where("school", "==", school),
                        window.where("grade", "==", grade),
                        window.where("class", "==", className),
                        window.where("number", "==", numberInt)
                    );
                    studentSnapshot = await window.getDocs(studentQuery);
                }
                
                // 최신 정보로 업데이트
                if (!studentSnapshot.empty) {
                    const latestStudentData = studentSnapshot.docs[0].data();
                    studentData = {
                        ...latestStudentData,
                        id: studentSnapshot.docs[0].id
                    };
                    console.log('🔄 최신 학생 정보로 업데이트됨:', studentData);
                } else {
                    console.log('🔄 최신 정보 조회 실패, 기존 정보 사용');
                }
            } catch (error) {
                console.error('🔄 최신 학생 정보 조회 오류:', error);
                console.log('🔄 기존 정보로 로그인 계속 진행');
            }
            
            AppState.currentUser = {
                ...studentData,
                isTeacher: false,
                isAdmin: false
            };
            AppState.userType = 'student';

            const teacherApiKey = await getTeacherApiKey(studentData.school, studentData.grade, studentData.class);
            if (teacherApiKey && teacherApiKey.trim() !== '') {
                AppState.apiKey = teacherApiKey;
                AppState.currentUser.apiKey = teacherApiKey;
            }

            localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));

            // 🆕 새 세션 생성
            createNewSession();
            console.log('🆕 새 로그인 세션 생성됨');
            
            // 🆕 학생 로그인 시 감정 기록 관련 캐시 및 UI 완전 클리어
            delete window.emotionDataNeedsRefresh;
            delete window.isLoadingEmotionHistory;
            delete window.smoothEmotionLoad;
            delete window.emotionChartInstance;
            delete window.calendarState;
            sessionStorage.removeItem('emotionJustRecorded');
            
            // 🆕 감정 기록 탭 UI 완전 초기화
            setTimeout(() => {
                const emotionHistoryTab = document.getElementById('emotion-history');
                if (emotionHistoryTab) {
                    emotionHistoryTab.innerHTML = '';
                    console.log('🧹 새 학생 로그인 - 감정 기록 탭 UI 초기화');
                }
            }, 100);
            
            console.log('🧹 새 학생 로그인 - 감정 기록 캐시 및 UI 초기화 완료');

            // 🔧 수정: student-dashboard.js의 함수 호출
            if (typeof window.updateStudentDashboard === 'function') {
                await window.updateStudentDashboard();
            }
            
            // 🔧 추가: 로그인 후 저장된 테마와 아바타 적용
            if (studentData.theme && typeof window.applyUserTheme === 'function') {
                window.applyUserTheme(studentData.theme);
            }
            
            if (studentData.avatar && typeof window.applyUserAvatar === 'function') {
                window.applyUserAvatar(studentData.avatar);
            }
            
            showScreen('student-dashboard');
            
            // 안내 팝업 확인 및 표시 (로그인 후 약간 지연)
            setTimeout(() => { checkAndShowNotice('student'); }, 700);
            
            // 대시보드 표시 후 언어 설정 적용
            setTimeout(async () => {
                if (typeof window.I18n !== 'undefined') {
                    try {
                        const savedLanguage = localStorage.getItem('studentLanguage') || 'ko';
                        console.log('대시보드 표시 후 언어 설정 적용:', savedLanguage);
                        
                        if (savedLanguage !== 'ko') {
                            await window.I18n.changeLanguage(savedLanguage);
                        } else {
                            // 한국어인 경우에도 페이지 번역 재적용
                            window.I18n.translatePage();
                        }
                        
                        console.log('학생 대시보드 언어 설정 적용 완료');
                    } catch (error) {
                        console.error('대시보드 언어 설정 적용 실패:', error);
                    }
                }
            }, 200);
        } else {
            showAlert(result.message || '로그인에 실패했습니다.');
        }
    } catch (error) {
        console.error('학생 로그인 오류:', error);
        showAlert('로그인 처리 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 교사 로그인 처리
async function handleTeacherLogin() {
    const id = document.getElementById('teacherId').value;
    const password = document.getElementById('teacherPassword').value;

    if (!id || !password) {
        showAlert('아이디와 비밀번호를 입력해주세요.');
        return;
    }

    showLoading('로그인 중...');

    try {
        const result = await teacherLogin(id, password);

        if (result.success) {
            AppState.currentUser = {
                ...result.data,
                isTeacher: true,
                isAdmin: result.isAdmin || false
            };
            AppState.isAdmin = result.isAdmin || false;
            AppState.isTeacher = true;
            AppState.userType = result.isAdmin ? 'admin' : 'teacher';
        
            // 🆕 API 키 확인 및 전역 설정
            const finalApiKey = determineActiveApiKey(result.data);
            AppState.apiKey = finalApiKey;
            
            // 🆕 모든 모듈에 API 키 설정 전파
            setGlobalApiKey(finalApiKey);
        
            localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));

            // 🆕 새 세션 생성
            createNewSession();
            console.log('🆕 새 교사 로그인 세션 생성됨');
        
            // 관리자 모드일 때 body에 클래스 추가
            if (result.isAdmin) {
                document.body.classList.add('admin-mode');
                console.log('관리자 모드로 로그인됨');
            }
        
            showScreen('teacher-dashboard');
            
            // 안내 팝업 확인 및 표시 (로그인 후 약간 지연)
            setTimeout(() => { checkAndShowNotice(result.isAdmin ? 'admin' : 'teacher'); }, 1000);
        
            // 교사/관리자 대시보드 초기화
            setTimeout(() => {
                initializeTeacherDashboard();
            }, 100);
        } else {
            showAlert(result.message || '로그인에 실패했습니다.');
        }
    } catch (error) {
        console.error('교사 로그인 오류:', error);
        showAlert('로그인 처리 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 교사 회원가입 함수
async function registerTeacher(id, password, name, school, grade, className, apiKey, securityQuestion, securityAnswer, neisAtptCode, neisSchulCode, email) {
    try {
        console.log("교사 회원가입 시도:", { id, name, school, grade, className });

        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs || !window.addDoc) {
            console.error("Firebase가 초기화되지 않았습니다.");
            return { success: false, message: "데이터베이스 연결에 실패했습니다." };
        }

        if (!id || !password || !name || !school || !grade || !className) {
            return { success: false, message: "모든 필수 항목을 입력해주세요." };
        }

        const teachersRef = window.collection(window.db, "teachers");
        const q = window.query(teachersRef, window.where("id", "==", id));
        const querySnapshot = await window.getDocs(q);

        if (querySnapshot.empty) {
            const teacherData = {
                id,
                password,
                name,
                email: email || '',
                school,
                grade,
                class: className,
                createdAt: new Date().toISOString(),
                securityQuestion,
                securityAnswer
            };
            
            if (apiKey) teacherData.apiKey = apiKey;
            if (neisAtptCode) teacherData.neisAtptCode = neisAtptCode;
            if (neisSchulCode) teacherData.neisSchulCode = neisSchulCode;

            const docRef = await window.addDoc(teachersRef, teacherData);
            console.log("교사 등록 성공. 문서 ID:", docRef.id);

            // 급식 모듈을 위한 schoolSettings 사전 저장
            await window._saveSchoolSettingsCache(school, grade, className, neisAtptCode, neisSchulCode);

            return { success: true, message: "교사 등록이 완료되었습니다." };
        } else {
            console.log("이미 존재하는 아이디:", id);
            return { success: false, message: "이미 존재하는 아이디입니다." };
        }
    } catch (error) {
        console.error("교사 등록 오류:", error);
        return { success: false, message: "교사 등록 중 오류가 발생했습니다." };
    }
}

// 학생 로그인 함수
async function studentLogin(school, grade, className, number, password) {
    try {
        const studentsRef = window.collection(window.db, "students");
        
        // 먼저 문자열로 검색 시도
        let q = window.query(studentsRef, 
            window.where("school", "==", school),
            window.where("grade", "==", grade),
            window.where("class", "==", className),
            window.where("number", "==", number)
        );
        let querySnapshot = await window.getDocs(q);

        // 문자열로 찾지 못했다면 정수로 검색 시도
        if (querySnapshot.empty) {
            const numberInt = parseInt(number);
            q = window.query(studentsRef, 
                window.where("school", "==", school),
                window.where("grade", "==", grade),
                window.where("class", "==", className),
                window.where("number", "==", numberInt)
            );
            querySnapshot = await window.getDocs(q);
        }

        if (!querySnapshot.empty) {
            const studentDoc = querySnapshot.docs[0];
            const studentData = studentDoc.data();
            if (studentData.password === password) {
                // 🆕 학생 로그인 시 담임교사 API 키 확인 및 설정
                console.log('🔍 학생 로그인 성공, 담임교사 API 키 확인 중...');
                
                // 🆕 교사용 모드 플래그 초기화 (학생 로그인 시)
                window.isTeacherViewMode = false;
                
                const teacherApiKey = await getTeacherApiKey(school, grade, className);
                
                const resultData = {...studentData, id: studentDoc.id};
                if (teacherApiKey) {
                    console.log('✅ 담임교사 API 키 확인됨, 전역 API 키 설정');
                    resultData.teacherApiKey = teacherApiKey;
                    setGlobalApiKey(teacherApiKey);
                } else {
                    console.log('📋 담임교사 API 키 없음, 기본 공용 API 키 사용');
                    setGlobalApiKey('AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg');
                }
                
                return { success: true, data: resultData };
            } else {
                return { success: false, message: "비밀번호가 일치하지 않습니다." };
            }
        } else {
            // 🔄 학교명 변경 대응: 이름과 번호로 학생 재검색
            console.log('기본 검색 실패, 이름과 번호로 재검색 시작');
            
            try {
                // 이름과 번호로 학생 검색 (학교명이 변경된 경우 대비)
                const nameQuery = window.query(studentsRef,
                    window.where("grade", "==", grade),
                    window.where("class", "==", className),
                    window.where("number", "==", number)
                );
                const nameSnapshot = await window.getDocs(nameQuery);
                
                if (nameSnapshot.empty) {
                    // 숫자형 번호로도 검색
                    const numberInt = parseInt(number);
                    const nameNumberQuery = window.query(studentsRef,
                        window.where("grade", "==", grade),
                        window.where("class", "==", className),
                        window.where("number", "==", numberInt)
                    );
                    const nameNumberSnapshot = await window.getDocs(nameNumberQuery);
                    
                    if (!nameNumberSnapshot.empty) {
                        const studentDoc = nameNumberSnapshot.docs[0];
                        const studentData = studentDoc.data();
                        if (studentData.password === password) {
                            console.log('🔄 숫자형 번호로 학생 찾음 (학교명 변경 가능성):', studentData);
                            return { success: true, data: {...studentData, id: studentDoc.id} };
                        } else {
                            return { success: false, message: "비밀번호가 일치하지 않습니다." };
                        }
                    }
                } else {
                    const studentDoc = nameSnapshot.docs[0];
                    const studentData = studentDoc.data();
                    if (studentData.password === password) {
                        console.log('🔄 학년/반/번호로 학생 찾음 (학교명 변경 가능성):', studentData);
                        return { success: true, data: {...studentData, id: studentDoc.id} };
                    } else {
                        return { success: false, message: "비밀번호가 일치하지 않습니다." };
                    }
                }
            } catch (error) {
                console.error('재검색 중 오류:', error);
            }
            
            // 디버깅을 위한 로그
            console.log('학생 검색 조건:', { school, grade, className, number: number, numberInt: parseInt(number) });
            
            // 해당 반의 모든 학생 조회
            const allStudentsQ = window.query(studentsRef, 
                window.where("school", "==", school),
                window.where("grade", "==", grade),
                window.where("class", "==", className)
            );
            const allStudentsSnapshot = await window.getDocs(allStudentsQ);
            
            console.log('해당 반 전체 학생 수:', allStudentsSnapshot.size);
            allStudentsSnapshot.forEach(doc => {
                const data = doc.data();
                console.log('등록된 학생:', { number: data.number, name: data.name, numberType: typeof data.number });
            });
            
            return { success: false, message: "학생 정보를 찾을 수 없습니다." };
        }
    } catch (error) {
        console.error("학생 로그인 오류:", error);
        return { success: false, message: "로그인 중 오류가 발생했습니다." };
    }
}

// 교사 로그인 함수
async function teacherLogin(id, password) {
    try {
        // 관리자 계정 확인
        if (id === 'admin') {
            // Firebase에서 관리자 계정 정보 가져오기
            const adminInfo = await getAdminAccountFromFirebase();
            
            if (password === adminInfo.password) {
                return { 
                    success: true, 
                    isAdmin: true,
                    data: {
                        id: 'admin',
                        name: adminInfo.name || '관리자',
                        school: '',
                        grade: '',
                        class: '',
                        role: 'admin',
                        userType: 'admin',
                        password: adminInfo.password,
                        apiKey: adminInfo.apiKey || ''
                    }
                };
            } else {
                return { success: false, message: "관리자 비밀번호가 일치하지 않습니다." };
            }
        }

        const teachersRef = window.collection(window.db, "teachers");
        const q = window.query(teachersRef, window.where("id", "==", id));
        const querySnapshot = await window.getDocs(q);

        if (!querySnapshot.empty) {
            const teacherDoc = querySnapshot.docs[0];
            const teacherData = teacherDoc.data();
            
            if (teacherData.password === password) {
                // 🕒 마지막 로그인 시간 업데이트
                try {
                    await window.updateDoc(teacherDoc.ref, {
                        lastLogin: new Date(),
                        lastLoginTimestamp: Date.now()
                    });
                    console.log('교사 로그인 시간 업데이트 완료:', teacherData.name);
                } catch (updateError) {
                    console.warn('로그인 시간 업데이트 실패:', updateError);
                    // 로그인은 계속 진행 (업데이트 실패가 로그인을 막지 않음)
                }
                
                return { 
                    success: true, 
                    data: {...teacherData, docId: teacherDoc.id, role: 'teacher', lastLogin: new Date()}, 
                    isAdmin: false 
                };
            } else {
                return { success: false, message: "비밀번호가 일치하지 않습니다." };
            }
        } else {
            return { success: false, message: "교사 정보를 찾을 수 없습니다." };
        }
    } catch (error) {
        console.error("교사 로그인 오류:", error);
        return { success: false, message: "로그인 중 오류가 발생했습니다." };
    }
}

// 교사 API 키 가져오기
async function getTeacherApiKey(school, grade, className) {
    const defaultApiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

    try {
        console.log('🔍 교사 API 키 검색 시작:', { school, grade, className });
        
        if (!window.db || !window.collection) {
            console.error('🔍 Firebase가 초기화되지 않았습니다');
            return defaultApiKey;
        }

        const teachersRef = window.collection(window.db, "teachers");
        const q = window.query(
            teachersRef,
            window.where("school", "==", school),
            window.where("grade", "==", grade),
            window.where("class", "==", className)
        );
        const querySnapshot = await window.getDocs(q);

        if (!querySnapshot.empty) {
            const teacherData = querySnapshot.docs[0].data();
            console.log('🔍 해당 학급 교사 정보 찾음:', teacherData);
            
            if (teacherData.apiKey && teacherData.apiKey.trim() !== '' && teacherData.apiKey !== defaultApiKey) {
                console.log('✅ 교사 개인 API 키 확인됨:', teacherData.apiKey.substring(0, 10) + '...');
                return teacherData.apiKey;
            } else {
                console.log('📋 교사가 개인 API 키를 설정하지 않음, 기본 키 사용');
            }
        } else {
            console.log('📋 해당 학급 교사를 찾을 수 없음');
        }

        return defaultApiKey;
    } catch (error) {
        console.error("교사 API 키 가져오기 오류:", error);
        return defaultApiKey;
    }
}

// 학생 번호 목록 업데이트
async function updateStudentNumbers(forceRefresh = false) {
    const school = document.getElementById('studentSchool').value;
    const grade = document.getElementById('studentGrade').value;
    const className = document.getElementById('studentClass').value;
    const numberSelect = document.getElementById('studentNumber');

    if (!school || !grade || !className || !numberSelect) {
        return;
    }

    const currentValue = numberSelect.value;
    const cacheKey = `${school}-${grade}-${className}`;
    const lastUpdateKey = `lastUpdate-${cacheKey}`;
    
    // 🆕 캐시 확인 (5분간 유효, 강제 새로고침이 아닌 경우)
    if (!forceRefresh) {
        const cachedNumbers = sessionStorage.getItem('studentNumbersCache-' + cacheKey);
        const lastUpdate = sessionStorage.getItem(lastUpdateKey);
        
        if (cachedNumbers && lastUpdate) {
            const cacheAge = Date.now() - parseInt(lastUpdate);
            if (cacheAge < 5 * 60 * 1000) { // 5분
                console.log('🔄 캐시된 학생 번호 사용:', cacheKey);
                const numbers = JSON.parse(cachedNumbers);
                renderStudentNumberOptions(numbers, numberSelect, currentValue);
                return;
            }
        }
    }

    console.log('🔄 학생 번호 목록 새로고침:', cacheKey, forceRefresh ? '(강제)' : '(캐시만료)');

    try {
        const fragment = document.createDocumentFragment();
        const defaultOption = document.createElement('option');
        defaultOption.value = "";
        defaultOption.textContent = typeof window.t === 'function' ? window.t('login.selectNumber') : '선택';
        fragment.appendChild(defaultOption);

        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            throw new Error("Firebase가 초기화되지 않았습니다");
        }

        let numbers = [];
        try {
            const studentsRef = window.collection(window.db, "students");
            const q = window.query(studentsRef, 
                window.where("school", "==", school),
                window.where("grade", "==", grade),
                window.where("class", "==", className)
            );

            const querySnapshot = await window.getDocs(q);

            querySnapshot.forEach(doc => {
                const studentData = doc.data();
                if (studentData.number) {
                    numbers.push(studentData.number);
                }
            });
        } catch (firebaseError) {
            console.warn('Firebase 조회 실패, 기본 번호 사용:', firebaseError);
            numbers = Array.from({length: 30}, (_, i) => String(i + 1));
        }

        if (numbers.length === 0) {
            numbers = Array.from({length: 30}, (_, i) => String(i + 1));
        }
        
        // 🆕 캐시에 저장
        sessionStorage.setItem('studentNumbersCache-' + cacheKey, JSON.stringify(numbers));
        sessionStorage.setItem(lastUpdateKey, Date.now().toString());

        renderStudentNumberOptions(numbers, numberSelect, currentValue);

    } catch (error) {
        console.error('학생 번호 목록 가져오기 오류:', error);

        const fragment = document.createDocumentFragment();
        const defaultOption = document.createElement('option');
        defaultOption.value = "";
        defaultOption.textContent = typeof window.t === 'function' ? window.t('login.selectNumber') : '선택';
        fragment.appendChild(defaultOption);

        const basicNumbers = Array.from({length: 10}, (_, i) => String(i + 1));
        basicNumbers.forEach(number => {
            const option = document.createElement('option');
            option.value = number;
            // 번역 데이터에서 직접 접근
            let numberSuffix = '번'; // 기본값
            if (window.I18n && window.I18n.translations && window.I18n.currentLanguage) {
                const currentLangData = window.I18n.translations[window.I18n.currentLanguage];
                if (currentLangData && currentLangData.login && currentLangData.login.numberSuffix !== undefined) {
                    numberSuffix = currentLangData.login.numberSuffix;
                }
            }
            option.textContent = `${number}${numberSuffix}`;
            fragment.appendChild(option);
        });

        numberSelect.innerHTML = '';
        numberSelect.appendChild(fragment);
    }
}

// 🆕 학생 번호 옵션 렌더링 헬퍼 함수
function renderStudentNumberOptions(numbers, numberSelect, currentValue) {
    const fragment = document.createDocumentFragment();
    const defaultOption = document.createElement('option');
    defaultOption.value = "";
    defaultOption.textContent = typeof window.t === 'function' ? window.t('login.selectNumber') : '선택';
    fragment.appendChild(defaultOption);

    numbers.sort((a, b) => parseInt(a) - parseInt(b));

    numbers.forEach(number => {
        const option = document.createElement('option');
        option.value = number;
        // 번역 데이터에서 직접 접근
        let numberSuffix = '번'; // 기본값
        if (window.I18n && window.I18n.translations && window.I18n.currentLanguage) {
            const currentLangData = window.I18n.translations[window.I18n.currentLanguage];
            if (currentLangData && currentLangData.login && currentLangData.login.numberSuffix !== undefined) {
                numberSuffix = currentLangData.login.numberSuffix;
            }
        }
        option.textContent = `${number}${numberSuffix}`;
        fragment.appendChild(option);
    });

    numberSelect.innerHTML = '';
    numberSelect.appendChild(fragment);

    if (currentValue && numbers.includes(currentValue)) {
        numberSelect.value = currentValue;
    }
}

// 🆕 학생 번호 캐시 무효화 함수
function invalidateStudentNumbersCache(school, grade, className) {
    const cacheKey = `${school}-${grade}-${className}`;
    sessionStorage.removeItem('studentNumbersCache-' + cacheKey);
    sessionStorage.removeItem('lastUpdate-' + cacheKey);
    console.log('🗑️ 학생 번호 캐시 무효화:', cacheKey);
}

// 학생 대시보드 업데이트 (개선된 감정 상태 표시 포함)


// checkTodayEmotion 함수는 emotion-module.js의 displayDashboardEmotionStatus가 대체함

// 탭 관련 이벤트 설정
function setupTabEvents() {
    // 로그인 화면 탭
    const loginTabButtons = document.querySelectorAll('#login-screen .tab-btn');
    loginTabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            console.log("로그인 탭 클릭됨:", this.dataset.tab); // 디버깅용

            // 활성 탭 변경
            loginTabButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            // 탭 내용 표시
            const tab = this.dataset.tab;

            // 로그인 화면의 모든 탭 콘텐츠 숨기기
            document.querySelectorAll('#login-screen .tab-content').forEach(content => {
                content.classList.remove('active');
                content.style.display = 'none';
            });

            // 선택한 탭 콘텐츠 표시
            const selectedContent = document.getElementById(tab);
            if (selectedContent) {
                selectedContent.classList.add('active');
                selectedContent.style.display = 'block';
                console.log("탭 전환 완료:", tab); // 디버깅용
            } else {
                console.error("탭 콘텐츠를 찾을 수 없음:", tab);
            }
        });
    });

    // 학생 프로필 화면 탭
    const profileTabButtons = document.querySelectorAll('#student-profile .tab-btn');
    profileTabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            profileTabButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const allTabContents = document.querySelectorAll('#student-profile .tab-content');
            allTabContents.forEach(content => {
                content.classList.remove('active');
                content.style.display = 'none';
            });

            const tabId = this.dataset.tab;
            const selectedContent = document.getElementById(tabId);
            if (selectedContent) {
                selectedContent.classList.add('active');
                selectedContent.style.display = 'block';

                // 중복 호출 방지: student-dashboard.js에서 이미 처리함
                // if (tabId === 'emotion-history' && typeof window.loadEmotionHistory === 'function') {
                //     window.loadEmotionHistory();
                // } else if (tabId === 'test-history' && typeof window.loadTestHistory === 'function') {
                //     window.loadTestHistory();
                // }
            }
        });
    });
}

// 탭 내용 표시
function showTabContent(tabId) {
    // 현재 화면의 모든 탭 내용 숨기기
    const currentScreen = document.querySelector('.screen:not(.hidden)');
    if (currentScreen) {
        const tabContents = currentScreen.querySelectorAll('.tab-content');
        tabContents.forEach(content => {
            content.classList.remove('active');
            content.style.display = 'none'; // 명시적으로 숨기기
        });

        // 선택한 탭 내용 표시
        const selectedTab = currentScreen.querySelector(`#${tabId}`);
        if (selectedTab) {
            selectedTab.classList.add('active');
            selectedTab.style.display = 'block'; // 명시적으로 표시

            // 탭 ID에 따라 필요한 데이터 로드 - 중복 호출 방지
            // student-dashboard.js의 탭 이벤트에서 이미 처리하므로 주석 처리
            // if (tabId === 'emotion-history' && typeof window.loadEmotionHistory === 'function') {
            //     window.loadEmotionHistory();
            // } else if (tabId === 'test-history' && typeof window.loadTestHistory === 'function') {
            //     window.loadTestHistory();
            // }
        }
    }
}

// 🔧 수정: 대시보드 관련 이벤트 설정 (중복 호출 방지)
function setupDashboardEvents() {
    // 학생 대시보드 로그아웃 버튼 - student-dashboard.js에서 처리하므로 중복 제거
    console.log('대시보드 이벤트 설정 - 로그아웃 버튼은 student-dashboard.js에서 처리함');

    const studentProfileBtn = document.getElementById('student-profile-btn');
    if (studentProfileBtn) {
        studentProfileBtn.addEventListener('click', function() {
            console.log('📊 내 기록 보기 버튼 클릭');
            
            // 중복 호출 방지 플래그 설정
            window.isScreenTransitioning = true;
            
            // 부드러운 화면 전환을 위해 즉시 화면만 변경
            const allScreens = document.querySelectorAll('.screen, .module-screen');
            allScreens.forEach(screen => {
                screen.classList.add('hidden');
                screen.style.display = 'none';
            });

            const profileScreen = document.getElementById('student-profile');
            if (profileScreen) {
                profileScreen.classList.remove('hidden');
                profileScreen.style.display = 'block';
            }

            // AppState 업데이트
            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-profile';
            
            // 스크롤 위치 초기화
            window.scrollTo({ top: 0, behavior: 'auto' });
            
            // 태블릿 최적화 클래스 제거
            document.body.classList.remove('student-dashboard-active');
            
            // 🔧 개선: 깜빡임 방지를 위해 직접 감정기록 탭 활성화
            setTimeout(() => {
                // 학생 정보 표시
                const profileStudentInfo = document.getElementById('profile-student-info');
                if (profileStudentInfo && AppState.currentUser) {
                    profileStudentInfo.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번 ${AppState.currentUser.name}`;
                }
                
                // 저장된 아바타 적용
                if (AppState.currentUser && AppState.currentUser.avatar && typeof window.applyUserAvatar === 'function') {
                    window.applyUserAvatar(AppState.currentUser.avatar);
                }
                
                // 감정기록 탭을 바로 활성화 (깜빡임 없이)
                const tabButtons = document.querySelectorAll('#student-profile .tab-btn');
                tabButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (btn.dataset.tab === 'emotion-history') {
                        btn.classList.add('active');
                    }
                });

                const tabContents = document.querySelectorAll('#student-profile .tab-content');
                tabContents.forEach(content => {
                    content.classList.remove('active');
                    content.style.display = 'none';
                    if (content.id === 'emotion-history') {
                        content.classList.add('active');
                        content.style.display = 'block';
                    }
                });
                
                // 감정 기록 데이터 로드 (부드러운 로드를 위해 플래그 설정)
                if (typeof window.loadEmotionHistory === 'function') {
                    // 초기화 없이 부드러운 로드를 위한 플래그 설정
                    window.smoothEmotionLoad = true;
                    window.loadEmotionHistory();
                }
                
                // 로그아웃 버튼 이벤트 설정
                if (typeof window.setupLogoutButton === 'function') {
                    window.setupLogoutButton();
                }
            }, 10);
            
            console.log('📊 학생 프로필 화면 전환 완료');
            
            // 화면 전환 완료 후 플래그 해제
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        });
    }
}

// 로그아웃 처리
function handleLogout() {
    console.log('🚪 로그아웃 처리 시작');
    
    AppState.currentUser = null;
    AppState.isTeacher = false;
    AppState.isAdmin = false;
    AppState.isStudent = false;
    AppState.currentScreen = 'login-screen';
    AppState.currentModule = null;
    // API 키는 기본값으로 리셋 (관리자가 다시 설정할 수 있음)
    AppState.apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    AppState.userType = null;

    // 관리자 모드 클래스 제거
    document.body.classList.remove('admin-mode');

    // 🆕 세션 정리
    clearSession();
    console.log('🧹 세션 정리 완료');

    localStorage.removeItem('currentUser');

    showScreen('login-screen');
}

// 🆕 전역 로그아웃 함수 (checkLoginStatus에서 호출용)
function logout() {
    handleLogout();
}

// 모듈 열기
function openModule(module) {
    if (!module) return;

    // 🔧 중복 호출 방지: 이미 모듈이 로딩 중이면 리턴
    if (window.isModuleOpening) {
        console.log('🔧 모듈이 이미 열리는 중입니다. 중복 호출 방지:', module);
        return;
    }
    
    window.isModuleOpening = true;

    console.log('모듈 열기 시작:', module);

    // 🆕 교사용 모드 플래그 초기화 (학생이 모듈에 진입할 때)
    window.isTeacherViewMode = false;

    AppState.previousScreen = AppState.currentScreen;
    AppState.currentModule = module;
    AppState.currentScreen = `${module}-module`;

    // 🆕 모듈 열기 전에 스크롤을 맨 위로 이동 (태블릿 대응)
    window.scrollTo({ top: 0, behavior: 'auto' });

    const allScreens = document.querySelectorAll('.screen, .module-screen');
    allScreens.forEach(screen => {
        screen.classList.add('hidden');
        screen.style.display = 'none';
    });

    const selectedModule = document.getElementById(`${module}-module`);
    if (selectedModule) {
        selectedModule.classList.remove('hidden');
        selectedModule.style.display = 'block';
        console.log('모듈 화면 표시됨:', module);

        // 🆕 모듈 화면 표시 후에도 스크롤 위치 재확인 (태블릿에서 안정적 동작)
        requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: 'auto' });
        });
    } else {
        console.error('모듈 화면을 찾을 수 없음:', `${module}-module`);
        // 🔧 오류 시 플래그 해제
        window.isModuleOpening = false;
        return;
    }

    setTimeout(() => {
        console.log('모듈 초기화 시작:', module);
        
        try {
            switch (module) {
                case 'emotion':
                    console.log('🔧 감정 모듈 초기화 시작');
                    if (typeof initEmotionView === 'function') {
                        console.log('🔧 initEmotionView 함수 직접 호출');
                        initEmotionView();
                    } else if (typeof window.initEmotionView === 'function') {
                        console.log('🔧 window.initEmotionView 함수 호출');
                        window.initEmotionView();
                    } else {
                        console.error('🔧 initEmotionView 함수를 찾을 수 없습니다');
                    }
                    // 🔧 emotion 모듈 초기화 완료 후 플래그 해제
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 emotion 모듈 초기화 완료, 플래그 해제');
                    }, 500);
                    break;
                case 'sct':
                    // 🔧 수정: SCT 모듈 초기화 강화
                    console.log('SCT 모듈 초기화 시도');
                    
                    // SCT 모듈 먼저 초기화
                    if (typeof initSctModule === 'function') {
                        initSctModule();
                    } else if (typeof window.initSctModule === 'function') {
                        window.initSctModule();
                    }
                    
                    // 그 다음 뷰 초기화
                    if (typeof initSctView === 'function') {
                        initSctView();
                    } else if (typeof window.initSctView === 'function') {
                        window.initSctView();
                    }
                    console.log('SCT 모듈 초기화 완료');
                    // 🔧 SCT 모듈 초기화 완료 후 플래그 해제
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 SCT 모듈 초기화 완료, 플래그 해제');
                    }, 500);
                    break;
                case 'htp':
                    // 🔧 HTP 모듈 초기화 강화
                    console.log('HTP 모듈 초기화 시도');
                    
                    // HTP 모듈 먼저 초기화 (이벤트 설정)
                    if (typeof initHtpModule === 'function') {
                        initHtpModule();
                    } else if (typeof window.initHtpModule === 'function') {
                        window.initHtpModule();
                    }
                    
                    // 그 다음 뷰 초기화
                    if (typeof initHtpView === 'function') {
                        initHtpView();
                    } else if (typeof window.initHtpView === 'function') {
                        window.initHtpView();
                    }
                    console.log('HTP 모듈 초기화 완료');
                    // 🔧 HTP 모듈 초기화 완료 후 플래그 해제
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 HTP 모듈 초기화 완료, 플래그 해제');
                    }, 500);
                    break;
                case 'worry':
                    console.log('🔧 고민 망원경 모듈 초기화 시작');
                    if (typeof initWorryView === 'function') {
                        console.log('🔧 initWorryView 함수 직접 호출');
                        initWorryView();
                    } else if (typeof window.initWorryView === 'function') {
                        console.log('🔧 window.initWorryView 함수 호출');
                        window.initWorryView();
                    } else {
                        console.error('🔧 initWorryView 함수를 찾을 수 없습니다');
                    }
                    // 🔧 worry 모듈 초기화 완료 후 플래그 해제
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 worry 모듈 초기화 완료, 플래그 해제');
                    }, 1000);
                    break;
                case 'personality':
                    console.log('성격돋보기 모듈 초기화 시도');
                    
                    // 성격돋보기 모듈 초기화
                    if (typeof initPersonalityModule === 'function') {
                        initPersonalityModule();
                    } else if (typeof window.initPersonalityModule === 'function') {
                        window.initPersonalityModule();
                    }
                    
                    // 성격돋보기 화면 표시
                    if (typeof showPersonalityModule === 'function') {
                        showPersonalityModule();
                    } else if (typeof window.showPersonalityModule === 'function') {
                        window.showPersonalityModule();
                    }
                    
                    console.log('성격돋보기 모듈 초기화 완료');
                    // 🔧 성격돋보기 모듈 초기화 완료 후 플래그 해제
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 성격돋보기 모듈 초기화 완료, 플래그 해제');
                    }, 500);
                    break;
                case 'relationship':
                    console.log('교우관계지도 모듈 초기화 시도');
                    
                    // 교우관계지도 모듈 초기화
                    if (typeof initRelationshipModule === 'function') {
                        initRelationshipModule();
                    } else if (typeof window.initRelationshipModule === 'function') {
                        window.initRelationshipModule();
                    }
                    
                    // 교우관계지도 안내 화면 표시
                    showRelationshipIntro();
                    
                    console.log('교우관계지도 모듈 초기화 완료');
                    setTimeout(() => {
                        window.isModuleOpening = false;
                        console.log('🔧 relationship 모듈 초기화 완료, 플래그 해제');
                    }, 500);
                    break;
                default:
                    console.error('알 수 없는 모듈:', module);
                    // 🔧 알 수 없는 모듈인 경우 플래그 해제
                    window.isModuleOpening = false;
                    break;
            }
        } catch (error) {
            console.error('모듈 초기화 오류:', error);
            // 🔧 오류 시 플래그 해제
            window.isModuleOpening = false;
        }
    }, 100);
}

// 화면 표시 (개선된 버전 - 감정 상태 자동 표시)
function showScreen(screenId) {
    console.log("화면 전환 요청:", screenId);

    if (!screenId) {
        console.error("화면 ID가 제공되지 않았습니다.");
        return;
    }

    AppState.previousScreen = AppState.currentScreen;

    const selectedScreen = document.getElementById(screenId);
    if (!selectedScreen) {
        console.error("요청한 화면을 찾을 수 없습니다:", screenId);
        return;
    }

    // 🆕 화면 전환 전에 스크롤을 맨 위로 이동 (태블릿 대응)
    window.scrollTo({ top: 0, behavior: 'auto' });

    const screens = document.querySelectorAll('.screen, .module-screen');
    screens.forEach(screen => {
        screen.classList.add('hidden');
        screen.style.display = 'none';
    });

    selectedScreen.classList.remove('hidden');
    selectedScreen.style.display = '';

    if (screenId === 'teacher-register') {
        selectedScreen.style.display = 'flex';
    }

    AppState.currentScreen = screenId;
    console.log("화면 전환 완료:", screenId);

    // 🆕 태블릿 대시보드 최적화 클래스 관리
    if (screenId === 'student-dashboard') {
        document.body.classList.add('student-dashboard-active');
    } else {
        document.body.classList.remove('student-dashboard-active');
    }

    // 🆕 화면 전환 후에도 스크롤 위치 재확인 (태블릿에서 안정적 동작)
    requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
    });

    // 화면별 초기화 처리
    if (screenId === 'teacher-register') {
        const registerForm = document.getElementById('teacher-register-form');
        if (registerForm) {
            registerForm.reset();
        }
    }
    
    // 로그인 화면으로 전환 시 다국어 시스템 재초기화
    if (screenId === 'login-screen') {
        console.log('로그인 화면 전환 - 다국어 시스템 재초기화 시작');
        
        if (window.I18n) {
            // 언어를 한국어로 리셋
            window.I18n.currentLanguage = 'ko';
            
            // 로컬 스토리지에서 학생 언어 설정 제거
            localStorage.removeItem('studentLanguage');
            
            // 언어 선택기 리셋
            const languageSelector = document.getElementById('language-selector');
            if (languageSelector) {
                languageSelector.value = 'ko';
            }
            
            // 페이지 번역 재적용 (한국어 상태로)
            setTimeout(() => {
                if (window.I18n.translatePage) {
                    window.I18n.translatePage();
                    console.log('로그인 화면 번역 재적용 완료');
                }
            }, 100);
        }
        
        // 🆕 학생 번호 목록 강제 새로고침
        setTimeout(() => {
            console.log('로그인 화면 진입 - 학생 번호 목록 새로고침');
            
            // 학생 로그인 탭이 활성화된 경우에만 실행
            const studentTab = document.querySelector('#login-screen .tab-btn[data-tab="student-login"]');
            const studentLoginForm = document.getElementById('student-login');
            
            if (studentTab && studentTab.classList.contains('active') && studentLoginForm) {
                const school = document.getElementById('studentSchool');
                const grade = document.getElementById('studentGrade');
                const className = document.getElementById('studentClass');
                
                // 선택된 값이 있으면 학생 번호 목록을 강제 새로고침
                if (school && grade && className && school.value && grade.value && className.value) {
                    updateStudentNumbers(true); // 강제 새로고침
                    console.log('학생 번호 목록 강제 새로고침 완료');
                }
            }
        }, 200);
    }

    // 학생 대시보드로 전환 시 초기화 및 감정 상태 자동 표시 (중복 처리 방지)
    if (screenId === 'student-dashboard' && AppState.currentUser && !AppState.isTeacher && !window.isScreenTransitioning) {
        console.log("🏠 showScreen: 학생 대시보드 전환 - 초기화 및 감정 상태 확인");
        
        // 로딩 화면 즉시 숨기기
        hideLoading();
        
        // 학생 대시보드 헤더 정보 업데이트 (한 번만)
        if (typeof window.updateStudentDashboard === 'function') {
            window.updateStudentDashboard();
            console.log("✅ showScreen: 학생 대시보드 헤더 정보 업데이트 완료");
        }
        
        setTimeout(async () => {
            // 감정 상태 표시 (화면 전환이 진행 중이 아닐 때만)
            if (!window.isScreenTransitioning && typeof window.displayDashboardEmotionStatus === 'function') {
                try {
                    await window.displayDashboardEmotionStatus();
                    console.log("✅ showScreen: 감정 상태 표시 완료");
                } catch (error) {
                    console.error("❌ showScreen: 감정 상태 표시 오류:", error);
                }
            }
        }, 100);
    }

    // 학생 프로필 화면으로 전환 시 학생 정보 자동 로드 (중복 처리 방지)
    if (screenId === 'student-profile' && AppState.currentUser && !AppState.isTeacher && !window.isScreenTransitioning) {
        console.log("👤 showScreen: 학생 프로필 전환 - 학생 정보 로드");
        setTimeout(() => {
            if (!window.isScreenTransitioning && typeof window.loadStudentProfile === 'function') {
                window.loadStudentProfile();
                console.log("✅ showScreen: 학생 프로필 정보 로드 완료");
            } else if (window.isScreenTransitioning) {
                console.log("⚠️ showScreen: 화면 전환 중이므로 중복 로드 방지");
            } else {
                console.log("⚠️ showScreen: loadStudentProfile 함수가 아직 로드되지 않았습니다.");
            }
        }, 100);
    }
}

// 알림 표시 (브라우저 alert 사용 - 다국어 메시지)
function showAlert(message) {
    alert(message);
}

// 로딩 표시 시작
function showLoading(message = '로딩 중...') {
    console.log('🔄 showLoading 호출됨:', message);
    console.log('🔍 DEBUG - showLoading 호출 스택:', new Error().stack);
    
    AppState.loadingCount++;
    console.log('🔍 DEBUG - loadingCount 증가:', AppState.loadingCount);

    const loadingEl = document.getElementById('loading');
    const loadingTextEl = document.getElementById('loading-text');
    const loadingSubtextEl = document.getElementById('loading-subtext');
    
    console.log('🔍 DEBUG - showLoading 요소 상태:', {
        'loadingEl exists': !!loadingEl,
        'loadingTextEl exists': !!loadingTextEl,
        'loadingSubtextEl exists': !!loadingSubtextEl,
        '이전 hidden 상태': loadingEl?.classList.contains('hidden')
    });

    const funMessages = [
        "마음 탐험을 준비하고 있어요!",
        "마음의 지도를 그리는 중...",
        "감정 나침반이 방향을 찾고 있어요",
        "생각 탐험 도구를 챙기는 중...",
        "모험 준비 완료까지 조금만 기다려주세요",
        "마음 세계로 여행 중...",
        "탐험 장비를 점검하고 있어요",
        "마음 보물을 찾는 중...",
        "감정 지도를 펼치는 중..."
    ];

    // 번역 함수가 있는 경우 번역된 기본 메시지 사용, 없으면 랜덤 메시지
    const defaultWaitMessage = (typeof window.t === 'function') ? window.t('common.pleaseWait', '잠시만 기다려주세요') : '잠시만 기다려주세요';
    const randomMessage = funMessages[Math.floor(Math.random() * funMessages.length)];

    if (loadingEl) {
        if (loadingTextEl && message) {
            loadingTextEl.textContent = message;
        }
        if (loadingSubtextEl) {
            // SCT/HTP 분석 중에는 기본 번역 메시지 사용, 일반적인 경우에는 재미있는 메시지 사용
            const isAnalyzing = message && (message.includes('분석') || message.includes('analyzing') || message.includes('วิเคราะห์'));
            loadingSubtextEl.textContent = isAnalyzing ? defaultWaitMessage : randomMessage;
        }
        loadingEl.classList.remove('hidden');
        
        console.log('로딩 모달 표시 - 뷰포트 기준 화면 하단에 배치');
        
        // 현재 스크롤 위치와 뷰포트 크기 계산
        const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // 사용자가 현재 보고 있는 화면의 중간-하단 위치 계산
        const viewportBottom = currentScrollTop + (viewportHeight * 0.7); // 화면 높이의 70% 지점
        
        console.log(`App.js 로딩 모달: 스크롤=${currentScrollTop}, 하단위치=${viewportBottom}`);
        
        // position: absolute로 현재 뷰포트의 하단에 모달 배치
        loadingEl.style.cssText = `
            position: absolute !important;
            top: ${viewportBottom}px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            width: auto !important;
            height: auto !important;
            max-width: 90vw !important;
            background: transparent !important;
            display: block !important;
            z-index: 10000 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            border: none !important;
            outline: none !important;
            pointer-events: none !important;
        `;
        
        // 로딩 내용에 배경 추가
        const loadingContent = loadingEl.querySelector('.loading-content');
        if (loadingContent) {
            loadingContent.style.cssText = `
                background: rgba(255, 255, 255, 0.95) !important;
                border-radius: 15px !important;
                padding: 20px !important;
                color: #333 !important;
                text-align: center !important;
                pointer-events: auto !important;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3) !important;
                border: 1px solid #ddd !important;
            `;
        }
    }
}

// 로딩 표시 종료
function hideLoading() {
    console.log('🔄 hideLoading 호출됨');
    console.log('🔍 DEBUG - hideLoading 호출 스택:', new Error().stack);
    console.log('🔍 DEBUG - hideLoading 이전 loadingCount:', AppState.loadingCount);
    
    AppState.loadingCount--;
    console.log('🔍 DEBUG - hideLoading 후 loadingCount:', AppState.loadingCount);

    if (AppState.loadingCount <= 0) {
        AppState.loadingCount = 0;
        const loadingEl = document.getElementById('loading');
        
        console.log('🔍 DEBUG - hideLoading 실행:', {
            'loadingEl exists': !!loadingEl,
            '현재 hidden 상태': loadingEl?.classList.contains('hidden')
        });
        
        if (loadingEl) {
            loadingEl.classList.add('hidden');
            console.log('✅ 로딩 화면 숨김 처리 완료');
        } else {
            console.error('❌ loading 요소를 찾을 수 없음');
        }
        
        // 배경 오버레이 없으므로 제거할 필요 없음
    } else {
        console.log('⚠️ 다른 로딩이 진행 중이므로 숨기지 않음');
    }
}

// 날짜 포맷팅
function formatDate(dateString) {
    if (!dateString) return '';

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

// 현재 날짜 가져오기 (로컬 시간대 기준)
function getCurrentDate() {
    const now = new Date();
    
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// 감정 아이콘 가져오기 (12개 감정으로 업데이트)
function getEmotionIcon(emotion) {
    const icons = {
        // 3-4학년 감정 (9개)
        '행복해': '😊',
        '편안해': '😌',
        '기대돼': '😃',
        '지루해': '😑',
        '궁금해': '🤔',
        '피곤해': '😴',
        '슬퍼': '😢',
        '화가 나': '😠',
        '걱정돼': '😰',
        
        // 5-6학년 추가 감정 (3개)
        '뿌듯해': '😎',
        '고민돼': '🤷‍♀️',
        '외로워': '😔'
    };

    return icons[emotion] || '😐';
}

// 감정 색상 가져오기 (12개 감정으로 업데이트)
function getEmotionColor(emotion, alpha = 1) {
    const colors = {
        // 3-4학년 감정 (9개)
        '행복해': `rgba(255, 215, 0, ${alpha})`,      // #FFD700 (골드)
        '편안해': `rgba(144, 238, 144, ${alpha})`,     // #90EE90 (라이트그린)
        '기대돼': `rgba(255, 105, 180, ${alpha})`,     // #FF69B4 (핫핑크)
        '지루해': `rgba(128, 128, 128, ${alpha})`,     // #808080 (그레이)
        '궁금해': `rgba(147, 112, 219, ${alpha})`,     // #9370DB (미디엄퍼플)
        '피곤해': `rgba(255, 160, 122, ${alpha})`,     // #FFA07A (라이트살몬)
        '슬퍼': `rgba(70, 130, 180, ${alpha})`,        // #4682B4 (스틸블루)
        '화가 나': `rgba(220, 20, 60, ${alpha})`,      // #DC143C (크림슨)
        '걱정돼': `rgba(112, 128, 144, ${alpha})`,     // #708090 (슬레이트그레이)
        
        // 5-6학년 추가 감정 (3개)
        '뿌듯해': `rgba(50, 205, 50, ${alpha})`,       // #32CD32 (라임그린)
        '고민돼': `rgba(218, 165, 32, ${alpha})`,      // #DAA520 (골든로드)
        '외로워': `rgba(72, 61, 139, ${alpha})`       // #483D8B (다크슬레이트블루)
    };

    return colors[emotion] || `rgba(128, 128, 128, ${alpha})`;
}

// 사용자 테마 적용
function applyUserTheme(theme) {
    if (!theme) return;

    // 기존 테마 클래스 제거
    document.body.classList.remove('theme-mint', 'theme-blue', 'theme-purple', 'theme-orange', 'theme-pink', 'theme-green', 'theme-red');

    // 새 테마 클래스 추가
    document.body.classList.add(`theme-${theme}`);

    // CSS 변수로 테마 색상 적용
    const root = document.documentElement;

    switch (theme) {
        case 'blue':
            root.style.setProperty('--primary', '#64B5F6');
            root.style.setProperty('--primary-light', '#E3F2FD');
            root.style.setProperty('--primary-dark', '#1976D2');
            break;
        case 'purple':
            root.style.setProperty('--primary', '#BA68C8');
            root.style.setProperty('--primary-light', '#F3E5F5');
            root.style.setProperty('--primary-dark', '#7B1FA2');
            break;
        case 'orange':
            root.style.setProperty('--primary', '#FFB74D');
            root.style.setProperty('--primary-light', '#FFF8E1');
            root.style.setProperty('--primary-dark', '#F57C00');
            break;
        case 'pink':
            root.style.setProperty('--primary', '#F48FB1');
            root.style.setProperty('--primary-light', '#FCE4EC');
            root.style.setProperty('--primary-dark', '#C2185B');
            break;
        case 'green':
            root.style.setProperty('--primary', '#81C784');
            root.style.setProperty('--primary-light', '#E8F5E8');
            root.style.setProperty('--primary-dark', '#388E3C');
            break;
        case 'red':
            root.style.setProperty('--primary', '#E57373');
            root.style.setProperty('--primary-light', '#FFEBEE');
            root.style.setProperty('--primary-dark', '#D32F2F');
            break;
        default: // mint
            root.style.setProperty('--primary', '#4DB6AC');
            root.style.setProperty('--primary-light', '#B2DFDB');
            root.style.setProperty('--primary-dark', '#00897B');
            break;
    }

    // 기존 테마 적용 로직 (호환성 유지)
    if (typeof theme === 'object' && theme.accentColor) {
        document.documentElement.style.setProperty('--accent-color', theme.accentColor);
    }
}

// 전역 함수 등록
window.getCurrentDate = getCurrentDate;
window.formatDate = formatDate;
window.showAlert = showAlert;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.showScreen = showScreen;
window.handleLogout = handleLogout;
window.getEmotionIcon = getEmotionIcon;
window.getEmotionColor = getEmotionColor;
window.openModule = openModule;
window.getTeacherApiKey = getTeacherApiKey;
window.registerTeacher = registerTeacher;
window.initializeTeacherDashboard = initializeTeacherDashboard;
window.showTeacherRegister = showTeacherRegister;
window.handleModalTeacherRegistration = handleModalTeacherRegistration;
// checkTodayEmotion 함수 제거됨 - emotion-module.js가 대체

// 모달 관련 전역 함수 등록
window.showModal = showModal;
window.hideModal = hideModal;
window.showConfirmModal = showConfirmModal;
window.showAlertModal = showAlertModal;
window.confirmModalAction = confirmModalAction;
window.alertModalAction = alertModalAction;
window.modalEscapeHandler = modalEscapeHandler;

// =====================================
// 아이디/비밀번호 찾기 기능 (수정된 버전)
// =====================================

// 아이디 찾기 기능
async function findTeacherId(name, school, securityQuestion, securityAnswer) {
    try {
        console.log("아이디 찾기 시도:", { name, school, securityQuestion, securityAnswer });
        
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            console.error("Firebase가 초기화되지 않았습니다.");
            return { success: false, message: "데이터베이스 연결에 실패했습니다." };
        }

        // 학교명 정규화 (초등학교 -> 초)
        let normalizedSchool = school;
        if (school.endsWith('초등학교')) {
            normalizedSchool = school.replace('초등학교', '초');
        } else if (!school.endsWith('초')) {
            normalizedSchool = school + '초';
        }

        const teachersRef = window.collection(window.db, "teachers");
        
        // 먼저 입력된 학교명으로 검색
        let q = window.query(
            teachersRef,
            window.where("name", "==", name),
            window.where("school", "==", school),
            window.where("securityQuestion", "==", securityQuestion),
            window.where("securityAnswer", "==", securityAnswer)
        );
        
        let querySnapshot = await window.getDocs(q);
        
        // 입력된 학교명으로 찾지 못했으면 정규화된 학교명으로 재검색
        if (querySnapshot.empty && normalizedSchool !== school) {
            console.log("정규화된 학교명으로 재검색:", normalizedSchool);
            q = window.query(
                teachersRef,
                window.where("name", "==", name),
                window.where("school", "==", normalizedSchool),
                window.where("securityQuestion", "==", securityQuestion),
                window.where("securityAnswer", "==", securityAnswer)
            );
            
            querySnapshot = await window.getDocs(q);
        }
        
        if (!querySnapshot.empty) {
            const teacherData = querySnapshot.docs[0].data();
            console.log("아이디 찾기 성공:", teacherData.id);
            return { 
                success: true, 
                teacherId: teacherData.id,
                message: `찾은 아이디: ${teacherData.id}` 
            };
        } else {
            console.log("일치하는 계정을 찾을 수 없음");
            return { 
                success: false, 
                message: "입력하신 정보와 일치하는 계정을 찾을 수 없습니다." 
            };
        }
    } catch (error) {
        console.error("아이디 찾기 오류:", error);
        return { 
            success: false, 
            message: "아이디 찾기 중 오류가 발생했습니다." 
        };
    }
}

// 비밀번호 찾기 기능 (보안질문으로 인증 후 초기화)
async function resetPasswordBySecurityQuestions(id, name, securityQuestion, securityAnswer) {
    try {
        // Firebase 연결 확인
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs || !window.updateDoc || !window.doc) {
            console.error("Firebase가 초기화되지 않았습니다");
            return { 
                success: false, 
                message: "데이터베이스 연결에 실패했습니다." 
            };
        }

        const teachersRef = window.collection(window.db, "teachers");
        
        // 입력된 정보로 교사 계정 검색
        const q = window.query(
            teachersRef,
            window.where("id", "==", id),
            window.where("name", "==", name),
            window.where("securityQuestion", "==", securityQuestion),
            window.where("securityAnswer", "==", securityAnswer)
        );
        
        const querySnapshot = await window.getDocs(q);
        
        if (!querySnapshot.empty) {
            const teacherDoc = querySnapshot.docs[0];
            const teacherDocRef = window.doc(window.db, "teachers", teacherDoc.id);
            
            // 비밀번호를 1234로 초기화
            await window.updateDoc(teacherDocRef, {
                password: "1234"
            });
            
            console.log("비밀번호 초기화 성공");
            return { 
                success: true, 
                message: "비밀번호가 '1234'로 초기화되었습니다. 로그인 후 비밀번호를 변경해주세요." 
            };
        } else {
            return { 
                success: false, 
                message: "입력하신 정보와 일치하는 계정을 찾을 수 없습니다. 정보를 정확히 입력했는지 확인해주세요." 
            };
        }
    } catch (error) {
        console.error("비밀번호 초기화 오류:", error);
        return { 
            success: false, 
            message: "비밀번호 초기화 중 오류가 발생했습니다." 
        };
    }
}

// 아이디 찾기 폼 처리
function handleFindIdForm() {
    const findIdForm = document.getElementById('find-id-form');
    if (findIdForm) {
        findIdForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('find-id-name').value.trim();
            const school = document.getElementById('find-id-school').value.trim();
            const securityQuestion = document.getElementById('find-id-question').value;
            const securityAnswer = document.getElementById('find-id-answer').value.trim();
            
            if (!name || !school || !securityQuestion || !securityAnswer) {
                alert('모든 항목을 입력해주세요.');
                return;
            }
            
            showLoading('아이디를 찾는 중...');
            
            try {
                const result = await findTeacherId(name, school, securityQuestion, securityAnswer);
                
                hideLoading();
                
                if (result && result.success) {
                    alert(`✅ 아이디를 찾았습니다!\n\n찾은 아이디: ${result.teacherId}`);
                    returnToTeacherLogin();
                } else {
                    alert(`❌ ${result ? result.message : '아이디 찾기에 실패했습니다.'}`);
                }
            } catch (error) {
                hideLoading();
                console.error('아이디 찾기 오류:', error);
                alert('아이디 찾기 중 오류가 발생했습니다.');
            }
        });
    }
}

// 비밀번호 찾기 폼 처리
function handleFindPasswordForm() {
    const findPasswordForm = document.getElementById('find-password-form');
    
    if (findPasswordForm) {
        // 기존 이벤트 리스너 제거 (중복 방지)
        const newForm = findPasswordForm.cloneNode(true);
        findPasswordForm.parentNode.replaceChild(newForm, findPasswordForm);
        
        // 새 이벤트 리스너 추가
        newForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const id = document.getElementById('find-pw-id').value.trim();
            const name = document.getElementById('find-pw-name').value.trim();
            const securityQuestion = document.getElementById('find-pw-question').value;
            const securityAnswer = document.getElementById('find-pw-answer').value.trim();
            
            if (!id || !name || !securityQuestion || !securityAnswer) {
                alert('모든 항목을 입력해주세요.');
                return;
            }
            
            showLoading('비밀번호를 초기화하는 중...');
            
            try {
                const result = await resetPasswordBySecurityQuestions(id, name, securityQuestion, securityAnswer);
                
                hideLoading();
                
                if (result && result.success) {
                    alert(`✅ ${result.message}`);
                    returnToTeacherLogin();
                } else {
                    alert(`❌ ${result ? result.message : '비밀번호 초기화에 실패했습니다.'}`);
                }
            } catch (error) {
                hideLoading();
                console.error('비밀번호 찾기 오류:', error);
                alert('비밀번호 초기화 중 오류가 발생했습니다.');
            }
        });
    }
}

// 교사 로그인 탭으로 돌아가는 함수
function returnToTeacherLogin() {
    // 모든 찾기 모달 닫기
    if (typeof hideFindModals === 'function') {
        hideFindModals();
    }
    
    // 아이디/비밀번호 찾기 폼 초기화
    const findIdForm = document.getElementById('find-id-form');
    const findPasswordForm = document.getElementById('find-password-form');
    
    if (findIdForm) {
        findIdForm.reset();
    }
    
    if (findPasswordForm) {
        findPasswordForm.reset();
    }
    
    // 교사 로그인 탭으로 전환
    const teacherTab = document.querySelector('#login-screen .tab-btn[data-tab="teacher-login"]');
    if (teacherTab) {
        teacherTab.click();
    }
}

// 전역 함수로 등록
window.findTeacherId = findTeacherId;
window.resetPasswordBySecurityQuestions = resetPasswordBySecurityQuestions;
window.handleFindIdForm = handleFindIdForm;
window.handleFindPasswordForm = handleFindPasswordForm;
window.returnToTeacherLogin = returnToTeacherLogin;
window.getTeacherApiKey = getTeacherApiKey;
window.setGlobalApiKey = setGlobalApiKey;
window.checkCurrentApiKeys = checkCurrentApiKeys;

// 교사 대시보드 관련 전역 함수
window.loadTab = function(tabName) {
    if (window.TeacherDashboard) {
        window.TeacherDashboard.currentTab = tabName;
    }

    // 탭 버튼 활성화 상태 변경
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        }
    });

    // 탭 컨텐츠 로드
    switch(tabName) {
        case 'today':
            if (typeof window.renderTodayTab === 'function') {
                window.renderTodayTab();
            }
            break;
        case 'students':
            if (typeof window.renderStudentsTab === 'function') {
                window.renderStudentsTab();
            }
            break;
        case 'analysis':
            if (typeof window.renderAnalysisTab === 'function') {
                window.renderAnalysisTab();
            }
            break;
        case 'tests':
            if (typeof window.renderTestsTab === 'function') {
                window.renderTestsTab();
            }
            break;
        case 'counseling':
            if (typeof window.renderCounselingTab === 'function') {
                window.renderCounselingTab();
            }
            break;
        case 'reports':
            if (typeof window.renderReportsTab === 'function') {
                window.renderReportsTab();
            }
            break;
    }
};

/**
 * 학생용 설명서 다운로드 함수
 */
function downloadStudentManual(event) {
    // 이벤트 전파 방지 (화면 변경 방지)
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        // PDF 파일 경로 설정
        const pdfPath = './documents/student-manual.pdf';
        
        // 새창에서 PDF 열기 (브라우저 기본 동작에 의존)
        window.open(pdfPath, '_blank', 'noopener,noreferrer');
        
    } catch (error) {
        console.error('설명서 열기 오류:', error);
        
        // 오류 발생시 강제 다운로드
        const link = document.createElement('a');
        link.href = './documents/student-manual.pdf';
        link.download = '마음탐험대_학생용_설명서.pdf';
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showAlert('설명서 다운로드가 시작되었습니다.');
    }
}

/**
 * 교사용 설명서 다운로드 함수
 */
function downloadTeacherManual(event) {
    // 이벤트 전파 방지 (화면 변경 방지)
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        // PDF 파일 경로 설정
        const pdfPath = './documents/teacher-manual.pdf';
        
        // 새창에서 PDF 열기 (브라우저 기본 동작에 의존)
        window.open(pdfPath, '_blank', 'noopener,noreferrer');
        
    } catch (error) {
        console.error('교사용 설명서 열기 오류:', error);
        
        // 오류 발생시 강제 다운로드
        const link = document.createElement('a');
        link.href = './documents/teacher-manual.pdf';
        link.download = '마음탐험대_교사용_설명서.pdf';
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showAlert('교사용 설명서 다운로드가 시작되었습니다.');
    }
}

/**
 * 관리자용 설명서 다운로드 함수
 */
function downloadAdminManual(event) {
    // 이벤트 전파 방지 (화면 변경 방지)
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        // PDF 파일 경로 설정
        const pdfPath = './documents/admin-manual.pdf';
        
        // 새창에서 PDF 열기 (브라우저 기본 동작에 의존)
        window.open(pdfPath, '_blank', 'noopener,noreferrer');
        
    } catch (error) {
        console.error('관리자용 설명서 열기 오류:', error);
        
        // 오류 발생시 강제 다운로드
        const link = document.createElement('a');
        link.href = './documents/admin-manual.pdf';
        link.download = '마음탐험대_관리자용_설명서.pdf';
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showAlert('관리자용 설명서 다운로드가 시작되었습니다.');
    }
}

/**
 * Firebase에서 관리자 계정 정보 가져오기
 */
async function getAdminAccountFromFirebase() {
    try {
        const adminDocRef = window.doc(window.db, "system", "admin");
        const adminDoc = await window.getDoc(adminDocRef);
        
        if (adminDoc.exists()) {
            return adminDoc.data();
        } else {
            // 관리자 계정이 없으면 기본값으로 생성
            const defaultAdmin = {
                name: '관리자',
                password: 'admin1006',  // 기본 비밀번호
                apiKey: '',
                createdAt: new Date().toISOString(),
                lastPasswordChange: new Date().toISOString()
            };
            
            await window.setDoc(adminDocRef, defaultAdmin);
            console.log('기본 관리자 계정이 생성되었습니다.');
            return defaultAdmin;
        }
    } catch (error) {
        console.error('관리자 계정 정보 가져오기 오류:', error);
        // 오류 시 기본값 반환
        return {
            name: '관리자',
            password: 'admin1006',
            apiKey: ''
        };
    }
}

/**
 * Firebase에 관리자 계정 정보 저장
 */
async function saveAdminAccountToFirebase(adminInfo) {
    try {
        const adminDocRef = window.doc(window.db, "system", "admin");
        const updateData = {
            ...adminInfo,
            lastUpdated: new Date().toISOString()
        };
        
        // 비밀번호가 변경된 경우 변경 시간 기록
        if (adminInfo.password) {
            updateData.lastPasswordChange = new Date().toISOString();
        }
        
        await window.setDoc(adminDocRef, updateData, { merge: true });
        console.log('관리자 계정 정보가 Firebase에 저장되었습니다.');
        return true;
    } catch (error) {
        console.error('관리자 계정 정보 저장 오류:', error);
        return false;
    }
}

/**
 * 관리자 비밀번호 변경
 */
async function changeAdminPassword(currentPassword, newPassword) {
    try {
        const adminInfo = await getAdminAccountFromFirebase();
        
        // 현재 비밀번호 확인
        if (adminInfo.password !== currentPassword) {
            return { success: false, message: '현재 비밀번호가 일치하지 않습니다.' };
        }
        
        // 새 비밀번호 저장
        const result = await saveAdminAccountToFirebase({
            ...adminInfo,
            password: newPassword
        });
        
        if (result) {
            // 현재 로그인된 관리자 정보도 업데이트
            if (window.AppState && window.AppState.currentUser && window.AppState.currentUser.userType === 'admin') {
                window.AppState.currentUser.password = newPassword;
                localStorage.setItem('currentUser', JSON.stringify(window.AppState.currentUser));
            }
            
            return { success: true, message: '비밀번호가 성공적으로 변경되었습니다.' };
        } else {
            return { success: false, message: '비밀번호 변경 중 오류가 발생했습니다.' };
        }
    } catch (error) {
        console.error('관리자 비밀번호 변경 오류:', error);
        return { success: false, message: '비밀번호 변경 중 오류가 발생했습니다.' };
    }
}

// 전역 함수로 노출
window.getAdminAccountFromFirebase = getAdminAccountFromFirebase;
window.saveAdminAccountToFirebase = saveAdminAccountToFirebase;
window.changeAdminPassword = changeAdminPassword;

/**
 * 전역 알림 표시 함수 (모든 화면에서 사용 가능)
 */
function showGlobalNotification(message, type = 'info') {
    // 기존 알림이 있다면 제거
    const existingNotification = document.querySelector('.global-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `global-notification ${type}`;
    
    // 메시지가 긴 경우 줄바꿈 처리
    if (message.includes('\n')) {
        const lines = message.split('\n');
        lines.forEach((line, index) => {
            const p = document.createElement('p');
            p.textContent = line;
            p.style.margin = '0';
            if (index > 0) p.style.marginTop = '8px';
            notification.appendChild(p);
        });
    } else {
        notification.textContent = message;
    }
    
         // 현재 뷰포트 기준으로 위치 계산 (화면 중앙 상단에 표시)
     const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
     const viewportHeight = window.innerHeight;
     const notificationTop = scrollTop + (viewportHeight * 0.2); // 현재 보이는 화면에서 20% 지점
     
     // 스타일 설정 (fixed position으로 변경하여 스크롤과 관계없이 뷰포트에 고정)
     notification.style.cssText = `
         position: fixed;
         top: 20%;
         right: 20px;
         background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
         color: white;
         padding: 16px 24px;
         border-radius: 8px;
         box-shadow: 0 4px 12px rgba(0,0,0,0.15);
         z-index: 10000;
         font-family: 'Noto Sans KR', sans-serif;
         font-size: 14px;
         font-weight: 500;
         max-width: 400px;
         min-width: 250px;
         line-height: 1.4;
         transform: translateX(100%);
         opacity: 0;
         transition: all 0.3s ease;
         word-break: keep-all;
         white-space: pre-line;
     `;
    
    // 아이콘 추가
    const icon = document.createElement('span');
    icon.style.cssText = 'margin-right: 8px; font-size: 16px;';
    icon.textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    notification.insertBefore(icon, notification.firstChild);
    
    document.body.appendChild(notification);
    
    // 애니메이션으로 표시
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
        notification.style.opacity = '1';
    }, 10);
    
    // 클릭시 제거
    notification.addEventListener('click', () => {
        hideGlobalNotification(notification);
    });
    
    // 5초 후 자동 제거
    setTimeout(() => {
        hideGlobalNotification(notification);
    }, 5000);
}

/**
 * 전역 알림 숨기기 함수
 */
function hideGlobalNotification(notification) {
    if (!notification || !notification.parentNode) return;
    
    notification.style.transform = 'translateX(100%)';
    notification.style.opacity = '0';
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 300);
}

// 전역 알림 함수 노출
window.showGlobalNotification = showGlobalNotification;
window.hideGlobalNotification = hideGlobalNotification;

// 기존 showNotification이 없는 경우를 위한 호환성 함수
if (typeof window.showNotification === 'undefined') {
    window.showNotification = showGlobalNotification;
}

// 🆕 학생 번호 관련 함수들 전역 노출
window.updateStudentNumbers = updateStudentNumbers;
window.updateStudentClasses = updateStudentClasses;
window.invalidateStudentNumbersCache = invalidateStudentNumbersCache;
window.renderStudentNumberOptions = renderStudentNumberOptions;
window.renderClassOptions = renderClassOptions;

// 🔍 Firebase 연결 상태 진단 도구
window.diagnoseFirebaseConnection = function() {
    console.log('🔍 Firebase 연결 상태 진단 시작');
    
    const diagnosis = {
        timestamp: new Date().toISOString(),
        firebaseObjects: {
            db: !!window.db,
            auth: !!window.auth,
            storage: !!window.storage,
            firebaseApp: !!window.firebaseApp
        },
        firebaseFunctions: {
            collection: typeof window.collection === 'function',
            query: typeof window.query === 'function',
            where: typeof window.where === 'function',
            getDocs: typeof window.getDocs === 'function',
            addDoc: typeof window.addDoc === 'function',
            updateDoc: typeof window.updateDoc === 'function',
            deleteDoc: typeof window.deleteDoc === 'function'
        },
        networkStatus: navigator.onLine,
        userAgent: navigator.userAgent,
        location: window.location.href
    };
    
    console.log('📊 Firebase 진단 결과:', diagnosis);
    
    // 문제점 감지
    const issues = [];
    
    if (!diagnosis.firebaseObjects.db) {
        issues.push('❌ Firestore 데이터베이스가 초기화되지 않음');
    }
    
    if (!diagnosis.firebaseFunctions.collection) {
        issues.push('❌ Firestore collection 함수가 누락됨');
    }
    
    if (!diagnosis.firebaseFunctions.getDocs) {
        issues.push('❌ Firestore getDocs 함수가 누락됨');
    }
    
    if (!diagnosis.networkStatus) {
        issues.push('⚠️ 네트워크 연결이 끊어진 상태');
    }
    
    // 간단한 연결 테스트 수행
    if (window.db && window.collection) {
        testFirebaseConnection().then(testResult => {
            diagnosis.connectionTest = testResult;
            console.log('🧪 Firebase 연결 테스트 결과:', testResult);
        }).catch(error => {
            diagnosis.connectionTest = { success: false, error: error.message };
            console.error('🧪 Firebase 연결 테스트 실패:', error);
        });
    }
    
    if (issues.length > 0) {
        console.error('🚨 발견된 문제들:', issues);
        diagnosis.issues = issues;
        diagnosis.status = 'error';
        
        // 자동 복구 시도
        if (issues.some(issue => issue.includes('함수가 누락'))) {
            console.log('🔧 Firebase 함수 재등록 시도...');
            window.location.reload();
        }
    } else {
        console.log('✅ Firebase 연결 상태 정상');
        diagnosis.status = 'ok';
    }
    
    return diagnosis;
};

// 🧪 간단한 Firebase 연결 테스트
async function testFirebaseConnection() {
    try {
        // 가벼운 쿼리 실행 (students 컬렉션에서 1개 문서만)
        const testQuery = window.query(
            window.collection(window.db, "students"),
            window.limit(1)
        );
        
        const startTime = Date.now();
        const result = await window.getDocs(testQuery);
        const endTime = Date.now();
        
        return {
            success: true,
            responseTime: endTime - startTime,
            documentsFound: result.size,
            message: `연결 성공 (응답시간: ${endTime - startTime}ms)`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            code: error.code,
            message: `연결 실패: ${error.message}`
        };
    }
}

// 🔄 Firebase 재초기화 함수
window.reinitializeFirebase = function() {
    console.log('🔄 Firebase 재초기화 시도');
    
    // 기존 상태 정리
    window.db = null;
    window.auth = null;
    window.storage = null;
    
    // 페이지 새로고침으로 완전 재초기화
    console.log('🔄 페이지 새로고침으로 완전 재초기화...');
    window.location.reload();
};

// 🧹 브라우저 캐시 및 저장소 정리
window.clearAppCache = function() {
    console.log('🧹 앱 캐시 정리 시작');
    
    try {
        // localStorage 정리
        const keysToKeep = ['currentUser']; // 유지할 키들
        const keysToRemove = [];
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!keysToKeep.includes(key)) {
                keysToRemove.push(key);
            }
        }
        
        keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            console.log(`🗑️ localStorage 제거: ${key}`);
        });
        
        // sessionStorage 완전 정리
        sessionStorage.clear();
        console.log('🗑️ sessionStorage 정리 완료');
        
        // Firebase 캐시 정리 시도
        if ('caches' in window) {
            caches.keys().then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        console.log(`🗑️ 캐시 삭제: ${cacheName}`);
                        return caches.delete(cacheName);
                    })
                );
            }).then(() => {
                console.log('✅ 브라우저 캐시 정리 완료');
            }).catch(error => {
                console.warn('⚠️ 브라우저 캐시 정리 실패:', error);
            });
        }
        
        console.log('✅ 앱 캐시 정리 완료');
        
        // 정리 후 새로고침
        setTimeout(() => {
            window.location.reload(true); // 강제 새로고침
        }, 1000);
        
    } catch (error) {
        console.error('❌ 캐시 정리 중 오류:', error);
        // 오류가 발생해도 새로고침 시도
        window.location.reload(true);
    }
};

// 🔧 종합 문제 해결 도구
window.fixFirebaseIssues = async function() {
    console.log('🔧 Firebase 문제 종합 해결 시작');
    
    // 1단계: 진단
    const diagnosis = window.diagnoseFirebaseConnection();
    console.log('1️⃣ 진단 완료:', diagnosis.status);
    
    // 2단계: 네트워크 확인
    if (!navigator.onLine) {
        alert('네트워크 연결을 확인하고 다시 시도해주세요.');
        return;
    }
    
    // 3단계: 캐시 정리
    console.log('2️⃣ 캐시 정리 시작');
    window.clearAppCache();
};

// 📊 네트워크 상태 모니터링
window.addEventListener('online', function() {
    console.log('🌐 네트워크 연결 복구됨');
    if (window.db) {
        testFirebaseConnection().then(result => {
            if (result.success) {
                console.log('✅ Firebase 연결도 복구됨');
            } else {
                console.error('❌ Firebase 연결 여전히 문제 있음:', result.error);
            }
        });
    }
});

window.addEventListener('offline', function() {
    console.warn('⚠️ 네트워크 연결이 끊어짐');
});

// 🕐 주기적 연결 상태 확인 (5분마다)
setInterval(() => {
    if (window.db && Math.random() < 0.1) { // 10% 확률로 실행 (성능 고려)
        testFirebaseConnection().then(result => {
            if (!result.success) {
                console.warn('⚠️ 주기적 검사에서 Firebase 연결 문제 감지:', result.error);
            }
        });
    }
}, 5 * 60 * 1000);

// ================================================
// 점수 정보 모달 시스템
// ================================================

/**
 * 종합점수 계산 방식 정보를 모달로 표시
 */
function showScoreInfo(reportType) {
    const scoreInfos = {
        'sct': {
            title: 'SCT 종합점수 계산방식',
            content: `
                <div class="score-calculation">
                    <h4>📊 기본 계산</h4>
                    <p><strong>(가족관계 + 사회관계 + 학교생활 + 자기개념) ÷ 4</strong></p>
                    
                    <h4>🤖 AI 분석 조정</h4>
                    <ul>
                        <li>문장 완성 내용의 정서적 뉘앙스 분석</li>
                        <li>답변 패턴의 일관성 검토</li>
                        <li>위험 신호 키워드 탐지 시 점수 조정</li>
                    </ul>
                    
                    <h4>📏 점수 기준</h4>
                    <div class="score-scale-mini">
                        <div>🟢 9-10점: 매우 건강함</div>
                        <div>🟡 7-8점: 건강함</div>
                        <div>🟠 5-6점: 성장중</div>
                        <div>🟡 3-4점: 관심 필요</div>
                        <div>🔴 1-2점: 집중 지원</div>
                    </div>
                </div>
            `
        },
        'htp': {
            title: 'HTP 종합점수 계산방식',
            content: `
                <div class="score-calculation">
                    <h4>📊 기본 계산</h4>
                    <p><strong>(발달수준 + 정서표현 + 환경인식 + 자아상) ÷ 4</strong></p>
                    
                    <h4>🎨 그림 분석 요소</h4>
                    <ul>
                        <li><strong>집:</strong> 가정환경, 정서적 안정감</li>
                        <li><strong>나무:</strong> 성장욕구, 생명력, 적응력</li>
                        <li><strong>사람:</strong> 자아상, 대인관계, 신체상</li>
                    </ul>
                    
                    <h4>🤖 AI 분석 조정</h4>
                    <ul>
                        <li>그림의 형식적 특징 (크기, 위치, 선의 질감)</li>
                        <li>내용적 요소의 심리적 의미</li>
                        <li>질문 답변과의 종합적 해석</li>
                    </ul>
                </div>
            `
        },
        'comprehensive': {
            title: 'AI 종합점수 계산방식',
            content: `
                <div class="score-calculation">
                    <h4>📊 학년별 가중치</h4>
                    <ul>
                        <li><strong>저학년 (3-4학년):</strong> HTP 60% + SCT 40%</li>
                        <li><strong>고학년 (5-6학년):</strong> SCT 60% + HTP 40%</li>
                    </ul>
                    
                    <h4>🛡️ 안전장치</h4>
                    <ul>
                        <li><strong>위험 신호 탐지 시:</strong> 최대 3점으로 제한</li>
                        <li><strong>주의 신호 탐지 시:</strong> 최대 5점으로 제한</li>
                        <li><strong>일관성 가중치:</strong> 두 검사 결과의 일치도 반영</li>
                    </ul>
                    
                    <h4>🎯 아동심리상담가 관점</h4>
                    <p>발달단계별 특성과 검사 신뢰도를 고려한 전문적 해석</p>
                </div>
            `
        }
    };

    const info = scoreInfos[reportType];
    if (!info) return;

    // 기존 모달이 있으면 제거
    const existingModal = document.getElementById('score-info-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // 모달 HTML 생성
    const modal = document.createElement('div');
    modal.id = 'score-info-modal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeScoreInfoModal()">
            <div class="modal-content score-info-modal" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>${info.title}</h3>
                    <button class="modal-close" onclick="closeScoreInfoModal()">
                        <i class='bx bx-x'></i>
                    </button>
                </div>
                <div class="modal-body">
                    ${info.content}
                </div>
            </div>
        </div>
    `;

    // 모달 스타일 추가
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;

    // body에 추가
    document.body.appendChild(modal);

    // 애니메이션을 위한 약간의 지연
    setTimeout(() => {
        modal.querySelector('.modal-overlay').style.cssText = `
            background: rgba(0, 0, 0, 0.5);
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
        `;
        
        modal.querySelector('.modal-content').style.cssText = `
            background: white;
            border-radius: 15px;
            padding: 0;
            max-width: 500px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            transform: scale(1);
            transition: all 0.3s ease;
        `;
    }, 10);
}

/**
 * 점수 정보 모달 닫기
 */
function closeScoreInfoModal() {
    const modal = document.getElementById('score-info-modal');
    if (modal) {
        modal.style.opacity = '0';
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// 전역 함수로 등록
window.showScoreInfo = showScoreInfo;
window.closeScoreInfoModal = closeScoreInfoModal;

// ================================================
// 백업 툴팁 시스템 (CSS가 작동하지 않을 경우)
// ================================================

/**
 * JavaScript 기반 툴팁 초기화
 */
function initTooltips() {
    document.addEventListener('DOMContentLoaded', function() {
        const tooltips = document.querySelectorAll('.score-tooltip');
        
        tooltips.forEach(tooltip => {
            let tooltipElement = null;
            
            tooltip.addEventListener('mouseenter', function() {
                const text = this.getAttribute('data-tooltip');
                if (!text) return;
                
                // 기존 툴팁 제거
                if (tooltipElement) {
                    tooltipElement.remove();
                }
                
                // 새 툴팁 생성
                tooltipElement = document.createElement('div');
                tooltipElement.className = 'js-tooltip';
                tooltipElement.textContent = text;
                tooltipElement.style.cssText = `
                    position: absolute;
                    background: #2c3e50;
                    color: white;
                    padding: 10px 15px;
                    border-radius: 8px;
                    font-size: 0.9rem;
                    font-weight: 500;
                    white-space: nowrap;
                    z-index: 9999;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                    pointer-events: none;
                    opacity: 0;
                    transition: opacity 0.1s ease;
                `;
                
                // body에 추가
                document.body.appendChild(tooltipElement);
                
                // 위치 계산 - 아래쪽에 표시 (좌측 정렬)
                const rect = this.getBoundingClientRect();
                
                tooltipElement.style.left = rect.left + 'px';
                tooltipElement.style.top = (rect.bottom + 10) + 'px';
                
                // 페이드 인
                setTimeout(() => {
                    if (tooltipElement) {
                        tooltipElement.style.opacity = '1';
                    }
                }, 10);
            });
            
            tooltip.addEventListener('mouseleave', function() {
                if (tooltipElement) {
                    tooltipElement.style.opacity = '0';
                    setTimeout(() => {
                        if (tooltipElement) {
                            tooltipElement.remove();
                            tooltipElement = null;
                        }
                    }, 100);
                }
            });
        });
    });
}

// 툴팁 초기화 실행
initTooltips();

// 페이지 로드 후에도 실행 (동적 콘텐츠 대응)
document.addEventListener('DOMContentLoaded', initTooltips);
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTooltips);
} else {
    initTooltips();
}

// 🆕 데스크톱 환경에서 창 크기 변화 시 화면 안정성 보장
function setupDesktopStabilityHandlers() {
    let resizeTimeout;
    let lastScreenId = null;
    
    // 창 크기 변화 감지
    window.addEventListener('resize', function() {
        // 중간 크기 이상에서 작동 (480px 이상)
        if (window.innerWidth >= 480) {
            clearTimeout(resizeTimeout);
            
            // 현재 화면 ID 저장
            const currentScreen = AppState.currentScreen;
            
            resizeTimeout = setTimeout(() => {
                console.log('🖥️ 중간 크기 이상 창 크기 변화 감지, 화면 안정성 확인');
                
                // 🆕 보고서 화면에서는 화면 안정성 핸들러 비활성화
                const isReportDisplayed = document.querySelector('.sct-student-result, .explorer-result, .htp-student-result-new, .emotion-result-container, .worry-result-container, .personality-result-container, .relationship-result-container');
                if (isReportDisplayed && !isReportDisplayed.classList.contains('hidden')) {
                    console.log('📊 보고서 화면 표시 중 - 화면 안정성 핸들러 비활성화');
                    return;
                }
                
                // 현재 화면이 여전히 표시되고 있는지 확인
                const activeScreen = document.querySelector('.screen:not(.hidden), .module-screen:not(.hidden)');
                const expectedScreen = document.getElementById(currentScreen);
                
                // relationship-module의 경우 특별 처리 (결과 화면이 표시 중일 수 있음)
                if (currentScreen === 'relationship-module') {
                    const relationshipModule = document.getElementById('relationship-module');
                    const resultContainer = document.getElementById('relationship-result');
                    
                    // relationship-module이 표시되고 있고 결과 컨테이너가 활성화되어 있으면 정상 상태
                    if (relationshipModule && !relationshipModule.classList.contains('hidden') && 
                        resultContainer && !resultContainer.classList.contains('hidden')) {
                        console.log('✅ relationship-module 결과 화면 정상 상태 확인');
                        return; // 복원 불필요
                    }
                }
                
                if (!activeScreen || activeScreen.id !== currentScreen) {
                    console.log('⚠️ 화면 전환 감지, 복원 시도:', currentScreen);
                    
                    // 화면 복원
                    if (expectedScreen) {
                        // 모든 화면 숨기기
                        document.querySelectorAll('.screen, .module-screen').forEach(screen => {
                            screen.classList.add('hidden');
                            screen.style.display = 'none';
                        });
                        
                        // 원래 화면 복원
                        expectedScreen.classList.remove('hidden');
                        expectedScreen.style.display = 'block';
                        
                        // relationship-module의 경우 결과 화면도 복원
                        if (currentScreen === 'relationship-module') {
                            const resultContainer = document.getElementById('relationship-result');
                            if (resultContainer) {
                                resultContainer.classList.remove('hidden');
                                resultContainer.style.display = 'block';
                                console.log('✅ relationship-module 결과 화면도 복원');
                            }
                        }
                        
                        console.log('✅ 화면 복원 완료:', currentScreen);
                    }
                }
                
                // 로그인 화면이 의도치 않게 표시되는 경우 방지
                const loginScreen = document.getElementById('login-screen');
                if (loginScreen && !loginScreen.classList.contains('hidden') && currentScreen !== 'login-screen') {
                    console.log('⚠️ 의도치 않은 로그인 화면 표시 감지, 숨김 처리');
                    loginScreen.classList.add('hidden');
                    loginScreen.style.display = 'none';
                }
                
                lastScreenId = currentScreen;
            }, 150); // 150ms 디바운스
        }
    });
    
    // 주기적으로 화면 상태 점검 (중간 크기 이상에서만)
    setInterval(() => {
        if (window.innerWidth >= 480 && AppState.currentScreen) {
            // 🆕 보고서 화면에서는 정기 점검도 비활성화
            const isReportDisplayed = document.querySelector('.sct-student-result, .explorer-result, .htp-student-result-new, .emotion-result-container, .worry-result-container, .personality-result-container, .relationship-result-container');
            if (isReportDisplayed && !isReportDisplayed.classList.contains('hidden')) {
                return;
            }
            
            const currentScreenElement = document.getElementById(AppState.currentScreen);
            const loginScreen = document.getElementById('login-screen');
            
            // 현재 화면이 숨겨져 있고 로그인 화면이 표시되어 있는 경우
            if (currentScreenElement && currentScreenElement.classList.contains('hidden') 
                && loginScreen && !loginScreen.classList.contains('hidden')
                && AppState.currentScreen !== 'login-screen') {
                
                console.log('🔍 정기 점검: 화면 상태 이상 감지, 복원 중...');
                
                // 로그인 화면 숨기기
                loginScreen.classList.add('hidden');
                loginScreen.style.display = 'none';
                
                // 원래 화면 복원
                currentScreenElement.classList.remove('hidden');
                currentScreenElement.style.display = 'block';
                
                console.log('✅ 정기 점검: 화면 복원 완료');
            }
        }
    }, 2000); // 2초마다 점검
    
    console.log('🖥️ 화면 안정성 핸들러 설정 완료 (480px 이상)');
}

/**
 * 교우관계지도 안내 화면 표시
 */
function showRelationshipIntro() {
    console.log('교우관계지도 안내 화면 표시');
    
    // 모든 컨텐츠 숨기기
    const allContents = document.querySelectorAll('#relationship-module .module-content');
    allContents.forEach(content => {
        content.classList.add('hidden');
    });
    
    // 안내 화면 표시
    const introContent = document.getElementById('relationship-intro');
    if (introContent) {
        introContent.classList.remove('hidden');
        console.log('교우관계지도 안내 화면 활성화됨');
    } else {
        console.error('교우관계지도 안내 화면을 찾을 수 없습니다.');
    }
}

// =====================================
// 안내 팝업 시스템
// =====================================

/**
 * 로그인 후 안내 팝업 확인 및 표시
 * @param {string} userType - 'student' | 'teacher' | 'admin'
 */
async function checkAndShowNotice(userType) {
    try {
        if (!window.db || !window.doc || !window.getDoc) return;

        const noticeDocRef = window.doc(window.db, 'system', 'notice');
        const noticeDoc = await window.getDoc(noticeDocRef);

        if (!noticeDoc.exists()) return;

        const notice = noticeDoc.data();

        // 활성화 여부 확인
        if (!notice.isActive) return;

        // 대상 확인 (all / student / teacher)
        const target = notice.target || 'all';
        if (target !== 'all') {
            if (target === 'student' && userType !== 'student') return;
            if (target === 'teacher' && userType === 'student') return;
        }

        // 기간 확인
        const now = new Date();
        if (notice.startDate) {
            const start = new Date(notice.startDate + 'T00:00:00');
            if (now < start) return;
        }
        if (notice.endDate) {
            const end = new Date(notice.endDate + 'T23:59:59');
            if (now > end) return;
        }

        // "오늘 하루 보지 않기" 확인
        const dismissKey = `notice_dismissed_${notice.updatedAt || notice.title || 'default'}`;
        const dismissedRaw = localStorage.getItem(dismissKey);
        if (dismissedRaw) {
            const dismissedDate = new Date(parseInt(dismissedRaw)).toDateString();
            if (dismissedDate === new Date().toDateString()) return;
        }

        // 팝업 표시
        showNoticePopup(notice, dismissKey);

    } catch (error) {
        console.warn('안내 팝업 확인 오류:', error);
    }
}

/**
 * 안내 팝업 표시
 */
function showNoticePopup(notice, dismissKey) {
    // 기존 팝업 제거
    const existing = document.getElementById('notice-popup-overlay');
    if (existing) existing.remove();

    // CSS 애니메이션 삽입 (중복 방지)
    if (!document.getElementById('notice-popup-styles')) {
        const style = document.createElement('style');
        style.id = 'notice-popup-styles';
        style.textContent = `
            @keyframes noticeFadeIn { from { opacity:0 } to { opacity:1 } }
            #notice-popup-overlay { animation: noticeFadeIn 0.2s ease; }
            #notice-popup-box { animation: noticeFadeIn 0.22s ease; }
            #notice-close-btn:hover { opacity:0.88; transform:translateY(-1px); }
            #notice-dismiss-btn:hover { border-color:#667eea; color:#667eea; }
            #notice-close-x:hover { background:rgba(255,255,255,0.35) !important; }
        `;
        document.head.appendChild(style);
    }

    const overlay = document.createElement('div');
    overlay.id = 'notice-popup-overlay';
    overlay.style.cssText = [
        'position:fixed','top:0','left:0','right:0','bottom:0',
        'background:transparent','z-index:99999',
        'display:flex','align-items:center','justify-content:center',
        'padding:20px','box-sizing:border-box',
        'pointer-events:none'
    ].join(';');

    const targetLabels = { all:'전체 공지', student:'학생 대상', teacher:'교사 대상' };
    const targetLabel = targetLabels[notice.target || 'all'] || '전체 공지';

    const popup = document.createElement('div');
    popup.id = 'notice-popup-box';
    popup.style.cssText = [
        'background:white','border-radius:20px',
        'position:fixed',
        'top:50vh','left:50vw',
        'transform:translate(-50%,-50%)',
        'max-width:520px','width:calc(100vw - 40px)',
        'max-height:88vh','overflow-y:auto',
        'box-shadow:0 24px 64px rgba(0,0,0,0.28)',
        'font-family:"Noto Sans KR",sans-serif',
        'pointer-events:auto','z-index:100000'
    ].join(';');

    popup.innerHTML = `
        <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:16px 20px 14px;border-radius:20px 20px 0 0;position:relative;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                <span style="font-size:1.4rem;">📢</span>
                <span style="background:rgba(255,255,255,0.22);color:white;font-size:0.72rem;font-weight:700;padding:2px 9px;border-radius:20px;letter-spacing:0.5px;">${targetLabel}</span>
            </div>
            <h2 style="margin:0;color:white;font-size:1.15rem;font-weight:700;line-height:1.4;padding-right:36px;">${notice.title || '안내 공지사항'}</h2>
            <button id="notice-close-x" style="position:absolute;top:16px;right:16px;background:rgba(255,255,255,0.2);border:none;color:white;width:36px;height:36px;border-radius:50%;font-size:1.3rem;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background 0.2s;">&times;</button>
        </div>
        <div style="padding:24px 28px 28px;">
            <div style="background:#f7f8ff;border-radius:12px;padding:20px;line-height:1.85;color:#2d2d3a;font-size:0.93rem;white-space:pre-wrap;word-break:break-word;min-height:60px;border:1px solid #e8ecff;">${(notice.content || '').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>
            ${ (notice.startDate || notice.endDate) ? `<p style="margin:12px 0 0;font-size:0.78rem;color:#999;text-align:right;">📅 ${notice.startDate||''}${notice.startDate&&notice.endDate?' ~ ':''}${notice.endDate||''}</p>` : '' }
            <div style="display:flex;gap:12px;margin-top:20px;">
                <button id="notice-dismiss-btn" style="flex:1.2;padding:12px 14px;border:2px solid #dde1f0;background:white;color:#888;border-radius:10px;font-size:0.84rem;cursor:pointer;font-family:'Noto Sans KR',sans-serif;font-weight:500;transition:all 0.2s;">오늘 하루 보지 않기</button>
                <button id="notice-close-btn" style="flex:2;padding:12px 20px;background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;border-radius:10px;font-size:0.95rem;cursor:pointer;font-weight:700;font-family:'Noto Sans KR',sans-serif;transition:all 0.2s;box-shadow:0 4px 15px rgba(102,126,234,0.45);">확인</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(popup);

    function closePopup() {
        popup.style.opacity = '0';
        popup.style.transition = 'opacity 0.2s';
        setTimeout(() => {
            if (popup.parentNode) popup.remove();
            if (overlay.parentNode) overlay.remove();
        }, 220);
    }

    document.getElementById('notice-close-x').addEventListener('click', closePopup);
    document.getElementById('notice-close-btn').addEventListener('click', closePopup);
    document.getElementById('notice-dismiss-btn').addEventListener('click', () => {
        localStorage.setItem(dismissKey, Date.now().toString());
        closePopup();
    });
    // overlay는 투명하므로 클릭 이벤트 별도 처리 없음
}

window.checkAndShowNotice = checkAndShowNotice;
window.showNoticePopup = showNoticePopup;