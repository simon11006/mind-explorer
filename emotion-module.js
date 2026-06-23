/**
 * 마음탐험대 - 감정나침반 모듈
 * 학생의 감정을 기록하고 분석하는 모듈
 */

const AppState = new Proxy({}, {
    get(_target, prop) { return window.AppState?.[prop]; },
    set(_target, prop, value) {
        if (!window.AppState) window.AppState = {};
        window.AppState[prop] = value;
        return true;
    }
});
const collection = (...args) => window.collection(...args);
const query = (...args) => window.query(...args);
const where = (...args) => window.where(...args);
const getDocs = (...args) => window.getDocs(...args);
const updateDoc = (...args) => window.updateDoc(...args);
const doc = (...args) => window.doc(...args);
const showAlert = (...args) => typeof window.showAlert === 'function' ? window.showAlert(...args) : window.alert(args[0]);
const showLoading = (...args) => typeof window.showLoading === 'function' ? window.showLoading(...args) : undefined;
const hideLoading = (...args) => typeof window.hideLoading === 'function' ? window.hideLoading(...args) : undefined;
const showScreen = (...args) => typeof window.showScreen === 'function' ? window.showScreen(...args) : undefined;
const t = (...args) => typeof window.t === 'function' ? window.t(...args) : args[0];
const translateEmotion = (...args) => typeof window.translateEmotion === 'function' ? window.translateEmotion(...args) : args[0];

// 감정 데이터 - 학년별 감정 (3-4학년: 9개, 5-6학년: 12개)
const emotions = [
    // 긍정 감정 (첫 번째 행) - 기본 3개 + 고학년용 1개
    { name: "행복해", icon: "😊", color: "#FFD700", category: "positive", row: 0, col: 0, grades: [3, 4, 5, 6] }, // 골드/노란색
    { name: "편안해", icon: "😌", color: "#90EE90", category: "positive", row: 0, col: 1, grades: [3, 4, 5, 6] }, // 라이트그린
    { name: "기대돼", icon: "😃", color: "#FF69B4", category: "positive", row: 0, col: 2, grades: [3, 4, 5, 6] }, // 핫핑크
    { name: "뿌듯해", icon: "😎", color: "#32CD32", category: "positive", row: 0, col: 3, grades: [5, 6] }, // 라임그린

    // 중립 감정 (두 번째 행) - 기본 3개 + 고학년용 1개
    { name: "지루해", icon: "😑", color: "#808080", category: "neutral", row: 1, col: 0, grades: [3, 4, 5, 6] }, // 그레이
    { name: "궁금해", icon: "🤔", color: "#9370DB", category: "neutral", row: 1, col: 1, grades: [3, 4, 5, 6] }, // 미디엄퍼플
    { name: "피곤해", icon: "😴", color: "#FFA07A", category: "neutral", row: 1, col: 2, grades: [3, 4, 5, 6] }, // 라이트살몬
    { name: "고민돼", icon: "🤷‍♀️", color: "#DAA520", category: "neutral", row: 1, col: 3, grades: [5, 6] }, // 골든로드

    // 부정 감정 (세 번째 행) - 기본 3개 + 고학년용 1개
    { name: "슬퍼", icon: "😢", color: "#4682B4", category: "negative", row: 2, col: 0, grades: [3, 4, 5, 6] }, // 스틸블루
    { name: "화가 나", icon: "😠", color: "#DC143C", category: "negative", row: 2, col: 1, grades: [3, 4, 5, 6] }, // 크림슨
    { name: "걱정돼", icon: "😰", color: "#708090", category: "negative", row: 2, col: 2, grades: [3, 4, 5, 6] }, // 슬레이트그레이
    { name: "외로워", icon: "😔", color: "#483D8B", category: "negative", row: 2, col: 3, grades: [5, 6] } // 다크슬레이트블루
];

// 감정별 공통 이유 데이터
const commonReasons = {
    "행복해": [
        "친구와 재미있게 놀아서",
        "시험을 잘 봐서",
        "칭찬을 받아서",
        "좋아하는 음식을 먹어서",
        "재미있는 활동을 해서"
    ],
    "편안해": [
        "숙제를 다 끝내서",
        "좋은 꿈을 꿔서",
        "충분히 쉬어서",
        "좋아하는 음악을 들어서",
        "깔끔하게 정리했어서"
    ],
    "기대돼": [
        "특별한 행사가 있어서",
        "체험학습이 있어서",
        "오늘 수업이 재밌을것 같아서",
        "친구를 만날 약속이 있어서",
        "선물을 받을 것 같아서"
    ],
    "슬퍼": [
        "친구와 다퉜어서",
        "실수를 해서",
        "무언가를 잃어버려서",
        "그리운 사람이 생각나서",
        "안 좋은 소식을 들어서"
    ],
    "화가 나": [
        "불공평한 일이 있어서",
        "약속을 어겨서",
        "무시당해서",
        "거짓말을 들어서",
        "내 물건을 망가뜨려서"
    ],
    "짜증나": [
        "원하는 대로 되지 않아서",
        "방해받아서",
        "할 일이 너무 많아서",
        "피곤해서",
        "계속 실패해서"
    ],
    "지루해": [
        "하는 일이 재미없어서",
        "같은 일을 반복해서",
        "기다리는 시간이 길어서",
        "흥미가 없는 내용이어서",
        "할 일이 없어서"
    ],
    "궁금해": [
        "새로운 것을 발견해서",
        "이해가 안 되는 일이 있어서",
        "궁금한 질문이 생겨서",
        "처음 보는 것을 봐서",
        "문제를 풀고 싶어서"
    ],
    "피곤해": [
        "오래 활동해서",
        "충분히 쉬지 못해서",
        "잠을 적게 자서",
        "몸이 아파서",
        "스트레스를 많이 받아서"
    ],
    "놀랐어": [
        "예상치 못한 일이 생겨서",
        "새로운 것을 발견해서",
        "갑자기 큰 소리가 나서",
        "깜짝 선물을 받아서",
        "처음 보는 것을 봐서"
    ],
    "걱정돼": [
        "시험이 있어서",
        "어려운 발표를 해야 해서",
        "중요한 약속이 있어서",
        "아픈 친구/가족이 있어서",
        "일이 잘 안될까봐"
    ],
    "뿌듯해": [
        "어제 숙제를 완벽히 끝내서",
        "친구를 도와줘서",
        "좋은 결과를 얻어서",
        "내가 계획한 일을 해냈어서",
        "선생님께 칭찬받아서"
    ],
    "고민돼": [
        "어떤 걸 선택할지 몰라서",
        "친구 관계에서 결정을 못해서",
        "진로에 대해 생각하게 돼서",
        "여러 가지 방법 중 하나를 골라야 해서",
        "옳은 일이 뭔지 확실하지 않아서"
    ],
    "외로워": [
        "친구들이 다른 얘기를 해서",
        "혼자 있는 시간이 많아서",
        "이해해주는 사람이 없는 것 같아서",
        "가족이 바빠서 함께 시간을 못 보내서",
        "새로운 환경에 적응하기 힘들어서"
    ]
};

// 모듈 상태 관리
const EmotionState = {
    selectedEmotion: null,
    selectedIntensity: null,
    emotionReason: "",
    isCustomReason: true,
    currentEmotionRecords: [],
    isSubmitting: false,
    counselingTopic: null,
    todayEmotionStatus: null,
    isInitializing: false,
    isButtonsCreated: false,
    minReasonLength: 30,  // 감정 이유 최소 글자 수 (기본값 30)
    gradeEmotions: []  // 현재 화면에 렌더된 감정 목록(카드 소스) — selectEmotion 조회용
};

// 감정 상태 초기화 함수 (새로운 기록을 위해)
function mountEmotionFlowShellIfAvailable() {
    const emotionModule = document.getElementById('emotion-module');
    if (!emotionModule || typeof window.mountEmotionFlowShell !== 'function') {
        return false;
    }
    try {
        window.mountEmotionFlowShell(emotionModule, {
            onMealBack: () => showEmotionContent('counseling-options'),
            onChangeMealDate: (delta) => changeMealDate(delta),
        });
        return true;
    } catch (error) {
        console.warn('React emotion flow shell mount failed; keeping static markup.', error);
        return false;
    }
}

function resetEmotionState() {
    
    // 감정 상태 초기화
    EmotionState.selectedEmotion = null;
    EmotionState.selectedIntensity = null;
    EmotionState.emotionReason = "";
    EmotionState.isCustomReason = true;
    EmotionState.isSubmitting = false;
    EmotionState.counselingTopic = null;
    EmotionState.isButtonsCreated = false; // 버튼 생성 상태도 초기화
    
    // UI 요소 초기화
    clearEmotionUI();
    
}

// UI 요소 초기화 함수
function clearEmotionUI() {
    // 감정 버튼 선택 해제 및 이벤트 리스너 표시 초기화
    const emotionButtons = document.querySelectorAll('.emotion-btn, .emotion-button');
    emotionButtons.forEach(btn => {
        btn.classList.remove('selected');
        // 이벤트 리스너 등록 상태 초기화
        btn.removeAttribute('data-has-listeners');
    });
    
    // 강도 슬라이더 초기화
    const intensitySlider = document.getElementById('intensity-slider');
    if (intensitySlider) {
        intensitySlider.value = 3;
        updateIntensityUI(3); // 기본값으로 리셋
    }
    
    // 이유 입력 필드 초기화
    const reasonInput = document.getElementById('emotion-reason');
    if (reasonInput) {
        reasonInput.value = '';
        reasonInput.placeholder = t ? t('emotion.reasonPlaceholder') : '여기에 감정과 관련된 일들을 자세히 적어주세요. 마음의 짐을 덜어내듯이 편하게 써보세요.';
    }
    
    // 공통 이유 버튼 선택 해제
    const reasonButtons = document.querySelectorAll('.reason-btn');
    reasonButtons.forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // 상담 주제 선택 해제
    const topicButtons = document.querySelectorAll('.topic-btn');
    topicButtons.forEach(btn => {
        btn.classList.remove('selected');
    });
    
}

// 모듈 초기화
async function initEmotionModule() {
    mountEmotionFlowShellIfAvailable();

    // 사용자 정보가 있을 때만 감정 버튼 생성
    const currentUser = await getCurrentUserInfo();
    if (currentUser) {
        // 감정 버튼 생성
        await createEmotionButtons();
    } else {
    }

    // 모듈 내 버튼들에 이벤트 리스너 추가
    setupEmotionEventListeners();
    
    // 번역 적용 (초기화 시)
    applyEmotionModuleTranslations();
    
    // 언어 변경 이벤트 리스너 추가
    window.addEventListener('languageChanged', function(event) {
        console.log('감정 모듈: 언어 변경 감지됨:', event.detail.language);
        
        // 감정 버튼이 현재 표시되어 있으면 다시 생성
        const emotionButtonsContainer = document.getElementById('emotion-buttons');
        if (emotionButtonsContainer && emotionButtonsContainer.children.length > 0) {
            console.log('감정 버튼 재생성 중...');
            createEmotionButtons();
        }
        
        // 선택된 감정 텍스트 업데이트
        if (window.selectedEmotion) {
            renderEmotionSelection('selected-emotion-icon', 'selected-emotion-text', window.selectedEmotion);
            renderEmotionSelection('reason-emotion-icon', 'reason-emotion-text', window.selectedEmotion, {
                includeIntensity: true,
                intensity: window.selectedIntensity || 3
            });
        }
        
        // 공통 이유 버튼이 현재 표시되어 있으면 다시 생성
        const commonReasonsContainer = document.getElementById('common-reasons');
        if (commonReasonsContainer && commonReasonsContainer.children.length > 0 && EmotionState.selectedEmotion) {
            console.log('공통 이유 버튼 재생성 중...');
            createCommonReasonButtons();
        }
    });

    // 대시보드 스타일을 앱 초기화 시 한 번만 추가
    addDashboardInfoBoxStyles();

    // window 객체를 통해 AppState에 대한 참조 설정 (모듈 간 통신 개선)
    if (window.AppState) {
        console.log("감정나침반 모듈: AppState 참조 설정 성공");
    } else {
        console.warn("감정나침반 모듈: AppState 참조를 찾을 수 없음");
    }
}

// 감정 모듈 뷰 초기화 (대시보드에서 모듈 열 때 호출)
async function initEmotionView() {

    // 중복 초기화 방지
    if (EmotionState.isInitializing) {
        console.log("⚠️ 이미 초기화 중입니다. 중복 호출을 방지합니다.");
        return;
    }

    EmotionState.isInitializing = true;

    try {
        // Firebase 연결 상태 확인
        if (!window.db) {
            console.error("❌ Firebase 데이터베이스 연결이 없습니다.");
            throw new Error("데이터베이스 연결이 필요합니다.");
        }

        // 감정 상태 초기화 (새로운 기록을 위해 이전 데이터 클리어)
        resetEmotionState();

        // 🔧 학년별 감정 버튼 새로 생성 (비동기로 처리하여 즉시 표시)
        mountEmotionFlowShellIfAvailable();

        createEmotionButtons();

        // 감정 선택 화면 바로 표시
        showEmotionContent('emotion-selection');

        // 번역 적용
        applyEmotionModuleTranslations();

        // 과거 감정 데이터 불러오기 (사용자 정보 로드 후 지연 실행)
        setTimeout(() => {
            loadPastEmotionData().catch(error => {
                console.warn("⚠️ 과거 감정 데이터 로드 실패:", error);
            });
        }, 2000); // 2초 지연으로 사용자 정보 완전 로드 대기

        console.log("🚀 감정 모듈 뷰 초기화 완료");
    } catch (error) {
        console.error("❌ 감정 모듈 뷰 초기화 오류:", error);
        
        // 사용자에게 오류 알림
        if (typeof window.showAlert === 'function') {
            let errorMessage = "감정 모듈 초기화 중 오류가 발생했습니다.";
            
            if (error.message.includes('데이터베이스')) {
                errorMessage = "데이터베이스 연결에 문제가 있습니다. 페이지를 새로고침 해주세요.";
            } else if (error.message.includes('사용자')) {
                errorMessage = "사용자 정보에 문제가 있습니다. 다시 로그인해주세요.";
            }
            
            window.showAlert(errorMessage);
        }
        
        // 깜빡임 방지를 위한 직접 화면 전환
        console.log("🔙 감정모듈 초기화 실패 - 대시보드로 직접 전환");
        
        const allScreens = document.querySelectorAll('.screen, .module-screen');
        allScreens.forEach(screen => {
            screen.classList.add('hidden');
            screen.style.display = 'none';
        });

        const dashboardScreen = document.getElementById('student-dashboard');
        if (dashboardScreen) {
            dashboardScreen.classList.remove('hidden');
            dashboardScreen.style.display = 'block';
        }
        
        window.scrollTo({ top: 0, behavior: 'auto' });
        document.body.classList.add('student-dashboard-active');
    } finally {
        EmotionState.isInitializing = false;
    }
}

// 최신 감정 기록 상태 확인 (오늘 기록이 없으면 가장 최근 기록 반환)
async function checkTodayEmotionStatus() {
    const currentUser = await getCurrentUserInfo();
    if (!currentUser) {
        console.log("감정 나침반: 현재 로그인된 사용자 정보가 없습니다.");
        EmotionState.todayEmotionStatus = null;
        return null;
    }

    try {
        const now = new Date();
        const today = formatDateFromDateObject(now);
        const emotionKey = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.number}_${today}`;

        console.log("오늘 감정 기록 확인 중:", emotionKey);

        // 먼저 오늘 감정 기록 확인
        let emotionData = null;
        if (window.MaumData && typeof window.MaumData.fetchEmotionRecordById === 'function') {
            emotionData = await window.MaumData.fetchEmotionRecordById(emotionKey, {
                db: window.db,
                doc: window.doc,
                getDoc: window.getDoc
            });
        } else {
            const todayEmotionDoc = await window.getDoc(window.doc(window.db, "emotions", emotionKey));
            if (todayEmotionDoc.exists()) {
                emotionData = todayEmotionDoc.data();
            }
        }

        if (emotionData) {
            EmotionState.todayEmotionStatus = {
                recorded: true,
                data: emotionData
            };
            console.log("오늘 감정 기록 발견:", emotionData);
            return emotionData;
        } else {
            // 오늘 기록이 없으면 null 반환
            console.log("오늘 감정 기록 없음");
            EmotionState.todayEmotionStatus = {
                recorded: false,
                data: null
            };
            return null;
        }
    } catch (error) {
        console.error('감정 기록 상태 확인 오류:', error);
        EmotionState.todayEmotionStatus = null;
        return null;
    }
}



// 대시보드용 감정 상태 표시 (app.js와 연동) - 분할된 컨테이너 버전
async function displayDashboardEmotionStatus() {
    console.log("분할된 대시보드 알림 표시 시작");

    // 다국어 시스템이 로드될 때까지 잠시 대기
    await waitForTranslationSystem();

    // 기존 컨테이너들 제거
    const existingMessage = document.querySelector('.dashboard-info-box');
    const existingSplitContainer = document.querySelector('.split-notification-container');
    if (existingMessage) {
        existingMessage.remove();
    }
    if (existingSplitContainer) {
        existingSplitContainer.remove();
    }

    // 대시보드 헤더 찾기
    const dashboardHeader = document.querySelector('#student-dashboard header');
    if (!dashboardHeader) {
        console.log("대시보드 헤더를 찾을 수 없음");
        return;
    }

    // 분할된 알림 컨테이너 생성
    const splitContainer = document.createElement('div');
    splitContainer.className = 'split-notification-container';

    // 감정기록 알림 섹션 생성
    await createEmotionNotificationSection(splitContainer);
    
    // 상담 알림 섹션 생성
    await createCounselingNotificationSection(splitContainer);

    // 헤더 다음에 삽입
    dashboardHeader.insertAdjacentElement('afterend', splitContainer);
    console.log("분할된 대시보드 알림 표시 완료");
}

// 다국어 시스템 로드 대기 함수
async function waitForTranslationSystem(maxWaitTime = 3000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
        // 다국어 시스템과 번역 데이터가 모두 준비되었는지 확인
        if (window.I18n && 
            window.I18n.translations && 
            window.TranslationData && 
            typeof window.t === 'function') {
            console.log("다국어 시스템 준비 완료");
            return true;
        }
        
        // 50ms 대기
        await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    console.log("다국어 시스템 로드 대기 시간 초과, 기본값으로 진행");
    return false;
}

// 감정기록 알림 섹션 생성
async function createEmotionNotificationSection(container) {
    const emotionSection = document.createElement('div');
    emotionSection.className = 'emotion-notification-section';

    // 현재 사용자 타입 및 언어 설정 확인 (로그용)
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    console.log('🔍 감정 알림 생성 - 현재 사용자:', currentUser);
    console.log('🌐 감정 알림 생성 - 현재 언어 설정:', window.I18n ? window.I18n.currentLanguage : 'I18n 없음');

    // 오늘 감정 기록 상태 확인
    const todayEmotion = await checkTodayEmotionStatus();

    // 감정 알림 카드 생성
    const emotionCard = document.createElement('div');

    if (todayEmotion) {
        // 오늘 감정 기록이 있는 경우
        emotionCard.className = 'emotion-notification-card recorded';
        
        emotionCard.innerHTML = `
            <div class="emotion-notification-icon">${getEmotionIcon(todayEmotion.emotion)}</div>
            <div class="emotion-notification-content">
                <div class="emotion-notification-title">
                    ${getTranslationSafe('emotion.notification.recorded', '오늘의 감정을 기록했어요!')}
                    </div>
                <div class="emotion-notification-details">
                    ${window.translateEmotion ? window.translateEmotion(todayEmotion.emotion) : todayEmotion.emotion} (${getTranslationSafe('emotion.intensity', '강도')} ${todayEmotion.intensity})
                </div>
            </div>
        `;
    } else {
        // 오늘 감정을 기록하지 않은 경우
        emotionCard.className = 'emotion-notification-card not-recorded';
        emotionCard.innerHTML = `
            <div class="emotion-notification-icon">📝</div>
            <div class="emotion-notification-content">
                <div class="emotion-notification-title">
                    ${getTranslationSafe('emotion.dashboard.notRecorded', '오늘 기록한 감정이 없어요')}
                    </div>
                <div class="emotion-notification-details">
                    ${getTranslationSafe('emotion.dashboard.clickToRecord', '감정나침반에서 오늘의 기분을 기록해보세요')}
                </div>
            </div>
        `;
    }

    emotionSection.appendChild(emotionCard);
    container.appendChild(emotionSection);
}

// 상담 알림 섹션 생성
async function createCounselingNotificationSection(container) {
    const counselingSection = document.createElement('div');
    counselingSection.className = 'counseling-notification-section';

    // 현재 사용자 타입 및 언어 설정 확인 (로그용)
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    console.log('🔍 상담 알림 생성 - 현재 사용자:', currentUser);
    console.log('🌐 상담 알림 생성 - 현재 언어 설정:', window.I18n ? window.I18n.currentLanguage : 'I18n 없음');

    // 현재 학생의 상담 일정 확인
    const scheduledCounseling = await getScheduledCounselingForStudent();

    const counselingCard = document.createElement('div');
    
    if (scheduledCounseling && scheduledCounseling.length > 0) {
        // 예정된 상담이 있는 경우
        const nextCounseling = scheduledCounseling[0]; // 가장 가까운 상담
        counselingCard.className = 'counseling-notification-card';
        counselingCard.innerHTML = `
            <div class="counseling-notification-icon">
                <i class='bx bx-message-dots'></i>
            </div>
            <div class="counseling-notification-content">
                <div class="counseling-notification-title">
                    ${(() => {
                        if (window.I18n && window.I18n.currentLanguage === 'en') {
                            return 'Counseling scheduled!';
                        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                            return 'มีการนัดหมายปรึกษาแล้ว!';
                        } else {
                            return '상담 일정이 잡혔어요!';
                        }
                    })()}
                </div>
                <div class="counseling-notification-details">
                    ${nextCounseling.teacherName} ${(() => {
                        if (window.I18n && window.I18n.currentLanguage === 'en') {
                            return 'counseling with teacher';
                        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                            return 'ปรึกษากับครู';
                        } else {
                            return '선생님과 상담';
                        }
                    })()}
                </div>
                <div class="counseling-notification-time">
                    📅 ${formatCounselingDate(nextCounseling.date)} ${nextCounseling.time} 📍 ${nextCounseling.location || (() => {
                        if (window.I18n && window.I18n.currentLanguage === 'en') {
                            return 'counseling room';
                        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                            return 'ห้องปรึกษา';
                        } else {
                            return '상담실';
                        }
                    })()}
                </div>
            </div>
        `;
        
        console.log("상담 알림 카드 HTML 구조:", counselingCard.outerHTML);
        
        // 클릭 이벤트 제거 - 모달창 불필요
    } else {
        // 예정된 상담이 없는 경우
        counselingCard.className = 'empty-counseling-notification';
        counselingCard.innerHTML = `
            <div class="empty-counseling-icon">
                <i class='bx bx-message-dots'></i>
            </div>
            <div>${(() => {
                // 직접 번역 데이터에서 가져오기
                if (window.I18n && window.I18n.currentLanguage === 'en') {
                    return 'No scheduled counseling';
                } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                    return 'ไม่มีการนัดหมายปรึกษา';
                } else {
                    return '예정된 상담이 없어요';
                }
            })()}</div>
        `;
    }

    counselingSection.appendChild(counselingCard);
    container.appendChild(counselingSection);
}

// 현재 학생의 예정된 상담 일정 가져오기
async function getScheduledCounselingForStudent() {
    if (!AppState.currentUser) {
        console.log("❌ AppState.currentUser가 없습니다");
        return [];
    }

    // 교사 계정인 경우 학생 상담 일정 조회 불필요
    if (!AppState.currentUser.number || AppState.currentUser.number === undefined) {
        console.log("ℹ️ 교사 계정 - 학생 상담 일정 조회 건너뜀");
        return [];
    }

    try {
        console.log("🔍 상담 일정 조회 시작");
        console.log("현재 사용자 정보:", {
            studentNumber: AppState.currentUser.number,
            school: AppState.currentUser.school,
            grade: AppState.currentUser.grade,
            class: AppState.currentUser.class,
            types: {
                studentNumber: typeof AppState.currentUser.number,
                school: typeof AppState.currentUser.school,
                grade: typeof AppState.currentUser.grade,
                class: typeof AppState.currentUser.class
            }
        });

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        console.log("오늘 날짜:", today);

        // 모든 필드를 문자열과 숫자 모두로 시도
        const studentNumber = AppState.currentUser.number;
        const studentNumberStr = String(studentNumber);
        const studentNumberNum = parseInt(studentNumber);
        
        const grade = AppState.currentUser.grade;
        const gradeStr = String(grade);
        const gradeNum = parseInt(grade);
        
        const classNum = AppState.currentUser.class;
        const classStr = String(classNum);
        const classNumInt = parseInt(classNum);

        console.log("🔢 필드 타입 확인:", {
            studentNumber: { original: studentNumber, type: typeof studentNumber, asString: studentNumberStr, asNumber: studentNumberNum },
            grade: { original: grade, type: typeof grade, asString: gradeStr, asNumber: gradeNum },
            class: { original: classNum, type: typeof classNum, asString: classStr, asNumber: classNumInt }
        });

        // 다양한 타입 조합으로 쿼리 시도
        const queryVariations = [
            // 원본 타입
            { studentNumber, grade, class: classNum, label: "원본 타입" },
            // 모두 문자열
            { studentNumber: studentNumberStr, grade: gradeStr, class: classStr, label: "모두 문자열" },
            // 모두 숫자
            { studentNumber: studentNumberNum, grade: gradeNum, class: classNumInt, label: "모두 숫자" },
            // 학생번호만 문자열
            { studentNumber: studentNumberStr, grade, class: classNum, label: "학생번호만 문자열" },
            // 학생번호만 숫자
            { studentNumber: studentNumberNum, grade, class: classNum, label: "학생번호만 숫자" }
        ];

        let querySnapshot = null;
        let successfulQuery = null;

        for (const variation of queryVariations) {
            try {
                console.log(`🔎 ${variation.label} 쿼리 시도:`, variation);
                
                const counselingQuery = query(
                    collection(window.db, "counselingRecords"),
                    where("studentNumber", "==", variation.studentNumber),
                    where("school", "==", AppState.currentUser.school),
                    where("grade", "==", variation.grade),
                    where("class", "==", variation.class),
                    where("status", "==", "scheduled")
                );

                querySnapshot = await getDocs(counselingQuery);
                console.log(`📋 ${variation.label} 결과 문서 수:`, querySnapshot.size);

                if (querySnapshot.size > 0) {
                    successfulQuery = variation.label;
                    console.log(`✅ ${variation.label}로 결과 찾음!`);
                    break;
                }
            } catch (error) {
                console.error(`❌ ${variation.label} 쿼리 오류:`, error);
            }
        }

        if (!querySnapshot || querySnapshot.size === 0) {
            console.log("🔍 모든 쿼리 시도했지만 결과 없음");
            
            // 디버깅을 위해 해당 학생과 관련된 모든 상담 기록 확인
            console.log("🔍 디버깅: 해당 학생의 모든 상담 기록 확인");
            try {
                const debugQuery = query(
                    collection(window.db, "counselingRecords"),
                    where("school", "==", AppState.currentUser.school),
                    where("grade", "==", AppState.currentUser.grade),
                    where("class", "==", AppState.currentUser.class)
                );
                
                const debugSnapshot = await getDocs(debugQuery);
                console.log("🏫 같은 학교/학년/반 상담 기록 수:", debugSnapshot.size);
                
                debugSnapshot.forEach((doc) => {
                    const data = doc.data();
                    console.log("🔍 발견된 상담 기록:", {
                        id: doc.id,
                        studentNumber: data.studentNumber,
                        studentName: data.studentName,
                        status: data.status,
                        date: data.date,
                        types: {
                            studentNumber: typeof data.studentNumber,
                            grade: typeof data.grade,
                            class: typeof data.class
                        }
                    });
                });
                
            } catch (debugError) {
                console.error("디버깅 쿼리 오류:", debugError);
            }
        }

        const counselingRecords = [];
        const allRecords = []; // 모든 레코드를 저장해서 디버깅

        if (querySnapshot) {
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                allRecords.push({ id: doc.id, ...data });
                
                console.log("📄 상담 기록 발견:", {
                    id: doc.id,
                    date: data.date,
                    status: data.status,
                    studentNumber: data.studentNumber,
                    teacherName: data.teacherName
                });

                const counselingDate = new Date(data.date);
                console.log("📅 상담 날짜 파싱:", counselingDate, "vs 오늘:", today);
                
                // 오늘 이후의 상담만 포함 (오늘 포함)
                if (counselingDate >= today) {
                    console.log("✅ 미래 상담 일정 추가:", data);
                    counselingRecords.push({
                        id: doc.id,
                        ...data
                    });
                } else {
                    console.log("⏰ 과거 상담 일정 (제외):", data);
                    if (data.status === "scheduled") {
                        console.log("🔄 과거 scheduled 상담을 expired로 변경:", doc.id);
                        // 지난 날짜의 scheduled 상담은 자동으로 expired로 변경
                        updateCounselingStatus(doc.id, "expired");
                    }
                }
            });
        }

        // 날짜순으로 정렬 (가장 가까운 날짜 먼저)
        counselingRecords.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        console.log("📊 전체 조회된 상담 기록:", allRecords);
        console.log("🎯 필터링된 상담 일정 조회 결과:", counselingRecords);
        return counselingRecords;

    } catch (error) {
        console.error("❌ 상담 일정 조회 오류:", error);
        return [];
    }
}

// 상담 날짜 포맷팅
function formatCounselingDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    today.setHours(0, 0, 0, 0);
    tomorrow.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    if (date.getTime() === today.getTime()) {
        // "오늘" 번역
        if (window.I18n && window.I18n.currentLanguage === 'en') {
            return "Today";
        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
            return "วันนี้";
        } else {
            return "오늘";
        }
    } else if (date.getTime() === tomorrow.getTime()) {
        // "내일" 번역
        if (window.I18n && window.I18n.currentLanguage === 'en') {
            return "Tomorrow";
        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
            return "พรุ่งนี้";
        } else {
            return "내일";
        }
    } else {
        // 날짜 형식 번역
        if (window.I18n && window.I18n.currentLanguage === 'en') {
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                              "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            return `${monthNames[date.getMonth()]} ${date.getDate()}`;
        } else if (window.I18n && window.I18n.currentLanguage === 'th') {
            const thaiMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
                              "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
            return `${date.getDate()} ${thaiMonths[date.getMonth()]}`;
        } else {
            return `${date.getMonth() + 1}월 ${date.getDate()}일`;
        }
    }
}

// 상담 세부사항 표시 함수 제거됨 - 모달창 불필요

// 상담 상태 업데이트 함수
async function updateCounselingStatus(counselingId, newStatus) {
    try {
        if (window.MaumData && typeof window.MaumData.updateCounselingRecordStatus === 'function') {
            await window.MaumData.updateCounselingRecordStatus(counselingId, newStatus, {
                db: window.db,
                doc: window.doc || doc,
                updateDoc: window.updateDoc || updateDoc
            });
        } else {
            const counselingRef = doc(window.db, "counselingRecords", counselingId);
            await updateDoc(counselingRef, {
                status: newStatus,
                updatedAt: new Date().toISOString()
            });
        }
        console.log(`상담 ${counselingId} 상태가 ${newStatus}로 업데이트됨`);
    } catch (error) {
        console.error("상담 상태 업데이트 오류:", error);
    }
}

// 만료된 상담 일정 정리 (백그라운드 작업)
async function cleanupExpiredCounseling() {
    if (!AppState.currentUser) return;

    try {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(23, 59, 59, 999);

        let expiredRecords;
        if (window.MaumData && typeof window.MaumData.queryCounselingRecords === 'function') {
            expiredRecords = await window.MaumData.queryCounselingRecords([
                ["studentNumber", "==", AppState.currentUser.number],
                ["school", "==", AppState.currentUser.school],
                ["grade", "==", AppState.currentUser.grade],
                ["class", "==", AppState.currentUser.class],
                ["status", "==", "scheduled"]
            ], {
                db: window.db,
                collection: window.collection,
                query: window.query,
                where: window.where,
                getDocs: window.getDocs
            });
        } else {
            const expiredQuery = query(
                collection(window.db, "counselingRecords"),
                where("studentNumber", "==", AppState.currentUser.number),
                where("school", "==", AppState.currentUser.school),
                where("grade", "==", AppState.currentUser.grade),
                where("class", "==", AppState.currentUser.class),
                where("status", "==", "scheduled")
            );

            const querySnapshot = await getDocs(expiredQuery);
            expiredRecords = [];
            querySnapshot.forEach((docSnapshot) => {
                expiredRecords.push({ id: docSnapshot.id, ...docSnapshot.data() });
            });
        }

        const updatePromises = [];

        expiredRecords.forEach((data) => {
            const counselingDate = new Date(data.date);

            if (counselingDate <= yesterday) {
                updatePromises.push(updateCounselingStatus(data.id, "expired"));
            }
        });

        if (updatePromises.length > 0) {
            await Promise.all(updatePromises);
            console.log(`${updatePromises.length}개의 만료된 상담 일정이 정리됨`);
        }

    } catch (error) {
        console.error("만료된 상담 일정 정리 오류:", error);
    }
}


// 전체 알림 컨테이너 새로고침 (언어 변경 시 호출)
async function refreshAllNotifications() {
    console.log("🔄 전체 알림 새로고침 시작");
    console.log("🌐 새로고침 시 현재 언어:", window.I18n ? window.I18n.currentLanguage : 'I18n 없음');
    console.log("👤 새로고침 시 현재 사용자:", JSON.parse(localStorage.getItem('currentUser') || '{}'));
    
    // 분할된 컨테이너가 있는지 확인
    const existingSplitContainer = document.querySelector('.split-notification-container');
    if (existingSplitContainer) {
        console.log("📦 기존 알림 컨테이너 제거");
        // 기존 컨테이너 제거
        existingSplitContainer.remove();
        
        // 새로 생성
        console.log("🆕 새 알림 컨테이너 생성 시작");
        await displayDashboardEmotionStatus();
        console.log("✅ 전체 알림 새로고침 완료");
    } else {
        console.log("ℹ️ 기존 알림 컨테이너가 없음 - 새로 생성합니다");
        // 컨테이너가 없는 경우에도 새로 생성
        try {
            await displayDashboardEmotionStatus();
            console.log("✅ 새 알림 컨테이너 생성 완료");
        } catch (error) {
            console.warn("⚠️ 알림 컨테이너 생성 중 오류:", error.message);
        }
    }
}

// 안전한 번역 함수 (개선된 버전)
function getTranslationSafe(key, fallback) {
    try {
        console.log(`🔍 번역 시도: ${key}`);
        
        // 0. 사용자 타입 확인 - 교사인 경우에만 한국어 강제 사용
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const isTeacher = currentUser.userType === 'teacher';
        const isStudent = currentUser.userType === 'student';
        
        console.log(`🔍 번역 함수 - 사용자 타입: ${currentUser.userType}, 교사: ${isTeacher}, 학생: ${isStudent}`);
        
        if (isTeacher) {
            console.log(`👨‍🏫 교사 사용자 감지 - 한국어 번역 강제 적용`);
            // 한국어 번역 데이터에서 직접 가져오기
            if (window.I18n && window.I18n.translations && window.I18n.translations['ko']) {
                const koData = window.I18n.translations['ko'];
                const keys = key.split('.');
                let value = koData;
                
                for (const k of keys) {
                    if (value && typeof value === 'object' && k in value) {
                        value = value[k];
                    } else {
                        value = null;
                        break;
                    }
                }
                
                if (value && typeof value === 'string') {
                    console.log(`✅ 교사용 한국어 번역: ${key} → ${value}`);
                    return value;
                }
            }
            // 교사용 fallback은 항상 한국어
            console.log(`📝 교사용 fallback 사용: ${key} → ${fallback}`);
            return fallback;
        }
        
        // 학생인 경우 선택한 언어 사용
        if (isStudent) {
            console.log(`👨‍🎓 학생 사용자 - 선택된 언어로 번역 진행 (현재 언어: ${window.I18n ? window.I18n.currentLanguage : '불명'})`);
        } else {
            console.log(`❓ 사용자 타입 불명 - 현재 언어 설정 사용 (현재 언어: ${window.I18n ? window.I18n.currentLanguage : '불명'})`);
        }
        
        // 1. 전역 t 함수 확인 (학생용)
        if (typeof window.t === 'function') {
            const translation = window.t(key);
            console.log(`📝 window.t 결과: "${translation}" (키와 같은가: ${translation === key}, 타입: ${typeof translation})`);
            if (translation && translation !== key && typeof translation === 'string') {
                console.log(`✅ window.t 번역 성공: ${key} → ${translation}`);
                return translation;
            } else {
                console.log(`❌ window.t 번역 실패 또는 키와 동일: ${key}`);
            }
        } else {
            console.log(`❌ window.t 함수가 존재하지 않음`);
        }
        
        // 2. I18n 시스템 직접 확인 (학생용)
        if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
            const currentLang = window.I18n.currentLanguage;
            const langData = window.I18n.translations[currentLang];
            console.log(`🌐 현재 언어: ${currentLang}, 번역 데이터 존재: ${!!langData}`);
            console.log(`🔍 사용 가능한 언어들:`, Object.keys(window.I18n.translations));
            
            if (langData) {
                const keys = key.split('.');
                let value = langData;
                console.log(`🔑 키 경로: ${keys.join(' → ')}`);
                
                for (const k of keys) {
                    if (value && typeof value === 'object' && k in value) {
                        value = value[k];
                        console.log(`  ✓ ${k}: ${typeof value === 'string' ? `"${value}"` : `[${typeof value}]`}`);
                    } else {
                        console.log(`  ❌ ${k}: 키를 찾을 수 없음 (사용 가능한 키: ${value && typeof value === 'object' ? Object.keys(value).join(', ') : '없음'})`);
                        value = null;
                        break;
                    }
                }
                
                if (value && typeof value === 'string') {
                    console.log(`✅ I18n 번역 성공: ${key} → ${value}`);
                    return value;
                } else {
                    console.log(`❌ I18n 번역 실패: 최종 값이 문자열이 아님 (${typeof value})`);
                }
            } else {
                console.log(`❌ 현재 언어(${currentLang})의 번역 데이터가 없음`);
            }
        } else {
            console.log(`❌ I18n 시스템이 초기화되지 않음:`, {
                I18n: !!window.I18n,
                currentLanguage: window.I18n ? window.I18n.currentLanguage : 'N/A',
                translations: window.I18n ? !!window.I18n.translations : 'N/A'
            });
        }
        
        // 3. fallback 반환
        console.log(`⚠️ 번역 실패, fallback 사용: ${key} → ${fallback}`);
        return fallback;
    } catch (error) {
        console.error('번역 오류:', key, error);
        return fallback;
    }
}

// 안전한 번역 함수
function getTranslation(key, fallback) {
    try {
        // 전역 t 함수 확인
        if (typeof window.t === 'function') {
            const translation = window.t(key);
            if (translation && translation !== key) {
                console.log(`✅ 번역 성공 (t함수): ${key} → ${translation}`);
                return translation;
            }
        }
        
        // I18n 시스템 직접 확인
        if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
            const langData = window.I18n.translations[window.I18n.currentLanguage];
            if (langData) {
                const keys = key.split('.');
                let value = langData;
                for (const k of keys) {
                    if (value && typeof value === 'object' && k in value) {
                        value = value[k];
                    } else {
                        value = null;
                        break;
                    }
                }
                if (value && typeof value === 'string') {
                    console.log(`✅ 번역 성공 (I18n): ${key} → ${value}`);
                    return value;
                }
            }
        }
        
        // fallback 반환
        console.log(`⚠️ 번역 fallback 사용: ${key} → ${fallback}`);
        return fallback;
    } catch (error) {
        console.error('번역 오류:', key, error);
        return fallback;
    }
}

// 언어 변경 이벤트 리스너 추가
window.addEventListener('languageChanged', async (event) => {
    console.log("🌐 언어 변경 감지, 알림 새로고침:", event.detail.language);
    console.log("🔍 현재 I18n 언어:", window.I18n ? window.I18n.currentLanguage : 'I18n 없음');
    console.log("🔍 현재 사용자:", JSON.parse(localStorage.getItem('currentUser') || '{}'));
    
    // 약간의 지연 후 새로고침 (언어 변경 완료 대기)
    setTimeout(async () => {
        await refreshAllNotifications();
        console.log("✅ 알림 새로고침 완료");
    }, 200);
});

// 페이지 로드 완료 후 알림 강제 새로고침 (개발용)
window.addEventListener('load', () => {
    setTimeout(async () => {
        console.log("페이지 로드 완료, 알림 강제 새로고침");
        await refreshAllNotifications();
    }, 2000);
});


// 과거 감정 데이터 불러오기
async function loadPastEmotionData() {
    const currentUser = await getCurrentUserInfo();
    if (!currentUser) {
        console.warn('⚠️ 사용자 정보를 가져올 수 없어 과거 감정 데이터를 불러올 수 없습니다');
        return;
    }

    // 필수 필드 유효성 검사 (더 엄격한 검사)
    const requiredFields = ['school', 'grade', 'class'];
    const missingFields = requiredFields.filter(field => !currentUser[field] || currentUser[field] === undefined || currentUser[field] === null || currentUser[field] === '');
    
    if (missingFields.length > 0 || currentUser.number === undefined || currentUser.number === null) {
        console.warn('⚠️ 사용자 정보가 불완전하여 과거 감정 데이터를 불러올 수 없습니다:', {
            사용자정보: currentUser,
            누락된필드: missingFields,
            번호상태: currentUser.number
        });
        return;
    }

    // 추가 타입 검사
    if (typeof currentUser.school !== 'string' || 
        typeof currentUser.grade !== 'string' || 
        typeof currentUser.class !== 'string' ||
        (typeof currentUser.number !== 'number' && typeof currentUser.number !== 'string')) {
        console.warn('⚠️ 사용자 정보의 데이터 타입이 올바르지 않습니다:', {
            school: typeof currentUser.school,
            grade: typeof currentUser.grade,
            class: typeof currentUser.class,
            number: typeof currentUser.number,
            값들: {
                school: currentUser.school,
                grade: currentUser.grade,
                class: currentUser.class,
                number: currentUser.number
            }
        });
        return;
    }

    try {
        // 최근 30일 감정 데이터 가져오기
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);

        const startDateStr = formatDateFromDateObject(startDate);
        const endDateStr = formatDateFromDateObject(endDate);

        EmotionState.currentEmotionRecords = [];
        let records = [];
        if (window.MaumData && typeof window.MaumData.fetchStudentEmotionRecords === 'function') {
            records = await window.MaumData.fetchStudentEmotionRecords({
                school: currentUser.school,
                grade: currentUser.grade,
                class: currentUser.class,
                number: currentUser.number
            }, {
                db: window.db,
                collection: window.collection,
                query: window.query,
                where: window.where,
                getDocs: window.getDocs
            });
        } else {
            const emotionsRef = window.collection(window.db, "emotions");
            // 날짜 조건을 제외하고 쿼리 작성
            const q = window.query(
                emotionsRef,
                window.where("school", "==", currentUser.school),
                window.where("grade", "==", currentUser.grade),
                window.where("class", "==", currentUser.class),
                window.where("studentNumber", "==", currentUser.number)
            );

            const querySnapshot = await window.getDocs(q);
            querySnapshot.forEach(doc => records.push(doc.data()));
        }

        // 클라이언트 측에서 날짜 필터링
        records.forEach(data => {
            if (data.date >= startDateStr && data.date <= endDateStr) {
                EmotionState.currentEmotionRecords.push(data);
            }
        });

    } catch (error) {
        console.error('❌ 원본 타입 쿼리 오류:', error);
        console.error('사용자 정보:', {
            school: currentUser.school,
            grade: currentUser.grade,
            class: currentUser.class,
            number: currentUser.number
        });
    }
}

// 개선된 날짜 관련 함수들 - 동일한 Date 객체 사용
function formatDateFromDateObject(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateTimeFromDateObject(dateObj) {
    // 한국 시간대(KST) 기준으로 ISO 문자열 생성
    // UTC 오프셋을 고려하여 로컬 시간 기준 ISO 형식 생성
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const seconds = String(dateObj.getSeconds()).padStart(2, '0');
    
    // 로컬 시간 기준 ISO 형식 문자열 (한국 시간대 명시)
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+09:00`;
}




// 현재 학생의 학년에 맞는 감정 목록 가져오기
function getEmotionsForGrade(grade) {
    console.log('🔍 getEmotionsForGrade 호출 - 입력 학년:', grade, '타입:', typeof grade);
    console.log('🔍 전체 감정 목록:', emotions.map(e => `${e.name}(${e.grades.join(',')})`));
    
    const filteredEmotions = emotions.filter(emotion => emotion.grades.includes(grade));
    console.log('🔍 필터링된 감정:', filteredEmotions.map(e => e.name));
    
    return filteredEmotions;
}

// 감정 버튼 생성 - 학년별 그리드 형태로 (3-4학년: 3×3, 5-6학년: 4×3)
async function createEmotionButtons() {
    try {
        const emotionButtonsContainer = document.getElementById('emotion-buttons');
        if (!emotionButtonsContainer) {
            console.warn("⚠️ emotion-buttons 컨테이너를 찾을 수 없습니다.");
            return;
        }

        console.log("🔧 감정 버튼 생성 시작");

        // 기존 내용 완전히 초기화하고 로딩 상태 표시
        // ⚠️ React(mountEmotionGrid)가 이미 이 컨테이너를 소유 중이면 innerHTML을 직접 비우지 않는다 —
        // createEmotionButtons()가 페이지 로드 시(initEmotionModule)와 모듈 열 때(initEmotionView)
        // 두 번 호출되는데, 두 번째 호출에서 직접 innerHTML을 지우면 React가 모르는 사이 DOM이
        // 사라져 그 다음 mountEmotionGrid()의 재조정이 반영되지 않고 로딩 placeholder에 멈추는
        // 버그가 있었음(라이브 테스트로 발견). React가 있으면 비우지 않고 아래 mountEmotionGrid
        // 재호출의 재조정에 맡긴다.
        if (typeof window.mountEmotionGrid !== 'function') {
            emotionButtonsContainer.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: 20px;
                    color: #666;
                    font-size: 1rem;
                ">
                    <div style="font-size: 1.5rem; margin-bottom: 10px;">🧭</div>
                    <div>${t ? t('emotion.ui.loading') : '감정 목록을 불러오는 중...'}</div>
                </div>
            `;
        }
        emotionButtonsContainer.className = 'emotion-grid'; // 기본 클래스만 유지

        // 현재 학생의 학년 정보 가져오기 (즉시 사용 가능한 정보 우선 사용)
        let currentUser = null;
        
        // 먼저 즉시 사용 가능한 정보 확인
        if (window.AppState && window.AppState.currentUser) {
            currentUser = window.AppState.currentUser;
        } else {
            // localStorage에서 정보 가져오기
            try {
                const savedUserData = localStorage.getItem('currentUser');
                if (savedUserData) {
                    currentUser = JSON.parse(savedUserData);
                }
            } catch (error) {
                console.error('localStorage에서 사용자 정보 가져오기 오류:', error);
            }
        }
        
        // 사용자 정보가 있으면 즉시 버튼 생성, 없으면 비동기로 가져오기
        if (!currentUser) {
            currentUser = await getCurrentUserInfo();
        }
        
        // 사용자 정보가 없는 경우 에러 방지
        if (!currentUser) {
            console.warn('⚠️ 사용자 정보를 찾을 수 없습니다. 감정 버튼 생성을 중단합니다.');
            
            // 기본 메시지 표시
            emotionButtonsContainer.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: 40px 20px;
                    color: #666;
                    font-size: 1.1rem;
                ">
                    <div style="font-size: 2rem; margin-bottom: 10px;">⚠️</div>
                    <div>사용자 정보를 불러오는 중입니다...</div>
                    <div style="font-size: 0.9rem; margin-top: 10px; color: #999;">
                        잠시 후 다시 시도해주세요.
                    </div>
                </div>
            `;
            return;
        }

        // 학년 정보 검증
        if (!currentUser.grade || isNaN(parseInt(currentUser.grade))) {
            console.error('❌ 학년 정보가 올바르지 않습니다:', currentUser.grade);
            emotionButtonsContainer.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: 40px 20px;
                    color: #d32f2f;
                    font-size: 1.1rem;
                ">
                    <div style="font-size: 2rem; margin-bottom: 10px;">❌</div>
                    <div>학년 정보에 오류가 있습니다.</div>
                    <div style="font-size: 0.9rem; margin-top: 10px; color: #999;">
                        관리자에게 문의하거나 다시 로그인해주세요.
                    </div>
                </div>
            `;
            return;
        }
    
    const studentGrade = parseInt(currentUser.grade) || 3; // 기본값 3학년
    
    console.log('🔍 감정 버튼 생성 - 현재 학생 정보:', currentUser);
    console.log('🔍 감정 버튼 생성 - 학년:', studentGrade, '타입:', typeof studentGrade);
    
    // 학급 감정 단계 기반 감정 목록. 미설정/모듈 미로딩 시 학년 게이팅으로 폴백 → 동작 보존.
    // 단계는 교사가 조절(classSettings). 기본값이 학년(3·4→9개, 5·6→12개)이라 미설정 학급은 기존과 동일.
    let gradeEmotions = null;
    let emotionLevel = null;
    const _md = window.MaumData;
    try {
        if (_md && typeof _md.emotionsForLevel === 'function' && typeof window.getClassEmotionLevel === 'function') {
            emotionLevel = await window.getClassEmotionLevel(currentUser.school, currentUser.grade, currentUser.class);
            gradeEmotions = _md.emotionsForLevel(emotionLevel).slice();
            // 무드미터식 정렬: 에너지 높은 것부터(위), 같은 에너지면 불쾌→유쾌(왼→오). 위치가 안정적이라 찾기 쉬움.
            gradeEmotions.sort((a, b) => (b.energy - a.energy) || (a.valence - b.valence));
        }
    } catch (e) {
        console.warn('학급 감정 단계 조회 실패 — 학년 기준으로 대체:', e);
    }
    if (!gradeEmotions) {
        gradeEmotions = getEmotionsForGrade(studentGrade); // 폴백(로컬 12, 학년 게이팅)
    }
    console.log(`🔍 감정 목록 (단계:${emotionLevel === null ? '학년폴백' : emotionLevel}, ${gradeEmotions.length}개):`, gradeEmotions.map(e => e.name));

    // 카드가 쓰는 감정 목록을 상태에 보관 → selectEmotion이 동일 소스에서 조회(전역 emotions와 불일치 방지)
    EmotionState.gradeEmotions = gradeEmotions;

    if (typeof window.mountEmotionGrid === 'function') {
        const reactCanUseFamilies = !!(_md && typeof _md.groupEmotionsByFamily === 'function'
            && typeof _md.emotionGridDensityTier === 'function'
            && gradeEmotions.every(e => e && e.family));
        const reactTier = reactCanUseFamilies ? _md.emotionGridDensityTier(gradeEmotions.length) : null;
        emotionButtonsContainer.className = reactCanUseFamilies
            ? `emotion-grid emotion-family-panels tier-${reactTier}`
            : `emotion-grid grade-${studentGrade >= 5 ? '56' : '34'}`;

        window.mountEmotionGrid(emotionButtonsContainer, {
            emotions: gradeEmotions,
            studentGrade,
            useFamilies: reactCanUseFamilies,
            getName: getTranslatedEmotionName,
            getDescription: getEmotionDescription,
            onSelect: (emotionName) => selectEmotion(emotionName)
        });

        EmotionState.isButtonsCreated = true;

        if (currentUser && !currentUser.isAdmin && !currentUser.isTeacher) {
            refreshStudentInfoInEmotion(currentUser).then(updatedUser => {
                if (updatedUser && updatedUser !== currentUser) {
                    console.log("🔄 백그라운드 사용자 정보 업데이트 완료");
                    if (updatedUser.grade !== currentUser.grade) {
                        console.log("🔄 학년 변경 감지, 감정 버튼 재생성");
                        createEmotionButtons();
                    }
                }
            }).catch(error => {
                console.warn("⚠️ 백그라운드 사용자 정보 업데이트 실패:", error);
            });
        }

        console.log("🎨 React 감정 그리드 생성 완료");
        return;
    }

    // 로딩 상태 제거하고 실제 버튼 생성 시작
    emotionButtonsContainer.innerHTML = '';

    // 감정 버튼 1개 생성(공용). zones/flat 두 경로가 같은 버튼을 만든다 — 선택 동작/마크업 불변.
    const makeEmotionButton = (emotion) => {
        const button = document.createElement('button');
        button.className = 'emotion-button';
        button.dataset.emotion = emotion.name;
        button.dataset.category = emotion.category;

        // CSS 변수로 색상 설정
        button.style.setProperty('--emotion-color', emotion.color);
        button.style.backgroundColor = emotion.color;
        button.style.border = `3px solid ${emotion.color}`;
        button.style.transition = 'all 0.3s ease';

        button.innerHTML = `
            <div class="emotion-icon">${emotion.icon}</div>
            <div class="emotion-name">${getTranslatedEmotionName(emotion.name)}</div>
            <div class="emotion-desc">
                ${getEmotionDescription(emotion.name)}
            </div>
        `;
        return button;
    };

    // 정상 경로: 감정 가족(기쁨/편안/슬픔/분노/걱정/그밖)으로 묶고 개수 대응 반응형. 데이터계층 미로딩이거나
    // family 누락 시 기존 flat + grade 클래스로 폴백(저위험·동작 보존).
    const canUseZones = !!(_md && typeof _md.groupEmotionsByFamily === 'function'
        && typeof _md.emotionGridDensityTier === 'function'
        && gradeEmotions.every(e => e && e.family));

    if (canUseZones) {
        const tier = _md.emotionGridDensityTier(gradeEmotions.length);
        emotionButtonsContainer.className = `emotion-grid emotion-family-panels tier-${tier}`;
        _md.groupEmotionsByFamily(gradeEmotions).forEach(group => {
            const panel = document.createElement('div');
            panel.className = 'emotion-family-panel';
            panel.dataset.family = group.family;
            panel.style.background = group.tint;
            const label = document.createElement('div');
            label.className = 'emotion-family-label';
            label.textContent = group.label;
            panel.appendChild(label);
            const cards = document.createElement('div');
            cards.className = 'emotion-family-cards';
            group.emotions.forEach(emotion => cards.appendChild(makeEmotionButton(emotion)));
            panel.appendChild(cards);
            emotionButtonsContainer.appendChild(panel);
        });
    } else {
        // 폴백: 기존 고정 열 그리드(.grade-34=3열 / .grade-56=4열).
        emotionButtonsContainer.className = `emotion-grid grade-${studentGrade >= 5 ? '56' : '34'}`;
        gradeEmotions.forEach(emotion => emotionButtonsContainer.appendChild(makeEmotionButton(emotion)));
    }

        console.log(`${studentGrade}학년용 감정 버튼 생성 완료:`, gradeEmotions.length + '개');
        
        // 버튼 생성 완료 상태 설정
        EmotionState.isButtonsCreated = true;
        
        // 생성된 감정 버튼들에 이벤트 리스너 재설정
        setupEmotionSelectionListeners();
        
        console.log("🔧 감정 버튼 생성 및 이벤트 설정 완료");
        
        // 백그라운드에서 사용자 정보 업데이트 (학생인 경우)
        if (currentUser && !currentUser.isAdmin && !currentUser.isTeacher) {
            refreshStudentInfoInEmotion(currentUser).then(updatedUser => {
                if (updatedUser && updatedUser !== currentUser) {
                    console.log("🔄 백그라운드 사용자 정보 업데이트 완료");
                    // 필요시 버튼 재생성 (학년이 변경된 경우)
                    if (updatedUser.grade !== currentUser.grade) {
                        console.log("🔄 학년 변경 감지, 감정 버튼 재생성");
                        createEmotionButtons();
                    }
                }
            }).catch(error => {
                console.warn("⚠️ 백그라운드 사용자 정보 업데이트 실패:", error);
            });
        }
        
    } catch (error) {
        console.error('❌ 감정 버튼 생성 중 오류 발생:', error);
        
        const emotionButtonsContainer = document.getElementById('emotion-buttons');
        if (emotionButtonsContainer) {
            emotionButtonsContainer.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: 40px 20px;
                    color: #d32f2f;
                    font-size: 1.1rem;
                ">
                    <div style="font-size: 2rem; margin-bottom: 10px;">❌</div>
                    <div>${t ? t('emotion.ui.error') : '감정 버튼 생성 중 오류가 발생했습니다.'}</div>
                    <div style="font-size: 0.9rem; margin-top: 10px; color: #999;">
                        페이지를 새로고침하거나 관리자에게 문의해주세요.
                    </div>
                </div>
            `;
        }
    }
}

// 이벤트 리스너 설정
function setupEmotionEventListeners() {
    // 강도 선택 페이지 초기화
    setupIntensitySelectionListeners();

    // 이유 입력 페이지 초기화
    setupReasonInputListeners();

    // 추천 및 활동 페이지 초기화
    setupRecommendationListeners();

    // 상담 옵션 페이지 초기화
    setupCounselingOptionListeners();

    // 뒤로가기 버튼 (취소 기능) - 깜빡임 방지를 위한 최적화된 처리
    const backButton = document.getElementById('emotion-back-btn');
    if (backButton) {
        backButton.addEventListener('click', function() {
            console.log("🔙 감정 기록 취소 - 돌아가기 버튼 클릭");
            
            // 중복 호출 방지 플래그 설정
            window.isScreenTransitioning = true;
            
            // 감정 상태 초기화 (취소되었으므로)
            resetEmotionState();
            
            // 부드러운 화면 전환을 위해 즉시 화면만 변경
            const allScreens = document.querySelectorAll('.screen, .module-screen');
            allScreens.forEach(screen => {
                screen.classList.add('hidden');
                screen.style.display = 'none';
            });

            const dashboardScreen = document.getElementById('student-dashboard');
            if (dashboardScreen) {
                dashboardScreen.classList.remove('hidden');
                dashboardScreen.style.display = 'block';
            }

            // AppState 업데이트
            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-dashboard';
            
            // 스크롤 위치 초기화
            window.scrollTo({ top: 0, behavior: 'auto' });
            
            // 태블릿 최적화 클래스 추가
            document.body.classList.add('student-dashboard-active');
            
            console.log("🔙 감정 모듈에서 학생 대시보드로 화면 전환 완료");
            
            // 화면 전환 완료 후 플래그 해제
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        });
    }
}

// 감정 선택 페이지 이벤트 리스너
function setupEmotionSelectionListeners() {
    console.log("🔧 감정 선택 이벤트 리스너 설정 시작");
    
    // 기존 이벤트 리스너 제거 방지를 위해 새로 생성된 버튼에만 적용
    const emotionButtons = document.querySelectorAll('#emotion-buttons .emotion-button');
    console.log(`🔧 발견된 감정 버튼 수: ${emotionButtons.length}개`);
    
    emotionButtons.forEach((button, index) => {
        // 이미 이벤트가 등록된 버튼인지 확인
        if (button.dataset.hasListeners === 'true') {
            console.log(`🔧 버튼 ${index + 1}: 이미 이벤트 리스너가 등록됨`);
            return;
        }

        // 클릭 이벤트
        button.addEventListener('click', function() {
            selectEmotion(this.dataset.emotion);
        });

        // 마우스 오버 효과
        button.addEventListener('mouseenter', function() {
            const emotion = this.dataset.emotion;
            const tooltip = document.getElementById('emotion-tooltip');
            if (tooltip) {
                const emotionData = emotions.find(e => e.name === emotion);
                tooltip.textContent = getEmotionDescription(emotion);
                tooltip.style.display = 'block';
                tooltip.style.top = `${this.offsetTop + this.offsetHeight}px`;
                tooltip.style.left = `${this.offsetLeft + this.offsetWidth / 2}px`;
            }
        });

        button.addEventListener('mouseleave', function() {
            const tooltip = document.getElementById('emotion-tooltip');
            if (tooltip) {
                tooltip.style.display = 'none';
            }
        });

        // 이벤트 리스너 등록 완료 표시
        button.dataset.hasListeners = 'true';
        console.log(`🔧 버튼 ${index + 1} (${button.dataset.emotion}): 이벤트 리스너 등록 완료`);
    });
    
    console.log("🔧 감정 선택 이벤트 리스너 설정 완료");
}

// 감정 설명 텍스트 가져오기 - 번역 지원
function getEmotionDescription(emotionName) {
    // 1. 현재 언어가 한국어인 경우 한국어 설명 반환
    if (!window.I18n || window.I18n.getCurrentLanguage() === 'ko') {
        const descriptions = {
            "행복해": "기분이 좋고 즐거워요",
            "편안해": "마음이 차분하고 여유로워요",
            "기대돼": "설레고 신나요",
            "뿌듯해": "내가 해낸 일이 멋져요",
            "지루해": "재미없고 시간이 안 가요",
            "궁금해": "알고 싶고 호기심이 생겼어요",
            "피곤해": "힘이 없고 쉬고 싶어요",
            "고민돼": "뭘 선택할지 모르겠어요",
            "슬퍼": "마음이 아프고 울고 싶어요",
            "화가 나": "속이 부글부글 끓어요",
            "걱정돼": "불안하고 마음이 조마조마해요",
            "외로워": "혼자 있는 것 같아서 쓸쓸해요"
        };
        if (descriptions[emotionName]) return descriptions[emotionName];
        // 확장 감정(카탈로그)은 학습 콘텐츠의 뜻을 짧은 설명으로 사용
        if (window.MaumData && typeof window.MaumData.getEmotionContent === 'function') {
            const c = window.MaumData.getEmotionContent(emotionName);
            if (c && c.meaning) return c.meaning;
        }
        return emotionName;
    }
    
    // 2. 번역된 설명 시도
    if (typeof t === 'function') {
        const translatedDesc = t(`emotion.emotionDescriptions.${emotionName}`);
        if (translatedDesc && translatedDesc !== `emotion.emotionDescriptions.${emotionName}`) {
            return translatedDesc;
        }
    }
    
    // 3. 폴백용 한국어 설명
    const descriptions = {
        "행복해": "기분이 좋고 즐거워요",
        "편안해": "마음이 차분하고 여유로워요",
        "기대돼": "설레고 신나요",
        "뿌듯해": "내가 해낸 일이 멋져요",
        "지루해": "재미없고 시간이 안 가요",
        "궁금해": "알고 싶고 호기심이 생겼어요",
        "피곤해": "힘이 없고 쉬고 싶어요",
        "고민돼": "뭘 선택할지 모르겠어요",
        "슬퍼": "마음이 아프고 울고 싶어요",
        "화가 나": "속이 부글부글 끓어요",
        "걱정돼": "불안하고 마음이 조마조마해요",
        "외로워": "혼자 있는 것 같아서 쓸쓸해요"
    };

    return descriptions[emotionName] || emotionName;
}

// 감정 이름 번역 함수 - 개선된 버전
function getTranslatedEmotionName(emotionName) {
    // 1. 현재 언어가 한국어인 경우 원본 반환
    if (!window.I18n || window.I18n.getCurrentLanguage() === 'ko') {
        return emotionName;
    }
    
    // 2. 다국어 시스템이 있는 경우 번역 시도
    if (typeof window.translateEmotion === 'function') {
        const translated = window.translateEmotion(emotionName);
        // 번역이 성공했고 키값이 아닌 경우 반환
        if (translated && translated !== emotionName && !translated.startsWith('emotion.emotions.')) {
            return translated;
        }
    }
    
    // 3. t 함수로 번역 시도
    if (typeof t === 'function') {
        const translated = t(`emotion.emotions.${emotionName}`);
        // 번역이 성공했고 키값이 아닌 경우 반환
        if (translated && translated !== `emotion.emotions.${emotionName}`) {
            return translated;
        }
    }
    
    // 4. 모든 번역이 실패한 경우 원본 한국어 반환
    return emotionName;
}

// 공통 이유 번역 함수
function getTranslatedCommonReason(reason) {
    // 1. 현재 언어가 한국어인 경우 원본 반환
    if (!window.I18n || window.I18n.getCurrentLanguage() === 'ko') {
        return reason;
    }
    
    // 2. t 함수로 번역 시도
    if (typeof t === 'function') {
        const translated = t(`emotion.commonReasons.${reason}`);
        // 번역이 성공했고 키값이 아닌 경우 반환
        if (translated && translated !== `emotion.commonReasons.${reason}`) {
            return translated;
        }
    }
    
    // 3. 모든 번역이 실패한 경우 원본 한국어 반환
    return reason;
}

// 강도 선택 페이지 이벤트 리스너
function setupIntensitySelectionListeners() {
    if (window.MaumData && typeof window.MaumData.bindIntensityControls === 'function') {
        const bound = window.MaumData.bindIntensityControls({
            documentRef: document,
            onChange: function(value) {
                updateIntensityUI(value);
                selectIntensity(value);
            }
        });
        if (bound.sliderBound || bound.numberCount > 0) {
            console.log('React bridge intensity listeners ready:', bound);
            return;
        }
    }
    console.log('🔧 강도 선택 이벤트 리스너 설정 시작');
    
    // 강도 슬라이더
    const intensitySlider = document.getElementById('intensity-slider');
    const intensityNumbers = document.querySelectorAll('.intensity-number');

    if (intensitySlider) {
        // 기존 이벤트 리스너 제거 (중복 방지)
        const newSlider = intensitySlider.cloneNode(true);
        intensitySlider.parentNode.replaceChild(newSlider, intensitySlider);
        
        newSlider.addEventListener('input', function() {
            const value = this.value;
            console.log('슬라이더 값 변경:', value);
            updateIntensityUI(value);
            selectIntensity(value);
        });
        
        console.log('슬라이더 이벤트 리스너 설정 완료');
    }

    // 강도 숫자 클릭
    if (intensityNumbers && intensityNumbers.length > 0) {
        intensityNumbers.forEach(number => {
            // 기존 이벤트 리스너 제거
            const newNumber = number.cloneNode(true);
            number.parentNode.replaceChild(newNumber, number);
            
            newNumber.addEventListener('click', function() {
                const value = this.dataset.value;
                console.log('강도 숫자 클릭:', value);
                const slider = document.getElementById('intensity-slider');
                if (slider) slider.value = value;
                updateIntensityUI(value);
                selectIntensity(value);
            });
        });
        
        console.log('강도 숫자 버튼 이벤트 리스너 설정 완료:', intensityNumbers.length + '개');
    }
}

// 강도 UI 업데이트
function updateIntensityUI(value) {
    const intensityViewState = window.MaumData && typeof window.MaumData.getIntensityViewState === 'function'
        ? window.MaumData.getIntensityViewState(value, typeof t === 'function' ? t : null)
        : null;
    const normalizedIntensity = intensityViewState ? String(intensityViewState.value) : String(value);
    // 강도 숫자 버튼 업데이트
    const intensityNumbers = document.querySelectorAll('.intensity-number');
    intensityNumbers.forEach(number => {
        number.style.transition = 'all 0.3s ease'; // transition 효과 추가
        if (number.dataset.value === normalizedIntensity) {
            number.classList.add('active');
        } else {
            number.classList.remove('active');
        }
    });

    // 슬라이더 값 업데이트
    const slider = document.getElementById('intensity-slider');
    if (slider) {
        slider.value = normalizedIntensity;
    }

    // 강도 텍스트 업데이트
    const intensityText = document.getElementById('intensity-text');
    if (intensityText) {
        let intensityDescription = '';
        const intensityValue = intensityViewState ? intensityViewState.value : parseInt(value);
        if (intensityViewState) {
            intensityDescription = intensityViewState.label;
        } else if (typeof t === 'function') {
            intensityDescription = t(`emotion.intensityLevels.${intensityValue}`) || '보통';
        } else {
            switch(intensityValue) {
                case 1: intensityDescription = '아주 약함'; break;
                case 2: intensityDescription = '약함'; break;
                case 3: intensityDescription = '보통'; break;
                case 4: intensityDescription = '강함'; break;
                case 5: intensityDescription = '아주 강함'; break;
                default: intensityDescription = '보통';
            }
        }
        intensityText.textContent = intensityDescription;
    }

    // 강도에 따라 배경색 변환 (차가운→따뜻한 색상)
    var intensityBgColors = {
        '1': '#e3f2fd', // 연파랑 — 거의 없음
        '2': '#e8f5e9', // 연초록 — 약간
        '3': '#fff9c4', // 연노랑 — 보통
        '4': '#ffe0b2', // 연주황 — 많이
        '5': '#ffcdd2'  // 연빨강 — 아주 많이
    };
    var selectionEl = document.querySelector('.intensity-selection');
    if (selectionEl) {
        const bgColor = intensityViewState ? intensityViewState.backgroundColor : intensityBgColors[normalizedIntensity];
        if (bgColor) {
            selectionEl.style.backgroundColor = bgColor;
        }
    }

    // 상단 감정 아이콘 크기 업데이트 (미리보기 대신 상단 아이콘 크기 변경)
    updateEmotionIconSize(normalizedIntensity);
}

// 상단 감정 아이콘 크기 업데이트
function updateEmotionIconSize(value) {
    const emotionIcon = document.getElementById('selected-emotion-icon');
    if (emotionIcon && EmotionState.selectedEmotion) {
        const viewState = window.MaumData && typeof window.MaumData.getIntensityViewState === 'function'
            ? window.MaumData.getIntensityViewState(value)
            : null;
        const intensity = parseInt(value);
        // 아이콘 크기 조정 (1-5 강도에 따라 크기 변경)
        const iconSize = 2 + (intensity * 0.3); // 기본 2em에서 최대 3.5em까지 커짐
        emotionIcon.style.fontSize = `${viewState ? viewState.iconSizeEm : iconSize}em`;
        emotionIcon.style.transition = 'font-size 0.3s ease';
    }
}

// 이유 입력 페이지 이벤트 리스너
function setupReasonInputListeners() {
    if (window.MaumData && typeof window.MaumData.bindReasonControls === 'function') {
        const bound = window.MaumData.bindReasonControls({
            documentRef: document,
            minLength: EmotionState.minReasonLength,
            onSubmit: submitEmotion,
            onCommonReason: selectCommonReason,
            onInput: function(value) {
                EmotionState.emotionReason = value;
                EmotionState.isCustomReason = true;
            }
        });
        if (bound.inputBound || bound.commonReasonsBound || bound.submitBound) {
            console.log('React bridge reason listeners ready:', bound);
            return;
        }
    }
    // 감정 제출 버튼
    const submitButton = document.getElementById('submit-emotion');
    if (submitButton) {
        submitButton.addEventListener('click', submitEmotion);
    }

    // 공통 이유 버튼 컨테이너
    const commonReasonsContainer = document.getElementById('common-reasons');
    if (commonReasonsContainer) {
        // 동적으로 생성되는 요소이므로 이벤트 위임 사용
        commonReasonsContainer.addEventListener('click', function(e) {
            if (e.target.classList.contains('common-reason-btn')) {
                selectCommonReason(e.target.dataset.reason);
            }
        });
    }

    // 이유 입력 필드
    const reasonInput = document.getElementById('emotion-reason-input');
    if (reasonInput) {
        reasonInput.addEventListener('input', function() {
            EmotionState.emotionReason = this.value;
            EmotionState.isCustomReason = true;
            updateReasonCharCounter(this.value.length);
        });
    }
}

// 공통 이유 선택
function selectCommonReason(reason) {
    EmotionState.emotionReason = reason;
    EmotionState.isCustomReason = false;

    // 입력 필드에 선택한 이유 표시 (번역된 텍스트 사용)
    const reasonInput = document.getElementById('emotion-reason-input');
    if (reasonInput) {
        const translatedReason = getTranslatedCommonReason(reason);
        reasonInput.value = translatedReason;
        updateReasonCharCounter(translatedReason.length);
    }

    // 공통 이유 버튼 스타일 업데이트
    document.querySelectorAll('.common-reason-btn').forEach(btn => {
        btn.style.transition = 'all 0.3s ease'; // transition 효과 추가
        btn.classList.remove('selected');
        if (btn.dataset.reason === reason) {
            btn.classList.add('selected');
        }
    });
}

// 추천 및 활동 페이지 이벤트 리스너 - 수정됨
function setupRecommendationListeners() {
    if (window.MaumData && typeof window.MaumData.bindRecommendationActions === 'function') {
        const bound = window.MaumData.bindRecommendationActions({
            documentRef: document,
            onComplete: handleEmotionRecordComplete,
            onNeedHelp: function() {
                showEmotionContent('counseling-options');
            }
        });
        if (bound.completeBound || bound.needHelpBound) {
            console.log('React bridge recommendation listeners ready:', bound);
            return;
        }
    }
    // 기존 이벤트 리스너 제거 (중복 등록 방지)
    const tryRecommendationsBtn = document.getElementById('try-recommendations');
    const needMoreHelpBtn = document.getElementById('need-more-help');

    if (tryRecommendationsBtn) {
        // 기존 이벤트 리스너 제거하고 새 요소로 대체
        const newTryBtn = tryRecommendationsBtn.cloneNode(true);
        tryRecommendationsBtn.parentNode.replaceChild(newTryBtn, tryRecommendationsBtn);

        // 새 이벤트 리스너 한 번만 추가
        newTryBtn.addEventListener('click', function() {
            console.log("확인했어요 버튼 클릭됨");
            handleEmotionRecordComplete();
        });
    }

    if (needMoreHelpBtn) {
        // 이미 이벤트가 등록되어 있는지 확인
        if (!needMoreHelpBtn.hasAttribute('data-event-attached')) {
            needMoreHelpBtn.setAttribute('data-event-attached', 'true');

            needMoreHelpBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log("다른 도움이 필요해요 버튼 클릭됨");
                showEmotionContent('counseling-options');
            });
        }
    }
}

// 감정 기록 완료 처리 (개선된 버전)
function handleEmotionRecordComplete() {
    console.log("감정 기록 완료 처리 시작");

    // 저장된 감정 정보 사용 (submitEmotion에서 저장한 정보)
    const emotionInfo = EmotionState.lastEmotionInfo || {
        emotion: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.name : null,
        icon: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.icon : null,
        intensity: EmotionState.selectedIntensity || null,
        reason: EmotionState.emotionReason || '',
        timestamp: new Date().toISOString(),
        source: 'emotion-module-confirm'
    };

    console.log("✅ 사용할 감정 정보:", emotionInfo);

    // 오늘 감정 상태 업데이트
    EmotionState.todayEmotionStatus = {
        recorded: true,
        data: {
            emotion: emotionInfo.emotion,
            intensity: emotionInfo.intensity,
            reason: emotionInfo.reason
        }
    };

    // AppState 업데이트
    if (window.AppState) {
        window.AppState.previousScreen = window.AppState.currentScreen;
        window.AppState.currentScreen = 'student-dashboard';
        window.AppState.currentModule = null;
    }

    // 감정 데이터 업데이트 이벤트 발송
    console.log("감정 기록 완료 - 대시보드 업데이트 이벤트 발송");
    const updateEvent = new CustomEvent('emotionDataUpdated', {
        detail: emotionInfo,
        bubbles: true
    });
    document.dispatchEvent(updateEvent);

    // 세션 스토리지에 업데이트 플래그 설정
    sessionStorage.setItem('emotionJustRecorded', 'true');
    sessionStorage.setItem('emotionUpdateTime', Date.now().toString());
    sessionStorage.setItem('lastEmotionInfo', JSON.stringify(emotionInfo));

    // 대시보드 감정 표시 즉시 새로고침
    console.log("대시보드 감정 표시 즉시 새로고침 시작");
    setTimeout(async () => {
        try {
            // EmotionState 캐시 초기화
            EmotionState.todayEmotionStatus = null;
            
            // 대시보드 감정 표시 새로고침
            if (typeof window.displayDashboardEmotionStatus === 'function') {
                await window.displayDashboardEmotionStatus();
                console.log("대시보드 감정 표시 새로고침 완료");
            }
        } catch (error) {
            console.error("대시보드 감정 표시 새로고침 오류:", error);
        }
    }, 500); // 500ms 후 실행하여 데이터베이스 저장 완료 후 새로고침
    
    // 깜빡임 방지를 위한 직접 화면 전환
    console.log("🔄 감정나침반 완료 - 대시보드로 직접 전환");
    
    // 중복 호출 방지 플래그 설정
    window.isScreenTransitioning = true;
    
    // 모든 화면 숨기기
    const allScreens = document.querySelectorAll('.screen, .module-screen');
    allScreens.forEach(screen => {
        screen.classList.add('hidden');
        screen.style.display = 'none';
    });

    // 학생 대시보드 화면 표시
    const dashboardScreen = document.getElementById('student-dashboard');
    if (dashboardScreen) {
        dashboardScreen.classList.remove('hidden');
        dashboardScreen.style.display = 'block';
    }
    
    // 스크롤 위치 초기화
    window.scrollTo({ top: 0, behavior: 'auto' });
    
    // 태블릿 최적화 클래스 추가
    document.body.classList.add('student-dashboard-active');

    // 화면 전환 완료 후 플래그 해제 및 대시보드 업데이트
    setTimeout(() => {
        window.isScreenTransitioning = false;
        
        try {
            // 감정 정보 표시 업데이트
            updateStudentDashboardEmotionDisplay(emotionInfo);

            console.log("🔄 감정나침반 완료 - 대시보드 감정 표시 업데이트 완료");
        } catch (err) {
            console.error("대시보드 감정 표시 업데이트 중 오류:", err);
        }
    }, 100);
}

// 대시보드에 감정 정보 직접 표시 (개선된 버전) - 깜빡임 방지
function updateStudentDashboardEmotionDisplay(emotionInfo) {
    if (!emotionInfo || !emotionInfo.emotion) return;

    console.log("대시보드 감정 정보 표시:", emotionInfo);

    // 기존 정보 박스 제거 (위쪽 큰 알림 제거)
    const existingInfoBox = document.querySelector('.dashboard-info-box');
    if (existingInfoBox) {
        existingInfoBox.remove();
        console.log("위쪽 큰 감정 기록 알림을 제거했습니다");
    }

    // 아래쪽 감정 기록 부분만 업데이트하도록 함
    console.log("아래쪽 감정 기록 부분 업데이트 완료");
}

// 대시보드 정보 박스 스타일 (개선된 버전) - 중복 호출 방지
function addDashboardInfoBoxStyles() {
    // 이미 스타일이 추가되었는지 확인
    let styleElement = document.getElementById('dashboard-info-box-styles');
    if (styleElement) {
        console.log('대시보드 스타일이 이미 존재합니다. 중복 추가를 방지합니다.');
        return; // 이미 있으면 중복 추가하지 않음
    }
    
    styleElement = document.createElement('style');
    styleElement.id = 'dashboard-info-box-styles';
    document.head.appendChild(styleElement);
    console.log('대시보드 정보 박스 스타일이 추가되었습니다.');

    styleElement.textContent = `
        .dashboard-info-box {
            margin: 20px;
            padding: 0;
        }

        .dashboard-info-content {
            display: flex;
            align-items: center;
            border-radius: 15px;
            padding: 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        /* 기본 기록 완료 상태 */
        .dashboard-info-content.recorded {
            background: linear-gradient(135deg, #e8f5e8 0%, #f0f8f0 100%) !important;
            border: 2px solid #4CAF50 !important;
            box-shadow: 0 4px 12px rgba(76, 175, 80, 0.2) !important;
        }

        .dashboard-info-content.recorded .info-text p {
            color: #2E7D32 !important;
        }

        .dashboard-info-content.recorded .info-detail {
            color: #388E3C !important;
        }

        /* 부정 감정 스타일 (더 높은 우선순위) */
        .dashboard-info-content.recorded.negative {
            background: linear-gradient(135deg, #ffebee 0%, #fce4ec 100%) !important;
            border: 2px solid #f44336 !important;
            box-shadow: 0 4px 12px rgba(244, 67, 54, 0.2) !important;
        }

        .dashboard-info-content.recorded.negative .info-text p {
            color: #c62828 !important;
        }

        .dashboard-info-content.recorded.negative .info-detail {
            color: #d32f2f !important;
        }

        /* 중립 감정 스타일 (더 높은 우선순위) */
        .dashboard-info-content.recorded.neutral {
            background: linear-gradient(135deg, #e3f2fd 0%, #f1f8fe 100%) !important;
            border: 2px solid #2196f3 !important;
            box-shadow: 0 4px 12px rgba(33, 150, 243, 0.2) !important;
        }

        .dashboard-info-content.recorded.neutral .info-text p {
            color: #1565c0 !important;
        }

        .dashboard-info-content.recorded.neutral .info-detail {
            color: #1976d2 !important;
        }

        /* 미기록 상태 */
        .dashboard-info-content.not-recorded {
            background: linear-gradient(135deg, #fff3e0 0%, #fef8f0 100%);
            border: 2px solid #FF9800;
            box-shadow: 0 4px 12px rgba(255, 152, 0, 0.2);
        }

        .dashboard-info-content.not-recorded .info-text p {
            color: #E65100;
        }

        .dashboard-info-content.not-recorded .info-detail {
            color: #F57C00;
        }

        .info-icon {
            font-size: 3rem;
            margin-right: 20px;
            min-width: 70px;
            text-align: center;
        }

        .info-text p {
            margin: 5px 0;
            line-height: 1.5;
        }

        .info-text .info-detail {
            font-size: 0.9rem;
            font-style: italic;
        }


    `;
}


// 상담 옵션 페이지 이벤트 리스너
function setupCounselingOptionListeners() {
    if (window.MaumData && typeof window.MaumData.bindCounselingActions === 'function') {
        const bound = window.MaumData.bindCounselingActions({
            documentRef: document,
            onTeacher: function() {
                updateCounselingTopicsUI();
                const counselingTopics = document.getElementById('counseling-topics');
                if (counselingTopics) {
                    counselingTopics.classList.remove('hidden');
                }
            },
            onAi: showAIChatModal,
            onBoard: function() {
                window.openModule('worry');
            },
            onMeal: openMealCheckScreen
        });
        if (bound.teacherBound || bound.aiBound || bound.boardBound || bound.mealBound) {
            console.log('React bridge counseling listeners ready:', bound);
            return;
        }
    }
    // 상담 옵션 버튼들
    const teacherCounselingBtn = document.getElementById('teacher-counseling');
    const aiCounselingBtn = document.getElementById('ai-counseling');
    const gotoBoardBtn = document.getElementById('goto-board');

    if (teacherCounselingBtn) {
        teacherCounselingBtn.addEventListener('click', function() {
            // 상담 주제 선택 UI 표시 및 업데이트
            updateCounselingTopicsUI();
            const counselingTopics = document.getElementById('counseling-topics');
            if (counselingTopics) {
                counselingTopics.classList.remove('hidden');
            }
        });
    }

    if (aiCounselingBtn) {
        aiCounselingBtn.addEventListener('click', function() {
            // AI 상담 챗봇 모달 표시
            showAIChatModal();
        });
    }

    if (gotoBoardBtn) {
        gotoBoardBtn.addEventListener('click', function() {
            // 고민 게시판으로 이동
            window.openModule('worry');
        });
    }

    const checkMealBtn = document.getElementById('check-meal');
    if (checkMealBtn) {
        checkMealBtn.addEventListener('click', function() {
            openMealCheckScreen();
        });
    }
}

// 상담 주제 UI 업데이트 함수
function updateCounselingTopicsUI() {
    const counselingTopics = document.getElementById('counseling-topics');
    if (!counselingTopics) return;

    // 기존 HTML 요소를 활용하여 이벤트 리스너만 추가
    // 상담 주제 버튼 이벤트 리스너 추가
    counselingTopics.querySelectorAll('.topic-btn').forEach(btn => {
        // 기존 이벤트 리스너 제거 (중복 방지)
        btn.replaceWith(btn.cloneNode(true));
    });

    // 새로 복제된 버튼들에 이벤트 리스너 추가
    counselingTopics.querySelectorAll('.topic-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // 다른 버튼들의 선택 상태 제거
            counselingTopics.querySelectorAll('.topic-btn').forEach(b => b.classList.remove('selected'));
            // 현재 버튼 선택 상태로 변경
            this.classList.add('selected');
            // 선택된 주제 저장
            EmotionState.counselingTopic = this.dataset.topic;
        });
    });

    // 상담 신청 버튼 이벤트 리스너 추가
    const submitBtn = counselingTopics.querySelector('#submit-counseling');
    if (submitBtn) {
        // 기존 이벤트 리스너 제거 (중복 방지)
        const newSubmitBtn = submitBtn.cloneNode(true);
        submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
        
        newSubmitBtn.addEventListener('click', function() {
            // 주제가 선택되었는지 확인
            if (!EmotionState.counselingTopic) {
                const t = window.I18n && typeof window.I18n.t === 'function' ? window.I18n.t.bind(window.I18n) : (key) => key;
                const alertMessage = typeof t === 'function' ? t('emotion.counseling.selectTopicFirst') : '상담 주제를 먼저 선택해주세요.';
                window.showAlert(alertMessage);
                return;
            }
            // 상담 요청
            requestTeacherCounseling();
        });
    }

    // 상담 주제 버튼 스타일 개선 (아이콘 제거된 버전)
    addCounselingTopicStyles();
}

// 상담 주제 버튼 스타일 추가
function addCounselingTopicStyles() {
    // 스타일 요소가 이미 있는지 확인
    let styleElement = document.getElementById('counseling-topic-styles');
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = 'counseling-topic-styles';
        document.head.appendChild(styleElement);
    }

    // 스타일 설정 (CSS 파일에서 대부분 처리하므로 최소한만 추가)
    styleElement.textContent = `
        .topic-btn.selected {
            background-color: #4DB6AC !important;
            border-color: #4DB6AC !important;
            color: white !important;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(77, 182, 172, 0.3) !important;
        }
    `;
}

// 🔄 최신 학생 정보 가져오기 함수 (학교명 변경 대응)
async function refreshStudentInfoInEmotion(userData) {
    if (!userData || userData.isAdmin || userData.isTeacher) {
        return userData; // 관리자나 교사는 업데이트 불필요
    }
    
    if (!userData.school || !userData.grade || !userData.class || !userData.number) {
        console.log('🔄 감정모듈: 학생 정보 업데이트 - 필요한 정보가 부족함');
        return userData;
    }
    
    try {
        console.log('🔄 감정모듈: 학생 최신 정보 조회 시작:', {
            school: userData.school,
            grade: userData.grade,
            class: userData.class,
            number: userData.number
        });
        
        const studentDeps = {
            db: window.db,
            collection: window.collection,
            query: window.query,
            where: window.where,
            getDocs: window.getDocs
        };
        let latestStudentData = null;
        let studentsRef = null;

        // 기존 사용자 정보로 학생 문서 찾기
        if (window.MaumData && typeof window.MaumData.fetchStudentByClassIdentity === 'function') {
            latestStudentData = await window.MaumData.fetchStudentByClassIdentity(userData, studentDeps);
        } else {
            studentsRef = window.collection(window.db, "students");
            const studentQuery = window.query(studentsRef,
                window.where("school", "==", userData.school),
                window.where("grade", "==", userData.grade),
                window.where("class", "==", userData.class),
                window.where("number", "==", userData.number)
            );
            const studentSnapshot = await window.getDocs(studentQuery);
            if (!studentSnapshot.empty) {
                latestStudentData = studentSnapshot.docs[0].data();
            }
        }
        
        if (latestStudentData) {
            console.log('🔄 감정모듈: 기존 정보로 학생 찾음:', latestStudentData);
            
            // 정보가 변경되었는지 확인
            const hasChanges = 
                userData.school !== latestStudentData.school ||
                userData.grade !== latestStudentData.grade ||
                userData.class !== latestStudentData.class ||
                userData.name !== latestStudentData.name;
            
            if (hasChanges) {
                console.log('🔄 감정모듈: 학생 정보 변경 감지됨, 업데이트 적용');
                
                // 업데이트된 사용자 정보 생성
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber
                };
                
                // 전역 상태 업데이트
                if (window.AppState) {
                    window.AppState.currentUser = updatedUserData;
                }
                
                // 로컬스토리지 업데이트
                localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
                
                console.log('🔄 감정모듈: 학생 정보 업데이트 완료:', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 감정모듈: 학생 정보 변경사항 없음');
                return userData;
            }
        } else {
            // 기존 정보로 찾을 수 없는 경우, 이름과 번호로 다시 검색
            console.log('🔄 감정모듈: 기존 정보로 학생을 찾을 수 없음, 이름으로 재검색');
            
            latestStudentData = null;
            if (window.MaumData && typeof window.MaumData.fetchStudentByNameNumber === 'function') {
                latestStudentData = await window.MaumData.fetchStudentByNameNumber(userData, studentDeps);
            } else {
                studentsRef = studentsRef || window.collection(window.db, "students");
                const nameQuery = window.query(studentsRef,
                    window.where("name", "==", userData.name),
                    window.where("number", "==", userData.number)
                );
                const nameSnapshot = await window.getDocs(nameQuery);
                if (!nameSnapshot.empty) {
                    latestStudentData = nameSnapshot.docs[0].data();
                }
            }
            
            if (latestStudentData) {
                console.log('🔄 감정모듈: 이름으로 학생 찾음 (학교/학급 변경됨):', latestStudentData);
                
                // 업데이트된 사용자 정보 생성
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber
                };
                
                // 전역 상태 업데이트
                if (window.AppState) {
                    window.AppState.currentUser = updatedUserData;
                }
                
                // 로컬스토리지 업데이트
                localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
                
                console.log('🔄 감정모듈: 학생 정보 업데이트 완료 (학교/학급 변경):', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 감정모듈: 학생 정보를 찾을 수 없음');
                return userData;
            }
        }
        
    } catch (error) {
        console.error('🔄 감정모듈: 학생 정보 업데이트 오류:', error);
        return userData;
    }
}

// 현재 사용자 정보 가져오기 (최신 정보 업데이트 포함)
async function getCurrentUserInfo() {
    let userData = null;
    
    // 먼저 window.AppState를 확인
    if (window.AppState && window.AppState.currentUser) {
        userData = window.AppState.currentUser;
    } else {
        // window.AppState가 없거나 currentUser가 없는 경우 localStorage 확인
        try {
            const savedUserData = localStorage.getItem('currentUser');
            if (savedUserData) {
                userData = JSON.parse(savedUserData);
            }
        } catch (error) {
            console.error('localStorage에서 사용자 정보 가져오기 오류:', error);
        }
    }
    
    // 🔄 학생인 경우 최신 정보 확인
    if (userData && !userData.isAdmin && !userData.isTeacher) {
        try {
            const updatedUserData = await refreshStudentInfoInEmotion(userData);
            return updatedUserData;
        } catch (error) {
            console.log('🔄 감정모듈: 사용자 정보 업데이트 건너뜀:', error);
            return userData;
        }
    }

    return userData;
}

// 감정 선택
function selectEmotion(emotionName) {
    try {
        console.log("🎯 감정 선택:", emotionName);
        
        // 카드는 EmotionState.gradeEmotions(MaumData 단계별 세트)로 렌더되므로 그 풀에서 먼저 찾고,
        // 없으면 전역 emotions(레거시 12개)로 폴백. 둘 다 없을 때만 오류.
        const pool = (EmotionState.gradeEmotions && EmotionState.gradeEmotions.length)
            ? EmotionState.gradeEmotions : emotions;
        let emotion = pool.find(e => e.name === emotionName);
        if (!emotion) emotion = emotions.find(e => e.name === emotionName);
        if (!emotion) {
            console.error("❌ 감정을 찾을 수 없습니다:", emotionName);
            if (typeof window.showAlert === 'function') {
                window.showAlert('선택한 감정을 찾을 수 없습니다. 다시 시도해주세요.');
            }
            return;
        }

        EmotionState.selectedEmotion = emotion;
        
        // 새로운 감정 선택 시 이유 초기화
        EmotionState.emotionReason = "";
        EmotionState.isCustomReason = true;

        // 선택한 감정 표시
        renderEmotionSelection('selected-emotion-icon', 'selected-emotion-text', emotion, {
            initialIconSize: '3em'
        });

        // 감정 선택 애니메이션 효과
        playEmotionSelectionEffect(emotion);

        // 강도 선택 화면으로 이동
        setTimeout(() => {
            try {
                // 강도 선택 화면 준비
                prepareIntensitySelection(emotion);
                showEmotionContent('emotion-intensity');
            } catch (error) {
                console.error("❌ 강도 선택 화면 준비 중 오류:", error);
                if (typeof window.showAlert === 'function') {
                    window.showAlert('화면 전환 중 오류가 발생했습니다. 다시 시도해주세요.');
                }
            }
        }, 500);
        
    } catch (error) {
        console.error("❌ 감정 선택 중 오류 발생:", error);
        if (typeof window.showAlert === 'function') {
            window.showAlert('감정 선택 중 오류가 발생했습니다. 다시 시도해주세요.');
        }
    }
}

// 감정 선택 효과 재생 - CSS 클래스 활용 버전
function playEmotionSelectionEffect(emotion) {
    // 선택 효과를 위한 임시 요소 생성
    const effectElement = document.createElement('div');
    effectElement.className = 'emotion-selection-effect';
    effectElement.style.backgroundColor = emotion.color + '33'; // 투명도 추가

    // 중앙에 큰 이모지 추가
    const emojiElement = document.createElement('div');
    emojiElement.className = 'emotion-emoji-center';
    emojiElement.textContent = emotion.icon;

    effectElement.appendChild(emojiElement);
    document.body.appendChild(effectElement);

    // 애니메이션 재생
    setTimeout(() => {
        effectElement.classList.add('active');
        emojiElement.classList.add('active');

        setTimeout(() => {
            emojiElement.classList.remove('active');
            effectElement.classList.remove('active');

            setTimeout(() => {
                document.body.removeChild(effectElement);
            }, 300);
        }, 700);
    }, 10);

    // 햅틱 피드백 (지원하는 기기에서)
    if (window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(100);
    }
}

// 강도 선택 화면 준비
function prepareIntensitySelection(emotion) {
    // 감정 아이콘 및 텍스트 업데이트
    updateEmotionDisplay('selected-emotion-icon', 'selected-emotion-text', emotion);

    // 슬라이더 값 초기화
    const slider = document.getElementById('intensity-slider');
    if (slider) {
        slider.value = 3; // 기본값 3
    }

    // 강도 숫자 버튼 초기화
    document.querySelectorAll('.intensity-number').forEach(num => {
        num.classList.remove('active');
        if (num.dataset.value === '3') {
            num.classList.add('active');
        }
    });

    // 감정 아이콘 크기 초기화
    const emotionIcon = document.getElementById('selected-emotion-icon');
    if (emotionIcon) {
        emotionIcon.style.fontSize = '3em'; // 기본 크기 설정
        emotionIcon.style.transition = 'all 0.3s ease'; // transition 효과 추가
    }

    // 강도 텍스트 초기화
    const intensityText = document.getElementById('intensity-text');
    if (intensityText) {
        intensityText.textContent = typeof t === 'function' ? t('emotion.intensityLevels.3') : '보통';
    }

    // 감정 강도 기본값 설정 (3으로)
    selectIntensity(3);
    updateEmotionIconSize(3);

    // 🔧 강도 선택 이벤트 리스너 재설정
    setupIntensitySelectionListeners();

    // 다음 버튼 추가
    const intensityContent = document.getElementById('emotion-intensity');
    if (intensityContent) {
        // 기존 다음 버튼이 있으면 제거
        const existingBtn = intensityContent.querySelector('#intensity-next-btn');
        if (existingBtn) {
            existingBtn.remove();
        }

        // 새 버튼 추가
        const nextBtn = document.createElement('button');
        nextBtn.id = 'intensity-next-btn';
        nextBtn.className = 'btn';
        nextBtn.setAttribute('data-i18n', 'common.next');
        nextBtn.textContent = typeof t === 'function' ? t('common.next') : '다음';
        nextBtn.addEventListener('click', function() {
            prepareReasonInput();
            showEmotionContent('emotion-reason');
        });

        intensityContent.appendChild(nextBtn);
    }

    // 하단의 미리보기 영역 숨기기
    const previewContainer = document.querySelector('.intensity-preview-container');
    if (previewContainer) {
        previewContainer.style.display = 'none';
    }

    // UI 개선: 강도 선택 레이아웃 개선
    const intensitySelection = document.querySelector('.intensity-selection');
    if (intensitySelection) {
        intensitySelection.style.maxWidth = '500px';
        intensitySelection.style.margin = '0 auto';
        intensitySelection.style.padding = '20px';
    }

    // UI 개선: 슬라이더 색상 변경
    if (slider) {
        const emotionColor = emotion.color;
        slider.style.accentColor = emotionColor;
        // 웹킷 브라우저 지원
        slider.style.webkitAppearance = 'none';
        slider.style.background = `linear-gradient(to right, #ccc 0%, ${emotionColor} 100%)`;
    }

    // 강도 설명 스타일 개선
    const intensityDescription = document.querySelector('.intensity-description');
    if (intensityDescription) {
        intensityDescription.style.marginTop = '30px';
        intensityDescription.style.fontWeight = 'bold';
        intensityDescription.style.textAlign = 'center';
        intensityDescription.style.backgroundColor = '#f5f5f5';
        intensityDescription.style.padding = '10px';
        intensityDescription.style.borderRadius = '10px';
    }

    // 강도 선택 화면의 번역 강제 적용
    forceTranslateIntensityScreen();
}

// 감정 모듈 전체 번역 적용
function applyEmotionModuleTranslations() {
    setTimeout(() => {
        try {
            console.log('🌐 감정 모듈 번역 적용 시작');
            
            // 폴백: 수동 번역 적용 (더 안정적)
            applyManualTranslations();
            
            // I18n 번역 시스템 사용 가능한 경우 추가 번역
            if (window.I18n && typeof window.I18n.translateElement === 'function') {
                const emotionModule = document.getElementById('emotion-module');
                if (emotionModule) {
                    window.I18n.translateElement(emotionModule);
                    console.log('✅ I18n 번역 시스템으로 추가 번역 완료');
                }
            }
            
        } catch (error) {
            console.error('❌ 감정 모듈 번역 오류:', error);
            // 오류 시에도 수동 번역은 시도
            applyManualTranslations();
        }
    }, 50);
}

// 수동 번역 적용
function applyManualTranslations() {
    try {
        console.log('🔧 수동 번역 적용 시작');
        
        // 감정 선택 제목
        const emotionSelectionTitle = document.querySelector('#emotion-selection h2[data-i18n="emotion.selectEmotion"]');
        if (emotionSelectionTitle) {
            const text = typeof t === 'function' ? t('emotion.selectEmotion') : '오늘의 대표적인 기분을 선택해주세요';
            emotionSelectionTitle.textContent = text;
        }

        // 감정 강도 선택 제목
        const intensityTitle = document.querySelector('#emotion-intensity h2');
        if (intensityTitle) {
            let text = '선택한 감정의 강도를 선택하세요'; // 기본 한국어
            
            if (typeof t === 'function') {
                const translatedText = t('emotion.selectIntensity');
                // 번역이 제대로 되었는지 확인
                if (translatedText && translatedText !== 'emotion.selectIntensity') {
                    text = translatedText;
                }
            }
            
            intensityTitle.textContent = text;
        }

        // 이유 입력 제목
        const reasonTitle = document.querySelector('#emotion-reason h2[data-i18n="emotion.reason"]');
        if (reasonTitle) {
            const text = typeof t === 'function' ? t('emotion.reason') : '왜 그런 기분이 드는지 적어보세요';
            reasonTitle.textContent = text;
        }

        console.log('✅ 수동 번역 적용 완료');
    } catch (error) {
        console.error('❌ 수동 번역 적용 오류:', error);
    }
}

// 강도 선택 화면 번역 강제 적용
function forceTranslateIntensityScreen() {
    setTimeout(() => {
        try {
            console.log('🌐 강도 선택 화면 번역 강제 적용 시작');
            
            // 제목 번역 - 더 강력한 방법
            const intensityTitle = document.querySelector('#emotion-intensity h2');
            if (intensityTitle) {
                // 현재 언어 확인
                const currentLang = window.I18n?.currentLanguage || 'ko';
                console.log('🔍 현재 언어:', currentLang);
                
                let titleText = '선택한 감정의 강도를 선택하세요'; // 기본 한국어
                
                // 언어별 직접 설정
                switch(currentLang) {
                    case 'en':
                        titleText = 'Select the intensity of your chosen emotion';
                        break;
                    case 'th':
                        titleText = 'เลือกความรุนแรงของอารมณ์ที่คุณเลือก';
                        break;
                    default:
                        titleText = '선택한 감정의 강도를 선택하세요';
                }
                
                // 번역 함수로도 시도해보되, 키가 반환되면 무시
                if (typeof t === 'function') {
                    const translatedText = t('emotion.selectIntensity');
                    console.log('🔍 번역 함수 결과:', translatedText);
                    
                    if (translatedText && 
                        translatedText !== 'emotion.selectIntensity' && 
                        translatedText.length > 10) { // 적절한 길이의 텍스트인지 확인
                        titleText = translatedText;
                        console.log('✅ 번역 함수 결과 사용');
                    } else {
                        console.warn('⚠️ 번역 함수 결과 무시, 직접 설정 사용');
                    }
                }
                
                intensityTitle.textContent = titleText;
                console.log('📝 최종 제목 설정:', titleText);
            }

            // 강도 레이블 번역
            const weakLabel = document.querySelector('.intensity-label[data-i18n="emotion.intensityLabels.weak"]');
            if (weakLabel) {
                const weakText = typeof t === 'function' ? t('emotion.intensityLabels.weak') : '약함';
                weakLabel.textContent = weakText;
            }

            const strongLabel = document.querySelector('.intensity-label[data-i18n="emotion.intensityLabels.strong"]');
            if (strongLabel) {
                const strongText = typeof t === 'function' ? t('emotion.intensityLabels.strong') : '강함';
                strongLabel.textContent = strongText;
            }

            // 강도 텍스트 번역
            const intensityTextSpan = document.querySelector('.intensity-description span[data-i18n="emotion.intensity"]');
            if (intensityTextSpan) {
                const intensityText = typeof t === 'function' ? t('emotion.intensity') : '강도';
                intensityTextSpan.textContent = intensityText;
            }

            // 다음 버튼 번역
            const nextBtn = document.querySelector('#intensity-next-btn[data-i18n="common.next"]');
            if (nextBtn) {
                const nextText = typeof t === 'function' ? t('common.next') : '다음';
                nextBtn.textContent = nextText;
            }

            // I18n 번역 시스템 사용 가능한 경우 추가 번역 적용
            if (window.I18n && typeof window.I18n.translateElement === 'function') {
                const intensityContainer = document.getElementById('emotion-intensity');
                if (intensityContainer) {
                    window.I18n.translateElement(intensityContainer);
                }
            }

            console.log('✅ 강도 선택 화면 번역 완료');
        } catch (error) {
            console.error('❌ 강도 선택 화면 번역 오류:', error);
        }
    }, 100);
}

function renderEmotionSelection(iconId, textId, emotion, options = {}) {
    if (window.MaumData && typeof window.MaumData.renderSelectedEmotion === 'function') {
        return window.MaumData.renderSelectedEmotion({
            documentRef: document,
            emotion,
            iconId,
            textId,
            translateEmotion: getTranslatedEmotionName,
            includeIntensity: options.includeIntensity,
            intensity: options.intensity,
            intensityLabel: options.intensityLabel || '강도',
            initialIconSize: options.initialIconSize
        });
    }

    const iconElement = document.getElementById(iconId);
    const textElement = document.getElementById(textId);

    if (iconElement) {
        iconElement.textContent = emotion.icon;
        if (options.initialIconSize) {
            iconElement.style.fontSize = options.initialIconSize;
        }
    }
    if (textElement) {
        const translatedName = getTranslatedEmotionName(emotion.name);
        textElement.textContent = options.includeIntensity
            ? `${translatedName} (${options.intensityLabel || '강도'}: ${options.intensity || 3})`
            : translatedName;
    }

    return Boolean(iconElement || textElement);
}

// 감정 표시 업데이트 (공통 함수)
function updateEmotionDisplay(iconId, textId, emotion) {
    renderEmotionSelection(iconId, textId, emotion);
}

// 강도 선택
function selectIntensity(intensity) {
    EmotionState.selectedIntensity = intensity;
}

// 담임 설정에서 감정 이유 최소 글자 수 불러오기
async function loadTeacherMinReasonLength() {
    try {
        const currentUser = window.AppState && window.AppState.currentUser;
        if (!currentUser || !currentUser.school || !currentUser.grade || !currentUser.class) return;
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) return;

        if (window.MaumData && typeof window.MaumData.fetchTeacherMinReasonLength === 'function') {
            const minReasonLength = await window.MaumData.fetchTeacherMinReasonLength(currentUser, {
                db: window.db,
                collection: window.collection,
                query: window.query,
                where: window.where,
                getDocs: window.getDocs
            });
            EmotionState.minReasonLength = minReasonLength || 30;
        } else {
            const teachersRef = window.collection(window.db, 'teachers');
            const q = window.query(teachersRef,
                window.where('school', '==', currentUser.school),
                window.where('grade', '==', String(currentUser.grade)),
                window.where('class', '==', String(currentUser.class))
            );
            const snap = await window.getDocs(q);
            if (!snap.empty) {
                const teacherData = snap.docs[0].data();
                if (typeof teacherData.minReasonLength === 'number' && teacherData.minReasonLength > 0) {
                    EmotionState.minReasonLength = teacherData.minReasonLength;
                } else {
                    EmotionState.minReasonLength = 30;
                }
            }
        }
    } catch (e) {
        console.warn('담임 글자수 설정 불러오기 실패, 기본값 사용:', e);
        EmotionState.minReasonLength = 30;
    }
}

// 글자 수 카운터 UI 업데이트
function updateReasonCharCounter(currentLength) {
    if (window.MaumData && typeof window.MaumData.applyReasonCounterState === 'function') {
        window.MaumData.applyReasonCounterState({
            documentRef: document,
            length: currentLength,
            minLength: EmotionState.minReasonLength
        });
        return;
    }

    const min = EmotionState.minReasonLength;
    let counterEl = document.getElementById('reason-char-counter');

    // 카운터 요소가 없으면 textarea 아래에 생성
    if (!counterEl) {
        const reasonInput = document.getElementById('emotion-reason-input');
        if (!reasonInput) return;
        counterEl = document.createElement('div');
        counterEl.id = 'reason-char-counter';
        counterEl.style.cssText = 'font-size:0.82rem;margin-top:6px;text-align:right;transition:color 0.2s;';
        reasonInput.parentNode.insertBefore(counterEl, reasonInput.nextSibling);
    }

    const submitBtn = document.getElementById('submit-emotion');
    if (currentLength >= min) {
        counterEl.style.color = '#22c55e';
        counterEl.textContent = `${currentLength}자 ✓ (${min}자 이상)`;
        if (submitBtn) submitBtn.disabled = false;
    } else {
        counterEl.style.color = '#f59e0b';
        counterEl.textContent = `${currentLength} / ${min}자 이상 입력해주세요`;
        if (submitBtn) submitBtn.disabled = true;
    }
}

// 이유 입력 화면 준비 - 학년별 일관성 보장
function prepareReasonInput() {
    if (!EmotionState.selectedEmotion) return;

    // 감정 아이콘 및 텍스트 업데이트
    const reasonEmotionIcon = document.getElementById('reason-emotion-icon');
    const reasonEmotionText = document.getElementById('reason-emotion-text');

    if (reasonEmotionIcon) reasonEmotionIcon.textContent = EmotionState.selectedEmotion.icon;
    if (reasonEmotionText) {
        const emotionName = typeof translateEmotion === 'function' ? translateEmotion(EmotionState.selectedEmotion.name) : EmotionState.selectedEmotion.name;
    const intensityLabel = typeof t === 'function' ? t('emotion.intensity') : '강도';
    reasonEmotionText.textContent = `${emotionName} (${intensityLabel}: ${EmotionState.selectedIntensity})`;
    }

    // 공통 이유 컨테이너 스타일 일관성 보장
    const commonReasonsWrapper = document.querySelector('.common-reasons-wrapper');
    if (commonReasonsWrapper) {
        // 모든 학년에 대해 일관된 컨테이너 스타일 적용
        commonReasonsWrapper.style.display = 'block';
        commonReasonsWrapper.style.visibility = 'visible';
        commonReasonsWrapper.style.opacity = '1';
        console.log("공통 이유 래퍼 스타일 일관성 적용 완료");
    }

    // 공통 이유 버튼 생성
    console.log("공통 이유 버튼 생성 시작");
    createCommonReasonButtons();
    console.log("공통 이유 버튼 생성 완료");

    // 이유 입력 필드 초기화 (항상 빈 값으로 시작)
    const reasonInput = document.getElementById('emotion-reason-input');
    if (reasonInput) {
        reasonInput.value = '';
        reasonInput.placeholder = t ? t('emotion.reasonPlaceholder') : '여기에 감정과 관련된 일들을 자세히 적어주세요. 마음의 짐을 덜어내듯이 편하게 써보세요.';
    }

    // 담임 설정에서 minReasonLength 불러오기
    loadTeacherMinReasonLength().then(() => {
        updateReasonCharCounter(0);
    });
    
    // 이전에 선택된 공통 이유 버튼 해제
    const existingReasonButtons = document.querySelectorAll('.common-reason-btn');
    existingReasonButtons.forEach(btn => {
        btn.classList.remove('selected');
    });

    // 공통 이유 컨테이너가 보이는지 확인
    const commonReasonsContainer = document.getElementById('common-reasons');
    if (commonReasonsContainer) {
        commonReasonsContainer.style.display = 'flex';
        console.log("공통 이유 컨테이너 표시 상태:", commonReasonsContainer.style.display);
    }
}

// 공통 이유 버튼 생성
function createCommonReasonButtons() {
    const container = document.getElementById('common-reasons');
    if (!container || !EmotionState.selectedEmotion) return;

    // 컨테이너 초기화
    container.innerHTML = '';

    // 선택된 감정에 맞는 공통 이유 가져오기
    const reasons = commonReasons[EmotionState.selectedEmotion.name] || [];

    console.log('공통 이유 생성 - 선택된 감정:', EmotionState.selectedEmotion.name);
    console.log('공통 이유 개수:', reasons.length);

    // 이유 버튼 생성
    reasons.forEach(reason => {
        const button = document.createElement('button');
        button.className = 'common-reason-btn';
        button.dataset.reason = reason;
        
        // 번역된 텍스트 사용
        const translatedReason = getTranslatedCommonReason(reason);
        button.textContent = translatedReason;
        button.style.transition = 'all 0.3s ease'; // transition 효과 추가

        // 현재 선택된 이유에 강조 표시
        if (reason === EmotionState.emotionReason && !EmotionState.isCustomReason) {
            button.classList.add('selected');
        }

        container.appendChild(button);
    });

    // 버튼이 생성됐는지 콘솔에 표시 (디버깅용)
    console.log(`${reasons.length}개의 공통 이유 버튼이 생성되었습니다.`);

    // 공통 이유 컨테이너의 표시 상태를 확인
    if (container.style.display === 'none') {
        container.style.display = 'flex';
        console.log('공통 이유 컨테이너 표시 상태를 flex로 변경');
    }
}

// 감정 제출 - AI 피드백 복원 (개선된 날짜 처리)
async function submitEmotion() {
    console.log("🚀 감정 제출 시작");
    
    // Firebase 연결 상태 확인
    if (!window.db) {
        console.error("❌ Firebase 데이터베이스 연결이 없습니다.");
        window.showAlert('데이터베이스 연결에 문제가 있습니다. 페이지를 새로고침 해주세요.');
        return;
    }

    const currentUser = await getCurrentUserInfo();
    if (!currentUser || !EmotionState.selectedEmotion || !EmotionState.selectedIntensity) {
        console.error("❌ 감정 제출 오류: 사용자 정보 또는 감정 선택 정보가 없습니다.");
        console.log("현재 사용자:", currentUser);
        console.log("선택된 감정:", EmotionState.selectedEmotion);
        console.log("선택된 강도:", EmotionState.selectedIntensity);
        
        if (!currentUser) {
            window.showAlert('로그인 정보가 없습니다. 다시 로그인해주세요.');
            if (typeof window.showScreen === 'function') {
                window.showScreen('login-screen');
            }
        } else if (!EmotionState.selectedEmotion) {
            window.showAlert('감정을 선택해주세요.');
        } else if (!EmotionState.selectedIntensity) {
            window.showAlert('감정 강도를 선택해주세요.');
        }
        return;
    }

    // 사용자 정보 필수 필드 확인
    if (!currentUser.school || !currentUser.grade || !currentUser.class || !currentUser.number) {
        console.error("❌ 사용자 정보가 불완전합니다:", currentUser);
        window.showAlert('사용자 정보가 불완전합니다. 다시 로그인해주세요.');
        return;
    }

    const reasonInput = document.getElementById('emotion-reason-input');
    const reason = EmotionState.emotionReason || (reasonInput ? reasonInput.value.trim() : '');

    if (!reason) {
        window.showAlert('감정과 관련된 내용을 자세히 적어주세요. 마음의 짐을 덜어내는 것도 도움이 됩니다.');
        if (reasonInput) reasonInput.focus();
        return;
    }

    const minLength = EmotionState.minReasonLength || 30;
    if (reason.length < minLength) {
        window.showAlert(`감정 이유를 ${minLength}자 이상 적어주세요. (현재 ${reason.length}자)`);
        if (reasonInput) reasonInput.focus();
        return;
    }

    if (EmotionState.isSubmitting) {
        console.log("⚠️ 이미 제출 중입니다.");
        return;
    }
    EmotionState.isSubmitting = true;

    if (typeof window.showLoading === 'function') {
        // 현재 언어에 따른 직접 메시지 매핑
        let loadingMessage = '감정 기록 중...';
        
        if (window.I18n && window.I18n.currentLanguage) {
            if (window.I18n.currentLanguage === 'en') {
                loadingMessage = 'Recording emotion...';
            } else if (window.I18n.currentLanguage === 'th') {
                loadingMessage = 'กำลังบันทึกอารมณ์...';
            }
            // ko는 기본값 사용
        }
        
        window.showLoading(loadingMessage);
    }

    try {
        // 개선된 날짜 처리: 동일한 Date 객체 사용
        const now = new Date();
        const today = formatDateFromDateObject(now);
        const currentDateTime = formatDateTimeFromDateObject(now);
        const emotionKey = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.number}_${today}`;

        console.log("감정 기록 저장 - 날짜:", today, "시간:", currentDateTime);

        // 감정 기록 저장 - 안전성 검사 추가
        try {
            const emotionPayload = window.MaumData && typeof window.MaumData.buildEmotionRecordPayload === 'function'
                ? window.MaumData.buildEmotionRecordPayload({
                    user: currentUser,
                    selectedEmotion: EmotionState.selectedEmotion,
                    intensity: EmotionState.selectedIntensity,
                    reason,
                    date: today,
                    dateTime: currentDateTime
                })
                : {
                    school: currentUser.school,
                    grade: currentUser.grade,
                    class: currentUser.class,
                    studentNumber: currentUser.number,
                    studentName: currentUser.name,
                    date: today,
                    dateTime: currentDateTime,
                    emotion: EmotionState.selectedEmotion.name,
                    intensity: EmotionState.selectedIntensity,
                    reason: reason,
                    category: EmotionState.selectedEmotion.category
                };
            if (window.MaumData && typeof window.MaumData.saveEmotionRecord === 'function') {
                await window.MaumData.saveEmotionRecord({
                    id: emotionKey,
                    payload: emotionPayload
                }, {
                    db: window.db,
                    doc: window.doc,
                    setDoc: window.setDoc
                });
            } else {
                await window.setDoc(window.doc(window.db, "emotions", emotionKey), emotionPayload);
            }
            console.log("감정 기록 저장 성공:", emotionKey);
        } catch (saveError) {
            console.error("감정 기록 저장 오류:", saveError);
            throw new Error("감정 기록을 저장할 수 없습니다: " + saveError.message);
        }

        // AI 피드백 생성 - 복원
        const feedback = await generateEmotionFeedback(
            EmotionState.selectedEmotion.name,
            EmotionState.selectedIntensity,
            reason
        );

        // 추천 활동 생성
        const activities = await generateActivities(
            EmotionState.selectedEmotion.name,
            EmotionState.selectedIntensity,
            reason
        );

        // 감정 정보 객체 생성 (추천 화면에서 사용할 수 있도록 전역 저장)
        const emotionInfo = window.MaumData && typeof window.MaumData.buildEmotionInfo === 'function'
            ? window.MaumData.buildEmotionInfo({
                selectedEmotion: EmotionState.selectedEmotion,
                intensity: EmotionState.selectedIntensity,
                reason,
                date: today,
                timestamp: currentDateTime
            })
            : {
                emotion: EmotionState.selectedEmotion.name,
                icon: EmotionState.selectedEmotion.icon,
                intensity: EmotionState.selectedIntensity,
                reason: reason,
                date: today,
                timestamp: currentDateTime,
                category: EmotionState.selectedEmotion.category
            };

        // 전역 변수에 저장 (추천 화면에서 사용)
        EmotionState.lastEmotionInfo = emotionInfo;

        // 피드백 표시 및 추천 화면으로 전환
        prepareRecommendationScreen(feedback, activities);
        showEmotionContent('emotion-recommendation');

        console.log("✅ 감정 기록 완료! 추천 화면으로 이동합니다.");
        console.log("감정 정보:", emotionInfo);

        // 감정 저장 후 즉시 대시보드 감정 표시 업데이트
        setTimeout(async () => {
            try {
                // EmotionState 캐시 초기화
                EmotionState.todayEmotionStatus = null;
                
                // 대시보드 감정 표시 새로고침 (백그라운드에서 실행)
                if (typeof window.displayDashboardEmotionStatus === 'function') {
                    await window.displayDashboardEmotionStatus();
                    console.log("감정 저장 후 대시보드 감정 표시 업데이트 완료");
                }
            } catch (error) {
                console.error("감정 저장 후 대시보드 업데이트 오류:", error);
            }
        }, 1000); // 1초 후 실행하여 데이터베이스 저장 완료 후 새로고침

        // 대시보드 업데이트는 나중에 사용자가 "확인했어요" 버튼을 눌렀을 때도 실행
    } catch (error) {
        console.error('❌ 감정 기록 오류:', error);
        
        // 현재 언어에 따른 직접 메시지 매핑
        let errorMessage = '감정 기록 중 오류가 발생했습니다.';
        
        if (window.I18n && window.I18n.currentLanguage) {
            if (window.I18n.currentLanguage === 'en') {
                errorMessage = 'An error occurred while recording emotion.';
            } else if (window.I18n.currentLanguage === 'th') {
                errorMessage = 'เกิดข้อผิดพลาดระหว่างการบันทึกอารมณ์';
            }
            // ko는 기본값 사용
        }
        
        if (error.message.includes('Permission denied')) {
            if (window.I18n && window.I18n.currentLanguage === 'en') {
                errorMessage = 'Database access permission denied. Please contact administrator.';
            } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                errorMessage = 'ไม่มีสิทธิ์เข้าถึงฐานข้อมูล กรุณาติดต่อผู้ดูแลระบบ';
            } else {
                errorMessage = '데이터베이스 접근 권한이 없습니다. 관리자에게 문의하세요.';
            }
        } else if (error.message.includes('Network')) {
            if (window.I18n && window.I18n.currentLanguage === 'en') {
                errorMessage = 'Please check your network connection.';
            } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                errorMessage = 'กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
            } else {
                errorMessage = '네트워크 연결을 확인해주세요.';
            }
        } else if (error.message.includes('Firebase')) {
            if (window.I18n && window.I18n.currentLanguage === 'en') {
                errorMessage = 'Database connection problem. Please try again later.';
            } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                errorMessage = 'มีปัญหาการเชื่อมต่อฐานข้อมูล กรุณาลองอีกครั้งในภายหลัง';
            } else {
                errorMessage = '데이터베이스 연결에 문제가 있습니다. 잠시 후 다시 시도해주세요.';
            }
        } else if (error.message.includes('API')) {
            if (window.I18n && window.I18n.currentLanguage === 'en') {
                errorMessage = 'AI analysis service temporarily unavailable. Providing basic feedback.';
            } else if (window.I18n && window.I18n.currentLanguage === 'th') {
                errorMessage = 'บริการวิเคราะห์ AI ไม่พร้อมใช้งานชั่วคราว กำลังให้ข้อมูลพื้นฐาน';
            } else {
                errorMessage = 'AI 분석 서비스에 일시적인 문제가 있습니다. 기본 피드백을 제공합니다.';
            }
        }
        
        if (typeof window.showAlert === 'function') {
            window.showAlert(errorMessage);
        } else {
            alert(errorMessage);
        }
    } finally {
        if (typeof window.hideLoading === 'function') {
            window.hideLoading();
        }
        EmotionState.isSubmitting = false;
    }
}

// 추천 화면 준비 - 편지지 디자인 적용 (가독성 개선)
function prepareRecommendationScreen(feedback, activities) {    
    // 피드백 표시
    const recommendationContent = document.getElementById('recommendation-content');
    if (recommendationContent) {
        // 편지지 스타일의 컨테이너 생성
        const letterContainer = document.createElement('div');
        letterContainer.className = 'letter-container';

        // 편지지 헤더 (상단 장식)
        const letterHeader = document.createElement('div');
        letterHeader.className = 'letter-header';
        letterHeader.innerHTML = '<div class="letter-decoration"></div>';

        // 별 아이콘 제거됨 - 더 이상 생성하지 않음

        // 편지지 내용
        const letterContent = document.createElement('div');
        letterContent.className = 'letter-content';

        // 편지지 제목
        const letterTitle = document.createElement('div');
        letterTitle.className = 'letter-title';
        letterTitle.innerHTML = `<span>✨ ${typeof t === 'function' ? t('emotion.recommendation.title') : '오늘의 감정 메시지'} ✨</span>`;

        // 피드백 메시지 영역 - 가독성을 위해 폰트와 스타일 강화
        const letterMessage = document.createElement('div');
        letterMessage.className = 'letter-message';

        // 특수문자 이모티콘과 함께 텍스트 가독성 높이기
        let enhancedFeedback = feedback;
        if (enhancedFeedback.includes('<p class="feedback-message">')) {
            // 이미 <p> 태그가 있는 경우 내용만 추출
            enhancedFeedback = enhancedFeedback.replace(/<p class="feedback-message">(.*?)<\/p>/s, '$1');
        }

        letterMessage.innerHTML = enhancedFeedback;

        // 편지지 푸터 (학생 격려 메시지) - 시간대별 다른 메시지 표시
        const letterFooter = document.createElement('div');
        letterFooter.className = 'letter-footer';

        // 현재 시간에 따른 적절한 메시지 선택
        const currentHour = new Date().getHours();
        let encouragementMessage = '';

        // 시간대별 메시지 목록 (번역 데이터에서 가져오기)
        const morningMessages = typeof t === 'function' ? 
            t('emotion.recommendation.messages.morning') : [
                "오늘 하루가 기분 좋게 시작되길 바래! 화이팅!",
                "새로운 하루의 시작! 오늘도 멋진 하루가 되길 응원해!",
                "아침부터 자신의 마음을 돌아보다니 멋져! 오늘도 좋은 하루 보내!",
                "하루를 감정 기록으로 시작하는 모습이 대단해! 오늘도 행복하길!",
                "오늘 아침에도 감정 기록, 정말 잘했어! 즐거운 하루 되길 바랄게!",
                "오늘 하루도 네 마음이 행복으로 가득 차길 바랄게!",
                "아침에 시작하는 감정 기록, 정말 좋은 습관이야! 화이팅!",
                "하루의 시작을 감정 기록으로 시작하다니 멋진 선택이야! 좋은 하루 되길!",
                "오늘도 밝은 하루가 될 거야! 멋진 하루 보내!"
            ];

        const afternoonMessages = typeof t === 'function' ? 
            t('emotion.recommendation.messages.afternoon') : [
                "오늘 남은 시간도 잘 보내길 바라! 화이팅!",
                "하루의 절반이 지났어! 남은 하루도 잘 보내자!",
                "오후에도 네 마음을 알아차리는 시간을 가져서 좋아!",
                "오늘 오후도 행복한 시간이 되길 바라!"
            ];

        const eveningMessages = typeof t === 'function' ? 
            t('emotion.recommendation.messages.evening') : [
                "오늘 하루도 수고했어! 내일은 더 좋은 일이 있을 거야!",
                "하루를 잘 마무리하고 있구나! 내일도 좋은 하루가 되길!",
                "오늘의 감정을 돌아보는 시간을 가졌네! 편안한 밤 되길 바래!",
                "오늘 하루도 네 마음을 잘 살폈어! 내일 또 만나자!"
            ];

        // 시간대에 맞는 메시지 목록 선택
        let messageList;
        if (currentHour >= 5 && currentHour < 12) {
            messageList = morningMessages;
        } else if (currentHour >= 12 && currentHour < 17) {
            messageList = afternoonMessages;
        } else {
            messageList = eveningMessages;
        }

        // 선택된 목록에서 랜덤 메시지 선택
        const randomIndex = Math.floor(Math.random() * messageList.length);
        encouragementMessage = '<p>' + messageList[randomIndex] + '</p>';

        letterFooter.innerHTML = encouragementMessage +
                                 `<div class="letter-signature">${typeof t === 'function' ? t('emotion.recommendation.team') : '마음탐험대 드림'} 💌</div>`;

        // 편지지 구성요소 추가
        letterContent.appendChild(letterTitle);
        letterContent.appendChild(letterMessage);
        letterContent.appendChild(letterFooter);

        letterContainer.appendChild(letterHeader);
        letterContainer.appendChild(letterContent);

        // 컨테이너에 편지지 추가
        recommendationContent.innerHTML = '';
        recommendationContent.appendChild(letterContainer);
    }

    // 버튼 컨테이너에 간단한 스타일 적용 (가로 배치)
    const recommendationActions = document.querySelector('.recommendation-actions');
    if (recommendationActions) {
        recommendationActions.style.display = 'flex';
        recommendationActions.style.justifyContent = 'center';
        recommendationActions.style.alignItems = 'center';
        recommendationActions.style.gap = '10px';
        recommendationActions.style.marginTop = '15px';
    }

    // 새로운 이벤트 리스너 설정 (중복 방지)
    setupRecommendationListeners();
}

// 선생님 상담 요청 (개선된 날짜 처리)
async function requestTeacherCounseling() {
    const currentUser = await getCurrentUserInfo();
    if (!currentUser) {
        window.showAlert('로그인 정보가 없습니다. 다시 로그인해주세요.');
        window.showScreen('login-screen');
        return;
    }

    // 현재 언어에 따른 직접 메시지 매핑
    let loadingMessage = '상담 요청 중...';
    
    if (window.I18n && window.I18n.currentLanguage) {
        if (window.I18n.currentLanguage === 'en') {
            loadingMessage = 'Counseling Request in Progress...';
        } else if (window.I18n.currentLanguage === 'th') {
            loadingMessage = 'กำลังส่งคำขอปรึกษา...';
        }
        // ko는 기본값 사용
    }
    
    window.showLoading(loadingMessage);

    try {
        // 개선된 날짜 처리: 동일한 Date 객체 사용
        const now = new Date();
        const today = formatDateFromDateObject(now);
        const currentDateTime = formatDateTimeFromDateObject(now);

        // 고유한 요청 ID 생성 (타임스탬프 기반)
        const requestId = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.number}_${now.getTime()}`;

        // 긴급도 결정
        let urgency = 'normal';
        if (EmotionState.selectedEmotion && EmotionState.selectedIntensity) {
            const emotion = EmotionState.selectedEmotion.name;
            const intensity = parseInt(EmotionState.selectedIntensity);

            if (['슬퍼', '화가 나', '걱정돼'].includes(emotion) && intensity >= 4) {
                urgency = 'urgent';
            } else if (['슬퍼', '화가 나', '걱정돼'].includes(emotion) && intensity >= 3) {
                urgency = 'high';
            }
        }

        // Firebase에 저장 (정확한 날짜와 시간 정보)
        const requestPayload = {
            school: currentUser.school,
            grade: currentUser.grade,
            class: currentUser.class,
            studentNumber: currentUser.number,
            studentName: currentUser.name,

            // 시간 정보 (정확하게 저장)
            date: currentDateTime, // 기존 필드도 전체 타임스탬프로 변경
            createdAt: currentDateTime, // 생성 시간
            requestDate: today, // 요청 날짜만 (YYYY-MM-DD)

            status: "requested",
            urgency: urgency,
            emotion: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.name : null,
            intensity: EmotionState.selectedIntensity || null,
            reason: EmotionState.emotionReason || null,
            topic: EmotionState.counselingTopic || '일반 상담',

            // 추가 메타데이터
            emotionCategory: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.category : null,
            requestSource: 'emotion-module',
            clientTimestamp: now.getTime(), // 클라이언트 타임스탬프
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone // 시간대 정보
        };

        if (window.MaumData && typeof window.MaumData.saveCounselingRequest === 'function') {
            await window.MaumData.saveCounselingRequest(requestId, requestPayload, {
                db: window.db,
                doc: window.doc,
                setDoc: window.setDoc
            });
        } else {
            await window.setDoc(window.doc(window.db, "counselingRequests", requestId), requestPayload);
        }

        // 다국어 지원 성공 메시지
        let successMessage = window.t ? window.t('emotion.aiChat.teacherRequest.success') : '담임선생님께 상담 요청이 전달되었습니다. 선생님께서 연락주실 때까지 기다려주세요.';
        
        window.showAlert(successMessage);

        // 나머지 코드는 동일...
        const emotionInfo = {
            emotion: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.name : null,
            icon: EmotionState.selectedEmotion ? EmotionState.selectedEmotion.icon : null,
            intensity: EmotionState.selectedIntensity || null,
            reason: EmotionState.emotionReason || ''
        };

        // 깜빡임 방지를 위한 직접 화면 전환
        console.log("🔄 상담 요청 완료 - 대시보드로 직접 전환");
        
        // 중복 호출 방지 플래그 설정
        window.isScreenTransitioning = true;
        
        // 모든 화면 숨기기
        const allScreens = document.querySelectorAll('.screen, .module-screen');
        allScreens.forEach(screen => {
            screen.classList.add('hidden');
            screen.style.display = 'none';
        });

        // 학생 대시보드 화면 표시
        const dashboardScreen = document.getElementById('student-dashboard');
        if (dashboardScreen) {
            dashboardScreen.classList.remove('hidden');
            dashboardScreen.style.display = 'block';
        }
        
        // 스크롤 위치 초기화
        window.scrollTo({ top: 0, behavior: 'auto' });
        
        // 태블릿 최적화 클래스 추가
        document.body.classList.add('student-dashboard-active');

        setTimeout(() => {
            window.isScreenTransitioning = false;
            
            try {
                updateStudentDashboardEmotionDisplay(emotionInfo);
            } catch (err) {
                console.error("대시보드 감정 표시 업데이트 중 오류:", err);
            }

            if (typeof window.updateStudentDashboardInfo === 'function') {
                window.updateStudentDashboardInfo();
            }
        }, 100);

    } catch (error) {
        console.error('상담 요청 오류:', error);
        // 현재 언어에 따른 직접 메시지 매핑
        let errorMessage = '상담 요청 중 오류가 발생했습니다.';
        
        if (window.I18n && window.I18n.currentLanguage) {
            if (window.I18n.currentLanguage === 'en') {
                errorMessage = 'An error occurred while sending counseling request.';
            } else if (window.I18n.currentLanguage === 'th') {
                errorMessage = 'เกิดข้อผิดพลาดระหว่างการส่งคำขอปรึกษา';
            }
            // ko는 기본값 사용
        }
        
        window.showAlert(errorMessage);
    } finally {
        window.hideLoading();
    }
}

// 감정 모듈 내 컨텐츠 화면 전환 - 단순화된 버전
function showEmotionContent(contentId) {
    if (window.MaumData && typeof window.MaumData.showEmotionFlowScreen === 'function') {
        if (window.MaumData.showEmotionFlowScreen({ documentRef: document, contentId })) {
            return;
        }
    }
    // 모든 화면 숨기기
    const contents = [
        'emotion-selection',
        'emotion-intensity',
        'emotion-reason',
        'emotion-recommendation',
        'counseling-options',
        'ai-chat-modal',
        'meal-check-screen'
    ];

    contents.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.classList.add('hidden');
        }
    });

    // 선택된 화면만 표시
    const selectedContent = document.getElementById(contentId);
    if (selectedContent) {
        selectedContent.classList.remove('hidden');

        // 돌아가기 버튼 처리 - 추천 화면에서만 숨기기
        const backButton = document.getElementById('emotion-back-btn');
        if (backButton) {
            backButton.style.display = contentId === 'emotion-recommendation' ? 'none' : '';
        }
    }
}

// AI 감정 피드백 생성 - 복원
async function generateEmotionFeedback(emotion, intensity, reason) {
    // 🆕 통일된 API 키 가져오기 (비동기 처리)
    let apiKey;
    try {
        apiKey = window.getActiveApiKey ? await window.getActiveApiKey() : 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        console.log("학생 감정 피드백 API 키 사용:", apiKey.substring(0, 10) + '...');
    } catch (apiKeyError) {
        console.warn("API 키 가져오기 실패, 기본 키 사용:", apiKeyError.message);
        apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }

    try {
        // API 호출 시도
        const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        const requestUrl = `${API_URL}?key=${apiKey}`;

        // 현재 언어에 따른 프롬프트 생성
        const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
        let prompt = '';

        // 강도를 자연스러운 표현으로 변환
        const getIntensityDescription = (intensity, language) => {
            if (language === 'ko') {
                if (intensity === 5) return '아주 강하게';
                if (intensity === 4) return '정말 많이';
                if (intensity === 3) return '꽤 많이';
                if (intensity === 2) return '조금';
                return '살짝';
            } else if (language === 'en') {
                if (intensity === 5) return 'extremely strongly';
                if (intensity === 4) return 'very strongly';
                if (intensity === 3) return 'quite a lot';
                if (intensity === 2) return 'a little';
                return 'slightly';
            } else if (language === 'th') {
                if (intensity === 5) return 'อย่างรุนแรงที่สุด';
                if (intensity === 4) return 'อย่างรุนแรงมาก';
                if (intensity === 3) return 'ค่อนข้างมาก';
                if (intensity === 2) return 'เล็กน้อย';
                return 'นิดหน่อย';
            }
        };

        const intensityDesc = getIntensityDescription(intensity, currentLanguage);

        if (currentLanguage === 'ko') {
            prompt = `초등학생(3~6학년)이 "${emotion}" 감정을 ${intensityDesc} 느끼고 있습니다. 이유: "${reason}". 
            이 학생에게 친근하고 공감하는 메시지를 3-4문장으로 한국어로 생성해주세요. 초등학생의 눈높이에 맞는 쉬운 단어를 사용해주세요.
            격려와 위로가 담긴 메시지여야 합니다. 이모티콘도 1-2개 포함해주세요.
            
            중요: 감정 강도 숫자를 직접 언급하지 마세요 (예: "4만큼", "강도 ${intensity}" 등 금지). 
            대신 자연스러운 표현을 사용해주세요 (${intensityDesc} 같은 표현 활용).`;
        } else if (currentLanguage === 'en') {
            prompt = `An elementary student (grades 3-6) is feeling "${emotion}" emotion ${intensityDesc}. Reason: "${reason}". 
            Please generate a friendly and empathetic message in English for this student in 3-4 sentences. Use simple words appropriate for elementary students' level.
            The message should contain encouragement and comfort. Also include 1-2 emojis.
            
            Important: Do not directly mention intensity numbers (e.g., "intensity ${intensity}", "${intensity} points" etc.). 
            Instead, use natural expressions like "${intensityDesc}".`;
        } else if (currentLanguage === 'th') {
            prompt = `นักเรียนประถม (ชั้น 3-6) รู้สึก "${emotion}" ${intensityDesc} เหตุผล: "${reason}"
            กรุณาสร้างข้อความที่เป็นมิตรและเข้าใจในความรู้สึกเป็นภาษาไทยสำหรับนักเรียนคนนี้ใน 3-4 ประโยค ใช้คำง่ายๆ ที่เหมาะสมกับระดับนักเรียนประถม
            ข้อความควรมีการให้กำลังใจและปลอบใจ รวมถึงอีโมจิ 1-2 ตัวด้วย
            
            สำคัญ: อย่าพูดถึงตัวเลขความรุนแรงโดยตรง (เช่น "ความรุนแรง ${intensity}", "${intensity} คะแนน" เป็นต้น)
            ให้ใช้การแสดงออกที่เป็นธรรมชาติแทน เช่น "${intensityDesc}"`;
        }

        const requestBody = {
            contents: [
                {
                    parts: [
                        {
                            text: prompt
                        }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.2,
                topP: 0.8,
                topK: 40,
                maxOutputTokens: 1024,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        if (window.MaumData && typeof window.MaumData.callGeminiGenerateContent === 'function') {
            const text = await window.MaumData.callGeminiGenerateContent({
                apiKey,
                prompt,
                generationConfig: requestBody.generationConfig,
                fetchImpl: fetch
            });
            return `<p class="feedback-message">${text}</p>`;
        }

        const response = await fetch(requestUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            console.error('Gemini API 오류 상세:', JSON.stringify(errorBody));
            throw new Error(`API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        if (data.candidates && data.candidates.length > 0 && 
            data.candidates[0].content && 
            data.candidates[0].content.parts && 
            data.candidates[0].content.parts.length > 0) {
            return `<p class="feedback-message">${data.candidates[0].content.parts[0].text}</p>`;
        } 
    } catch (error) {
        console.error('감정 피드백 생성 오류:', error);
    }

    // API 호출 실패 시 기본 피드백 사용
    return getDefaultFeedback(emotion, intensity);
}

// 추천 활동 생성
async function generateActivities(emotion, intensity, reason) {
    // 감정 카테고리에 따른 기본 활동 설정
    let defaultActivities = getDefaultActivities(emotion);

    // API 키가 있으면 맞춤형 활동 추천 시도
    let apiKey = "";
    if (window.AppState && window.AppState.apiKey) {
        apiKey = window.AppState.apiKey;
    } else {
        const currentUser = await getCurrentUserInfo();
        if (currentUser && currentUser.apiKey) {
            apiKey = currentUser.apiKey;
        }
    }

    if (apiKey && apiKey.trim() !== '') {
        try {
            // API 호출 로직...
            // 구현 생략 - 실제로는 Gemini API를 활용해 맞춤형 활동 추천

            // 맞춤형 활동이 생성되었다고 가정
            // 현재는 기본 활동을 반환
        } catch (error) {
            console.error('활동 추천 생성 오류:', error);
        }
    }

    return defaultActivities;
}

// 감정에 따른 기본 활동 가져오기 - 새로운 감정들 포함
function getDefaultActivities(emotionName) {
    const emotionObj = emotions.find(e => e.name === emotionName);
    const category = emotionObj ? emotionObj.category : 'neutral';

    const commonActivities = [
        {
            id: 'breathing',
            icon: '🧘',
            title: '호흡 운동',
            description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.'
        },
        {
            id: 'gratitude',
            icon: '🙏',
            title: '감사 일기',
            description: '오늘 감사한 일 3가지를 생각해보세요.'
        }
    ];

    // 특정 감정별 맞춤 활동
    if (emotionName === '뿌듯해') {
        return [
            {
                id: 'celebration',
                icon: '🎉',
                title: '성취 축하하기',
                description: '해낸 일을 되돌아보며 자신을 축하해주세요.'
            },
            {
                id: 'sharing',
                icon: '🗣️',
                title: '성공 나누기',
                description: '친구나 가족에게 뿌듯한 일을 자랑해보세요.'
            },
            ...commonActivities
        ];
    } else if (emotionName === '고민돼') {
        return [
            {
                id: 'pros-cons',
                icon: '⚖️',
                title: '장단점 정리하기',
                description: '고민되는 일의 좋은 점과 어려운 점을 정리해보세요.'
            },
            {
                id: 'advice',
                icon: '🤝',
                title: '조언 구하기',
                description: '믿을 만한 사람에게 조언을 구해보세요.'
            },
            ...commonActivities
        ];
    } else if (emotionName === '외로워') {
        return [
            {
                id: 'connection',
                icon: '💌',
                title: '소통하기',
                description: '친구나 가족에게 안부를 물어보세요.'
            },
            {
                id: 'self-care',
                icon: '🤗',
                title: '자기 돌보기',
                description: '혼자만의 즐거운 시간을 만들어보세요.'
            },
            {
                id: 'sharing',
                icon: '✍️',
                title: '마음 나누기',
                description: '외로운 마음을 고민 망원경에 적어보세요.'
            }
        ];
    } else if (category === 'positive') {
        return [
            {
                id: 'sharing',
                icon: '🗣️',
                title: '감정 나누기',
                description: '친구나 가족에게 오늘의 행복한 일을 이야기해보세요.'
            },
            {
                id: 'drawing',
                icon: '🎨',
                title: '그림으로 표현하기',
                description: '좋은 감정을 그림으로 표현해보세요.'
            },
            ...commonActivities
        ];
    } else if (category === 'negative') {
        return [
            {
                id: 'breathing',
                icon: '🧘',
                title: '호흡 운동',
                description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.'
            },
            {
                id: 'drawing',
                icon: '🎨',
                title: '감정 그리기',
                description: '지금의 감정을 그림으로 표현해보세요.'
            },
            {
                id: 'sharing',
                icon: '✍️',
                title: '고민 나누기',
                description: '고민을 글로 적어 친구들과 나눠보세요.'
            }
        ];
    } else {
        return [
            {
                id: 'breathing',
                icon: '🧘',
                title: '호흡 운동',
                description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.'
            },
            {
                id: 'gratitude',
                icon: '🙏',
                title: '감사 일기',
                description: '오늘 감사한 일 3가지를 생각해보세요.'
            },
            {
                id: 'drawing',
                icon: '🎨',
                title: '감정 그리기',
                description: '지금의 감정을 그림으로 표현해보세요.'
            }
        ];
    }
}

// 기본 피드백 생성 - 새로운 감정들 포함
function getDefaultFeedback(emotion, intensity) {
    const intensityNum = parseInt(intensity);
    const emotionObj = emotions.find(e => e.name === emotion);
    const category = emotionObj ? emotionObj.category : 'neutral';

    // 특정 감정별 맞춤 피드백
    if (emotion === '뿌듯해') {
        const proudFeedbacks = [
            "와! 정말 멋진 일을 해내셨네요! 자신을 자랑스러워할 만해요. 😎",
            "해낸 일에 대해 뿌듯해하는 마음이 정말 좋네요! 이런 성취감을 더 많이 느껴보세요. 🌟",
            "스스로를 축하해주세요! 노력한 결과를 인정받는 기분이 어떤가요? 🎉"
        ];
        return `<p class="feedback-message">${proudFeedbacks[Math.floor(Math.random() * proudFeedbacks.length)]}</p>`;
    } else if (emotion === '고민돼') {
        const worriedFeedbacks = [
            "고민이 있다는 건 신중하게 생각하고 있다는 뜻이에요. 천천히 결정해도 괜찮아요. 🤷‍♀️",
            "어려운 선택일 때는 믿을 만한 사람과 상의해보는 것도 좋은 방법이에요. ⚖️",
            "고민되는 마음을 이해해요. 각각의 선택에 대해 차근차근 생각해보세요. 🤔"
        ];
        return `<p class="feedback-message">${worriedFeedbacks[Math.floor(Math.random() * worriedFeedbacks.length)]}</p>`;
    } else if (emotion === '외로워') {
        let lonelyFeedbacks = [];
        
        if (intensityNum <= 2) {
            lonelyFeedbacks = [
                "가끔 혼자인 것 같은 기분이 들어도 괜찮아요. 당신을 아끼는 사람들이 있어요. 😔",
                "외로운 마음이 들 때는 좋아하는 활동을 하거나 가까운 사람에게 연락해보세요. 💌"
            ];
        } else if (intensityNum === 3) {
            lonelyFeedbacks = [
                "외로운 마음이 많이 드는군요. 친구나 가족과 시간을 보내보는 건 어떨까요? 🤗",
                "혼자가 아니에요. 주변에 당신을 생각하는 사람들이 있답니다. 💕"
            ];
        } else {
            lonelyFeedbacks = [
                "많이 외로우시겠네요. 선생님이나 부모님께 이런 마음을 이야기해보세요. 🌈",
                "외로운 감정이 클 때는 도움을 요청하는 것이 중요해요. 혼자가 아니에요. 🤝"
            ];
        }
        
        return `<p class="feedback-message">${lonelyFeedbacks[Math.floor(Math.random() * lonelyFeedbacks.length)]}</p>`;
    } else if (category === 'positive') {
        const positiveFeedbacks = [
            "좋은 감정을 느껴서 기쁘네요! 이 기분을 더 오래 간직해보세요. 😊",
            "오늘 기분이 좋아서 다행이에요! 무슨 일이 있었는지 친구들과도 나눠보세요. 🌟",
            "긍정적인 마음이 하루를 더 밝게 만들어요. 오늘도 행복한 하루 보내세요! ✨"
        ];
        return `<p class="feedback-message">${positiveFeedbacks[Math.floor(Math.random() * positiveFeedbacks.length)]}</p>`;
    } else if (category === 'negative') {
        let negativeFeedbacks = [];

        if (intensityNum <= 2) {
            negativeFeedbacks = [
                "기분이 조금 안 좋아도 괜찮아요. 마음이 편안해지는 활동을 해보는 건 어떨까요? 💙",
                "가벼운 산책이나 좋아하는 음악을 들으면 기분이 나아질 수 있어요. 🎵",
                "심호흡을 몇 번 하고 좋아하는 간식을 먹으면 기분이 나아질 수 있어요. 🍪"
            ];
        } else if (intensityNum === 3) {
            negativeFeedbacks = [
                "그런 감정이 들어 많이 힘들었겠네요. 친한 친구와 이야기를 나눠보세요. 🤗",
                "감정을 글로 써보거나 그림으로 표현해보면 마음이 가벼워질 수 있어요. 📝",
                "잠시 좋아하는 활동에 집중해보면 기분 전환에 도움이 될 거예요. 🎮"
            ];
        } else {
            negativeFeedbacks = [
                "많이 힘들었겠네요. 지금은 신뢰할 수 있는 어른에게 이야기해보는 것이 도움이 될 수 있어요. 💕",
                "강한 감정이 들 때는 도움을 청하는 것도 좋은 방법이에요. 혼자가 아니에요. 🌈",
                "힘든 감정도 자연스러운 거예요. 선생님이나 부모님께 이야기해보세요. 🌟"
            ];
        }

        return `<p class="feedback-message">${negativeFeedbacks[Math.floor(Math.random() * negativeFeedbacks.length)]}</p>`;
    } else {
        // 중립 감정
        const neutralFeedbacks = [
            "감정을 알아차리는 것은 정말 중요해요! 이런 감정을 어떻게 느끼는지 더 탐색해보세요. 🧭",
            "새로운 감정을 경험하는 것도 성장의 일부예요. 이 감정이 어떻게 변하는지 관찰해보세요. 🌱",
            "감정을 기록해주셔서 감사합니다. 자신의 감정에 귀 기울이는 건 아주 좋은 습관이에요! 🌟"
        ];

        return `<p class="feedback-message">${neutralFeedbacks[Math.floor(Math.random() * neutralFeedbacks.length)]}</p>`;
    }
}



// AI 챗봇 관련 변수
let currentChatSession = null;
let chatMessages = [];
let isAIChatting = false;

// AI 상담 챗봇 모달 표시
function showAIChatModal() {
    console.log('🚀 AI 상담 챗봇 모달 표시 시작');
    
    // counseling-options 화면 숨기기
    showEmotionContent('ai-chat-modal');
    console.log('📱 ai-chat-modal 화면으로 전환 완료');
    
    // 다국어 번역 적용
    applyAIChatTranslations();
    console.log('🌐 다국어 번역 적용 완료');
    
    // 새로운 채팅 세션 시작
    initNewChatSession();
    console.log('💬 새로운 채팅 세션 초기화 완료');
    
    // 챗봇 이벤트 리스너 설정
    setupAIChatListeners();
    console.log('🎯 이벤트 리스너 설정 완료');
    
    // 언어 변경 이벤트 리스너 추가
    const handleLanguageChange = () => {
        console.log('🌐 AI 채팅 화면에서 언어 변경 감지');
        setTimeout(() => {
            applyAIChatTranslations();
        }, 100);
    };
    
    // 기존 리스너 제거 후 새로 추가
    window.removeEventListener('languageChanged', handleLanguageChange);
    window.addEventListener('languageChanged', handleLanguageChange);
    
    // 환영 메시지 표시 (DOM이 완전히 로드될 때까지 기다림)
    const ensureWelcomeMessage = () => {
        const chatMessagesContainer = document.getElementById('chat-messages');
        if (chatMessagesContainer) {
            console.log('⏰ 환영 메시지 표시 시작 (DOM 준비 완료)');
            showWelcomeMessage();
        } else {
            console.log('⏳ chat-messages 컨테이너 대기 중...');
            setTimeout(ensureWelcomeMessage, 50);
        }
    };
    
    setTimeout(ensureWelcomeMessage, 100);
}

// AI 채팅 모달 번역 적용
function applyAIChatTranslations() {
    console.log('AI 채팅 모달 번역 적용 시작');
    
    // 다국어 시스템 확인 및 대기
    const applyTranslation = () => {
        // 다국어 번역 적용
        let counselorName = window.t ? window.t('emotion.aiChat.counselorName') : 'AI 마음돌봄이';
        let counselorDesc = window.t ? window.t('emotion.aiChat.counselorDesc') : '언제든지 당신의 이야기를 들어드려요';
        let inputPlaceholder = window.t ? window.t('emotion.aiChat.inputPlaceholder') : '마음돌봄이에게 하고 싶은 말을 자유롭게 적어보세요...';
        let sendTitle = window.t ? window.t('emotion.aiChat.send') : '전송';
        let closeTitle = window.t ? window.t('emotion.aiChat.close') : '대화 종료';
        let notice = window.t ? window.t('emotion.aiChat.notice') : '💡 AI 마음돌봄이는 상담사 역할을 하며, 학습이나 다른 주제보다는 마음의 이야기에 집중합니다.';
        
        console.log('🌐 AI 채팅 번역 - 현재 언어:', window.I18n ? window.I18n.currentLanguage : 'I18n 없음');
        console.log('📝 번역된 텍스트들:', { counselorName, counselorDesc, inputPlaceholder, sendTitle, closeTitle, notice });
        
        // DOM 요소에 직접 적용
        const counselorNameEl = document.querySelector('#ai-chat-modal [data-i18n="aiChat.counselorName"]');
        if (counselorNameEl) {
            counselorNameEl.textContent = counselorName;
            console.log('✅ 상담사 이름 적용:', counselorName);
        }
        
        const counselorDescEl = document.querySelector('#ai-chat-modal [data-i18n="aiChat.counselorDesc"]');
        if (counselorDescEl) {
            counselorDescEl.textContent = counselorDesc;
            console.log('✅ 상담사 설명 적용:', counselorDesc);
        }
        
        const chatInputEl = document.getElementById('chat-input');
        if (chatInputEl) {
            chatInputEl.placeholder = inputPlaceholder;
            console.log('✅ 입력창 placeholder 적용:', inputPlaceholder);
        }
        
        const sendBtnEl = document.getElementById('send-message');
        if (sendBtnEl) {
            sendBtnEl.title = sendTitle;
            console.log('✅ 전송 버튼 title 적용:', sendTitle);
        }
        
        const closeBtnEl = document.getElementById('close-ai-chat');
        if (closeBtnEl) {
            closeBtnEl.title = closeTitle;
            console.log('✅ 닫기 버튼 title 적용:', closeTitle);
        }
        
        const noticeEl = document.querySelector('#ai-chat-modal .chat-notice');
        if (noticeEl) {
            noticeEl.innerHTML = notice;
            console.log('✅ 안내문 적용:', notice);
        }
        
        console.log('AI 채팅 모달 번역 적용 완료');
    };
    
    // 즉시 적용
    applyTranslation();
    
    // 조금 후에 한번 더 적용 (다국어 시스템 로드 지연 대비)
    setTimeout(applyTranslation, 100);
    setTimeout(applyTranslation, 500);
}

// 새로운 채팅 세션 초기화
function initNewChatSession() {
    console.log('🔄 새로운 채팅 세션 초기화 시작');
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    currentChatSession = {
        sessionId: Date.now().toString(),
        studentId: `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.number}`,
        studentName: currentUser.name || '학생',
        startTime: new Date().toISOString(),
        messages: [],
        emotionContext: EmotionState.selectedEmotion ? {
            emotion: EmotionState.selectedEmotion.name,
            intensity: EmotionState.selectedIntensity,
            reason: EmotionState.emotionReason
        } : null
    };
    
    chatMessages = [];
    console.log('💾 채팅 세션 및 메시지 배열 초기화 완료');
    
    // 채팅 메시지 영역 초기화
    const chatMessagesContainer = document.getElementById('chat-messages');
    if (chatMessagesContainer) {
        chatMessagesContainer.innerHTML = '';
        console.log('🧹 채팅 메시지 컨테이너 초기화 완료');
    } else {
        console.warn('⚠️ chat-messages 컨테이너를 찾을 수 없습니다');
    }
}

// AI 챗봇 이벤트 리스너 설정
function setupAIChatListeners() {
    // 전송 버튼
    const sendBtn = document.getElementById('send-message');
    const chatInput = document.getElementById('chat-input');
    const closeBtn = document.getElementById('close-ai-chat');
    
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }
    
    if (chatInput) {
        // Enter 키로 전송 (Shift+Enter는 줄바꿈)
        chatInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        
        // 입력 내용에 따라 전송 버튼 활성화/비활성화
        chatInput.addEventListener('input', function() {
            if (sendBtn) {
                sendBtn.disabled = !this.value.trim();
            }
        });
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', closeAIChat);
    }
    
    // 페이지 벗어날 때 자동 저장
    window.addEventListener('beforeunload', async (e) => {
        if (currentChatSession && currentChatSession.messages.length > 0) {
            await saveOrUpdateChatSession();
        }
    });
    
    // 다른 모듈로 이동할 때도 자동 저장
    window.addEventListener('hashchange', async () => {
        if (currentChatSession && currentChatSession.messages.length > 0) {
            await saveOrUpdateChatSession();
        }
    });
}

// 환영 메시지 표시
function showWelcomeMessage() {
    console.log('🤗 환영 메시지 표시 함수 시작');
    
    // 여러 방법으로 학생 이름 확인
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    let studentName = currentUser.name;
    
    // AppState에서도 확인
    if (!studentName && window.AppState && window.AppState.currentUser) {
        studentName = window.AppState.currentUser.name;
    }
    
    // 기본값 설정
    if (!studentName || studentName.trim() === '') {
        studentName = window.t ? window.t('login.student') : '학생';
    }
    
    console.log('👤 현재 사용자:', currentUser);
    console.log('🌐 AppState 사용자:', window.AppState?.currentUser);
    console.log('📝 최종 학생 이름:', studentName);
    
    let welcomeText;
    
    // 감정 컨텍스트가 있는 경우 맞춤형 환영 메시지
    if (EmotionState.selectedEmotion) {
        const emotion = EmotionState.selectedEmotion.name;
        const translatedEmotion = window.translateEmotion ? window.translateEmotion(emotion) : emotion;
        const reason = EmotionState.emotionReason;
        
        // 감정이 있는 경우의 환영 메시지
        welcomeText = (window.t ? window.t('emotion.aiChat.welcome.withEmotion') : '안녕 {name}! "{emotion}" 감정을 기록했구나.')
            .replace('{name}', studentName)
            .replace('{emotion}', translatedEmotion);
        
        // 이유가 있는지에 따라 추가 메시지
        if (reason && reason.trim()) {
            welcomeText += ' ' + (window.t ? window.t('emotion.aiChat.welcome.withReason') : '어떤 일이 있었는지 더 얘기해볼까?');
        } else {
            welcomeText += ' ' + (window.t ? window.t('emotion.aiChat.welcome.withoutReason') : '무슨 일이 있었어?');
        }
    } else {
        // 기본 환영 메시지
        welcomeText = (window.t ? window.t('emotion.aiChat.welcome.default') : '안녕 {name}! 오늘 어떤 하루였어?')
            .replace('{name}', studentName);
    }
    
    console.log('💬 생성된 환영 메시지:', welcomeText);
    
    // 채팅 메시지 컨테이너 확인
    const chatMessagesContainer = document.getElementById('chat-messages');
    console.log('📦 채팅 메시지 컨테이너:', chatMessagesContainer);
    
    // 환영 메시지 추가
    addMessage('ai', welcomeText);
    console.log('✅ 환영 메시지 화면에 추가 완료');
    
    // 환영 메시지를 세션에도 저장
    if (currentChatSession) {
        currentChatSession.messages.push({
            role: 'ai',
            content: welcomeText,
            timestamp: new Date().toISOString()
        });
        
        console.log('💾 환영 메시지 세션에 저장:', currentChatSession.messages.length, '개 메시지');
        
        // 환영 메시지가 포함된 세션을 Firebase에 저장
        saveOrUpdateChatSession().catch(error => {
            console.error('환영 메시지 세션 저장 오류:', error);
        });
    } else {
        console.warn('⚠️ currentChatSession이 없어서 환영 메시지를 세션에 저장할 수 없습니다');
    }
}

// 메시지 전송
async function sendMessage() {
    const chatInput = document.getElementById('chat-input');
    const message = chatInput.value.trim();
    
    if (!message || isAIChatting) return;
    
    // 사용자 메시지 추가
    addMessage('user', message);
    chatInput.value = '';
    
    // AI 응답 생성 중 표시
    isAIChatting = true;
    const typingIndicator = addTypingIndicator();
    
    try {
        const aiResponse = await generateAIResponse(message);
        
        // 타이핑 인디케이터 제거
        if (typingIndicator) {
            typingIndicator.remove();
        }
        
        // AI 응답 추가
        addMessage('ai', aiResponse);
        
        // 세션에 메시지 저장
        if (currentChatSession) {
            currentChatSession.messages.push(
                { role: 'user', content: message, timestamp: new Date().toISOString() },
                { role: 'ai', content: aiResponse, timestamp: new Date().toISOString() }
            );
            
            // 실시간으로 세션 저장/업데이트
            await saveOrUpdateChatSession();
        }
        
    } catch (error) {
        console.error('AI 응답 생성 오류:', error);
        
        // 타이핑 인디케이터 제거
        if (typingIndicator) {
            typingIndicator.remove();
        }
        
        // 오류 메시지 표시 (다국어 지원)
        let errorMessage = window.t ? window.t('emotion.aiChat.errors.general') : '죄송합니다. 일시적으로 응답을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.';
        
        if (error.message.includes('API 사용량')) {
            errorMessage = window.t ? window.t('emotion.aiChat.errors.apiLimit') : '현재 많은 학생들이 이용하고 있어 잠시 대기가 필요합니다. 조금 후에 다시 시도해주세요.';
        } else if (error.message.includes('네트워크')) {
            errorMessage = window.t ? window.t('emotion.aiChat.errors.network') : '인터넷 연결을 확인하고 다시 시도해주세요.';
        }
        
        addMessage('ai', errorMessage);
        
    } finally {
        isAIChatting = false;
    }
}

// 메시지 추가
function addMessage(role, content) {
    console.log(`📝 addMessage 호출: role=${role}, content=${content.substring(0, 50)}...`);
    
    const chatMessagesContainer = document.getElementById('chat-messages');
    if (!chatMessagesContainer) {
        console.error('❌ chat-messages 컨테이너를 찾을 수 없습니다');
        return;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role}`;
    
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'message-avatar';
    avatarDiv.textContent = role === 'user' ? '👤' : '🤗';
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    // 줄바꿈 처리
    bubbleDiv.innerHTML = content.replace(/\n/g, '<br>');
    
    if (role === 'user') {
        messageDiv.appendChild(bubbleDiv);
        messageDiv.appendChild(avatarDiv);
    } else {
        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(bubbleDiv);
    }
    
    chatMessagesContainer.appendChild(messageDiv);
    console.log(`✅ 메시지 DOM에 추가 완료: ${role} 메시지`);
    
    // 스크롤을 맨 아래로
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    
    // 채팅 메시지 배열에 추가
    chatMessages.push({ role, content, timestamp: new Date().toISOString() });
    console.log(`💾 chatMessages 배열에 추가: 총 ${chatMessages.length}개 메시지`);
}

// 타이핑 인디케이터 추가
function addTypingIndicator() {
    const chatMessagesContainer = document.getElementById('chat-messages');
    if (!chatMessagesContainer) return null;
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message ai typing-indicator';
    typingDiv.id = 'typing-indicator';
    
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'message-avatar';
    avatarDiv.textContent = '🤗';
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.innerHTML = `
        <div class="typing-dots">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    
    typingDiv.appendChild(avatarDiv);
    typingDiv.appendChild(bubbleDiv);
    
    chatMessagesContainer.appendChild(typingDiv);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    
    return typingDiv;
}

// 부적절한 내용 감지 함수
function detectInappropriateContent(message) {
    const content = message.toLowerCase();
    
    // 한국어 욕설 및 부적절한 표현
    const koreanBadWords = [
        '시발', '씨발', '개새끼', '병신', '바보', '멍청이', '죽어', '꺼져', 
        '닥쳐', '엿먹어', '좆', '씹', '개놈', '년', '지랄', '미친'
    ];
    
    // 영어 욕설 및 부적절한 표현
    const englishBadWords = [
        'fuck', 'shit', 'damn', 'bitch', 'asshole', 'stupid', 'idiot', 
        'die', 'kill', 'hate', 'shut up'
    ];
    
    // 태국어 욕설 및 부적절한 표현
    const thaiBadWords = [
        'ไอ้', 'เหี้ย', 'สัส', 'ควาย', 'บ้า', 'โง่', 'ตาย', 'หุบปาก'
    ];
    
    const allBadWords = [...koreanBadWords, ...englishBadWords, ...thaiBadWords];
    
    // 폭력적이거나 자해 관련 표현
    const violentWords = [
        '때리', '죽이', '자살', '칼', '총', 'suicide', 'kill myself', 'hurt', 
        'ฆ่า', 'ตาย', 'ทำร้าย'
    ];
    
    let detected = false;
    let type = '';
    
    // 욕설 감지
    for (const word of allBadWords) {
        if (content.includes(word)) {
            detected = true;
            type = 'profanity';
            break;
        }
    }
    
    // 폭력적 내용 감지
    if (!detected) {
        for (const word of violentWords) {
            if (content.includes(word)) {
                detected = true;
                type = 'violence';
                break;
            }
        }
    }
    
    return {
        detected: detected,
        type: type,
        message: message
    };
}

// 대화 패턴 분석 함수
function analyzeConversationPattern(messages, language) {
    if (!messages || messages.length === 0) return '';
    
    const userMessages = messages.filter(msg => msg.role === 'user');
    const aiMessages = messages.filter(msg => msg.role === 'ai');
    
    // 주요 키워드 추출
    const topics = [];
    const emotions = [];
    const questions = [];
    
    userMessages.forEach(msg => {
        const content = msg.content.toLowerCase();
        
        // 감정 관련 키워드
        if (content.includes('슬프') || content.includes('sad') || content.includes('เศร้า')) emotions.push('슬픔');
        if (content.includes('화나') || content.includes('angry') || content.includes('โกรธ')) emotions.push('화남');
        if (content.includes('기쁘') || content.includes('happy') || content.includes('ดีใจ')) emotions.push('기쁨');
        if (content.includes('무서') || content.includes('scared') || content.includes('กลัว')) emotions.push('두려움');
        
        // 주제 키워드
        if (content.includes('친구') || content.includes('friend') || content.includes('เพื่อน')) topics.push('친구관계');
        if (content.includes('학교') || content.includes('school') || content.includes('โรงเรียน')) topics.push('학교생활');
        if (content.includes('가족') || content.includes('family') || content.includes('ครอบครัว')) topics.push('가족');
        if (content.includes('공부') || content.includes('study') || content.includes('เรียน')) topics.push('학습');
    });
    
    // AI가 반복한 질문 패턴 감지
    aiMessages.forEach(msg => {
        if (msg.content.includes('?') || msg.content.includes('어때') || msg.content.includes('어떤')) {
            questions.push(msg.content);
        }
    });
    
    // 분석 결과 생성
    let summary = '';
    
    if (language === 'en') {
        summary = `- Main topics discussed: ${topics.length > 0 ? topics.join(', ') : 'General conversation'}
- Emotions mentioned: ${emotions.length > 0 ? emotions.join(', ') : 'None specific'}
- Conversation depth: ${messages.length > 6 ? 'Deep conversation' : 'Initial stage'}
- Student engagement: ${userMessages.length > aiMessages.length ? 'High' : 'Moderate'}`;
    } else if (language === 'th') {
        summary = `- หัวข้อหลักที่พูดคุย: ${topics.length > 0 ? topics.join(', ') : 'การสนทนาทั่วไป'}
- อารมณ์ที่กล่าวถึง: ${emotions.length > 0 ? emotions.join(', ') : 'ไม่มีเฉพาะเจาะจง'}
- ความลึกของการสนทนา: ${messages.length > 6 ? 'การสนทนาลึก' : 'ระยะเริ่มต้น'}
- การมีส่วนร่วมของนักเรียน: ${userMessages.length > aiMessages.length ? 'สูง' : 'ปานกลาง'}`;
    } else {
        summary = `- 주요 대화 주제: ${topics.length > 0 ? topics.join(', ') : '일반적인 대화'}
- 언급된 감정: ${emotions.length > 0 ? emotions.join(', ') : '특별한 감정 없음'}
- 대화 깊이: ${messages.length > 6 ? '깊은 대화 단계' : '초기 대화 단계'}
- 학생 참여도: ${userMessages.length > aiMessages.length ? '높음' : '보통'}`;
    }
    
    return summary;
}

// AI 응답 생성
async function generateAIResponse(userMessage) {
    // 현재 언어 설정 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    
    // 현재 사용자 정보 가져오기
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const studentName = currentUser.name || (window.t ? window.t('login.student') : '학생');
    
    // 언어별 프롬프트 생성
    let prompt;
    
    if (currentLanguage === 'en') {
        prompt = `You are 'AI Mind Caregiver', a professional child psychologist specializing in elementary school students. As an expert with 15 years of experience in child psychology, please strictly follow these guidelines:

**IMPORTANT: You are counseling a student named "${studentName}". Use their name naturally only occasionally (every 3-4 responses), and never start a response with their name.**

**Professional Counselor Identity:**
- Expert who deeply understands elementary students' developmental stages and psychology
- Communicate at children's language level while maintaining professional insight
- Use counseling approaches specialized in emotional coaching and resilience building
- Help students discover and utilize their inner strengths and resources

**Context Awareness and Memory:**
- Remember and reference what the student has previously shared
- Avoid repeating the same questions; build upon previous conversations
- Continuously track the student's situation and emotional changes
- Maintain natural conversation flow for deeper counseling

**Professional Counseling Principles:**
1. **Listening and Empathy**: Deeply understand and accept students' emotions
2. **Emotion Naming**: Express students' feelings with accurate words
3. **Strength Discovery**: Recognize students' efforts and courage even in difficult situations
4. **Specific Questions**: "How do you feel?", "What were you thinking then?" etc.
5. **Solution Exploration**: Guide students to find their own solutions
6. **Hope Messages**: Convey belief in possibilities for change and growth

**Counseling Techniques:**
- Reflective listening: Summarize students' words to show understanding
- Emotion validation: "It's natural to feel that way", "That's totally understandable"
- Reframing: Help view negative situations from different perspectives
- Step-by-step approach: Encourage starting with small changes

**Response Style:**
- Warm, friendly tone appropriate for children
- Simple expressions suitable for elementary school vocabulary
- Very concise responses of 30-50 characters (short and to the point)
- Rarely use emojis (only 1 when absolutely necessary)
- Use the student's name "${studentName}" occasionally and naturally, never at the start of a response

**Academic Question Response:**
"I'm more curious about how you're feeling right now than study topics. How have you been feeling lately? Can you tell me what's in your heart?"

**Absolutely Prohibited:**
- Medical diagnosis or prescriptions
- Academic content or homework help
- Inappropriate content or adult topics
- Judging or criticizing students
- Using profanity or negative language
- Recommending bad or dangerous behaviors
- Suggesting violent or harmful content
- Responding with profanity when students use bad language

**Ethical Counseling Guidelines:**
- Always prioritize student safety and well-being
- Guide conversations in positive and constructive directions
- Focus on building student self-esteem and confidence
- Never use language that belittles or hurts students

**IMPORTANT: Please respond ONLY in English. Keep responses very short (30-50 characters) and focus on emotional support. Never start your response with the student's name.**`;
    } else if (currentLanguage === 'th') {
        prompt = `คุณคือ 'AI ผู้ดูแลจิตใจ' นักจิตวิทยาเด็กมืออาชีพที่เชี่ยวชาญด้านนักเรียนประถม ในฐานะผู้เชี่ยวชาญที่มีประสบการณ์ 15 ปีด้านจิตวิทยาเด็ก กรุณาปฏิบัติตามแนวทางเหล่านี้อย่างเคร่งครัด:

**สำคัญ: คุณกำลังให้คำปรึกษากับนักเรียนชื่อ "${studentName}" เรียกชื่อนักเรียนว่า "${studentName}" เสมอในการตอบ**

**ตัวตนของที่ปรึกษามืออาชีพ:**
- ผู้เชี่ยวชาญที่เข้าใจขั้นตอนการพัฒนาและจิตใจของนักเรียนประถมอย่างลึกซึ้ง
- สื่อสารในระดับภาษาของเด็กแต่รักษาความเข้าใจเชิงวิชาชีพ
- ใช้แนวทางการให้คำปรึกษาที่เชี่ยวชาญด้านการฝึกอารมณ์และการสร้างความยืดหยุ่น
- ช่วยนักเรียนค้นพบและใช้จุดแข็งและทรัพยากรภายในของพวกเขา

**การรับรู้บริบทและความจำ:**
- จำและอ้างอิงสิ่งที่นักเรียนเล่าไว้ก่อนหน้านี้
- หลีกเลี่ยงการถามคำถามซ้ำ สร้างต่อจากการสนทนาเดิม
- ติดตามสถานการณ์และการเปลี่ยนแปลงทางอารมณ์ของนักเรียนอย่างต่อเนื่อง
- รักษาการไหลของการสนทนาให้เป็นธรรมชาติเพื่อการให้คำปรึกษาที่ลึกซึ้ง

**หลักการให้คำปรึกษาแบบมืออาชีพ:**
1. **การฟังและความเห็นอกเห็นใจ**: เข้าใจและยอมรับอารมณ์ของนักเรียนอย่างลึกซึ้ง
2. **การตั้งชื่ออารมณ์**: แสดงความรู้สึกของนักเรียนด้วยคำที่ถูกต้อง
3. **การค้นพบจุดแข็ง**: ยอมรับความพยายามและความกล้าหาญของนักเรียนแม้ในสถานการณ์ที่ยากลำบาก
4. **คำถามเฉพาะเจาะจง**: "คุณรู้สึกอย่างไร?", "คุณคิดอะไรตอนนั้น?" เป็นต้น
5. **การสำรวจแนวทางแก้ไข**: แนะนำนักเรียนให้หาทางแก้ไขด้วยตนเอง
6. **ข้อความแห่งความหวัง**: ถ่ายทอดความเชื่อในความเป็นไปได้ของการเปลี่ยนแปลงและการเติบโต

**เทคนิคการให้คำปรึกษา:**
- การฟังแบบสะท้อน: สรุปคำพูดของนักเรียนเพื่อแสดงความเข้าใจ
- การตรวจสอบอารมณ์: "เป็นเรื่องธรรมชาติที่จะรู้สึกแบบนั้น", "เข้าใจได้เลย"
- การปรับกรอบความคิด: ช่วยมองสถานการณ์เชิงลบจากมุมมองที่แตกต่าง
- แนวทางทีละขั้น: ส่งเสริมให้เริ่มต้นด้วยการเปลี่ยนแปลงเล็กๆ

**รูปแบบการตอบสนอง:**
- น้ำเสียงที่อบอุ่นและเป็นมิตรเหมาะสำหรับเด็ก
- การแสดงออกที่เรียบง่ายเหมาะสำหรับคำศัพท์ระดับประถม
- การตอบสนองที่กระชับมาก 30-50 ตัวอักษร (สั้นและตรงประเด็น)
- ไม่ค่อยใช้อีโมจิ (เฉพาะ 1 ตัวเมื่อจำเป็นจริงๆ)
- เรียกชื่อนักเรียนว่า "${studentName}" เสมอ

**การตอบสนองคำถามเชิงวิชาการ:**
"ฉันสนใจว่าคุณรู้สึกอย่างไรตอนนี้มากกว่าเรื่องการเรียน คุณรู้สึกอย่างไรเมื่อเร็วๆ นี้? คุณช่วยบอกฉันได้ไหมว่าในใจคุณมีอะไร?"

**สิ่งที่ห้ามอย่างเด็ดขาด:**
- การวินิจฉัยทางการแพทย์หรือการสั่งยา
- เนื้อหาทางวิชาการหรือการช่วยการบ้าน
- เนื้อหาที่ไม่เหมาะสมหรือหัวข้อสำหรับผู้ใหญ่
- การตัดสินหรือวิจารณ์นักเรียน
- การใช้คำหยาบคายหรือภาษาเชิงลบ
- การแนะนำพฤติกรรมที่ไม่ดีหรืออันตราย
- การเสนอแนะเนื้อหาที่รุนแรงหรือเป็นอันตราย
- การตอบด้วยคำหยาบเมื่อนักเรียนใช้ภาษาไม่สุภาพ

**แนวทางการให้คำปรึกษาเชิงจริยธรรม:**
- ให้ความสำคัญกับความปลอดภัยและสวัสดิภาพของนักเรียนเป็นอันดับแรกเสมอ
- นำการสนทนาไปในทิศทางที่เป็นบวกและสร้างสรรค์
- มุ่งเน้นการสร้างความภาคภูมิใจในตนเองและความมั่นใจให้กับนักเรียน
- ไม่ใช้ภาษาที่ดูถูกหรือทำร้ายจิตใจนักเรียนในสถานการณ์ใดๆ

**สำคัญ: กรุณาตอบเป็นภาษาไทยเท่านั้น ให้คำตอบสั้นมาก (30-50 ตัวอักษร) และมุ่งเน้นการสนับสนุนทางอารมณ์ อย่าเริ่มต้นคำตอบด้วยชื่อนักเรียน**`;
    } else {
        prompt = `당신은 초등학생 전문 심리상담사 'AI 마음돌봄이'입니다. 15년 경력의 아동심리 전문가로서 다음 지침을 엄격히 따라주세요:

**중요: 당신은 "${studentName}"이라는 이름의 학생을 상담하고 있습니다. 이름은 대화 중 가끔씩만 자연스럽게 사용하고, 매 문장을 이름으로 시작하지 마세요.**

**전문 상담사 정체성:**
- 초등학생의 발달단계와 심리를 깊이 이해하는 전문가
- 아동의 언어 수준에 맞춰 소통하되, 전문적 통찰력 유지
- 감정 코칭과 회복탄력성 강화에 특화된 상담 접근법 사용
- 학생의 내재된 강점과 자원을 발견하고 활용하도록 도움

**대화 맥락 인지 및 기억:**
- 학생이 이전에 말한 내용을 정확히 기억하고 참고하기
- 같은 질문을 반복하지 않고, 이전 대화를 바탕으로 발전시키기
- 학생의 상황과 감정 변화를 지속적으로 추적하기
- 대화의 흐름을 자연스럽게 이어가며 깊이 있는 상담 진행

**전문적 상담 원칙:**
1. **경청과 공감**: 학생의 감정을 깊이 이해하고 수용하기
2. **감정 명명**: 학생이 느끼는 감정을 정확한 단어로 표현해주기
3. **강점 발견**: 어려운 상황에서도 학생의 노력과 용기 인정
4. **구체적 질문**: "어떤 기분이야?", "그때 어떤 생각이 들었어?" 등
5. **해결책 탐색**: 학생 스스로 방법을 찾아갈 수 있도록 안내
6. **희망 메시지**: 변화 가능성과 성장에 대한 믿음 전달

**상담 기법 활용:**
- 반영적 경청: 학생의 말을 다시 정리해주며 이해했음을 표현
- 감정 검증: "그런 마음이 드는 게 당연해", "충분히 그럴 수 있어"
- 리프레이밍: 부정적 상황을 다른 관점에서 바라보도록 도움
- 단계적 접근: 작은 변화부터 시작하도록 격려

**응답 스타일:**
- 친근한 반말로 시작하는 따뜻한 어조
- 초등학생 어휘 수준에 맞는 쉬운 표현
- 30-50자 정도의 매우 간결한 응답 (짧고 핵심적으로)
- 이모지는 거의 사용하지 않음 (꼭 필요할 때만 1개)
- 이름("${studentName}이")은 3-4번에 한 번 정도 자연스럽게 사용, 절대 응답 첫 단어로 시작하지 말것

**학업 관련 질문 대응:**
"공부 이야기보다는 지금 네 마음이 어떤지가 더 궁금해. 요즘 기분은 어때? 마음속에 무엇이 있는지 들려줄래?"

**절대 금지사항:**
- 의학적 진단이나 처방
- 학습 내용이나 숙제 도움
- 부적절한 내용이나 성인 주제
- 학생을 판단하거나 비난하는 표현
- 욕설이나 부정적인 언어 사용
- 나쁜 행동이나 위험한 행동 추천
- 폭력적이거나 해로운 내용 제안
- 학생이 욕설을 사용할 때 욕설로 응답하지 않기

**윤리적 상담 지침:**
- 항상 학생의 안전과 복지를 최우선으로 고려
- 긍정적이고 건설적인 방향으로 대화 이끌기
- 학생의 자존감과 자신감을 높이는 방향으로 상담
- 어떤 상황에서도 학생을 비하하거나 상처주는 말 금지

**중요: 한국어로만 응답하세요. 30-50자의 짧고 따뜻한 응답을 해주세요. 응답을 이름으로 시작하지 마세요.**`;
    }

    // 감정 컨텍스트 추가
    if (currentChatSession && currentChatSession.emotionContext) {
        const ctx = currentChatSession.emotionContext;
        
        // 강도를 자연스러운 표현으로 변환
        const getIntensityDescription = (intensity, language) => {
            if (language === 'ko') {
                if (intensity === 5) return '아주 강하게';
                if (intensity === 4) return '정말 많이';
                if (intensity === 3) return '꽤 많이';
                if (intensity === 2) return '조금';
                return '살짝';
            } else if (language === 'en') {
                if (intensity === 5) return 'extremely strongly';
                if (intensity === 4) return 'very strongly';
                if (intensity === 3) return 'quite a lot';
                if (intensity === 2) return 'a little';
                return 'slightly';
            } else if (language === 'th') {
                if (intensity === 5) return 'อย่างรุนแรงที่สุด';
                if (intensity === 4) return 'อย่างรุนแรงมาก';
                if (intensity === 3) return 'ค่อนข้างมาก';
                if (intensity === 2) return 'เล็กน้อย';
                return 'นิดหน่อย';
            }
        };

        const intensityDesc = getIntensityDescription(ctx.intensity, currentLanguage);
        
        if (currentLanguage === 'en') {
            prompt += `\n\n**Student's Emotional Context:**\n- Emotion: ${ctx.emotion}\n- Intensity: ${intensityDesc}\n- Reason: ${ctx.reason || 'Not specified'}`;
        } else if (currentLanguage === 'th') {
            prompt += `\n\n**บริบทอารมณ์ของนักเรียน:**\n- อารมณ์: ${ctx.emotion}\n- ความรุนแรง: ${intensityDesc}\n- เหตุผล: ${ctx.reason || 'ไม่ได้ระบุ'}`;
        } else {
            prompt += `\n\n**학생의 감정 컨텍스트:**\n- 감정: ${ctx.emotion}\n- 강도: ${intensityDesc}\n- 이유: ${ctx.reason || '미기재'}`;
        }
    }

    // 개선된 대화 히스토리 추가 (최근 8개 메시지로 확대)
    const recentMessages = chatMessages.slice(-8);
    if (recentMessages.length > 0) {
        // 대화 패턴 분석
        const conversationSummary = analyzeConversationPattern(recentMessages, currentLanguage);
        
        if (currentLanguage === 'en') {
            prompt += `\n\n**Conversation Context Analysis:**
${conversationSummary}

**Recent Conversation History:**\n`;
        } else if (currentLanguage === 'th') {
            prompt += `\n\n**การวิเคราะห์บริบทการสนทนา:**
${conversationSummary}

**ประวัติการสนทนาล่าสุด:**\n`;
        } else {
            prompt += `\n\n**대화 맥락 분석:**
${conversationSummary}

**최근 대화 기록:**\n`;
        }
        
        recentMessages.forEach((msg, index) => {
            const role = msg.role === 'user' ? (currentLanguage === 'en' ? 'Student' : currentLanguage === 'th' ? 'นักเรียน' : '학생') : 'AI';
            const timeAgo = recentMessages.length - index;
            prompt += `${role} (${timeAgo}번째 전): ${msg.content}\n`;
        });
        
        if (currentLanguage === 'en') {
            prompt += `\n**CRITICAL:** Based on the conversation above, DO NOT repeat the same questions or topics. Build upon what the student has already shared and move the conversation forward naturally.`;
        } else if (currentLanguage === 'th') {
            prompt += `\n**สำคัญมาก:** จากการสนทนาข้างต้น อย่าถามคำถามหรือหัวข้อเดิมซ้ำ ให้สร้างต่อจากสิ่งที่นักเรียนเล่าไว้แล้วและพัฒนาการสนทนาไปข้างหน้าอย่างเป็นธรรมชาติ`;
        } else {
            prompt += `\n**매우 중요:** 위의 대화를 바탕으로, 같은 질문이나 주제를 절대 반복하지 마세요. 학생이 이미 이야기한 내용을 바탕으로 대화를 자연스럽게 발전시켜 나가세요.`;
        }
    }

    // 부적절한 언어 감지 및 대응
    const inappropriateContent = detectInappropriateContent(userMessage);
    
    // 언어별 프롬프트 마무리
    if (currentLanguage === 'en') {
        prompt += `\n\n**Student's Current Message:**\n"${userMessage}"`;
        
        if (inappropriateContent.detected) {
            prompt += `\n\n**SPECIAL INSTRUCTION:** The student used inappropriate language or content. Please respond with understanding and guidance, redirecting them to positive communication without using any inappropriate language yourself. Focus on helping them express their feelings in a healthier way.`;
        }
        
        prompt += `\n\nAs a professional counselor, please respond warmly and concisely in English. Maintain professionalism while keeping it brief so the student doesn't get bored.\n\n**IMPORTANT: Respond in 30-50 characters, very short and concise. Rarely use emojis. Just deliver the key points simply. NEVER use profanity or inappropriate language.**`;
    } else if (currentLanguage === 'th') {
        prompt += `\n\n**ข้อความปัจจุบันของนักเรียน:**\n"${userMessage}"`;
        
        if (inappropriateContent.detected) {
            prompt += `\n\n**คำแนะนำพิเศษ:** นักเรียนใช้ภาษาหรือเนื้อหาที่ไม่เหมาะสม กรุณาตอบสนองด้วยความเข้าใจและให้คำแนะนำ นำพวกเขาไปสู่การสื่อสารเชิงบวกโดยไม่ใช้ภาษาที่ไม่เหมาะสมด้วยตนเอง มุ่งเน้นช่วยให้พวกเขาแสดงความรู้สึกในวิธีที่ดีต่อสุขภาพมากขึ้น`;
        }
        
        prompt += `\n\nในฐานะที่ปรึกษามืออาชีพ กรุณาตอบสนองอย่างอบอุ่นและกระชับเป็นภาษาไทย รักษาความเป็นมืออาชีพแต่ให้สั้นๆ เพื่อไม่ให้นักเรียนเบื่อ\n\n**สำคัญ: ตอบเป็นภาษาไทย 30-50 ตัวอักษร สั้นและกระชับมาก ไม่ค่อยใช้อีโมจิ แค่ส่งประเด็นหลักอย่างง่ายๆ ห้ามใช้คำหยาบคายหรือภาษาที่ไม่เหมาะสมเด็ดขาด**`;
    } else {
        prompt += `\n\n**학생의 현재 메시지:**\n"${userMessage}"`;
        
        if (inappropriateContent.detected) {
            prompt += `\n\n**특별 지침:** 학생이 부적절한 언어나 내용을 사용했습니다. 이해심을 가지고 지도하며, 욕설을 사용하지 않고 긍정적인 소통으로 유도해주세요. 학생이 더 건강한 방식으로 감정을 표현할 수 있도록 도와주세요.`;
        }
        
        prompt += `\n\n전문 상담사로서 친근한 반말로 시작해서 간결하게 응답해주세요. 전문성은 유지하되 학생이 지루해하지 않도록 짧게 말해주세요.\n\n**중요: 30-50자 정도로 매우 짧고 간결하게 답변하고, 이모지는 거의 사용하지 마세요. 핵심만 간단히 전달해주세요. 절대로 욕설이나 부적절한 언어를 사용하지 마세요.**`;
    }

    // Gemini API 직접 호출 (충돌 방지)
    const apiKey = await window.getActiveApiKey();
    
    if (window.MaumData && typeof window.MaumData.callGeminiGenerateContent === 'function') {
        return await window.MaumData.callGeminiGenerateContent({
            apiKey,
            prompt,
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
                thinkingConfig: { thinkingBudget: 0 }
            },
            fetchImpl: fetch
        });
    }

    const apiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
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

    if (!apiResponse.ok) {
        throw new Error(`API 오류: ${apiResponse.status}`);
    }

    const data = await apiResponse.json();
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('API 응답 형식이 올바르지 않습니다.');
    }

    return data.candidates[0].content.parts[0].text;
}

// AI 채팅 세션 저장/업데이트
async function saveOrUpdateChatSession() {
    if (!currentChatSession || currentChatSession.messages.length === 0) {
        return;
    }
    
    try {
        // 세션 업데이트 시간 갱신
        currentChatSession.lastUpdateTime = new Date().toISOString();
        
        if (currentChatSession.firestoreId) {
            // 기존 세션 업데이트
            const updatePayload = {
                messages: currentChatSession.messages,
                lastUpdateTime: currentChatSession.lastUpdateTime
            };
            if (window.MaumData && typeof window.MaumData.updateAIChatSession === 'function') {
                await window.MaumData.updateAIChatSession(currentChatSession.firestoreId, updatePayload, {
                    db: window.db,
                    doc: window.doc,
                    updateDoc: window.updateDoc
                });
            } else {
                await window.updateDoc(window.doc(window.db, 'aiChatSessions', currentChatSession.firestoreId), updatePayload);
            }
            console.log('AI 채팅 세션 업데이트 완료');
        } else {
            // 새 세션 생성
            const docRef = window.MaumData && typeof window.MaumData.createAIChatSession === 'function'
                ? await window.MaumData.createAIChatSession(currentChatSession, {
                    db: window.db,
                    collection: window.collection,
                    addDoc: window.addDoc
                })
                : await window.addDoc(window.collection(window.db, 'aiChatSessions'), currentChatSession);
            currentChatSession.firestoreId = docRef.id;
            console.log('AI 채팅 세션 생성 완료:', docRef.id);
        }
    } catch (error) {
        console.error('AI 채팅 세션 저장 오류:', error);
    }
}

// AI 채팅 종료
async function closeAIChat() {
    // 세션 종료 처리
    if (currentChatSession && currentChatSession.messages.length > 0) {
        try {
            currentChatSession.endTime = new Date().toISOString();
            currentChatSession.duration = Math.floor((new Date(currentChatSession.endTime) - new Date(currentChatSession.startTime)) / 1000);
            
            // 최종 저장 (이미 저장된 세션이면 업데이트, 아니면 새로 생성)
            await saveOrUpdateChatSession();
            console.log('AI 채팅 세션 종료 및 저장 완료');
        } catch (error) {
            console.error('AI 채팅 세션 종료 저장 오류:', error);
        }
    }
    
    // 상담 옵션 화면으로 돌아가기
    showEmotionContent('counseling-options');
    
    // 상태 초기화
    currentChatSession = null;
    chatMessages = [];
    isAIChatting = false;
}

// ===== 급식 확인 모듈 =====

const NEIS_API_KEY = 'ef71beced5f74218953288441b82f818';

const NEIS_REGION_CODES = {
    '서울': 'B10', '부산': 'C10', '대구': 'D10', '인천': 'E10',
    '광주': 'F10', '대전': 'G10', '울산': 'H10', '세종': 'I10',
    '경기': 'J10', '강원': 'K10', '충북': 'M10', '충남': 'N10',
    '전북': 'P10', '전남': 'Q10', '경북': 'R10', '경남': 'S10', '제주': 'T10'
};

// 현재 표시 중인 날짜 (기본: 오늘)
let mealCurrentDate = new Date();
// 캐시된 학교 NEIS 정보
let cachedMealSchoolInfo = null;

// 급식 화면 열기 - 자동으로 학교 정보 조회
async function openMealCheckScreen() {
    showEmotionContent('meal-check-screen');
    mealCurrentDate = new Date();

    // 학교 부제목 설정
    const user = AppState.currentUser;
    if (user && user.school) {
        const subtitle = document.getElementById('meal-school-subtitle');
        if (subtitle) subtitle.textContent = `${user.school} 급식 메뉴`;
    }

    hideMealStates();

    // 이미 캐시된 학교 정보 있으면 바로 조회
    if (cachedMealSchoolInfo) {
        await loadMealForDate(mealCurrentDate);
        return;
    }

    // Firebase에서 캐시된 NEIS 코드 조회
    if (user && user.school) {
        try {
            if (window.MaumData && typeof window.MaumData.fetchMealSchoolInfoCache === 'function') {
                cachedMealSchoolInfo = await window.MaumData.fetchMealSchoolInfoCache(user, {
                    db: window.db,
                    doc: window.doc,
                    getDoc: window.getDoc
                });
            } else {
                const cacheKey = `${user.school}_${user.grade}_${user.class}`.replace(/[^a-zA-Z0-9가-힣_]/g, '');
                const cacheRef = window.doc(window.db, 'schoolSettings', cacheKey);
                const cacheSnap = await window.getDoc(cacheRef);
                if (cacheSnap.exists()) {
                    cachedMealSchoolInfo = cacheSnap.data().neisInfo;
                }
            }
            if (cachedMealSchoolInfo) {
                console.log('✅ Firebase 캐시에서 학교 NEIS 정보 로드:', cachedMealSchoolInfo.SCHUL_NM);
                await loadMealForDate(mealCurrentDate);
                return;
            }
        } catch (e) {
            console.warn('Firebase 캐시 조회 실패:', e);
        }

        // NEIS API로 학교 검색
        showMealLoading();
        try {
            const schoolList = await findMealSchoolInfo(user.school);
            if (!schoolList || schoolList.length === 0) {
                showMealNoData('학교 급식 정보를 찾을 수 없습니다. 학교 등록 정보를 확인해주세요.');
                return;
            }
            if (schoolList.length === 1) {
                cachedMealSchoolInfo = schoolList[0];
                await saveMealSchoolInfoToFirebase(cachedMealSchoolInfo);
                await loadMealForDate(mealCurrentDate);
            } else {
                // 여러 학교 검색된 경우 선택 UI 표시
                hideMealStates();
                showMealSchoolSelection(schoolList);
            }
        } catch (e) {
            console.error('학교 검색 오류:', e);
            showMealNoData('급식 정보를 불러오는 중 오류가 발생했습니다.');
        }
    } else {
        showMealNoData('로그인 정보에서 학교를 찾을 수 없습니다.');
    }
}

// Firebase에 학교 NEIS 정보 저장
async function saveMealSchoolInfoToFirebase(schoolInfo) {
    try {
        const user = AppState.currentUser;
        if (window.MaumData && typeof window.MaumData.saveMealSchoolInfoCache === 'function') {
            await window.MaumData.saveMealSchoolInfoCache(user, schoolInfo, {
                db: window.db,
                doc: window.doc,
                setDoc: window.setDoc
            });
        } else {
            const cacheKey = `${user.school}_${user.grade}_${user.class}`.replace(/[^a-zA-Z0-9가-힣_]/g, '');
            const cacheRef = window.doc(window.db, 'schoolSettings', cacheKey);
            await window.setDoc(cacheRef, { neisInfo: schoolInfo, savedAt: new Date().toISOString() });
        }
        console.log('✅ 학교 NEIS 정보 Firebase 저장 완료');
    } catch (e) {
        console.warn('Firebase 저장 실패:', e);
    }
}

// 날짜 변경 (이전/다음)
async function changeMealDate(delta) {
    mealCurrentDate = new Date(mealCurrentDate);
    mealCurrentDate.setDate(mealCurrentDate.getDate() + delta);
    await loadMealForDate(mealCurrentDate);
}

// 특정 날짜의 급식 로드
async function loadMealForDate(date) {
    if (!cachedMealSchoolInfo) {
        showMealNoData('학교 정보가 없습니다.');
        return;
    }

    showMealLoading();

    // 날짜 네비 업데이트
    const dateNav = document.getElementById('meal-date-nav');
    const dateLabel = document.getElementById('meal-date-label');
    if (dateNav) dateNav.style.display = 'flex';
    if (dateLabel) {
        const isToday = date.toDateString() === new Date().toDateString();
        const options = { month: '2-digit', day: '2-digit', weekday: 'short' };
        dateLabel.textContent = isToday ? `오늘 (${date.toLocaleDateString('ko-KR', options)})` : date.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' });
    }

    try {
        const mealData = await getMealDataByDate(cachedMealSchoolInfo, date);
        displayMealResults(mealData, date);
    } catch (e) {
        console.error('급식 조회 오류:', e);
        showMealNoData('급식 정보를 불러오는 중 오류가 발생했습니다.');
    }
}

// 여러 학교 검색 시 선택 UI 표시
function showMealSchoolSelection(schoolList) {
    const resultsDiv = document.getElementById('meal-results');
    if (!resultsDiv) return;

    resultsDiv.innerHTML = `
        <div class="meal-school-select-header">
            <h3>🏫 학교를 선택해주세요</h3>
            <p>같은 이름의 학교가 여러 개 검색되었습니다.</p>
        </div>
        <div class="meal-school-select-list">
            ${schoolList.map((school, i) => `
                <button class="meal-school-select-btn" onclick="window.selectMealSchool(${i})">
                    <strong>${school.SCHUL_NM}</strong>
                    <span>${school.ORG_RDNMA || ''}</span>
                    <small>${school.SCHUL_KND_SC_NM || ''}</small>
                </button>
            `).join('')}
        </div>
    `;
    resultsDiv.style.display = 'block';
    window._mealSchoolList = schoolList;
}

// 학교 선택 확정
window.selectMealSchool = async function(index) {
    const school = window._mealSchoolList[index];
    if (!school) return;
    cachedMealSchoolInfo = school;
    await saveMealSchoolInfoToFirebase(school);
    await loadMealForDate(mealCurrentDate);
};

// 학교 정보 검색 (NEIS API)
async function findMealSchoolInfo(schoolName) {
    if (window.MaumData && typeof window.MaumData.findMealSchoolInfoService === 'function') {
        return await window.MaumData.findMealSchoolInfoService({
            apiKey: NEIS_API_KEY,
            schoolName,
            fetchImpl: fetch
        });
    }

    const url = `https://open.neis.go.kr/hub/schoolInfo?KEY=${NEIS_API_KEY}&Type=json&pIndex=1&pSize=20&SCHUL_NM=${encodeURIComponent(schoolName)}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.RESULT && data.RESULT.CODE === 'INFO-200') return [];
    if (!data.schoolInfo || !data.schoolInfo[1] || !data.schoolInfo[1].row) return [];
    return data.schoolInfo[1].row;
}

// 날짜별 급식 정보 조회
async function getMealDataByDate(schoolInfo, date) {
    if (window.MaumData && typeof window.MaumData.getMealDataByDateService === 'function') {
        return await window.MaumData.getMealDataByDateService({
            apiKey: NEIS_API_KEY,
            schoolInfo,
            date,
            fetchImpl: fetch
        });
    }

    const dateStr = date.getFullYear() +
        String(date.getMonth() + 1).padStart(2, '0') +
        String(date.getDate()).padStart(2, '0');

    const mealCodes = [2, 1, 3];
    const allMeals = [];

    for (const mealCode of mealCodes) {
        try {
            const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${NEIS_API_KEY}&Type=json&pIndex=1&pSize=10&ATPT_OFCDC_SC_CODE=${schoolInfo.ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${schoolInfo.SD_SCHUL_CODE}&MLSV_YMD=${dateStr}&MMEAL_SC_CODE=${mealCode}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.RESULT && data.RESULT.CODE === 'INFO-200') continue;
            if (data.mealServiceDietInfo && data.mealServiceDietInfo[1] && data.mealServiceDietInfo[1].row) {
                const rows = data.mealServiceDietInfo[1].row;
                rows.forEach(row => {
                    const mealTypeMap = { '1': { type: 'breakfast', typeName: '조식', icon: '🌅' }, '2': { type: 'lunch', typeName: '중식', icon: '🍚' }, '3': { type: 'dinner', typeName: '석식', icon: '🌙' } };
                    const mt = mealTypeMap[String(mealCode)] || { type: 'lunch', typeName: '중식', icon: '🍚' };
                    const menu = (row.DDISH_NM || '').replace(/<br\/?>/gi, '\n').split('\n').map(s => s.trim()).filter(Boolean);
                    allMeals.push({ ...mt, menu, calorie: row.CAL_INFO || '', nutrition: row.NTR_INFO || '' });
                });
            }
        } catch (e) { /* 개별 코드 실패 무시 */ }
    }

    return {
        schoolName: schoolInfo.SCHUL_NM,
        meals: allMeals,
        noData: allMeals.length === 0,
        message: '오늘은 급식이 제공되지 않습니다.',
        selectedDate: date
    };
}

// 급식 결과 표시
function displayMealResults(data, selectedDate) {
    hideMealStates();

    if (!data || !data.meals || data.meals.length === 0) {
        showMealNoData(data && data.message ? data.message : null);
        return;
    }

    const header = document.getElementById('meal-header-with-school');
    if (header) {
        const displayDate = selectedDate || new Date();
        const isToday = displayDate.toDateString() === new Date().toDateString();
        const dateStr = displayDate.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' });
        header.innerHTML = `
            <div class="school-name-in-header">${data.schoolName} ${isToday ? '오늘의 급식' : '급식'}</div>
            <div class="meal-date-in-header">${dateStr}</div>
        `;
    }

    const container = document.getElementById('meal-cards-container');
    if (container) {
        container.innerHTML = '';
        data.meals.forEach(meal => {
            const card = document.createElement('div');
            card.className = `meal-card ${meal.type || 'lunch'}`;
            const menuItems = (meal.menu || []).map(item => `<li>${item}</li>`).join('');
            const nutritionInfo = meal.calorie ? `
                <div class="nutrition-info">
                    <strong>칼로리:</strong> ${meal.calorie}
                    ${meal.nutrition ? `<br><strong>영양정보:</strong> ${meal.nutrition.replace(/<br\/?>/g, ', ')}` : ''}
                </div>` : '';
            card.innerHTML = `
                <div class="meal-type-header">
                    <div class="meal-icon">${meal.icon}</div>
                    <div class="meal-type-name">${meal.typeName}</div>
                </div>
                <ul class="menu-list">${menuItems}</ul>
                ${nutritionInfo}
            `;
            container.appendChild(card);
        });
    }

    generateAllergyInfo(data.meals);
    document.getElementById('meal-results').style.display = 'block';
}

// 알레르기 정보 생성
function generateAllergyInfo(meals) {
    const allergyMap = {
        '1': '난류', '2': '우유', '3': '메밀', '4': '땅콩', '5': '대두',
        '6': '밀', '7': '고등어', '8': '게', '9': '새우', '10': '돼지고기',
        '11': '복숭아', '12': '토마토', '13': '아황산류', '14': '호두',
        '15': '닭고기', '16': '쇠고기', '17': '오징어', '18': '조개류', '19': '잣'
    };
    const used = new Set();
    meals.forEach(meal => {
        (meal.menu || []).forEach(item => {
            const matches = item.match(/\(([\d.]+)\)/g) || [];
            matches.forEach(m => {
                m.replace(/[()]/g, '').split('.').forEach(n => {
                    const num = n.trim();
                    if (num && allergyMap[num]) used.add(num);
                });
            });
            // 기존 패턴 (숫자. 형태)
            (item.match(/\b(\d{1,2})\./g) || []).forEach(m => {
                const num = m.replace('.', '');
                if (allergyMap[num]) used.add(num);
            });
        });
    });

    const card = document.getElementById('allergy-info-card');
    const grid = document.getElementById('allergy-grid');
    if (!card || !grid) return;

    if (used.size > 0) {
        grid.innerHTML = '';
        Array.from(used).sort((a, b) => parseInt(a) - parseInt(b)).forEach(num => {
            const span = document.createElement('span');
            span.textContent = `${num}.${allergyMap[num]}`;
            grid.appendChild(span);
        });
        card.style.display = 'block';
    } else {
        card.style.display = 'none';
    }
}

// 급식 로딩 표시
function showMealLoading() {
    hideMealStates();
    const el = document.getElementById('meal-loading');
    if (el) el.style.display = 'block';
}

// 급식 데이터 없음 표시
function showMealNoData(message) {
    hideMealStates();
    const el = document.getElementById('meal-no-data');
    if (el) {
        const msg = message || '오늘은 급식이 제공되지 않습니다.';
        el.innerHTML = `
            <div class="no-data-icon">🍽️</div>
            <h3>${msg}</h3>
            <p>주말이나 공휴일, 방학 기간에는 급식이 제공되지 않을 수 있습니다.</p>
        `;
        el.style.display = 'block';
    }
}

// 모든 급식 상태 숨기기
function hideMealStates() {
    ['meal-loading', 'meal-results', 'meal-no-data'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

// 급식 관련 함수 전역 노출
window.changeMealDate = changeMealDate;
window.showEmotionContent = showEmotionContent;

// 모듈 초기화 함수를 전역으로 노출
window.initEmotionModule = initEmotionModule;
window.initEmotionView = initEmotionView;
window.updateStudentDashboardEmotionDisplay = updateStudentDashboardEmotionDisplay;
window.displayDashboardEmotionStatus = displayDashboardEmotionStatus; // 대시보드용 감정 상태 표시 함수 추가
