/**
 * 마음탐험대 - SCT 모듈 (생각탐험수첩)
 * 문장 완성 검사(Sentence Completion Test) 구현
 */

const AppState = new Proxy({}, {
    get(_target, prop) {
        return window.AppState?.[prop];
    },
    set(_target, prop, value) {
        if (!window.AppState) {
            window.AppState = {};
        }
        window.AppState[prop] = value;
        return true;
    }
});

const collection = (...args) => window.collection(...args);
const query = (...args) => window.query(...args);
const where = (...args) => window.where(...args);
const getDocs = (...args) => window.getDocs(...args);
const getDoc = (...args) => window.getDoc(...args);
const addDoc = (...args) => window.addDoc(...args);
const updateDoc = (...args) => window.updateDoc(...args);
const doc = (...args) => window.doc(...args);
const orderBy = (...args) => window.orderBy(...args);
const limit = (...args) => window.limit(...args);
const t = (...args) => typeof window.t === 'function' ? window.t(...args) : args[1] || args[0];
const showAlert = (...args) => typeof window.showAlert === 'function' ? window.showAlert(...args) : window.alert(args[0]);
const showLoading = (...args) => typeof window.showLoading === 'function' ? window.showLoading(...args) : undefined;
const hideLoading = (...args) => typeof window.hideLoading === 'function' ? window.hideLoading(...args) : undefined;

// 전역에서 AppState를 안전하게 참조하는 헬퍼 함수 추가
function getSafeAppState() {
    if (!window.AppState) {
        console.warn('⚠️ AppState가 아직 초기화되지 않음');
        return {
            currentUser: null,
            currentTestId: null,
            previousScreen: null,
            currentScreen: null,
            apiKey: 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg'
        };
    }
    return window.AppState;
}

// 안전한 사용자 정보 가져오기
function getSafeUserInfo() {
    const appState = getSafeAppState();
    return {
        school: appState.currentUser?.school || '',
        grade: appState.currentUser?.grade || '3',
        class: appState.currentUser?.class || '',
        number: appState.currentUser?.number || '',
        name: appState.currentUser?.name || '탐험가',
        userType: appState.currentUser?.userType || 'student',
        gender: appState.currentUser?.gender || 'unknown'
    };
}

// 🆕 통일된 API 키 가져오기 (비동기)
async function getSafeApiKey() {
    try {
        const apiKey = await window.getActiveApiKey();
        return apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    } catch (error) {
        console.warn('API 키 조회 실패, 기본 키 사용:', error);
        return 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }
}

// 다국어 지원 커스텀 알림 함수 (SCT용)
function showSctAlert(message, isReflectionAlert = false, emptyFields = [], alertType = 'incompleteAlert') {
    // 현재 언어 확인
    const currentLang = window.I18n?.currentLanguage || 'ko';
    
    // 번역 함수 가져오기
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }
    
    // 성찰일기 알림인 경우 메시지를 다시 구성
    if (isReflectionAlert && emptyFields.length > 0) {
        // 하드코딩 번역 (번역 시스템 문제 해결용)
        const hardcodedTranslations = {
            'ko': {
                'incompleteAlert': '📝 성찰일기를 모두 작성해야 검사가 완료됩니다!',
                'incompleteReturnAlert': '📝 성찰일기를 모두 작성해야 돌아갈 수 있습니다!',
                'incompleteSaveAlert': '📝 성찰일기를 모두 작성해야 저장됩니다!',
                'requiredItems': '작성이 필요한 항목:',
                'minCharacters': '각 항목마다 최소 5자 이상 작성해주세요.'
            },
            'en': {
                'incompleteAlert': '📝 You must complete all reflection journal entries to finish the test!',
                'incompleteReturnAlert': '📝 You must complete all reflection journal entries to go back!',
                'incompleteSaveAlert': '📝 You must complete all reflection journal entries to save!',
                'requiredItems': 'Items that need to be completed:',
                'minCharacters': 'Please write at least 5 characters for each item.'
            },
            'th': {
                'incompleteAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อให้การทดสอบเสร็จสิ้น!',
                'incompleteReturnAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อกลับไป!',
                'incompleteSaveAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อบันทึก!',
                'requiredItems': 'รายการที่ต้องเขียนให้เสร็จ:',
                'minCharacters': 'กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ'
            }
        };
        
        const getHardcodedText = (key) => {
            return hardcodedTranslations[currentLang]?.[key] || hardcodedTranslations['ko']?.[key] || key;
        };
        
        // 알림 타입에 따라 다른 메시지 사용 (하드코딩 버전)
        let mainAlert;
        if (alertType === 'incompleteReturnAlert') {
            mainAlert = getHardcodedText('incompleteReturnAlert');
        } else if (alertType === 'incompleteSaveAlert') {
            mainAlert = getHardcodedText('incompleteSaveAlert');
        } else {
            mainAlert = getHardcodedText('incompleteAlert');
        }
        
        const requiredItems = getHardcodedText('requiredItems');
        const minCharacters = getHardcodedText('minCharacters');
        
        message = `${mainAlert}\n\n${requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${minCharacters}`;
    }

    // 기존 알림이 있으면 제거
    const existingAlert = document.getElementById('sct-custom-alert');
    if (existingAlert) {
        existingAlert.remove();
    }

    // 커스텀 알림 팝업 생성
    const alertOverlay = document.createElement('div');
    alertOverlay.id = 'sct-custom-alert';
    alertOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        animation: alertFadeIn 0.3s ease;
    `;

    const alertBox = document.createElement('div');
    alertBox.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 15px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        max-width: 400px;
        min-width: 300px;
        text-align: center;
        animation: alertFadeIn 0.3s ease;
    `;

    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
        margin-bottom: 20px;
        font-size: 16px;
        line-height: 1.5;
        color: #333;
    `;
    // 줄바꿈 처리: \n을 <br>로 변환
    messageDiv.innerHTML = message.replace(/\n/g, '<br>');

    const confirmButton = document.createElement('button');
    confirmButton.style.cssText = `
        background: #007bff;
        color: white;
        border: none;
        padding: 10px 25px;
        border-radius: 8px;
        font-size: 14px;
        cursor: pointer;
        transition: background-color 0.3s ease;
    `;
    // 확인 버튼 텍스트 (하드코딩 버전)
    const confirmTexts = {
        'ko': '확인',
        'en': 'Confirm',
        'th': 'ยืนยัน'
    };
    confirmButton.textContent = confirmTexts[currentLang] || confirmTexts['ko'];
    
    confirmButton.addEventListener('click', function() {
        alertOverlay.remove();
    });

    confirmButton.addEventListener('mouseenter', function() {
        this.style.background = '#0056b3';
    });

    confirmButton.addEventListener('mouseleave', function() {
        this.style.background = '#007bff';
    });

    alertBox.appendChild(messageDiv);
    alertBox.appendChild(confirmButton);
    alertOverlay.appendChild(alertBox);
    document.body.appendChild(alertOverlay);

    // CSS 애니메이션 추가
    if (!document.getElementById('sct-alert-animation-styles')) {
        const style = document.createElement('style');
        style.id = 'sct-alert-animation-styles';
        style.textContent = `
            @keyframes alertFadeIn {
                from { opacity: 0; transform: scale(0.7); }
                to { opacity: 1; transform: scale(1); }
            }
        `;
        document.head.appendChild(style);
    }

    // ESC 키로 닫기
    const handleEscape = function(event) {
        if (event.key === 'Escape') {
            alertOverlay.remove();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);

    // 오버레이 클릭으로 닫기
    alertOverlay.addEventListener('click', function(event) {
        if (event.target === alertOverlay) {
            alertOverlay.remove();
        }
    });
}

// SCT 문항 데이터베이스 - 공식 문항지 기반 48문항
const sctQuestions = [
    // 가족 영역 (12문항)
    { id: 1, text: "우리 엄마는", category: "family", interpretKey: ["양육태도", "모성관계", "애착"] },
    { id: 2, text: "우리 아빠는", category: "family", interpretKey: ["부성관계", "권위인식", "역할모델"] },
    { id: 3, text: "다른 가정과 비교해서 우리 집은", category: "family", interpretKey: ["가족자긍심", "비교의식", "가족만족도"] },
    { id: 4, text: "가족들과 함께 있을 때 나는", category: "family", interpretKey: ["가족소속감", "편안함", "가족역동"] },
    { id: 5, text: "우리 가족에서 가장 좋은 점은", category: "family", interpretKey: ["가족강점", "긍정인식", "가족가치"] },
    { id: 6, text: "집에서 가장 편안할 때는", category: "family", interpretKey: ["안전감", "휴식", "가정환경"] },
    { id: 7, text: "부모님이 화를 내실 때 나는", category: "family", interpretKey: ["갈등대처", "권위수용", "감정조절"] },
    { id: 8, text: "우리 집에서 가장 힘든 일은", category: "family", interpretKey: ["가족스트레스", "문제인식", "대처방식"] },
    { id: 9, text: "형제자매들과 나는", category: "family", interpretKey: ["형제관계", "경쟁협력", "소속감"] },
    { id: 10, text: "가족 여행을 갈 때 나는", category: "family", interpretKey: ["가족활동", "기대감", "참여도"] },
    { id: 11, text: "집안일을 도울 때", category: "family", interpretKey: ["책임감", "참여의식", "가족기여"] },
    { id: 12, text: "우리 가족의 규칙은", category: "family", interpretKey: ["규범인식", "가족구조", "규칙수용"] },

    // 사회 영역 (12문항)
    { id: 13, text: "내 친구들은", category: "social", interpretKey: ["또래관계", "사회성", "친구인식"] },
    { id: 14, text: "다른 사람들은 나를", category: "social", interpretKey: ["타인시선", "사회적자아", "인정욕구"] },
    { id: 15, text: "새로운 친구를 사귈 때 나는", category: "social", interpretKey: ["사회적접근", "관계형성", "적극성"] },
    { id: 16, text: "친구들과 싸웠을 때", category: "social", interpretKey: ["갈등해결", "관계회복", "사회적기술"] },
    { id: 17, text: "혼자 있을 때 나는", category: "social", interpretKey: ["고독감", "자기충족", "독립성"] },
    { id: 18, text: "다른 아이들이 나를 놀릴 때", category: "social", interpretKey: ["괴롭힘대처", "자아보호", "사회적압박"] },
    { id: 19, text: "친구들과 놀 때 가장 재미있는 것은", category: "social", interpretKey: ["사회적즐거움", "놀이선호", "관계만족"] },
    { id: 20, text: "어른들과 이야기할 때 나는", category: "social", interpretKey: ["세대간소통", "예의", "성인관계"] },
    { id: 21, text: "친구가 도움을 요청하면", category: "social", interpretKey: ["도움행동", "공감능력", "친사회성"] },
    { id: 22, text: "모르는 사람을 만나면", category: "social", interpretKey: ["낯선상황", "사회불안", "적응력"] },
    { id: 23, text: "친구들에게 인기가 많은 아이는", category: "social", interpretKey: ["인기요인", "사회적가치", "비교의식"] },
    { id: 24, text: "단체 활동을 할 때 나는", category: "social", interpretKey: ["집단참여", "협동성", "리더십"] },

    // 학교 영역 (12문항)
    { id: 25, text: "학교에서 나는", category: "school", interpretKey: ["학교적응", "학교생활", "자아상"] },
    { id: 26, text: "우리 선생님은", category: "school", interpretKey: ["교사관계", "권위인식", "지지체계"] },
    { id: 27, text: "수업 시간에 나는", category: "school", interpretKey: ["학습태도", "집중력", "참여도"] },
    { id: 28, text: "시험을 볼 때", category: "school", interpretKey: ["평가불안", "성취압박", "시험태도"] },
    { id: 29, text: "숙제를 할 때 나는", category: "school", interpretKey: ["학습습관", "책임감", "자기관리"] },
    { id: 30, text: "학교에서 가장 좋아하는 시간은", category: "school", interpretKey: ["학교선호", "즐거움", "만족도"] },
    { id: 31, text: "공부가 어려울 때", category: "school", interpretKey: ["학습어려움", "좌절대처", "학습동기"] },
    { id: 32, text: "발표를 해야 할 때 나는", category: "school", interpretKey: ["발표불안", "자신감", "표현력"] },
    { id: 33, text: "성적표를 받을 때", category: "school", interpretKey: ["성적인식", "성취감", "평가수용"] },
    { id: 34, text: "학교에서 가장 힘든 일은", category: "school", interpretKey: ["학교스트레스", "어려움", "도전과제"] },
    { id: 35, text: "우리 반 친구들은", category: "school", interpretKey: ["학급분위기", "소속감", "집단인식"] },
    { id: 36, text: "방학이 되면", category: "school", interpretKey: ["휴식기대", "자유시간", "계획성"] },

    // 자기 영역 (12문항)
    { id: 37, text: "내가 가장 행복할 때는", category: "self", interpretKey: ["행복조건", "긍정정서", "만족감"] },
    { id: 38, text: "내가 어려워하는 것은", category: "self", interpretKey: ["어려움인식", "도전영역", "취약점"] },
    { id: 39, text: "내가 가장 잘하는 것은", category: "self", interpretKey: ["자기효능감", "강점인식", "자신감"] },
    { id: 40, text: "나의 꿈은", category: "self", interpretKey: ["미래계획", "포부", "희망"] },
    { id: 41, text: "내가 가장 무서워하는 것은", category: "self", interpretKey: ["두려움", "불안요인", "취약성"] },
    { id: 42, text: "어른이 되면 나는", category: "self", interpretKey: ["미래자아", "성장기대", "발전계획"] },
    { id: 43, text: "내가 바꾸고 싶은 것은", category: "self", interpretKey: ["변화욕구", "자기개선", "성장의지"] },
    { id: 44, text: "나만의 특별한 점은", category: "self", interpretKey: ["독특성", "자아정체성", "자기가치"] },
    { id: 45, text: "힘들 때 나는", category: "self", interpretKey: ["스트레스대처", "회복력", "지지체계"] },
    { id: 46, text: "내가 가장 자랑스러울 때는", category: "self", interpretKey: ["자긍심", "성취감", "자아존중"] },
    { id: 47, text: "밤에 잠자리에 들면서 나는", category: "self", interpretKey: ["내적성찰", "하루정리", "정서상태"] },
    { id: 48, text: "나는 다른 사람들보다", category: "self", interpretKey: ["비교의식", "상대적평가", "자아비교"] }
];

// SCT 모듈 상태 관리
const SCTState = {
    isInitialized: false,
    currentQuestionIndex: 0,
    answers: {},
    selectedQuestions: [],
    analysisResults: null,
    isAnalyzing: false
};

// 전역 상태 관리
window.SCTState = SCTState;

// SCT 모듈 초기화
function initSctModule() {
    console.log('🔧 SCT 모듈 초기화 시작, 현재 상태:', SCTState.isInitialized);
    
    // AppState가 아직 로드되지 않은 경우 대기
    if (!window.AppState) {
        console.log('⏳ AppState 로드 대기 중... (SCT 모듈)');
        
        // 최대 10초까지 대기
        let attempts = 0;
        const maxAttempts = 20; // 500ms * 20 = 10초
        
        const waitForAppState = () => {
            attempts++;
            
            if (window.AppState) {
                console.log('✅ AppState 로드 완료, SCT 모듈 초기화 재개');
                proceedWithSctInit();
            } else if (attempts < maxAttempts) {
                setTimeout(waitForAppState, 500);
            } else {
                console.warn('⚠️ AppState 로드 시간 초과, 기본값으로 SCT 모듈 초기화');
                proceedWithSctInit();
            }
        };
        
        waitForAppState();
        return;
    }
    
    // AppState가 준비된 경우 바로 초기화
    proceedWithSctInit();
}

function proceedWithSctInit() {
    console.log('🚀 SCT 모듈 실제 초기화 진행, 현재 상태:', SCTState.isInitialized);
    
    // 이미 초기화된 경우에도 이벤트 설정은 다시 실행 (안정성 향상)
    if (SCTState.isInitialized) {
        console.log('🔧 SCT 모듈 이미 초기화됨, 이벤트만 재설정');
        setupSctEvents(); // 이벤트 재설정으로 안정성 향상
        return;
    }
    
    try {
        // 중복 저장 방지 플래그 초기화
        SCTState.alreadySaved = false;
        SCTState.savedTestId = null;
        
        // 이벤트 설정
        setupSctEvents();
        
        // 초기화 완료 표시
        SCTState.isInitialized = true;
        
        console.log('✅ SCT 모듈 초기화 완료');
        
    } catch (error) {
        console.error('🔧 SCT 모듈 초기화 오류:', error);
        // 오류가 발생해도 다음 번에 다시 시도할 수 있도록
        SCTState.isInitialized = false;
    }
}

// SCT 관련 이벤트 설정
function setupSctEvents() {
    console.log('🔧 SCT 이벤트 설정 시작, DOM 상태:', document.readyState);
    
    // AppState가 없으면 경고만 표시하고 계속 진행
    if (!window.AppState) {
        console.warn('⚠️ SCT 이벤트 설정 시 AppState가 없음, 기본 동작으로 진행');
    }
    
    // 시작 버튼 (중복 방지 및 안정화)
    const startSctBtn = document.getElementById('start-sct');
    if (startSctBtn) {
        // 기존 이벤트 리스너 제거 (중복 방지)
        if (startSctBtn.hasAttribute('data-event-bound')) {
            console.log('🔧 기존 시작 버튼 이벤트 리스너 제거');
            startSctBtn.removeEventListener('click', startSctTest);
        }
        
        // 새로운 이벤트 리스너 추가
        startSctBtn.setAttribute('data-event-bound', 'true');
        startSctBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🔧 SCT 시작하기 버튼 클릭됨');
            
            // 버튼 비활성화 (중복 클릭 방지)
            startSctBtn.disabled = true;
            const startingText = typeof window.t === 'function' ? window.t('sct.question.starting') : '시작하는 중...';
            startSctBtn.textContent = startingText;
            
            try {
                startSctTest();
            } catch (error) {
                console.error('SCT 시작 오류:', error);
                // 오류 발생 시 버튼 복구
                startSctBtn.disabled = false;
                const startButtonText = typeof window.t === 'function' ? window.t('sct.intro.startButton') : '시작하기';
                startSctBtn.textContent = startButtonText;
                showSctAlert('검사를 시작할 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
            }
        });
        console.log('🔧 SCT 시작 버튼 이벤트 리스너 등록 완료');
    } else {
        console.warn('🔧 SCT 시작 버튼을 찾을 수 없습니다');
    }

    // 이전 버튼
    const prevQuestionBtn = document.getElementById('prev-question');
    if (prevQuestionBtn) {
        prevQuestionBtn.addEventListener('click', showPreviousQuestion);
    }

    // 다음 버튼
    const nextQuestionBtn = document.getElementById('next-question');
    if (nextQuestionBtn) {
        nextQuestionBtn.addEventListener('click', validateAndShowNextQuestion);
    }

    // 결과 보기 버튼
    const showResultBtn = document.getElementById('show-sct-result');
    if (showResultBtn) {
        showResultBtn.addEventListener('click', showSctResults);
    }

    // 🆕 검사 중 대시보드로 돌아가기 버튼 (중복 방지)
    const sctQuestionBackBtn = document.getElementById('sct-question-back-btn');
    if (sctQuestionBackBtn && !sctQuestionBackBtn.hasAttribute('data-event-bound')) {
        sctQuestionBackBtn.setAttribute('data-event-bound', 'true');
        sctQuestionBackBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // 이벤트 버블링 방지
            console.log('SCT 검사 중 대시보드로 돌아가기 버튼 클릭');
            handleSctDuringTest();
        });
    }

    // 확인 버튼 (기존 돌아가기 버튼) 설정
    if (typeof setupSctConfirmButton === 'function') {
        setupSctConfirmButton();
    }
    
    // 전역 이벤트 위임 - 백업용으로만 사용 (개별 리스너가 없는 경우만 처리)
    if (document.body && !document.body.hasAttribute('sct-global-events-bound')) {
        document.body.setAttribute('sct-global-events-bound', 'true');
        
        document.addEventListener('click', function(e) {
            // sct-back-btn만 처리 (개별 리스너가 있는 버튼들은 제외)
            if (e.target && e.target.id === 'sct-back-btn' && !e.target.hasAttribute('data-event-bound')) {
                e.preventDefault();
                console.log('전역 이벤트로 SCT 대시보드로 돌아가기 버튼 클릭 감지 (백업)');
                handleSctConfirm();
            }
        });
    }
}

// SCT 뷰 초기화
function initSctView() {
    console.log('🔧 SCT 뷰 초기화 시작');
    
    try {
        // 모듈이 초기화되지 않았다면 먼저 초기화
        if (!SCTState.isInitialized) {
            console.log('🔧 SCT 모듈이 초기화되지 않음, 먼저 초기화 실행');
            initSctModule();
        }
        
        // SCT 상태 리셋
        resetSct();
        
        // 시작 화면 표시
        showSctScreen('sct-intro');
        
        // 시작 버튼 상태 확인 및 복구
        setTimeout(() => {
            const startSctBtn = document.getElementById('start-sct');
            if (startSctBtn) {
                startSctBtn.disabled = false;
                const startButtonText = typeof window.t === 'function' ? window.t('sct.intro.startButton') : '시작하기';
                startSctBtn.textContent = startButtonText;
                console.log('🔧 시작 버튼 상태 복구 완료');
            }
        }, 100);
        
        console.log('🔧 SCT 뷰 초기화 완료');
        
    } catch (error) {
        console.error('🔧 SCT 뷰 초기화 오류:', error);
        showSctAlert('생각탐험수첩을 초기화할 수 없습니다. 페이지를 새로고침 해주세요.');
    }
}

// SCT 초기화
function resetSct() {
    SCTState.currentQuestionIndex = 0;
    SCTState.answers = {};
    SCTState.alreadySaved = false; // 중복 저장 방지 플래그 초기화
    SCTState.savedTestId = null; // 저장된 테스트 ID 초기화

    // 번역된 문항 선택
    SCTState.selectedQuestions = selectRandomQuestions();
}

// SCT 문항 선택 함수
function selectRandomQuestions() {
    // 학년별 문항 수 
    const questionCounts = {
        '3': 16,
        '4': 20,
        '5': 24,
        '6': 28
    };

    const grade = window.AppState?.currentUser?.grade || '3';
    const questionCount = questionCounts[grade] || 16;

    // 영역별로 균등하게 문항 선택
    const categories = ["family", "social", "school", "self"];
    const baseQuestionsPerCategory = Math.floor(questionCount / categories.length * 0.6);
    const variableQuestionsPerCategory = Math.ceil(questionCount / categories.length * 0.4);

    let selectedQuestions = [];

    // 현재 언어에 맞는 번역된 문항 가져오기
    const translatedQuestions = typeof window.getSCTQuestions === 'function' ? window.getSCTQuestions() : sctQuestions;

    categories.forEach(category => {
        const categoryQuestions = translatedQuestions.filter(q => q.category === category);
        const shuffledCategoryQuestions = shuffleArray(categoryQuestions);
        const baseQuestions = shuffledCategoryQuestions.slice(0, baseQuestionsPerCategory);
        const remainingQuestions = shuffledCategoryQuestions.slice(baseQuestionsPerCategory);
        const variableQuestions = remainingQuestions.slice(0, variableQuestionsPerCategory);
        selectedQuestions = [...selectedQuestions, ...baseQuestions, ...variableQuestions];
    });

    // 부족한 문항 수 채우기
    const totalSelectedCount = selectedQuestions.length;
    const remaining = questionCount - totalSelectedCount;

    if (remaining > 0) {
        const allSelectedIds = selectedQuestions.map(q => q.id);
        const unusedQuestions = translatedQuestions.filter(q => !allSelectedIds.includes(q.id));
        const additionalQuestions = shuffleArray(unusedQuestions).slice(0, remaining);
        selectedQuestions = [...selectedQuestions, ...additionalQuestions];
    }

    return shuffleArray(selectedQuestions);
}

// 배열 섞기 함수
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// SCT 화면 전환
function showSctScreen(screenId) {
    console.log('showSctScreen 호출됨:', screenId);
    
    // SCT 모듈이 표시되어 있는지 확인
    const sctModule = document.getElementById('sct-module');
    if (!sctModule) {
        console.error('SCT 모듈을 찾을 수 없습니다!');
        return;
    }
    
    console.log('SCT 모듈 상태:', {
        display: window.getComputedStyle(sctModule).display,
        visibility: window.getComputedStyle(sctModule).visibility,
        hasHiddenClass: sctModule.classList.contains('hidden')
    });
    
    // SCT 모듈이 숨겨져 있다면 표시
    if (sctModule.classList.contains('hidden')) {
        console.log('SCT 모듈이 숨겨져 있어서 표시합니다');
        sctModule.classList.remove('hidden');
    }
    
    const screens = document.querySelectorAll('#sct-module .module-content');
    console.log('찾은 화면 개수:', screens.length);
    
    screens.forEach(screen => {
        screen.classList.add('hidden');
        console.log('화면 숨김:', screen.id);
    });

    const selectedScreen = document.getElementById(screenId);
    if (selectedScreen) {
        selectedScreen.classList.remove('hidden');
        console.log('선택된 화면 표시:', screenId);
        console.log('선택된 화면 상태:', {
            display: window.getComputedStyle(selectedScreen).display,
            visibility: window.getComputedStyle(selectedScreen).visibility,
            hasHiddenClass: selectedScreen.classList.contains('hidden')
        });
    } else {
        console.error('선택된 화면을 찾을 수 없습니다:', screenId);
    }
}

// SCT 테스트 시작
function startSctTest() {
    console.log('🔧 SCT 테스트 시작 함수 호출됨');
    
    try {
        // SCT 상태 초기화
        SCTState.currentQuestionIndex = 0;
        SCTState.answers = {};
        
        // 질문 선택 및 섞기
        if (!SCTState.selectedQuestions || SCTState.selectedQuestions.length === 0) {
            SCTState.selectedQuestions = selectRandomQuestions();
            console.log('🔧 질문 선택 완료:', SCTState.selectedQuestions.length, '개');
        }
        
        // 첫 번째 질문 표시
        showQuestion(0);
        
        // SCT 질문 화면으로 전환
        showSctScreen('sct-question');
        
        // 시작 버튼 복구 (다음 검사를 위해)
        setTimeout(() => {
            const startSctBtn = document.getElementById('start-sct');
            if (startSctBtn) {
                startSctBtn.disabled = false;
                const startButtonText = typeof window.t === 'function' ? window.t('sct.intro.startButton') : '시작하기';
                startSctBtn.textContent = startButtonText;
            }
        }, 1000);
        
        console.log('🔧 SCT 테스트 시작 완료');
        
    } catch (error) {
        console.error('🔧 SCT 테스트 시작 중 오류:', error);
        
        // 시작 버튼 복구
        const startSctBtn = document.getElementById('start-sct');
        if (startSctBtn) {
            startSctBtn.disabled = false;
            const startButtonText = typeof window.t === 'function' ? window.t('sct.intro.startButton') : '시작하기';
            startSctBtn.textContent = startButtonText;
        }
        
        throw error; // 오류를 다시 던져서 상위에서 처리할 수 있도록
    }
}

// 진행바 업데이트 함수 (상세 정보 표시 버전)
function updateSctProgress(currentIndex, totalQuestions) {
    const progressBar = document.getElementById('sct-progress-bar');
    const progressPercent = document.getElementById('sct-progress-percent');
    
    if (progressBar && progressPercent) {
        const progress = ((currentIndex + 1) / totalQuestions) * 100;
        const roundedProgress = Math.round(progress);
        const currentQuestion = currentIndex + 1;
        
        // 진행바 업데이트
        progressBar.style.width = `${progress}%`;
        
        // 상세 진행률 텍스트 업데이트 (번역 적용)
        const questionsOfText = typeof window.t === 'function' ? window.t('sct.question.questionsOf') : '문항/총';
        const questionsTotalText = typeof window.t === 'function' ? window.t('sct.question.questionsTotal') : '문항)';
        progressPercent.textContent = `${roundedProgress}% (${currentQuestion}${questionsOfText} ${totalQuestions}${questionsTotalText}`;
        
        // 진행률에 따른 색상 변화
        progressBar.removeAttribute('data-progress');
        if (progress >= 100) {
            progressBar.setAttribute('data-progress', 'complete');
        } else if (progress >= 70) {
            progressBar.setAttribute('data-progress', 'high');
        } else if (progress >= 30) {
            progressBar.setAttribute('data-progress', 'medium');
        } else {
            progressBar.setAttribute('data-progress', 'low');
        }
        
        console.log(`SCT 진행률 업데이트: ${roundedProgress}% (${currentQuestion}/${totalQuestions})`);
    }
}

// 문제 표시 (진행바 업데이트 로직 개선)
function showQuestion(index) {
    if (index < 0 || index >= SCTState.selectedQuestions.length) return;

    SCTState.currentQuestionIndex = index;
    const question = SCTState.selectedQuestions[index];

    // 현재 언어에 맞는 번역된 질문 가져오기
    const currentLang = window.I18n ? window.I18n.currentLanguage : 'ko';
    const translatedQuestions = window.getSCTQuestions ? window.getSCTQuestions(currentLang) : null;
    
    let questionText = question.text; // 기본값
    if (translatedQuestions) {
        const translatedQuestion = translatedQuestions.find(q => q.id === question.id);
        if (translatedQuestion) {
            questionText = translatedQuestion.text;
        }
    }

    document.getElementById('sct-question-text').textContent = questionText;
    document.getElementById('current-question').textContent = index + 1;
    document.getElementById('total-questions').textContent = SCTState.selectedQuestions.length;

    // 개선된 진행바 업데이트
    updateSctProgress(index, SCTState.selectedQuestions.length);

    const answerInput = document.getElementById('sct-answer');
    if (answerInput) {
        answerInput.value = SCTState.answers[question.id] || '';
    }

    const prevButton = document.getElementById('prev-question');
    if (prevButton) {
        prevButton.disabled = index === 0;
    }

    const nextButton = document.getElementById('next-question');
    if (nextButton) {
        const isLastQuestion = index === SCTState.selectedQuestions.length - 1;
        const nextText = typeof window.t === 'function' ? 
            (isLastQuestion ? window.t('sct.question.complete') : window.t('sct.question.next')) : 
            (isLastQuestion ? '완료' : '다음');
        nextButton.textContent = nextText;
    }
}

// 이전 문항 표시
function showPreviousQuestion() {
    saveCurrentAnswer();
    if (SCTState.currentQuestionIndex > 0) {
        showQuestion(SCTState.currentQuestionIndex - 1);
    }
}

// 다음 문항 표시
function validateAndShowNextQuestion() {
    const isValid = saveCurrentAnswer();

    if (!isValid) {
        showAlert(t('sct.alerts.enterAnswer'));
        return;
    }

    if (SCTState.currentQuestionIndex === SCTState.selectedQuestions.length - 1) {
        showSctScreen('sct-complete');
        return;
    }

    showQuestion(SCTState.currentQuestionIndex + 1);
}

// 현재 답변 저장
function saveCurrentAnswer() {
    const question = SCTState.selectedQuestions[SCTState.currentQuestionIndex];
    const answerInput = document.getElementById('sct-answer');

    if (!answerInput) return false;

    const answer = answerInput.value.trim();
    if (answer) {
        SCTState.answers[question.id] = answer;
        return true;
    }
    return false;
}

/**
 * SCT 답변이 분석에 충분한지 검증
 * @param {Object} analysisResults - 분석 결과
 * @returns {boolean} - 유효 여부
 */
function isValidSctAnswers(analysisResults) {
    // 분석 결과가 없거나 기본 구조가 없으면 무효
    if (!analysisResults || !analysisResults.summary) {
        return false;
    }
    
    // 답변 개수 확인
    const totalAnswers = Object.keys(SCTState.answers || {}).length;
    if (totalAnswers < 15) { // 최소 15개 답변 필요
        return false;
    }
    
    // 무의미한 답변 비율 확인
    const answers = Object.values(SCTState.answers || {});
    const invalidAnswers = answers.filter(answer => {
        const text = (answer || '').toString().trim().toLowerCase();
        return text.length < 2 || // 너무 짧은 답변
               /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(text) || // 자음/모음만
               /^[0-9]+$/.test(text) || // 숫자만
               /^[a-z]+$/.test(text) || // 영문만
               /^(몰라|없어|그냥|...|ㅋㅋ|ㅎㅎ|ㅠㅠ|ㅁㄴㅇ)$/.test(text); // 무의미한 단어
    });
    
    const invalidRatio = answers.length > 0 ? invalidAnswers.length / answers.length : 0;
    
    // 50% 이상이 무의미한 답변이면 무효
    return invalidRatio < 0.5;
}

/**
 * SCT 답변이 충분하지 않을 때 모달창 표시
 */
function displaySctInvalidAnswersMessage() {
    // 번역 함수 설정
    const t = window.t || ((key, fallback) => fallback);
    
    const modal = document.createElement('div');
    modal.className = 'sct-validation-modal';
    modal.innerHTML = `
        <div class="sct-validation-overlay">
            <div class="sct-validation-content">
                <div class="validation-header">
                    <div class="validation-icon">📝</div>
                    <h3>${t('sct.validation.title', '생각 탐험수첩을 더 자세히 작성해주세요!')}</h3>
                </div>
                
                <div class="validation-body">
                    <div class="validation-main-message">
                        <p>${t('sct.validation.mainMessage1', '🤔 현재 작성된 답변으로는 정확한 분석이 어려워요.')}</p>
                        <p>${t('sct.validation.mainMessage2', '더 정확한 마음 분석을 위해 답변을 보충해서 작성해줄 수 있을까요?')}</p>
                    </div>
                    
                    <div class="validation-suggestions">
                        <h4>${t('sct.validation.suggestionTitle', '✨ 각 문장을 이렇게 다시 생각해보세요!')}</h4>
                        <ul>
                            <li>${t('sct.validation.suggestion1', '한 단어보다는 짧은 문장으로 완성해보세요')}</li>
                            <li>${t('sct.validation.suggestion2', '솔직한 생각과 느낌을 표현해보세요')}</li>
                            <li>${t('sct.validation.suggestion3', '"좋다", "싫다" 보다는 "왜 그런지" 이유도 함께 적어보세요')}</li>
                            <li>${t('sct.validation.suggestion4', '구체적인 상황이나 경험을 떠올려보세요')}</li>
                        </ul>
                    </div>
                </div>
                
                <div class="validation-actions">
                    <button class="btn-retry">${t('sct.validation.retryButton', '🔄 답변 보충하기')}</button>
                </div>
            </div>
        </div>
    `;
    
    // 🔧 가로 스크롤 방지 스타일 추가
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 9999;
        overflow: hidden;
        box-sizing: border-box;
    `;
    
    const overlay = modal.querySelector('.sct-validation-overlay');
    if (overlay) {
        overlay.style.cssText = `
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            box-sizing: border-box;
            overflow: hidden;
        `;
    }
    
    const content = modal.querySelector('.sct-validation-content');
    if (content) {
        content.style.cssText = `
            background: white;
            border-radius: 15px;
            padding: 20px;
            max-width: 500px;
            width: 100%;
            max-height: 80vh;
            overflow-y: auto;
            overflow-x: hidden;
            box-sizing: border-box;
            word-wrap: break-word;
        `;
    }
    
    document.body.appendChild(modal);
    
    // 🔧 "답변 보충하기" 버튼 이벤트만 추가
    modal.querySelector('.btn-retry').addEventListener('click', () => {
        modal.remove();
        // 질문 화면으로 돌아가서 답변 수정 가능하도록
        showSctScreen('sct-question');
        const currentQuestionIndex = Math.max(0, SCTState.currentQuestionIndex - 1);
        showQuestion(currentQuestionIndex);
        setTimeout(() => {
            const textarea = document.getElementById('sct-answer');
            if (textarea) {
                textarea.focus();
            }
        }, 300);
    });
}

// SCT 결과 표시
async function showSctResults() {
    // 중복 실행 방지
    if (SCTState.isAnalyzing) {
        console.log('이미 분석 중입니다. 중복 실행 방지.');
        return;
    }
    
    SCTState.isAnalyzing = true;
    showLoading(t('sct.loading.analyzing'));

    try {
        const analysisResults = await analyzeSctResponses();
        
        // 🔧 답변이 분석에 충분하지 않은 경우 처리 (HTP 방식 적용)
        if (!isValidSctAnswers(analysisResults)) {
            console.warn('SCT 답변이 분석에 충분하지 않습니다.');
            displaySctInvalidAnswersMessage();
            return;
        }
        
        SCTState.analysisResults = analysisResults;

        // 🔧 ISO 형식으로 날짜 저장하고 표시용 날짜 생성
        const currentDate = new Date();
        const testDateISO = currentDate.toISOString(); // ISO 형식으로 저장
        const testDateDisplay = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`; // 표시용

        // 🔧 검사 결과를 Firestore에 저장하고 testId 생성 (한 번만 저장)
        try {
            console.log('SCT 검사 결과 저장 시작');
            
            // ⚠️ 새로운 검사 저장 전에 해당 학생의 기존 SCT AI 분석 보고서만 안전하게 삭제
            const studentInfo = {
                school: AppState.currentUser?.school,
                grade: AppState.currentUser?.grade,
                class: AppState.currentUser?.class,
                number: AppState.currentUser?.number,
                name: AppState.currentUser?.name
            };
            
            // 기존 SCT 검사 찾기 및 AI 분석 보고서 삭제 (Firestore에서 직접 조회)
            console.log(`🚀 === SCT 검사 재실시 감지: ${studentInfo.name} 학생 ===`);
            console.log(`📋 학생 정보:`, studentInfo);
            console.log(`🔧 deleteSingleStudentTestReport 함수 존재:`, typeof window.deleteSingleStudentTestReport === 'function');
            
            if (typeof window.deleteSingleStudentTestReport === 'function') {
                try {
                    console.log(`🔍 ${studentInfo.name} 학생의 기존 SCT 검사 Firestore에서 조회 중...`);
                    console.log(`🔍 조회 조건: number=${studentInfo.number}, school=${studentInfo.school}, grade=${studentInfo.grade}, class=${studentInfo.class}`);
                    
                    // Firestore에서 해당 학생의 기존 SCT 검사들 조회
                    console.log(`🔍 Firestore 쿼리 실행 중...`);
                    let existingSctTests;
                    if (window.MaumData && typeof window.MaumData.queryTestResults === 'function') {
                        existingSctTests = await window.MaumData.queryTestResults('sct', [
                            ["student.number", "==", studentInfo.number],
                            ["student.school", "==", studentInfo.school],
                            ["student.grade", "==", studentInfo.grade],
                            ["student.class", "==", studentInfo.class]
                        ], {
                            db: window.db,
                            collection: window.collection,
                            query: window.query,
                            where: window.where,
                            getDocs: window.getDocs
                        });
                    } else {
                        const sctTestsRef = collection(window.db, "sct_tests");
                        const q = query(sctTestsRef,
                            where("student.number", "==", studentInfo.number),
                            where("student.school", "==", studentInfo.school),
                            where("student.grade", "==", studentInfo.grade),
                            where("student.class", "==", studentInfo.class)
                        );
                        const querySnapshot = await getDocs(q);
                        existingSctTests = [];
                        querySnapshot.forEach((doc) => {
                            existingSctTests.push({ id: doc.id, ...doc.data() });
                        });
                    }
                    existingSctTests.forEach((testData) => {
                        console.log(`📝 발견된 SCT 검사:`, testData.id, testData.date || testData.completedAt);
                    });
                    
                    console.log(`🔍 ${studentInfo.name} 학생의 기존 SCT 검사 ${existingSctTests.length}개 발견`);
                    
                    if (existingSctTests.length === 0) {
                        console.log(`ℹ️ 기존 SCT 검사가 없습니다. 삭제할 것이 없음.`);
                    } else {
                        // 현재 분기의 기존 SCT AI 분석 보고서 모두 삭제 (UI 업데이트를 위해)
                        console.log(`🗑️ 모든 기존 SCT AI 분석 보고서 삭제 시작 (총 ${existingSctTests.length}개)`);
                        
                        for (const existingTest of existingSctTests) {
                            console.log(`🗑️ 기존 SCT AI 분석 보고서 삭제 시작: ${existingTest.id} (날짜: ${existingTest.date || existingTest.completedAt})`);
                            const deleteResult = await window.deleteSingleStudentTestReport(existingTest.id, 'sct', studentInfo);
                            console.log(`🗑️ 삭제 결과: ${deleteResult}`);
                        }
                        
                        console.log(`✅ 모든 기존 SCT AI 분석 보고서 삭제 완료`);
                    }
                    
                    // 종합분석 보고서도 삭제 (새로운 검사에 맞춰 재생성을 위해)
                    console.log(`🎯 === 종합분석 보고서 삭제 단계 시작 ===`);
                    if (typeof window.deleteSingleStudentComprehensiveReport === 'function') {
                        console.log(`🗑️ ${studentInfo.name} 학생의 종합분석 보고서 삭제 시작`);
                        const comprehensiveDeleteResult = await window.deleteSingleStudentComprehensiveReport(studentInfo);
                        console.log(`🎯 === 종합분석 보고서 삭제 결과: ${comprehensiveDeleteResult} ===`);
                    } else {
                        console.warn(`⚠️ deleteSingleStudentComprehensiveReport 함수를 찾을 수 없음`);
                    }
                    console.log(`🎯 === 종합분석 보고서 삭제 단계 완료 ===`);
                    
                    console.log(`✅ ${studentInfo.name} 학생의 기존 AI 분석 보고서 삭제 처리 완료 (학생 검사 기록은 보존됨)`);
                
                    // 교사 대시보드 강제 새로고침 (5초 후)
                    setTimeout(() => {
                        if (typeof window.forceRefreshTeacherDashboard === 'function') {
                            console.log(`🔄 교사 대시보드 UI 자동 새로고침 실행`);
                            window.forceRefreshTeacherDashboard();
                        }
                    }, 5000);
                    
                } catch (deleteError) {
                    console.error('❌ 기존 보고서 삭제 중 오류 (검사 저장은 계속됨):', deleteError);
                    console.error('❌ 오류 상세:', deleteError.stack);
                }
            } else {
                console.error(`❌ deleteSingleStudentTestReport 함수를 찾을 수 없습니다!`);
            }
            
            console.log(`🚀 === SCT 새 검사 저장 시작: ${studentInfo.name} 학생 ===`);
            
            
            const testData = {
                student: studentInfo,
                responses: {},
                analysis: analysisResults,
                date: testDateDisplay, // YYYY-MM-DD 형식 날짜 (HTP와 일관성)
                testDate: testDateISO, // ISO 형식으로 저장 (호환성)
                testDateDisplay: testDateDisplay, // 표시용 날짜 (호환성)
                timestamp: testDateISO, // 타임스탬프 (호환성)
                createdAt: testDateISO,
                completedAt: testDateISO,
                testType: 'sct',
                shared: true, // 교사에게 공유됨 표시
                sharedDate: testDateISO // 공유 날짜
            };

            // 답변 데이터 저장
            SCTState.selectedQuestions.forEach(question => {
                const answer = SCTState.answers[question.id];
                if (answer && answer.trim()) {
                    testData.responses[question.id] = {
                        question: question.text,
                        answer: answer.trim(),
                        category: question.category
                    };
                }
            });

            // Firestore에 저장 (한 번만)
            const docRef = window.MaumData && typeof window.MaumData.createTestResult === 'function'
                ? await window.MaumData.createTestResult('sct', testData, {
                    db: window.db,
                    collection: window.collection || collection,
                    addDoc: window.addDoc || addDoc
                })
                : await addDoc(collection(window.db, "sct_tests"), testData);
            const testId = docRef.id;

            // 전역 상태에 testId 저장
            SCTState.currentTestId = testId;
            AppState.currentTestId = testId;
            localStorage.setItem('currentSctTestId', testId);

            // 중복 저장 방지 플래그 설정
            SCTState.alreadySaved = true;
            SCTState.savedTestId = testId;

            console.log('SCT 검사 결과 저장 완료, testId:', testId);

        } catch (error) {
            console.error('SCT 검사 결과 저장 오류:', error);
            showSctAlert('검사 결과 저장 중 오류가 발생했습니다.\n결과를 확인할 수는 있지만 성찰일기 저장에 문제가 있을 수 있습니다.');
        }

        // prepareStudentResults()가 React(mountSctResultView) 또는 문자열 렌더 양쪽 모두
        // 전체 내용을 교체하므로 여기서 미리 innerHTML을 비우지 않는다 — #sct-result가 이미
        // React 루트로 마운트된 상태에서 직접 비우면 React가 모르는 사이 DOM이 사라져
        // 다음 렌더가 반영되지 않는 버그가 있었음(라이브 테스트로 발견, 5b10c05와 동일 패턴).
        prepareStudentResults(analysisResults, testDateDisplay, false); // 새로운 검사 완료이므로 저장 필요
        showSctScreen('sct-result');
    } catch (error) {
        console.error('SCT 결과 분석 오류:', error);
        showAlert(t('sct.alerts.analysisError'));
    } finally {
        SCTState.isAnalyzing = false;
        hideLoading();
    }
}

// 학생용 결과 화면 준비
function prepareStudentResults(analysisResults, testDate = null, isExistingResult = false) {
    console.log('prepareStudentResults 호출됨:', {
        analysisResults,
        testDate,
        isExistingResult,
        hasAnalysisResults: !!analysisResults,
        analysisKeys: analysisResults ? Object.keys(analysisResults) : null
    });
    
    const resultContainer = document.getElementById('sct-result');
    if (!resultContainer) {
        console.error('SCT 결과 컨테이너를 찾을 수 없습니다!');
        return;
    }
    
    console.log('resultContainer 찾음:', resultContainer);

    // HTML 렌더링 전에 미리 스크롤을 맨 위로 고정
    window.scrollTo({ top: 0, behavior: 'auto' });
    
    // 결과 컨테이너가 있다면 스크롤 위치를 맨 위로 설정
    if (resultContainer) {
        resultContainer.scrollTop = 0;
        // 결과 컨테이너에 스타일로 스크롤 위치 강제 고정
        resultContainer.style.scrollBehavior = 'auto';
    }

    const studentName = getSafeUserInfo().name;

    let dateString;
    if (testDate) {
        // 🔧 날짜 형식이 ISO인지 YYYY-MM-DD 형식인지 확인
        let examDate;
        if (testDate.includes('T') || testDate.includes('Z')) {
            // ISO 형식인 경우
            examDate = new Date(testDate);
        } else if (testDate.includes('-') && testDate.length === 10) {
            // YYYY-MM-DD 형식인 경우
            examDate = new Date(testDate + 'T00:00:00');
        } else {
            // 기타 형식은 그대로 파싱 시도
            examDate = new Date(testDate);
        }
        
        // 유효한 날짜인지 확인
        if (isNaN(examDate.getTime())) {
            console.warn('유효하지 않은 날짜 형식:', testDate);
            const today = new Date();
            dateString = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
        } else {
            dateString = `${examDate.getFullYear()}년 ${examDate.getMonth() + 1}월 ${examDate.getDate()}일`;
        }
    } else {
        const today = new Date();
        dateString = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
    }

    const categories = {
        'family': { 
            name: typeof window.t === 'function' ? window.t('sct.result.regions.family') : '우리 가족', 
            icon: '🏠',
            description: typeof window.t === 'function' ? window.t('sct.result.descriptions.family') : '가족과의 관계와 집에서의 생활을 나타내는 곳입니다.',
            mapFeature: '항구',
            x: 25,
            y: 25,
            color: '#FFC107'
        },
        'social': { 
            name: typeof window.t === 'function' ? window.t('sct.result.regions.social') : '친구들', 
            icon: '🤝',
            description: typeof window.t === 'function' ? window.t('sct.result.descriptions.social') : '친구들과의 관계와 사회생활을 나타내는 곳입니다.',
            mapFeature: '숲',
            x: 75,
            y: 25,
            color: '#4CAF50'
        },
        'school': { 
            name: typeof window.t === 'function' ? window.t('sct.result.regions.school') : '학교생활', 
            icon: '📖',
            description: typeof window.t === 'function' ? window.t('sct.result.descriptions.school') : '학교에서의 생활과 학습을 나타내는 곳입니다.',
            mapFeature: '산',
            x: 25,
            y: 75,
            color: '#4DB6AC'
        },
        'self': { 
            name: typeof window.t === 'function' ? window.t('sct.result.regions.self') : '내 마음', 
            icon: '💖',
            description: typeof window.t === 'function' ? window.t('sct.result.descriptions.self') : '나 자신에 대한 생각과 느낌이 모여있는 곳입니다.',
            mapFeature: '궁전',
            x: 75,
            y: 75,
            color: '#9C27B0'
        }
    };

    const regionStatus = {};

    // AI가 제공한 상태 평가 사용
    Object.keys(categories).forEach(category => {
        if (analysisResults.categoryStatus && analysisResults.categoryStatus[category]) {
            const aiStatus = analysisResults.categoryStatus[category];
            switch(aiStatus) {
                case 'excellent':
                    regionStatus[category] = '보물';
                    break;
                case 'good':
                    regionStatus[category] = '탐험';
                    break;
                case 'needs_attention':
                    regionStatus[category] = '모험';
                    break;
                case 'needs_support':
                    regionStatus[category] = '미지';
                    break;
                default:
                    regionStatus[category] = '탐험'; // 기본값
            }
        } else {
            regionStatus[category] = '미지';
        }
    });

    const testId = SCTState.currentTestId || AppState.currentTestId || localStorage.getItem('currentSctTestId') || '';

    const thoughtMapTitleRaw = typeof window.t === 'function'
        ? window.t('sct.result.thoughtMapTitle', { name: studentName })
        : `${studentName}의 생각 지도`;
    const firstSpaceIdx = thoughtMapTitleRaw.indexOf(' ');
    const compassLine1 = firstSpaceIdx === -1 ? thoughtMapTitleRaw : thoughtMapTitleRaw.slice(0, firstSpaceIdx);
    const compassLine2 = firstSpaceIdx === -1 ? '' : thoughtMapTitleRaw.slice(firstSpaceIdx + 1);

    const regions = Object.entries(categories).map(([key, region]) => {
        const status = regionStatus[key];
        let statusText = '';
        let statusIcon = '';
        switch (status) {
            case '보물':
                statusText = typeof window.t === 'function' ? window.t('sct.result.statusMessages.treasure') : '잘하고 있어요!';
                statusIcon = '😊';
                break;
            case '모험':
                statusText = typeof window.t === 'function' ? window.t('sct.result.statusMessages.adventure') : '조금 더 노력해요';
                statusIcon = '😟';
                break;
            case '탐험':
                statusText = typeof window.t === 'function' ? window.t('sct.result.statusMessages.explore') : '괜찮아요';
                statusIcon = '😐';
                break;
            case '미지':
                statusText = typeof window.t === 'function' ? window.t('sct.result.statusMessages.unknown') : '도움이 필요해요';
                statusIcon = '🤗';
                break;
        }
        return { key, icon: region.icon, name: region.name, statusIcon, statusText };
    });

    const journalEntries = Object.entries(categories).map(([key, region]) => {
        const status = regionStatus[key];
        const result = analysisResults.categoryResults && analysisResults.categoryResults[key]
            ? analysisResults.categoryResults[key]
            : (typeof window.t === 'function' ? window.t('sct.result.notExploredYet') : '아직 탐험하지 않은 지역입니다.');
        return { key, icon: region.icon, name: region.name, description: region.description, content: result, isTreasure: status === '보물' };
    });

    const sctResultProps = {
        testId,
        studentName,
        dateString,
        titleText: typeof window.t === 'function' ? window.t('sct.result.studentName', { name: studentName }) : `${studentName}님의 생각 탐험수첩`,
        dateLabelText: typeof window.t === 'function' ? window.t('sct.result.explorationDate', { date: dateString }) : `탐험일: ${dateString}`,
        mapGuideLabel: typeof window.t === 'function' ? window.t('sct.result.mapGuideTitle') : '생각 지도 사용 방법',
        mapGuideText: typeof window.t === 'function' ? window.t('sct.result.mapGuideText') : '이 지도는 여러분의 마음과 생활을 4개 영역으로 나누어 보여줍니다. 중앙의 나침반 주위에 있는 각 영역을 클릭해보세요!',
        legend: {
            treasure: typeof window.t === 'function' ? window.t('sct.result.legend.treasure') : '잘하고 있어요!',
            explore: typeof window.t === 'function' ? window.t('sct.result.legend.explore') : '괜찮아요',
            adventure: typeof window.t === 'function' ? window.t('sct.result.legend.adventure') : '조금 더 노력해요',
            unknown: typeof window.t === 'function' ? window.t('sct.result.legend.unknown') : '도움이 필요해요',
        },
        summaryText: analysisResults.summary || (typeof window.t === 'function' ? window.t('sct.result.explorationSummary') : '탐험을 통해 당신의 생각과 마음 속 여러 지역을 발견했어요!'),
        compassLine1,
        compassLine2,
        regions,
        journalTitle: typeof window.t === 'function' ? window.t('sct.result.journalTitle') : '탐험 일지',
        journalEntries,
        strengthsTitle: typeof window.t === 'function' ? window.t('sct.result.strengthsTitle') : '탐험가의 능력',
        strengths: analysisResults.strengths || [],
        questsTitle: typeof window.t === 'function' ? window.t('sct.result.questsTitle') : '다음 탐험 미션',
        suggestions: analysisResults.suggestions || [],
        reflectionTitle: typeof window.t === 'function' ? window.t('sct.result.reflectionTitle') : '생각 탐험 소감 일기',
        reflectionSubtitle: typeof window.t === 'function' ? window.t('sct.result.reflectionSubtitle') : '탐험을 마치고 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요',
        reflectionQuestions: {
            surprised: {
                label: `💭 ${typeof window.t === 'function' ? window.t('sct.result.reflectionQuestions.surprised') : '탐험 결과 중 가장 놀라웠던 부분은?'}`,
                placeholder: typeof window.t === 'function' ? window.t('sct.result.reflectionPlaceholders.surprised') : '예: 내가 친구들과 놀 때 리더 역할을 한다는 게 신기했어요',
            },
            discovery: {
                label: `🎯 ${typeof window.t === 'function' ? window.t('sct.result.reflectionQuestions.discovery') : '새롭게 알게 된 나의 모습이 있나요?'}`,
                placeholder: typeof window.t === 'function' ? window.t('sct.result.reflectionPlaceholders.discovery') : '예: 나는 혼자 있는 시간도 좋아한다는 걸 알았어요',
            },
            strengths: {
                label: `🌟 ${typeof window.t === 'function' ? window.t('sct.result.reflectionQuestions.strengths') : '앞으로 더 키우고 싶은 나의 모습은?'}`,
                placeholder: typeof window.t === 'function' ? window.t('sct.result.reflectionPlaceholders.strengths') : '예: 친구들을 도와주는 마음을 더 키우고 싶어요',
            },
        },
        saveReflectionLabel: typeof window.t === 'function' ? window.t('sct.result.saveReflection') : '성찰일기 저장하기',
        disclaimerHeader: typeof window.t === 'function' ? window.t('sct.result.disclaimer.header', '💡 이 결과는 AI가 도와준 참고자료예요!') : '💡 이 결과는 AI가 도와준 참고자료예요!',
        disclaimerItems: [
            typeof window.t === 'function' ? window.t('sct.result.disclaimer.content.0', '이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다') : '이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다',
            typeof window.t === 'function' ? window.t('sct.result.disclaimer.content.1', '정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요') : '정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요',
            typeof window.t === 'function' ? window.t('sct.result.disclaimer.content.2', '궁금한 점이 있으면 언제든 담임 선생님께 물어보세요') : '궁금한 점이 있으면 언제든 담임 선생님께 물어보세요',
        ],
        footerText: typeof window.t === 'function' ? window.t('sct.result.explorerFooter') : '탐험 결과는 자동으로 탐험대장(선생님)에게 전달됩니다!',
    };

    if (typeof window.mountSctResultView === 'function') {
        window.mountSctResultView(resultContainer, sctResultProps);
    } else {
        // React 마운트 함수가 로드되지 않은 경우의 기존 문자열 렌더 폴백
        let html = `
        <div class="explorer-result" data-test-id="${testId}">
            <div class="sct-title-container">
                <div class="sct-title-icon">📝</div>
                <div class="sct-title-content">
                    <h2>${sctResultProps.titleText}</h2>
                    <p class="sct-title-date">${sctResultProps.dateLabelText}</p>
                </div>
                <div class="sct-reanalyze-container" id="sct-reanalyze-container">
                    <button id="sct-reanalyze-btn" class="reanalyze-btn" title="결과를 다시 분석합니다">
                        <i class="bx bx-refresh"></i>
                        <span>재분석</span>
                    </button>
                </div>
            </div>

            <div class="map-guide">
                <p><strong>${sctResultProps.mapGuideLabel}:</strong> ${sctResultProps.mapGuideText}</p>
                <div class="map-legend">
                    <span class="legend-item"><span class="legend-icon treasure">😊</span> ${sctResultProps.legend.treasure}</span>
                    <span class="legend-item"><span class="legend-icon explore">😐</span> ${sctResultProps.legend.explore}</span>
                    <span class="legend-item"><span class="legend-icon adventure">😟</span> ${sctResultProps.legend.adventure}</span>
                    <span class="legend-item"><span class="legend-icon unknown">🤗</span> ${sctResultProps.legend.unknown}</span>
                </div>
            </div>

            <div class="explorer-summary">
                <div class="explorer-icon">🧭</div>
                <p>${sctResultProps.summaryText}</p>
            </div>

            <div class="thought-map-container">
                <div class="thought-map">
                    <div class="compass-center">
                        <div class="compass-inner">
                            <div class="compass-needle"></div>
                            <div class="compass-center-text">${compassLine1}<br>${compassLine2}</div>
                        </div>
                    </div>
        `;

        regions.forEach((region) => {
            html += `
                <div class="map-region" data-region="${region.key}">
                    <div class="region-card">
                        <div class="region-icon-container">
                            <div class="region-icon">${region.icon}</div>
                        </div>
                        <div class="region-name">${region.name}</div>
                        <div class="region-status-display">
                            <span class="status-icon">${region.statusIcon}</span>
                            <span class="status-text">${region.statusText}</span>
                        </div>
                    </div>
                </div>
            `;
        });

        html += `
                </div>
            </div>

            <div class="explorer-journal">
                <h3>${sctResultProps.journalTitle}</h3>
                <div class="journal-entries">
        `;

        journalEntries.forEach((entry) => {
            html += `
                <div class="journal-entry ${entry.isTreasure ? 'journal-treasure' : ''}" id="journal-${entry.key}">
                    <div class="entry-header">
                        <span class="entry-icon">${entry.icon}</span>
                        <h4>${entry.name}</h4>
                    </div>
                    <div class="entry-description">
                        <p>${entry.description}</p>
                    </div>
                    <div class="entry-content">
                        <p>${entry.content}</p>
                    </div>
                </div>
            `;
        });

        html += `
                </div>
            </div>

            <div class="explorer-strengths">
                <h3>${sctResultProps.strengthsTitle}</h3>
                <ul class="strengths-list">
        `;

        sctResultProps.strengths.forEach(strength => {
            html += `<li><span class="strength-icon">⭐</span><span class="strength-text">${strength}</span></li>`;
        });

        html += `
                </ul>
            </div>

            <div class="explorer-quests">
                <h3>${sctResultProps.questsTitle}</h3>
                <ul class="quests-list">
        `;

        sctResultProps.suggestions.forEach((suggestion, index) => {
            html += `
                <li>
                    <div class="quest-number">${index + 1}</div>
                    <div class="quest-content">${suggestion}</div>
                </li>
            `;
        });

        html += `
                </ul>
            </div>

            <!-- 🆕 성찰일기 작성 섹션 -->
            <div class="reflection-section" id="sct-reflection-section">
                <div class="reflection-header">
                    <h3>📝 ${sctResultProps.reflectionTitle}</h3>
                    <p class="reflection-subtitle">${sctResultProps.reflectionSubtitle}</p>
                </div>
                <div class="reflection-questions">
                    <div class="reflection-question-group">
                        <label class="reflection-question">${sctResultProps.reflectionQuestions.surprised.label}</label>
                        <textarea id="sct-reflection-surprised"
                                  class="reflection-textarea"
                                  placeholder="${sctResultProps.reflectionQuestions.surprised.placeholder}"
                                  rows="3"></textarea>
                    </div>
                    <div class="reflection-question-group">
                        <label class="reflection-question">${sctResultProps.reflectionQuestions.discovery.label}</label>
                        <textarea id="sct-reflection-discovery"
                                  class="reflection-textarea"
                                  placeholder="${sctResultProps.reflectionQuestions.discovery.placeholder}"
                                  rows="3"></textarea>
                    </div>
                    <div class="reflection-question-group">
                        <label class="reflection-question">${sctResultProps.reflectionQuestions.strengths.label}</label>
                        <textarea id="sct-reflection-strengths"
                                  class="reflection-textarea"
                                  placeholder="${sctResultProps.reflectionQuestions.strengths.placeholder}"
                                  rows="3"></textarea>
                    </div>
                </div>
                <div class="reflection-actions">
                    <button id="save-sct-reflection" class="btn btn-primary">💾 ${sctResultProps.saveReflectionLabel}</button>
                </div>
            </div>

            <!-- 검사 결과 안내 문구 -->
            <div class="test-disclaimer" style="background: #f8f9fa; padding: 20px; border-radius: 15px; border: 1px solid #dee2e6; margin: 30px 0;">
                <div class="disclaimer-header">
                    <div style="display: flex; align-items: center; margin-bottom: 15px;">
                        <h4 style="margin: 0; color: #495057; font-size: 1rem; font-weight: 600;">${sctResultProps.disclaimerHeader}</h4>
                    </div>
                </div>
                <div class="disclaimer-content">
                    <ul style="margin: 0; padding-left: 20px; color: #6c757d; font-size: 0.9rem; line-height: 1.8;">
                        ${sctResultProps.disclaimerItems.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            </div>

            <div class="explorer-footer">
                <p>${sctResultProps.footerText}</p>
            </div>
        </div>
        `;

        resultContainer.innerHTML = html;
    }
    
    console.log('HTML 삽입 후 resultContainer 내용 길이:', resultContainer.innerHTML.length);
    console.log('resultContainer 자식 요소 개수:', resultContainer.children.length);

    // HTML 렌더링 즉시 스크롤 위치 재확인 (DOM 업데이트 대기 없이)
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (resultContainer) {
        resultContainer.scrollTop = 0;
    }
    
    console.log('SCT 결과 표시 완료 - 처음부터 헤더 위치로 고정');

    document.body.style.overflow = 'auto';
    resultContainer.style.maxHeight = 'none';
    resultContainer.style.overflow = 'visible';
    document.body.classList.add('sct-result-active');

    // 지역 클릭 이벤트 리스너 추가
    document.querySelectorAll('.map-region').forEach(region => {
        region.addEventListener('click', function() {
            const regionKey = this.getAttribute('data-region');
            const journalEntry = document.getElementById(`journal-${regionKey}`);

            document.querySelectorAll('.journal-entry').forEach(entry => {
                entry.classList.remove('journal-highlighted');
            });

            if (journalEntry) {
                journalEntry.classList.add('journal-highlighted');
                journalEntry.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });

    // 🔧 이제 한 번만 저장하므로 별도 공유 불필요 (검사 기록 캐시는 새로고침)
    if (!isExistingResult) {
        console.log('새로운 SCT 결과 저장 완료 - 검사 기록 캐시 새로고침 예약');
        // 결과 저장 후 검사 기록을 미리 새로고침하여 돌아갔을 때 즉시 표시되도록 함
        setTimeout(() => {
            if (typeof window.loadTestHistory === 'function') {
                window.loadTestHistory().then(() => {
                    console.log('새로운 검사 저장 후 검사 기록 캐시 새로고침 완료');
                }).catch(error => {
                    console.error('검사 기록 캐시 새로고침 오류:', error);
                });
            }
        }, 1000); // 1초 후 새로고침 (저장 완료 후)
    } else {
        console.log('기존 SCT 결과 조회 - 캐시 새로고침 불필요');
    }

        // 재분석 버튼 이벤트 리스너
    setTimeout(() => {
        const reanalyzeBtn = document.getElementById('sct-reanalyze-btn');
        if (reanalyzeBtn) {
            reanalyzeBtn.addEventListener('click', async function() {
                if (await window.showConfirm(t('sct.confirmReanalysis', '🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.'))) {
                    try {
                        showLoading(t('sct.loading.reanalyzing'));
                        SCTState.analysisResults = null;
                        const newAnalysisResults = await analyzeSctResponses();
                        SCTState.analysisResults = newAnalysisResults;
                        await updateSctResult(newAnalysisResults);
                        prepareStudentResults(newAnalysisResults, testDate, false); // 재분석은 새로운 결과이므로 저장 필요
                        setTimeout(() => {
                            showSctAlert(t('sct.alerts.reanalysisComplete'));
                        }, 500);
                    } catch (error) {
                        console.error('SCT 재분석 오류:', error);
                        showSctAlert(t('sct.alerts.reanalysisError'));
                    } finally {
                        hideLoading();
                    }
                }
            });
        }
    }, 200);

    // 🔧 isExistingResult에 따라 적절한 버튼 설정
    setTimeout(() => {
        setupSctConfirmButton(!isExistingResult); // 새로운 검사 결과가 아니면 false
    }, 100);

    // 🆕 성찰일기 이벤트 리스너 추가
    setupSctReflectionInteractions(isExistingResult);
    
    // 🆕 상황별 버튼 설정
    setTimeout(() => {
        setupSctResultButtons();
        // 🆕 성찰일기 실시간 피드백 설정
        setupSctReflectionFeedback();
    }, 100);
}

// 🆕 SCT 성찰일기 이벤트 설정 함수
function setupSctReflectionInteractions(isExistingResult) {
    console.log('🔧 성찰일기 이벤트 설정 시작, isExistingResult:', isExistingResult);
    
    // 기존 결과 조회인 경우 성찰일기 로드
    if (isExistingResult && AppState.currentTestId) {
        loadSctReflection(AppState.currentTestId);
    }

    // 성찰일기 저장 버튼
    const saveSctReflectionBtn = document.getElementById('save-sct-reflection');
    if (saveSctReflectionBtn) {
        console.log('🔧 성찰일기 저장 버튼 찾음, 이벤트 리스너 추가');
        saveSctReflectionBtn.addEventListener('click', async function(e) {
            // 🆕 이벤트 전파 차단
            e.preventDefault();
            e.stopPropagation();
            
            console.log('🔧 성찰일기 저장 버튼 클릭됨');
            try {
                const saveResult = await saveSctReflectionAuto(); // 🔧 자동 저장 함수 사용
                
                // 🆕 저장이 실패한 경우 (미완성으로 인한 실패) 함수 종료
                if (saveResult === false) {
                    console.log('🚫 성찰일기 저장 실패 - 미완성으로 인한 차단');
                    return; // 더 이상 진행하지 않고 함수 종료
                }
                
                console.log('✅ 성찰일기 저장 성공');
            } catch (error) {
                console.error('성찰일기 저장 오류:', error);
                showSctAlert('성찰일기 저장 중 오류가 발생했습니다: ' + error.message);
            }
        });
    } else {
        console.warn('🔧 성찰일기 저장 버튼을 찾을 수 없습니다');
    }


    
    console.log('🔧 성찰일기 이벤트 설정 완료');
}

// 🆕 SCT 성찰일기 실시간 피드백 시스템
function setupSctReflectionFeedback() {
    console.log('🎨 SCT 성찰일기 실시간 피드백 설정 시작');
    
    const reflectionTextareas = document.querySelectorAll('#sct-reflection-section .reflection-textarea');
    if (reflectionTextareas.length === 0) {
        console.log('⚠️ 성찰일기 텍스트 영역을 찾을 수 없음');
        return;
    }
    
    // 각 텍스트 영역에 실시간 피드백 이벤트 추가
    reflectionTextareas.forEach(textarea => {
        // input 이벤트로 실시간 검증 (즉시 실행)
        textarea.addEventListener('input', function() {
            updateSctReflectionFieldStatus(this);
        });
        
        // blur 이벤트로 포커스 아웃 시에도 검증 (즉시 실행)
        textarea.addEventListener('blur', function() {
            updateSctReflectionFieldStatus(this);
        });
        
        // 초기 상태 설정 (기존에 내용이 있는 경우)
        updateSctReflectionFieldStatus(textarea);
    });
    
    console.log('✅ SCT 성찰일기 실시간 피드백 설정 완료');
}

// 🆕 SCT 성찰일기 개별 필드 상태 업데이트
function updateSctReflectionFieldStatus(textarea) {
    const content = textarea.value.trim();
    const isComplete = content.length >= 5; // 최소 5자 이상
    
    // 기존 상태 클래스 제거 (빨간색 강조도 함께 제거)
    textarea.classList.remove('reflection-completed', 'reflection-empty', 'reflection-incomplete');
    
    if (isComplete) {
        // 완료된 필드: 초록색 테두리
        textarea.classList.add('reflection-completed');
    } else if (content.length > 0) {
        // 작성 중이지만 미완료: 기본 상태 유지
        textarea.classList.add('reflection-empty');
    } else {
        // 비어있는 필드: 기본 상태
        textarea.classList.add('reflection-empty');
    }
    
    // 전체 완성도 확인하여 버튼 활성화 상태 업데이트
    updateSctReflectionCompletionStatus();
}

// 🆕 SCT 성찰일기 전체 완성도 확인
let lastCompletionStatus = null; // 이전 상태 저장
function updateSctReflectionCompletionStatus() {
    const reflectionTextareas = document.querySelectorAll('#sct-reflection-section .reflection-textarea');
    let completedCount = 0;
    
    reflectionTextareas.forEach(textarea => {
        const content = textarea.value.trim();
        if (content.length >= 5) {
            completedCount++;
        }
    });
    
    const isAllCompleted = completedCount === reflectionTextareas.length;
    const currentStatus = `${completedCount}/${reflectionTextareas.length}`;
    
    // 상태가 변경된 경우에만 업데이트 및 로깅
    if (lastCompletionStatus !== currentStatus) {
        lastCompletionStatus = currentStatus;
        
        // 돌아가기 버튼들의 상태 업데이트 (필요시)
        updateSctReturnButtonsState(isAllCompleted);
        
        console.log(`📊 SCT 성찰일기 완성도: ${currentStatus}`);
    }
}

// 🆕 SCT 돌아가기 버튼들 상태 업데이트
let lastButtonState = null; // 이전 버튼 상태 저장
function updateSctReturnButtonsState(isAllCompleted) {
    const currentState = isAllCompleted ? '활성화' : '대기';
    
    // 상태가 변경된 경우에만 로깅
    if (lastButtonState !== currentState) {
        lastButtonState = currentState;
        console.log(`🔄 SCT 돌아가기 버튼 상태 업데이트: ${currentState}`);
    }
    
    // 현재는 버튼 비활성화 기능이 없으므로 로그만 출력
    // 필요하면 나중에 버튼 활성화/비활성화 기능 추가 가능
}

// 🆕 SCT 미완성 필드 강조표시 함수
function highlightSctIncompleteFields(isEmpty) {
    console.log('🔴 SCT 미완성 필드 강조표시 시작');
    
    // 모든 필드에서 기존 강조 클래스 제거
    const allTextareas = document.querySelectorAll('#sct-reflection-section .reflection-textarea');
    allTextareas.forEach(textarea => {
        textarea.classList.remove('reflection-incomplete');
    });
    
    // 미완성 필드들에 빨간색 테두리 적용
    if (isEmpty.surprised) {
        const surprisedField = document.getElementById('sct-reflection-surprised');
        if (surprisedField) {
            surprisedField.classList.add('reflection-incomplete');
            console.log('🔴 "놀라웠던 부분" 필드 강조표시');
        }
    }
    
    if (isEmpty.discovery) {
        const discoveryField = document.getElementById('sct-reflection-discovery');
        if (discoveryField) {
            discoveryField.classList.add('reflection-incomplete');
            console.log('🔴 "새롭게 알게 된 모습" 필드 강조표시');
        }
    }
    
    if (isEmpty.strengths) {
        const strengthsField = document.getElementById('sct-reflection-strengths');
        if (strengthsField) {
            strengthsField.classList.add('reflection-incomplete');
            console.log('🔴 "키우고 싶은 모습" 필드 강조표시');
        }
    }
    
    console.log('✅ SCT 미완성 필드 강조표시 완료');
}

// 🆕 SCT 성찰일기 저장 함수
async function saveSctReflection() {
    try {
        // 현재 테스트 ID 확인
        const testId = AppState.currentTestId;
        if (!testId) {
            showSctAlert('검사 결과를 먼저 저장해주세요.');
            return;
        }

        // 성찰일기 내용 수집
        const reflectionData = {
            surprised: document.getElementById('sct-reflection-surprised')?.value.trim() || '',
            discovery: document.getElementById('sct-reflection-discovery')?.value.trim() || '',
            strengths: document.getElementById('sct-reflection-strengths')?.value.trim() || '',
            createdAt: new Date().toISOString(),
            studentInfo: {
                school: AppState.currentUser?.school,
                grade: AppState.currentUser?.grade,
                class: AppState.currentUser?.class,
                number: AppState.currentUser?.number,
                name: AppState.currentUser?.name
            }
        };

        // 모든 필드 작성 확인 (필수 작성)
        const isEmpty = {
            surprised: !reflectionData.surprised || reflectionData.surprised.length < 5,
            discovery: !reflectionData.discovery || reflectionData.discovery.length < 5, 
            strengths: !reflectionData.strengths || reflectionData.strengths.length < 5
        };

        // 작성되지 않은 필드 확인
        const emptyFields = [];
        if (isEmpty.surprised) emptyFields.push(t('sct.reflection.fieldNames.surprised'));
        if (isEmpty.discovery) emptyFields.push(t('sct.reflection.fieldNames.discovery'));
        if (isEmpty.strengths) emptyFields.push(t('sct.reflection.fieldNames.strengths'));

        if (emptyFields.length > 0) {
            showSctAlert('', true, emptyFields, 'incompleteSaveAlert');
            
            // 첫 번째 빈 필드로 포커스 이동
            const firstEmptyField = isEmpty.surprised ? 'sct-reflection-surprised' :
                                   isEmpty.discovery ? 'sct-reflection-discovery' :
                                   'sct-reflection-strengths';
            
            const fieldElement = document.getElementById(firstEmptyField);
            if (fieldElement) {
                fieldElement.focus();
                fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        showLoading(t('sct.loading.savingReflection'));

        // Firestore에서 해당 테스트 문서 업데이트
        const testRef = doc(window.db, "sct_tests", testId);
        await updateDoc(testRef, {
            reflection: reflectionData,
            reflectionSavedAt: new Date().toISOString()
        });

        hideLoading();
        showSctAlert('✨ 성찰일기가 성공적으로 저장되었어요!\n선생님께서 확인하실 수 있습니다.');
        
        // 성찰일기 저장 후에는 돌아가기 버튼 활성화를 위해 섹션을 숨기지 않음
        // hideSctReflectionSection();

    } catch (error) {
        hideLoading();
        console.error('성찰일기 저장 오류:', error);
            showSctAlert('성찰일기 저장 중 오류가 발생했어요. 다시 시도해주세요.');
    }
}

// 🆕 기존 성찰일기 로드 함수
async function loadSctReflection(testId) {
    try {
        let testData;
        if (window.MaumData && typeof window.MaumData.fetchTestResult === 'function') {
            testData = await window.MaumData.fetchTestResult('sct', testId, {
                db: window.db, doc: window.doc, getDoc: window.getDoc
            });
        } else {
            const testRef = doc(window.db, "sct_tests", testId);
            const testDoc = await getDoc(testRef);
            testData = testDoc.exists() ? { id: testDoc.id, ...testDoc.data() } : null;
        }

        if (testData && testData.reflection) {
            const reflection = testData.reflection;
            
            // 성찰일기 내용 채우기 및 원본 데이터 저장
            const surprisedField = document.getElementById('sct-reflection-surprised');
            const discoveryField = document.getElementById('sct-reflection-discovery');
            const strengthsField = document.getElementById('sct-reflection-strengths');
            
            if (surprisedField) {
                surprisedField.value = reflection.surprised || '';
                surprisedField.dataset.original = reflection.surprised || '';
            }
            if (discoveryField) {
                discoveryField.value = reflection.discovery || '';
                discoveryField.dataset.original = reflection.discovery || '';
            }
            if (strengthsField) {
                strengthsField.value = reflection.strengths || '';
                strengthsField.dataset.original = reflection.strengths || '';
            }
            
            // 이미 작성된 성찰일기가 있으면 버튼 텍스트 변경
            const saveBtn = document.getElementById('save-sct-reflection');
            if (saveBtn && (reflection.surprised || reflection.discovery || reflection.strengths)) {
                saveBtn.textContent = '💾 성찰일기 수정하기';
            }
        } else {
            // 성찰일기가 없는 경우 빈 문자열로 원본 데이터 설정
            const surprisedField = document.getElementById('sct-reflection-surprised');
            const discoveryField = document.getElementById('sct-reflection-discovery');
            const strengthsField = document.getElementById('sct-reflection-strengths');
            
            if (surprisedField) surprisedField.dataset.original = '';
            if (discoveryField) discoveryField.dataset.original = '';
            if (strengthsField) strengthsField.dataset.original = '';
        }
    } catch (error) {
        console.error('성찰일기 로드 오류:', error);
    }
}

// 🆕 성찰일기 섹션 숨기기 함수
function hideSctReflectionSection() {
    const reflectionSection = document.querySelector('#sct-reflection-section');
    if (reflectionSection) {
        reflectionSection.style.display = 'none';
    }
}

// 🆕 교사용 성찰일기 읽기 전용으로 변경 함수
async function makeReflectionReadOnlyForTeacher(testId) {
    try {
        let testData;
        if (window.MaumData && typeof window.MaumData.fetchTestResult === 'function') {
            testData = await window.MaumData.fetchTestResult('sct', testId, {
                db: window.db, doc: window.doc, getDoc: window.getDoc
            });
        } else {
            const testRef = doc(window.db, "sct_tests", testId);
            const testDoc = await getDoc(testRef);
            testData = testDoc.exists() ? { id: testDoc.id, ...testDoc.data() } : null;
        }

        if (testData && testData.reflection) {
            const reflection = testData.reflection;
            const studentInfo = testData.student;
            
            // 성찰일기 내용 채우기
            const surprisedField = document.getElementById('sct-reflection-surprised');
            const discoveryField = document.getElementById('sct-reflection-discovery');
            const strengthsField = document.getElementById('sct-reflection-strengths');
            
            if (surprisedField) {
                surprisedField.value = reflection.surprised || '';
                surprisedField.disabled = true;
                surprisedField.style.backgroundColor = '#f8f9fa';
                surprisedField.style.cursor = 'not-allowed';
                surprisedField.style.opacity = '0.8';
            }
            if (discoveryField) {
                discoveryField.value = reflection.discovery || '';
                discoveryField.disabled = true;
                discoveryField.style.backgroundColor = '#f8f9fa';
                discoveryField.style.cursor = 'not-allowed';
                discoveryField.style.opacity = '0.8';
            }
            if (strengthsField) {
                strengthsField.value = reflection.strengths || '';
                strengthsField.disabled = true;
                strengthsField.style.backgroundColor = '#f8f9fa';
                strengthsField.style.cursor = 'not-allowed';
                strengthsField.style.opacity = '0.8';
            }
            
            // 헤더와 버튼 교사용으로 변경
            const reflectionHeader = document.querySelector('#sct-reflection-section .reflection-header h3');
            if (reflectionHeader) {
                reflectionHeader.textContent = `📝 ${studentInfo.name} 학생의 성찰일기`;
            }
            
            const reflectionSubtitle = document.querySelector('#sct-reflection-section .reflection-subtitle');
            if (reflectionSubtitle) {
                const createdAt = new Date(reflection.createdAt).toLocaleDateString('ko-KR');
                reflectionSubtitle.textContent = `작성일: ${createdAt}`;
            }
            
            // 버튼 영역 숨기기
            const reflectionActions = document.querySelector('#sct-reflection-section .reflection-actions');
            if (reflectionActions) {
                reflectionActions.style.display = 'none';
            }
            
            // 성찰일기가 없는 경우 메시지 표시
        } else {
            // 학생 정보 가져오기
            const studentInfo = testData ? testData.student : null;
            const reflectionSection = document.querySelector('#sct-reflection-section');
            if (reflectionSection) {
                reflectionSection.innerHTML = `
                    <div class="reflection-header">
                        <h3>📝 ${studentInfo ? studentInfo.name + ' 학생의' : '학생'} 성찰일기</h3>
                        <p class="reflection-subtitle">${window.t ? window.t('sct.reflection.notWrittenYet', '아직 성찰일기가 작성되지 않았습니다.') : '아직 성찰일기가 작성되지 않았습니다.'}</p>
                    </div>
                    <div class="no-reflection-content">
                        <div class="no-reflection-icon">📝</div>
                        <p>${window.t ? window.t('sct.reflection.studentNotWritten', '학생이 아직 성찰일기를 작성하지 않았습니다.') : '학생이 아직 성찰일기를 작성하지 않았습니다.'}</p>
                        <p>${window.t ? window.t('sct.reflection.guidanceMessage', '학생에게 성찰일기 작성을 안내해 주세요.') : '학생에게 성찰일기 작성을 안내해 주세요.'}</p>
                    </div>
                    <style>
                        .no-reflection-content {
                            text-align: center;
                            padding: 40px 20px;
                            background: #f8f9fa;
                            border-radius: 12px;
                            margin-top: 20px;
                        }
                        .no-reflection-icon {
                            font-size: 3rem;
                            margin-bottom: 15px;
                            opacity: 0.6;
                        }
                        .no-reflection-content p {
                            color: #6c757d;
                            margin: 8px 0;
                        }
                    </style>
                `;
            }
        }
    } catch (error) {
        console.error('교사용 성찰일기 로드 오류:', error);
    }
}

// SCT 응답 분석 함수
async function analyzeSctResponses() {
    try {
        const categorizedResponses = categorizeSctResponses();

        const apiKey = await getSafeApiKey();
        if (apiKey) {
            return await analyzeWithGemini(categorizedResponses);
        } else {
            return generateBasicAnalysis(categorizedResponses);
        }
    } catch (error) {
        console.error('SCT 응답 분석 오류:', error);
        return generateBasicAnalysis({});
    }
}

// 카테고리별 응답 분류
function categorizeSctResponses() {
    const categories = {
        family: [],
        social: [],
        school: [],
        self: []
    };

    SCTState.selectedQuestions.forEach(question => {
        const answer = SCTState.answers[question.id];
        if (answer && answer.trim()) {
            categories[question.category].push({
                question: question.text,
                answer: answer,
                interpretKey: question.interpretKey
            });
        }
    });

    return categories;
}

// Gemini API로 분석
async function analyzeWithGemini(categorizedResponses) {
    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

    const studentInfo = {
                    grade: getSafeUserInfo().grade,
            gender: getSafeUserInfo().gender,
            name: getSafeUserInfo().name
    };

    // 현재 언어 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    
    // 언어별 프롬프트 생성
    let prompt = '';
    
    if (currentLanguage === 'ko') {
        prompt = `
당신은 초등학생 심리 분석 전문가입니다. ${studentInfo.grade}학년 학생의 문장완성검사(SCT) 응답을 분석해주세요.

다음은 카테고리별 학생의 SCT 응답입니다:

### 가족 영역
${categorizedResponses.family.map(r => `문항: "${r.question}"\n응답: "${r.answer}"\n`).join('\n')}

### 사회 영역
${categorizedResponses.social.map(r => `문항: "${r.question}"\n응답: "${r.answer}"\n`).join('\n')}

### 학교 영역
${categorizedResponses.school.map(r => `문항: "${r.question}"\n응답: "${r.answer}"\n`).join('\n')}

### 자기 영역
${categorizedResponses.self.map(r => `문항: "${r.question}"\n응답: "${r.answer}"\n`).join('\n')}

위 학생의 응답을 총체적으로 분석하여 다음 형식으로 결과를 한국어로 JSON 형태로 제공해주세요:`;
    } else if (currentLanguage === 'en') {
        prompt = `
You are an elementary school psychology analysis expert. Please analyze the Sentence Completion Test (SCT) responses of a Grade ${studentInfo.grade} student.

Here are the student's SCT responses by category:

### Family Domain
${categorizedResponses.family.map(r => `Question: "${r.question}"\nResponse: "${r.answer}"\n`).join('\n')}

### Social Domain
${categorizedResponses.social.map(r => `Question: "${r.question}"\nResponse: "${r.answer}"\n`).join('\n')}

### School Domain
${categorizedResponses.school.map(r => `Question: "${r.question}"\nResponse: "${r.answer}"\n`).join('\n')}

### Self Domain
${categorizedResponses.self.map(r => `Question: "${r.question}"\nResponse: "${r.answer}"\n`).join('\n')}

Please analyze the student's responses comprehensively and provide results in English in the following JSON format:`;
    } else if (currentLanguage === 'th') {
        prompt = `
คุณเป็นผู้เชี่ยวชาญด้านการวิเคราะห์จิตวิทยานักเรียนประถม กรุณาวิเคราะห์การตอบแบบทดสอบเติมประโยค (SCT) ของนักเรียนชั้น ${studentInfo.grade}

นี่คือการตอบของนักเรียนแยกตามหมวดหมู่:

### ด้านครอบครัว
${categorizedResponses.family.map(r => `คำถาม: "${r.question}"\nคำตอบ: "${r.answer}"\n`).join('\n')}

### ด้านสังคม
${categorizedResponses.social.map(r => `คำถาม: "${r.question}"\nคำตอบ: "${r.answer}"\n`).join('\n')}

### ด้านโรงเรียน
${categorizedResponses.school.map(r => `คำถาม: "${r.question}"\nคำตอบ: "${r.answer}"\n`).join('\n')}

### ด้านตัวตน
${categorizedResponses.self.map(r => `คำถาม: "${r.question}"\nคำตอบ: "${r.answer}"\n`).join('\n')}

กรุณาวิเคราะห์การตอบของนักเรียนอย่างครอบคลุมและให้ผลลัพธ์เป็นภาษาไทยในรูปแบบ JSON ดังนี้:`;
    }
    
    // 언어별 JSON 형식과 지침 추가
    if (currentLanguage === 'ko') {
        prompt += `

{
  "summary": "전체적인 심리 상태 요약 (2-3문장)",
  "categoryResults": {
    "family": "가족 영역 분석 (2-3문장)",
    "social": "사회 영역 분석 (2-3문장)",
    "school": "학교 영역 분석 (2-3문장)",
    "self": "자기 영역 분석 (2-3문장)"
  },
  "categoryStatus": {
    "family": "excellent|good|needs_attention|needs_support",
    "social": "excellent|good|needs_attention|needs_support", 
    "school": "excellent|good|needs_attention|needs_support",
    "self": "excellent|good|needs_attention|needs_support"
  },
  "strengths": ["자세한 강점 설명 1 (완전한 문장으로 작성)", "자세한 강점 설명 2 (완전한 문장으로 작성)", "자세한 강점 설명 3 (완전한 문장으로 작성)"],
  "suggestions": ["초등학생이 직접 할 수 있는 다음 탐험 미션 1", "초등학생이 직접 할 수 있는 다음 탐험 미션 2", "초등학생이 직접 할 수 있는 다음 탐험 미션 3"]
}

분석 시 다음을 고려해주세요:
1. 초등학생에게 적합한 분석이어야 합니다.
2. 긍정적인 측면을 강조하고, 부정적인 면은 "성장 기회"로 표현해주세요.
3. suggestions는 초등학생이 직접 할 수 있는 구체적인 탐험 미션으로 작성해주세요 (예: "친구들과 함께 새로운 놀이를 만들어보기", "가족과 함께 요리해보기" 등).
4. 반드시 한국어로 작성해주세요.
5. categoryStatus는 반드시 지정된 4개 값 중 하나여야 합니다.

응답은 반드시 유효한 JSON 형식이어야 합니다.
`;
    } else if (currentLanguage === 'en') {
        prompt += `

{
  "summary": "Overall psychological state summary (2-3 sentences)",
  "categoryResults": {
    "family": "Family domain analysis (2-3 sentences)",
    "social": "Social domain analysis (2-3 sentences)",
    "school": "School domain analysis (2-3 sentences)",
    "self": "Self domain analysis (2-3 sentences)"
  },
  "categoryStatus": {
    "family": "excellent|good|needs_attention|needs_support",
    "social": "excellent|good|needs_attention|needs_support", 
    "school": "excellent|good|needs_attention|needs_support",
    "self": "excellent|good|needs_attention|needs_support"
  },
  "strengths": ["Detailed strength description 1 (complete sentence)", "Detailed strength description 2 (complete sentence)", "Detailed strength description 3 (complete sentence)"],
  "suggestions": ["Next exploration mission that elementary students can do directly 1", "Next exploration mission that elementary students can do directly 2", "Next exploration mission that elementary students can do directly 3"]
}

Please consider the following in your analysis:
1. The analysis should be appropriate for elementary students.
2. Emphasize positive aspects and express negative aspects as "growth opportunities."
3. suggestions should be specific exploration missions that elementary students can do directly (e.g., "Create a new game with friends", "Cook with family").
4. Write everything in English.
5. categoryStatus must be one of the specified 4 values.

The response must be in valid JSON format.
`;
    } else if (currentLanguage === 'th') {
        prompt += `

{
  "summary": "สรุปสภาพจิตใจโดยรวม (2-3 ประโยค)",
  "categoryResults": {
    "family": "การวิเคราะห์ด้านครอบครัว (2-3 ประโยค)",
    "social": "การวิเคราะห์ด้านสังคม (2-3 ประโยค)",
    "school": "การวิเคราะห์ด้านโรงเรียน (2-3 ประโยค)",
    "self": "การวิเคราะห์ด้านตัวตน (2-3 ประโยค)"
  },
  "categoryStatus": {
    "family": "excellent|good|needs_attention|needs_support",
    "social": "excellent|good|needs_attention|needs_support", 
    "school": "excellent|good|needs_attention|needs_support",
    "self": "excellent|good|needs_attention|needs_support"
  },
  "strengths": ["คำอธิบายจุดแข็งที่ละเอียด 1 (ประโยคสมบูรณ์)", "คำอธิบายจุดแข็งที่ละเอียด 2 (ประโยคสมบูรณ์)", "คำอธิบายจุดแข็งที่ละเอียด 3 (ประโยคสมบูรณ์)"],
  "suggestions": ["ภารกิจสำรวจต่อไปที่นักเรียนประถมสามารถทำได้โดยตรง 1", "ภารกิจสำรวจต่อไปที่นักเรียนประถมสามารถทำได้โดยตรง 2", "ภารกิจสำรวจต่อไปที่นักเรียนประถมสามารถทำได้โดยตรง 3"]
}

กรุณาพิจารณาสิ่งต่อไปนี้ในการวิเคราะห์:
1. การวิเคราะห์ควรเหมาะสมสำหรับนักเรียนประถม
2. เน้นด้านบวกและแสดงด้านลบเป็น "โอกาสในการเติบโต"
3. suggestions ควรเป็นภารกิจสำรวจที่เฉพาะเจาะจงที่นักเรียนประถมสามารถทำได้โดยตรง (เช่น "สร้างเกมใหม่กับเพื่อน", "ทำอาหารกับครอบครัว")
4. เขียนทุกอย่างเป็นภาษาไทย
5. categoryStatus ต้องเป็นหนึ่งในค่า 4 ค่าที่ระบุไว้

การตอบกลับต้องอยู่ในรูปแบบ JSON ที่ถูกต้อง
`;
    }

    try {
        const apiKey = await getSafeApiKey();
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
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
                    temperature: 0.2,
                    topP: 0.8,
                    topK: 40,
                    maxOutputTokens: 2048,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`API 응답 오류: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.candidates && data.candidates.length > 0 && 
            data.candidates[0].content && 
            data.candidates[0].content.parts && 
            data.candidates[0].content.parts.length > 0) {

            const responseText = data.candidates[0].content.parts[0].text;

            try {
                console.log('=== AI 응답 전체 텍스트 ===');
                console.log(responseText);
                console.log('=== AI 응답 끝 ===');
                
                // 1. 응답 정리 (앞뒤 공백 제거)
                let cleanedText = responseText.trim();
                
                // 2. 코드 블록이 있다면 제거
                const codeBlockMatch = cleanedText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
                if (codeBlockMatch) {
                    cleanedText = codeBlockMatch[1].trim();
                    console.log('=== 코드 블록에서 추출 ===');
                    console.log(cleanedText);
                    console.log('=== 코드 블록 추출 끝 ===');
                }
                
                // 3. JSON 객체만 추출
                const jsonStart = cleanedText.indexOf('{');
                const jsonEnd = cleanedText.lastIndexOf('}');
                
                console.log('JSON 시작 위치:', jsonStart, '끝 위치:', jsonEnd);
                
                if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
                    const jsonString = cleanedText.substring(jsonStart, jsonEnd + 1);
                    console.log('=== 추출된 JSON ===');
                    console.log(jsonString);
                    console.log('=== JSON 추출 끝 ===');
                    
                    // 4. JSON 파싱 시도
                    const parsed = JSON.parse(jsonString);
                    console.log('JSON 파싱 성공!');
                    console.log('파싱된 객체:', parsed);
                    
                    // 5. 필수 필드 검증
                    if (parsed.summary && parsed.categoryResults && parsed.categoryStatus && 
                        parsed.strengths && parsed.suggestions) {
                        console.log('✅ 모든 필수 필드 있음 - AI 분석 결과 사용');
                        return parsed;
                    } else {
                        console.log('❌ 필수 필드 누락:', {
                            hasSummary: !!parsed.summary,
                            hasCategoryResults: !!parsed.categoryResults,
                            hasCategoryStatus: !!parsed.categoryStatus,
                            hasStrengths: !!parsed.strengths,
                            hasSuggestions: !!parsed.suggestions
                        });
                        console.log('대체 분석 사용');
                        return createFallbackAnalysis(responseText);
                    }
                } else {
                    console.log('❌ JSON 구조를 찾을 수 없음, 대체 분석 사용');
                    return createFallbackAnalysis(responseText);
                }
                
            } catch (jsonError) {
                console.error('❌ JSON 파싱 오류:', jsonError);
                console.log('오류로 인해 대체 분석 사용');
                return createFallbackAnalysis(responseText);
            }
        } else {
            throw new Error('API 응답에서 텍스트를 추출할 수 없습니다.');
        }
    } catch (error) {
        console.error('Gemini API 호출 오류:', error);
        return generateBasicAnalysis(categorizedResponses);
    }
}

// 대체 분석 생성 (API 실패 시)
function createFallbackAnalysis(responseText) {
    console.log('대체 분석 생성 중. AI 응답에서 텍스트 분석 시도:', responseText.substring(0, 100));
    
    // AI 응답 텍스트에서 키워드 분석하여 더 구체적인 대체 분석 생성
    const positiveKeywords = ['좋', '행복', '사랑', '친구', '재미', '즐거', '기쁘', '좋아'];
    const concernKeywords = ['싫', '화', '슬프', '무서', '걱정', '힘들', '어려', '외로'];
    
    const textLower = responseText.toLowerCase();
    const positiveCount = positiveKeywords.filter(word => textLower.includes(word)).length;
    const concernCount = concernKeywords.filter(word => textLower.includes(word)).length;
    
    let overallStatus = 'good';
    let summaryText = 'SCT 검사에 성실하게 참여해주셔서 감사합니다. 건강한 마음 상태를 보여주고 있습니다.';
    
    if (concernCount > positiveCount && concernCount > 2) {
        overallStatus = 'needs_attention';
        summaryText = 'SCT 검사에 참여해주셔서 감사합니다. 몇 가지 관심이 필요한 영역이 발견되었습니다.';
    } else if (positiveCount > concernCount + 2) {
        overallStatus = 'excellent';
        summaryText = 'SCT 검사에 참여해주셔서 감사합니다. 매우 긍정적이고 건강한 마음 상태를 보여주고 있습니다.';
    }
    
    return {
        summary: summaryText,
        categoryResults: {
            family: "가족 영역에서 나타난 응답 패턴을 통해 가족 관계에 대한 인식과 정서적 연결을 살펴볼 수 있었습니다.",
            social: "사회 영역에서의 응답을 통해 또래 관계와 사회적 상호작용에 대한 태도를 확인할 수 있었습니다.",
            school: "학교 영역에서의 응답을 통해 학습 환경과 학교 생활에 대한 적응 정도를 파악할 수 있었습니다.",
            self: "자기 영역에서의 응답을 통해 자아 인식과 자기 이해 수준을 살펴볼 수 있었습니다."
        },
        categoryStatus: {
            family: overallStatus,
            social: overallStatus,
            school: overallStatus,
            self: overallStatus
        },
        strengths: [
            "마음속 생각과 느낌을 언어로 표현할 수 있는 의사소통 능력과 어휘력이 풍부합니다",
            "자신에 대해 깊이 생각해보고 이해하려고 노력하는 자기성찰 능력과 내적 탐구력이 있습니다",
            "주어진 문장을 나만의 방식으로 완성하는 창의적 사고력과 상상력이 발달되어 있습니다"
        ],
        suggestions: [
            "자신의 감정과 생각을 글이나 말로 계속 표현해보는 연습을 해보세요",
            "가족이나 친구들과 마음속 이야기를 나누는 시간을 가져보세요",
            "새로운 활동이나 취미를 통해 자신의 숨겨진 강점을 발견해보세요"
        ]
    };
}

// 기본 분석 생성 (API 키 없을 때)
function generateBasicAnalysis(categorizedResponses) {
    const responseCounts = Object.values(categorizedResponses).map(category => category.length);
    const totalResponses = responseCounts.reduce((sum, count) => sum + count, 0);

    if (totalResponses === 0) {
        return {
            summary: "모든 문항에 응답해주셔서 감사합니다. 분석을 위해 더 많은 정보가 필요할 수 있습니다.",
            categoryResults: {
                family: "가족 영역에 대한 응답이 충분하지 않습니다.",
                social: "사회 영역에 대한 응답이 충분하지 않습니다.",
                school: "학교 영역에 대한 응답이 충분하지 않습니다.",
                self: "자기 영역에 대한 응답이 충분하지 않습니다."
            },
            categoryStatus: {
                family: "needs_attention",
                social: "needs_attention",
                school: "needs_attention", 
                self: "needs_attention"
            },
            strengths: [
                "끝까지 포기하지 않고 문장완성 활동에 참여하는 성실함과 꾸준함이 있습니다",
                "자신의 솔직한 생각과 마음을 드러내는 용기와 진정성을 가지고 있습니다",
                "자기 자신을 더 잘 알고 이해하기 위해 노력하는 자기계발 의지와 성장 동기가 있습니다"
            ],
            suggestions: [
                "자신의 감정과 생각을 계속 표현해보기",
                "다양한 상황에서 자신의 반응 관찰하기",
                "가족, 친구들과 더 많이 대화하기"
            ]
        };
    }

    return {
        summary: "SCT 검사에 성실하게 참여해주셔서 감사합니다. 당신의 응답을 통해 여러 영역에서 자신을 잘 표현하는 능력이 있음을 확인할 수 있었습니다.",
        categoryResults: {
            family: categorizedResponses.family.length > 0 ? 
                "가족 영역에 대한 응답을 통해 가족 간의 상호작용 패턴과 정서적 연결을 살펴볼 수 있었습니다." : 
                "가족 영역에 대한 응답이 충분하지 않습니다.",
            social: categorizedResponses.social.length > 0 ? 
                "사회 영역에 대한 응답을 통해 또래 관계와 사회적 상호작용에 대한 태도를 확인할 수 있었습니다." : 
                "사회 영역에 대한 응답이 충분하지 않습니다.",
            school: categorizedResponses.school.length > 0 ? 
                "학교 영역에 대한 응답을 통해 학습에 대한 태도와 학교 생활 적응 정도를 파악할 수 있었습니다." : 
                "학교 영역에 대한 응답이 충분하지 않습니다.",
            self: categorizedResponses.self.length > 0 ? 
                "자기 영역에 대한 응답을 통해 자아 인식과 정체성 형성 과정을 살펴볼 수 있었습니다." : 
                "자기 영역에 대한 응답이 충분하지 않습니다."
        },
        categoryStatus: {
            family: categorizedResponses.family.length > 2 ? "good" : "needs_attention",
            social: categorizedResponses.social.length > 2 ? "good" : "needs_attention",
            school: categorizedResponses.school.length > 2 ? "good" : "needs_attention",
            self: categorizedResponses.self.length > 2 ? "good" : "needs_attention"
        },
        strengths: [
            "문장완성검사에 끝까지 참여하며, 주어진 과제를 성실하게 해내는 책임감과 집중력을 가지고 있습니다",
            "자신의 생각과 감정을 말이나 글로 표현할 수 있는 언어 능력과 소통 기술이 발달되어 있습니다",
            "여러 가지 상황에 대해 깊이 생각해보고 자신을 돌아볼 줄 아는 성찰 능력과 자기 이해력이 뛰어납니다"
        ],
        suggestions: [
            "자신의 감정과 생각을 더 자세히 탐색해보기",
            "다양한 관계에서 소통하는 방법 연습하기", 
            "자신만의 특별한 강점 발견하기"
        ]
    };
}

// 결과를 교사에게 공유 (중복 방지) - 이제는 호출하지 않음
async function shareResultWithTeacher() {
    // 🔧 중복 저장 방지 - 이제 showSctResults에서 한 번만 저장하므로 이 함수는 실행하지 않음
    console.log('shareResultWithTeacher 호출됨 - 중복 방지를 위해 실행하지 않음');
    
    if (!SCTState.analysisResults) {
        console.log('공유할 분석 결과가 없습니다.');
        return;
    }

    // 이미 저장된 기록이 있는지 확인 (중복 방지)
    if (SCTState.alreadySaved) {
        console.log('이미 저장된 검사 결과입니다. 중복 저장을 방지합니다.');
        return;
    }

    console.log('⚠️ 이 함수는 더 이상 실행되지 않습니다. showSctResults에서 이미 저장했습니다.');
    return;
}

// 간소화된 돌아가기 함수
function goBackFromSct() {
    console.log("SCT 검사 결과에서 돌아가기");

    // 스크롤 스타일 원복
    document.body.style.overflow = '';
    document.body.classList.remove('sct-result-active');

    // 현재 테스트 ID 초기화
    AppState.currentTestId = null;

    // 교사 대시보드가 활성화되어 있는지 확인
    const teacherDashboard = document.getElementById('teacher-dashboard');
    const isTeacherMode = teacherDashboard && !teacherDashboard.classList.contains('hidden');
    
    if (isTeacherMode) {
        console.log('교사 대시보드로 돌아가기');
        showScreen('teacher-dashboard');
        
        // 학생 관리 탭 활성화
        setTimeout(() => {
            const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
            if (studentManagementTab) {
                studentManagementTab.click();
                console.log('학생 관리 탭 활성화');
            }
        }, 100);
        return;
    }

    if (getSafeAppState().previousScreen === 'student-profile') {
        // 프로필 화면으로 돌아가기
        showScreen('student-profile');

        // 검사 기록 새로고침 후 탭 활성화
        setTimeout(() => {
            console.log('검사 기록 새로고침 시작');
            
            // 검사 기록 새로고침 함수 호출
            if (typeof window.loadTestHistory === 'function') {
                window.loadTestHistory().then(() => {
                    console.log('검사 기록 새로고침 완료');
                    
                    // 검사 기록 탭 활성화
                    const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                    if (testHistoryTab) {
                        testHistoryTab.click();
                        console.log('검사 기록 탭 활성화 완료');
                    }
                }).catch(error => {
                    console.error('검사 기록 새로고침 오류:', error);
                    
                    // 오류가 발생해도 탭은 활성화
                    const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                    if (testHistoryTab) {
                        testHistoryTab.click();
                    }
                });
            } else {
                console.warn('loadTestHistory 함수를 찾을 수 없음. 탭만 활성화');
                const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                if (testHistoryTab) {
                    testHistoryTab.click();
                }
            }
        }, 100);
    } else {
        // 🔧 최적화: 대시보드로 직접 전환 (깜빡임 방지)
        console.log('🔙 SCT에서 학생 대시보드로 직접 전환');
        
        // 중복 호출 방지 플래그 설정
        window.isScreenTransitioning = true;
        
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
    const appState = getSafeAppState();
    appState.previousScreen = appState.currentScreen;
    appState.currentScreen = 'student-dashboard';
        
        // 스크롤 위치 초기화
        window.scrollTo({ top: 0, behavior: 'auto' });
        
        // 태블릿 최적화 클래스 추가
        document.body.classList.add('student-dashboard-active');
        
        console.log('🔙 SCT에서 학생 대시보드로 화면 전환 완료');
        
        // 화면 전환 완료 후 플래그 해제
        setTimeout(() => {
            window.isScreenTransitioning = false;
        }, 100);
    }
}

/**
 * 🆕 상황별 SCT 결과지 버튼 설정
 */
function setupSctResultButtons() {
    console.log('📝 SCT 결과지 버튼 설정 시작');
    
    // 상황 판단
    const situation = determineCurrentSctSituation();
    console.log('🔍 현재 SCT 상황:', situation);
    
    // 기존 하단 버튼 영역 정리
    cleanupExistingSctButtons();
    
    // 상황에 따른 버튼 생성
    switch (situation.type) {
        case 'after_test_completion':
            createSctTestCompletionButton();
            break;
        case 'viewing_history':
            createSctStudentHistoryButton();
            break;
        default:
            // 교사 또는 기타 상황
            createSctTeacherViewButton();
    }
}

/**
 * 기존 SCT 버튼들 정리
 */
function cleanupExistingSctButtons() {
    // 기존 module-footer의 버튼들 정리
    const moduleFooter = document.querySelector('#sct-module .module-footer');
    if (moduleFooter) {
        moduleFooter.style.display = 'none';
    }
    
    // 기존 결과 영역의 버튼들 정리
    const existingButtons = document.querySelectorAll('.sct-result-actions, .sct-action-buttons');
    existingButtons.forEach(btn => btn.remove());
}

/**
 * 1. 검사 완료 후 상황 - "검사 완료하기" 버튼
 */
function createSctTestCompletionButton() {
    const resultContainer = document.getElementById('sct-result');
    if (!resultContainer) return;
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'sct-result-actions';
    buttonContainer.innerHTML = `
        <div class="completion-guide">
            <p><i class='bx bx-info-circle'></i> ${window.t ? window.t('sct.reflection.completeInstruction', '성찰일기를 작성하고 검사를 완료해주세요.') : '성찰일기를 작성하고 검사를 완료해주세요.'}</p>
        </div>
        <div class="action-buttons">
            <button id="sct-complete-test-btn" class="btn btn-primary">
                <i class='bx bx-check-circle'></i> 검사 완료하기
            </button>
        </div>
        <style>
            .sct-result-actions {
                margin-top: 30px;
                padding: 20px;
                text-align: center;
                border-top: 2px solid #e0e7ff;
                background: #f8faff;
            }
            .completion-guide {
                margin-bottom: 15px;
            }
            .completion-guide p {
                color: #4f46e5;
                font-weight: 500;
                margin: 0;
            }
            .action-buttons {
                display: flex;
                justify-content: center;
                gap: 15px;
            }
        </style>
    `;
    
    resultContainer.appendChild(buttonContainer);
    
    // 검사 완료 버튼 이벤트
    const completeBtn = document.getElementById('sct-complete-test-btn');
    if (completeBtn) {
        completeBtn.addEventListener('click', async function() {
            await handleSctTestCompletion();
        });
    }
    
    console.log('✅ SCT 검사 완료 버튼 생성 완료');
}

/**
 * 2. 학생 대시보드 검사기록 상황 - "학생 대시보드로 돌아가기" 버튼
 */
function createSctStudentHistoryButton() {
    const resultContainer = document.getElementById('sct-result');
    if (!resultContainer) return;
    
    // 🆕 성찰일기 섹션의 버튼들 숨기기
    hideReflectionButtons();
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'sct-result-actions';
    buttonContainer.innerHTML = `
        <div class="action-buttons">
            <button id="sct-back-to-dashboard-btn" class="btn btn-secondary">
                <i class='bx bx-arrow-back'></i> ${typeof window.t === 'function' ? window.t('buttons.saveAndBackToDashboard') : '저장하고 학생 대시보드로 돌아가기'}
            </button>
        </div>
        <style>
            .sct-result-actions {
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
    
    // 대시보드 돌아가기 버튼 이벤트
    const backBtn = document.getElementById('sct-back-to-dashboard-btn');
    if (backBtn) {
        backBtn.addEventListener('click', async function() {
            await handleSctStudentHistoryReturn();
        });
    }
    
    console.log('✅ SCT 학생 대시보드 돌아가기 버튼 생성 완료');
}

/**
 * 🆕 성찰일기 섹션의 버튼들 숨기기
 */
function hideReflectionButtons() {
    // 성찰일기 액션 버튼들 숨기기
    const reflectionActions = document.querySelector('#sct-reflection-section .reflection-actions');
    if (reflectionActions) {
        reflectionActions.style.display = 'none';
    }
    
    // 개별 버튼들도 확인해서 숨기기
    const saveBtn = document.getElementById('save-sct-reflection');
    
    if (saveBtn) {
        saveBtn.style.display = 'none';
    }
    
    console.log('🚫 SCT 성찰일기 버튼들 숨김 처리 완료');
}

/**
 * 3. 교사 대시보드 상황 - "교사 대시보드로 돌아가기" 버튼
 */
function createSctTeacherViewButton() {
    const resultContainer = document.getElementById('sct-result');
    if (!resultContainer) return;
    
    // 🆕 성찰일기 섹션의 버튼들 숨기기 (교사용에서도)
    hideReflectionButtons();
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'sct-result-actions';
    buttonContainer.innerHTML = `
        <div class="action-buttons">
            <button id="sct-back-to-teacher-btn" class="btn btn-secondary">
                <i class='bx bx-arrow-back'></i> 교사 대시보드로 돌아가기
            </button>
        </div>
        <style>
            .sct-result-actions {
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
    
    // 교사 화면 돌아가기 버튼 이벤트
    const backBtn = document.getElementById('sct-back-to-teacher-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            handleSctTeacherReturn();
        });
    }
    
    console.log('✅ SCT 교사 화면 돌아가기 버튼 생성 완료');
}

/**
 * 1. 검사 완료 처리
 */
async function handleSctTestCompletion() {
    console.log('📝 SCT 검사 완료 처리 시작');
    
    // 🔧 수정: handleSctAfterTestCompletion과 동일한 엄격한 검증 사용
    // 성찰일기 작성 완전성 검사 - 더 엄격한 검증
    const reflectionData = {
        surprised: document.getElementById('sct-reflection-surprised')?.value || '',
        discovery: document.getElementById('sct-reflection-discovery')?.value || '',
        strengths: document.getElementById('sct-reflection-strengths')?.value || ''
    };

    // 모든 필드 작성 확인 (필수 작성)
    const isEmpty = {
        surprised: !reflectionData.surprised || reflectionData.surprised.length < 5,
        discovery: !reflectionData.discovery || reflectionData.discovery.length < 5, 
        strengths: !reflectionData.strengths || reflectionData.strengths.length < 5
    };

    // 현재 언어 확인
    const currentLang = window.I18n?.currentLanguage || 'ko';
    
    // 직접 번역 데이터에서 필드명 가져오기
    const getFieldName = (field) => {
        const fieldNames = {
            'ko': {
                'surprised': '탐험 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            },
            'en': {
                'surprised': 'Most surprising part of exploration results',
                'discovery': 'New aspects I discovered about myself',
                'strengths': 'Aspects I want to develop further'
            },
            'th': {
                'surprised': 'ส่วนที่น่าประหลาดใจที่สุดจากผลการสำรวจ',
                'discovery': 'ด้านใหม่ของตัวเองที่ค้นพบ',
                'strengths': 'ด้านที่ต้องการพัฒนาต่อไป'
            }
        };
        return fieldNames[currentLang]?.[field] || fieldNames['ko']?.[field] || field;
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightSctIncompleteFields(isEmpty);
        
        // 🔧 성찰일기 미작성 시 작성 요청 - 절대 대시보드로 이동하지 않음 (완료 알림1)
        const currentLang1 = window.I18n?.currentLanguage || 'ko';
        const alertTexts1 = {
            'ko': {
                'incompleteAlert': '📝 성찰일기를 모두 작성해야 검사가 완료됩니다!',
                'requiredItems': '작성이 필요한 항목:',
                'minCharacters': '각 항목마다 최소 5자 이상 작성해주세요.'
            },
            'en': {
                'incompleteAlert': '📝 You must complete all reflection journal entries to finish the test!',
                'requiredItems': 'Items that need to be completed:',
                'minCharacters': 'Please write at least 5 characters for each item.'
            },
            'th': {
                'incompleteAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อให้การทดสอบเสร็จสิ้น!',
                'requiredItems': 'รายการที่ต้องเขียนให้เสร็จ:',
                'minCharacters': 'กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ'
            }
        };
        
        const texts1 = alertTexts1[currentLang1] || alertTexts1['ko'];
        const alertMessage1 = `${texts1.incompleteAlert}\n\n${texts1.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${texts1.minCharacters}`;
        showSctAlert('', true, emptyFields, 'incompleteAlert');
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'sct-reflection-surprised' :
                               isEmpty.discovery ? 'sct-reflection-discovery' :
                               'sct-reflection-strengths';
        
        const fieldElement = document.getElementById(firstEmptyField);
        if (fieldElement) {
            fieldElement.focus();
            fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // 🔧 명시적으로 함수 종료하여 대시보드 이동 차단
        console.log('❌ 성찰일기 미완성으로 검사 완료 차단됨 (handleSctTestCompletion)');
        return; // 대시보드로 이동하지 않고 함수 종료
    }
    
    // 성찰일기 작성이 모두 완료된 경우에만 저장 후 대시보드로 이동
    try {
        console.log('성찰일기 저장 후 대시보드로 돌아가기');
        const saveResult = await saveSctReflectionAuto();
        
        if (saveResult === true) {
            // 저장 성공 시 대시보드로 이동
            console.log('성찰일기 저장 성공, 대시보드로 이동');
            showSctAlert('🎉 생각 탐험수첩 검사가 완료되었습니다!');
            showScreen('student-dashboard');
        } else {
            // 저장 실패 시에도 작성이 완료되었으면 사용자에게 선택권 부여
            const forceReturn = confirm(t('sct.reflection.saveFailure'));
            if (forceReturn) {
                console.log('사용자 선택에 의해 대시보드로 이동');
                showScreen('student-dashboard');
            }
        }
    } catch (error) {
        console.error('SCT 검사 완료 처리 오류:', error);
        // 예외 발생 시에도 사용자에게 선택권 부여
        const forceReturn = confirm(t('sct.reflection.saveException'));
        if (forceReturn) {
            showScreen('student-dashboard');
        }
    }
}

/**
 * 2. 학생 대시보드 검사기록에서 돌아가기 처리
 */
async function handleSctStudentHistoryReturn() {
    console.log('👨‍🎓 SCT 학생 검사기록에서 돌아가기 처리');
    
    // 🆕 먼저 성찰일기 작성 완전성 검사
    const reflectionData = {
        surprised: document.getElementById('sct-reflection-surprised')?.value || '',
        discovery: document.getElementById('sct-reflection-discovery')?.value || '',
        strengths: document.getElementById('sct-reflection-strengths')?.value || ''
    };

    // 모든 필드 작성 확인 (필수 작성)
    const isEmpty = {
        surprised: !reflectionData.surprised || reflectionData.surprised.length < 5,
        discovery: !reflectionData.discovery || reflectionData.discovery.length < 5, 
        strengths: !reflectionData.strengths || reflectionData.strengths.length < 5
    };

    // 현재 언어 확인
    const currentLang2 = window.I18n?.currentLanguage || 'ko';
    
    // 직접 번역 데이터에서 필드명 가져오기
    const getFieldName2 = (field) => {
        const fieldNames = {
            'ko': {
                'surprised': '탐험 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            },
            'en': {
                'surprised': 'Most surprising part of exploration results',
                'discovery': 'New aspects I discovered about myself',
                'strengths': 'Aspects I want to develop further'
            },
            'th': {
                'surprised': 'ส่วนที่น่าประหลาดใจที่สุดจากผลการสำรวจ',
                'discovery': 'ด้านใหม่ของตัวเองที่ค้นพบ',
                'strengths': 'ด้านที่ต้องการพัฒนาต่อไป'
            }
        };
        return fieldNames[currentLang2]?.[field] || fieldNames['ko']?.[field] || field;
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName2('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName2('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName2('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightSctIncompleteFields(isEmpty);
        
        // 🔧 성찰일기 미작성 시 작성 요청 - 절대 대시보드로 이동하지 않음
        // 하드코딩 번역으로 alert 메시지 생성 (돌아가기 알림)
        const currentLang2 = window.I18n?.currentLanguage || 'ko';
        const alertTexts2 = {
            'ko': {
                'incompleteReturnAlert': '📝 성찰일기를 모두 작성해야 돌아갈 수 있습니다!',
                'requiredItems': '작성이 필요한 항목:',
                'minCharacters': '각 항목마다 최소 5자 이상 작성해주세요.'
            },
            'en': {
                'incompleteReturnAlert': '📝 You must complete all reflection journal entries to go back!',
                'requiredItems': 'Items that need to be completed:',
                'minCharacters': 'Please write at least 5 characters for each item.'
            },
            'th': {
                'incompleteReturnAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อกลับไป!',
                'requiredItems': 'รายการที่ต้องเขียนให้เสร็จ:',
                'minCharacters': 'กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ'
            }
        };
        
        const texts2 = alertTexts2[currentLang2] || alertTexts2['ko'];
        const alertMessage2 = `${texts2.incompleteReturnAlert}\n\n${texts2.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${texts2.minCharacters}`;
        showSctAlert('', true, emptyFields, 'incompleteReturnAlert');
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'sct-reflection-surprised' :
                               isEmpty.discovery ? 'sct-reflection-discovery' :
                               'sct-reflection-strengths';
        
        const fieldElement = document.getElementById(firstEmptyField);
        if (fieldElement) {
            fieldElement.focus();
            fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // 🔧 명시적으로 함수 종료하여 대시보드 이동 차단
        console.log('❌ 성찰일기 미완성으로 돌아가기 차단됨 (handleSctStudentHistoryReturn)');
        return; // 대시보드로 이동하지 않고 함수 종료
    }
    
    // 🆕 성찰일기가 완성된 경우 자동 저장 시도
    try {
        console.log('📝 성찰일기 완성됨 - 자동 저장 시도');
        const saveResult = await saveSctReflectionAuto();
        
        if (saveResult === false) {
            // 저장 실패 시 (이론적으로는 발생하지 않아야 함)
            console.log('⚠️ 예상치 못한 저장 실패');
            return;
        }
        
        console.log('✅ 성찰일기 자동 저장 완료');
    } catch (error) {
        console.error('성찰일기 자동 저장 오류:', error);
        showSctAlert('성찰일기 저장 중 오류가 발생했습니다.\n그래도 돌아가시겠어요?');
        // 오류가 발생해도 계속 진행 (사용자 선택에 맡김)
    }
    
    // 학생 프로필로 돌아가기
    AppState.currentTestId = null;
    showScreen('student-profile');
    
    // 검사기록 탭 활성화
    setTimeout(() => {
        const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
        if (testHistoryTab) {
            testHistoryTab.click();
        }
    }, 100);
}

/**
 * 3. 교사 대시보드에서 돌아가기 처리
 */
function handleSctTeacherReturn() {
    console.log('🎓 SCT 교사 화면으로 돌아가기 처리');
    
    // 알림 없이 교사 대시보드로 돌아가기
    AppState.currentTestId = null;
    showScreen('teacher-dashboard');
    
    // 학생 관리 탭 활성화
    setTimeout(() => {
        const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
        if (studentManagementTab) {
            studentManagementTab.click();
        }
    }, 100);
}

// 🆕 호환성을 위한 기존 함수 유지
function setupSctConfirmButton(isNewTestResult = false) {
    console.log('⚠️ setupSctConfirmButton 호출됨 - 새로운 방식으로 처리');
    setTimeout(() => {
        setupSctResultButtons();
    }, 100);
}

// 🆕 성찰일기가 이미 저장되었는지 확인하는 함수
function checkSctReflectionSaved() {
    // 성찰일기 섹션이 숨겨져 있으면 이미 저장된 것으로 판단
    const reflectionSection = document.querySelector('#sct-reflection-section');
    if (!reflectionSection || reflectionSection.style.display === 'none') {
        return true;
    }
    
    // 성찰일기 저장 버튼이 "수정하기"로 변경되어 있으면 이미 저장된 것
    const saveBtn = document.getElementById('save-sct-reflection');
    if (saveBtn && saveBtn.textContent.includes('수정하기')) {
        return true;
    }
    
    // 성찰일기 내용이 모두 작성되어 있고 원본 데이터가 있으면 이미 저장된 것으로 판단
    const surprisedField = document.getElementById('sct-reflection-surprised');
    const discoveryField = document.getElementById('sct-reflection-discovery');
    const strengthsField = document.getElementById('sct-reflection-strengths');
    
    if (surprisedField && discoveryField && strengthsField) {
        const hasOriginalData = surprisedField.dataset.original !== undefined &&
                               discoveryField.dataset.original !== undefined &&
                               strengthsField.dataset.original !== undefined;
        
        if (hasOriginalData) {
            return true; // 원본 데이터가 있으면 이미 로드된 상태
        }
    }
    
    return false; // 새로 작성해야 하는 상태
}

// 🆕 SCT 확인 처리 진행 중 플래그
let sctConfirmInProgress = false;

// 🆕 SCT 확인 버튼 처리 함수
async function handleSctConfirm() {
    // 중복 실행 방지
    if (sctConfirmInProgress) {
        console.log('SCT 확인 처리가 이미 진행 중입니다.');
        return;
    }
    
    sctConfirmInProgress = true;
    console.log('SCT 확인 처리 시작');
    
    try {
        // 현재 상황 판단
        const currentSituation = determineCurrentSctSituation();
        console.log('현재 SCT 상황:', currentSituation);
        
        // 상황에 따른 처리
        switch (currentSituation.type) {
            case 'after_test_completion':
                await handleSctAfterTestCompletion();
                break;
            case 'viewing_history':
                await handleSctViewingHistory(currentSituation.hasReflectionChanges);
                break;
            case 'during_test':
                await handleSctDuringTest();
                break;
            default:
                console.log('알 수 없는 상황, 기본 처리');
                goBackFromSct();
        }
        
    } catch (error) {
        console.error('SCT 확인 처리 오류:', error);
        showSctAlert('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        // 처리 완료 후 플래그 해제
        setTimeout(() => {
            sctConfirmInProgress = false;
            console.log('SCT 확인 처리 완료 - 플래그 해제');
        }, 1000);
    }
}

/**
 * 🆕 간단한 SCT 상황 판단 함수 (3가지 경우의 수)
 * @returns {Object} - 상황 정보
 */
function determineCurrentSctSituation() {
    console.log('📝 SCT 상황 판단 시작');
    
    // AppState 존재 여부 확인
    if (!window.AppState) {
        console.warn('⚠️ AppState가 아직 로드되지 않음, 기본 테스트 모드로 설정');
        return { 
            type: 'test', 
            mode: 'test', 
            testId: null, 
            isStudentView: false,
            isTeacherView: false 
        };
    }
    
    // 1. 학생 검사기록 조회인지 먼저 확인 (우선순위 높음)
    const urlParams = new URLSearchParams(window.location.search);
    const testIdFromUrl = urlParams.get('testId');
    const testIdFromAppState = window.AppState.currentTestId;
    const isFromStudentProfile = window.AppState.previousScreen === 'student-profile';
    const isStudentUser = window.AppState.currentUser?.userType === 'student';
    
    const hasTestId = (testIdFromUrl && testIdFromUrl.trim() !== '') || 
                      (testIdFromAppState && testIdFromAppState.trim() !== '');
    
    // 학생이 검사기록을 보는 경우를 우선 확인
    if ((hasTestId || isFromStudentProfile) && isStudentUser) {
        console.log('📖 학생 검사기록 조회 - 검사기록 모드 (studentUser:', isStudentUser, ', previousScreen:', window.AppState?.previousScreen, ')');
        return {
            type: 'viewing_history',
            testId: testIdFromUrl || testIdFromAppState,
            description: '학생이 과거 검사 결과 조회'
        };
    }
    
    // 2. 교사 대시보드에서 접근한 경우 확인
    const isTeacherViewMode = window.isTeacherViewMode === true;
    const isTeacher = getSafeUserInfo().userType === 'teacher';
    const teacherDashboard = document.getElementById('teacher-dashboard');
    const isFromTeacher = teacherDashboard && !teacherDashboard.classList.contains('hidden');
    
    if (isTeacherViewMode || (isTeacher && isFromTeacher)) {
        console.log('🎓 교사 대시보드에서 접근 - 교사 모드 (isTeacherViewMode:', isTeacherViewMode, ', isTeacher:', isTeacher, ')');
        return {
            type: 'teacher_view',
            description: '교사가 학생 검사 결과 조회'
        };
    }
    
    // 3. 검사 완료 직후 상황 (새로 검사를 마친 경우)
    // 🔧 수정: 검사 완료 직후 판단 조건 완화 - isFromStudentProfile이어도 새로 검사 완료한 경우가 있음
    const resultScreen = document.getElementById('sct-result');
    const isResultVisible = resultScreen && !resultScreen.classList.contains('hidden');
    
    // 성찰일기 섹션이 있고 아직 저장되지 않은 상태라면 검사 완료 직후로 판단
    const reflectionSection = document.querySelector('#sct-reflection-section');
    const hasReflectionSection = reflectionSection && reflectionSection.style.display !== 'none';
    const hasUnsavedReflection = hasReflectionSection && !checkSctReflectionSaved();
    
    if (isResultVisible && hasUnsavedReflection && isStudentUser) {
        console.log('🎯 검사 완료 직후 - 성찰일기 작성 필요 (검사 완료 모드)');
        return {
            type: 'after_test_completion',
            description: '학생이 방금 검사를 완료한 상황 - 성찰일기 작성 필요'
        };
    }
    
    // 4. 기본값 - 학생 검사기록으로 처리 (안전장치)
    console.log('❓ 명확하지 않은 상황 - 학생 검사기록 모드로 기본 설정');
        return {
            type: 'viewing_history',
            testId: testIdFromUrl || testIdFromAppState,
            description: '알 수 없는 상황 - 학생 검사기록으로 기본 처리'
        };
}

/**
 * SCT 검사 완료 직후 상황 처리
 */
async function handleSctAfterTestCompletion() {
    // 성찰일기 작성 완전성 검사 - 더 엄격한 검증
    const reflectionData = {
        surprised: document.getElementById('sct-reflection-surprised')?.value || '',
        discovery: document.getElementById('sct-reflection-discovery')?.value || '',
        strengths: document.getElementById('sct-reflection-strengths')?.value || ''
    };

    // 모든 필드 작성 확인 (필수 작성)
    const isEmpty = {
        surprised: !reflectionData.surprised || reflectionData.surprised.length < 5,
        discovery: !reflectionData.discovery || reflectionData.discovery.length < 5, 
        strengths: !reflectionData.strengths || reflectionData.strengths.length < 5
    };

    // 현재 언어 확인
    const currentLang3 = window.I18n?.currentLanguage || 'ko';
    
    // 직접 번역 데이터에서 필드명 가져오기
    const getFieldName3 = (field) => {
        const fieldNames = {
            'ko': {
                'surprised': '탐험 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            },
            'en': {
                'surprised': 'Most surprising part of exploration results',
                'discovery': 'New aspects I discovered about myself',
                'strengths': 'Aspects I want to develop further'
            },
            'th': {
                'surprised': 'ส่วนที่น่าประหลาดใจที่สุดจากผลการสำรวจ',
                'discovery': 'ด้านใหม่ของตัวเองที่ค้นพบ',
                'strengths': 'ด้านที่ต้องการพัฒนาต่อไป'
            }
        };
        return fieldNames[currentLang3]?.[field] || fieldNames['ko']?.[field] || field;
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName3('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName3('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName3('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightSctIncompleteFields(isEmpty);
        
        // 🔧 성찰일기 미작성 시 작성 요청 - 절대 대시보드로 이동하지 않음 (완료 직후 알림)
        const currentLang3 = window.I18n?.currentLanguage || 'ko';
        const alertTexts3 = {
            'ko': {
                'incompleteAlert': '📝 성찰일기를 모두 작성해야 검사가 완료됩니다!',
                'requiredItems': '작성이 필요한 항목:',
                'minCharacters': '각 항목마다 최소 5자 이상 작성해주세요.'
            },
            'en': {
                'incompleteAlert': '📝 You must complete all reflection journal entries to finish the test!',
                'requiredItems': 'Items that need to be completed:',
                'minCharacters': 'Please write at least 5 characters for each item.'
            },
            'th': {
                'incompleteAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อให้การทดสอบเสร็จสิ้น!',
                'requiredItems': 'รายการที่ต้องเขียนให้เสร็จ:',
                'minCharacters': 'กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ'
            }
        };
        
        const texts3 = alertTexts3[currentLang3] || alertTexts3['ko'];
        const alertMessage3 = `${texts3.incompleteAlert}\n\n${texts3.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${texts3.minCharacters}`;
        showSctAlert('', true, emptyFields, 'incompleteAlert');
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'sct-reflection-surprised' :
                               isEmpty.discovery ? 'sct-reflection-discovery' :
                               'sct-reflection-strengths';
        
        const fieldElement = document.getElementById(firstEmptyField);
        if (fieldElement) {
            fieldElement.focus();
            fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // 🔧 명시적으로 함수 종료하여 대시보드 이동 차단
        console.log('❌ 성찰일기 미완성으로 검사 완료 차단됨');
        return; // 대시보드로 이동하지 않고 함수 종료
    }
        
    // 성찰일기 작성이 모두 완료된 경우에만 저장 후 대시보드로 이동
    try {
        console.log('성찰일기 저장 후 대시보드로 돌아가기');
        const saveResult = await saveSctReflectionAuto();
        
        if (saveResult === true) {
            // 저장 성공 시 대시보드로 이동
            console.log('성찰일기 저장 성공, 대시보드로 이동');
            goBackFromSct();
        } else {
            // 저장 실패 시에도 작성이 완료되었으면 사용자에게 선택권 부여
            const forceReturn = await window.showConfirm(t('sct.reflection.saveFailure'));
            if (forceReturn) {
                console.log('사용자 선택에 의해 대시보드로 이동');
                goBackFromSct();
            }
        }
    } catch (error) {
        console.error('성찰일기 저장 처리 오류:', error);
        // 예외 발생 시에도 사용자에게 선택권 부여
        const forceReturn = await window.showConfirm(t('sct.reflection.saveException'));
        if (forceReturn) {
            goBackFromSct();
        }
    }
}

/**
 * SCT 기록 보기 상황 처리
 * @param {boolean} hasChanges - 성찰일기 수정 여부
 */
async function handleSctViewingHistory(hasChanges) {
    if (hasChanges) {
        // 성찰일기 수정 시 저장 확인
        const result = await window.showConfirm(t('sct.reflection.modified'));
        
        if (result) {
            try {
                console.log('성찰일기 수정 내용 저장 후 대시보드로 돌아가기');
                await saveSctReflection();
                goBackFromSct();
            } catch (error) {
                console.error('성찰일기 저장 오류:', error);
                const forceReturn = await window.showConfirm(t('sct.reflection.saveError', '성찰일기 저장 중 오류가 발생했어요.\n그래도 대시보드로 돌아가시겠어요?'));
                if (forceReturn) {
                    goBackFromSct();
                }
            }
        } else {
            console.log('성찰일기 계속 수정');
        }
    } else {
        // 수정 내용 없으면 바로 대시보드로 이동
        console.log('기록 확인 완료 - 수정 내용 없어 바로 대시보드로 돌아가기');
        goBackFromSct();
    }
}

/**
 * SCT 검사 진행 중 상황 처리
 */
async function handleSctDuringTest() {
    // 기존과 동일한 검사 중단 확인
    const result = await window.showConfirm(t('sct.confirmExit'));
    
    if (result) {
        console.log('SCT 검사 중단 - 대시보드로 돌아가기');
        goBackFromSct();
    } else {
        console.log('SCT 검사 계속 진행');
    }
}

// 🆕 SCT 성찰일기 자동 저장 함수
async function saveSctReflectionAuto() {
    try {
        // testId를 여러 곳에서 찾아보기
        let testId = SCTState.currentTestId || AppState.currentTestId;
        
        // URL 파라미터에서 testId 찾기
        if (!testId) {
            const urlParams = new URLSearchParams(window.location.search);
            testId = urlParams.get('testId');
        }
        
        // 로컬 스토리지에서 찾기
        if (!testId) {
            const storedTestId = localStorage.getItem('currentSctTestId');
            if (storedTestId) {
                testId = storedTestId;
            }
        }
        
        // 🔧 Firebase에서 현재 학생의 최신 SCT 검사 결과 testId 찾기 (강화된 백업 방법)
        if (!testId && window.AppState?.currentUser) {
            try {
                console.log('🔍 Firebase에서 최신 SCT 검사 결과 조회 시작');
                const sctTestsRef = collection(window.db, "sct_tests");
                
                let sctQuery;
                try {
                    // 타임스탬프 정렬 시도
                    sctQuery = query(sctTestsRef, 
                        where("student.school", "==", AppState.currentUser.school),
                        where("student.grade", "==", AppState.currentUser.grade),
                        where("student.class", "==", AppState.currentUser.class),
                        where("student.number", "==", AppState.currentUser.number),
                        orderBy("timestamp", "desc"),
                        limit(1)
                    );
                } catch (sortError) {
                    console.log('타임스탬프 정렬 실패, 정렬 없이 조회:', sortError);
                    // 정렬 없이 조회
                    sctQuery = query(sctTestsRef, 
                        where("student.school", "==", AppState.currentUser.school),
                        where("student.grade", "==", AppState.currentUser.grade),
                        where("student.class", "==", AppState.currentUser.class),
                        where("student.number", "==", AppState.currentUser.number)
                    );
                }
                
                const sctSnapshot = await getDocs(sctQuery);
                if (!sctSnapshot.empty) {
                    // 가장 최신 검사 결과 선택
                    let latestTest = null;
                    let latestTimestamp = 0;
                    
                    sctSnapshot.forEach(doc => {
                        const data = doc.data();
                        const timestamp = new Date(data.timestamp || data.testDate || data.date).getTime();
                        if (timestamp > latestTimestamp) {
                            latestTimestamp = timestamp;
                            latestTest = { id: doc.id, ...data };
                        }
                    });
                    
                    if (latestTest) {
                        testId = latestTest.id;
                        console.log('✅ Firebase에서 최신 SCT 검사 testId 찾음:', testId);
                        
                        // 로컬스토리지에도 저장 (백업용)
                        localStorage.setItem('currentSctTestId', testId);
                    }
                }
            } catch (error) {
                console.error('Firebase SCT 검사 조회 오류:', error);
            }
        }
        
        // 🔧 로컬스토리지 백업 방법 (이전 방식 유지)
        if (!testId) {
            const savedResults = JSON.parse(localStorage.getItem('sctResults') || '[]');
            if (savedResults.length > 0) {
                const latestResult = savedResults[savedResults.length - 1];
                testId = latestResult.testId;
                console.log('백업 방법으로 testId 찾음:', testId);
            }
        }
        
        // 🔧 DOM에서 현재 표시된 결과의 testId 찾기 (추가 백업 방법)
        if (!testId) {
            const resultContainer = document.getElementById('sct-result');
            if (resultContainer) {
                const testIdElement = resultContainer.querySelector('[data-test-id]');
                if (testIdElement) {
                    testId = testIdElement.getAttribute('data-test-id');
                    console.log('DOM에서 testId 찾음:', testId);
                }
            }
        }
        
        console.log('SCT 자동 저장 - testId 확인:', {
            'SCTState.currentTestId': SCTState.currentTestId,
            'AppState.currentTestId': AppState.currentTestId,
            '최종 사용할 testId': testId
        });
        
        if (!testId) {
            console.error('검사 ID를 찾을 수 없습니다. 모든 방법 시도 완료');
            showSctAlert('검사 ID를 찾을 수 없습니다.\n성찰일기를 저장하려면 검사를 다시 실행해주세요.');
            return false;
        }

        // 성찰일기 내용 수집
        const reflectionData = {
            surprised: document.getElementById('sct-reflection-surprised')?.value.trim() || '',
            discovery: document.getElementById('sct-reflection-discovery')?.value.trim() || '',
            strengths: document.getElementById('sct-reflection-strengths')?.value.trim() || '',
            createdAt: new Date().toISOString(),
            studentInfo: {
                school: AppState.currentUser?.school,
                grade: AppState.currentUser?.grade,
                class: AppState.currentUser?.class,
                number: AppState.currentUser?.number,
                name: AppState.currentUser?.name
            }
        };

        // 모든 필드 작성 확인 (필수 작성)
        const isEmpty = {
            surprised: !reflectionData.surprised || reflectionData.surprised.length < 5,
            discovery: !reflectionData.discovery || reflectionData.discovery.length < 5, 
            strengths: !reflectionData.strengths || reflectionData.strengths.length < 5
        };

        // 작성되지 않은 필드가 있으면 저장 실패
        if (isEmpty.surprised || isEmpty.discovery || isEmpty.strengths) {
            // 현재 언어 확인
            const currentLang4 = window.I18n?.currentLanguage || 'ko';
            
            // 직접 번역 데이터에서 필드명 가져오기
            const getFieldName4 = (field) => {
                const fieldNames = {
                    'ko': {
                        'surprised': '탐험 결과 중 가장 놀라웠던 부분',
                        'discovery': '새롭게 알게 된 나의 모습', 
                        'strengths': '앞으로 더 키우고 싶은 나의 모습'
                    },
                    'en': {
                        'surprised': 'Most surprising part of exploration results',
                        'discovery': 'New aspects I discovered about myself',
                        'strengths': 'Aspects I want to develop further'
                    },
                    'th': {
                        'surprised': 'ส่วนที่น่าประหลาดใจที่สุดจากผลการสำรวจ',
                        'discovery': 'ด้านใหม่ของตัวเองที่ค้นพบ',
                        'strengths': 'ด้านที่ต้องการพัฒนาต่อไป'
                    }
                };
                return fieldNames[currentLang4]?.[field] || fieldNames['ko']?.[field] || field;
            };

            const emptyFields = [];
            if (isEmpty.surprised) emptyFields.push(getFieldName4('surprised'));
            if (isEmpty.discovery) emptyFields.push(getFieldName4('discovery'));
            if (isEmpty.strengths) emptyFields.push(getFieldName4('strengths'));
            
            // 🆕 미완성 필드를 빨간색으로 강조표시
            highlightSctIncompleteFields(isEmpty);
            
            // 하드코딩 번역으로 alert 메시지 생성 (저장 알림)
            const currentLangSave = window.I18n?.currentLanguage || 'ko';
            const alertTextsSave = {
                'ko': {
                    'incompleteSaveAlert': '📝 성찰일기를 모두 작성해야 저장됩니다!',
                    'requiredItems': '작성이 필요한 항목:',
                    'minCharacters': '각 항목마다 최소 5자 이상 작성해주세요.'
                },
                'en': {
                    'incompleteSaveAlert': '📝 You must complete all reflection journal entries to save!',
                    'requiredItems': 'Items that need to be completed:',
                    'minCharacters': 'Please write at least 5 characters for each item.'
                },
                'th': {
                    'incompleteSaveAlert': '📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อบันทึก!',
                    'requiredItems': 'รายการที่ต้องเขียนให้เสร็จ:',
                    'minCharacters': 'กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ'
                }
            };
            
            const textsSave = alertTextsSave[currentLangSave] || alertTextsSave['ko'];
            const alertMessageSave = `${textsSave.incompleteSaveAlert}\n\n${textsSave.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${textsSave.minCharacters}`;
            showSctAlert('', true, emptyFields, 'incompleteSaveAlert');
            
            // 첫 번째 빈 필드로 포커스 이동
            const firstEmptyField = isEmpty.surprised ? 'sct-reflection-surprised' :
                                   isEmpty.discovery ? 'sct-reflection-discovery' :
                                   'sct-reflection-strengths';
            
            const fieldElement = document.getElementById(firstEmptyField);
            if (fieldElement) {
                fieldElement.focus();
                fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            console.log('성찰일기 내용이 불완전하여 저장하지 않습니다.');
            return false;
        }

        console.log('SCT 성찰일기 저장 데이터:', reflectionData);

        // Firestore에서 해당 테스트 문서 업데이트
        const testRef = doc(window.db, "sct_tests", testId);
        await updateDoc(testRef, {
            reflection: reflectionData,
            reflectionSavedAt: new Date().toISOString()
        });

        console.log('SCT 성찰일기 자동 저장 완료:', testId);
        
        // 🔧 성찰일기 저장 후에는 섹션을 숨기지 않음 (돌아가기 버튼이 정상 작동하도록)
        // hideSctReflectionSection();
        
        return true;

    } catch (error) {
        console.error('SCT 성찰일기 자동 저장 오류:', error);
        
        // Firestore 접근 권한 오류인 경우 특별 처리
        if (error.code === 'permission-denied') {
            showSctAlert('💾 성찰일기 저장 권한이 없습니다.\n\n선생님께 문의하시거나 다시 로그인해주세요.');
        } else {
            showSctAlert('성찰일기 저장 중 오류가 발생했어요.\n\n오류: ' + error.message + '\n\n다시 시도해주세요.');
        }
        
        return false;
    }
}

// SCT 결과 업데이트 함수
async function updateSctResult(newAnalysisResults) {
    if (!AppState.currentTestId) {
        console.log('업데이트할 테스트 ID가 없습니다.');
        return;
    }

    try {
        if (typeof window.updateDoc === 'function' && typeof window.doc === 'function') {
            const docRef = window.doc(window.db, "sct_tests", AppState.currentTestId);
            await window.updateDoc(docRef, {
                analysis: newAnalysisResults,
                reanalyzed: true,
                reanalysisDate: new Date().toISOString()
            });
            console.log('SCT 결과가 업데이트되었습니다.');
        }
    } catch (error) {
        console.error('SCT 결과 업데이트 오류:', error);
    }
}

// SCT 결과 표시 함수 (학생용)
function displaySctResults(analysisResults, testDate = null, isExistingResult = false) {
    console.log("displaySctResults 함수 호출됨:", analysisResults, "검사일:", testDate, "기존 결과:", isExistingResult);

    if (!analysisResults) {
        console.error("분석 결과가 없습니다.");
        return;
    }

    // 결과 컨테이너 확인 및 초기화
    const resultContainer = document.getElementById('sct-result');
    if (!resultContainer) {
        console.error('SCT 결과 컨테이너를 찾을 수 없습니다.');
        return;
    }

    // ⚠️ 여기서 미리 innerHTML을 비우지 않는다 — #sct-result가 이미 React 루트로
    // 마운트된 상태(이전에 한 번이라도 결과를 본 적 있으면)에서 직접 비우면 React가
    // 모르는 사이 DOM이 사라져 다음 prepareStudentResults() 렌더가 반영되지 않는
    // 버그가 있었음(showSctResults()에서 라이브 테스트로 발견, 같은 패턴). 아래
    // prepareStudentResults()가 React 마운트든 문자열 렌더든 전체 내용을 교체한다.

    SCTState.analysisResults = analysisResults;
    
    // 먼저 SCT 모듈을 활성화 (강제 방식)
    console.log('SCT 모듈로 화면 전환 시도');
    
    // 모든 화면 숨기기
    const allScreens = document.querySelectorAll('.module-screen, #student-dashboard, #student-profile');
    allScreens.forEach(screen => {
        screen.classList.add('hidden');
        screen.style.display = 'none';
    });
    
    const sctModule = document.getElementById('sct-module');
    if (sctModule) {
        sctModule.classList.remove('hidden');
        sctModule.style.display = 'block';
        sctModule.style.visibility = 'visible';
        console.log('SCT 모듈 강제 활성화 완료');
    }
    
    // 결과 준비
    prepareStudentResults(analysisResults, testDate, isExistingResult);
    
    // SCT 결과 화면 표시
    showSctScreen('sct-result');
    
    // 🆕 상황별 버튼 설정
    setTimeout(() => {
        setupSctResultButtons();
    }, 100);
    
    console.log('SCT 결과 표시 완료');
}

// SCT 자동 분석 트리거 함수 (외부에서 호출 가능)
async function triggerSCTAutoanalysis(savedTestId) {
    if (!savedTestId) {
        console.error('SCT 자동 분석: 테스트 ID가 제공되지 않았습니다.');
        return false;
    }

    try {
        console.log('SCT 자동 분석 시작:', savedTestId);

        const docRef = doc(window.db, "sct_tests", savedTestId);
        let testData;
        if (window.MaumData && typeof window.MaumData.fetchTestResult === 'function') {
            testData = await window.MaumData.fetchTestResult('sct', savedTestId, {
                db: window.db, doc: window.doc, getDoc: window.getDoc
            });
        } else {
            const docSnap = await getDoc(docRef);
            testData = docSnap.exists() ? docSnap.data() : null;
        }

        if (!testData) {
            console.error('SCT 자동 분석: 테스트 데이터를 찾을 수 없습니다.');
            return false;
        }

        if (testData.responses) {
            SCTState.answers = {};
            Object.keys(testData.responses).forEach(questionId => {
                SCTState.answers[questionId] = testData.responses[questionId].answer;
            });
        }

        if (testData.responses) {
            SCTState.selectedQuestions = Object.keys(testData.responses).map(questionId => {
                const responseData = testData.responses[questionId];
                return {
                    id: parseInt(questionId),
                    text: responseData.question,
                    category: responseData.category
                };
            });
        }

        if (testData.analysis) {
            console.log('기존 분석 결과 사용');
            SCTState.analysisResults = testData.analysis;
        } else {
            console.log('새로운 분석 실행');
            SCTState.analysisResults = await analyzeSctResponses();

            await updateDoc(docRef, {
                analysis: SCTState.analysisResults,
                analysisDate: new Date().toISOString()
            });
        }

        console.log('SCT 자동 분석 완료');
        return true;

    } catch (error) {
        console.error('SCT 자동 분석 오류:', error);
        return false;
    }
}

// 안전한 모듈 초기화
try {
    // DOM과 필요한 요소들이 준비되었을 때만 초기화
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(() => {
                try {
                    initSctModule();
                } catch (error) {
                    console.error('SCT 모듈 초기화 지연 오류:', error);
                }
            }, 500);
        });
    } else {
        // DOM이 이미 로드된 경우 안전하게 초기화
        // Firebase 준비 완료 이벤트 대기
        if (window.db && window.AppState) {
            // Firebase와 AppState가 모두 준비된 경우
            setTimeout(() => {
                try {
                    initSctModule();
                } catch (error) {
                    console.error('SCT 모듈 즉시 초기화 오류:', error);
                }
            }, 100);
        } else {
            // Firebase나 AppState가 준비되지 않은 경우 대기
            console.log('⏳ SCT 모듈: Firebase 또는 AppState 준비 대기');
            
            const checkReadiness = () => {
                if (window.db && window.AppState) {
                    console.log('✅ SCT 모듈: Firebase와 AppState 준비 완료');
                    setTimeout(() => {
                        try {
                            initSctModule();
                        } catch (error) {
                            console.error('SCT 모듈 지연 초기화 오류:', error);
                        }
                    }, 100);
                } else {
                    // 계속 대기
                    setTimeout(checkReadiness, 500);
                }
            };
            
            // Firebase Ready 이벤트 리스너 등록
            if (!window.db) {
                window.addEventListener('firebaseReady', () => {
                    console.log('🔥 SCT 모듈: Firebase 준비 이벤트 수신');
                    checkReadiness();
                });
            }
            
            // 바로 체크도 시작
            setTimeout(checkReadiness, 500);
        }
    }
} catch (error) {
    console.error('SCT 모듈 초기화 설정 오류:', error);
}

// 전역 함수 등록
window.updateSctProgress = updateSctProgress;
window.initSctModule = initSctModule;
window.initSctView = initSctView;
window.prepareStudentResults = prepareStudentResults;
window.goBackFromSct = goBackFromSct;
window.displaySctResults = displaySctResults;
window.triggerSCTAutoanalysis = triggerSCTAutoanalysis;
window.makeReflectionReadOnlyForTeacher = makeReflectionReadOnlyForTeacher;

// 교사용 SCT 결과 표시 함수 (간소화)
window.displayTeacherSctResults = function(analysisResults, testDate = null, isExistingResult = false, testId = null, studentData = null) {
    // 교사 대시보드에서 호출할 때 testId 설정
    if (testId) {
        AppState.currentTestId = testId;
        console.log('교사 대시보드에서 currentTestId 설정:', testId);
    }
    
    // 🆕 학생 데이터가 전달된 경우 AppState에 임시 설정 (제목 표시용)
    let originalUser = null;
    if (studentData) {
        originalUser = AppState.currentUser;
        AppState.currentUser = {
            ...originalUser,
            name: studentData.name || '학생',
            school: studentData.school || originalUser?.school,
            grade: studentData.grade || originalUser?.grade,
            class: studentData.class || originalUser?.class,
            number: studentData.number || originalUser?.number
        };
        console.log('교사용 SCT - 학생 정보로 임시 설정:', studentData.name);
    }
    
    // 교사 대시보드에서는 중복 저장 방지
    SCTState.alreadySaved = true;
    
    const result = displaySctResults(analysisResults, testDate, isExistingResult);
    
    // 교사용에서는 재분석 버튼과 성찰일기 작성 버튼 숨기기
    setTimeout(() => {
        const reanalyzeContainer = document.getElementById('sct-reanalyze-container');
        if (reanalyzeContainer) {
            reanalyzeContainer.style.display = 'none';
            console.log('교사용 - 재분석 버튼 숨김');
        }
        
        // 🆕 교사용에서는 성찰일기 작성 버튼을 읽기 전용으로 변경
        const reflectionSection = document.querySelector('#sct-reflection-section');
        if (reflectionSection && testId) {
            makeReflectionReadOnlyForTeacher(testId);
        }
        
        // 🆕 원래 사용자 정보 복원
        if (originalUser) {
            AppState.currentUser = originalUser;
            console.log('교사용 SCT - 원래 사용자 정보 복원:', originalUser.name);
        }
    }, 100);
    
    return result;
};
