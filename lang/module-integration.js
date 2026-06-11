/**
 * 마음탐험대 다국어 모듈 통합 시스템
 * 각 모듈들이 다국어 시스템과 원활하게 작동하도록 돕는 함수들
 */

// 모듈 번역 업데이트 함수
window.updateModuleTranslations = function() {
    console.log('모든 모듈 번역 업데이트 시작');
    
    // 현재 언어 확인
    const currentLang = window.I18n ? window.I18n.currentLanguage : 'ko';
    console.log('현재 언어:', currentLang);
    
    // 각 모듈별 번역 업데이트
    updateDashboardTranslations();
    updateEmotionModuleTranslations();
    updateSCTModuleTranslations(); 
    updateHTPModuleTranslations();
    updateWorryModuleTranslations();
    updateNumberDropdown();
    
    console.log('모든 모듈 번역 업데이트 완료');
};

// 번호 드롭다운 번역 업데이트
function updateNumberDropdown() {
    try {
        const numberSelect = document.getElementById('studentNumber');
        if (numberSelect && typeof t === 'function') {
            // 기존 옵션들 업데이트
            const options = numberSelect.querySelectorAll('option');
            options.forEach(option => {
                if (option.value === '') {
                    // "선택" 옵션
                    option.textContent = t('login.selectNumber');
                } else if (option.value) {
                    // 번호 옵션들
                    const numberSuffix = t('login.numberSuffix');
                    option.textContent = `${option.value}${numberSuffix}`;
                }
            });
        }
        
        console.log('번호 드롭다운 번역 업데이트 완료');
    } catch (error) {
        console.error('번호 드롭다운 번역 업데이트 오류:', error);
    }
}

// 대시보드 번역 업데이트
function updateDashboardTranslations() {
    try {
        // 인사말 업데이트
        const greetingElement = document.getElementById('dashboard-greeting');
        if (greetingElement && window.AppState && window.AppState.currentUser && window.AppState.currentUser.name) {
            if (typeof t === 'function') {
                const greetingText = t('dashboard.greeting', { name: window.AppState.currentUser.name });
                greetingElement.textContent = greetingText;
            }
        }
        
        // 날짜 업데이트
        if (typeof updateCurrentDateWithI18n === 'function') {
            updateCurrentDateWithI18n();
        }
        
        // 학생 정보 업데이트
        if (typeof updateStudentDashboard === 'function') {
            updateStudentDashboard();
        }
        
        console.log('대시보드 번역 업데이트 완료');
    } catch (error) {
        console.error('대시보드 번역 업데이트 오류:', error);
    }
}

// 감정 모듈 번역 업데이트
function updateEmotionModuleTranslations() {
    try {
        // 감정 라벨 업데이트
        const emotionCards = document.querySelectorAll('.emotion-card');
        emotionCards.forEach(card => {
            const emotion = card.dataset.emotion;
            if (emotion && typeof translateEmotion === 'function') {
                const label = card.querySelector('.emotion-label');
                if (label) {
                    label.textContent = translateEmotion(emotion);
                }
            }
        });
        
        // 동적으로 생성된 이유 placeholder 업데이트
        const reasonInput = document.getElementById('emotion-reason');
        if (reasonInput && typeof t === 'function') {
            reasonInput.placeholder = t('emotion.reasonPlaceholder');
        }
        
        const reasonInputInForm = document.getElementById('emotion-reason-input');
        if (reasonInputInForm && typeof t === 'function') {
            reasonInputInForm.placeholder = t('emotion.reasonPlaceholder');
        }
        
        // 감정 버튼들의 텍스트 업데이트 (emotion-button 클래스)
        const emotionButtons = document.querySelectorAll('.emotion-button');
        emotionButtons.forEach(btn => {
            const emotion = btn.dataset.emotion;
            if (emotion && typeof translateEmotion === 'function') {
                const emotionName = btn.querySelector('.emotion-name');
                const emotionDesc = btn.querySelector('.emotion-desc');
                if (emotionName) {
                    emotionName.textContent = translateEmotion(emotion);
                }
                if (emotionDesc && typeof t === 'function') {
                    emotionDesc.textContent = t(`emotion.emotionDescriptions.${emotion}`) || emotionDesc.textContent;
                }
            }
        });
        
        // 강도 선택 제목 업데이트
        const intensityTitle = document.querySelector('#emotion-intensity h2');
        if (intensityTitle) {
            let text = '선택한 감정의 강도를 선택하세요'; // 기본값
            
            if (typeof t === 'function') {
                const translatedText = t('emotion.selectIntensity');
                // 번역이 제대로 되었는지 확인
                if (translatedText && translatedText !== 'emotion.selectIntensity') {
                    text = translatedText;
                }
            }
            
            intensityTitle.textContent = text;
        }
        
        // 강도 텍스트 업데이트
        const intensityText = document.getElementById('intensity-text');
        if (intensityText && typeof t === 'function') {
            const currentIntensity = document.getElementById('intensity-slider')?.value || 3;
            intensityText.textContent = t(`emotion.intensityLevels.${currentIntensity}`) || '보통';
        }
        
        // 선택된 감정 표시 업데이트
        const selectedEmotionText = document.getElementById('selected-emotion-text');
        if (selectedEmotionText && window.EmotionState && window.EmotionState.selectedEmotion) {
            const emotionName = typeof translateEmotion === 'function' ? 
                translateEmotion(window.EmotionState.selectedEmotion.name) : 
                window.EmotionState.selectedEmotion.name;
            selectedEmotionText.textContent = emotionName;
        }
        
        // 이유 입력 화면의 감정 표시 업데이트
        const reasonEmotionText = document.getElementById('reason-emotion-text');
        if (reasonEmotionText && window.EmotionState && window.EmotionState.selectedEmotion && window.EmotionState.selectedIntensity) {
            const emotionName = typeof translateEmotion === 'function' ? 
                translateEmotion(window.EmotionState.selectedEmotion.name) : 
                window.EmotionState.selectedEmotion.name;
            const intensityLabel = typeof t === 'function' ? t('emotion.intensity') : '강도';
            reasonEmotionText.textContent = `${emotionName} (${intensityLabel}: ${window.EmotionState.selectedIntensity})`;
        }
        
        // 공통 이유 버튼들 번역 업데이트
        const commonReasonButtons = document.querySelectorAll('.common-reason-btn');
        commonReasonButtons.forEach(btn => {
            const reason = btn.dataset.reason;
            if (reason && typeof t === 'function') {
                const translatedReason = t(`emotion.commonReasons.${reason}`);
                if (translatedReason && translatedReason !== `emotion.commonReasons.${reason}`) {
                    btn.textContent = translatedReason;
                }
            }
        });
        
        // 동적 생성된 다음 버튼 번역 업데이트
        const intensityNextBtn = document.getElementById('intensity-next-btn');
        if (intensityNextBtn && typeof t === 'function') {
            intensityNextBtn.textContent = t('common.next');
        }
        
        // 상담 화면 번역 업데이트
        updateCounselingTranslations();
        
        console.log('감정 모듈 번역 업데이트 완료');
    } catch (error) {
        console.error('감정 모듈 번역 업데이트 오류:', error);
    }
}

// 상담 화면 번역 업데이트
function updateCounselingTranslations() {
    try {
        if (typeof t !== 'function') return;
        
        // 상담 주제 버튼들 번역 업데이트 (동적 생성된 것들)
        const topicButtons = document.querySelectorAll('#counseling-topics .topic-btn');
        topicButtons.forEach(btn => {
            const topic = btn.dataset.topic;
            if (topic) {
                const topicTextSpan = btn.querySelector('.topic-text');
                if (topicTextSpan) {
                    const translatedTopic = t(`emotion.counseling.topics.${topic}`);
                    if (translatedTopic && translatedTopic !== `emotion.counseling.topics.${topic}`) {
                        topicTextSpan.textContent = translatedTopic;
                    }
                }
            }
        });
        
        // 상담 신청 버튼 번역 업데이트
        const submitCounselingBtn = document.getElementById('submit-counseling');
        if (submitCounselingBtn) {
            submitCounselingBtn.textContent = t('emotion.counseling.submit');
        }
        
        // 상담 주제 선택 제목 업데이트
        const counselingTopicsH3 = document.querySelector('#counseling-topics h3');
        if (counselingTopicsH3) {
            counselingTopicsH3.textContent = t('emotion.counseling.selectTopic');
        }
        
        console.log('상담 화면 번역 업데이트 완료');
    } catch (error) {
        console.error('상담 화면 번역 업데이트 오류:', error);
    }
}

// SCT 모듈 번역 업데이트
function updateSCTModuleTranslations() {
    try {
        // 현재 언어 확인
        const currentLang = window.I18n ? window.I18n.currentLanguage : 'ko';
        console.log('SCT 모듈 번역 업데이트:', currentLang);

        // SCT 문항 텍스트 업데이트
        const questionTextElement = document.getElementById('sct-question-text');
        if (questionTextElement && window.SCTState && window.getSCTQuestions) {
            const currentQuestions = window.getSCTQuestions(currentLang);
            if (window.SCTState.currentQuestionIndex >= 0 && currentQuestions[window.SCTState.currentQuestionIndex]) {
                const currentQuestion = currentQuestions[window.SCTState.currentQuestionIndex];
                questionTextElement.textContent = currentQuestion.text;
                console.log('SCT 문항 텍스트 업데이트:', currentQuestion.text);
            }
        }

        // SCT placeholder 업데이트  
        const answerTextarea = document.getElementById('sct-answer');
        if (answerTextarea && typeof t === 'function') {
            answerTextarea.placeholder = t('sct.question.placeholder');
        }
        
        // SCT 버튼들 번역 업데이트
        const prevButton = document.getElementById('prev-question');
        if (prevButton && typeof t === 'function') {
            prevButton.textContent = t('sct.question.previous');
        }
        
        const nextButton = document.getElementById('next-question');
        if (nextButton && typeof t === 'function' && window.SCTState) {
            const isLastQuestion = window.SCTState.currentQuestionIndex === (window.SCTState.selectedQuestions?.length - 1);
            nextButton.textContent = isLastQuestion ? t('sct.question.complete') : t('sct.question.next');
        }
        
        // SCT 시작 버튼 번역 업데이트
        const startSctBtn = document.getElementById('start-sct');
        if (startSctBtn && typeof t === 'function') {
            startSctBtn.textContent = t('sct.intro.startButton');
        }
        
        // SCT 진행률 라벨 업데이트
        const progressLabel = document.querySelector('.sct-progress-label');
        if (progressLabel && typeof t === 'function') {
            progressLabel.textContent = t('sct.question.progressLabel');
        }
        
        // 현재 표시 중인 문항이 있다면 번역된 문항으로 업데이트
        if (window.SCTState && window.SCTState.selectedQuestions && window.SCTState.currentQuestionIndex >= 0) {
            const currentIndex = window.SCTState.currentQuestionIndex;
            const selectedQuestions = window.SCTState.selectedQuestions;
            
            if (selectedQuestions[currentIndex]) {
                // 번역된 문항 가져오기
                const translatedQuestions = typeof window.getSCTQuestions === 'function' ? window.getSCTQuestions(currentLang) : selectedQuestions;
                const questionId = selectedQuestions[currentIndex].id;
                const translatedQuestion = translatedQuestions.find(q => q.id === questionId);
                
                if (translatedQuestion) {
                    const questionTextElement = document.getElementById('sct-question-text');
                    if (questionTextElement) {
                        questionTextElement.textContent = translatedQuestion.text;
                        console.log('SCT 선택된 문항 번역 업데이트:', translatedQuestion.text);
                    }
                }
            }
        }
        
        console.log('SCT 모듈 번역 업데이트 완료');
    } catch (error) {
        console.error('SCT 모듈 번역 업데이트 오류:', error);
    }
}

// HTP 모듈 번역 업데이트  
function updateHTPModuleTranslations() {
    try {
        // HTP 그리기 제목 업데이트
        const drawingTitle = document.getElementById('htp-drawing-title');
        if (drawingTitle && window.HtpState && window.HtpState.currentDrawingType && typeof t === 'function') {
            const titleKey = `htp.instructions.${window.HtpState.currentDrawingType}.title`;
            const translated = t(titleKey);
            if (translated && translated !== titleKey) {
                drawingTitle.textContent = translated;
            }
        }

        // HTP 진행 상태 업데이트 (준비중 텍스트)
        const progressPercent = document.getElementById('htp-progress-percent');
        if (progressPercent && typeof t === 'function') {
            const currentText = progressPercent.textContent;
            if (currentText.includes('준비중')) {
                const readyText = t('htp.drawing.ready');
                progressPercent.innerHTML = currentText.replace('준비중', `<span>${readyText}</span>`);
            }
        }

        // 동적으로 생성된 HTP 지시문 업데이트
        const instructionContainer = document.getElementById('htp-drawing-instruction');
        if (instructionContainer && window.HtpState && window.HtpState.currentDrawingType && typeof t === 'function') {
            // 지시문 내의 번역 가능한 요소들 업데이트
            const instructionElements = instructionContainer.querySelectorAll('[data-i18n]');
            instructionElements.forEach(element => {
                const key = element.getAttribute('data-i18n');
                if (key) {
                    const translated = t(key);
                    if (translated && translated !== key) {
                        element.textContent = translated;
                    }
                }
            });
        }

        // HTP 진행률 강제 업데이트
        if (typeof window.updateExplorerProgress === 'function' && window.HtpState && window.HtpState.currentDrawingType) {
            const isQuestion = window.HtpState.currentStep && window.HtpState.currentStep.includes('questions');
            setTimeout(() => {
                window.updateExplorerProgress(window.HtpState.currentDrawingType, isQuestion);
            }, 100);
        }
        
        console.log('HTP 모듈 번역 업데이트 완료');
    } catch (error) {
        console.error('HTP 모듈 번역 업데이트 오류:', error);
    }
}

// 걱정 모듈 번역 업데이트
function updateWorryModuleTranslations() {
    try {
        // 걱정 모듈 관련 텍스트 업데이트
        console.log('걱정 모듈 번역 업데이트 완료');
    } catch (error) {
        console.error('걱정 모듈 번역 업데이트 오류:', error);
    }
}

// AI 분석 결과 표시 시 번역 적용
window.displayTranslatedAnalysis = async function(analysisText, targetElement) {
    if (!targetElement) return;
    
    try {
        // 현재 언어 확인
        const currentLang = window.I18n ? window.I18n.currentLanguage : 'ko';
        
        // 한국어가 아닌 경우 번역 적용
        if (currentLang !== 'ko' && typeof translateAIAnalysis === 'function') {
            // 로딩 표시
            targetElement.innerHTML = `<div class="analysis-loading">${t('common.loading')}</div>`;
            
            // AI 번역 수행
            const translatedText = await translateAIAnalysis(analysisText, currentLang);
            
            // 번역된 텍스트 표시
            targetElement.innerHTML = translatedText;
        } else {
            // 한국어인 경우 원본 텍스트 표시
            targetElement.innerHTML = analysisText;
        }
    } catch (error) {
        console.error('AI 분석 결과 번역 표시 오류:', error);
        // 오류 발생 시 원본 텍스트 표시
        targetElement.innerHTML = analysisText;
    }
};

// 언어별 플레이스홀더 업데이트
window.updatePlaceholders = function() {
    try {
        const placeholderElements = document.querySelectorAll('[data-i18n-placeholder]');
        placeholderElements.forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            if (key && typeof t === 'function') {
                const translated = t(key);
                if (translated && translated !== key) {
                    element.placeholder = translated;
                }
            }
        });
        
        console.log('플레이스홀더 번역 업데이트 완료');
    } catch (error) {
        console.error('플레이스홀더 번역 업데이트 오류:', error);
    }
};

// 언어 변경 시 호출되는 이벤트 리스너
window.addEventListener('languageChanged', function(event) {
    console.log('언어 변경 감지, 모듈 통합 업데이트 시작:', event.detail.language);
    
    // 약간의 지연 후 업데이트 (DOM 업데이트 완료 대기)
    setTimeout(() => {
        updatePlaceholders();
        window.updateModuleTranslations();
    }, 100);
});

// 페이지 로드 완료 시 번역 상태 확인
window.addEventListener('load', function() {
    setTimeout(() => {
        // 다국어 시스템이 초기화되었고 현재 언어가 한국어가 아닌 경우
        if (window.I18n && window.I18n.currentLanguage && window.I18n.currentLanguage !== 'ko') {
            console.log('페이지 로드 후 번역 적용:', window.I18n.currentLanguage);
            updatePlaceholders();
            window.updateModuleTranslations();
        }
    }, 200);
});

console.log('다국어 모듈 통합 시스템 로드 완료'); 