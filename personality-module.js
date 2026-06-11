/**
 * 마음탐험대 - 성격돋보기(Big 5) 모듈
 * 파일: personality-module.js
 * 
 * 주요 기능:
 * - Big 5 성격 검사 (초등학생 버전)
 * - 44문항 성격 측정
 * - AI 기반 결과 분석
 * - 성찰일기 작성
 * - 결과 보고서 생성
 */

// 성격돋보기 모듈 전역 상태
const PersonalityModule = {
    questions: [],
    currentQuestionIndex: 0,
    answers: [],
    isCompleted: false,
    lastResult: null,
    lastResultId: null
};

// Big Five 성격검사 44문항 구성
const PERSONALITY_QUESTIONS = [
    // Extraversion (외향성) - 9문항
    { text: "나는 새로운 친구를 쉽게 사귄다", dimension: "extraversion", reverse: false },
    { text: "여러 사람들과 함께 있을 때 기분이 좋다", dimension: "extraversion", reverse: false },
    { text: "모임이나 조별 활동에서 활발하게 참여한다", dimension: "extraversion", reverse: false },
    { text: "먼저 다른 사람에게 말을 건다", dimension: "extraversion", reverse: false },
    { text: "큰 소리로 웃고 떠드는 것을 좋아한다", dimension: "extraversion", reverse: false },
    { text: "조용한 활동보다 활발한 활동을 좋아한다", dimension: "extraversion", reverse: false },
    { text: "많은 사람 앞에서 발표하는 것이 어렵다", dimension: "extraversion", reverse: true },
    { text: "혼자 있는 시간을 더 좋아한다", dimension: "extraversion", reverse: true },
    { text: "새로운 사람들과 만나는 것이 즐겁다", dimension: "extraversion", reverse: false },

    // Agreeableness (친화성) - 9문항
    { text: "친구가 도움을 요청하면 기꺼이 도와준다", dimension: "agreeableness", reverse: false },
    { text: "다른 사람의 기분을 잘 이해할 수 있다", dimension: "agreeableness", reverse: false },
    { text: "친구와 싸우면 먼저 화해하려고 한다", dimension: "agreeableness", reverse: false },
    { text: "다른 사람을 비판하기보다 좋은 점을 찾는다", dimension: "agreeableness", reverse: false },
    { text: "친구들의 고민을 들어주는 것을 좋아한다", dimension: "agreeableness", reverse: false },
    { text: "모든 사람을 공평하게 대하려고 노력한다", dimension: "agreeableness", reverse: false },
    { text: "다른 사람을 믿기 어렵다", dimension: "agreeableness", reverse: true },
    { text: "내 것을 다른 사람과 나누기 싫다", dimension: "agreeableness", reverse: true },
    { text: "친구를 돕는 것이 즐겁다", dimension: "agreeableness", reverse: false },

    // Conscientiousness (성실성) - 9문항
    { text: "숙제를 미루지 않고 바로 한다", dimension: "conscientiousness", reverse: false },
    { text: "내 물건을 깔끔하게 정리한다", dimension: "conscientiousness", reverse: false },
    { text: "계획을 세우고 실행하는 것을 좋아한다", dimension: "conscientiousness", reverse: false },
    { text: "약속 시간을 잘 지킨다", dimension: "conscientiousness", reverse: false },
    { text: "맡은 일을 끝까지 완성한다", dimension: "conscientiousness", reverse: false },
    { text: "규칙을 잘 따른다", dimension: "conscientiousness", reverse: false },
    { text: "일을 대충대충 하는 편이다", dimension: "conscientiousness", reverse: true },
    { text: "자주 물건을 잃어버린다", dimension: "conscientiousness", reverse: true },
    { text: "목표를 정하고 노력한다", dimension: "conscientiousness", reverse: false },

    // Neuroticism (신경증) - 9문항
    { text: "걱정을 많이 하는 편이다", dimension: "neuroticism", reverse: false },
    { text: "기분이 자주 바뀐다", dimension: "neuroticism", reverse: false },
    { text: "작은 일에도 스트레스를 받는다", dimension: "neuroticism", reverse: false },
    { text: "실수할까 봐 불안해한다", dimension: "neuroticism", reverse: false },
    { text: "화가 나면 진정하기 어렵다", dimension: "neuroticism", reverse: false },
    { text: "무서운 생각이 자주 든다", dimension: "neuroticism", reverse: false },
    { text: "마음이 쉽게 상한다", dimension: "neuroticism", reverse: false },
    { text: "스트레스를 잘 이겨낸다", dimension: "neuroticism", reverse: true },
    { text: "남들보다 긴장을 많이 한다", dimension: "neuroticism", reverse: false },

    // Openness (개방성) - 8문항
    { text: "상상하는 것을 좋아한다", dimension: "openness", reverse: false },
    { text: "새로운 것을 배우는 것이 재미있다", dimension: "openness", reverse: false },
    { text: "상상력이 풍부하다", dimension: "openness", reverse: false },
    { text: "예술 작품을 감상하는 것을 좋아한다", dimension: "openness", reverse: false },
    { text: "호기심이 많다", dimension: "openness", reverse: false },
    { text: "창의적인 활동을 좋아한다", dimension: "openness", reverse: false },
    { text: "새로운 아이디어에 관심이 많다", dimension: "openness", reverse: false },
    { text: "익숙한 것보다 새로운 것을 선호한다", dimension: "openness", reverse: false }
];

/**
 * 성격돋보기 모듈 초기화
 */
function initPersonalityModule() {
    console.log('성격돋보기 모듈 초기화');
    
    // 다국어 질문 가져오기
    PersonalityModule.questions = getPersonalityQuestions();
    PersonalityModule.currentQuestionIndex = 0;
    PersonalityModule.answers = [];
    PersonalityModule.isCompleted = false;
    
    setupPersonalityEventListeners();
    
    const totalQuestionsElement = document.getElementById('total-personality-questions');
    if (totalQuestionsElement) {
        totalQuestionsElement.textContent = PersonalityModule.questions.length;
    }
    
    console.log(`성격돋보기 모듈 초기화 완료 - ${PersonalityModule.questions.length}문항`);
}

// 다국어 질문 텍스트 가져오기 함수
function getPersonalityQuestions() {
    const questions = window.t && window.t('personality.questions') ? window.t('personality.questions') : [
        "나는 새로운 친구를 쉽게 사귄다", "여러 사람들과 함께 있을 때 기분이 좋다", "모임이나 조별 활동에서 활발하게 참여한다",
        "먼저 다른 사람에게 말을 건다", "큰 소리로 웃고 떠드는 것을 좋아한다", "조용한 활동보다 활발한 활동을 좋아한다",
        "많은 사람 앞에서 발표하는 것이 어렵다", "혼자 있는 시간을 더 좋아한다", "새로운 사람들과 만나는 것이 즐겁다",
        "친구가 도움을 요청하면 기꺼이 도와준다", "다른 사람의 기분을 잘 이해할 수 있다", "친구와 싸우면 먼저 화해하려고 한다",
        "다른 사람을 비판하기보다 좋은 점을 찾는다", "친구들의 고민을 들어주는 것을 좋아한다", "모든 사람을 공평하게 대하려고 노력한다",
        "다른 사람을 믿기 어렵다", "내 것을 다른 사람과 나누기 싫다", "친구를 돕는 것이 즐겁다",
        "숙제를 미루지 않고 바로 한다", "내 물건을 깔끔하게 정리한다", "계획을 세우고 실행하는 것을 좋아한다",
        "약속 시간을 잘 지킨다", "맡은 일을 끝까지 완성한다", "규칙을 잘 따른다",
        "일을 대충대충 하는 편이다", "자주 물건을 잃어버린다", "목표를 정하고 노력한다",
        "걱정을 많이 하는 편이다", "기분이 자주 바뀐다", "작은 일에도 스트레스를 받는다",
        "실수할까 봐 불안해한다", "화가 나면 진정하기 어렵다", "무서운 생각이 자주 든다",
        "마음이 쉽게 상한다", "스트레스를 잘 이겨낸다", "남들보다 긴장을 많이 한다",
        "상상하는 것을 좋아한다", "새로운 것을 배우는 것이 재미있다", "상상력이 풍부하다",
        "예술 작품을 감상하는 것을 좋아한다", "호기심이 많다", "창의적인 활동을 좋아한다",
        "새로운 아이디어에 관심이 많다", "익숙한 것보다 새로운 것을 선호한다"
    ];
    
    const dimensions = [
        "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion",
        "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness",
        "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness",
        "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism",
        "openness", "openness", "openness", "openness", "openness", "openness", "openness", "openness"
    ];
    
    const reverseItems = [6, 7, 15, 16, 24, 25, 33]; // 0-based index for reverse items
    
    return questions.map((text, index) => ({
        text: text,
        dimension: dimensions[index],
        reverse: reverseItems.includes(index)
    }));
}

/**
 * 이벤트 리스너 설정
 */
function setupPersonalityEventListeners() {
    const startBtn = document.getElementById('start-personality-test');
    if (startBtn) {
        startBtn.addEventListener('click', startPersonalityTest);
    }
    
    const questionContainer = document.getElementById('personality-question');
    if (questionContainer) {
        const optionBtns = questionContainer.querySelectorAll('.personality-option-btn');
        optionBtns.forEach((btn) => {
            btn.replaceWith(btn.cloneNode(true));
        });

        const newOptionBtns = questionContainer.querySelectorAll('.personality-option-btn');
        newOptionBtns.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                selectPersonalityOption(parseInt(btn.dataset.value));
            });
        });
    }
    
    const prevBtn = document.getElementById('prev-personality-question');
    const nextBtn = document.getElementById('next-personality-question');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', previousPersonalityQuestion);
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', nextPersonalityQuestion);
    }
    
    const showResultBtn = document.getElementById('show-personality-result');
    if (showResultBtn) {
        showResultBtn.addEventListener('click', showPersonalityResult);
    }
    
    // 대시보드로 돌아가기 버튼 이벤트 리스너 추가
    const backBtn = document.getElementById('personality-question-back-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('성격돋보기에서 대시보드로 돌아가기 버튼 클릭');
            
            // 검사 진행 중이면 확인 대화상자 표시
            if (PersonalityModule.currentQuestionIndex > 0 && !PersonalityModule.isCompleted) {
                const confirmExit = confirm(
                    typeof window.t === 'function' 
                        ? window.t('personality.confirmExit') 
                        : '성격돋보기 검사를 중단하고 대시보드로 돌아가시겠어요?\n\n⚠️ 주의: 지금까지 진행한 검사 기록이 모두 삭제됩니다.\n\n계속 진행하시겠어요?'
                );
                
                if (!confirmExit) {
                    return;
                }
                
                // 검사 상태 초기화
                PersonalityModule.currentQuestionIndex = 0;
                PersonalityModule.answers = [];
                PersonalityModule.isCompleted = false;
            }
            
            // 대시보드로 돌아가기
            immediateReturnToDashboardFromPersonality();
        });
    }
}

/**
 * 검사 시작
 */
function startPersonalityTest() {
    console.log('성격돋보기 검사 시작');
    
    PersonalityModule.currentQuestionIndex = 0;
    PersonalityModule.answers = [];
    PersonalityModule.isCompleted = false;
    
    showPersonalityQuestion(0);
    
    hideAllPersonalityScreens();
    document.getElementById('personality-question').classList.remove('hidden');
}

/**
 * 모든 화면 숨기기
 */
function hideAllPersonalityScreens() {
    const screens = ['personality-intro', 'personality-question', 'personality-complete', 'personality-result'];
    screens.forEach(screenId => {
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.add('hidden');
        }
    });
}

/**
 * 문항 표시
 */
function showPersonalityQuestion(questionIndex) {
    if (questionIndex < 0 || questionIndex >= PersonalityModule.questions.length) {
        return;
    }
    
    const question = PersonalityModule.questions[questionIndex];
    
    const currentQuestionElement = document.getElementById('current-personality-question');
    if (currentQuestionElement) {
        currentQuestionElement.textContent = questionIndex + 1;
    }
    
    const questionTextElement = document.getElementById('personality-question-text');
    if (questionTextElement) {
        questionTextElement.textContent = question.text;
    }
    
    updatePersonalityProgress(questionIndex);
    
    // 모든 선택 상태 완전 초기화 (새 문항은 항상 깨끗한 상태로 시작)
    const optionBtns = document.querySelectorAll('.personality-option-btn');
    optionBtns.forEach(btn => {
        // 즉시 모든 선택 상태 및 스타일 제거
        btn.classList.remove('selected');
        
        // 모든 시각적 속성 강제 초기화 (!important로 덮어쓰기)
        btn.style.cssText = ''; // 모든 인라인 스타일 완전 제거
        btn.style.setProperty('transform', 'none', 'important');
        btn.style.setProperty('background-color', '', 'important');
        btn.style.setProperty('border-color', '', 'important');
        btn.style.setProperty('border', '', 'important');
        btn.style.setProperty('outline', 'none', 'important');
        btn.style.setProperty('color', '', 'important');
        btn.style.setProperty('box-shadow', 'none', 'important');
        btn.style.setProperty('opacity', '', 'important');
        btn.style.setProperty('filter', '', 'important');
        
        // 가상 요소나 focus 상태도 제거
        btn.blur();
        
        // 강제로 리플로우 발생시켜 즉시 적용
        btn.offsetHeight;
        
        // DOM 강제 재렌더링
        btn.style.display = 'none';
        btn.offsetHeight; // 강제 리플로우
        btn.style.display = '';
        
        // 한 번 더 강제 렌더링
        window.getComputedStyle(btn).getPropertyValue('border');
    });
    
    updatePersonalityNavigationButtons(questionIndex);
    
    console.log(`문항 ${questionIndex + 1} 표시: ${question.text} (깨끗한 상태로 시작)`);
}

/**
 * 진행률 업데이트
 */
function updatePersonalityProgress(questionIndex) {
    const progressBar = document.getElementById('personality-progress-bar');
    const progressPercent = document.getElementById('personality-progress-percent');
    
    if (progressBar && progressPercent) {
        const progress = ((questionIndex + 1) / PersonalityModule.questions.length) * 100;
        const currentQuestion = questionIndex + 1;
        const totalQuestions = PersonalityModule.questions.length;
        
        progressBar.style.width = `${progress}%`;
        
        // 다국어 지원 진행률 표시
        const progressLabel = window.t ? window.t('personality.progress.label') : 'Progress: ';
        const questionUnit = window.t ? window.t('personality.progress.questionUnit') : '문항';
        const ofSeparator = window.t ? window.t('personality.progress.of') : '/';
        
        progressPercent.textContent = `${progressLabel}${Math.round(progress)}% (${currentQuestion}${questionUnit}${ofSeparator}${totalQuestions}${questionUnit})`;
    }
}

/**
 * 옵션 선택
 */
function selectPersonalityOption(value) {
    console.log(`옵션 선택: ${value}`);
    
    PersonalityModule.answers[PersonalityModule.currentQuestionIndex] = value;
    
    const optionBtns = document.querySelectorAll('.personality-option-btn');
    optionBtns.forEach(btn => {
        // 먼저 모든 선택 상태 완전 제거
        btn.classList.remove('selected');
        btn.style.transform = 'none';
        btn.style.border = '';
        btn.style.outline = 'none';
        btn.style.boxShadow = 'none';
        btn.blur(); // focus 상태 제거
    });
    
    // 선택된 버튼에 즉시 시각적 효과 적용
    const selectedBtn = document.querySelector(`.personality-option-btn[data-value="${value}"]`);
    if (selectedBtn) {
        selectedBtn.classList.add('selected');
        // 선택 효과를 더 확실하게 표시
        selectedBtn.style.transform = 'scale(0.95)';
        // 강제 리플로우로 즉시 적용
        selectedBtn.offsetHeight;
    }
    
    updatePersonalityNavigationButtons(PersonalityModule.currentQuestionIndex);
    
    setTimeout(() => {
        nextPersonalityQuestion();
    }, 500);
}

/**
 * 이전 문항
 */
function previousPersonalityQuestion() {
    if (PersonalityModule.currentQuestionIndex > 0) {
        PersonalityModule.currentQuestionIndex--;
        showPersonalityQuestion(PersonalityModule.currentQuestionIndex);
        
        // 이전 문항으로 돌아갈 때만 이전 답변 복원
        restorePreviousAnswer(PersonalityModule.currentQuestionIndex);
    }
}

/**
 * 이전 답변 복원 (뒤로가기 시에만 사용)
 */
function restorePreviousAnswer(questionIndex) {
    const previousAnswer = PersonalityModule.answers[questionIndex];
    if (previousAnswer) {
        setTimeout(() => {
            const optionBtns = document.querySelectorAll('.personality-option-btn');
            optionBtns.forEach(btn => {
                if (parseInt(btn.dataset.value) === previousAnswer) {
                    btn.classList.add('selected');
                }
            });
            console.log(`문항 ${questionIndex + 1}의 이전 답변 복원: ${previousAnswer}`);
        }, 50);
    }
}

/**
 * 다음 문항
 */
function nextPersonalityQuestion() {
    if (!PersonalityModule.answers[PersonalityModule.currentQuestionIndex]) {
        alert(window.t ? window.t('personality.question.pleaseSelectAnswer') : '답변을 선택해주세요.');
        return;
    }

    if (PersonalityModule.currentQuestionIndex < PersonalityModule.questions.length - 1) {
        PersonalityModule.currentQuestionIndex++;
        showPersonalityQuestion(PersonalityModule.currentQuestionIndex);
    } else {
        completePersonalityTest();
    }
}

/**
 * 네비게이션 버튼 업데이트
 */
function updatePersonalityNavigationButtons(questionIndex) {
    const prevBtn = document.getElementById('prev-personality-question');
    const nextBtn = document.getElementById('next-personality-question');
    
    if (prevBtn) {
        prevBtn.disabled = questionIndex === 0;
    }
    
    if (nextBtn) {
        const hasAnswer = PersonalityModule.answers[questionIndex] !== undefined && PersonalityModule.answers[questionIndex] !== null;
        nextBtn.disabled = !hasAnswer;
        if (questionIndex === PersonalityModule.questions.length - 1) {
            nextBtn.textContent = window.t ? window.t('personality.question.complete') : '완료';
        } else {
            nextBtn.textContent = window.t ? window.t('personality.question.next') : '다음';
        }
    }
}

/**
 * 검사 완료
 */
function completePersonalityTest() {
    console.log('성격돋보기 검사 완료');
    
    PersonalityModule.isCompleted = true;
    
    hideAllPersonalityScreens();
    document.getElementById('personality-complete').classList.remove('hidden');
}

/**
 * 결과 표시 - 모든 분석을 완료한 후 결과 화면 표시
 */
async function showPersonalityResult() {
    console.log('성격돋보기 결과 분석 시작');
    
    hideAllPersonalityScreens();
    const resultScreen = document.getElementById('personality-result');
    resultScreen.classList.remove('hidden');
    
    // 먼저 로딩 화면 표시
    resultScreen.innerHTML = `
        <div class="loading-container" style="text-align: center; padding: 80px 20px;">
            <div class="loading-spinner" style="margin-bottom: 30px;">
                <div class="spinner"></div>
            </div>
            <h3 style="color: #4CAF50; margin-bottom: 20px;">📊 ${window.t ? window.t('personality.analysis.preparing') : '성격 분석 결과를 준비하고 있어요'}</h3>
            <p id="analysis-status" style="color: #666; font-size: 1.1rem; margin-bottom: 15px;">${window.t ? window.t('personality.analysis.aiGenerating') : 'AI가 개인 맞춤 분석을 생성하고 있습니다...'}</p>
            <div style="width: 300px; height: 6px; background: #f0f0f0; border-radius: 3px; margin: 20px auto;">
                <div id="analysis-progress" style="width: 0%; height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); border-radius: 3px; transition: width 0.5s ease;"></div>
            </div>
            <div style="font-size: 0.9rem; color: #999; margin-top: 15px;">
                ${window.t ? window.t('personality.analysis.completionMessage') : '모든 분석이 완료되면 완성된 결과를 보여드릴게요!'}
            </div>
        </div>
    `;
    
    try {
        const scores = calculateBig5Scores();
        
        // 진행률 업데이트 함수
        const updateProgress = (step, status, percentage) => {
            const progressBar = document.getElementById('analysis-progress');
            const statusEl = document.getElementById('analysis-status');
            if (progressBar) progressBar.style.width = `${percentage}%`;
            if (statusEl) statusEl.textContent = status;
        };
        
        let aiAnalysis = '';
        let aiResults = null;
        
        try {
            // 현재 사용자 정보
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            
            // 딜레이 함수
            const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
            
            // 1단계: 기본 성격 분석
            updateProgress(1, window.t ? window.t('personality.analysis.steps.basicAnalysis') : '기본 성격 특성을 분석하고 있어요...', 20);
            aiAnalysis = await generatePersonalityAnalysis(scores);
            await delay(1000);
            
            // 2단계: 종합 성격 분석
            updateProgress(2, window.t ? window.t('personality.analysis.steps.comprehensiveAnalysis') : '종합 성격 분석을 생성하고 있어요...', 40);
            const comprehensiveAnalysis = await generateAIPersonalityAnalysis(scores, currentUser);
            await delay(1000);
            
            // 3단계: 맞춤 추천 활동
            updateProgress(3, window.t ? window.t('personality.analysis.steps.recommendations') : '맞춤 추천 활동을 분석하고 있어요...', 60);
            const recommendations = await generateAIRecommendations(scores, currentUser);
            await delay(1000);
            
            // 4단계: 또래 관계 조언
            updateProgress(4, window.t ? window.t('personality.analysis.steps.friendAdvice') : '또래 관계 조언을 생성하고 있어요...', 80);
            const friendAdvice = await generateAIFriendAdvice(scores, currentUser);
            await delay(1000);
            
            // 5단계: 성격 특성 상세 설명 (AI 기반 - 다국어 지원)
            updateProgress(5, window.t ? window.t('personality.analysis.steps.traitDescriptions') : '성격 특성 상세 설명을 완성하고 있어요...', 90);
            const aiTraitDescriptions = await generateAITraitDescriptions(scores, currentUser);
            
            // AI 결과 통합
            aiResults = {
                comprehensiveAnalysis,
                recommendations,
                friendAdvice,
                traitDescriptions: aiTraitDescriptions
            };
            
            updateProgress(6, window.t ? window.t('personality.analysis.steps.complete') : '분석 완료! 결과를 준비하고 있어요...', 100);
            await delay(500);
            
        } catch (error) {
            console.error('AI 분석 생성 실패:', error);
            updateProgress(6, window.t ? window.t('personality.analysis.steps.complete') : '분석 완료! 결과를 준비하고 있어요...', 100);
            aiAnalysis = generatePersonalityAnalysisFallback(scores);
            await delay(500);
        }
        
        // 결과 저장 (AI 결과 포함) - aiAnalysis가 Promise가 아닌지 확인
        const finalAnalysis = typeof aiAnalysis === 'string' ? aiAnalysis : generatePersonalityAnalysisFallback(scores);
        await savePersonalityResult(scores, finalAnalysis, aiResults);
        
        // 완성된 결과 화면으로 교체
        const finalHtml = buildStudentBigFiveReportHTML(scores, aiAnalysis, { 
            mode: 'completed', 
            aiResults: aiResults 
        });
        
        resultScreen.innerHTML = finalHtml;
        
        // 성찰일기 상호작용 설정
        setTimeout(() => {
            setupPersonalityReflectionInteractions();
        }, 100);
        
        // 언어 변경 이벤트 리스너 추가
        window.addEventListener('languageChanged', function(event) {
            console.log('성격돋보기 결과지 언어 변경 감지:', event.detail.language);
            // 결과지 UI 업데이트 (필요시)
        });
        
        console.log('✅ 성격돋보기 결과 분석 및 표시 완료');
        
    } catch (error) {
        console.error('결과 분석 오류:', error);
        resultScreen.innerHTML = `
            <div style="text-align: center; padding: 60px 20px;">
                <div style="font-size: 2rem; margin-bottom: 20px;">😅</div>
                <h3>결과 분석 중 오류가 발생했습니다</h3>
                <p>잠시 후 다시 시도해주세요.</p>
                <div style="margin-top: 30px;">
                <button class="btn btn-primary" onclick="showPersonalityResult()">다시 시도</button>
                    <button class="btn btn-secondary" onclick="immediateReturnToDashboardFromPersonality()" style="margin-left: 10px;">대시보드로 돌아가기</button>
                </div>
            </div>
        `;
    }
}

/**
 * Big 5 점수 계산
 */
function calculateBig5Scores() {
    const dimensions = {
        extraversion: [],
        agreeableness: [],
        conscientiousness: [],
        neuroticism: [],
        openness: []
    };
    
    PersonalityModule.questions.forEach((question, index) => {
        const answer = PersonalityModule.answers[index];
        if (answer !== undefined && question.dimension) {
            let score = answer;
            
            if (question.reverse) {
                score = 6 - answer;
            }
            
            dimensions[question.dimension].push(score);
        }
    });
    
    const scores = {};
    Object.keys(dimensions).forEach(dimension => {
        if (dimensions[dimension].length > 0) {
            const sum = dimensions[dimension].reduce((a, b) => a + b, 0);
            scores[dimension] = sum / dimensions[dimension].length;
        } else {
            scores[dimension] = 3;
        }
    });
    
    return scores;
}

/**
 * AI 성격 분석 생성
 */
async function generatePersonalityAnalysis(scores) {
    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    
    async function getKey() {
        if (window.getActiveApiKey) return await window.getActiveApiKey();
        return 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }

    // 현재 언어 감지 (학생 설정 우선, 다음 I18n 시스템, 마지막 기본값)
    const savedLanguage = localStorage.getItem('studentLanguage');
    const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';

    let prompt = '';
    let traitNames = {};

    if (currentLanguage === 'en') {
        traitNames = {
            extraversion: 'Extraversion',
            agreeableness: 'Agreeableness', 
            conscientiousness: 'Conscientiousness',
            neuroticism: 'Neuroticism',
            openness: 'Openness'
        };
        
        prompt = `
You are a child psychology analysis expert. Please write a professional and systematic personality analysis for elementary school students based on the following Big Five personality scores.

Scores (1-5 scale):
- Extraversion: ${scores.extraversion.toFixed(2)}
- Agreeableness: ${scores.agreeableness.toFixed(2)}
- Conscientiousness: ${scores.conscientiousness.toFixed(2)}
- Neuroticism: ${scores.neuroticism.toFixed(2)}
- Openness: ${scores.openness.toFixed(2)}

Writing Guidelines:
1. Use professional and accurate psychological terms but explain at a level elementary students can understand
2. Maintain an objective and scientific analysis tone
3. Specifically analyze the characteristics and manifestations of each personality trait
4. Present growth potential from a developmental psychology perspective
5. Compose in 3-4 paragraphs (350-450 words)
6. Do not use emoticons or special characters

Format:
Comprehensive Personality Analysis: [Student's main personality traits and overall profile]
Individual Trait Analysis: [Detailed analysis of each personality factor]
Developmental Characteristics and Growth Direction: [Advice from a psychological development perspective]
`;
    } else if (currentLanguage === 'th') {
        traitNames = {
            extraversion: 'การเป็นคนเปิดเผย',
            agreeableness: 'ความเป็นมิตร',
            conscientiousness: 'ความมีระเบียบ',
            neuroticism: 'ความวิตกกังวล',
            openness: 'ความเปิดกว้าง'
        };
        
        prompt = `
คุณเป็นผู้เชี่ยวชาญด้านการวิเคราะห์จิตวิทยาเด็ก กรุณาเขียนการวิเคราะห์บุคลิกภาพที่เป็นระบบและเป็นมืออาชีพสำหรับนักเรียนประถมศึกษา โดยอิงจากคะแนนบุคลิกภาพ Big Five ต่อไปนี้

คะแนน (มาตรา 1-5):
- การเป็นคนเปิดเผย: ${scores.extraversion.toFixed(2)}
- ความเป็นมิตร: ${scores.agreeableness.toFixed(2)}
- ความมีระเบียบ: ${scores.conscientiousness.toFixed(2)}
- ความวิตกกังวล: ${scores.neuroticism.toFixed(2)}
- ความเปิดกว้าง: ${scores.openness.toFixed(2)}

แนวทางการเขียน:
1. ใช้คำศัพท์ทางจิตวิทยาที่เป็นมืออาชีพและแม่นยำ แต่อธิบายในระดับที่นักเรียนประถมเข้าใจได้
2. รักษาน้ำเสียงการวิเคราะห์ที่เป็นกลางและเป็นวิทยาศาสตร์
3. วิเคราะห์ลักษณะและการแสดงออกของแต่ละลักษณะบุคลิกภาพอย่างเฉพาะเจาะจง
4. นำเสนอศักยภาพการเติบโตจากมุมมองจิตวิทยาพัฒนาการ
5. เขียนเป็น 3-4 ย่อหน้า (350-450 คำ)
6. ไม่ใช้อีโมติคอนหรือสัญลักษณ์พิเศษ

รูปแบบ:
การวิเคราะห์บุคลิกภาพโดยรวม: [ลักษณะบุคลิกภาพหลักและโปรไฟล์โดยรวมของนักเรียน]
การวิเคราะห์ลักษณะเฉพาะ: [การวิเคราะห์รายละเอียดของแต่ละปัจจัยบุคลิกภาพ]
ลักษณะพัฒนาการและทิศทางการเติบโต: [คำแนะนำจากมุมมองพัฒนาการทางจิตวิทยา]
`;
    } else {
        // 한국어 (기본값)
        traitNames = {
            extraversion: '활발한 성격',
            agreeableness: '다정한 성격',
            conscientiousness: '계획적인 성격',
            neuroticism: '감정이 풍부한 성격',
            openness: '새로운 것을 좋아하는 성격'
        };
        
        prompt = `
당신은 아동 심리 분석 전문가입니다. 다음 Big Five 성격 점수를 바탕으로 초등학생을 위한 전문적이고 체계적인 성격 분석을 작성해주세요.

점수 (1-5 척도):
- 외향성: ${scores.extraversion.toFixed(2)}
- 친화성: ${scores.agreeableness.toFixed(2)}
- 성실성: ${scores.conscientiousness.toFixed(2)}
- 신경성: ${scores.neuroticism.toFixed(2)}
- 개방성: ${scores.openness.toFixed(2)}

작성 지침:
1. 전문적이고 정확한 심리학적 용어를 사용하되 초등학생이 이해할 수 있는 수준으로 설명
2. 객관적이고 과학적인 분석 톤 유지
3. 각 성격 특성의 특징과 발현 양상을 구체적으로 분석
4. 발달심리학적 관점에서 성장 가능성 제시
5. 3-4문단으로 구성 (350-450자)
6. 이모티콘과 특수문자는 사용하지 않음

형식:
종합 성격 특성 분석: [학생의 주요 성격 특성과 전반적 프로필]
개별 특성 분석: [각 성격 요인별 세부 분석]
발달적 특성과 성장 방향: [심리적 발달 관점에서의 조언]
`;
    }

    try {
        const apiKey = await getKey();
        const body = {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, topP: 0.8, topK: 40, maxOutputTokens: 1024, thinkingConfig: { thinkingBudget: 0 } }
        };
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            throw new Error(`API 응답 오류: ${response.status}`);
        }

        const data = await response.json();
        
        if (data.candidates && data.candidates.length > 0) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error('AI 응답이 없습니다');
        }
        
    } catch (error) {
        console.error('AI 분석 생성 오류:', error);
        throw error;
    }
}

/**
 * 로컬 규칙 기반 성격 분석 (AI 실패 시)
 */
function generatePersonalityAnalysisFallback(scores) {
    const sortedScores = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const topTraits = sortedScores.slice(0, 2);
    
    // 현재 언어 감지
    const savedLanguage = localStorage.getItem('studentLanguage');
    const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';
    
    let traitNames = {};
    let analysis = '';
    
    if (currentLanguage === 'en') {
        traitNames = {
            extraversion: 'Extraversion',
            agreeableness: 'Agreeableness', 
            conscientiousness: 'Conscientiousness',
            neuroticism: 'Emotional Expression',
            openness: 'Openness'
        };
        
        analysis = `You are a special person who excels particularly in ${traitNames[topTraits[0][0]]} and ${traitNames[topTraits[1][0]]}!

Your ${topTraits[0][1] >= 4 ? 'high' : 'moderate'} ${traitNames[topTraits[0][0]]} allows you to showcase your unique charm in various situations. You also show a balanced aspect in terms of ${traitNames[topTraits[1][0]]}.

These personality traits are all precious strengths. Continue to be proud of your uniqueness and make good use of these strengths in your relationships with friends!`;
    } else if (currentLanguage === 'th') {
        traitNames = {
            extraversion: 'การเป็นคนเปิดเผย',
            agreeableness: 'ความเป็นมิตร', 
            conscientiousness: 'ความมีระเบียบ',
            neuroticism: 'การแสดงอารมณ์',
            openness: 'ความเปิดกว้าง'
        };
        
        analysis = `คุณเป็นคนพิเศษที่โดดเด่นในด้าน${traitNames[topTraits[0][0]]}และ${traitNames[topTraits[1][0]]}เป็นพิเศษ!

${traitNames[topTraits[0][0]]}ที่${topTraits[0][1] >= 4 ? 'สูง' : 'ปานกลาง'}ของคุณทำให้คุณสามารถแสดงเสน่ห์เฉพาะตัวในสถานการณ์ต่างๆ ได้ นอกจากนี้คุณยังแสดงให้เห็นถึงความสมดุลในด้าน${traitNames[topTraits[1][0]]}ด้วย

ลักษณะบุคลิกภาพเหล่านี้ล้วนเป็นจุดแข็งที่มีค่า ต่อไปนี้ให้ภาคภูมิใจในความเป็นเอกลักษณ์ของคุณและใช้จุดแข็งเหล่านี้ในความสัมพันธ์กับเพื่อนๆ ให้ดี!`;
    } else {
        // 한국어 (기본값)
        traitNames = {
            extraversion: '활발한 성격',
            agreeableness: '다정한 성격', 
            conscientiousness: '계획적인 성격',
            neuroticism: '감정이 풍부한 성격',
            openness: '새로운 것을 좋아하는 성격'
        };
        
        analysis = `당신은 특히 ${traitNames[topTraits[0][0]]}과 ${traitNames[topTraits[1][0]]}이 뛰어난 특별한 사람이에요!

${topTraits[0][1] >= 4 ? '높은' : '적당한'} ${traitNames[topTraits[0][0]]}으로 인해 여러 상황에서 자신만의 매력을 발휘할 수 있어요. 또한 ${traitNames[topTraits[1][0]]} 면에서도 균형잡힌 모습을 보여주고 있답니다.

이러한 성격 특성들은 모두 소중한 장점이에요. 앞으로도 자신의 특별함을 자랑스럽게 여기고, 친구들과의 관계에서도 이런 장점들을 잘 활용해보세요!`;
    }
    
    return analysis;
}







/**
 * 상위 특성 찾기
 */
function getTopTraits(scores, count) {
    return Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([trait]) => trait);
}

/**
 * 저장된 성격돋보기 결과 보기 (testId로 특정 결과 조회)
 */
async function viewPersonalityResult(testId) {
    console.log('📊 성격돋보기 결과 보기 시작 - testId:', testId);
    
    try {
        // Firestore에서 특정 문서 조회
        if (!window.db || !window.doc || !window.getDoc) {
            console.error('Firestore 관련 함수를 사용할 수 없습니다.');
            alert('결과를 불러올 수 없습니다. 페이지를 새로고침해주세요.');
            return;
        }
        
        const docRef = window.doc(window.db, 'personalityResults', testId);
        const docSnap = await window.getDoc(docRef);
        
        if (!docSnap.exists()) {
            console.error('성격돋보기 결과를 찾을 수 없습니다:', testId);
            alert('결과를 찾을 수 없습니다.');
            return;
        }
        
        const testData = docSnap.data();
        
        // 🔧 보안 검사: 현재 사용자의 데이터인지 확인
        if (window.AppState && window.AppState.currentUser) {
            const currentUser = window.AppState.currentUser;
            // 🔧 유연한 비교 로직 (타입 변환 포함)
            const normalizeValue = (val) => {
                if (val === null || val === undefined) return '';
                return String(val).trim();
            };
            
            const schoolMatch = normalizeValue(testData.school) === normalizeValue(currentUser.school);
            const gradeMatch = normalizeValue(testData.grade) === normalizeValue(currentUser.grade);
            const classMatch = normalizeValue(testData.class) === normalizeValue(currentUser.class);
            
            // studentNumber 필드는 여러 가지 경우를 고려
            const studentNumberMatch = (
                testData.studentNumber === currentUser.number ||
                testData.studentNumber === currentUser.studentNumber ||
                normalizeValue(testData.studentNumber) === normalizeValue(currentUser.number) ||
                normalizeValue(testData.studentNumber) === normalizeValue(currentUser.studentNumber)
            );
            
            const isOwner = schoolMatch && gradeMatch && classMatch && studentNumberMatch;
            
            if (!isOwner) {
                console.error('🚨 보안 경고: 다른 사용자의 성격돋보기 결과 접근 시도!', {
                    testId: testId,
                    resultOwner: {
                        school: testData.school,
                        grade: testData.grade,
                        class: testData.class,
                        studentNumber: testData.studentNumber,
                        name: testData.name
                    },
                    currentUser: {
                        school: currentUser.school,
                        grade: currentUser.grade,
                        class: currentUser.class,
                        studentNumber: currentUser.number,
                        name: currentUser.name
                    },
                    // 🔧 상세 비교 결과
                    comparison: {
                        schoolMatch: schoolMatch,
                        gradeMatch: gradeMatch,
                        classMatch: classMatch,
                        studentNumberMatch: studentNumberMatch,
                        schoolValues: `"${testData.school}" vs "${currentUser.school}"`,
                        gradeValues: `"${testData.grade}" vs "${currentUser.grade}"`,
                        classValues: `"${testData.class}" vs "${currentUser.class}"`,
                        studentNumberValues: `"${testData.studentNumber}" vs "${currentUser.number}" vs "${currentUser.studentNumber}"`,
                        schoolTypes: `${typeof testData.school} vs ${typeof currentUser.school}`,
                        gradeTypes: `${typeof testData.grade} vs ${typeof currentUser.grade}`,
                        classTypes: `${typeof testData.class} vs ${typeof currentUser.class}`,
                        studentNumberTypes: `${typeof testData.studentNumber} vs ${typeof currentUser.number}`
                    }
                });
                alert('접근 권한이 없습니다. 본인의 결과만 확인할 수 있습니다.');
                return;
            }
        }
        
        console.log('✅ 성격돋보기 결과 로드 성공:', {
            hasAIResults: !!testData.aiResults,
            aiResultsKeys: testData.aiResults ? Object.keys(testData.aiResults) : [],
            hasScores: !!testData.scores,
            hasAnalysis: !!testData.analysis,
            hasAnswers: !!testData.answers,
            answersLength: testData.answers ? testData.answers.length : 0
        });
        
        // 🔧 중요: 답변 데이터를 PersonalityModule에 복원 (재분석 버튼 작동을 위해)
        if (testData.answers && testData.answers.length > 0) {
            console.log('✅ 답변 데이터 복원:', testData.answers.length, '개 답변');
            PersonalityModule.answers = testData.answers;
            PersonalityModule.questions = [...PERSONALITY_QUESTIONS];
            PersonalityModule.lastResultId = testId;
            PersonalityModule.lastTestId = testId;
        } else {
            console.warn('⚠️ 저장된 답변 데이터가 없습니다. 재분석 기능이 제한될 수 있습니다.');
        }
        
        // 해당 검사와 연결된 성찰일지 찾기
        const savedReflections = JSON.parse(localStorage.getItem('personalityReflections') || '[]');
        const matchingReflection = savedReflections.find(ref => {
            // testId 또는 timestamp 기반으로 매칭
            return ref.testId === testId || 
                   (testData.timestamp && Math.abs(new Date(ref.timestamp) - new Date(testData.timestamp)) < 60000); // 1분 이내
        });
        
        if (matchingReflection) {
            testData.reflection = matchingReflection.content || 
                                  `${matchingReflection.feeling || ''}\n${matchingReflection.strength || ''}\n${matchingReflection.growth || ''}`.trim();
            console.log('📝 연결된 성찰일지 발견:', !!testData.reflection);
        }
        
        // 성격돋보기 화면으로 전환
        if (typeof showScreen === 'function') {
            showScreen('personality-module');
        } else {
            // showScreen 함수가 없는 경우 직접 화면 전환
            const screens = document.querySelectorAll('.screen, .module-screen');
            screens.forEach(screen => {
                screen.classList.add('hidden');
                screen.style.display = 'none';
            });
            
            const personalityModule = document.getElementById('personality-module');
            if (personalityModule) {
                personalityModule.classList.remove('hidden');
                personalityModule.style.display = 'block';
            }
            
            if (window.AppState) {
                window.AppState.currentScreen = 'personality-module';
            }
        }
        
        // 결과 화면 표시
        hideAllPersonalityScreens();
        const resultScreen = document.getElementById('personality-result');
        if (resultScreen) {
            resultScreen.classList.remove('hidden');
            
            // 저장된 데이터로 결과 HTML 생성
            const resultHTML = buildStudentBigFiveReportHTML(
                testData.scores, 
                testData.analysis, 
                { 
                    mode: 'completed',
                    savedData: testData,
                    isViewMode: true,  // 보기 모드임을 표시
                    aiResults: testData.aiResults // 저장된 AI 분석 결과 사용
                }
            );
            
            resultScreen.innerHTML = resultHTML;
            
            // HTP와 동일하게 성찰일기 자동 로드
            setTimeout(() => {
                loadPersonalityReflection(testId);
                setupPersonalityReflectionInteractions();
            }, 100);
            
            console.log('✅ 저장된 성격돋보기 결과 표시 완료');
        } else {
            console.error('성격돋보기 결과 화면을 찾을 수 없습니다.');
        }

    } catch (error) {
        console.error('성격돋보기 결과 로드 오류:', error);
        alert('결과를 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * [DEPRECATED] 결과 화면 표시 - showPersonalityResult로 리다이렉트
 * 하위 호환성을 위해 유지
 */
async function displayPersonalityResult(scores, analysis) {
    console.warn('displayPersonalityResult는 더 이상 사용되지 않습니다. showPersonalityResult를 사용하세요.');
    // 기존 showPersonalityResult 함수를 호출하여 동일한 동작 수행
    return await showPersonalityResult();
}

/**
 * 분석 완료 후 내용 업데이트 함수
 */
async function updateAnalysisContent(scores, analysis, aiResults, useHardcodedFallback = false) {
    // 로딩 상태를 완전히 숨기고 실제 내용으로 교체
    const loadingElement = document.getElementById('ai-analysis-loading');
    const comprehensiveSection = document.getElementById('comprehensive-analysis-content');
    
    // 로딩 화면 완전 제거
    if (loadingElement) {
        loadingElement.style.display = 'none';
        loadingElement.style.visibility = 'hidden';
        loadingElement.remove(); // 완전히 제거
    }
    
    if (comprehensiveSection) {
        comprehensiveSection.style.display = 'block';
        comprehensiveSection.style.visibility = 'visible';
        const content = aiResults?.comprehensiveAnalysis || (window.t ? window.t('personality.fallbacks.comprehensiveAnalysis') : '개인 맞춤 성격 분석을 통해 자신의 특성을 이해하고 성장하는 것이 중요하다.');
        comprehensiveSection.innerHTML = `<p>${cleanMarkdownSymbols(content)}</p>`;
    }
    
    // 추천 활동 업데이트 - 개별 카드 형태로 변경
    const recommendationsSection = document.getElementById('recommendations-content');
    if (recommendationsSection) {
        const content = aiResults?.recommendations || (window.t ? window.t('personality.fallbacks.recommendations') : '성격에 맞는 다양한 활동을 통해 자신의 잠재력을 발휘하는 것이 효과적이다.');
        recommendationsSection.innerHTML = formatRecommendationCards(cleanMarkdownSymbols(content));
    }
    
    // 친구 관계 조언 업데이트 - 주제별 이모지 추가
    const adviceSection = document.getElementById('advice-content');
    if (adviceSection) {
        const content = aiResults?.friendAdvice || (window.t ? window.t('personality.fallbacks.friendAdvice') : '또래와의 원만한 관계 형성을 위해 상호 이해와 협력이 중요하다.');
        // 🎨 이제 formatAIAnalysisText에서 주제별 이모지를 자동으로 추가
        adviceSection.innerHTML = `<div class="ai-content">${formatAIAnalysisText(cleanMarkdownSymbols(content))}</div>`;
    }
    

    
    // 성격 특성 상세 설명 업데이트
    if (aiResults?.traitDescriptions) {
        const traits = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
        traits.forEach(trait => {
            const traitDescription = document.getElementById(`trait-description-${trait}`);
            if (traitDescription && aiResults.traitDescriptions[trait]) {
                traitDescription.textContent = cleanMarkdownSymbols(aiResults.traitDescriptions[trait]);
            }
        });
    }
    
    // 이벤트 리스너 재설정
        setupPersonalityReflectionEvents();
    
    // 차트 그리기
        setTimeout(() => {
            drawPersonalityChart(scores);
        }, 100);
}

/**
 * 마크다운 기호 제거 함수
 */
function cleanMarkdownSymbols(text) {
    if (!text) return text;
    
    return text
        .replace(/^#{1,6}\s*/gm, '') // # 제거
        .replace(/\*\*(.*?)\*\*/g, '$1') // **bold** 제거
        .replace(/\*(.*?)\*/g, '$1') // *italic* 제거
        .replace(/^[-\*\+]\s*/gm, '') // 리스트 기호 제거
        .replace(/^\d+\.\s*/gm, '') // 숫자 리스트 제거
        .replace(/`(.*?)`/g, '$1') // 코드 백틱 제거
        .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // 링크 제거
        .trim();
}

/**
 * API 429 오류 재시도 헬퍼 함수
 */
async function callGeminiWithRetry(prompt, options = {}, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const result = await callGeminiAPI(prompt, options);
            return result;
        } catch (error) {
            console.warn(`API 호출 시도 ${attempt}/${maxRetries} 실패:`, error.message);
            
            if (error.message.includes('429') || error.message.includes('한도')) {
                // 🆕 교사 API 한도 초과 시 관리자 API로 fallback 시도
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                if (currentUser.userType === 'teacher' && attempt === 1) {
                    try {
                        console.log('🔄 교사 API 한도 초과 - 관리자 API로 fallback 시도 (personality-module)');
                        const adminApiKey = window.AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                        
                        // 관리자 API로 직접 호출 시도
                        const adminOptions = { ...options, _forceApiKey: adminApiKey };
                        const adminResult = await callGeminiAPI(prompt, adminOptions);
                        console.log('✅ 관리자 API로 성공적으로 처리됨 (personality-module)');
                        return adminResult;
                    } catch (adminError) {
                        console.warn('⚠️ 관리자 API fallback 실패 (personality-module):', adminError.message);
                    }
                }
                
                if (attempt < maxRetries) {
                    const waitTime = Math.min(20000 * attempt, 60000); // 최대 60초 대기
                    console.log(`${waitTime/1000}초 대기 후 재시도...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                    continue;
                }
            }
            throw error; // 최종 실패 시 에러 던지기
        }
    }
}

/**
 * AI 기반 성격 특성별 상세 설명 생성
 */
async function generateAITraitDescriptions(scores, currentUser) {
    try {
        // 현재 언어 감지 (학생 설정 우선, 다음 I18n 시스템, 마지막 기본값)
        const savedLanguage = localStorage.getItem('studentLanguage');
        const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';

        let traitNames = {};
        
        if (currentLanguage === 'en') {
            traitNames = {
                extraversion: 'Extraversion',
                agreeableness: 'Agreeableness', 
                conscientiousness: 'Conscientiousness',
                neuroticism: 'Emotional Stability',
                openness: 'Openness'
            };
        } else if (currentLanguage === 'th') {
            traitNames = {
                extraversion: 'การเป็นคนเปิดเผย',
                agreeableness: 'ความเป็นมิตร', 
                conscientiousness: 'ความรับผิดชอบ',
                neuroticism: 'ความมั่นคงทางอารมณ์',
                openness: 'ความเปิดกว้าง'
            };
        } else {
            // 한국어 (기본값)
            traitNames = {
                extraversion: '활발한 성격',
                agreeableness: '다정한 성격', 
                conscientiousness: '계획적인 성격',
                neuroticism: '정서안정성',
                openness: '새로운 것을 좋아하는 성격'
            };
        }

        const descriptions = {};
        
        for (const [trait, traitName] of Object.entries(traitNames)) {
            const score = scores[trait] || 3;
            let percentage;
            
            // 정서안정성은 신경성을 역산한 값
            if (trait === 'neuroticism') {
                percentage = Math.round(((5 - score) - 0) / 4 * 100);
            } else {
                percentage = Math.round(((score - 1) / 4) * 100);
            }
            
            let prompt = '';
            
            if (currentLanguage === 'en') {
                prompt = `
Please provide a detailed analysis so that elementary school students can deeply understand their personality.

Student Information:
- Name: ${currentUser.name || 'Student'}

Trait: ${traitName}
Score: ${percentage}%

Writing Rules:
1. Use appropriate words that elementary students can understand
2. Use formal sentence endings
3. Compose with 4-5 sentences
4. Specifically explain the meaning of the score and how it appears in daily life
5. Focus on the most important advantages this trait can be
6. Do not use markdown symbols (#, *, -, etc.)
7. Write in an educational and analytical style
8. Provide personalized analysis using the student's actual name
9. IMPORTANT: Write your entire response in English only

Please respond in English.
`;
            } else if (currentLanguage === 'th') {
                prompt = `
กรุณาให้การวิเคราะห์โดยละเอียดเพื่อให้นักเรียนประถมศึกษาเข้าใจบุคลิกภาพของตนเองอย่างลึกซึ้ง

ข้อมูลนักเรียน:
- ชื่อ: ${currentUser.name || 'นักเรียน'}

ลักษณะ: ${traitName}
คะแนน: ${percentage}%

กฎการเขียน:
1. ใช้คำที่เหมาะสมที่นักเรียนประถมเข้าใจได้
2. ใช้การลงท้ายประโยคแบบทางการ
3. เขียนด้วย 4-5 ประโยค
4. อธิบายความหมายของคะแนนและวิธีที่มันปรากฏในชีวิตประจำวันอย่างเฉพาะเจาะจง
5. เน้นข้อได้เปรียบที่สำคัญที่สุดของลักษณะนี้
6. ห้ามใช้สัญลักษณ์มาร์กดาวน์ (#, *, -, ฯลฯ)
7. เขียนในรูปแบบการศึกษาและการวิเคราะห์
8. ให้การวิเคราะห์เฉพาะบุคคลโดยใช้ชื่อจริงของนักเรียน
9. สำคัญ: ตอบเป็นภาษาไทยเท่านั้น

กรุณาตอบเป็นภาษาไทย
`;
            } else {
                // 한국어 (기본값)
                prompt = `
초등학생이 자신의 성격을 깊이 이해할 수 있도록 상세하게 분석해주세요.

학생 정보:
- 이름: ${currentUser.name || '학생'}

특성: ${traitName}
점수: ${percentage}%

작성 규칙:
1. 초등학생이 이해할 수 있는 적절한 단어 사용
2. "~다", "~이다" 등의 문어체 어미 사용
3. 4-5문장으로 구성
4. 점수의 의미와 일상생활에서 어떻게 나타나는지 구체적으로 설명
5. 이 특성의 가장 중요한 장점에 집중하여 분석
6. 마크다운 기호(#, *, -, 등) 사용 금지
7. 교육적이고 분석적인 문체로 작성
8. 학생의 실제 이름을 사용하여 개인적인 분석 제공
9. 중요: 반드시 한국어로만 응답

한국어로 응답해주세요.
`;
            }

            // 특성별 특별 지침 추가 (언어별 분기)
            if (currentLanguage === 'en') {
                // 영어 특성별 지침
                if (trait === 'extraversion') {
                    prompt += `
Analysis Points:
- Social interaction preferences and energy sources
- Communication style and group participation
- Leadership tendencies and social confidence
- Preference for solitude vs. group activities
`;
                } else if (trait === 'agreeableness') {
                    prompt += `
Analysis Points:
- Cooperation and consideration for others
- Conflict resolution style and empathy
- Trust in others and helpfulness
- Balance between self-assertion and accommodation
`;
                } else if (trait === 'conscientiousness') {
                    prompt += `
Analysis Points:
- Planning and organizational skills
- Responsibility and reliability
- Goal-setting and achievement orientation
- Balance between structure and flexibility
`;
                } else if (trait === 'neuroticism') {
                    prompt += `
Important: Emotional stability means higher scores indicate a calm and stable mind, while lower scores indicate emotional fluctuations.

Analysis Points:
- Stress and difficult situation responses
- Emotional regulation and stability
- Anxiety levels and worry patterns
- Resilience and recovery abilities
`;
                } else if (trait === 'openness') {
                    prompt += `
Analysis Points:
- Openness to new experiences and ideas
- Creative thinking and imagination
- Curiosity and exploratory attitude
- Interest in arts or cultural activities
`;
                }
            } else if (currentLanguage === 'th') {
                // 태국어 특성별 지침
                if (trait === 'extraversion') {
                    prompt += `
จุดวิเคราะห์:
- ความชอบในการปฏิสัมพันธ์ทางสังคมและแหล่งพลังงาน
- รูปแบบการสื่อสารและการมีส่วนร่วมในกลุ่ม
- แนวโน้มการเป็นผู้นำและความมั่นใจทางสังคม
- ความชอบในการอยู่คนเดียวเทียบกับกิจกรรมกลุ่ม
`;
                } else if (trait === 'agreeableness') {
                    prompt += `
จุดวิเคราะห์:
- ความร่วมมือและการเอาใจใส่ผู้อื่น
- รูปแบบการแก้ไขข้อขัดแย้งและความเห็นอกเห็นใจ
- ความไว้วางใจในผู้อื่นและความช่วยเหลือ
- ความสมดุลระหว่างการยืนยันตนเองและการปรับตัว
`;
                } else if (trait === 'conscientiousness') {
                    prompt += `
จุดวิเคราะห์:
- ทักษะการวางแผนและการจัดระเบียบ
- ความรับผิดชอบและความน่าเชื่อถือ
- การตั้งเป้าหมายและการมุ่งเน้นความสำเร็จ
- ความสมดุลระหว่างโครงสร้างและความยืดหยุ่น
`;
                } else if (trait === 'neuroticism') {
                    prompt += `
สำคัญ: ความมั่นคงทางอารมณ์หมายความว่าคะแนนสูงบ่งบอกถึงจิตใจที่สงบและมั่นคง ในขณะที่คะแนนต่ำบ่งบอกถึงความผันผวนทางอารมณ์

จุดวิเคราะห์:
- การตอบสนองต่อความเครียดและสถานการณ์ที่ยากลำบาก
- การควบคุมอารมณ์และความมั่นคง
- ระดับความวิตกกังวลและรูปแบบความกังวล
- ความยืดหยุ่นและความสามารถในการฟื้นตัว
`;
                } else if (trait === 'openness') {
                    prompt += `
จุดวิเคราะห์:
- ความเปิดกว้างต่อประสบการณ์และแนวคิดใหม่
- ความคิดสร้างสรรค์และจินตนาการ
- ความอยากรู้อยากเห็นและทัศนคติการสำรวจ
- ความสนใจในศิลปะหรือกิจกรรมทางวัฒนธรรม
`;
                }
            } else {
                // 한국어 (기본값)
                if (trait === 'extraversion') {
                    prompt += `
분석 포인트:
- 새로운 사람들과 만나는 것을 좋아하는 정도
- 그룹 활동에서의 참여도와 리더십
- 에너지를 얻는 방식 (사람들과 함께 vs 혼자)
- 의사소통 스타일과 표현력
- 학교에서의 발표나 참여 태도
`;
            } else if (trait === 'agreeableness') {
                prompt += `
분석 포인트:
- 다른 사람에 대한 배려와 공감 능력
- 갈등 상황에서의 대처 방식
- 협동과 경쟁에 대한 태도
- 친구들과의 관계 형성 방식
- 타인의 감정을 이해하고 돕는 능력
`;
            } else if (trait === 'conscientiousness') {
                prompt += `
분석 포인트:
- 계획을 세우고 실행하는 능력
- 책임감과 성실함의 정도
- 규칙과 약속을 지키는 태도
- 목표 달성을 위한 노력과 인내
- 정리정돈과 시간 관리 능력
`;
            } else if (trait === 'neuroticism') {
                prompt += `
중요: 정서안정성은 점수가 높을수록 마음이 편안하고, 낮을수록 감정 기복이 있는 것입니다.

분석 포인트:
- 스트레스와 어려운 상황에 대한 반응
- 감정 조절 능력과 회복력
- 걱정이나 불안감의 정도
- 변화나 새로운 상황에 대한 적응력
- 자신감과 안정감의 수준
`;
            } else if (trait === 'openness') {
                prompt += `
분석 포인트:
- 새로운 경험과 아이디어에 대한 개방성
- 창의적 사고와 상상력
- 호기심과 탐구하는 태도
- 예술이나 문화 활동에 대한 관심
- 기존 방식에 도전하고 변화를 받아들이는 정도
`;
            }
            }

            try {
                const description = await callGeminiWithRetry(prompt, {
                    temperature: 0.7,
                    maxOutputTokens: 250  // 4-5문장에 적합한 토큰 수
                });
                descriptions[trait] = cleanMarkdownSymbols(description) || getDetailedPersonalityDescription(trait, score);
            } catch (error) {
                console.warn(`AI 특성 설명 생성 실패 (${trait}):`, error);
                descriptions[trait] = getDetailedPersonalityDescription(trait, score);
            }
        }

        return descriptions;
        
    } catch (error) {
        console.error('AI 특성 설명 생성 오류:', error);
        // 폴백: 하드코딩된 설명 사용
        const fallbackDescriptions = {};
        const traits = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
        for (const trait of traits) {
            fallbackDescriptions[trait] = getDetailedPersonalityDescription(trait, scores[trait] || 3);
        }
        return fallbackDescriptions;
    }
}

/**
 * 하드코딩 기반 5가지 영역 분석 (빠르고 안정적)
 */
function generateHardcodedTraitDescriptions(scores, currentUser) {
    console.log('🔧 하드코딩 기반 특성 분석 생성');
    
    const descriptions = {};
    const traits = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
    
    for (const trait of traits) {
        descriptions[trait] = getImprovedPersonalityDescription(trait, scores[trait] || 3);
    }
    
    return descriptions;
}

/**
 * 개선된 폴백 특성 설명 생성 (% 반복 없음, 4-5문장)
 */
function generateImprovedTraitDescriptionsFallback(scores) {
    const descriptions = {};
    const traits = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
    
    for (const trait of traits) {
        descriptions[trait] = getImprovedPersonalityDescription(trait, scores[trait] || 3);
    }
    
    return descriptions;
}

/**
 * 개선된 개별 특성 설명 생성 함수 (% 반복 없음)
 */
function getImprovedPersonalityDescription(trait, score) {
    const descriptions = {
        extraversion: {
            very_high: `매우 활발하고 에너지가 넘치며, 어떤 상황에서도 적극적으로 참여합니다. 새로운 사람을 만나는 것을 매우 좋아하고, 큰 그룹에서도 자신감 있게 행동합니다. 자연스럽게 리더십을 발휘하며, 다른 사람들을 이끌고 동기부여하는 능력이 뛰어납니다. 말하기를 좋아하고 자신의 감정을 풍부하게 표현하며, 모임이나 조별 활동에서 중심 역할을 합니다.`,
            high: `새로운 사람들과 쉽게 친해지고 그룹 활동에서 적극적으로 참여합니다. 다른 사람들과 함께 있을 때 더 많은 에너지를 얻으며, 자신의 생각과 감정을 자연스럽게 표현합니다. 학교에서 발표나 토론 시간에 주저하지 않고 의견을 말하며, 친구들 사이에서 리더 역할을 하는 경우가 많습니다. 사교적이고 활발한 성격으로 주변 사람들에게 긍정적인 영향을 미칩니다.`,
            medium: `상황에 따라 적절히 사교적이거나 조용한 모습을 보입니다. 친한 친구들과는 활발하게 대화하지만, 낯선 사람들 앞에서는 처음에 조심스러워합니다. 그룹 활동에서는 필요할 때 의견을 제시하고, 혼자만의 시간도 중요하게 생각합니다. 균형 잡힌 사회성으로 다양한 상황에 잘 적응하며, 깊이 있는 인간관계를 형성하는 능력을 보입니다.`,
            low: `조용하고 사려 깊은 성격으로 소수의 친한 친구들과 깊은 관계를 선호합니다. 혼자만의 시간을 통해 에너지를 충전하며, 신중하게 생각한 후에 행동하는 편입니다. 수업 시간에는 주로 듣는 역할을 하지만, 깊이 있는 통찰력을 보여줍니다. 내향적인 성격이지만 진실한 관계를 소중히 여기고, 집중력이 뛰어나 혼자서도 과제를 잘 해냅니다.`,
            very_low: `매우 조용하고 내성적인 성격으로, 혼자 있는 시간을 가장 편안해합니다. 큰 그룹보다는 한두 명의 가까운 친구와 깊은 대화를 나누는 것을 선호합니다. 새로운 사람을 만나거나 낯선 환경에 적응하는 데 시간이 필요하지만, 한번 친해지면 매우 진실하고 깊은 관계를 형성합니다. 관찰력이 뛰어나고 깊이 있게 사고하는 능력이 있습니다.`
        },
        agreeableness: {
            very_high: `매우 이타적이고 친화적인 성격으로, 다른 사람의 행복을 자신의 행복처럼 여깁니다. 갈등 상황에서는 언제나 평화로운 해결책을 찾으려 노력하며, 타인의 감정에 매우 민감하게 반응합니다. 자신의 이익을 포기하더라도 다른 사람을 돕는 것을 주저하지 않으며, 누구에게나 따뜻하고 친절하게 대합니다. 공감 능력이 매우 뛰어나 자연스럽게 조정자나 중재자 역할을 맡게 됩니다.`,
            high: `다른 사람의 감정을 잘 이해하고 배려하는 마음이 깊습니다. 친구가 어려움에 처했을 때 가장 먼저 도움을 주려고 하며, 갈등 상황에서는 평화로운 해결 방법을 찾으려 노력합니다. 협동 활동에서는 팀워크를 중시하고 다른 사람의 의견을 존중합니다. 따뜻하고 친절한 성격으로 친구들에게 신뢰받으며, 공감 능력이 뛰어나 좋은 상담자 역할을 합니다.`,
            medium: `상황에 따라 협력적이거나 경쟁적인 모습을 적절히 보입니다. 대부분의 경우 다른 사람을 배려하지만, 자신의 의견이 중요할 때는 확실히 표현합니다. 친구들과의 관계에서 균형을 잘 맞추며, 필요할 때는 도움을 주고받습니다. 타인의 감정을 이해하려 노력하면서도 자신의 입장을 지킬 줄 아는 균형감 있는 성격입니다.`,
            low: `독립적이고 경쟁적인 성격으로 자신의 목표 달성을 중요하게 생각합니다. 다른 사람의 의견보다는 자신의 판단을 신뢰하며, 솔직하게 자신의 생각을 표현합니다. 때로는 직설적일 수 있지만, 이는 정직하고 진실한 성격에서 나오는 것입니다. 리더십을 발휘할 때가 많으며, 자신만의 확고한 기준을 가지고 행동합니다.`,
            very_low: `매우 독립적이고 자기주장이 강한 성격으로, 자신의 관점과 목표를 최우선으로 생각합니다. 다른 사람의 감정보다는 객관적 사실과 논리를 중시하며, 자신의 신념에 따라 행동합니다. 타협보다는 명확한 결론을 선호하고, 필요시 단호하게 의견을 표현하는 것을 두려워하지 않습니다. 경쟁 상황에서 강한 면모를 보이며, 개인적 성취에 대한 동기가 높습니다.`
        },
        conscientiousness: {
            very_high: `매우 체계적이고 완벽주의적인 성격으로, 모든 일을 계획적이고 철저하게 처리합니다. 세부 사항까지 놓치지 않고 꼼꼼히 챙기며, 정해진 규칙과 일정을 엄격히 지킵니다. 목표 달성을 위해 끈기 있게 노력하고, 높은 기준을 스스로에게 적용합니다. 매우 신뢰할 수 있고 책임감이 강해서 어떤 일이든 맡으면 완벽하게 해내려고 합니다.`,
            high: `계획을 세우고 실행하는 능력이 뛰어나며, 책임감이 매우 강합니다. 숙제나 과제를 미루지 않고 꼼꼼히 해내며, 약속한 것은 반드시 지키려고 노력합니다. 정리정돈을 잘하고 시간 관리 능력이 우수해서 효율적으로 일을 처리합니다. 목표를 설정하면 끝까지 포기하지 않는 끈기를 보이며, 성실한 태도로 주변 사람들에게 좋은 본보기가 됩니다.`,
            medium: `대부분의 경우 성실하게 일을 처리하지만, 때로는 융통성을 발휘하기도 합니다. 중요한 과제는 책임감을 가지고 완수하되, 완벽함보다는 적절한 수준에서 만족합니다. 계획을 세우는 것을 좋아하지만 상황에 따라 변경할 줄도 압니다. 균형 잡힌 성실함으로 스트레스받지 않으면서도 필요한 일들을 잘 해냅니다.`,
            low: `자유롭고 창의적인 성격으로 융통성 있게 상황에 대처합니다. 엄격한 계획보다는 즉흥적인 아이디어를 선호하며, 새로운 방법을 시도하는 것을 좋아합니다. 때로는 세부 사항을 놓칠 수 있지만, 독창적인 접근법으로 문제를 해결하는 능력이 있습니다. 자발적이고 모험적인 성격으로 예상치 못한 상황에서도 잘 적응합니다.`,
            very_low: `매우 자유분방하고 즉흥적인 성격으로, 정해진 계획이나 규칙에 얽매이는 것을 불편해합니다. 창의성과 유연성을 중시하며, 그 순간의 기분이나 영감에 따라 행동하는 것을 선호합니다. 틀에 박힌 방식보다는 새롭고 독창적인 접근을 시도하며, 변화와 다양성을 추구합니다. 예술적이고 창의적인 활동에서 뛰어난 능력을 발휘할 수 있습니다.`
        },
        neuroticism: {
            very_high: `매우 안정적이고 평온한 성격으로, 어떤 어려운 상황에서도 흔들림 없이 침착함을 유지합니다. 극도의 스트레스 상황에서도 빠르게 회복하고 긍정적으로 대처하며, 주변 사람들에게 큰 안정감을 제공합니다. 변화나 위기 상황을 오히려 기회로 보는 낙관적 사고를 가지고 있으며, 감정 기복이 거의 없어 일관된 모습을 보입니다.`,
            high: `마음이 편안하고 안정적인 성격으로 어려운 상황에서도 침착함을 유지합니다. 스트레스를 받더라도 금세 회복하며, 감정 조절 능력이 뛰어납니다. 새로운 환경이나 변화에도 잘 적응하고, 자신감 있게 도전합니다. 낙관적인 성향으로 문제 상황에서도 긍정적인 면을 찾으려 노력하며, 주변 사람들에게도 안정감을 줍니다.`,
            medium: `대부분의 상황에서 감정을 적절히 조절하며, 스트레스 상황에 적당히 잘 대처합니다. 때로는 걱정이나 불안감을 느낄 수 있지만, 시간이 지나면 스스로 극복해냅니다. 변화나 새로운 상황에 대해서는 처음에는 조심스러워하지만 점차 적응합니다. 균형 잡힌 감정 상태로 안정적인 인간관계를 유지합니다.`,
            low: `감정이 풍부하고 예민한 성격으로 상황에 민감하게 반응합니다. 스트레스나 변화에 대해 걱정하는 경우가 있지만, 이는 세심하고 신중한 성격에서 나오는 것입니다. 감정 표현이 풍부해서 예술적 재능을 보일 수 있으며, 다른 사람의 감정 변화도 잘 알아차립니다. 충분한 휴식과 안정적인 환경에서 최고의 능력을 발휘합니다.`,
            very_low: `매우 민감하고 감정 기복이 큰 성격으로, 주변 환경의 변화에 강하게 반응합니다. 스트레스 상황에서 불안이나 걱정을 많이 느끼지만, 이는 풍부한 감수성과 섬세함에서 비롯된 것입니다. 감정 표현이 매우 풍부하고 깊이 있어 예술적, 창작적 활동에서 뛰어난 재능을 발휘할 수 있습니다. 충분한 지지와 이해가 있는 환경에서 최상의 능력을 보입니다.`
        },
        openness: {
            very_high: `매우 창의적이고 혁신적인 성격으로, 항상 새로운 가능성을 탐색합니다. 상상력이 매우 풍부하고 독창적인 아이디어로 가득하며, 예술적 감각이 뛰어납니다. 기존의 틀을 깨는 것을 두려워하지 않고 혁신적인 접근을 시도하며, 추상적이고 철학적인 사고를 즐깁니다. 문화적 다양성을 추구하고 새로운 경험에 대한 갈증이 매우 큽니다.`,
            high: `호기심이 많고 새로운 것을 배우는 것을 좋아합니다. 상상력이 풍부하고 창의적인 아이디어를 자주 제시하며, 예술이나 문화 활동에 관심이 많습니다. 기존의 방식에 만족하지 않고 더 나은 방법을 찾으려 노력하며, 다양한 관점에서 문제를 바라봅니다. 변화를 두려워하지 않고 새로운 경험을 적극적으로 받아들이는 모험적인 성격입니다.`,
            medium: `새로운 것과 익숙한 것 사이에서 적절한 균형을 유지합니다. 흥미로운 아이디어나 활동에는 관심을 보이지만, 완전히 새로운 것보다는 어느 정도 익숙한 것을 선호합니다. 창의적인 면과 실용적인 면을 모두 가지고 있어서 상황에 맞게 적절히 대응합니다. 안정성과 새로움의 조화를 추구하는 균형 잡힌 성격입니다.`,
            low: `전통적이고 실용적인 성격으로 검증된 방법을 선호합니다. 신중하고 현실적인 접근을 통해 안정적인 결과를 만들어내며, 체계적이고 논리적으로 사고합니다. 급작스러운 변화보다는 점진적인 발전을 선호하고, 확실한 근거가 있는 정보를 신뢰합니다. 꾸준하고 일관된 성격으로 믿을 만한 친구이자 동료가 됩니다.`,
            very_low: `매우 전통적이고 보수적인 성격으로, 확실하고 검증된 방법을 강하게 선호합니다. 안정성과 예측 가능성을 매우 중시하며, 급진적인 변화나 새로운 아이디어에 대해 신중한 태도를 보입니다. 체계적이고 논리적인 사고를 바탕으로 현실적인 문제 해결에 집중하며, 실용성과 효율성을 추구합니다. 일관성 있고 믿을 수 있는 성격으로 안정적인 환경을 조성하는 능력이 뛰어납니다.`
        }
    };

    // 점수에 따른 수준 결정 (5단계)
    let level;
    if (trait === 'neuroticism') {
        // 정서안정성: 신경성 점수를 역산 (높은 점수 = 높은 안정성)
        const stabilityScore = 5 - score;
        if (stabilityScore >= 4.2) level = 'very_high';
        else if (stabilityScore >= 3.4) level = 'high';
        else if (stabilityScore >= 2.6) level = 'medium';
        else if (stabilityScore >= 1.8) level = 'low';
        else level = 'very_low';
    } else {
        if (score >= 4.2) level = 'very_high';
        else if (score >= 3.4) level = 'high';
        else if (score >= 2.6) level = 'medium';
        else if (score >= 1.8) level = 'low';
        else level = 'very_low';
    }

    return descriptions[trait][level];
}

/**
 * AI를 활용한 종합 성격 분석
 */
async function generateAIPersonalityAnalysis(scores, currentUser) {
    try {
        // 현재 언어 감지 (학생 설정 우선, 다음 I18n 시스템, 마지막 기본값)
        const savedLanguage = localStorage.getItem('studentLanguage');
        const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';
        const topTraits = getTopTraits(scores, 3);
        
        let traitNames, prompt;
        
        if (currentLanguage === 'en') {
            traitNames = {
                extraversion: 'Extraversion',
                agreeableness: 'Agreeableness',
                conscientiousness: 'Conscientiousness',
                neuroticism: 'Emotional Expression',
                openness: 'Openness'
            };
            
            prompt = `
Please write personality test results for an elementary school student in English.

Student Information:
- Name: ${currentUser.name || 'Student'}

Test Scores (Percentage):
- Extraversion: ${Math.round(((scores.extraversion || 3) - 1) / 4 * 100)}%
- Agreeableness: ${Math.round(((scores.agreeableness || 3) - 1) / 4 * 100)}%
- Conscientiousness: ${Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100)}%
- Emotional Stability: ${Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100)}%
- Openness: ${Math.round(((scores.openness || 3) - 1) / 4 * 100)}%

⚠️ Score Interpretation Guidelines ⚠️
- 0-25%: Very Low (trait is very weak)
- 26-45%: Low (trait is weak)  
- 46-55%: Average (trait is moderate)
- 56-75%: High (trait is strong)
- 76-100%: Very High (trait is very strong)

Important interpretation examples:
- Extraversion 30%: "introverted personality" (low extraversion, quiet and thoughtful)
- Emotional Stability 33%: "emotionally expressive personality" (low emotional stability, rich emotional expression)
- Agreeableness 70%: "friendly personality" (high agreeableness, warm and caring)

Writing Rules:
1. Use appropriate words that elementary students can understand
2. Use formal sentence endings
3. Compose concisely in 3-4 sentences
4. Interpret traits accurately based on scores (low scores mean opposite traits)
5. Do not use markdown symbols (#, *, -, etc.)
6. Write in an objective and educational analytical style
7. Provide personalized analysis using the student's actual name
8. IMPORTANT: Write your entire response in English only

Emotional Stability Score Interpretation: High scores indicate a calm and stable mind, while low scores indicate emotional fluctuations.

Please respond in English.
`;
        } else if (currentLanguage === 'th') {
            traitNames = {
                extraversion: 'การเป็นคนเปิดเผย',
                agreeableness: 'ความเป็นมิตร',
                conscientiousness: 'ความรับผิดชอบ',
                neuroticism: 'การแสดงอารมณ์',
                openness: 'ความเปิดกว้าง'
            };
            
            prompt = `
กรุณาเขียนผลการทดสอบบุคลิกภาพสำหรับนักเรียนประถมศึกษาเป็นภาษาไทย

ข้อมูลนักเรียน:
- ชื่อ: ${currentUser.name || 'นักเรียน'}

คะแนนการทดสอบ (เปอร์เซ็นต์):
- การเป็นคนเปิดเผย: ${Math.round(((scores.extraversion || 3) - 1) / 4 * 100)}%
- ความเป็นมิตร: ${Math.round(((scores.agreeableness || 3) - 1) / 4 * 100)}%
- ความรับผิดชอบ: ${Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100)}%
- ความมั่นคงทางอารมณ์: ${Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100)}%
- ความเปิดกว้าง: ${Math.round(((scores.openness || 3) - 1) / 4 * 100)}%

⚠️ แนวทางการตีความคะแนน ⚠️
- 0-25%: ต่ำมาก (ลักษณะนิสัยอ่อนมาก)
- 26-45%: ต่ำ (ลักษณะนิสัยอ่อน)  
- 46-55%: ปานกลาง (ลักษณะนิสัยปกติ)
- 56-75%: สูง (ลักษณะนิสัยแข็งแกร่ง)
- 76-100%: สูงมาก (ลักษณะนิสัยแข็งแกร่งมาก)

ตัวอย่างการตีความที่สำคัญ:
- การเป็นคนเปิดเผย 30%: "บุคลิกภาพเก็บตัว" (การเป็นคนเปิดเผยต่ำ เงียบและรอบคอบ)
- ความมั่นคงทางอารมณ์ 33%: "บุคลิกภาพแสดงออกทางอารมณ์" (ความมั่นคงทางอารมณ์ต่ำ การแสดงออกทางอารมณ์สูง)
- ความเป็นมิตร 70%: "บุคลิกภาพเป็นมิตร" (ความเป็นมิตรสูง อบอุ่นและใส่ใจ)

กฎการเขียน:
1. ใช้คำศัพท์ที่เหมาะสมที่นักเรียนประถมสามารถเข้าใจได้
2. ใช้รูปแบบประโยคที่เป็นทางการ
3. เขียนให้กระชับใน 3-4 ประโยค
4. ตีความลักษณะนิสัยให้ถูกต้องตามคะแนน (คะแนนต่ำหมายถึงลักษณะตรงข้าม)
5. ห้ามใช้สัญลักษณ์ markdown (#, *, -, ฯลฯ)
6. เขียนในรูปแบบการวิเคราะห์ที่เป็นกลางและมีคุณค่าทางการศึกษา
7. ให้การวิเคราะห์เฉพาะบุคคลโดยใช้ชื่อจริงของนักเรียน
8. สำคัญ: ตอบเป็นภาษาไทยเท่านั้น

การตีความคะแนนความมั่นคงทางอารมณ์: คะแนนสูงแสดงถึงจิตใจที่สงบและมั่นคง ในขณะที่คะแนนต่ำแสดงถึงความผันผวนทางอารมณ์

กรุณาตอบเป็นภาษาไทย
`;
        } else {
            // Korean (default)
            traitNames = {
                extraversion: '활발한 성격',
                agreeableness: '다정한 성격',
                conscientiousness: '계획적인 성격',
                neuroticism: '감정이 풍부한 성격',
                openness: '새로운 것을 좋아하는 성격'
            };
            
            prompt = `
초등학생이 읽을 성격검사 결과를 한국어로 작성해주세요.

학생 정보:
- 이름: ${currentUser.name || '학생'}

검사 점수 (백분율):
- 외향성: ${Math.round(((scores.extraversion || 3) - 1) / 4 * 100)}%
- 친화성: ${Math.round(((scores.agreeableness || 3) - 1) / 4 * 100)}%
- 성실성: ${Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100)}%
- 정서안정성: ${Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100)}%
- 개방성: ${Math.round(((scores.openness || 3) - 1) / 4 * 100)}%

⚠️ 점수 해석 가이드라인 ⚠️
- 0-25%: 매우 낮음 (해당 특성이 매우 약함)
- 26-45%: 낮음 (해당 특성이 약함)  
- 46-55%: 보통 (해당 특성이 평균적)
- 56-75%: 높음 (해당 특성이 강함)
- 76-100%: 매우 높음 (해당 특성이 매우 강함)

중요한 해석 예시:
- 외향성 30%: "내향적인 성격" (외향성이 낮아 조용하고 신중함)
- 정서안정성 33%: "감정이 풍부한 성격" (정서안정성이 낮아 감정 표현이 풍부함)
- 친화성 70%: "다정한 성격" (친화성이 높아 따뜻하고 배려심이 많음)

작성 규칙:
1. 초등학생이 이해할 수 있는 적절한 단어 사용
2. "~합니다", "~입니다" 등의 정중한 존댓말 어미 사용
3. 3-4문장으로 간결하게 구성
4. 점수에 따라 정확한 특성 해석 (낮은 점수는 반대 특성으로 해석)
5. 마크다운 기호(#, *, -, 등) 사용 금지
6. 객관적이고 교육적인 분석 문체로 작성
7. 학생의 실제 이름을 사용하여 개인적인 분석 제공
8. 중요: 반드시 한국어로만 응답

정서안정성 점수 해석: 높은 점수는 마음이 편안하고 안정적임을, 낮은 점수는 감정 기복이 있음을 의미합니다.

한국어로 응답해주세요.
`;
        }

        const analysis = await callGeminiWithRetry(prompt, {
            temperature: 0.8,
            maxOutputTokens: 300
        });
        
        return cleanMarkdownSymbols(analysis) || `${currentUser.name || ''}학생은 ${traitNames[topTraits[0]]}이 높은 특별한 성격을 가지고 있습니다. 이러한 성격 특성은 또래 관계 형성과 학교생활 적응에 긍정적인 영향을 미칩니다. 자신만의 고유한 성격적 강점을 인식하고 이를 바탕으로 지속적인 성장을 도모하는 것이 바람직합니다.`;
        
    } catch (error) {
        console.error('AI 분석 오류:', error);
        return '특별하고 고유한 성격 특성을 보유하고 있습니다. 검사 결과를 통해 자신에 대한 이해를 증진하고 개인적 장점을 발견하는 것이 중요합니다.';
    }
}

/**
 * 개별 답변 패턴 분석 함수
 */
function analyzeAnswerPatterns() {
    if (!PersonalityModule.answers || PersonalityModule.answers.length === 0) {
        return "개별 답변 데이터가 없어 패턴 분석을 생략합니다.";
    }
    
    const answers = PersonalityModule.answers;
    const questions = PersonalityModule.questions || PERSONALITY_QUESTIONS;
    
    // 답변 분포 분석
    const distribution = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
    answers.forEach(answer => {
        if (answer >= 1 && answer <= 5) {
            distribution[answer]++;
        }
    });
    
    // 극단값(1,5) vs 중간값(2,3,4) 선호도
    const extremeValues = distribution[1] + distribution[5];
    const moderateValues = distribution[2] + distribution[3] + distribution[4];
    
    // 영역별 평균 및 일관성 분석
    const dimensions = {
        extraversion: [],
        agreeableness: [],
        conscientiousness: [],
        neuroticism: [],
        openness: []
    };
    
    questions.forEach((question, index) => {
        if (answers[index] && question.dimension) {
            let score = answers[index];
            if (question.reverse) {
                score = 6 - score;
            }
            dimensions[question.dimension].push(score);
        }
    });
    
    // 영역별 표준편차 계산 (일관성 측정)
    const consistencyAnalysis = {};
    Object.keys(dimensions).forEach(dimension => {
        const values = dimensions[dimension];
        if (values.length > 0) {
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
            consistencyAnalysis[dimension] = Math.sqrt(variance);
        }
    });
    
    // 패턴 분석 결과 생성
    let patternAnalysis = "";
    
    // 답변 분포 패턴
    if (extremeValues > moderateValues) {
        patternAnalysis += "- 답변 패턴: 확실한 선택을 선호하는 경향 (극단값 선호)\n";
    } else {
        patternAnalysis += "- 답변 패턴: 신중하고 균형잡힌 선택을 하는 경향 (중간값 선호)\n";
    }
    
    // 가장 일관성 있는 영역
    const mostConsistent = Object.entries(consistencyAnalysis).sort((a, b) => a[1] - b[1])[0];
    const leastConsistent = Object.entries(consistencyAnalysis).sort((a, b) => b[1] - a[1])[0];
    
    const dimensionNames = {
        extraversion: '활발한 성격',
        agreeableness: '다정한 성격',
        conscientiousness: '계획적인 성격',
        neuroticism: '정서적 반응',
        openness: '새로운 것을 좋아하는 성격'
    };
    
    if (mostConsistent) {
        patternAnalysis += `- 가장 일관된 영역: ${dimensionNames[mostConsistent[0]] || mostConsistent[0]}\n`;
    }
    
    if (leastConsistent && leastConsistent[1] > 1.0) {
        patternAnalysis += `- 가장 다양한 영역: ${dimensionNames[leastConsistent[0]] || leastConsistent[0]} (상황에 따라 다른 반응)\n`;
    }
    
    return patternAnalysis;
}

/**
 * 종합 성격 분석 폴백 함수
 */
function generatePersonalityAnalysisFallback(scores) {
    const topTraits = getTopTraits(scores, 2);
    const traitNames = {
        extraversion: '활발한 성격',
        agreeableness: '다정한 성격',
        conscientiousness: '계획적인 성격',
        neuroticism: '정서안정성',
        openness: '새로운 것을 좋아하는 성격'
    };
    
    let analysis = '균형잡힌 성격 특성을 보이며, ';
    
    if (topTraits.length > 0) {
        const topTrait = traitNames[topTraits[0]] || topTraits[0];
        analysis += `특히 ${topTrait} 면에서 두드러진 특징을 나타낸다. `;
    }
    
    analysis += '이러한 성격 특성은 학교생활과 친구 관계에서 긍정적인 영향을 미치며, ';
    analysis += '자신만의 고유한 강점을 바탕으로 지속적인 성장이 기대된다.';
    
    return analysis;
}

/**
 * AI 기반 맞춤 추천 활동 생성 (개별 답변 패턴 포함)
 */
async function generateAIRecommendations(scores, currentUser) {
    // 현재 언어 감지 (학생 설정 우선, 다음 I18n 시스템, 마지막 기본값)
    const savedLanguage = localStorage.getItem('studentLanguage');
    const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';
    
    try {
        // 개별 답변 패턴 분석
        const answerPatterns = analyzeAnswerPatterns();
        
        let prompt;
        
        if (currentLanguage === 'en') {
            prompt = `
Please recommend 3 detailed and specific personalized activities suitable for elementary student ${currentUser.name || 'Student'} based on their personality.

Student Personality Traits:
- Outgoing Personality: ${(() => {
    const pct = Math.round(((scores.extraversion || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'Very social and active' : pct <= 25 ? 'Quiet and thoughtful' : pct >= 56 ? 'Social and active' : pct <= 45 ? 'Somewhat quiet and thoughtful' : 'Moderately active';
})()}
- Kind Personality: ${(() => {
    const pct = Math.round(((scores.agreeableness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'Very cooperative and caring' : pct <= 25 ? 'Independent and competitive' : pct >= 56 ? 'Cooperative and caring' : pct <= 45 ? 'Somewhat independent' : 'Balanced tendency';
})()}
- Organized Personality: ${(() => {
    const pct = Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'Very planned and responsible' : pct <= 25 ? 'Free-spirited and flexible' : pct >= 56 ? 'Planned and responsible' : pct <= 45 ? 'Somewhat free-spirited' : 'Moderately systematic';
})()}
- Emotionally Rich Personality: ${(() => {
    const pct = Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100);
    return pct >= 76 ? 'Very calm and stable' : pct <= 25 ? 'Very rich emotional expression and sensitive' : pct >= 56 ? 'Calm and stable' : pct <= 45 ? 'Rich emotional expression' : 'Average level of emotional expression';
})()}
- Creative Personality: ${(() => {
    const pct = Math.round(((scores.openness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'Very creative and likes new things' : pct <= 25 ? 'Prefers traditional and stable things' : pct >= 56 ? 'Creative and likes new things' : pct <= 45 ? 'Somewhat traditional tendency' : 'Moderately open';
})()}

Please write in detail using the following format:

[Title1] Creative Arts/Crafts Activity Title (attractive and specific name)
[Description1] The reason I recommend this activity to ${currentUser.name || 'Student'} is because of [specific personality trait].
Activity Method: [Detailed step-by-step instructions including materials needed in 4-5 sentences]
Expected Benefits: [Specific advantages from this activity in 1-2 sentences]

[Title2] Physical Activity/Play Title (attractive and specific name)
[Description2] The reason I recommend this activity to ${currentUser.name || 'Student'} is because of [specific personality trait].
Activity Method: [Detailed step-by-step instructions including materials needed in 4-5 sentences]
Expected Benefits: [Specific advantages from this activity in 1-2 sentences]

[Title3] Learning/Exploration Activity Title (attractive and specific name)
[Description3] The reason I recommend this activity to ${currentUser.name || 'Student'} is because of [specific personality trait].
Activity Method: [Detailed step-by-step instructions including materials needed in 4-5 sentences]
Expected Benefits: [Specific advantages from this activity in 1-2 sentences]

Writing Rules:
1. Follow the [Title1], [Description1] format exactly
2. Include recommendation reason, activity method, and expected benefits for each activity
3. Describe activity methods specifically from materials to step-by-step process
4. Never mention scores or numbers
5. Write in natural sentences without emojis or structural symbols
6. Use friendly language that both elementary students and parents can understand
7. Suggest activities using materials easily available at home or school
8. Write each activity description in 6-8 sentences with sufficient detail
9. Clearly explain the connection between personality traits and activities
`;
        } else if (currentLanguage === 'th') {
            prompt = `
กรุณาแนะนำกิจกรรม 3 อย่างที่เหมาะสมกับบุคลิกภาพของนักเรียนประถม ${currentUser.name || 'นักเรียน'} อย่างละเอียดและเฉพาะเจาะจง

ลักษณะบุคลิกภาพของนักเรียน:
- บุคลิกแบบร่าเริง: ${(() => {
    const pct = Math.round(((scores.extraversion || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'ชอบสังคมและกระตือรือร้นมาก' : pct <= 25 ? 'เงียบและรอบคอบ' : pct >= 56 ? 'ชอบสังคมและกระตือรือร้น' : pct <= 45 ? 'ค่อนข้างเงียบและรอบคอบ' : 'กระตือรือร้นปานกลาง';
})()}
- บุคลิกแบบใจดี: ${(() => {
    const pct = Math.round(((scores.agreeableness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'ร่วมมือและเอาใจใส่มาก' : pct <= 25 ? 'เป็นอิสระและชอบแข่งขัน' : pct >= 56 ? 'ร่วมมือและเอาใจใส่' : pct <= 45 ? 'ค่อนข้างเป็นอิสระ' : 'มีแนวโน้มที่สมดุล';
})()}
- บุคลิกแบบมีระเบียบ: ${(() => {
    const pct = Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'มีแผนและรับผิดชอบมาก' : pct <= 25 ? 'อิสระและยืดหยุ่น' : pct >= 56 ? 'มีแผนและรับผิดชอบ' : pct <= 45 ? 'ค่อนข้างอิสระ' : 'เป็นระบบปานกลาง';
})()}
- บุคลิกแบบอารมณ์หลากหลาย: ${(() => {
    const pct = Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100);
    return pct >= 76 ? 'สงบและมั่นคงมาก' : pct <= 25 ? 'แสดงอารมณ์หลากหลายและอ่อนไหวมาก' : pct >= 56 ? 'สงบและมั่นคง' : pct <= 45 ? 'แสดงอารมณ์หลากหลาย' : 'แสดงอารมณ์ระดับปานกลาง';
})()}
- บุคลิกแบบชอบสิ่งใหม่: ${(() => {
    const pct = Math.round(((scores.openness || 3) - 1) / 4 * 100);
    return pct >= 76 ? 'สร้างสรรค์และชอบสิ่งใหม่มาก' : pct <= 25 ? 'ชอบสิ่งดั้งเดิมและมั่นคง' : pct >= 56 ? 'สร้างสรรค์และชอบสิ่งใหม่' : pct <= 45 ? 'ค่อนข้างชอบสิ่งดั้งเดิม' : 'เปิดกว้างปานกลาง';
})()}

กรุณาเขียนอย่างละเอียดตามรูปแบบต่อไปนี้:

[หัวข้อ1] ชื่อกิจกรรมศิลปะ/งานฝีมือสร้างสรรค์ (ชื่อที่น่าสนใจและเฉพาะเจาะจง)
[คำอธิบาย1] เหตุผลที่แนะนำกิจกรรมนี้ให้ ${currentUser.name || 'นักเรียน'} เพราะ [ลักษณะบุคลิกภาพเฉพาะ]
วิธีการทำกิจกรรม: [อุปกรณ์ที่ต้องใช้และขั้นตอนการทำอย่างละเอียด 4-5 ประโยค]
ประโยชน์ที่คาดหวัง: [ข้อดีเฉพาะที่จะได้รับจากกิจกรรมนี้ 1-2 ประโยค]

[หัวข้อ2] ชื่อกิจกรรมการเคลื่อนไหว/การเล่น (ชื่อที่น่าสนใจและเฉพาะเจาะจง)
[คำอธิบาย2] เหตุผลที่แนะนำกิจกรรมนี้ให้ ${currentUser.name || 'นักเรียน'} เพราะ [ลักษณะบุคลิกภาพเฉพาะ]
วิธีการทำกิจกรรม: [อุปกรณ์ที่ต้องใช้และขั้นตอนการทำอย่างละเอียด 4-5 ประโยค]
ประโยชน์ที่คาดหวัง: [ข้อดีเฉพาะที่จะได้รับจากกิจกรรมนี้ 1-2 ประโยค]

[หัวข้อ3] ชื่อกิจกรรมการเรียนรู้/สำรวจ (ชื่อที่น่าสนใจและเฉพาะเจาะจง)
[คำอธิบาย3] เหตุผลที่แนะนำกิจกรรมนี้ให้ ${currentUser.name || 'นักเรียน'} เพราะ [ลักษณะบุคลิกภาพเฉพาะ]
วิธีการทำกิจกรรม: [อุปกรณ์ที่ต้องใช้และขั้นตอนการทำอย่างละเอียด 4-5 ประโยค]
ประโยชน์ที่คาดหวัง: [ข้อดีเฉพาะที่จะได้รับจากกิจกรรมนี้ 1-2 ประโยค]

กฎการเขียน:
1. ปฏิบัติตามรูปแบบ [หัวข้อ1], [คำอธิบาย1] อย่างแม่นยำ
2. รวมเหตุผลแนะนำ วิธีการทำกิจกรรม และประโยชน์ที่คาดหวังในแต่ละกิจกรรม
3. อธิบายวิธีการทำกิจกรรมอย่างเฉพาะเจาะจงตั้งแต่อุปกรณ์จนถึงขั้นตอน
4. ห้ามกล่าวถึงคะแนนหรือตัวเลข
5. เขียนเป็นประโยคธรรมชาติโดยไม่ใช้อีโมจิหรือสัญลักษณ์โครงสร้าง
6. ใช้ภาษาที่เป็นมิตรที่นักเรียนประถมและผู้ปกครองเข้าใจได้
7. แนะนำกิจกรรมที่ใช้วัสดุหาได้ง่ายที่บ้านหรือโรงเรียน
8. เขียนคำอธิบายแต่ละกิจกรรมรวม 6-8 ประโยคอย่างละเอียดเพียงพอ
9. อธิบายความเชื่อมโยงระหว่างลักษณะบุคลิกภาพกับกิจกรรมอย่างชัดเจน
`;
        } else {
            // Korean (default)
            prompt = `
초등학생 ${currentUser.name || '학생'}에게 성격에 맞는 맞춤형 활동 3가지를 자세하고 구체적으로 추천해주세요.

학생 성격 특성:
- 활발한 성격: ${(() => {
    const pct = Math.round(((scores.extraversion || 3) - 1) / 4 * 100);
    return pct >= 76 ? '매우 사교적이고 활발함' : pct <= 25 ? '조용하고 신중함' : pct >= 56 ? '사교적이고 활발함' : pct <= 45 ? '다소 조용하고 신중함' : '적당히 활발함';
})()}
- 다정한 성격: ${(() => {
    const pct = Math.round(((scores.agreeableness || 3) - 1) / 4 * 100);
    return pct >= 76 ? '매우 협력적이고 배려심 많음' : pct <= 25 ? '독립적이고 경쟁적' : pct >= 56 ? '협력적이고 배려심 있음' : pct <= 45 ? '다소 독립적' : '균형잡힌 성향';
})()}
- 계획적인 성격: ${(() => {
    const pct = Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100);
    return pct >= 76 ? '매우 계획적이고 책임감 강함' : pct <= 25 ? '자유분방하고 융통성 있음' : pct >= 56 ? '계획적이고 책임감 있음' : pct <= 45 ? '다소 자유분방함' : '적당히 체계적';
})()}
- 감정이 풍부한 성격: ${(() => {
    const pct = Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100);
    return pct >= 76 ? '매우 차분하고 안정적' : pct <= 25 ? '감정 표현이 매우 풍부하고 민감함' : pct >= 56 ? '차분하고 안정적' : pct <= 45 ? '감정 표현이 풍부함' : '보통 수준의 감정 표현';
})()}
- 새로운 것을 좋아하는 성격: ${(() => {
    const pct = Math.round(((scores.openness || 3) - 1) / 4 * 100);
    return pct >= 76 ? '매우 창의적이고 새로운 것 좋아함' : pct <= 25 ? '전통적이고 안정적인 것 선호' : pct >= 56 ? '창의적이고 새로운 것 좋아함' : pct <= 45 ? '다소 전통적 성향' : '적당히 개방적';
})()}

다음 형식으로 자세하고 구체적으로 작성해주세요:

[제목1] 창의적 만들기/그리기 활동 제목 (매력적이고 구체적인 이름)
[설명1] ${currentUser.name || '학생'}에게 이 활동을 추천하는 이유는 [구체적인 성격 특성] 때문이에요. 
활동 방법: [준비물과 구체적인 단계별 방법을 4-5문장으로 자세히 설명]
기대 효과: [이 활동을 통해 얻을 수 있는 구체적인 장점 1-2문장]

[제목2] 신체활동/놀이 활동 제목 (매력적이고 구체적인 이름)
[설명2] ${currentUser.name || '학생'}에게 이 활동을 추천하는 이유는 [구체적인 성격 특성] 때문이에요.
활동 방법: [준비물과 구체적인 단계별 방법을 4-5문장으로 자세히 설명]
기대 효과: [이 활동을 통해 얻을 수 있는 구체적인 장점 1-2문장]

[제목3] 학습/탐구 활동 제목 (매력적이고 구체적인 이름)
[설명3] ${currentUser.name || '학생'}에게 이 활동을 추천하는 이유는 [구체적인 성격 특성] 때문이에요.
활동 방법: [준비물과 구체적인 단계별 방법을 4-5문장으로 자세히 설명]
기대 효과: [이 활동을 통해 얻을 수 있는 구체적인 장점 1-2문장]

작성 규칙:
1. [제목1], [설명1] 형식을 정확히 지켜주세요
2. 각 활동마다 추천 이유, 활동 방법, 기대 효과를 모두 포함
3. 활동 방법은 준비물부터 단계별 과정까지 구체적으로 설명
4. 점수나 숫자는 절대 언급하지 마세요
5. 이모지나 구조적 기호 없이 자연스러운 문장으로 작성
6. 초등학생과 부모가 함께 이해할 수 있는 친근한 언어 사용
7. 집이나 학교에서 쉽게 구할 수 있는 재료로 할 수 있는 활동
8. 각 활동의 설명은 총 6-8문장으로 충분히 자세하게 작성
9. 성격 특성과 활동의 연관성을 명확하게 설명
`;
        }

        const recommendations = await callGeminiWithRetry(prompt, {
            temperature: 0.7,
            maxOutputTokens: 1500  // 더 자세한 설명을 위해 토큰 증가
        });
        
        return cleanMarkdownSymbols(recommendations) || getFallbackRecommendations(currentLanguage);
        
    } catch (error) {
        console.error('추천 활동 생성 오류:', error);
        return getFallbackRecommendations(currentLanguage);
    }
}

/**
 * 추천 활동 fallback 텍스트 (다국어 지원)
 */
function getFallbackRecommendations(currentLanguage) {
    if (currentLanguage === 'en') {
        return `
🎨 Arts and Crafts: Express your thoughts through drawing or crafting activities.
🏃 Physical Play: Try sports or dance activities with friends.
📚 Fun Learning Methods: Read books on topics you're interested in and discuss them with friends.
`;
    } else if (currentLanguage === 'th') {
        return `
🎨 งานศิลปะและงานฝีมือ: แสดงความคิดของคุณผ่านกิจกรรมการวาดรูปหรือการทำงานฝีมือ
🏃 การเล่นทางกาย: ลองกิจกรรมกีฬาหรือการเต้นรำกับเพื่อนๆ
📚 วิธีการเรียนรู้ที่สนุก: อ่านหนังสือในหัวข้อที่คุณสนใจและพูดคุยกับเพื่อนๆ
`;
    } else {
        // 한국어 (기본값)
        return `
🎨 만들기와 그리기: 그림 그리기나 만들기를 통해 자신의 생각을 표현하는 활동이 좋아요.
🏃 몸을 움직이는 놀이: 친구들과 함께하는 운동이나 댄스 활동을 추천해요.
📚 재미있는 공부법: 관심 있는 주제의 책을 읽고 친구들과 토론하는 방법을 시도해보세요.
`;
    }
}

/**
 * AI 기반 친구 관계 조언 생성 (개별 답변 패턴 포함)
 */
async function generateAIFriendAdvice(scores, currentUser) {
    try {
        // 현재 언어 감지 (학생 설정 우선, 다음 I18n 시스템, 마지막 기본값)
        const savedLanguage = localStorage.getItem('studentLanguage');
        const currentLanguage = savedLanguage || window.I18n?.currentLanguage || 'ko';
        // 개별 답변 패턴 분석
        const answerPatterns = analyzeAnswerPatterns();
        
        let prompt;
        
        if (currentLanguage === 'en') {
            prompt = `
Please provide peer relationship improvement methods suitable for an elementary student's personality and response patterns.

Student Information:
- Name: ${currentUser.name || 'Student'}

Personality Scores (1-5 scale):
- Extraversion: ${(scores.extraversion || 3).toFixed(2)}
- Agreeableness: ${(scores.agreeableness || 3).toFixed(2)}
- Conscientiousness: ${(scores.conscientiousness || 3).toFixed(2)}
- Emotional Stability: ${(5 - (scores.neuroticism || 3)).toFixed(2)}
- Openness: ${(scores.openness || 3).toFixed(2)}

Individual Response Patterns:
${answerPatterns}

Writing Format:
💬 Talking with Friends: (conversation methods suitable for personality and response patterns)
🤝 Making Up After Arguments: (reconciliation methods suitable for personality and response patterns)
✨ Ways to Become Closer: (friendship building using personality traits)

Writing Rules:
1. Use appropriate words that elementary students can understand
2. Use polite and respectful language endings
3. Provide actionable content in 1-2 sentences for each item
4. Consider both scores and response patterns for personalized advice
`;
        } else if (currentLanguage === 'th') {
            prompt = `
กรุณาให้วิธีการปรับปรุงความสัมพันธ์กับเพื่อนที่เหมาะสมกับบุคลิกภาพและรูปแบบการตอบของนักเรียนประถม

ข้อมูลนักเรียน:
- ชื่อ: ${currentUser.name || 'นักเรียน'}

คะแนนบุคลิกภาพ (มาตราส่วน 1-5):
- การเป็นคนเปิดเผย: ${(scores.extraversion || 3).toFixed(2)}
- ความเป็นมิตร: ${(scores.agreeableness || 3).toFixed(2)}
- ความรับผิดชอบ: ${(scores.conscientiousness || 3).toFixed(2)}
- ความมั่นคงทางอารมณ์: ${(5 - (scores.neuroticism || 3)).toFixed(2)}
- ความเปิดกว้าง: ${(scores.openness || 3).toFixed(2)}

รูปแบบการตอบแต่ละคน:
${answerPatterns}

รูปแบบการเขียน:
💬 การพูดคุยกับเพื่อน: (วิธีการสนทนาที่เหมาะสมกับบุคลิกภาพและรูปแบบการตอบ)
🤝 การคืนดีหลังจากทะเลาะกัน: (วิธีการคืนดีที่เหมาะสมกับบุคลิกภาพและรูปแบบการตอบ)
✨ วิธีการสนิทกันมากขึ้น: (การสร้างมิตรภาพโดยใช้ลักษณะบุคลิกภาพ)

กฎการเขียน:
1. ใช้คำศัพท์ที่เหมาะสมที่นักเรียนประถมสามารถเข้าใจได้
2. ใช้ภาษาที่สุภาพและเคารพ
3. ให้เนื้อหาที่สามารถปฏิบัติได้ใน 1-2 ประโยคสำหรับแต่ละรายการ
4. พิจารณาทั้งคะแนนและรูปแบบการตอบเพื่อให้คำแนะนำเฉพาะบุคคล
`;
        } else {
            // Korean (default)
            prompt = `
초등학생이 성격과 답변 패턴에 맞는 또래 관계 개선 방법을 알려주세요.

학생 정보:
- 이름: ${currentUser.name || '학생'}

성격 점수 (1-5척도 및 백분율):
- 외향성: ${(scores.extraversion || 3).toFixed(2)} (${Math.round(((scores.extraversion || 3) - 1) / 4 * 100)}%)
- 친화성: ${(scores.agreeableness || 3).toFixed(2)} (${Math.round(((scores.agreeableness || 3) - 1) / 4 * 100)}%)
- 성실성: ${(scores.conscientiousness || 3).toFixed(2)} (${Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100)}%)
- 정서안정성: ${(5 - (scores.neuroticism || 3)).toFixed(2)} (${Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100)}%)
- 개방성: ${(scores.openness || 3).toFixed(2)} (${Math.round(((scores.openness || 3) - 1) / 4 * 100)}%)

⚠️ 점수 해석 가이드라인 ⚠️
- 0-25%: 매우 낮음 (해당 특성이 매우 약함)
- 26-45%: 낮음 (해당 특성이 약함)  
- 46-55%: 보통 (해당 특성이 평균적)
- 56-75%: 높음 (해당 특성이 강함)
- 76-100%: 매우 높음 (해당 특성이 매우 강함)

중요한 해석 예시:
- 외향성 30%: "내향적인 성격"에 맞는 조언 (외향성이 낮아 조용하고 신중함)
- 정서안정성 33%: "감정이 풍부한 성격"에 맞는 조언 (정서안정성이 낮아 감정 표현이 풍부함)
- 친화성 70%: "다정한 성격"에 맞는 조언 (친화성이 높아 따뜻하고 배려심이 많음)

개별 답변 패턴:
${answerPatterns}

작성 형식:
💬 친구와 대화하기: (성격과 답변 패턴에 맞는 대화 방법)
🤝 싸웠을 때 화해하기: (성격과 답변 패턴에 맞는 화해 방법)
✨ 더 친해지는 방법: (성격을 활용한 우정 만들기)

작성 규칙:
1. 초등학생이 이해할 수 있는 적절한 단어 사용
2. "~요.", "~해요." 등의 정중한 존댓말 어미 사용 (성격기반 맞춤 추천활동과 동일한 문체)
3. 각 항목마다 1-2문장으로 실천 가능한 내용 제시
4. 점수에 따라 정확한 특성 해석 (낮은 점수는 반대 특성으로 해석)
5. 마크다운 기호(#, *, -, 등) 사용 금지
6. 친근하면서도 정중한 문체로 작성
7. 학생의 실제 이름을 사용하여 개인적인 조언 제공
8. 답변 패턴의 특성을 반영한 구체적 방법 제시

분석 포인트:
- 극단값 선호 학생: 명확하고 직접적인 소통 방식 추천
- 중간값 선호 학생: 신중하고 점진적인 관계 형성 방법 추천
- 일관성 높은 영역: 해당 강점을 활용한 관계 형성법 추천
- 다양성 높은 영역: 상황에 맞는 유연한 대응법 추천
`;
        }

        const advice = await callGeminiWithRetry(prompt, {
            temperature: 0.8,
            maxOutputTokens: 600  // 더 많은 내용을 위해 토큰 증가
        });
        
        return cleanMarkdownSymbols(advice) || `
💬 친구와 대화하기: 친구의 이야기를 잘 들어주고 공감하는 태도가 중요해요.
🤝 싸웠을 때 화해하기: 의견이 다를 때는 차분한 대화를 통해 해결하는 것이 좋아요.
✨ 더 친해지는 방법: 친구의 좋은 점을 인정하고 함께 즐거운 경험을 공유해보세요.
`;
        
    } catch (error) {
        console.error('친구 관계 조언 생성 오류:', error);
        return window.t ? window.t('personality.fallbacks.friendAdvice') : '또래와의 원만한 관계 형성을 위해 상호 이해와 배려가 필요해요.';
    }
}



/**
 * 간단한 AI 응답 파싱 (자연스러운 텍스트)
 */
function parsePersonalityRecommendation(text) {
    const activities = [];
    const sections = text.split('[제목');

    for (let i = 1; i < Math.min(sections.length, 4); i++) {
        const section = sections[i];
        const titleMatch = section.match(/^(\d+)\]\s*(.+)/);
        const descMatch = section.match(/\[설명\d+\]\s*([^[]+)/);

        if (titleMatch && descMatch) {
            let title = titleMatch[2].trim();
            let description = descMatch[1].trim();
            
            // 줄바꿈을 <br>로 변환하고 깔끔하게 정리
            description = description
                .replace(/[^\S\r\n]+/g, ' ')
                .trim();
            
            activities.push({
                title: title,
                description: description
            });
        }
    }

    return activities.length > 0 ? activities : [];
}

/**
 * 모든 이모지와 기호를 제거하는 함수
 */
function removeAllEmojis(text) {
    if (!text) return '';
    
    return text
        // 모든 이모지 제거 (유니코드 범위 사용)
        .replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
        // 특수 기호들 제거 (💬, 🤝, ✨ 등)
        .replace(/[💬🤝✨🎯🌟🔧⚡🎭🎪🎈🎮🎵🎸🎹🎺🎤🎧🎼💜🧡💝]/g, '')
        // 추가 이모지 범위 제거
        .replace(/[\u{1F900}-\u{1F9FF}]|[\u{1FA70}-\u{1FAFF}]/gu, '')
        // 🆕 삼각형 기호들 제거 (▷, ►, ▶, ◀, ◁, ▲, ▼, ◆, ◇ 등)
        .replace(/[▷►▶◀◁▲▼◆◇]/g, '')
        // 🆕 기타 특수 기호들 제거 (●, ○, ■, □, ★, ☆ 등)
        .replace(/[●○■□★☆]/g, '')
        // 🆕 화살표 기호들 제거 (→, ←, ↑, ↓, ⇒, ⇐ 등)
        .replace(/[→←↑↓⇒⇐⇑⇓]/g, '')
        // 콜론(:) 앞의 공백 정리
        .replace(/\s+:/g, ':')
        // 텍스트 시작 부분의 공백 제거
        .replace(/^\s+/gm, '')
        .trim();
}

/**
 * AI 분석 결과 텍스트 형식화 - 이모지와 기호 제거
 */
function formatAIAnalysisText(text) {
    if (!text) return '';
    
    // 먼저 이모지 제거
    let formattedText = removeAllEmojis(text);
    
    // 🆕 HTML 태그들도 제거하여 순수 텍스트로 만들기
    formattedText = formattedText
        // HTML 태그 제거 (특히 li, ul, ol 태그)
        .replace(/<\/?[^>]+(>|$)/g, '')
        // 🎨 특정 주제별로 이모지 추가
        .replace(/(친구와 대화하기|친구와의 대화|대화하기|소통하기):/g, '💬 <strong>$1:</strong>')
        .replace(/(싸웠을 때 화해하기|화해하기|갈등 해결|화해 방법):/g, '🤝 <strong>$1:</strong>')
        .replace(/(더 친해지는 방법|친해지기|친밀감 형성|관계 발전):/g, '✨ <strong>$1:</strong>')
        // 일반 제목 부분을 굵게 처리 (이모지가 없는 경우)
        .replace(/([가-힣a-zA-Z0-9\s]+):/g, '<strong>$1:</strong>')
        // 콜론 뒤에 줄바꿈 추가
        .replace(/<\/strong>(?!\s*<br>)/g, '</strong><br>')
        // 일반 줄바꿈을 HTML 줄바꿈으로 변환
        .replace(/\n/g, '<br>')
        // 연속된 <br> 태그 정리
        .replace(/<br>\s*<br>/g, '<br>')
        // 빈 줄 제거
        .replace(/^\s*<br>\s*/g, '')
        .replace(/\s*<br>\s*$/g, '');
    
    // 🆕 결과를 div로 감싸되 클래스 추가하여 CSS에서 확실히 제어
    return `<div class="clean-text-content">${formattedText}</div>`;
}

/**
 * 활동 내용을 학생이 읽기 쉬운 구조화된 형태로 포맷팅
 */
function formatActivityContent(description) {
    if (!description) return '<p class="activity-summary">재미있는 활동을 통해 성장해보세요!</p>';
    
    // 긴 텍스트를 문장 단위로 나누기
    const sentences = description.split(/[.!?]/).filter(s => s.trim().length > 10);
    
    if (sentences.length <= 1) {
        // 짧은 내용은 그대로 표시
        return `<p class="activity-summary">${description}</p>`;
    }
    
    // 첫 번째 문장은 요약으로, 나머지는 포인트로
    const summary = sentences[0].trim() + '.';
    const points = sentences.slice(1, 4).map(s => s.trim()).filter(s => s.length > 5);
    
    let html = `<p class="activity-summary">${summary}</p>`;
    
    if (points.length > 0) {
        html += '<div class="activity-points">';
        points.forEach((point, index) => {
            const emoji = ['✨', '🎯', '💡'][index] || '📌';
            html += `<div class="activity-point">
                <span class="point-icon">${emoji}</span>
                <span class="point-text">${point}${point.endsWith('.') ? '' : '.'}</span>
            </div>`;
        });
        html += '</div>';
    }
    
    return html;
}

/**
 * 추천 활동을 3열 카드 형태로 포맷팅 (교사 대시보드 스타일 적용)
 */
function formatRecommendationCards(text) {
    if (!text) return '';
    
    // 다국어 지원 카테고리
    const getCategories = () => {
        if (window.t) {
            return [
                { icon: '🎨', category: window.t('personality.recommendations.categories.creative'), theme: 'creative' },
                { icon: '🏃', category: window.t('personality.recommendations.categories.physical'), theme: 'emotion' },
                { icon: '📚', category: window.t('personality.recommendations.categories.learning'), theme: 'communication' }
            ];
        }
        return [
            { icon: '🎨', category: '예술\n활동', theme: 'creative' },
            { icon: '🏃', category: '신체\n활동', theme: 'emotion' },
            { icon: '📚', category: '재미있는\n공부법', theme: 'communication' }
        ];
    };
    
    const categories = getCategories();
    
    // 교사 대시보드와 동일한 파싱 방식 사용
    const activities = parsePersonalityRecommendation(text);
    
    // 파싱된 활동이 3개 미만인 경우 기본 활동으로 채움 (다국어 지원)
    const getDefaultTitles = () => {
        if (window.t) {
            return [
                window.t('personality.recommendations.defaultTitles.creative'),
                window.t('personality.recommendations.defaultTitles.physical'),
                window.t('personality.recommendations.defaultTitles.learning')
            ];
        }
        return ['나만의 창의 만들기', '재미있는 몸놀이', '맞춤형 학습법'];
    };
    
    const getDefaultDescriptions = () => {
        if (window.t) {
            return [
                window.t('personality.recommendations.defaultDescriptions.creative'),
                window.t('personality.recommendations.defaultDescriptions.physical'),
                window.t('personality.recommendations.defaultDescriptions.learning')
            ];
        }
        return [
            '색칠하기, 만들기, 그리기 등 창의적인 활동을 통해 상상력을 키워보세요.',
            '춤추기, 게임하기, 운동하기 등 몸을 움직이는 재미있는 놀이를 해보세요.',
            '퀴즈, 독서, 실험 등 재미있는 방법으로 새로운 것을 배워보세요.'
        ];
    };
    
    const defaultTitles = getDefaultTitles();
    const defaultDescriptions = getDefaultDescriptions();
    
    while (activities.length < 3) {
        const index = activities.length;
        activities.push({
            title: defaultTitles[index],
            description: defaultDescriptions[index]
        });
    }
    
    // 각 활동에 카테고리 정보 추가하여 카드 HTML 생성
    return activities.slice(0, 3).map((activity, index) => `
        <div class="personality-activity-card theme-${categories[index].theme}">
            <div class="personality-card-header no-border-header" style="border: none !important; padding: 12px 18px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; box-shadow: none !important; min-height: 40px;">
                <h4 class="activity-title-with-icon" style="margin: 0 !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, 'Noto Sans KR', sans-serif !important; color: #2c3e50 !important; letter-spacing: -0.3px !important; font-size: 1.1rem !important; line-height: 1.3 !important; font-weight: 600 !important; flex: 1 !important; display: flex !important; align-items: center !important;"><span style="font-size: 1.4rem; margin-right: 8px;">${categories[index].icon}</span>${activity.title}</h4>
                <span class="activity-category">${categories[index].category}</span>
            </div>
            <div class="card-body">
                <div class="activity-content">
                    ${formatActivityContent(activity.description)}
                </div>
            </div>
        </div>
    `).join('');
}


/**
 * 점수 기반 성격 설명 (간단한 설명)
 */
function getPersonalityDescription(trait, score) {
    switch(trait) {
        case 'extraversion':
            if (score >= 4.0) return '활발하고 사교적이며 에너지가 넘쳐요';
            else if (score >= 3.5) return '친구들과 함께 있을 때 행복해요';
            else if (score >= 3.0) return '혼자 시간과 친구 시간을 적절히 좋아해요';
            else if (score >= 2.5) return '조용하고 신중한 편이에요';
            else return '혼자만의 시간을 소중히 여겨요';
            
        case 'agreeableness':
            if (score >= 4.0) return '다른 사람을 정말 잘 도와주고 배려해요';
            else if (score >= 3.5) return '다른 사람을 잘 도와주고 배려해요';
            else if (score >= 3.0) return '친구들과 협력하며 지내요';
            else if (score >= 2.5) return '공정하고 객관적으로 생각해요';
            else return '자신의 의견을 분명하게 표현해요';
            
        case 'conscientiousness':
            if (score >= 4.0) return '매우 계획적이고 책임감이 강해요';
            else if (score >= 3.5) return '계획적이고 책임감이 강해요';
            else if (score >= 3.0) return '때로는 계획적이고 때로는 자유로워요';
            else if (score >= 2.5) return '유연하고 자유로운 방식을 좋아해요';
            else return '즉흥적이고 창의적인 방식을 선호해요';
            
        case 'neuroticism':
            if (score >= 4.0) return '감정 기복이 있고 스트레스에 민감해요';
            else if (score >= 3.5) return '감정이 풍부하고 섬세해요';
            else if (score >= 3.0) return '감정적으로 보통 수준이에요';
            else if (score >= 2.5) return '대체로 차분하고 안정적이에요';
            else return '매우 차분하고 안정적이에요';
            
        case 'openness':
            if (score >= 4.0) return '새로운 경험을 정말 좋아해요';
            else if (score >= 3.5) return '새로운 경험을 좋아해요';
            else if (score >= 3.0) return '새로운 것과 익숙한 것을 적절히 좋아해요';
            else if (score >= 2.5) return '익숙한 것이 편안해요';
            else return '전통적이고 안정적인 것을 선호해요';
            
        default:
            return '특별한 성격을 가지고 있어요';
    }
}

/**
 * 점수 기반 상세 성격 설명
 */
function getDetailedPersonalityDescription(trait, score) {
    switch(trait) {
        case 'extraversion':
            if (score >= 4.0) return '매우 활발하고 사교적인 성격으로 새로운 사람들과 만나는 것을 자연스럽게 즐긴다. 그룹 활동에서 리더십을 발휘하며 다른 사람들의 참여를 이끌어내는 능력이 뛰어나다. 에너지가 넘치고 표현력이 풍부하여 주변 사람들에게 긍정적인 영향을 주며, 발표나 토론 같은 활동에서 자신감을 보인다. 사람들과 함께 있을 때 더 많은 아이디어를 얻고 동기부여를 받는다. 다만 때로는 혼자만의 시간도 필요하다는 것을 배워가는 것이 중요하다.';
            else if (score >= 3.5) return '사람들과 어울리는 것을 좋아하고 새로운 친구를 사귀는데 어려움이 없는 활발한 성격이다. 팀 프로젝트나 그룹 활동에서 적극적으로 참여하며 다른 사람들과의 협력을 통해 더 좋은 결과를 만들어낸다. 자신의 생각과 감정을 표현하는 것을 주저하지 않으며, 학급에서 발표할 때도 자신감을 보인다. 친구들과 함께 놀 때 더 즐거워하고, 새로운 활동이나 게임을 제안하는 것을 좋아한다.';
            else if (score >= 3.0) return '사교적인 면과 내향적인 면이 적절히 균형을 이루고 있어 상황에 따라 다르게 행동할 수 있는 유연성을 가지고 있다. 친구들과 함께 있을 때는 활발하게 참여하지만, 혼자만의 시간도 필요로 하며 이 시간을 통해 생각을 정리한다. 새로운 환경에 잘 적응하며, 다양한 성격의 친구들과 어울릴 수 있는 능력이 있다. 때로는 리더 역할을 하기도 하고, 때로는 다른 사람을 지지하는 역할을 하기도 한다.';
            else if (score >= 2.5) return '조용하고 신중한 성격으로 깊이 있게 생각하는 것을 좋아한다. 많은 사람보다는 소수의 친구와 깊고 의미 있는 관계를 맺는 것을 선호한다. 혼자만의 시간을 통해 에너지를 충전하고 자신의 생각을 정리하는 능력이 뛰어나다. 신중하게 판단하고 차분하게 행동하며, 급하게 결정하기보다는 충분히 고민한 후 행동한다. 집중력이 좋아 혼자서 하는 활동에서 뛰어난 성과를 보이는 경우가 많다.';
            else return '매우 조용하고 내성적인 성격으로 혼자만의 시간을 매우 소중히 여긴다. 깊이 있는 사고를 통해 문제를 해결하는 능력이 뛰어나며, 내면의 세계가 풍부하다. 소수의 믿을 만한 사람들과 깊은 관계를 유지하며, 이러한 관계를 매우 소중히 생각한다. 관찰력이 뛰어나고 신중하게 행동하며, 자신만의 속도로 성장해나간다. 창의적인 활동이나 독서, 예술 등에서 특별한 재능을 보일 가능성이 높다.';
            
        case 'agreeableness':
            if (score >= 4.0) return '매우 친절하고 배려심이 깊어 다른 사람의 입장을 자연스럽게 이해하고 도우려고 노력한다. 친구가 어려움에 있을 때 진심으로 걱정하고 도움을 주려고 하며, 갈등 상황에서는 중재 역할을 잘 수행한다. 팀워크를 매우 중시하며 모든 사람이 편안함을 느낄 수 있도록 배려한다. 다른 사람의 감정을 민감하게 파악하는 능력이 뛰어나고, 상대방이 기분 나쁘지 않도록 항상 신경 쓴다. 친구들에게 신뢰받는 조언자 역할을 하는 경우가 많다.';
            else if (score >= 3.5) return '타인을 배려하고 도우려는 마음이 강하여 친구들이 편안함을 느낄 수 있도록 노력한다. 갈등이나 문제가 생겼을 때 화해를 이끌어내는 능력이 있으며, 친구들의 고민을 진심으로 들어주고 공감한다. 협력적인 성격으로 함께 일할 때 분위기를 좋게 만들며, 다른 사람의 의견을 존중하고 받아들이려고 한다. 공감 능력이 뛰어나 좋은 친구가 되며, 주변 사람들로부터 믿음직하다는 평가를 받는다.';
            else if (score >= 3.0) return '다른 사람과 적절히 협력하면서도 자신의 의견을 명확히 표현할 줄 아는 균형잡힌 성격이다. 상황에 따라 배려심을 보이기도 하고 필요할 때는 단호하게 행동하기도 한다. 친구들과의 관계에서 너무 일방적이지 않으며, 자신의 권리와 다른 사람의 권리를 모두 고려한다. 공정한 판단을 하려고 노력하며, 다양한 의견을 듣고 종합적으로 생각하는 능력이 있다.';
            else if (score >= 2.5) return '객관적이고 논리적으로 판단하는 능력이 뛰어나며 감정보다는 사실에 기반해서 결정을 내린다. 공정성을 매우 중시하여 편견 없이 상황을 바라보려고 하며, 자신의 의견을 분명하고 논리적으로 표현한다. 비판적 사고력이 있어 문제의 핵심을 파악하고 해결책을 찾는데 도움이 된다. 타인의 감정에 휘둘리지 않고 원칙에 따라 행동하며, 때로는 어려운 결정도 내릴 수 있는 용기가 있다.';
            else return '매우 독립적이고 자신의 의견과 신념을 확고히 가지고 있다. 경쟁적인 상황에서 강점을 발휘하며, 목표 달성을 위해 단호하고 결단력 있게 행동한다. 자신의 이익과 목표를 분명히 알고 있으며, 이를 달성하기 위해 적극적으로 노력한다. 리더십이 있고 다른 사람을 이끌어가는 능력이 있지만, 때로는 다른 사람의 의견도 듣고 타협하는 것이 더 좋은 결과를 가져올 수 있다는 것을 배워가는 것이 중요하다.';
            
        case 'conscientiousness':
            if (score >= 4.0) return '매우 체계적이고 계획적인 성격으로 목표를 명확히 세우고 단계별로 실행해나가는 능력이 뛰어나다. 숙제나 과제를 미루지 않고 꾸준히 노력하여 좋은 결과를 얻는 경우가 많다. 약속과 규칙을 매우 중요하게 생각하며 철저히 지키려고 한다. 자기관리 능력이 뛰어나 시간을 효율적으로 사용하고, 물건 정리도 잘한다. 친구들에게 믿음직하다는 평가를 받으며, 맡은 일에 대한 책임감이 매우 강하다.';
            else if (score >= 3.5) return '체계적이고 계획적으로 일을 처리하는 것을 선호하며, 목표를 세우고 그것을 달성하기 위해 꾸준히 노력한다. 약속을 지키는 것을 중요하게 생각하고 다른 사람과의 신뢰를 소중히 여긴다. 맡은 일에 대한 책임감이 강하여 끝까지 해내려고 노력한다. 계획 없이 행동하기보다는 미리 생각하고 준비하는 것을 좋아하며, 이러한 습관 덕분에 좋은 성과를 내는 경우가 많다.';
            else if (score >= 3.0) return '계획적인 면과 즉흥적인 면이 적절히 조화를 이루고 있어 상황에 따라 유연하게 대응할 수 있다. 중요한 일은 계획을 세워서 체계적으로 접근하지만, 때로는 즉석에서 결정을 내리기도 한다. 규칙을 지키는 것도 중요하지만 상황에 따라서는 융통성을 발휘할 줄도 안다. 적응력이 좋아서 다양한 환경에서 자신만의 방식을 찾아간다.';
            else if (score >= 2.5) return '창의적이고 유연한 사고를 가지고 있어 정해진 틀보다는 자유로운 방식으로 문제를 해결하는 것을 선호한다. 즉흥적인 상황에 잘 적응하며 새로운 아이디어를 빠르게 떠올린다. 너무 세세한 계획보다는 큰 틀에서 생각하고 상황에 따라 융통성 있게 행동한다. 고정된 방식보다는 다양한 방법을 시도해보는 것을 좋아하며, 이를 통해 독특하고 참신한 결과를 만들어내기도 한다.';
            else return '매우 유연하고 자유로운 성격으로 창의적인 아이디어가 풍부하다. 정해진 규칙이나 계획보다는 그 순간의 영감을 따라 행동하는 것을 좋아하며, 즉흥적인 상황을 즐긴다. 틀에 박힌 방식보다는 항상 새로운 방법을 찾으려고 하며, 이러한 특성 덕분에 남들이 생각하지 못한 독창적인 아이디어를 내는 경우가 많다. 자유로운 환경에서 더욱 빛을 발하며, 변화와 다양성을 추구한다.';
            
        case 'neuroticism':
            if (score >= 4.0) return '감정이 풍부하고 민감한 성격으로 다양한 상황에서 깊이 있게 느끼고 반응한다. 스트레스나 어려운 상황에서 다른 사람보다 더 강하게 반응할 수 있지만, 이는 감정이 풍부하다는 것을 의미하기도 한다. 예술적 감성이 뛰어나고 창의적 표현력이 좋아서 그림, 음악, 글쓰기 등에서 특별한 재능을 보일 수 있다. 다른 사람의 감정도 잘 이해하고 공감하는 능력이 있어서 좋은 친구가 될 수 있다. 감정 조절 방법을 배우고 연습하면 더욱 안정감을 느낄 수 있다.';
            else if (score >= 3.5) return '감정이 풍부하고 섬세한 마음을 가지고 있어 다른 사람의 기분이나 상황을 잘 파악한다. 친구가 슬프거나 기쁠 때 함께 느끼고 공감하는 능력이 뛰어나며, 이런 특성 때문에 주변 사람들이 마음을 털어놓기 좋아한다. 예술적 감성이 있어 아름다운 것에 대한 감각이 뛰어나고, 창의적인 활동에서 좋은 결과를 낸다. 때로는 걱정이 많을 수 있지만, 이는 신중하고 배려심이 깊다는 증거이기도 하다.';
            else if (score >= 3.0) return '감정적으로 보통 수준의 안정성을 보이며 대부분의 상황에서 차분하게 대응한다. 스트레스를 받을 때도 있지만 대체로 잘 관리하며, 필요할 때는 감정을 표현하고 필요할 때는 침착함을 유지한다. 친구들과의 관계에서도 감정적으로 치우치지 않고 균형을 잘 맞추며, 상황에 따라 적절하게 반응한다. 전반적으로 안정된 정서 상태를 유지하면서도 필요한 순간에는 진정성 있는 감정을 보여준다.';
            else if (score >= 2.5) return '대체로 감정적으로 안정되어 있고 스트레스나 어려운 상황을 잘 관리하는 능력이 있다. 차분하고 침착한 성격으로 급한 상황에서도 당황하지 않고 냉정하게 판단한다. 감정에 휘둘리기보다는 논리적으로 생각하고 행동하며, 다른 사람들에게 안정감을 주는 역할을 한다. 정신적으로 강하고 회복력이 좋아서 실패나 좌절을 겪어도 빠르게 다시 일어선다. 어려운 상황에서 친구들을 도와주고 지지해주는 역할을 잘한다.';
            else return '매우 안정적이고 차분한 성격으로 거의 모든 상황에서 흔들리지 않는 마음의 평정을 유지한다. 스트레스가 많은 상황에서도 냉정하게 판단하고 합리적으로 행동하며, 감정 조절 능력이 매우 뛰어나다. 다른 사람들이 당황하거나 불안해할 때 침착함을 유지하며 상황을 정리하고 해결책을 찾는 역할을 한다. 위기 상황에서 리더 역할을 할 수 있는 능력이 있으며, 주변 사람들에게 큰 안정감과 신뢰감을 준다.';
            
        case 'openness':
            if (score >= 4.0) return '매우 창의적이고 호기심이 넘치는 성격으로 새로운 아이디어와 경험을 적극적으로 추구한다. 상상력이 풍부하여 다른 사람들이 생각하지 못한 독특하고 참신한 아이디어를 자주 떠올린다. 예술, 음악, 문학 등에 대한 감성이 뛰어나고 혁신적인 사고를 한다. 기존의 방식에 만족하지 않고 항상 더 나은 방법이나 새로운 가능성을 탐구한다. 다양한 분야에 관심이 많아 폭넓은 지식을 쌓아가며, 변화와 도전을 즐긴다.';
            else if (score >= 3.5) return '새로운 경험과 도전을 즐기며 호기심이 많아 다양한 것들에 관심을 보인다. 창의적이고 상상력이 풍부하여 독창적인 아이디어를 잘 만들어내며, 문제를 해결할 때도 참신한 방법을 찾으려고 한다. 예술적 활동이나 새로운 취미에 관심이 많고, 배우는 것을 즐긴다. 기존의 방식도 존중하지만 더 나은 방법이 있다면 시도해보려는 마음가짐을 가지고 있다. 변화에 잘 적응하고 새로운 환경에서도 흥미를 찾는다.';
            else if (score >= 3.0) return '새로운 것에 대한 관심과 안정성을 적절히 조화시키는 균형잡힌 사고를 가지고 있다. 때로는 새로운 경험을 추구하고 참신한 아이디어에 흥미를 보이지만, 때로는 검증된 방식이나 익숙한 방법을 선호하기도 한다. 상황에 따라 창의적으로 접근하기도 하고 전통적인 방식을 따르기도 하며, 이러한 유연성 덕분에 다양한 환경에서 적응을 잘한다. 새로움과 안정성 사이에서 적절한 균형을 찾아간다.';
            else if (score >= 2.5) return '안정적이고 신뢰할 수 있는 환경을 선호하며 검증된 방식을 따르는 것을 좋아한다. 전통적인 방법을 존중하고 체계적으로 학습하며, 급진적인 변화보다는 점진적인 발전을 선호한다. 실용적이고 현실적인 사고를 가지고 있어 확실하고 안전한 결과를 추구한다. 새로운 것보다는 이미 잘 알고 있는 것을 깊이 있게 파고드는 것을 좋아하며, 이를 통해 전문성을 기를 수 있다. 안정감을 주는 환경에서 더욱 능력을 발휘한다.';
            else return '매우 전통적이고 보수적인 성향을 가지고 있어 검증되고 확실한 방법을 선호한다. 안정성을 가장 중시하며 급작스러운 변화보다는 천천히 신중하게 접근하는 것을 좋아한다. 현실적이고 실용적인 사고를 통해 확실한 결과를 추구하며, 위험보다는 안전을 택한다. 기존의 규칙과 방식을 존중하고 따르며, 이를 통해 신뢰할 수 있는 성과를 만들어낸다. 변화보다는 안정을 추구하지만, 이는 신중하고 책임감 있는 태도를 의미하기도 한다.';
            
        default:
            return '독특하고 특별한 성격적 특성을 가지고 있습니다.';
    }
}

/**
 * 성격 특성별 강점 설명
 */
function getStrengthDescription(trait) {
    const strengths = {
        extraversion: '사람들과 쉽게 어울리고, 활발한 에너지로 분위기를 밝게 만들어요',
        agreeableness: '다른 사람을 배려하고 도우며, 갈등 상황에서 화해를 이끌어내요',
        conscientiousness: '계획을 세워 꾸준히 실행하고, 맡은 일에 책임감을 가져요',
        neuroticism: '감정이 풍부하고 섬세하여 다른 사람의 마음을 잘 이해해요',
        openness: '새로운 아이디어에 관심이 많고 창의적인 발상을 잘 해요'
    };
    return strengths[trait] || '특별한 강점을 가지고 있어요';
}

/**
 * 성격 특성별 성장 포인트 설명
 */
function getGrowthDescription(trait) {
    const growth = {
        extraversion: '때로는 혼자만의 시간을 가지며 깊이 생각해보는 것도 도움이 될 거예요',
        agreeableness: '자신의 의견도 당당하게 표현하는 연습을 해보세요',
        conscientiousness: '때로는 완벽하지 않아도 괜찮다는 마음으로 여유를 가져보세요',
        neuroticism: '감정을 조절하는 방법을 배우면 더욱 안정감을 느낄 수 있어요',
        openness: '새로운 경험과 함께 기본기도 탄탄히 다져보세요'
    };
    return growth[trait] || '균형잡힌 성장을 위해 노력해보세요';
}

/**
 * 성격 특성별 활동 추천
 */
function getActivityRecommendation(trait) {
    const activities = {
        extraversion: '팀 활동, 발표, 친구들과 함께하는 게임이나 운동을 추천합니다. 학급 임원 활동이나 동아리 참여를 통해 리더십을 기를 수 있습니다.',
        agreeableness: '봉사활동, 갈등 해결 역할, 친구 상담하기 등이 적합합니다. 또래 조정자 역할이나 멘토링 활동을 통해 타인을 돕는 능력을 발휘할 수 있습니다.',
        conscientiousness: '계획 세우기, 목표 달성 프로젝트, 학습 계획표 만들기를 권장합니다. 프로젝트 관리나 체계적인 연구 활동이 성장에 도움이 됩니다.',
        neuroticism: '감정 일기 쓰기, 명상이나 요가, 예술 활동으로 감정 표현하기를 추천합니다. 창의적 표현 활동이나 상담 관련 프로그램 참여가 도움이 됩니다.',
        openness: '새로운 취미 도전, 창작 활동, 다양한 분야 독서를 권장합니다. 실험이나 탐구 활동, 창의적 프로젝트 참여가 적합합니다.'
    };
    return activities[trait] || '개인의 특성에 맞는 다양한 활동을 탐색해보세요.';
}

/**
 * 사회성 발달 조언
 */
function getSocialDevelopmentTip(trait) {
    const tips = {
        extraversion: '다양한 친구들과 어울리는 것이 자연스럽지만, 때로는 깊이 있는 대화를 통해 진정한 우정을 쌓아보세요. 경청하는 능력을 기르면 더 좋은 친구가 될 수 있습니다.',
        agreeableness: '타인을 배려하는 마음이 훌륭하지만, 자신의 의견도 당당하게 표현하는 연습을 해보세요. 균형잡힌 관계를 위해서는 때로는 거절할 줄도 알아야 합니다.',
        conscientiousness: '약속을 잘 지키고 신뢰받는 친구가 되지만, 때로는 완벽하지 않아도 괜찮다는 마음으로 친구들과 자유롭게 어울려보세요.',
        neuroticism: '섬세한 감정으로 친구들의 마음을 잘 이해하지만, 자신의 감정도 솔직하게 표현하는 연습을 해보세요. 감정을 공유하면 더 깊은 관계를 만들 수 있습니다.',
        openness: '새로운 친구들과 다양한 활동을 즐기는 것이 좋지만, 기존 친구들과의 관계도 꾸준히 유지하는 것이 중요합니다.'
    };
    return tips[trait] || (window.t ? window.t('personality.fallbacks.traitTip') : '자신의 특성을 이해하고 다른 사람과 조화롭게 어울리는 방법을 찾아보세요.');
}

/**
 * 학습 방법 제안
 */
function getStudyMethodTip(trait) {
    const tips = {
        extraversion: '그룹 스터디나 토론 학습이 효과적입니다. 친구들과 함께 공부하고 서로 가르쳐주면서 학습 효과를 높일 수 있습니다. 발표나 설명하기를 통해 기억력을 강화하세요.',
        agreeableness: '협력 학습이나 페어 학습이 적합합니다. 친구들과 함께 문제를 해결하고 서로 도우면서 학습하면 더 즐겁게 공부할 수 있습니다.',
        conscientiousness: '체계적인 계획을 세워 단계별로 학습하는 것이 좋습니다. 학습 목표를 명확히 하고 꾸준히 실행하면 좋은 성과를 얻을 수 있습니다.',
        neuroticism: '자신만의 안정적인 학습 환경을 만드는 것이 중요합니다. 감정 상태를 체크하며 컨디션에 맞는 학습 방법을 선택하세요.',
        openness: '다양한 학습 방법을 시도해보고 자신에게 맞는 방식을 찾는 것이 좋습니다. 창의적인 학습 도구나 새로운 기술을 활용해보세요.'
    };
    return tips[trait] || '자신의 성격에 맞는 최적의 학습 방법을 찾아 꾸준히 실천해보세요.';
}

/**
 * 점수별 상세 분석
 */
function getScoreAnalysis(trait, score) {
    switch(trait) {
        case 'extraversion':
            if (score >= 3.5) return '활발하고 사교적인 면이 두드러지며, 친구들과 어울리는 것을 좋아합니다.';
            else if (score >= 3.0) return '사교적인 면과 내향적인 면이 균형잡혀 있어 상황에 따라 적절히 행동합니다.';
            else return '조용하고 신중한 성격으로, 깊이 있는 사고를 선호합니다.';
            
        case 'agreeableness':
            if (score >= 3.5) return '타인을 배려하고 협력하는 마음이 강하며, 갈등 상황에서 화해를 이끌어냅니다.';
            else if (score >= 3.0) return '협력과 자기 주장이 적절히 균형을 이루어 상황에 맞게 행동합니다.';
            else return '객관적이고 공정한 판단을 하며, 자신의 의견을 분명하게 표현합니다.';
            
        case 'conscientiousness':
            if (score >= 3.5) return '계획적이고 체계적으로 일을 처리하며, 책임감이 강합니다.';
            else if (score >= 3.0) return '계획성과 유연성이 적절히 조화를 이루어 상황에 맞게 대응합니다.';
            else return '유연하고 창의적인 사고를 가지며, 즉흥적인 상황에 잘 적응합니다.';
            
        case 'neuroticism':
            if (score >= 3.5) return '감정 기복이 다소 있고 스트레스에 민감하게 반응할 수 있습니다.';
            else if (score >= 3.0) return '감정적으로 보통 수준의 안정성을 보이며, 대부분 상황에서 차분하게 대응합니다.';
            else return '감정적으로 매우 안정되어 있고 스트레스를 잘 관리합니다.';
            
        case 'openness':
            if (score >= 3.5) return '새로운 경험과 도전을 즐기며, 창의적이고 호기심이 많습니다.';
            else if (score >= 3.0) return '새로운 것에 대한 관심과 안정성을 적절히 조화시킵니다.';
            else return '안정적이고 전통적인 방식을 선호하며, 실용적인 사고를 가지고 있습니다.';
            
        default:
            return '특별한 성격적 특성을 보입니다.';
    }
}

/**
 * 학생용 Big Five 리포트 HTML 생성
 */
function buildStudentBigFiveReportHTML(scores, analysis, options = {}) {
    const mode = options.mode || 'live';
    const aiResults = options.aiResults;
    const useHardcodedFallback = options.useHardcodedFallback;
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const reportDateStr = new Date().toLocaleDateString('ko-KR');
    const gradeClassStr = `${(currentUser.grade || currentUser.studentGrade || '')}학년 ${(currentUser.class || currentUser.studentClass || '')}반`;
    
    // 점수 백분율 변환
    const percent = {
        extraversion: Math.round(((scores.extraversion || 3) - 1) / 4 * 100),
        agreeableness: Math.round(((scores.agreeableness || 3) - 1) / 4 * 100),
        conscientiousness: Math.round(((scores.conscientiousness || 3) - 1) / 4 * 100),
        emotionalStability: Math.round(((5 - (scores.neuroticism || 3)) - 0) / 4 * 100),
        openness: Math.round(((scores.openness || 3) - 1) / 4 * 100)
    };
    
    // 성격 특성 카드 데이터 - AI 우선, 폴백으로 하드코딩 사용
    const getTraitDescription = (trait) => {
        if (aiResults && aiResults.traitDescriptions && aiResults.traitDescriptions[trait]) {
            return cleanMarkdownSymbols(aiResults.traitDescriptions[trait]);
        }
        // 다국어 지원 설명 사용
        return window.t ? window.t(`personality.traitDescriptions.${trait}`) : getDetailedPersonalityDescription(trait, scores[trait] || 3);
    };
    
    const personalityTraits = [
        {
            emoji: scores.extraversion >= 3.5 ? '🎉' : '🤔',
            title: window.t ? window.t('personality.traits.extraversion') : '활발한 성격',
            description: getPersonalityDescription('extraversion', scores.extraversion),
            detailedDescription: getTraitDescription('extraversion'),
            score: percent.extraversion,
            trait: 'extraversion'
        },
        {
            emoji: scores.agreeableness >= 3.5 ? '🤝' : '⚖️',
            title: window.t ? window.t('personality.traits.agreeableness') : '다정한 성격',
            description: getPersonalityDescription('agreeableness', scores.agreeableness),
            detailedDescription: getTraitDescription('agreeableness'),
            score: percent.agreeableness,
            trait: 'agreeableness'
        },
        {
            emoji: scores.conscientiousness >= 3.5 ? '📚' : '🎨',
            title: window.t ? window.t('personality.traits.conscientiousness') : '계획적인 성격',
            description: getPersonalityDescription('conscientiousness', scores.conscientiousness),
            detailedDescription: getTraitDescription('conscientiousness'),
            score: percent.conscientiousness,
            trait: 'conscientiousness'
        },
        {
            emoji: scores.neuroticism < 2.5 ? '😌' : '💫',
            title: window.t ? window.t('personality.traits.emotionalStability') : '차분한 성격',
            description: getPersonalityDescription('neuroticism', scores.neuroticism),
            detailedDescription: getTraitDescription('neuroticism'),
            score: percent.emotionalStability,
            trait: 'neuroticism'
        },
        {
            emoji: scores.openness >= 3.5 ? '🚀' : '🏠',
            title: window.t ? window.t('personality.traits.openness') : '새로운 것을 좋아하는 성격',
            description: getPersonalityDescription('openness', scores.openness),
            detailedDescription: getTraitDescription('openness'),
            score: percent.openness,
            trait: 'openness'
        }
    ];
    
    return `
        <!-- 성격돋보기 헤더 -->
        <div class="personality-result-header-new" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 15px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center;">
                <div class="header-icon" style="font-size: 2rem; margin-right: 15px;">🔍</div>
                <div class="header-content">
                    <h2 style="margin: 0; font-size: 1.4rem; font-weight: 600; color: white;">${currentUser.name || (window.t ? window.t('app.title') : '탐험대')}${window.t ? window.t('personality.header.title') : '의 성격돋보기 결과'}</h2>
                    <div class="result-date" style="font-size: 0.9rem; opacity: 0.9; margin-top: 5px;">${window.t ? window.t('personality.header.testDate') : '검사일:'} ${reportDateStr}</div>
                </div>
            </div>
            <div class="header-actions">
                <button onclick="retakePersonalityTest()" style="background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.3); color: white; padding: 8px 15px; border-radius: 20px; font-size: 0.85rem; cursor: pointer; backdrop-filter: blur(10px);">
                    ${window.t ? window.t('personality.header.retakeButton') : '🔄 재분석'}
                </button>
                    </div>
                </div>

        <div class="personality-result-wrapper">
                
                <!-- 종합 성격 분석 (AI 분석) -->
                <div class="comprehensive-analysis-section">
                    <h3>🌟 ${window.t ? window.t('personality.results.comprehensiveAnalysis') : '종합 성격 분석'}</h3>
                    <div id="comprehensive-analysis-content" class="ai-analysis-content">
                        <p>${cleanMarkdownSymbols(aiResults?.comprehensiveAnalysis) || (window.t ? window.t('personality.fallbacks.comprehensiveAnalysis') : '개인 맞춤 성격 분석을 통해 자신의 특성을 이해하고 성장하는 것이 중요하다.')}</p>
                    </div>
                </div>

                <!-- 수직선 그래프 유지! -->
                <div class="personality-vertical-chart">
                    <h3>📊 ${window.t ? window.t('personality.results.big5Analysis') : '성격 5요인 분석'}</h3>
                    <div class="vertical-chart-item">
                        <div class="trait-labels">
                            <span class="left-label">${window.t ? window.t('personality.traits.labels.introversion') : '내향성'}</span>
                            <span class="right-label">${window.t ? window.t('personality.traits.labels.extraversion') : '외향성'}</span>
                        </div>
                        <div class="vertical-line">
                            <div class="score-arrow" style="left: ${percent.extraversion}%">
                                <span class="score-number">${percent.extraversion}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="vertical-chart-item">
                        <div class="trait-labels">
                            <span class="left-label">${window.t ? window.t('personality.traits.labels.uncooperative') : '배타성'}</span>
                            <span class="right-label">${window.t ? window.t('personality.traits.agreeableness') : '친화성'}</span>
                        </div>
                        <div class="vertical-line">
                            <div class="score-arrow" style="left: ${percent.agreeableness}%">
                                <span class="score-number">${percent.agreeableness}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="vertical-chart-item">
                        <div class="trait-labels">
                            <span class="left-label">${window.t ? window.t('personality.traits.labels.unplanned') : '즉흥성'}</span>
                            <span class="right-label">${window.t ? window.t('personality.traits.conscientiousness') : '성실성'}</span>
                        </div>
                        <div class="vertical-line">
                            <div class="score-arrow" style="left: ${percent.conscientiousness}%">
                                <span class="score-number">${percent.conscientiousness}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="vertical-chart-item">
                        <div class="trait-labels">
                            <span class="left-label">${window.t ? window.t('personality.traits.neuroticism') : '신경성'}</span>
                            <span class="right-label">${window.t ? window.t('personality.traits.labels.stable') : '정서안정성'}</span>
                        </div>
                        <div class="vertical-line">
                            <div class="score-arrow" style="left: ${percent.emotionalStability}%">
                                <span class="score-number">${percent.emotionalStability}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="vertical-chart-item">
                        <div class="trait-labels">
                            <span class="left-label">${window.t ? window.t('personality.traits.labels.conservative') : '보수성'}</span>
                            <span class="right-label">${window.t ? window.t('personality.traits.openness') : '개방성'}</span>
                        </div>
                        <div class="vertical-line">
                            <div class="score-arrow" style="left: ${percent.openness}%">
                                <span class="score-number">${percent.openness}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 성격 5요인 상세 분석 (1줄에 1개씩) -->
                <div class="personality-traits-detail">
                    <h3>🎯 ${window.t ? window.t('personality.results.traitDetails') : '성격 특성 상세 분석'}</h3>
                    <div class="traits-container">
                        ${personalityTraits.map(trait => {
                            // 각 특성에 대한 간단한 설명 정의 (다국어 지원)
                            const getTraitExplanation = (trait) => {
                                return window.t ? window.t(`personality.traitExplanations.${trait}`) : {
                                    'extraversion': '다른 사람들과 어울리고 활동적인 정도를 나타내요',
                                    'agreeableness': '다른 사람들과 협력하고 배려하는 정도를 나타내요',
                                    'conscientiousness': '계획을 세우고 책임감 있게 행동하는 정도를 나타내요',
                                    'neuroticism': '감정이 안정되고 스트레스를 잘 다루는 정도를 나타내요',
                                    'openness': '새로운 것을 좋아하고 창의적인 정도를 나타내요'
                                }[trait] || '';
                            };
                            
                            return `
                            <div class="trait-card-single">
                                <div class="trait-header">
                                    <span class="trait-emoji">${trait.emoji}</span>
                                    <div class="trait-title-container">
                                        <span class="trait-title">${trait.title}</span>
                                        <span class="trait-explanation">${getTraitExplanation(trait.trait)}</span>
                                    </div>
                                    <span class="trait-score">${trait.score}%</span>
                                </div>
                                <div class="trait-description">
                                    <p id="trait-description-${trait.trait}">${trait.detailedDescription}</p>
                                </div>
                                <div class="trait-bar">
                                    <div class="trait-bar-fill" style="width: ${trait.score}%"></div>
                                </div>
                            </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- 성격기반 맞춤 추천 활동 -->
                <div class="personality-recommendations-header">
                    <h3>🎯 ${window.t ? window.t('personality.results.recommendations') : '성격기반 맞춤 추천 활동'}</h3>
                </div>
                <div id="recommendations-content" class="recommendations-cards-container">${formatRecommendationCards(cleanMarkdownSymbols(aiResults?.recommendations || (window.t ? window.t('personality.fallbacks.recommendations') : '성격에 맞는 다양한 활동을 통해 자신의 잠재력을 발휘하는 것이 효과적이다.')))}</div>

                <!-- 더 멋진 친구가 되기 위한 조언 -->
                <div class="personality-advice">
                    <h3>💝 ${window.t ? window.t('personality.results.friendAdvice') : '또래 관계 개선 조언'}</h3>
                    <div id="advice-content" class="advice-content">
                        <div class="ai-content">${formatAIAnalysisText(cleanMarkdownSymbols(aiResults?.friendAdvice || (window.t ? window.t('personality.fallbacks.friendAdvice') : '또래와의 원만한 관계 형성을 위해 상호 이해와 협력이 중요하다.')))}</div>
                    </div>
                </div>



                <!-- 성격돋보기 소감일기 (보기 모드에서는 읽기 전용 또는 숨김) -->
                ${options.isViewMode ? `
                                        <!-- 성찰일기 작성 섹션 (HTP 방식과 동일하게 항상 편집 가능) -->
                    <div class="personality-reflection-section" id="personality-reflection-section" style="padding: 25px; margin: 30px 0; background: #f0f4ff; border-radius: 20px; border: 2px solid #e6efff;">
                        <div class="personality-diary-header">
                            <h3 style="text-align: center; margin: 0 0 15px 0; color: #4a5568; font-size: 1.3rem; font-weight: 600;">📝 ${window.t ? window.t('personality.reflection.title') : '성격돋보기 소감 일기'}</h3>
                            <p style="color: #6c757d; font-size: 0.9rem; margin-bottom: 25px; line-height: 1.5; text-align: center;">${window.t ? window.t('personality.reflection.subtitle') : '검사 결과를 보고 어떤 생각이 드나요? 자신의 성격에 대해 새롭게 알게 된 점이나 느낀 점을 자유롭게 적어보세요'}</p>
                        </div>
                        <div class="reflection-questions" style="background: #ffffff; border-radius: 15px; padding: 20px; border: 1px solid #e2e8f0;">
                            <div style="margin-bottom: 20px;">
                                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                                    <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                                    <label style="color: #2d3748; font-weight: 500; font-size: 0.95rem;">${window.t ? window.t('personality.reflection.question1') : '성격 분석 결과 중 가장 놀라웠던 부분은?'}</label>
                                </div>
                                <textarea 
                                    id="reflection-text" 
                                    class="reflection-textarea"
                                    placeholder="${window.t ? window.t('personality.reflection.placeholder1') : '예) 정말 내 성격을 잘 드러낸다고 생각했어요...'}"
                                    rows="4"
                                    style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568; margin-bottom: 15px;"
                                ></textarea>
                            </div>
                            
                            <div>
                                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                                    <span style="color: #f6ad55; font-size: 1rem; margin-right: 8px;">👑</span>
                                    <label style="color: #2d3748; font-weight: 500; font-size: 0.95rem;">${window.t ? window.t('personality.reflection.question2') : '앞으로 더 키우고 싶은 나의 모습은?'}</label>
                                </div>
                                <textarea 
                                    id="reflection-text-2" 
                                    class="reflection-textarea"
                                    placeholder="${window.t ? window.t('personality.reflection.placeholder2') : '예) 완벽하려는 스트레스를 줄이고 더 자유롭게 생각하고 싶어요...'}"
                                    rows="4"
                                    style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568;"
                                ></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- AI 분석 안내 -->
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 15px; border: 1px solid #dee2e6; margin: 30px 0;">
                        <div style="display: flex; align-items: center; margin-bottom: 15px;">
                            <span style="font-size: 1.2rem; margin-right: 8px;">💡</span>
                            <h4 style="margin: 0; color: #495057; font-size: 1rem; font-weight: 600;">${window.t ? window.t('personality.disclaimer.title') : '이 결과는 AI가 도와준 참고자료예요!'}</h4>
                        </div>
                        <ul style="margin: 0; padding-left: 20px; color: #6c757d; font-size: 0.9rem; line-height: 1.8;">
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[0] ? window.t('personality.disclaimer.items')[0] : '이 검사 결과는 여러분을 더 잘 <span style="color: #007bff; font-weight: 500;">이해하기</span> 위한 참고자료입니다'}</li>
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[1] ? window.t('personality.disclaimer.items')[1] : '정확한 상담이 필요하다면 선생님이나 <span style="color: #007bff; font-weight: 500;">전문상담사</span>와 이야기해보세요'}</li>
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[2] ? window.t('personality.disclaimer.items')[2] : '궁금한 점이 있으면 언제든 담임 선생님께 <span style="color: #007bff; font-weight: 500;">물어보세요</span>'}</li>
                        </ul>
                    </div>
                    
                    <!-- 액션 버튼 (보기 모드) -->
                    <div class="result-actions" style="margin-top: 30px; text-align: center;">
                        <button class="btn btn-primary" onclick="showScreen('student-profile'); setTimeout(() => { const tab = document.querySelector('#student-profile .tab-btn[data-tab=\\'test-history\\']'); if (tab) tab.click(); }, 100);" style="background: #6c757d; border: none; padding: 12px 25px; border-radius: 25px; color: white; font-weight: 500;">
                            ${window.t ? window.t('personality.reflection.saveButton') : '← 저장하고 학생 대시보드로 돌아가기'}
                        </button>
                    </div>
                ` : `
                                        <!-- 검사 완료 모드: 소감일기 작성 -->
                    <div class="personality-reflection-section" id="personality-reflection-section" style="padding: 25px; margin: 30px 0; background: #f0f4ff; border-radius: 20px; border: 2px solid #e6efff;">
                        <div class="personality-diary-header">
                            <h3 style="text-align: center; margin: 0 0 15px 0; color: #4a5568; font-size: 1.3rem; font-weight: 600;">📝 ${window.t ? window.t('personality.reflection.title') : '성격돋보기 소감 일기'}</h3>
                            <p style="color: #6c757d; font-size: 0.9rem; margin-bottom: 25px; line-height: 1.5; text-align: center;">${window.t ? window.t('personality.reflection.subtitle') : '검사 결과를 보고 어떤 생각이 드나요? 자신의 성격에 대해 새롭게 알게 된 점이나 느낀 점을 자유롭게 적어보세요'}</p>
                        </div>
                        <div class="reflection-questions" style="background: #ffffff; border-radius: 15px; padding: 20px; border: 1px solid #e2e8f0;">
                            <div style="margin-bottom: 20px;">
                                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                                    <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                                    <label style="color: #2d3748; font-weight: 500; font-size: 0.95rem;">${window.t ? window.t('personality.reflection.question1') : '성격 분석 결과 중 가장 놀라웠던 부분은?'}</label>
                    </div>
                    <textarea 
                        id="reflection-text" 
                        class="reflection-textarea"
                                    placeholder="${window.t ? window.t('personality.reflection.placeholder1') : '예) 정말 내 성격을 잘 드러낸다고 생각했어요...'}"
                        rows="4"
                                    style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568; margin-bottom: 15px;"
                    >${window.PersonalityReflection || ''}</textarea>
                </div>

                            <div>
                                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                                    <span style="color: #f6ad55; font-size: 1rem; margin-right: 8px;">👑</span>
                                    <label style="color: #2d3748; font-weight: 500; font-size: 0.95rem;">${window.t ? window.t('personality.reflection.question2') : '앞으로 더 키우고 싶은 나의 모습은?'}</label>
                                </div>
                                <textarea 
                                    id="reflection-text-2" 
                                    class="reflection-textarea"
                                    placeholder="${window.t ? window.t('personality.reflection.placeholder2') : '예) 완벽하려는 스트레스를 줄이고 더 자유롭게 생각하고 싶어요...'}"
                                    rows="4"
                                    style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568;"
                                ></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- AI 분석 안내 -->
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 15px; border: 1px solid #dee2e6; margin: 30px 0;">
                        <div style="display: flex; align-items: center; margin-bottom: 15px;">
                            <span style="font-size: 1.2rem; margin-right: 8px;">💡</span>
                            <h4 style="margin: 0; color: #495057; font-size: 1rem; font-weight: 600;">${window.t ? window.t('personality.disclaimer.title') : '이 결과는 AI가 도와준 참고자료예요!'}</h4>
                        </div>
                        <ul style="margin: 0; padding-left: 20px; color: #6c757d; font-size: 0.9rem; line-height: 1.8;">
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[0] ? window.t('personality.disclaimer.items')[0] : '이 검사 결과는 여러분을 더 잘 <span style="color: #007bff; font-weight: 500;">이해하기</span> 위한 참고자료입니다'}</li>
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[1] ? window.t('personality.disclaimer.items')[1] : '정확한 상담이 필요하다면 선생님이나 <span style="color: #007bff; font-weight: 500;">전문상담사</span>와 이야기해보세요'}</li>
                            <li>${window.t && window.t('personality.disclaimer.items') && window.t('personality.disclaimer.items')[2] ? window.t('personality.disclaimer.items')[2] : '궁금한 점이 있으면 언제든 담임 선생님께 <span style="color: #007bff; font-weight: 500;">물어보세요</span>'}</li>
                        </ul>
                    </div>

                    <!-- 액션 버튼 (검사 완료 모드) -->
                    <div class="result-actions" style="margin-top: 30px; text-align: center;">
                        <button class="btn btn-success" onclick="validateAndReturnToDashboardFromPersonality()" style="background: #6c757d; border: none; padding: 12px 25px; border-radius: 25px; color: white; font-weight: 500;">
                            ${window.t ? window.t('personality.reflection.saveButton') : '← 저장하고 학생 대시보드로 돌아가기'}
                    </button>
            </div>
                `}
        </div>
    `;
}


/**
 * 성격 검사 성찰일기 인라인 저장
 */
function savePersonalityReflectionInline() {
    const discovery = document.getElementById('personality-discovery')?.value || '';
    const feelings = document.getElementById('personality-feelings')?.value || '';
    const goals = document.getElementById('personality-goals')?.value || '';
    
    if (!discovery.trim() && !feelings.trim() && !goals.trim()) {
        alert('최소 하나의 질문에는 답변해주세요.');
        return;
    }
    
    const reflectionData = {
        testId: PersonalityModule.lastResultId,
        testType: 'personality',
        discovery,
        feelings,
        goals,
        timestamp: new Date().toISOString()
    };
    
    // 기존 성찰일기 목록 가져오기
    const reflections = JSON.parse(localStorage.getItem('personalityReflections') || '[]');
    reflections.push(reflectionData);
    localStorage.setItem('personalityReflections', JSON.stringify(reflections));
    
    alert('성격 돋보기 소감일기가 저장되었습니다!');
    
    // 텍스트 영역 초기화
    if (document.getElementById('personality-discovery')) document.getElementById('personality-discovery').value = '';
    if (document.getElementById('personality-feelings')) document.getElementById('personality-feelings').value = '';
    if (document.getElementById('personality-goals')) document.getElementById('personality-goals').value = '';
}

/**
 * 성찰일기 닫기
 */
function closePersonalityReflection() {
    // 성찰일기 섹션 숨기기 (필요시)
    console.log('성찰일기를 나중에 작성합니다.');
}

/**
 * 성격 차트 그리기
 */
function drawPersonalityChart(scores) {
    const canvas = document.getElementById('personality-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    if (typeof Chart === 'undefined') {
        console.error('Chart.js가 로드되지 않았습니다');
        return;
    }
    
    const chartData = {
        labels: ['외향성', '친화성', '성실성', '정서안정성', '개방성'],
        datasets: [{
            label: '나의 성격',
            data: [
                scores.extraversion * 20,
                scores.agreeableness * 20,
                scores.conscientiousness * 20,
                (5 - scores.neuroticism) * 20,
                scores.openness * 20
            ],
            backgroundColor: 'rgba(54, 162, 235, 0.2)',
            borderColor: 'rgba(54, 162, 235, 1)',
            borderWidth: 2,
            pointBackgroundColor: 'rgba(54, 162, 235, 1)',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'rgba(54, 162, 235, 1)'
        }]
    };
    
    new Chart(ctx, {
        type: 'radar',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        stepSize: 20
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

/**
 * 성찰일기 이벤트 설정
 */
function setupPersonalityReflectionEvents() {
    // 성찰일기 관련 이벤트 리스너 설정
    console.log('성찰일기 이벤트 설정');
}


/**
 * AI 성격 분석을 섹션별 카드로 렌더링
 */
function renderAiAnalysisContainers(rawText) {
    if (!rawText || typeof rawText !== 'string') {
        return `<div class="analysis-content">-</div>`;
    }

    const lines = rawText
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);

    const sections = [];
    let current = { title: '요약', icon: '💬', body: [] };

    const normalizeTitle = (t) => t
        .replace(/^[-*•\s]+/, '')
        .replace(/^\s*[:：-]\s*/, '')
        .trim();

    const commit = () => {
        if (current && current.body.length) sections.push(current);
    };

    for (const line of lines) {
        if (/^🌟/.test(line)) {
            commit();
            current = { title: normalizeTitle(line.replace(/^🌟\s*/, '종합 성격 특성 요약')), icon: '🌟', body: [] };
            continue;
        }
        if (/^💫/.test(line)) {
            commit();
            current = { title: normalizeTitle(line.replace(/^💫\s*/, '강점과 특별한 점')), icon: '💫', body: [] };
            continue;
        }
        if (/^🎯/.test(line)) {
            commit();
            current = { title: normalizeTitle(line.replace(/^🎯\s*/, '성장 가능성과 조언')), icon: '🎯', body: [] };
            continue;
        }
        current.body.push(line);
    }
    commit();

    if (!sections.length) {
        return `<div class="analysis-card"><div class="analysis-card-header">💬 AI 분석</div><div class="analysis-card-body">${rawText}</div></div>`;
    }

    const html = sections.map(sec => `
        <div class="analysis-card">
            <div class="analysis-card-header">${sec.icon} ${sec.title}</div>
            <div class="analysis-card-body">${sec.body.join(' ')}</div>
        </div>
    `).join('');

    return `<div class="analysis-grid">${html}</div>`;
}

/**
 * 성찰일기 저장 (결과 화면 하단 인라인)
 */
function savePersonalityReflectionInline() {
    const feeling = (document.getElementById('pr-reflection-feeling') || {}).value || '';
    const discovery = (document.getElementById('pr-reflection-discovery') || {}).value || '';
    const growth = (document.getElementById('pr-reflection-growth') || {}).value || '';

    if (!feeling || !discovery || !growth) {
        alert('모든 항목을 작성해주세요.');
        return;
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const entry = {
        type: 'personality',
        feeling,
        discovery,
        growth,
        name: currentUser.name || '',
        school: currentUser.school || '',
        grade: currentUser.grade || currentUser.studentGrade || null,
        class: currentUser.class || currentUser.studentClass || null,
        timestamp: new Date().toISOString()
    };

    const key = 'personalityReflections';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push(entry);
    localStorage.setItem(key, JSON.stringify(list));

    alert(window.t ? window.t('personality.reflection.saveSuccess') : '성찰일기가 저장되었습니다!');
}

/**
 * 결과 저장
 */
async function savePersonalityResult(scores, analysis, aiResults = null, isReanalysis = false) {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        
        // 🔧 Promise 객체 저장 방지 - analysis가 Promise가 아닌지 확인
        let finalAnalysis = analysis;
        if (analysis && typeof analysis.then === 'function') {
            console.warn('⚠️ analysis가 Promise입니다. 기본 분석으로 대체합니다.');
            finalAnalysis = generatePersonalityAnalysisFallback(scores);
        } else if (typeof analysis !== 'string') {
            console.warn('⚠️ analysis가 문자열이 아닙니다. 기본 분석으로 대체합니다.');
            finalAnalysis = generatePersonalityAnalysisFallback(scores);
        }
        
        const personalityResult = {
            school: currentUser.school || '',
            grade: currentUser.grade || currentUser.studentGrade || null,
            class: currentUser.class || currentUser.studentClass || null,
            studentNumber: currentUser.number || currentUser.studentNumber || null,
            name: currentUser.name || '',
            timestamp: new Date().toISOString(),
            scores: scores,
            analysis: finalAnalysis,
            answers: PersonalityModule.answers,
            aiResults: aiResults, // AI 분석 결과 추가
            isReanalysis: isReanalysis // 재분석 여부 표시
        };
        
        // 🔧 디버깅: 저장될 데이터 구조 확인
        console.log('💾 성격돋보기 저장 데이터 구조:', {
            school: personalityResult.school,
            grade: personalityResult.grade,
            class: personalityResult.class,
            studentNumber: personalityResult.studentNumber,
            name: personalityResult.name,
            timestamp: personalityResult.timestamp,
            hasAIResults: !!personalityResult.aiResults,
            aiResultsKeys: personalityResult.aiResults ? Object.keys(personalityResult.aiResults) : []
        });
        
        const savedResults = JSON.parse(localStorage.getItem('personalityResults') || '[]');
        
        if (isReanalysis) {
            // 🔄 재분석: 같은 학생의 최신 결과를 덮어쓰기
            const userKey = `${personalityResult.school}_${personalityResult.grade}_${personalityResult.class}_${personalityResult.studentNumber}`;
            
            // 같은 학생의 기존 결과 찾기 (가장 최근 것)
            let existingIndex = -1;
            for (let i = savedResults.length - 1; i >= 0; i--) {
                const result = savedResults[i];
                const resultKey = `${result.school}_${result.grade}_${result.class}_${result.studentNumber}`;
                if (resultKey === userKey) {
                    existingIndex = i;
                    break;
                }
            }
            
            if (existingIndex !== -1) {
                // 기존 결과 덮어쓰기
                savedResults[existingIndex] = personalityResult;
                console.log('🔄 기존 성격돋보기 결과 덮어쓰기 완료 (인덱스:', existingIndex, ')');
            } else {
                // 기존 결과가 없으면 새로 추가
        savedResults.push(personalityResult);
                console.log('🆕 새로운 성격돋보기 결과 추가 (재분석이지만 기존 데이터 없음)');
            }
        } else {
            // 🆕 신규 검사: 새로운 결과 추가
            savedResults.push(personalityResult);
            console.log('🆕 새로운 성격돋보기 결과 추가');
        }
        
        localStorage.setItem('personalityResults', JSON.stringify(savedResults));
        
        if (window.db && window.collection && window.addDoc && window.doc && window.updateDoc && window.getDocs && window.where && window.query) {
            try {
                if (isReanalysis) {
                    // 🔄 재분석: 기존 문서 찾아서 업데이트
                    const userKey = `${personalityResult.school}_${personalityResult.grade}_${personalityResult.class}_${personalityResult.studentNumber}`;
                    
                    // 같은 학생의 기존 문서 찾기
                    const personalityRef = window.collection(window.db, 'personalityResults');
                    const q = window.query(
                        personalityRef,
                        window.where('school', '==', personalityResult.school),
                        window.where('grade', '==', personalityResult.grade),
                        window.where('class', '==', personalityResult.class),
                        window.where('studentNumber', '==', personalityResult.studentNumber)
                    );
                    
                    const querySnapshot = await window.getDocs(q);
                    
                    if (!querySnapshot.empty) {
                        // 가장 최근 문서 찾기 (timestamp 기준)
                        let latestDoc = null;
                        let latestTime = new Date(0);
                        
                        querySnapshot.docs.forEach(doc => {
                            const data = doc.data();
                            const docTime = new Date(data.timestamp);
                            if (docTime > latestTime) {
                                latestTime = docTime;
                                latestDoc = doc;
                            }
                        });
                        
                        if (latestDoc) {
                            // 기존 문서 업데이트
                            const docRef = window.doc(window.db, 'personalityResults', latestDoc.id);
                            await window.updateDoc(docRef, personalityResult);
                            console.log('🔄 성격돋보기 재분석 결과 Firestore 업데이트 완료:', latestDoc.id);
                            
                            // 기존 문서 ID 유지
                            PersonalityModule.lastTestId = latestDoc.id;
                            PersonalityModule.lastResultId = latestDoc.id;
                        } else {
                            // 이상하게 문서가 없으면 새로 생성
                const docRef = await window.addDoc(
                    window.collection(window.db, 'personalityResults'),
                    personalityResult
                );
                            console.log('🆕 성격돋보기 재분석 결과 신규 생성 (기존 문서 없음):', docRef.id);
                            PersonalityModule.lastTestId = docRef.id;
                            PersonalityModule.lastResultId = docRef.id;
                        }
                    } else {
                        // 기존 문서가 없으면 새로 생성
                        const docRef = await window.addDoc(
                            window.collection(window.db, 'personalityResults'),
                            personalityResult
                        );
                        console.log('🆕 성격돋보기 재분석 결과 신규 생성 (기존 쿼리 결과 없음):', docRef.id);
                        PersonalityModule.lastTestId = docRef.id;
                        PersonalityModule.lastResultId = docRef.id;
                    }
                } else {
                    // 🆕 신규 검사: 새로운 문서 생성
                    const docRef = await window.addDoc(
                        window.collection(window.db, 'personalityResults'),
                        personalityResult
                    );
                    console.log('🆕 성격돋보기 신규 결과 Firestore 저장 완료:', docRef.id);
                
                // 성찰일지와 연결할 수 있도록 testId 저장
                PersonalityModule.lastTestId = docRef.id;
                PersonalityModule.lastResultId = docRef.id;
                }
            } catch (error) {
                console.error('Firestore 저장 실패:', error);
            }
        }
        
        console.log('성격돋보기 결과 저장 완료');
        return personalityResult;
        
    } catch (error) {
        console.error('결과 저장 오류:', error);
        throw error;
    }
}

/**
 * 성찰일기 모달 열기
 */
function openPersonalityReflectionModal() {
    const modalHTML = `
        <div class="modal personality-reflection-modal" id="personality-reflection-modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>📝 ${window.t ? window.t('personality.results.reflection') : '나의 성격 성찰일기'}</h3>
                    <button class="modal-close" onclick="closePersonalityReflectionModal()">×</button>
                </div>
                <div class="modal-body">
                    <div class="reflection-form">
                        <div class="form-group">
                            <label>오늘 검사를 받고 느낀 점은?</label>
                            <textarea id="reflection-feeling" placeholder="검사 결과를 보고 어떤 생각이 들었나요?" rows="4"></textarea>
                        </div>
                        <div class="form-group">
                            <label>나의 장점은 무엇인가요?</label>
                            <textarea id="reflection-strength" placeholder="검사에서 발견한 나의 강점을 적어보세요..." rows="4"></textarea>
                        </div>
                        <div class="form-group">
                            <label>앞으로 어떤 모습으로 성장하고 싶나요?</label>
                            <textarea id="reflection-growth" placeholder="나의 성격을 바탕으로 앞으로 어떻게 발전하고 싶은지 적어보세요..." rows="4"></textarea>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closePersonalityReflectionModal()">닫기</button>
                    <button class="btn btn-primary" onclick="savePersonalityReflectionData()">저장하기</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * 성찰일기 모달 닫기
 */
function closePersonalityReflectionModal() {
    const modal = document.getElementById('personality-reflection-modal');
    if (modal) {
        modal.remove();
    }
}

/**
 * 성격돋보기 성찰일기 로드 (HTP 방식 적용)
 */
async function loadPersonalityReflection(testId) {
    try {
        if (!testId) {
            console.log('testId가 없어 성찰일기 로드 건너뜀');
            return;
        }

        console.log('성격돋보기 성찰일기 로드 시작:', testId);

        // 🔧 수정: 현재 textarea에 내용이 있는지 먼저 확인
        const firstTextarea = document.getElementById('reflection-text');
        const secondTextarea = document.getElementById('reflection-text-2');
        
        // 둘 중 하나라도 내용이 있으면 로드하지 않음 (사용자가 수정 중일 수 있음)
        const hasCurrentContent = (firstTextarea && firstTextarea.value.trim()) || 
                                 (secondTextarea && secondTextarea.value.trim());
        
        if (hasCurrentContent) {
            console.log('⚠️ 현재 성찰일기에 내용이 있어서 기존 데이터 로드를 건너뜀');
            return;
        }

        // 로컬 스토리지에서 최신 데이터 확인 (우선순위)
        const savedReflections = JSON.parse(localStorage.getItem('personalityReflections') || '[]');
        const matchingReflection = savedReflections.find(ref => ref.testId === testId);
        
        if (matchingReflection && matchingReflection.content) {
            console.log('📝 로컬 스토리지에서 성찰일기 로드:', matchingReflection.content.length, '자');
            
            // 저장된 형식 파싱 시도
            const content = matchingReflection.content;
            const lines = content.split('\n\n');
            
            // 질문별로 분리해서 로드
            const question1Label = window.t ? window.t('personality.reflection.question1').replace('?', '') : '성격 분석 결과 중 가장 놀라웠던 부분';
            const question2Label = window.t ? window.t('personality.reflection.question2').replace('?', '') : '앞으로 더 키우고 싶은 나의 모습';
            
            console.log('🔍 파싱할 질문 라벨:', { question1Label, question2Label });
            console.log('🔍 저장된 내용:', content);
            
            lines.forEach((line, index) => {
                console.log(`🔍 라인 ${index}:`, line);
                
                if (line.includes(question1Label + ':')) {
                    const answer = line.replace(question1Label + ':', '').trim();
                    if (firstTextarea && answer) {
                        firstTextarea.value = answer;
                        console.log('✅ 첫 번째 질문 답변 로드:', answer.substring(0, 50) + '...');
                    }
                } else if (line.includes(question2Label + ':')) {
                    const answer = line.replace(question2Label + ':', '').trim();
                    if (secondTextarea && answer) {
                        secondTextarea.value = answer;
                        console.log('✅ 두 번째 질문 답변 로드:', answer.substring(0, 50) + '...');
                    }
                } else if (line.includes('성격 분석 결과 중 가장 놀라웠던 부분:')) {
                    // 하드코딩된 질문 라벨로도 시도
                    const answer = line.replace('성격 분석 결과 중 가장 놀라웠던 부분:', '').trim();
                    if (firstTextarea && answer) {
                        firstTextarea.value = answer;
                        console.log('✅ 첫 번째 질문 답변 로드 (하드코딩):', answer.substring(0, 50) + '...');
                    }
                } else if (line.includes('앞으로 더 키우고 싶은 나의 모습:')) {
                    // 하드코딩된 질문 라벨로도 시도
                    const answer = line.replace('앞으로 더 키우고 싶은 나의 모습:', '').trim();
                    if (secondTextarea && answer) {
                        secondTextarea.value = answer;
                        console.log('✅ 두 번째 질문 답변 로드 (하드코딩):', answer.substring(0, 50) + '...');
                    }
                } else if (line.trim() && index === 0) {
                    // 첫 번째 라인이 질문 라벨 없이 시작하는 경우 (구 형식 호환)
                    if (firstTextarea && !firstTextarea.value) {
                        firstTextarea.value = line.trim();
                        console.log('⚠️ 구 형식으로 첫 번째 질문에 로드:', line.substring(0, 50) + '...');
                    }
                } else if (line.trim() && index === 1) {
                    // 두 번째 라인을 두 번째 질문으로 (구 형식 호환)
                    if (secondTextarea && !secondTextarea.value) {
                        secondTextarea.value = line.trim();
                        console.log('⚠️ 구 형식으로 두 번째 질문에 로드:', line.substring(0, 50) + '...');
                    }
                }
            });
            
            console.log('✅ 로컬 스토리지에서 성격돋보기 성찰일기 로드 완료');
            return;
        }

        // Firestore에서 해당 테스트의 성찰일기 로드 (로컬에 없을 때만)
        if (window.db && window.doc && window.getDoc) {
            const testRef = window.doc(window.db, 'personalityResults', testId);
            const testDoc = await window.getDoc(testRef);
            
            if (testDoc.exists() && testDoc.data().reflection) {
                const reflection = testDoc.data().reflection;
                console.log('📝 Firestore에서 성찰일기 로드:', reflection.length, '자');
                
                // 질문별로 분리해서 로드
                const lines = reflection.split('\n\n');
                const question1Label = window.t ? window.t('personality.reflection.question1').replace('?', '') : '성격 분석 결과 중 가장 놀라웠던 부분';
                const question2Label = window.t ? window.t('personality.reflection.question2').replace('?', '') : '앞으로 더 키우고 싶은 나의 모습';
                
                console.log('🔍 Firestore 파싱할 질문 라벨:', { question1Label, question2Label });
                console.log('🔍 Firestore 저장된 내용:', reflection);
                
                lines.forEach((line, index) => {
                    console.log(`🔍 Firestore 라인 ${index}:`, line);
                    
                    if (line.includes(question1Label + ':')) {
                        const answer = line.replace(question1Label + ':', '').trim();
                        if (firstTextarea && answer) {
                            firstTextarea.value = answer;
                            console.log('✅ Firestore 첫 번째 질문 답변 로드:', answer.substring(0, 50) + '...');
                        }
                    } else if (line.includes(question2Label + ':')) {
                        const answer = line.replace(question2Label + ':', '').trim();
                        if (secondTextarea && answer) {
                            secondTextarea.value = answer;
                            console.log('✅ Firestore 두 번째 질문 답변 로드:', answer.substring(0, 50) + '...');
                        }
                    } else if (line.includes('성격 분석 결과 중 가장 놀라웠던 부분:')) {
                        // 하드코딩된 질문 라벨로도 시도
                        const answer = line.replace('성격 분석 결과 중 가장 놀라웠던 부분:', '').trim();
                        if (firstTextarea && answer) {
                            firstTextarea.value = answer;
                            console.log('✅ Firestore 첫 번째 질문 답변 로드 (하드코딩):', answer.substring(0, 50) + '...');
                        }
                    } else if (line.includes('앞으로 더 키우고 싶은 나의 모습:')) {
                        // 하드코딩된 질문 라벨로도 시도
                        const answer = line.replace('앞으로 더 키우고 싶은 나의 모습:', '').trim();
                        if (secondTextarea && answer) {
                            secondTextarea.value = answer;
                            console.log('✅ Firestore 두 번째 질문 답변 로드 (하드코딩):', answer.substring(0, 50) + '...');
                        }
                    } else if (line.trim() && index === 0) {
                        // 첫 번째 라인이 질문 라벨 없이 시작하는 경우 (구 형식 호환)
                        if (firstTextarea && !firstTextarea.value) {
                            firstTextarea.value = line.trim();
                            console.log('⚠️ Firestore 구 형식으로 첫 번째 질문에 로드:', line.substring(0, 50) + '...');
                        }
                    } else if (line.trim() && index === 1) {
                        // 두 번째 라인을 두 번째 질문으로 (구 형식 호환)
                        if (secondTextarea && !secondTextarea.value) {
                            secondTextarea.value = line.trim();
                            console.log('⚠️ Firestore 구 형식으로 두 번째 질문에 로드:', line.substring(0, 50) + '...');
                        }
                    }
                });
                
                console.log('✅ Firestore에서 성격돋보기 성찰일기 로드 완료');
            } else {
                console.log('저장된 성격돋보기 성찰일기가 없습니다.');
            }
        }

    } catch (error) {
        console.error('성격돋보기 성찰일기 로드 실패:', error);
    }
}

/**
 * 성격돋보기 성찰일기 상호작용 설정 (HTP 방식 적용)
 */
function setupPersonalityReflectionInteractions() {
    console.log('성격돋보기 성찰일기 상호작용 설정 시작');
    
    // 모든 textarea 요소들에 이벤트 리스너 설정 (2개 문항)
    const textareaIds = [
        'reflection-text',
        'reflection-text-2'
    ];
    
    textareaIds.forEach(id => {
        const textarea = document.getElementById(id);
        if (textarea) {
            // HTP와 동일하게 자동 저장 기능 추가
            let saveTimeout;
            textarea.addEventListener('input', function() {
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(() => {
                    autoSavePersonalityReflection();
                }, 2000); // 2초 후 자동 저장
            });
            console.log(`✅ ${id} textarea 이벤트 리스너 설정 완료`);
        }
    });

    console.log('✅ 성격돋보기 성찰일기 상호작용 설정 완료');
}

/**
 * 성격돋보기 성찰일기 자동 저장
 */
async function autoSavePersonalityReflection() {
    try {
        // 모든 textarea의 내용을 합쳐서 저장 (2개 문항)
        const textareaIds = [
            'personality-reflection-view', 'reflection-text',
            'personality-reflection-view-2', 'reflection-text-2'
        ];
        
        let combinedReflection = '';
                const questionLabels = [
                    window.t ? window.t('personality.reflection.question1') : '성격 분석 결과 중 가장 놀라웠던 부분',
                    window.t ? window.t('personality.reflection.question2') : '앞으로 더 키우고 싶은 나의 모습'
                ];
        
        // 실제 존재하는 textarea들만 확인
        const firstTextarea = document.getElementById('reflection-text');
        const secondTextarea = document.getElementById('reflection-text-2');
        
        if (firstTextarea && firstTextarea.value.trim()) {
            combinedReflection += `${questionLabels[0]}: ${firstTextarea.value.trim()}\n\n`;
        }
        
        if (secondTextarea && secondTextarea.value.trim()) {
            combinedReflection += `${questionLabels[1]}: ${secondTextarea.value.trim()}\n\n`;
        }
        
        if (!combinedReflection.trim()) return;

        const reflectionContent = combinedReflection.trim();
        if (!reflectionContent) return;

        // 현재 테스트 ID 가져오기
        const urlParams = new URLSearchParams(window.location.search);
        const testId = urlParams.get('testId') || PersonalityModule.lastTestId || PersonalityModule.lastResultId;
        
        if (!testId) {
            console.log('testId가 없어 자동 저장 건너뜀');
        return;
    }
    
        // Firestore에 저장
        if (window.db && window.doc && window.updateDoc) {
            const testRef = window.doc(window.db, 'personalityResults', testId);
            await window.updateDoc(testRef, {
                reflection: reflectionContent,
                reflectionUpdatedAt: new Date().toISOString()
            });
        }

        // 로컬 스토리지에도 저장
        const reflections = JSON.parse(localStorage.getItem('personalityReflections') || '[]');
        const existingIndex = reflections.findIndex(ref => ref.testId === testId);
        
        if (existingIndex >= 0) {
            reflections[existingIndex].content = reflectionContent;
            reflections[existingIndex].timestamp = new Date().toISOString();
            console.log('🔄 기존 성찰일기 업데이트:', testId, '-', reflectionContent.length, '자');
        } else {
            reflections.push({
                content: reflectionContent,
                testId: testId,
                timestamp: new Date().toISOString()
            });
            console.log('🆕 새 성찰일기 추가:', testId, '-', reflectionContent.length, '자');
        }
        
        localStorage.setItem('personalityReflections', JSON.stringify(reflections));
        console.log('✅ 성격돋보기 성찰일기 자동 저장 완료 - 총', reflections.length, '개 기록');

    } catch (error) {
        console.error('성격돋보기 성찰일기 자동 저장 실패:', error);
    }
}

/**
 * 성찰일기 데이터 저장 (간소화 버전)
 */
function savePersonalityReflectionData(reflectionData = null) {
    // 매개변수로 전달된 데이터 사용 또는 모달에서 데이터 읽기
    let reflection;
    
    if (reflectionData) {
        // 직접 전달된 데이터 사용 (검증 후 자동 저장용)
        reflection = {
            content: reflectionData.content,
            testId: reflectionData.testId,
            timestamp: reflectionData.timestamp
        };
    } else {
        // 기존 모달 방식 (하위 호환성)
        const feeling = document.getElementById('reflection-feeling')?.value || '';
        const strength = document.getElementById('reflection-strength')?.value || '';
        const growth = document.getElementById('reflection-growth')?.value || '';
        
        if (!feeling && !strength && !growth) {
            console.warn('성찰일지 데이터가 없습니다.');
        return;
    }
    
        reflection = {
        feeling,
        strength,
        growth,
        timestamp: new Date().toISOString()
    };
    }
    
    const reflections = JSON.parse(localStorage.getItem('personalityReflections') || '[]');
    reflections.push(reflection);
    localStorage.setItem('personalityReflections', JSON.stringify(reflections));
    
    console.log('✅ 성찰일기 저장 완료:', reflection);
    
    // 모달이 있는 경우에만 닫기
    if (!reflectionData) {
    closePersonalityReflectionModal();
    }
}

/**
 * [DEPRECATED] 보고서 표시 - 더 이상 사용되지 않음
 */
function showPersonalityReport() {
    console.warn('showPersonalityReport는 더 이상 사용되지 않습니다. 결과는 학생 대시보드의 검사기록에서 확인할 수 있습니다.');
    alert('결과 출력 기능이 제거되었습니다.\n\n검사 결과는 학생 대시보드의 "검사기록" 탭에서 확인하실 수 있습니다.');
}

/**
 * [DEPRECATED] HTML 보고서 생성 - 더 이상 사용되지 않음
 */
function generatePersonalityHTMLReport(result) {
    console.warn('generatePersonalityHTMLReport는 더 이상 사용되지 않습니다.');
    return '<html><body><h1>이 기능은 더 이상 사용되지 않습니다.</h1><p>학생 대시보드의 검사기록에서 결과를 확인해주세요.</p></body></html>';
}

/**
 * 성격돋보기 재분석 - 결과만 재분석 (검사는 다시 하지 않음)
 */
async function retakePersonalityTest() {
    console.log('성격돋보기 재분석 시작');
    
    const confirmMessage = window.t ? window.t('personality.reanalysis.confirmMessage') : '🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.';
    
    if (confirm(confirmMessage)) {
        try {
            // 로딩 화면 표시
            showLoading(window.t ? window.t('personality.reanalysis.loadingMessage') : '결과를 재분석하고 있어요...');
            
            // 🔧 핵심 수정: 기존 답변 데이터 복원
            let scores;
            
            // PersonalityModule.answers가 비어있다면 저장된 데이터에서 복원
            if (!PersonalityModule.answers || PersonalityModule.answers.length === 0) {
                console.log('⚠️ PersonalityModule.answers가 비어있음, 저장된 데이터에서 복원 시도');
                
                // 현재 사용자 정보
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                
                // 저장된 검사 결과에서 최근 답변 데이터 찾기
                const savedResults = JSON.parse(localStorage.getItem('personalityResults') || '[]');
                const userResults = savedResults.filter(result => 
                    result.school === currentUser.school &&
                    result.grade === currentUser.grade &&
                    result.class === currentUser.class &&
                    result.studentNumber === currentUser.number
                );
                
                if (userResults.length > 0) {
                    // 가장 최근 결과 사용
                    const latestResult = userResults.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
                    
                    if (latestResult.answers && latestResult.answers.length > 0) {
                        console.log('✅ 저장된 답변 데이터 복원:', latestResult.answers.length, '개 답변');
                        PersonalityModule.answers = latestResult.answers;
        PersonalityModule.questions = [...PERSONALITY_QUESTIONS];
                        
                        // 복원된 데이터로 점수 계산
                        scores = calculateBig5Scores();
                        console.log('✅ 복원된 점수:', scores);
                    } else if (latestResult.scores) {
                        // 답변 데이터는 없지만 점수 데이터가 있는 경우
                        console.log('⚠️ 답변 데이터 없음, 저장된 점수 사용');
                        scores = latestResult.scores;
        } else {
                        throw new Error('저장된 검사 데이터를 찾을 수 없습니다.');
                    }
                } else {
                    throw new Error('이 학생의 검사 기록을 찾을 수 없습니다.');
                }
            } else {
                // PersonalityModule.answers가 있는 경우 기존 로직 사용
                console.log('✅ 기존 답변 데이터 사용:', PersonalityModule.answers.length, '개 답변');
                scores = calculateBig5Scores();
            }
            
            // 점수 유효성 검증
            const scoreValues = Object.values(scores);
            if (scoreValues.some(score => score === 3) && scoreValues.every(score => score === 3)) {
                console.error('❌ 모든 점수가 기본값(3)입니다. 답변 데이터에 문제가 있을 수 있습니다.');
                console.log('답변 데이터 상태:', {
                    answersLength: PersonalityModule.answers.length,
                    questionsLength: PersonalityModule.questions.length,
                    answers: PersonalityModule.answers.slice(0, 5) // 처음 5개만 로그
                });
            }
            
            // 현재 사용자 정보
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            
            // AI 분석 재생성
            let aiResults = null;
            try {
                // 딜레이 함수
                const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
                
                // 종합 성격 분석
                const comprehensiveAnalysis = await generateAIPersonalityAnalysis(scores, currentUser);
                await delay(500);
                
                // 맞춤 추천 활동
                const recommendations = await generateAIRecommendations(scores, currentUser);
                await delay(500);
                
                // 또래 관계 조언
                const friendAdvice = await generateAIFriendAdvice(scores, currentUser);
                await delay(500);
                
                // 성격 특성 상세 설명 (AI 기반 - 다국어 지원)
                const aiTraitDescriptions = await generateAITraitDescriptions(scores, currentUser);
                
                // AI 결과 통합
                aiResults = {
                    comprehensiveAnalysis,
                    recommendations,
                    friendAdvice,
                    traitDescriptions: aiTraitDescriptions
                };
                
            } catch (error) {
                console.error('AI 재분석 생성 실패:', error);
                // 폴백 분석 사용
                aiResults = {
                    comprehensiveAnalysis: generatePersonalityAnalysisFallback(scores),
                    recommendations: window.t ? window.t('personality.fallbacks.recommendations') : '성격에 맞는 다양한 활동을 통해 자신의 잠재력을 발휘하는 것이 효과적이다.',
                    friendAdvice: window.t ? window.t('personality.fallbacks.friendAdvice') : '또래와의 원만한 관계 형성을 위해 상호 이해와 협력이 중요하다.',
                    traitDescriptions: generateImprovedTraitDescriptionsFallback(scores)
                };
            }
            
            // 기본 분석 재생성 (await 추가)
            let analysis;
            try {
                analysis = await generatePersonalityAnalysis(scores);
            } catch (error) {
                console.error('기본 분석 생성 실패:', error);
                analysis = generatePersonalityAnalysisFallback(scores);
            }
            
            // 결과 저장 (재분석 결과로 업데이트) - 기존 결과 덮어쓰기
            await savePersonalityResult(scores, analysis, aiResults, true);
            
            // 결과 화면 업데이트
            const finalHtml = buildStudentBigFiveReportHTML(scores, analysis, { 
                mode: 'completed', 
                aiResults: aiResults 
            });
            
            const resultScreen = document.getElementById('personality-result');
            if (resultScreen) {
                resultScreen.innerHTML = finalHtml;
            }
            
            // 성찰일기 상호작용 설정
            setTimeout(() => {
                setupPersonalityReflectionInteractions();
            }, 100);
            
            console.log('✅ 성격돋보기 재분석 완료');
            
            // 완료 알림
            setTimeout(() => {
                alert(window.t ? window.t('personality.reanalysis.successMessage') : '📊 재분석이 완료되었습니다!\n\n새로운 분석 결과로 업데이트되었어요.');
            }, 500);
            
        } catch (error) {
            console.error('성격돋보기 재분석 오류:', error);
            const errorMessage = window.t ? window.t('personality.reanalysis.errorMessage').replace('{error}', error.message) : `재분석 중 오류가 발생했습니다: ${error.message}\n\n검사를 다시 받아보시기 바랍니다.`;
            alert(errorMessage);
        } finally {
            hideLoading();
        }
    }
}

/**
 * 성찰일지 작성 완료 검증 후 대시보드로 돌아가기
 */
function validateAndReturnToDashboardFromPersonality() {
    console.log('성격돋보기 성찰일지 검증 후 대시보드로 돌아가기');
    
    // 성찰일지 작성 확인 (최소 한 개 질문은 답변해야 함)
    const firstTextarea = document.getElementById('reflection-text');
    const secondTextarea = document.getElementById('reflection-text-2');
    let hasContent = false;
    
    if ((firstTextarea && firstTextarea.value.trim()) || 
        (secondTextarea && secondTextarea.value.trim())) {
            hasContent = true;
    }
    
    if (!hasContent) {
        alert('📝 성찰일지를 작성해야 대시보드로 돌아갈 수 있어요!\n\n검사 결과를 보고 느낀 점을 간단히라도 적어주세요.');
        // 첫 번째 텍스트 영역에 포커스
        const firstTextarea = document.getElementById('reflection-text');
        if (firstTextarea) {
            firstTextarea.focus();
        }
        return;
    }
    
    // 성찰일지가 너무 짧은 경우 (전체 내용 합쳐서 체크)
    let totalLength = 0;
    
    if (firstTextarea) {
        totalLength += firstTextarea.value.trim().length;
    }
    if (secondTextarea) {
        totalLength += secondTextarea.value.trim().length;
    }
    
    if (totalLength < 10) {
        alert('📝 성찰일지를 좀 더 자세히 작성해주세요!\n\n최소 10자 이상 적어주세요. (현재: ' + totalLength + '자)');
        const firstTextarea = document.getElementById('reflection-text');
        if (firstTextarea) firstTextarea.focus();
        return;
    }
    
    // 성찰일지 자동 저장 (현재 결과와 연결)
    try {
        const currentTestId = PersonalityModule.lastTestId || PersonalityModule.lastResultId || new Date().getTime();
        // 모든 질문의 답변을 합쳐서 저장 (2개 문항)
        let combinedContent = '';
        const questionLabels = [
            window.t ? window.t('personality.reflection.question1').replace('?', '') : '성격 분석 결과 중 가장 놀라웠던 부분',
            window.t ? window.t('personality.reflection.question2').replace('?', '') : '앞으로 더 키우고 싶은 나의 모습'
        ];
        
        // 실제 존재하는 textarea들만 확인
        const firstTextarea = document.getElementById('reflection-text');
        const secondTextarea = document.getElementById('reflection-text-2');
        
        if (firstTextarea && firstTextarea.value.trim()) {
            combinedContent += `${questionLabels[0]}: ${firstTextarea.value.trim()}\n\n`;
        }
        
        if (secondTextarea && secondTextarea.value.trim()) {
            combinedContent += `${questionLabels[1]}: ${secondTextarea.value.trim()}\n\n`;
        }
        
        savePersonalityReflectionData({
            content: combinedContent.trim(),
            testId: currentTestId,
            timestamp: new Date().toISOString()
        });
        console.log('✅ 성찰일지 자동 저장 완료 - testId:', currentTestId);
    } catch (error) {
        console.error('성찰일지 저장 실패:', error);
    }
    
    // 검사기록 새로고침 플래그 설정
    window.forceReloadTestHistory = true;
    
    // 대시보드로 돌아가기
    immediateReturnToDashboardFromPersonality();
}

/**
 * 대시보드로 돌아가기 (내부 함수)
 */
function immediateReturnToDashboardFromPersonality() {
    console.log('성격돋보기에서 대시보드로 돌아가기');
    
    // 모든 화면 숨기기
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });
    
    // 성격돋보기 모듈 숨기기
    const personalityModule = document.getElementById('personality-module');
    if (personalityModule) {
        personalityModule.classList.add('hidden');
    }
    
    // 학생 대시보드 표시
    const dashboard = document.getElementById('student-dashboard');
    if (dashboard) {
        dashboard.classList.remove('hidden');
        console.log('✅ 학생 대시보드로 화면 전환 완료');
    } else {
        console.error('❌ student-dashboard 요소를 찾을 수 없습니다');
    }
    
    // 화면 전환 후 상태 정리
    setTimeout(() => {
        // 스크롤 위치 초기화
        window.scrollTo(0, 0);
        
        // 상태 정리
        if (window.AppState) {
            window.AppState.currentScreen = 'student-dashboard';
        }
    }, 100);
}

/**
 * 모듈 화면 표시
 */
function showPersonalityModule() {
    console.log('성격돋보기 모듈 표시');
    
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });
    
    const personalityModule = document.getElementById('personality-module');
    if (personalityModule) {
        personalityModule.classList.remove('hidden');
        
        hideAllPersonalityScreens();
        document.getElementById('personality-intro').classList.remove('hidden');
        
        if (!PersonalityModule.questions.length) {
            initPersonalityModule();
        } else {
            // 이미 초기화된 경우에도 이벤트 리스너 재설정
            setupPersonalityEventListeners();
        }
    }
}

/**
 * 수정된 window.callGeminiUnified 함수 - API 오류 해결
 */
window.callGeminiUnified = async function(prompt, options = {}) {
    try {
        // window.callGeminiAPI가 있으면 사용
        if (typeof window.callGeminiAPI === 'function') {
            const apiOptions = {
                maxTokens: options.maxOutputTokens || 512,
                temperature: options.temperature,
                topK: options.topK,
                topP: options.topP
            };
            return await window.callGeminiAPI(prompt, apiOptions.maxTokens);
        }
    } catch (e) {
        console.log('callGeminiAPI 실패, 로컬 폴백 사용:', e);
    }
    
    // 직접 API 호출 (폴백)
    const apiKey = (await (window.getActiveApiKey ? window.getActiveApiKey() : Promise.resolve(null))) || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${options.model || 'gemini-2.5-flash'}:generateContent?key=${apiKey}`;
    
    // generationConfig 올바르게 구성
    const body = {
        contents: [{ 
            parts: [{ 
                text: prompt 
            }] 
        }],
        generationConfig: {
            temperature: options.temperature ?? 0.7,
            topK: options.topK ?? 40,
            topP: options.topP ?? 0.95,
            maxOutputTokens: options.maxOutputTokens ?? 512,  // 숫자 값으로 설정
            thinkingConfig: { thinkingBudget: 0 }
        }
    };
    
    try {
        const res = await fetch(url, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify(body) 
        });
        
        if (!res.ok) {
            const errorData = await res.json();
            console.error('Gemini API 오류:', errorData);
            throw new Error(`Gemini API Error: ${res.status}`);
        }
        
        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } catch (error) {
        console.error('API 호출 실패:', error);
        throw error;
    }
};

// 페이지 로드 시 이벤트 리스너 등록
document.addEventListener('DOMContentLoaded', function() {
    const personalityCard = document.querySelector('[data-module="personality"]');
    if (personalityCard) {
        personalityCard.addEventListener('click', showPersonalityModule);
    }
    
    console.log('성격돋보기 모듈 로드 완료');
});

// 전역 함수 내보내기
window.PersonalityModule = PersonalityModule;
window.initPersonalityModule = initPersonalityModule;
window.showPersonalityModule = showPersonalityModule;
window.displayPersonalityResult = displayPersonalityResult;
window.openPersonalityReflectionModal = openPersonalityReflectionModal;
window.closePersonalityReflectionModal = closePersonalityReflectionModal;
window.savePersonalityReflection = savePersonalityReflectionData;
window.savePersonalityReflectionData = savePersonalityReflectionData;
window.savePersonalityReflectionInline = savePersonalityReflectionInline;
window.retryPersonalityTest = retakePersonalityTest; // DEPRECATED - 하위 호환성용
window.retakePersonalityTest = retakePersonalityTest;
window.showPersonalityReport = showPersonalityReport; // DEPRECATED  
window.generatePersonalityHTMLReport = generatePersonalityHTMLReport; // DEPRECATED
window.immediateReturnToDashboardFromPersonality = immediateReturnToDashboardFromPersonality;
window.validateAndReturnToDashboardFromPersonality = validateAndReturnToDashboardFromPersonality;
window.handlePersonalityTestCompletion = completePersonalityTest;
window.viewPersonalityResult = viewPersonalityResult;
window.showPersonalityResult = showPersonalityResult; // 새로운 검사 완료 후 결과 표시
window.buildStudentBigFiveReportHTML = buildStudentBigFiveReportHTML;

/**
 * 교사용 성격돋보기 전문 보고서 생성
 */
async function generatePersonalityTeacherReport(testId) {
    try {
        console.log('교사용 성격돋보기 전문 보고서 생성 시작:', testId);

        // 버튼 찾기 및 상태 변경
        const generateBtn = document.querySelector(`button[onclick*="generatePersonalityTeacherReport('${testId}')"]`);
        console.log('🔍 성격돋보기 생성 버튼 찾기 결과:', generateBtn);

        if (generateBtn) {
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성중...';
            console.log('🔄 성격돋보기 버튼 상태 변경 완료');
        } else {
            console.warn('⚠️ 성격돋보기 생성 버튼을 찾을 수 없음:', testId);
        }

        // 성격돋보기 결과 조회
        const testRef = doc(window.db, "personalityResults", testId);
        const testDoc = await getDoc(testRef);

        if (!testDoc.exists()) {
            alert('성격돋보기 결과를 찾을 수 없습니다.');
            return;
        }

        const testData = testDoc.data();
        const scores = testData.scores;
        const answers = testData.answers || {};

        if (!scores) {
            alert('성격 점수 데이터를 찾을 수 없습니다.');
            return;
        }

        // 로딩 표시
        showLoading('교사용 전문 보고서를 생성하는 중...');

        // AI 기반 교육적 활용 전략 생성
        console.log('📋 AI 분석 생성 시작...');
        const aiAnalysis = await generateTeacherReportAIAnalysis(scores, testData);
        console.log('📋 AI 분석 결과:', aiAnalysis);

        // 교사용 보고서 저장
        const reportData = {
            personalityResultId: testId,
            studentInfo: {
                school: testData.school,
                grade: testData.grade,
                class: testData.class,
                number: testData.studentNumber,
                name: testData.name
            },
            scores: scores,
            answers: answers,
            aiAnalysis: aiAnalysis,
            timestamp: new Date().toISOString(),
            createdBy: window.TeacherDashboard?.teacherInfo?.name || 'Unknown'
        };

        const reportRef = await addDoc(collection(window.db, "personalityTeacherReports"), reportData);
        console.log('교사용 보고서 저장 완료:', reportRef.id);

        hideLoading();
        alert('교사용 전문 보고서가 생성되었습니다.');
        
        // 교사 대시보드 새로고침
        if (typeof showTestsOverview === 'function') {
            showTestsOverview();
        }

    } catch (error) {
        console.error('교사용 보고서 생성 오류:', error);
        hideLoading();
        
        // 버튼 상태 복구
        const generateBtn = document.querySelector(`button[onclick*="generatePersonalityTeacherReport('${testId}')"]`);
        if (generateBtn) {
            generateBtn.disabled = false;
            generateBtn.innerHTML = '📋 생성';
            console.log('🔄 성격돋보기 버튼 상태 복구 완료 (오류 발생으로 인한)');
        }
        
        alert('보고서 생성 중 오류가 발생했습니다: ' + error.message);
    }
}

/**
 * AI 기반 교육적 활용 전략 생성
 */
async function generateTeacherReportAIAnalysis(scores, testData) {
    try {
        const convertedScores = {
            extraversion: Math.round(((scores.extraversion - 1) / 4) * 100),
            agreeableness: Math.round(((scores.agreeableness - 1) / 4) * 100),
            conscientiousness: Math.round(((scores.conscientiousness - 1) / 4) * 100),
            neuroticism: Math.round(((5 - scores.neuroticism) / 4) * 100), // 정서안정성으로 역산
            openness: Math.round(((scores.openness - 1) / 4) * 100)
        };

        const prompt = `
초등교육 전문가로서 다음 학생의 Big Five 성격검사 결과를 바탕으로 교사용 전문 분석을 작성해주세요.

**학생 정보:** ${testData.name} (${testData.grade}학년 ${testData.class}반)

**Big Five 성격 점수 (100점 만점):**
- 외향성: ${convertedScores.extraversion}점
- 친화성: ${convertedScores.agreeableness}점  
- 성실성: ${convertedScores.conscientiousness}점
- 정서안정성: ${convertedScores.neuroticism}점
- 개방성: ${convertedScores.openness}점

⚠️ 점수 해석 가이드라인 ⚠️
- 0-25점: 매우 낮음 (해당 특성이 매우 약함)
- 26-45점: 낮음 (해당 특성이 약함)  
- 46-55점: 보통 (해당 특성이 평균적)
- 56-75점: 높음 (해당 특성이 강함)
- 76-100점: 매우 높음 (해당 특성이 매우 강함)

중요한 해석 예시:
- 외향성 30점: "내향적인 성격" (외향성이 낮아 조용하고 신중함)
- 정서안정성 33점: "감정이 풍부한 성격" (정서안정성이 낮아 감정 표현이 풍부함)
- 친화성 70점: "다정한 성격" (친화성이 높아 따뜻하고 배려심이 많음)

다음 4개 섹션으로 나누어 전문적으로 분석해주세요:

**1. 전체적인 성격특성**
이 학생의 Big Five 점수를 종합하여 전반적인 성격 특성을 2-3문단으로 분석해주세요. 각 영역의 점수가 어떻게 상호작용하는지, 특히 두드러지는 강점과 특성은 무엇인지 구체적으로 설명해주세요.

**2. 교실에서 예상되는 모습**  
학습 태도, 참여 방식, 친구들과의 관계 형성 패턴, 교사와의 상호작용 특성 등을 2-3문단으로 구체적으로 기술해주세요. 실제 교실 상황에서 어떤 모습을 보일지 예측해주세요.

**3. 성장가능성과 지원방향**
이 학생이 가진 잠재력과 성장 가능성을 파악하고, 효과적인 지도 방향과 접근법을 2-3문단으로 제시해주세요. 특별히 주의하거나 격려해야 할 부분도 포함해주세요.

**4. 가정연계 지원방안**
학부모와의 상담 시 활용할 수 있는 구체적인 지원방안을 4-5가지 제시해주세요. 
반드시 다음과 같은 형식으로 각 방안을 작성해주세요:

1. **방안제목**
   - 이유: (이 방안이 왜 필요한지 성격 점수를 근거로 2-3줄 설명)
   - 실행방법: (가정에서 구체적으로 어떻게 실천할지 2-3줄 설명)

2. **방안제목**
   - 이유: (이 방안이 왜 필요한지 성격 점수를 근거로 2-3줄 설명)
   - 실행방법: (가정에서 구체적으로 어떻게 실천할지 2-3줄 설명)

위 형식을 정확히 지켜서 작성해주세요. 각 번호와 **제목**, "이유:", "실행방법:" 키워드를 반드시 포함해야 합니다.

각 섹션은 교사가 학생을 이해하고 지도하는 데 실질적으로 도움이 되는 전문적이고 구체적인 내용으로 작성해주세요.
        `;

        const apiKey = await window.getActiveApiKey();
        if (!apiKey) {
            throw new Error('API 키가 설정되지 않았습니다.');
        }

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`API 응답 오류: ${response.status}`);
        }

        const data = await response.json();
        const analysisText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

        console.log('🤖 Gemini API 응답 텍스트:', analysisText);
        const parsedResult = parseAIAnalysis(analysisText);
        console.log('🔍 파싱된 결과:', parsedResult);
        
        return parsedResult;

    } catch (error) {
        console.error('AI 분석 생성 오류:', error);
        return {
            overallPersonality: 'AI 분석을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.',
            classroomBehavior: 'AI 분석을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.',
            growthPotential: 'AI 분석을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.',
            familySupport: ['AI 분석을 생성할 수 없습니다. 기본 지원방안을 사용해주세요.']
        };
    }
}

/**
 * AI 분석 결과 파싱
 */
function parseAIAnalysis(analysisText) {
    console.log('🔍 AI 분석 텍스트 파싱 시작:', analysisText.substring(0, 200) + '...');
    
    const result = {
        overallPersonality: '',
        classroomBehavior: '',
        growthPotential: '',
        familySupport: []
    };

    try {
        // 1. 전체적인 성격특성 추출
        let personalityMatch = analysisText.match(/\*\*1\.\s*전체적인\s*성격특성\*\*([\s\S]*?)(?=\*\*2\.|$)/i);
        if (!personalityMatch) {
            personalityMatch = analysisText.match(/전체적인\s*성격특성[:\s]*([\s\S]*?)(?=교실에서|$)/i);
        }
        if (personalityMatch) {
            result.overallPersonality = personalityMatch[1].trim();
            console.log('✅ 전체적인 성격특성 추출 완료');
        }

        // 2. 교실에서 예상되는 모습 추출
        let classroomMatch = analysisText.match(/\*\*2\.\s*교실에서\s*예상되는\s*모습\*\*([\s\S]*?)(?=\*\*3\.|$)/i);
        if (!classroomMatch) {
            classroomMatch = analysisText.match(/교실에서\s*예상되는\s*모습[:\s]*([\s\S]*?)(?=성장가능성|$)/i);
        }
        if (classroomMatch) {
            result.classroomBehavior = classroomMatch[1].trim();
            console.log('✅ 교실에서 예상되는 모습 추출 완료');
        }

        // 3. 성장가능성과 지원방향 추출
        let growthMatch = analysisText.match(/\*\*3\.\s*성장가능성과\s*지원방향\*\*([\s\S]*?)(?=\*\*4\.|$)/i);
        if (!growthMatch) {
            growthMatch = analysisText.match(/성장가능성과\s*지원방향[:\s]*([\s\S]*?)(?=가정연계|$)/i);
        }
        if (growthMatch) {
            result.growthPotential = growthMatch[1].trim();
            console.log('✅ 성장가능성과 지원방향 추출 완료');
        }

        // 4. 가정연계 지원방안 추출 (상세 내용 포함)
        let familyMatch = analysisText.match(/\*\*4\.\s*가정연계\s*지원방안\*\*([\s\S]*?)$/i);
        if (!familyMatch) {
            familyMatch = analysisText.match(/가정연계\s*지원방안[:\s]*([\s\S]*?)$/i);
        }
        if (familyMatch) {
            const familyContent = familyMatch[1].trim();
            console.log('🔍 가정연계 지원방안 원본 텍스트:', familyContent.substring(0, 500) + '...');
            
            // 번호로 구분된 항목들을 추출 (제목 + 이유 + 실행방법 포함)
            const supportItems = [];
            
            // 더 유연한 패턴으로 항목 추출
            const itemMatches = familyContent.match(/\d+\.\s*[\*]*[^*\n]*[\*]*[\s\S]*?(?=\d+\.\s*[\*]*|$)/g);
            
            if (itemMatches && itemMatches.length > 0) {
                console.log('📋 가정연계 항목 발견:', itemMatches.length, '개');
                
                itemMatches.forEach((item, index) => {
                    console.log(`🔍 항목 ${index + 1} 파싱:`, item.substring(0, 200) + '...');
                    
                    // 제목 추출 (더 유연한 패턴)
                    let titleMatch = item.match(/\d+\.\s*\*\*([^*]+)\*\*/);
                    if (!titleMatch) {
                        titleMatch = item.match(/\d+\.\s*([^\n-]+)/);
                    }
                    const title = titleMatch ? titleMatch[1].trim() : '';
                    
                    // 이유 부분 추출 (더 유연한 패턴)
                    const reasonMatch = item.match(/[−-]\s*이유[:\s]*([^\n-]+(?:\n(?!\s*[−-])[^\n-]*)*)/i);
                    const reason = reasonMatch ? reasonMatch[1].trim() : '';
                    
                    // 실행방법 부분 추출 (더 유연한 패턴)
                    const methodMatch = item.match(/[−-]\s*실행방법[:\s]*([^\n-]+(?:\n(?!\s*[−-])[^\n-]*)*)/i);
                    const method = methodMatch ? methodMatch[1].trim() : '';
                    
                    if (title) {
                        let fullItem = title;
                        if (reason) {
                            fullItem += `\n• 이유: ${reason}`;
                        }
                        if (method) {
                            fullItem += `\n• 실행방법: ${method}`;
                        }
                        
                        // 이유나 실행방법이 없으면 전체를 간단한 설명으로 처리
                        if (!reason && !method) {
                            // 제목 다음 내용을 설명으로 사용
                            const descMatch = item.match(/\d+\.\s*[^:\n]+[:\s]*([^\n]+(?:\n[^\d][^\n]*)*)/);
                            if (descMatch) {
                                fullItem = title + '\n• ' + descMatch[1].trim();
                            }
                        }
                        
                        supportItems.push(fullItem);
                        console.log(`✅ 항목 ${index + 1} 파싱 완료:`, fullItem.substring(0, 100) + '...');
                    }
                });
            }
            
            // 만약 새 형식으로 파싱이 안되면 기존 방식 사용
            if (supportItems.length === 0) {
                console.log('⚠️ 새 형식 파싱 실패, 폴백 방식 사용');
                const fallbackSupports = familyContent
                    .split(/\n/)
                    .filter(line => line.trim().match(/^\d+\.|\-|•/) && line.trim().length > 10)
                    .map(s => s.replace(/^\d+\.|\-|•/, '').trim())
                    .slice(0, 5);
                result.familySupport = fallbackSupports;
                console.log('📋 폴백 방식으로 추출된 항목:', fallbackSupports.length, '개');
            } else {
                result.familySupport = supportItems.slice(0, 5);
                console.log('📋 새 형식으로 추출된 항목:', supportItems.length, '개');
            }
        }

        // 기본값 설정 (추출 실패 시)
        if (!result.overallPersonality) {
            result.overallPersonality = 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.';
        }

        if (!result.classroomBehavior) {
            result.classroomBehavior = 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.';
        }

        if (!result.growthPotential) {
            result.growthPotential = 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.';
        }

        if (result.familySupport.length === 0) {
            result.familySupport = [
                '가정에서도 학교와 일관된 접근 방식을 유지해주세요.',
                '학생의 성격 특성을 이해하고 강점을 격려해주세요.',
                '규칙적인 생활 습관과 충분한 휴식 시간을 제공해주세요.',
                '학생과의 충분한 대화 시간을 갖고 감정을 공유해주세요.'
            ];
        }

    } catch (error) {
        console.error('AI 분석 파싱 오류:', error);
    }

    return result;
}

/**
 * 교사용 성격돋보기 보고서 보기
 */
async function viewPersonalityTeacherReport(testId) {
    try {
        console.log('교사용 성격돋보기 보고서 조회 시작:', testId);

        // 교사용 보고서 조회
        const reportsRef = collection(window.db, "personalityTeacherReports");
        const q = query(reportsRef, where("personalityResultId", "==", testId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            alert('교사용 보고서를 찾을 수 없습니다.');
            return;
        }

        const reportDoc = querySnapshot.docs[0];
        const reportData = reportDoc.data();

        // 교사용 보고서 표시
        displayTeacherReport(reportData);

    } catch (error) {
        console.error('교사용 보고서 조회 오류:', error);
        alert('보고서를 불러오는 중 오류가 발생했습니다: ' + error.message);
    }
}

/**
 * 교사용 보고서 표시
 */
async function displayTeacherReport(reportData) {
    // 실제 성격돋보기 검사 데이터에서 검사일 가져오기
    let testDate = 'Unknown';
    try {
        if (reportData.personalityResultId) {
            const personalityResultRef = window.doc(window.db, "personalityResults", reportData.personalityResultId);
            const personalityResultDoc = await window.getDoc(personalityResultRef);
            
            if (personalityResultDoc.exists()) {
                const personalityData = personalityResultDoc.data();
                if (personalityData.timestamp) {
                    testDate = new Date(personalityData.timestamp).toLocaleDateString('ko-KR');
                }
            }
        }
    } catch (error) {
        console.warn('성격돋보기 검사일 조회 실패:', error);
        testDate = 'Unknown';
    }
    const convertedScores = {
        extraversion: Math.round(((reportData.scores.extraversion - 1) / 4) * 100),
        agreeableness: Math.round(((reportData.scores.agreeableness - 1) / 4) * 100),
        conscientiousness: Math.round(((reportData.scores.conscientiousness - 1) / 4) * 100),
        neuroticism: Math.round(((5 - reportData.scores.neuroticism) / 4) * 100), // 정서안정성으로 역산
        openness: Math.round(((reportData.scores.openness - 1) / 4) * 100)
    };

    // 새로운 구조에서는 AI 분석이 각 섹션별로 나뉘어 표시됨
    
    const reportHTML = `
        <div class="personality-professional-report">

            <!-- 화면 헤더 -->
            <div class="compact-report-header screen-only" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 6px 30px !important; min-height: auto !important; height: auto !important; border-radius: 12px 12px 0 0;">
                <div class="compact-header-content" style="display: flex; justify-content: space-between; align-items: center; gap: 20px; min-height: auto !important;">
                    <div class="header-left">
                        <button class="btn btn-back" onclick="goBackToPersonalityList()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-arrow-back'></i> 목록으로
                        </button>
                    </div>
                    <div class="compact-header-center" style="text-align: center; flex: 1;">
                        <h1 class="compact-report-title" style="margin: 0; font-size: 1.6rem; font-weight: 700; color: white; line-height: 1.3; white-space: nowrap;">🔍 성격돋보기 교사용 전문분석 보고서</h1>
                        <div class="compact-student-info" style="margin: 12px 0 0 0; font-size: 1.1rem; font-weight: 600;">
                            <span class="student-name" style="color: #FFFFFF !important; font-size: 1.1rem !important; font-weight: 600 !important; text-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;">${reportData.studentInfo.grade}학년 ${reportData.studentInfo.class}반 ${reportData.studentInfo.number}번 ${reportData.studentInfo.name}</span>
                        </div>
                        <div class="compact-test-dates" style="margin: 12px 0 0 0; font-size: 0.9rem; color: #FFFFFF !important; display: flex; justify-content: center; gap: 15px;">
                            <span style="color: #FFFFFF !important;">검사일: ${testDate}</span>
                            <span style="color: #FFFFFF !important;">분석일: ${new Date(reportData.generatedAt || reportData.timestamp).toLocaleDateString('ko-KR')}</span>
                        </div>
                    </div>
                    <div class="header-right" style="display: flex; gap: 8px; align-items: center;">
                        <button class="btn btn-secondary" onclick="printPersonalityTeacherReport()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-printer'></i> 인쇄
                        </button>
                        <button class="btn btn-warning" onclick="regeneratePersonalityTeacherReport('${reportData.personalityResultId}')" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-refresh'></i> 재분석
                        </button>
                    </div>
                </div>
            </div>

            <!-- 인쇄용 헤더 (화면에서는 숨김) -->
            <div class="print-only-header" style="display: none;">
                <div style="text-align: center; margin-bottom: 30px; padding: 20px; border-bottom: 2px solid #333;">
                    <h1 style="margin: 0 0 10px 0; font-size: 24px; color: #333;">🔍 성격돋보기 교사용 전문분석 보고서</h1>
                    <div style="font-size: 18px; font-weight: 600; color: #666; margin-bottom: 10px;">
                        ${reportData.studentInfo.school || ''} ${reportData.studentInfo.grade}학년 ${reportData.studentInfo.class}반 ${reportData.studentInfo.number}번
                    </div>
                    <div style="font-size: 20px; font-weight: 700; color: #333; margin-bottom: 15px;">
                        ${reportData.studentInfo.name}
                    </div>
                    <div style="font-size: 14px; color: #888;">
                        <span style="margin-right: 20px;">검사일: ${testDate}</span>
                        <span>분석일: ${new Date(reportData.generatedAt || reportData.timestamp).toLocaleDateString('ko-KR')}</span>
                    </div>
                </div>
            </div>

            <!-- 메인 콘텐츠 -->
            <div class="report-content" style="padding: 8px !important;">
                <!-- 1. 전체적인 성격특성 -->
                <div class="analysis-section" style="margin-bottom: 5px !important;">
                    <div class="section-header" style="padding: 6px 12px !important;">
                        <h2 class="section-title" style="margin: 0 !important; font-size: 1.1rem !important;">🧭 1. 전체적인 성격특성</h2>
                        <div class="ai-indicator">
                            <span class="ai-badge">AI 생성</span>
                        </div>
                    </div>
                    <div class="section-content" style="padding: 0px 12px 12px 12px !important;">
                        <div class="comprehensive-analysis" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                            <div class="analysis-text" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                                ${(reportData.aiAnalysis && reportData.aiAnalysis.overallPersonality) 
                                    ? reportData.aiAnalysis.overallPersonality
                                    : 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.'
                                }
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 2. 영역별 분석 -->
                <div class="analysis-section" style="margin-bottom: 5px !important;">
                    <div class="section-header" style="padding: 6px 12px !important;">
                        <h2 class="section-title" style="margin: 0 !important; font-size: 1.1rem !important;">📊 2. 영역별 분석</h2>
                    </div>
                    <div class="section-content" style="padding: 0px 12px 12px 12px !important;">
                        <div class="profile-grid">
                            ${Object.entries(convertedScores).map(([key, score]) => {
                                const domainInfo = getDomainInfo(key);
                                const level = get7LevelCategoryForReport(score);
                                const levelText = getLevelText(level);
                                const levelInfo = get7LevelDetailedInfo(key, level, score);
                                return `
                                    <div class="profile-card ${key}">
                                        <div class="profile-header">
                                            <div class="profile-title-section">
                                                <span class="profile-icon">${domainInfo.icon}</span>
                                                <span class="profile-name">${domainInfo.name}</span>
                                            </div>
                                            <span class="profile-score-small">${score}점</span>
                                        </div>
                                        <div class="profile-level-badge ${level}">${levelText}</div>
                                        <div class="profile-bar">
                                            <div class="profile-fill" style="width: ${score}%"></div>
                                        </div>
                                        <div class="profile-details">
                                            <div class="profile-description">${levelInfo.description}</div>
                                            <div class="profile-characteristics">
                                                <strong>주요 특징:</strong>
                                                <ul>
                                                    ${levelInfo.characteristics.map(char => `<li>${char}</li>`).join('')}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- 3. 교실에서 예상되는 모습 -->
                <div class="analysis-section" style="margin-bottom: 5px !important;">
                    <div class="section-header" style="padding: 6px 12px !important;">
                        <h2 class="section-title" style="margin: 0 !important; font-size: 1.1rem !important;">🏫 3. 교실에서 예상되는 모습</h2>
                        <div class="ai-indicator">
                            <span class="ai-badge">AI 생성</span>
                        </div>
                    </div>
                    <div class="section-content" style="padding: 0px 12px 12px 12px !important;">
                        <div class="comprehensive-analysis" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                            <div class="analysis-text" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                                ${(reportData.aiAnalysis && reportData.aiAnalysis.classroomBehavior) 
                                    ? reportData.aiAnalysis.classroomBehavior
                                    : 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.'
                                }
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 4. 성장가능성과 지원방향 -->
                <div class="analysis-section" style="margin-bottom: 5px !important;">
                    <div class="section-header" style="padding: 6px 12px !important;">
                        <h2 class="section-title" style="margin: 0 !important; font-size: 1.1rem !important;">🌱 4. 성장가능성과 지원방향</h2>
                        <div class="ai-indicator">
                            <span class="ai-badge">AI 생성</span>
                        </div>
                    </div>
                    <div class="section-content" style="padding: 0px 12px 12px 12px !important;">
                        <div class="comprehensive-analysis" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                            <div class="analysis-text" style="padding: 0px 12px 12px 12px !important; margin: 0 !important;">
                                ${(reportData.aiAnalysis && reportData.aiAnalysis.growthPotential) 
                                    ? reportData.aiAnalysis.growthPotential
                                    : 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.'
                                }
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 5. 가정연계 지원방안 -->
                <div class="analysis-section" style="margin-bottom: 5px !important;">
                    <div class="section-header" style="padding: 6px 12px !important;">
                        <h2 class="section-title">🏠 5. 가정연계 지원방안</h2>
                        <div class="ai-indicator">
                            <span class="ai-badge">AI 생성</span>
                        </div>
                    </div>
                    <div class="section-content">
                        <div class="family-support-cards">
                            ${(reportData.aiAnalysis && reportData.aiAnalysis.familySupport && reportData.aiAnalysis.familySupport.length > 0) 
                                ? reportData.aiAnalysis.familySupport.slice(0, 3).map((support, index) => {
                                    // 제목, 이유, 실행방법 파싱
                                    const lines = support.split('\n');
                                    const title = lines[0].replace(/^\d+\.\s*/, '').trim();
                                    const reasonLine = lines.find(line => line.includes('이유:'));
                                    const methodLine = lines.find(line => line.includes('실행방법:'));
                                    
                                    const reason = reasonLine ? reasonLine.replace(/.*이유:\s*/, '').trim() : '';
                                    const method = methodLine ? methodLine.replace(/.*실행방법:\s*/, '').trim() : '';
                                    
                                    return `
                                        <div class="family-support-card">
                                            <div class="card-header">
                                                <div class="card-number">${index + 1}</div>
                                                <h4 class="family-card-title">${title}</h4>
                                            </div>
                                            <div class="card-content">
                                                ${reason ? `
                                                    <div class="reason-section">
                                                        <div class="section-label">💡 왜 필요한가요?</div>
                                                        <div class="section-text">${reason}</div>
                                                    </div>
                                                ` : ''}
                                                ${method ? `
                                                    <div class="method-section">
                                                        <div class="section-label">🏃‍♀️ 어떻게 실천할까요?</div>
                                                        <div class="section-text">${method}</div>
                                                    </div>
                                                ` : ''}
                                                ${!reason && !method ? `
                                                    <div class="simple-content">
                                                        <div class="section-text">${support}</div>
                                                    </div>
                                                ` : ''}
                                            </div>
                                        </div>
                                    `;
                                }).join('')
                                : `
                                    <div class="family-support-card">
                                        <div class="card-header">
                                            <div class="card-number">1</div>
                                            <h4 class="family-card-title">AI 분석 준비중</h4>
                                        </div>
                                        <div class="card-content">
                                            <div class="simple-content">
                                                <div class="section-text">AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.</div>
                                            </div>
                                        </div>
                                    </div>
                                `
                            }
                        </div>
                    </div>
                </div>

                <!-- 검사 결과 활용 안내 -->
                <div class="teacher-disclaimer">
                    <div class="disclaimer-header">
                        <span>⚠️ 검사 결과 활용 시 주의사항</span>
                    </div>
                    <div class="disclaimer-content">
                        <ul>
                            <li>본 AI 분석 결과는 학생 이해를 위한 보조자료로만 활용해주시기 바랍니다</li>
                            <li>정확한 심리진단은 자격을 갖춘 전문상담사의 직접 검사가 필요합니다</li>
                            <li>학생에게 우려사항이 발견될 경우 학교 전문상담교사나 외부 전문기관 연계를 권장합니다</li>
                            <li>검사 결과는 학급 지도 참고용으로만 사용하시고, 학생 낙인효과 방지에 주의해주세요</li>
                        </ul>
                    </div>
                </div>

                <!-- 목록으로 돌아가기 버튼 -->
                <div style="text-align: center; margin: 30px 0; padding: 20px;">
                    <button class="btn btn-primary" onclick="goBackToPersonalityList()" style="padding: 12px 30px; font-size: 1.1rem;">
                        <i class='bx bx-arrow-back'></i> 목록으로 돌아가기
                    </button>
                </div>
            </div>
        </div>
    `;

    // 현재 화면을 보고서로 교체
    const contentArea = document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
    contentArea.innerHTML = reportHTML;

    // 스크롤을 맨 위로
    window.scrollTo(0, 0);
}

/**
 * 도메인 정보 반환
 */
function getDomainInfo(key) {
    const domains = {
        'extraversion': { name: '외향성', icon: '👥' },
        'agreeableness': { name: '친화성', icon: '🤝' },
        'conscientiousness': { name: '성실성', icon: '📋' },
        'neuroticism': { name: '정서안정성', icon: '😌' },
        'openness': { name: '개방성', icon: '🎨' }
    };
    return domains[key] || { name: '기타', icon: '❓' };
}

/**
 * 레벨 텍스트 반환
 */
function getLevelText(level) {
    if (window.t) {
        return window.t(`personality.levels.${level}`) || window.t('personality.levels.average');
    }
    
    const levelTexts = {
        'very_high': '매우 높음',
        'high': '높음',
        'somewhat_high': '다소 높음',
        'average': '보통',
        'somewhat_low': '다소 낮음',
        'low': '낮음',
        'very_low': '매우 낮음'
    };
    return levelTexts[level] || '보통';
}

/**
 * AI 종합 분석 생성
 */
async function generateComprehensivePersonalityAnalysis(scores, convertedScores, answers, studentInfo) {
    try {
        const answerPatterns = analyzeAnswerPatterns(answers);
        
        const prompt = `
초등교육 전문가로서 다음 학생의 Big Five 성격검사 결과를 바탕으로 종합적인 성격 분석을 작성해주세요.

**학생 정보:** ${studentInfo.name} (${studentInfo.grade}학년 ${studentInfo.class}반)

**Big Five 성격 점수 (100점 만점):**
- 외향성: ${convertedScores.extraversion}점 (${scores.extraversion.toFixed(1)}/5.0)
- 친화성: ${convertedScores.agreeableness}점 (${scores.agreeableness.toFixed(1)}/5.0)
- 성실성: ${convertedScores.conscientiousness}점 (${scores.conscientiousness.toFixed(1)}/5.0)
- 정서안정성: ${convertedScores.neuroticism}점 (${scores.neuroticism.toFixed(1)}/5.0)
- 개방성: ${convertedScores.openness}점 (${scores.openness.toFixed(1)}/5.0)

⚠️ 점수 해석 가이드라인 ⚠️
- 0-25점: 매우 낮음 (해당 특성이 매우 약함)
- 26-45점: 낮음 (해당 특성이 약함)  
- 46-55점: 보통 (해당 특성이 평균적)
- 56-75점: 높음 (해당 특성이 강함)
- 76-100점: 매우 높음 (해당 특성이 매우 강함)

중요한 해석 예시:
- 외향성 30점: "내향적인 성격" (외향성이 낮아 조용하고 신중함)
- 정서안정성 33점: "감정이 풍부한 성격" (정서안정성이 낮아 감정 표현이 풍부함)
- 친화성 70점: "다정한 성격" (친화성이 높아 따뜻하고 배려심이 많음)

**개별 응답 패턴:** ${answerPatterns}

이 학생의 성격을 종합적으로 분석하여 다음과 같이 작성해주세요:

1. **전체적인 성격 특성** (2-3문단)
   - 5개 영역의 점수를 종합한 전반적인 성격 특성
   - 특히 두드러지는 강점과 특성
   - 각 영역 간의 상호작용과 균형

2. **교실에서의 모습** (2문단)
   - 학습 태도와 참여 방식
   - 친구들과의 관계 형성 패턴
   - 교사와의 상호작용 특성

3. **성장 가능성과 지원 방향** (2문단)
   - 이 학생이 가진 잠재력과 성장 가능성
   - 효과적인 지도 방향과 접근법
   - 특별히 주의하거나 격려해야 할 부분

전문적이고 구체적인 분석을 2000자 내외의 연속된 글로 작성해주세요. 교사가 학생을 이해하고 지도하는 데 실질적으로 도움이 되는 내용으로 구성해주세요.
        `;

        const apiKey = await window.getActiveApiKey();
        if (!apiKey) {
            return getDefaultComprehensiveAnalysis(studentInfo.name, convertedScores);
        }

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            return getDefaultComprehensiveAnalysis(studentInfo.name, convertedScores);
        }

        const data = await response.json();
        const analysisText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

        return analysisText || getDefaultComprehensiveAnalysis(studentInfo.name, convertedScores);

    } catch (error) {
        console.error('AI 종합 분석 생성 오류:', error);
        return getDefaultComprehensiveAnalysis(studentInfo.name, convertedScores);
    }
}

/**
 * 기본 종합 분석 제공
 */
function getDefaultComprehensiveAnalysis(studentName, convertedScores) {
    const maxDomain = Object.entries(convertedScores).reduce((a, b) => a[1] > b[1] ? a : b);
    const minDomain = Object.entries(convertedScores).reduce((a, b) => a[1] < b[1] ? a : b);
    
    const domainNames = {
        'extraversion': '외향성',
        'agreeableness': '친화성', 
        'conscientiousness': '성실성',
        'neuroticism': '정서안정성',
        'openness': '개방성'
    };

    return `
${studentName} 학생의 성격검사 결과를 종합적으로 분석해보면, 특히 ${domainNames[maxDomain[0]]} 영역에서 높은 점수(${maxDomain[1]}점)를 보이며 이는 학생의 주요 강점으로 나타납니다. 반면 ${domainNames[minDomain[0]]} 영역은 상대적으로 낮은 점수(${minDomain[1]}점)를 보여 이 부분에 대한 이해와 지원이 필요함을 시사합니다.

전반적으로 이 학생은 균형잡힌 성격 특성을 가지고 있으며, 각 영역의 점수 분포를 통해 학생만의 독특한 성격 프로필을 확인할 수 있습니다. 이러한 특성들이 조화롭게 발현될 때 학생의 잠재력이 최대한 발휘될 것으로 예상됩니다.

교실에서 이 학생은 자신의 성격 특성에 따라 다양한 모습을 보일 것으로 예상됩니다. 높은 ${domainNames[maxDomain[0]]} 특성으로 인해 관련된 활동이나 상황에서 적극적이고 긍정적인 참여를 보일 가능성이 높습니다. 친구들과의 관계에서도 이러한 특성이 긍정적으로 작용하여 조화로운 관계 형성에 도움이 될 것입니다.

학습 지도 시에는 학생의 강점인 ${domainNames[maxDomain[0]]} 특성을 활용한 접근법이 효과적일 것입니다. 동시에 상대적으로 낮은 ${domainNames[minDomain[0]]} 영역에 대해서는 학생이 부담을 느끼지 않도록 단계적이고 지지적인 접근이 필요합니다. 이를 통해 학생의 전인적 성장을 도모할 수 있을 것입니다.
    `.trim();
}

/**
 * 목록으로 돌아가기
 */
function goBackToPersonalityList() {
    // 교사 대시보드의 검사결과 탭으로 돌아가기
    if (typeof showTestsOverview === 'function') {
        showTestsOverview();
    } else if (typeof showScreen === 'function') {
        showScreen('teacher-dashboard');
        setTimeout(() => {
            if (window.TeacherDashboard && typeof window.TeacherDashboard.showTab === 'function') {
                window.TeacherDashboard.showTab('tests');
            }
        }, 100);
    }
}

/**
 * 보고서용 Big Five 7단계 하드코딩 분석 생성
 */
function generateBigFive7LevelAnalysisForReport(scores, convertedScores) {
    const analysis = {};
    
    // 각 영역별 7단계 분석
    const domains = [
        { key: 'extraversion', name: '외향성', icon: '👥' },
        { key: 'agreeableness', name: '친화성', icon: '🤝' },
        { key: 'conscientiousness', name: '성실성', icon: '📋' },
        { key: 'neuroticism', name: '정서안정성', icon: '😌' },
        { key: 'openness', name: '개방성', icon: '🎨' }
    ];

    domains.forEach(domain => {
        const score = convertedScores[domain.key];
        const level = get7LevelCategoryForReport(score);
        const levelInfo = get7LevelDetailedInfo(domain.key, level, score);
        
        analysis[domain.key] = {
            name: domain.name,
            icon: domain.icon,
            score: score,
            level: level,
            levelText: levelInfo.levelText,
            description: levelInfo.description,
            characteristics: levelInfo.characteristics
        };
    });

    return analysis;
}

/**
 * 7단계 카테고리 결정 (보고서용)
 */
function get7LevelCategoryForReport(score) {
    if (score >= 90) return 'very_high';
    if (score >= 75) return 'high';
    if (score >= 60) return 'somewhat_high';
    if (score >= 40) return 'average';
    if (score >= 25) return 'somewhat_low';
    if (score >= 10) return 'low';
    return 'very_low';
}

/**
 * 상세한 7단계별 정보 제공
 */
function get7LevelDetailedInfo(domain, level, score) {
    const getLevelText = (level) => {
        if (window.t) {
            return window.t(`personality.levels.${level}`) || window.t('personality.levels.average');
        }
        
        const levelTexts = {
            'very_high': '매우 높음',
            'high': '높음',
            'somewhat_high': '다소 높음',
            'average': '보통',
            'somewhat_low': '다소 낮음',
            'low': '낮음',
            'very_low': '매우 낮음'
        };
        return levelTexts[level] || '보통';
    };

    // 도메인별 상세 분석 데이터
    const domainAnalysis = {
        'extraversion': {
            descriptions: {
                'very_high': '매우 활발하고 사교적인 성향이 극도로 강하게 나타나는 학생입니다. 그룹 활동에서 자연스럽게 리더 역할을 맡으며, 새로운 사람들과 만나는 것을 매우 즐깁니다. 에너지가 넘치고 적극적이어서 다양한 활동에 적극 참여하는 모습을 보입니다. 학습면에서는 토론이나 발표 활동을 특히 좋아하며, 협력 학습에서 뛰어난 능력을 발휘합니다. 다만 혼자 하는 활동이나 조용한 환경에서는 집중력이 떨어질 수 있어 적절한 균형이 필요합니다. 사회적 에너지를 학습 동기로 활용하면 높은 성과를 기대할 수 있으며, 학급의 긍정적인 분위기 조성에 크게 기여하는 특성을 가지고 있습니다.',
                'high': '활발하고 사교적인 성향을 보이는 학생입니다. 친구들과 어울리기를 좋아하고 그룹 활동에서 적극적으로 참여합니다. 발표나 토론 활동을 즐기며 새로운 환경에 잘 적응하는 편입니다. 교실에서는 자신의 의견을 적극적으로 표현하고, 다른 학생들과의 상호작용을 통해 학습 효과를 높입니다. 협동 학습이나 프로젝트 활동에서 좋은 성과를 보이며, 긍정적인 에너지로 학급 분위기를 밝게 만드는 역할을 합니다. 간혹 충동적인 면이 있을 수 있어 신중함을 기를 필요가 있으며, 다양한 참여 기회를 제공하면 더욱 발전할 수 있습니다.',
                'somewhat_high': '평균보다 사교적이고 활발한 편인 학생입니다. 친구들과 함께 있는 것을 좋아하지만 때로는 혼자만의 시간도 필요로 합니다. 적당히 적극적이면서도 신중한 면을 보입니다. 학습 활동에서는 그룹 활동과 개별 활동 모두에 잘 참여하며, 상황에 따라 리더 역할을 하기도 하고 팔로워 역할을 하기도 합니다. 균형잡힌 성향으로 다양한 학습 방법에 적응할 수 있으며, 친구들과의 관계에서도 안정적인 모습을 보입니다. 자신만의 학습 리듬을 가지고 있어 개별적인 관심과 지원이 효과적입니다.',
                'average': '사교적인 면과 내향적인 면이 적절히 균형을 이루고 있는 학생입니다. 상황에 따라 적극적으로 나서기도 하고 뒤에서 관찰하기도 합니다. 다양한 활동에 적당히 참여하는 편입니다. 이러한 균형잡힌 성향은 다양한 학습 환경에 유연하게 적응할 수 있는 장점이 있습니다. 개별 학습과 협동 학습 모두에서 무난한 성과를 보이며, 필요에 따라 리더십을 발휘하거나 팀워크를 중시하는 모습을 보입니다. 다양한 접근 방법을 통해 학습 동기를 유발할 수 있으며, 안정적인 학습 환경 조성에 기여합니다.',
                'somewhat_low': '다소 조용하고 신중한 성향을 보이는 학생입니다. 소수의 친한 친구들과 깊은 관계를 선호하며, 큰 그룹보다는 작은 모임을 편안해합니다. 관찰하는 것을 먼저 하고 행동하는 편입니다. 학습면에서는 신중하고 깊이 있는 사고를 하며, 개별 학습이나 소규모 그룹 활동에서 더 좋은 성과를 보입니다. 발표나 대규모 토론보다는 글쓰기나 연구 활동을 선호할 수 있으며, 충분한 준비 시간을 주면 우수한 결과를 보여줍니다. 점진적인 참여 기회를 제공하여 자신감을 키워주는 것이 중요합니다.',
                'low': '조용하고 내향적인 성향이 강한 학생입니다. 혼자만의 시간을 중요하게 생각하며, 소수의 친구들과 깊이 있는 관계를 맺는 것을 선호합니다. 새로운 환경에 적응하는 데 시간이 필요합니다. 학습 특성상 개별 학습을 선호하며, 깊이 있는 사고와 집중력이 뛰어납니다. 즉석 발표보다는 사전 준비된 활동에서 더 좋은 성과를 보이며, 창의적이고 독창적인 아이디어를 가지고 있는 경우가 많습니다. 강요하지 않는 자연스러운 참여 기회를 제공하고, 개별적인 관심과 격려가 필요합니다.',
                'very_low': '매우 조용하고 내성적인 성향을 보이는 학생입니다. 대인관계에서 극도로 신중하며, 혼자만의 시간을 매우 중요하게 여깁니다. 사회적 상황에서 에너지 소모가 크고 회복 시간이 많이 필요합니다. 학습면에서는 독립적이고 자기주도적인 학습을 선호하며, 충분한 시간을 두고 깊이 있게 탐구하는 것을 좋아합니다. 강제적인 참여보다는 자발적인 참여 기회를 기다리며, 안전하고 편안한 환경에서 최고의 잠재력을 발휘합니다. 개별적인 관심과 세심한 배려가 특히 중요하며, 작은 성취에 대한 인정과 격려가 큰 동기가 됩니다.'
            },
            characteristics: {
                'very_high': ['극도로 활발하고 에너지 넘침', '자연스러운 리더십 발휘', '새로운 사람들과 쉽게 친해짐', '자극적인 활동 추구', '긍정적 감정 표현이 풍부'],
                'high': ['활발하고 사교적', '그룹 활동 선호', '적극적 참여', '발표와 토론 즐김', '새로운 환경 적응력 좋음'],
                'somewhat_high': ['적당히 사교적', '상황에 따른 적극성', '균형잡힌 사회성', '선택적 참여', '안정된 대인관계'],
                'average': ['균형잡힌 사회성', '상황 적응적', '중간 정도의 활동성', '적절한 참여도', '안정적인 관계 형성'],
                'somewhat_low': ['신중하고 조용함', '소수 친구 선호', '관찰 후 행동', '깊이 있는 관계 추구', '안정된 환경 선호'],
                'low': ['내향적 성향', '혼자만의 시간 중시', '소수 관계 선호', '신중한 접근', '깊은 사고 과정'],
                'very_low': ['매우 내향적', '개인 활동 선호', '조용한 환경 추구', '신중한 관계 형성', '깊은 내면 세계']
            }
        },
        'agreeableness': {
            descriptions: {
                'very_high': '타인에 대한 배려와 협력 정신이 매우 뛰어난 학생입니다. 갈등 상황에서 중재자 역할을 자연스럽게 맡으며, 다른 사람의 감정에 매우 민감하게 반응합니다. 학습면에서는 협동 학습에서 탁월한 능력을 보이며, 모든 학생이 참여할 수 있도록 배려하는 모습을 보입니다. 때로는 자신의 의견보다 다른 사람의 의견을 우선시하여 자기주장이 부족할 수 있어, 균형잡힌 참여를 유도하는 것이 중요합니다. 학급의 화합과 긍정적인 분위기 조성에 매우 중요한 역할을 하는 학생입니다.',
                'high': '다른 사람을 잘 배려하고 협력적인 성향을 보이는 학생입니다. 갈등을 피하려고 노력하며, 친구들과의 화합을 중시합니다. 학습 활동에서는 팀워크를 중시하고, 다른 학생들의 의견을 존중하며 함께 문제를 해결하려고 노력합니다. 도움이 필요한 친구들을 적극적으로 도우며, 학급 내에서 따뜻하고 지지적인 분위기를 만드는 데 기여합니다. 때로는 갈등 회피 성향으로 인해 중요한 문제 제기를 망설일 수 있어, 건설적인 의견 표현을 격려하는 것이 필요합니다.',
                'somewhat_high': '평균보다 배려심이 있고 협력적인 학생입니다. 대부분의 상황에서 타인과 잘 어울리지만, 때로는 자신의 의견도 분명히 표현합니다. 학습면에서는 협력과 개별 작업 모두에서 균형잡힌 모습을 보이며, 필요에 따라 리더십을 발휘하기도 합니다. 친구들과의 관계에서 안정적이고 신뢰할 수 있는 모습을 보이며, 갈등 상황에서도 합리적인 해결책을 찾으려고 노력합니다. 자신의 의견과 타인의 의견을 조화롭게 조율하는 능력이 있습니다.',
                'average': '배려심과 자기주장이 적절히 균형을 이루고 있는 학생입니다. 상황에 따라 협력적이기도 하고 경쟁적이기도 합니다. 학습 환경에서는 다양한 접근 방식을 활용할 수 있으며, 개별 학습과 협동 학습 모두에서 적절한 성과를 보입니다. 친구들과의 관계에서도 균형잡힌 모습을 보이며, 필요에 따라 배려하거나 자기주장을 하는 유연성을 가지고 있습니다. 다양한 학습 상황과 인간관계에 잘 적응하는 특성을 보입니다.',
                'somewhat_low': '자신의 의견과 이익을 우선시하는 경향이 있는 학생입니다. 경쟁적인 상황에서 적극적으로 자신을 드러냅니다. 학습면에서는 개별 성취를 중시하며, 자신의 목표 달성에 집중하는 모습을 보입니다. 효율성과 성과를 중시하여 과제를 체계적으로 수행하며, 직설적이고 명확한 의사소통을 선호합니다. 때로는 타인의 감정이나 상황을 충분히 고려하지 않을 수 있어, 협력의 중요성과 공감 능력을 기르는 지도가 필요합니다.',
                'low': '독립적이고 경쟁적인 성향이 강한 학생입니다. 자신의 목표 달성을 우선시하며, 직접적이고 솔직한 의사소통을 선호합니다. 학습면에서는 개인적인 성취에 매우 집중하며, 경쟁적인 환경에서 좋은 성과를 보입니다. 자신의 의견을 분명하게 표현하고, 문제 해결에 있어서 효율적인 접근을 선호합니다. 리더십 역할을 선호하며, 명확한 목표와 계획을 가지고 행동하는 특성이 있습니다. 협력과 배려의 가치를 이해할 수 있도록 다양한 경험을 제공하는 것이 중요합니다.',
                'very_low': '매우 독립적이고 자기중심적인 성향을 보이는 학생입니다. 경쟁에서 이기는 것을 중시하며, 매우 직설적인 표현을 사용합니다. 학습면에서는 개인의 성취와 목표 달성에 극도로 집중하며, 자신의 방식으로 문제를 해결하는 것을 선호합니다. 타인의 의도에 대해 의심을 가질 수 있으며, 매우 솔직하고 직접적인 피드백을 제공합니다. 강한 의지력과 독립성을 가지고 있지만, 협력과 공감의 중요성을 이해하고 사회적 기술을 발전시킬 수 있도록 체계적인 지원이 필요합니다.'
            },
            characteristics: {
                'very_high': ['극도로 배려심 많음', '뛰어난 공감 능력', '자연스러운 중재자', '도움 주기 좋아함', '화합 추구'],
                'high': ['배려심과 협력성', '좋은 공감 능력', '갈등 회피 성향', '친구들과 화합', '따뜻한 성격'],
                'somewhat_high': ['적당한 배려심', '균형잡힌 협력성', '상황 적응적 공감', '조화로운 관계', '온화한 성격'],
                'average': ['균형잡힌 배려심', '적절한 자기주장', '상황별 협력', '보통 수준 공감', '중립적 태도'],
                'somewhat_low': ['자기주장 강함', '경쟁적 성향', '효율성 중시', '직설적 표현', '독립적 성격'],
                'low': ['독립적 성향', '경쟁 지향적', '의심 많음', '직접적 소통', '목표 지향적'],
                'very_low': ['극도로 독립적', '매우 경쟁적', '의구심 많음', '매우 직설적', '자기중심적']
            }
        },
        'conscientiousness': {
            descriptions: {
                'very_high': '매우 뛰어난 자기통제력과 조직력을 보이는 학생입니다. 계획을 세우고 실행하는 능력이 탁월하며, 책임감이 매우 강합니다. 학습면에서는 체계적이고 계획적인 접근을 통해 우수한 성과를 거두며, 과제를 철저하고 완벽하게 수행하려고 노력합니다. 시간 관리 능력이 뛰어나고 자기 주도적 학습이 가능하며, 목표 달성을 위해 꾸준히 노력하는 모습을 보입니다. 때로는 완벽주의 성향으로 인해 스트레스를 받을 수 있어, 적절한 휴식과 유연성을 기르는 것이 중요합니다.',
                'high': '체계적이고 신뢰할 수 있는 성향을 보이는 학생입니다. 맡은 일을 끝까지 해내려는 의지가 강하고, 계획적으로 일을 처리합니다. 학습 활동에서는 일정한 계획에 따라 꾸준히 학습하며, 주어진 과제에 대해 책임감 있게 접근합니다. 규칙을 잘 준수하고 다른 학생들에게 모범이 되는 행동을 보이며, 학급 운영에도 적극적으로 기여합니다. 강한 의지력으로 어려운 과제도 끝까지 완수하려고 노력하는 특성을 가지고 있습니다.',
                'somewhat_high': '평균보다 조직적이고 계획적인 편인 학생입니다. 대부분의 과제를 성실히 수행하지만, 때로는 융통성도 보입니다. 학습면에서는 안정적이고 지속적인 노력을 보이며, 적절한 계획을 세워 실행하는 능력이 있습니다. 책임감 있게 행동하면서도 상황에 따라 유연하게 대응할 수 있는 균형잡힌 특성을 보입니다. 자기 관리 능력이 있으며, 주어진 역할을 성실히 수행하는 믿을 만한 학생입니다.',
                'average': '계획성과 자발성이 적절히 균형을 이루고 있는 학생입니다. 상황에 따라 체계적이기도 하고 즉흥적이기도 합니다. 학습 환경에서는 다양한 접근 방식을 활용할 수 있으며, 필요에 따라 계획적으로 행동하거나 유연하게 대응하는 능력을 보입니다. 적당한 수준의 자기통제력을 가지고 있으며, 과제 수행에서도 무난한 성과를 보입니다. 다양한 학습 스타일에 적응할 수 있는 유연성을 가지고 있습니다.',
                'somewhat_low': '다소 즉흥적이고 융통성 있는 성향을 보이는 학생입니다. 엄격한 계획보다는 상황에 맞춰 유연하게 대응하는 것을 선호합니다. 학습면에서는 창의적이고 자유로운 접근을 선호하며, 흥미 있는 활동에서는 높은 집중력을 보입니다. 규칙이나 제약보다는 자유로운 환경에서 더 좋은 성과를 보이며, 새로운 아이디어나 방법을 시도하는 것을 좋아합니다. 체계적인 지원과 함께 자율성을 인정해주는 것이 효과적입니다.',
                'low': '자유롭고 즉흥적인 성향이 강한 학생입니다. 엄격한 규칙이나 계획에 얽매이는 것을 불편해하며, 창의적이고 유연한 접근을 선호합니다. 학습면에서는 흥미와 관심에 따라 몰입도가 크게 달라지며, 자유로운 탐구 활동에서 뛰어난 능력을 발휘할 수 있습니다. 창의성과 독창성이 높아 새로운 아이디어를 제시하는 능력이 뛰어나며, 틀에 박힌 방식보다는 혁신적인 접근을 선호합니다. 개별적 관심사를 활용한 맞춤형 학습 접근이 필요합니다.',
                'very_low': '매우 자유롭고 즉흥적인 성향을 보이는 학생입니다. 계획이나 규칙에 구속받는 것을 극도로 싫어하며, 완전히 자유로운 환경에서 최고의 능력을 발휘합니다. 학습면에서는 흥미 위주의 자유로운 탐구를 선호하며, 창의적이고 독창적인 사고 능력이 매우 뛰어납니다. 전통적인 구조화된 학습보다는 개방적이고 유연한 학습 환경을 필요로 하며, 자신만의 독특한 방식으로 문제를 해결하는 능력이 있습니다. 개별화된 접근과 충분한 자율성 제공이 매우 중요합니다.'
            },
            characteristics: {
                'very_high': ['극도로 조직적', '완벽주의 성향', '뛰어난 자기통제', '강한 책임감', '체계적 접근'],
                'high': ['조직적이고 계획적', '신뢰할 수 있음', '강한 의지력', '규칙 준수', '목표 지향적'],
                'somewhat_high': ['적당히 계획적', '균형잡힌 접근', '적절한 책임감', '유연한 조직력', '안정적 수행'],
                'average': ['균형잡힌 계획성', '상황 적응적', '보통 자기통제', '적절한 융통성', '중간 수준 조직력'],
                'somewhat_low': ['다소 즉흥적', '융통성 있음', '창의적 접근', '자유로운 사고', '유연한 대응'],
                'low': ['즉흥적 성향', '자유로운 태도', '창의성 높음', '규칙 거부감', '유연한 사고'],
                'very_low': ['극도로 즉흥적', '완전 자유추구', '매우 창의적', '규칙 극도 거부', '무제한 융통성']
            }
        },
        'neuroticism': {
            descriptions: {
                'very_high': '매우 안정적이고 차분한 정서 상태를 유지하는 학생입니다. 스트레스 상황에서도 흔들리지 않고 냉정함을 유지합니다. 학습면에서는 시험이나 발표 등의 긴장 상황에서도 안정된 모습을 보이며, 어려운 과제나 도전적인 상황을 침착하게 받아들입니다. 감정 조절 능력이 뛰어나 다른 학생들에게 안정감을 주는 역할을 하며, 갈등 상황에서도 냉정한 판단을 할 수 있습니다. 지속적으로 긍정적인 태도를 유지하여 학급 분위기에 좋은 영향을 미치며, 어려운 상황에서도 해결책을 찾으려는 의지를 보입니다.',
                'high': '정서적으로 안정적이고 스트레스에 잘 대처하는 학생입니다. 부정적인 감정을 적절히 조절할 수 있으며, 대부분의 상황에서 침착함을 유지합니다. 학습 활동에서는 실패나 어려움에 직면해도 좌절하지 않고 꾸준히 노력하는 모습을 보입니다. 감정 관리 능력이 좋아 친구들과의 관계에서도 안정적인 모습을 보이며, 갈등 상황에서 중재 역할을 할 수 있습니다. 긍정적인 태도로 학습에 임하며, 스트레스 상황에서도 적절한 대처 방법을 찾아 실행하는 능력이 있습니다.',
                'somewhat_high': '평균보다 정서적으로 안정된 편인 학생입니다. 일반적인 스트레스 상황에서는 잘 대처하지만, 매우 어려운 상황에서는 약간의 동요를 보일 수 있습니다. 학습면에서는 대부분의 상황에서 침착하게 과제를 수행하며, 적당한 수준의 스트레스는 오히려 동기 부여가 되기도 합니다. 감정 조절 능력이 있어 친구들과의 관계에서 안정적인 모습을 보이며, 일반적인 학교 생활에서는 큰 어려움 없이 적응합니다. 가끔 예상치 못한 상황에서는 당황할 수 있지만, 곧 회복하는 탄력성을 가지고 있습니다.',
                'average': '정서적 안정성과 민감성이 적절히 균형을 이루고 있는 학생입니다. 상황에 따라 감정의 기복이 있을 수 있으나 정상적인 범위 내에서 조절됩니다. 학습 환경에서는 스트레스 상황에 대한 반응이 상황에 따라 다르게 나타나며, 적절한 지원이 있을 때 더 안정된 모습을 보입니다. 감정 표현이 자연스럽고 솔직하여 주변 사람들이 쉽게 공감할 수 있으며, 일반적인 학교 생활에서 평균적인 적응력을 보입니다. 감정 조절 방법을 배우고 연습할 수 있는 기회를 제공하면 도움이 됩니다.',
                'somewhat_low': '다소 예민하고 스트레스에 민감한 편인 학생입니다. 부정적인 감정을 경험하기 쉽고, 어려운 상황에서 불안을 느낄 수 있습니다. 학습면에서는 시험이나 발표 등의 평가 상황에서 긴장하기 쉬우며, 실패에 대한 두려움을 가질 수 있습니다. 예민한 감수성을 가지고 있어 다른 사람의 감정이나 분위기에 쉽게 영향을 받을 수 있습니다. 적절한 격려와 지지가 있을 때 안정감을 찾으며, 감정 조절 방법을 배우면 크게 향상될 수 있습니다. 세심한 관찰과 개별적인 관심이 필요한 학생입니다.',
                'low': '정서적으로 민감하고 스트레스에 취약한 편인 학생입니다. 부정적인 감정을 자주 경험하며, 걱정이나 불안을 느끼기 쉽습니다. 학습면에서는 스트레스 상황에서 위축되거나 회피하는 경향을 보일 수 있으며, 자신감 부족으로 인해 능력을 충분히 발휘하지 못할 수 있습니다. 예민한 성격으로 인해 작은 변화나 갈등에도 크게 반응할 수 있어, 안정적이고 예측 가능한 환경이 필요합니다. 감정적인 지지와 이해, 그리고 점진적인 스트레스 관리 훈련이 매우 중요하며, 개별적인 관심과 배려가 필요합니다.',
                'very_low': '매우 예민하고 정서적으로 불안정한 상태를 보이는 학생입니다. 작은 자극에도 강한 스트레스 반응을 보이며, 전문적인 관심과 지원이 필요할 수 있습니다. 학습면에서는 스트레스 상황을 극도로 회피하려 하며, 감정적인 어려움으로 인해 학습에 집중하기 어려울 수 있습니다. 매우 세심한 배려와 안전한 환경이 필요하며, 단계적이고 점진적인 접근을 통해 자신감을 회복할 수 있도록 도와야 합니다. 전문가의 도움과 함께 체계적인 감정 조절 프로그램이 필요하며, 지속적인 관찰과 지원이 매우 중요한 학생입니다.'
            },
            characteristics: {
                'very_high': ['극도로 안정적', '뛰어난 감정 조절', '강한 스트레스 내성', '높은 회복력', '지속적 긍정성'],
                'high': ['정서적 안정', '좋은 스트레스 대처', '적절한 감정 조절', '회복력 있음', '대체로 긍정적'],
                'somewhat_high': ['비교적 안정', '일반적 스트레스 대처', '균형잡힌 감정', '적당한 회복력', '보통 긍정적'],
                'average': ['보통 안정성', '상황별 스트레스 반응', '적절한 감정 기복', '평균 회복력', '중립적 감정'],
                'somewhat_low': ['다소 예민함', '스트레스 민감', '감정 변화 있음', '회복 시간 필요', '가끔 부정적'],
                'low': ['정서적 민감', '스트레스 취약', '감정 조절 어려움', '회복력 부족', '자주 부정적'],
                'very_low': ['극도로 민감', '매우 높은 스트레스 반응', '감정 조절 매우 어려움', '회복 매우 어려움', '지속적 부정성']
            }
        },
        'openness': {
            descriptions: {
                'very_high': '새로운 경험과 아이디어에 매우 개방적이며 강한 호기심을 보이는 학생입니다. 창의적이고 독창적인 사고를 하며, 예술적 감각이 뛰어납니다. 학습면에서는 다양한 주제에 폭넓은 관심을 보이며, 기존의 방식에 얽매이지 않고 새로운 접근 방법을 시도합니다. 상상력이 풍부하고 추상적 사고 능력이 뛰어나며, 창의적 표현 활동에서 탁월한 능력을 발휘합니다. 다양한 문화와 예술 분야에 깊은 관심을 보이며, 혁신적인 아이디어를 제시하는 능력이 있습니다. 때로는 너무 이상적이거나 현실적이지 못한 접근을 할 수 있어, 실용성과의 균형을 잡는 지도가 필요합니다.',
                'high': '새로운 것에 대한 호기심이 많고 창의적인 성향을 보이는 학생입니다. 다양한 분야에 관심이 많으며, 예술이나 문화 활동을 즐깁니다. 학습 활동에서는 창의적인 과제나 프로젝트에서 뛰어난 아이디어를 제시하며, 다양한 관점에서 문제를 바라보는 능력이 있습니다. 상상력이 풍부하고 호기심이 많아 새로운 학습 영역에 적극적으로 도전합니다. 문화적 활동이나 예술 분야에서 재능을 보일 가능성이 높으며, 창의적 표현을 통해 자신의 생각을 효과적으로 전달할 수 있습니다.',
                'somewhat_high': '평균보다 호기심이 많고 새로운 경험에 관심을 보이는 학생입니다. 창의적인 활동을 어느 정도 즐기며, 새로운 아이디어에 대해 열린 마음을 가지고 있습니다. 학습면에서는 다양한 방법으로 접근하는 것을 좋아하며, 창의적인 과제에서 적당한 수준의 참여를 보입니다. 새로운 것에 대한 관심과 기존 방식에 대한 신뢰가 균형을 이루고 있어, 안정적이면서도 혁신적인 학습 태도를 보입니다. 문화적 활동에 관심을 보이며, 적절한 수준의 상상력과 창의성을 발휘합니다.',
                'average': '새로운 경험에 대한 개방성과 전통적 선호가 균형을 이루고 있는 학생입니다. 상황에 따라 창의적이기도 하고 실용적이기도 합니다. 학습 환경에서는 다양한 접근 방식을 상황에 맞게 선택할 수 있으며, 새로운 방법과 기존 방법 모두를 적절히 활용합니다. 창의적인 활동과 실용적인 활동 모두에서 무난한 성과를 보이며, 호기심과 신중함이 적절히 조화를 이룹니다. 균형잡힌 접근으로 다양한 학습 상황에 잘 적응하는 특성을 보입니다.',
                'somewhat_low': '실용적이고 현실적인 접근을 선호하는 학생입니다. 검증된 방법이나 전통적인 방식을 더 신뢰하며, 구체적이고 실질적인 것을 좋아합니다. 학습면에서는 명확하고 체계적인 방법을 선호하며, 실용적 가치가 있는 학습 내용에 더 높은 관심을 보입니다. 안정적이고 확실한 것을 선호하여 새로운 시도보다는 검증된 방법으로 과제를 수행하는 경향이 있습니다. 현실적이고 구체적인 목표를 설정하고 체계적으로 접근하는 능력이 뛰어나며, 실무적 역량이 높은 특성을 보입니다.',
                'low': '보수적이고 전통적인 성향이 강한 학생입니다. 익숙한 것을 선호하고 새로운 변화에 대해 신중한 태도를 보입니다. 학습면에서는 기존의 검증된 방법을 선호하며, 안정적이고 예측 가능한 학습 환경에서 더 좋은 성과를 보입니다. 체계적이고 단계적인 접근을 선호하며, 급진적인 변화보다는 점진적인 개선을 선호합니다. 전통적 가치를 중시하고 실용적인 접근을 선호하는 특성이 있으며, 안정된 환경에서 자신의 능력을 충분히 발휘할 수 있습니다.',
                'very_low': '매우 보수적이고 전통을 중시하는 성향을 보이는 학생입니다. 새로운 것에 대한 거부감이 강하고, 익숙하고 안전한 것만을 선호합니다. 학습면에서는 기존의 방법과 규칙을 철저히 준수하는 것을 선호하며, 예측 가능하고 안정된 학습 환경을 필요로 합니다. 변화에 대한 적응이 어려울 수 있어 충분한 시간과 준비가 필요하며, 단계적이고 점진적인 접근이 효과적입니다. 전통적인 가치와 방법에 대한 강한 신뢰를 가지고 있으며, 안정적이고 체계적인 환경에서 최고의 능력을 발휘하는 특성을 보입니다.'
            },
            characteristics: {
                'very_high': ['극도로 창의적', '강한 호기심', '뛰어난 상상력', '예술적 감각', '추상적 사고'],
                'high': ['창의적 사고', '많은 호기심', '상상력 풍부', '문화적 관심', '새로운 아이디어 수용'],
                'somewhat_high': ['적당한 창의성', '보통 호기심', '적절한 상상력', '어느 정도 문화적 관심', '열린 마음'],
                'average': ['균형잡힌 창의성', '상황별 호기심', '보통 상상력', '적당한 문화 관심', '선택적 개방성'],
                'somewhat_low': ['실용적 사고', '제한적 호기심', '현실적 접근', '전통 선호', '신중한 태도'],
                'low': ['보수적 사고', '낮은 호기심', '전통적 접근', '익숙한 것 선호', '변화 저항'],
                'very_low': ['매우 보수적', '극도로 낮은 호기심', '전통 고수', '새로운 것 거부', '강한 변화 저항']
            }
        }
    };

    const domainData = domainAnalysis[domain] || domainAnalysis['extraversion'];
    
    return {
        levelText: getLevelText(level),
        description: domainData.descriptions[level] || '분석 중입니다.',
        characteristics: domainData.characteristics[level] || ['분석 중', '준비 중', '로딩 중']
    };
}

/**
 * 성격돋보기 교사용 보고서 재분석
 */
async function regeneratePersonalityTeacherReport(testId) {
    try {
        console.log('성격돋보기 교사용 보고서 재분석 시작:', testId);

        // 확인 메시지
        if (!confirm('교사용 보고서를 재분석하시겠습니까?\n기존 보고서는 새로운 분석 결과로 덮어쓰여집니다.')) {
            return;
        }

        // 재분석 버튼 찾기 및 상태 변경
        const regenerateBtn = document.querySelector(`button[onclick*="regeneratePersonalityTeacherReport('${testId}')"]`);
        if (regenerateBtn) {
            regenerateBtn.disabled = true;
            regenerateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 재분석중...';
            console.log('🔄 재분석 버튼 상태 변경 완료');
        }

        // 기존 교사용 보고서 조회 및 삭제
        const reportsRef = collection(window.db, "personalityTeacherReports");
        const q = query(reportsRef, where("personalityResultId", "==", testId));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            // 기존 보고서 삭제
            const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
            await Promise.all(deletePromises);
            console.log('✅ 기존 교사용 보고서 삭제 완료');
        }

        // 성격돋보기 결과 조회
        const testRef = doc(window.db, "personalityResults", testId);
        const testDoc = await getDoc(testRef);

        if (!testDoc.exists()) {
            alert('성격돋보기 결과를 찾을 수 없습니다.');
            return;
        }

        const testData = testDoc.data();
        const scores = testData.scores;
        const answers = testData.answers || {};

        if (!scores) {
            alert('성격 점수 데이터를 찾을 수 없습니다.');
            return;
        }

        // 로딩 표시
        showLoading('교사용 전문 보고서를 재분석하는 중...');

        // AI 기반 교육적 활용 전략 재생성
        console.log('📋 AI 재분석 생성 시작...');
        const aiAnalysis = await generateTeacherReportAIAnalysis(scores, testData);
        console.log('📋 AI 재분석 결과:', aiAnalysis);

        // 새로운 교사용 보고서 저장
        const reportData = {
            personalityResultId: testId,
            studentInfo: {
                school: testData.school,
                grade: testData.grade,
                class: testData.class,
                number: testData.studentNumber,
                name: testData.name
            },
            scores: scores,
            answers: answers,
            aiAnalysis: aiAnalysis,
            timestamp: new Date().toISOString(),
            createdBy: window.TeacherDashboard?.teacherInfo?.name || 'Unknown',
            isRegenerated: true  // 재분석 표시
        };

        const reportRef = await addDoc(collection(window.db, "personalityTeacherReports"), reportData);
        console.log('재분석된 교사용 보고서 저장 완료:', reportRef.id);

        hideLoading();
        alert('교사용 전문 보고서가 재분석되었습니다.');
        
        // 현재 보고서 화면을 새로운 보고서로 업데이트
        await displayTeacherReport(reportData);

    } catch (error) {
        console.error('교사용 보고서 재분석 오류:', error);
        hideLoading();
        
        // 버튼 상태 복구
        const regenerateBtn = document.querySelector(`button[onclick*="regeneratePersonalityTeacherReport('${testId}')"]`);
        if (regenerateBtn) {
            regenerateBtn.disabled = false;
            regenerateBtn.innerHTML = '<i class="bx bx-refresh"></i> 재분석';
            console.log('🔄 재분석 버튼 상태 복구 완료 (오류 발생으로 인한)');
        }
        
        alert('보고서 재분석 중 오류가 발생했습니다: ' + error.message);
    }
}

// 전역 함수로 등록
window.generatePersonalityTeacherReport = generatePersonalityTeacherReport;

/**
 * 성격돋보기 교사용 보고서 인쇄
 */
function printPersonalityTeacherReport() {
    window.printReportBySelector('.personality-professional-report');
}

/**
 * 성격돋보기 일괄 교사용 보고서 생성 (일괄보고서 생성에서 호출)
 */
async function processPersonalityBatchReports(testsToProcess, testsState, updateProgressCallback) {
    console.log('🔍 성격돋보기 일괄 보고서 처리 시작:', testsToProcess.length, '개');
    
    if (testsToProcess.length === 0) {
        return 0;
    }
    
    let processedCount = 0;
    
    for (const testItem of testsToProcess) {
        try {
            if (updateProgressCallback) {
                updateProgressCallback(processedCount + 1, testsToProcess.length, `성격돋보기 교사용 보고서 생성 중... ${testItem.student.name}`);
            }
            
            console.log(`🔍 ${testItem.student.name} 학생 성격돋보기 교사용 보고서 생성 중...`);
            
            // 개별 교사용 보고서 생성 (기존 함수 활용)
            await generatePersonalityTeacherReportForBatch(testItem.test.id, testItem.student);
            
            processedCount++;
            console.log(`✅ ${testItem.student.name} 학생 성격돋보기 교사용 보고서 생성 완료 (${processedCount}/${testsToProcess.length})`);
            
        } catch (error) {
            console.error(`❌ ${testItem.student.name} 학생 성격돋보기 교사용 보고서 생성 실패:`, error);
            // 개별 실패는 로그만 남기고 계속 진행
        }
    }
    
    console.log(`🔍 성격돋보기 일괄 보고서 처리 완료: ${processedCount}/${testsToProcess.length}개 성공`);
    return processedCount;
}

/**
 * 일괄처리를 위한 성격돋보기 교사용 보고서 생성 (generatePersonalityTeacherReport와 동일하지만 UI 업데이트 없음)
 */
async function generatePersonalityTeacherReportForBatch(testId, studentInfo) {
    try {
        console.log('일괄처리용 성격돋보기 교사용 보고서 생성 시작:', testId);
        
        // 성격검사 결과 조회
        const resultRef = window.doc(window.db, "personalityResults", testId);
        const resultDoc = await window.getDoc(resultRef);
        
        if (!resultDoc.exists()) {
            throw new Error('성격검사 결과를 찾을 수 없습니다.');
        }
        
        const testData = resultDoc.data();
        const scores = testData.scores;
        const answers = testData.answers || {};

        if (!scores) {
            throw new Error('성격 점수 데이터를 찾을 수 없습니다.');
        }
        
        // AI 분석 생성
        const aiAnalysis = await generateTeacherReportAIAnalysis(scores, testData);
        
        // 교사용 보고서 저장
        const reportData = {
            personalityResultId: testId,
            studentInfo: {
                school: testData.school,
                grade: testData.grade,
                class: testData.class,
                number: testData.studentNumber,
                name: testData.name
            },
            scores: scores,
            answers: answers,
            aiAnalysis: aiAnalysis,
            timestamp: new Date().toISOString(),
            createdBy: window.TeacherDashboard?.teacherInfo?.name || 'Unknown'
        };
        
        const reportRef = await window.addDoc(window.collection(window.db, "personalityTeacherReports"), reportData);
        console.log('일괄처리용 교사용 보고서 저장 완료:', reportRef.id);
        
        return reportRef.id;
        
    } catch (error) {
        console.error('일괄처리용 교사용 보고서 생성 오류:', error);
        throw error;
    }
}

window.processPersonalityBatchReports = processPersonalityBatchReports;
window.viewPersonalityTeacherReport = viewPersonalityTeacherReport;
window.regeneratePersonalityTeacherReport = regeneratePersonalityTeacherReport;
window.printPersonalityTeacherReport = printPersonalityTeacherReport;
window.goBackToPersonalityList = goBackToPersonalityList;

console.log('✅ 성격돋보기 모듈 로드 완료 (교사용 전문 보고서 및 일괄처리 포함)');