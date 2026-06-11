/*
 * 마음탐험대 - HTP 모듈 (집-나무-사람 그림 심리검사)
 * 마음그림여행 모듈 - 파일 업로드 문제 해결 및 코드 정리 버전
 */

// ================================================================
// 1. HTP 모듈 상태 관리
// ================================================================

const HtpState = {
    currentStep: 'intro',
    currentDrawingType: '',
    currentDrawingMode: 'draw',
    currentTool: 'pen',
    brushSize: 2,
    drawings: {
        house: null,
        tree: null,
        person: null
    },
    answers: {
        house: {},
        tree: {},
        person: {}
    },
    analysisResult: null,
    currentAnalysis: null,
    canvas: null,
    ctx: null,
    isDrawing: false,
    cursorX: 0,
    cursorY: 0,
    explorerProgress: 0,
    canGoBack: false,
    backupData: {
        drawings: {},
        answers: {}
    }
};

// ================================================================
// 2. 탐험가 테마 지시문
// ================================================================

// 동적 번역을 위한 함수
function getExplorerInstructions(type) {
    // 번역 함수 우선순위: window.t > window.I18n.t
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t.bind(window.I18n);
    }
    
    // 안전한 번역 함수 - 키가 없으면 기본값 반환
    const safeT = (key, fallback) => {
        if (!t) return fallback;
        try {
            const result = t(key);
            return (result && result !== key) ? result : fallback;
        } catch (error) {
            console.warn(`번역 오류: ${key}`, error);
            return fallback;
        }
    };
    
    const instructions = {
        house: {
            title: safeT('htp.drawing.titles.house', "🏠 첫 번째 탐험: 집 그리기"),
            instruction: safeT('htp.instructions.house.instruction', "{studentName} 마음탐험대원! 집을 그려보자!"),
            subtext: safeT('htp.instructions.house.subtext', "어떤 집이든 상관없어! 자유롭게 그려봐!"),
            guide: safeT('htp.instructions.house.guide', "🎨 그림 실력은 중요하지 않아! 마음으로 그리면 돼!")
        },
        tree: {
            title: safeT('htp.drawing.titles.tree', "🌳 두 번째 탐험: 나무 그리기"),
            instruction: safeT('htp.instructions.tree.instruction', "이번엔 나무를 그려보자!"),
            subtext: safeT('htp.instructions.tree.subtext', "어떤 나무든 좋아! 자유롭게 그려봐!"),
            guide: safeT('htp.instructions.tree.guide', "🌿 네 마음에 떠오르는 나무를 그려보는 거야!")
        },
        person: {
            title: safeT('htp.drawing.titles.person', "👤 세 번째 탐험: 사람 그리기"), 
            instruction: safeT('htp.instructions.person.instruction', "마지막으로 사람을 그려보자!"),
            subtext: safeT('htp.instructions.person.subtext', "어떤 사람이든 좋으니까 정성껏 그려봐!"),
            guide: safeT('htp.instructions.person.guide', "✨ 실제 사람처럼 자세히 그려보는 거야!")
        }
    };
    
    return instructions[type] || instructions.house;
}

// 현재 질문들을 저장할 전역 변수
window.currentHTPQuestions = window.currentHTPQuestions || {};

// ================================================================
// 3. HTP 모듈 초기화 및 이벤트 설정
// ================================================================

function initHtpModule() {
    // 중복 초기화 방지
    if (window.htpModuleInitialized) {
        console.log('HTP 모듈 이미 초기화됨');
        return;
    }
    
    console.log('HTP 모듈 초기화 시작');
    
    // 전역 변수 초기화
    if (!window.currentHTPQuestions) {
        window.currentHTPQuestions = {
            house: [],
            tree: [],
            person: []
        };
        console.log('window.currentHTPQuestions 초기화 완료');
    }
    
    setupHtpEvents();
    createExplorerProgressMap();
    
    // 번역 시스템이 준비된 후 UI 업데이트 (한국어 포함)
    if (window.I18n) {
        setTimeout(() => {
            console.log('🌐 HTP 모듈 초기화 시 번역 적용:', window.I18n.currentLanguage);
            // 현재 표시되고 있는 화면이 있다면 번역 적용
            const currentScreen = document.querySelector('#htp-drawing:not(.hidden), #htp-questions:not(.hidden)');
            if (currentScreen) {
                window.I18n.translateElement(currentScreen);
            }
            // 강제 번역도 실행
            forceTranslateHtpScreen();
        }, 200);
    }
    
    window.htpModuleInitialized = true;
    console.log('HTP 모듈 초기화 완료');
}

function setupHtpEvents() {
    // 시작하기 버튼 (중복 방지)
    const startHtpBtn = document.getElementById('start-htp');
    if (startHtpBtn && !startHtpBtn.hasAttribute('data-event-bound')) {
        startHtpBtn.setAttribute('data-event-bound', 'true');
        startHtpBtn.addEventListener('click', function(e) {
            e.preventDefault();
            startHtpAdventure();
        });
    }

    // 그리기 모드 버튼들 (중복 방지)
    const drawOption = document.getElementById('draw-option');
    const uploadOption = document.getElementById('upload-option');
    
    if (drawOption && !drawOption.hasAttribute('data-event-bound')) {
        drawOption.setAttribute('data-event-bound', 'true');
        drawOption.addEventListener('click', function() {
            setDrawingMode('draw');
        });
    }
    
    if (uploadOption && !uploadOption.hasAttribute('data-event-bound')) {
        uploadOption.setAttribute('data-event-bound', 'true');
        uploadOption.addEventListener('click', function() {
            setDrawingMode('upload');
        });
    }

    // 그림 도구 버튼들 (중복 방지)
    const penTool = document.getElementById('pen-tool');
    const eraserTool = document.getElementById('eraser-tool');
    const clearCanvasBtn = document.getElementById('clear-canvas');
    
    if (penTool && !penTool.hasAttribute('data-event-bound')) {
        penTool.setAttribute('data-event-bound', 'true');
        penTool.addEventListener('click', function() {
            setDrawingTool('pen');
        });
    }
    
    if (eraserTool && !eraserTool.hasAttribute('data-event-bound')) {
        eraserTool.setAttribute('data-event-bound', 'true');
        eraserTool.addEventListener('click', function() {
            setDrawingTool('eraser');
        });
    }
    
    if (clearCanvasBtn && !clearCanvasBtn.hasAttribute('data-event-bound')) {
        clearCanvasBtn.setAttribute('data-event-bound', 'true');
        clearCanvasBtn.addEventListener('click', function() {
            clearCanvas();
        });
    }

    // 브러시 크기 조절 (중복 방지)
    const brushSizeInput = document.getElementById('brush-size');
    if (brushSizeInput && !brushSizeInput.hasAttribute('data-event-bound')) {
        brushSizeInput.setAttribute('data-event-bound', 'true');
        brushSizeInput.addEventListener('input', function(e) {
            updateBrushSize(e.target.value);
        });
    }

    // 그림 제출 버튼 (중복 방지)
    const submitDrawingBtn = document.getElementById('submit-drawing');
    if (submitDrawingBtn && !submitDrawingBtn.hasAttribute('data-event-bound')) {
        submitDrawingBtn.setAttribute('data-event-bound', 'true');
        submitDrawingBtn.addEventListener('click', function(e) {
            e.preventDefault();
            submitDrawing();
        });
    }

    // 답변 제출 버튼
    // 답변 제출 버튼 (중복 방지)
    const submitAnswersBtn = document.getElementById('submit-htp-answers');
    if (submitAnswersBtn && !submitAnswersBtn.hasAttribute('data-event-bound')) {
        submitAnswersBtn.setAttribute('data-event-bound', 'true');
        submitAnswersBtn.addEventListener('click', async function(e) {
            e.preventDefault();
            await submitAnswers();
        });
    }

    // 결과 보기 버튼 (중복 방지)
    const showResultBtn = document.getElementById('show-htp-result');
    if (showResultBtn && !showResultBtn.hasAttribute('data-event-bound')) {
        showResultBtn.setAttribute('data-event-bound', 'true');
        showResultBtn.addEventListener('click', function(e) {
            e.preventDefault();
            analyzeHtpTest();
        });
    }

    // 🆕 검사 중 대시보드로 돌아가기 버튼들 (중복 방지)
    const htpDrawingBackBtn = document.getElementById('htp-drawing-back-btn');
    if (htpDrawingBackBtn && !htpDrawingBackBtn.hasAttribute('data-event-bound')) {
        htpDrawingBackBtn.setAttribute('data-event-bound', 'true');
        htpDrawingBackBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // 이벤트 버블링 방지
            console.log('HTP 그리기 중 대시보드로 돌아가기 버튼 클릭');
            handleDuringTest();
        });
    }

    const htpQuestionsBackBtn = document.getElementById('htp-questions-back-btn');
    if (htpQuestionsBackBtn && !htpQuestionsBackBtn.hasAttribute('data-event-bound')) {
        htpQuestionsBackBtn.setAttribute('data-event-bound', 'true');
        htpQuestionsBackBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // 이벤트 버블링 방지
            console.log('HTP 질문 중 대시보드로 돌아가기 버튼 클릭');
            handleDuringTest();
        });
    }

    // 확인 버튼 (기존 돌아가기 버튼) 설정
    setupHtpConfirmButton();
    
    // 전역 이벤트 위임 - 백업용으로만 사용 (개별 리스너가 없는 경우만 처리)
    if (!document.documentElement.hasAttribute('htp-global-events-bound')) {
        document.documentElement.setAttribute('htp-global-events-bound', 'true');
        
        document.addEventListener('click', function(e) {
            // htp-back-btn은 HTML에서 제거되어 더 이상 필요하지 않음
        });
    }

    // 이전 단계 버튼들 (중복 방지)
    if (!document.documentElement.hasAttribute('htp-prev-step-events-bound')) {
        document.documentElement.setAttribute('htp-prev-step-events-bound', 'true');
        
        document.addEventListener('click', function(e) {
            if (e.target && (
                e.target.id === 'htp-prev-step-drawing-btn' ||
                e.target.id === 'htp-prev-step-questions-btn' ||
                e.target.id === 'htp-prev-step-complete-btn'
            )) {
                e.preventDefault();
                goBackToPreviousStep();
            }
        });
    }
}

// ================================================================
// 4. 파일 업로드 관련 함수 (수정됨)
// ================================================================

function setupFileUploadForDrawing() {
    console.log('🔧 그리기 도구 및 파일 업로드 설정 시작');
    const fileSelectBtn = document.getElementById('file-select-btn');
    const fileUploadInput = document.getElementById('file-upload');
    const dropZone = document.querySelector('.drop-zone');
    
    // 🔧 파일 선택 버튼 이벤트 (기존 이벤트 제거 후 재설정)
    if (fileSelectBtn) {
        // 기존 이벤트 리스너 제거
        const newBtn = fileSelectBtn.cloneNode(true);
        fileSelectBtn.parentNode.replaceChild(newBtn, fileSelectBtn);
        
        // 새 버튼에 이벤트 리스너 추가 - 태블릿 지원 강화
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🔧 파일 선택 버튼 클릭됨 (새 이벤트)');
            const fileInput = document.getElementById('file-upload');
            if (fileInput) {
                // 태블릿에서 카메라와 갤러리 모두 접근할 수 있도록 accept 속성 강화
                fileInput.setAttribute('accept', 'image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp');
                // capture 속성 제거로 사용자가 카메라/갤러리 선택 가능
                fileInput.removeAttribute('capture');
                fileInput.click();
                console.log('🔧 파일 입력 창 열기 시도');
            } else {
                console.error('🔧 파일 입력 요소를 찾을 수 없음');
            }
        });
        
        // 터치 이벤트도 추가 (태블릿 지원)
        newBtn.addEventListener('touchend', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🔧 파일 선택 버튼 터치됨');
            const fileInput = document.getElementById('file-upload');
            if (fileInput) {
                fileInput.setAttribute('accept', 'image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp');
                fileInput.setAttribute('capture', 'environment');
                fileInput.click();
            }
        });
        
        console.log('🔧 파일 선택 버튼 이벤트 리스너 재설정 완료');
    } else {
        console.error('🔧 파일 선택 버튼을 찾을 수 없음');
    }
    
    // 🔧 파일 입력 이벤트 (기존 이벤트 제거 후 재설정)
    if (fileUploadInput) {
        // 기존 이벤트 리스너 제거
        const newInput = fileUploadInput.cloneNode(true);
        fileUploadInput.parentNode.replaceChild(newInput, fileUploadInput);
        
        // 태블릿 호환성을 위한 속성 설정
        newInput.setAttribute('accept', 'image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp');
        newInput.setAttribute('capture', 'environment');
        newInput.setAttribute('multiple', 'false');
        
        // 새 입력에 이벤트 리스너 추가
        newInput.addEventListener('change', function(e) {
            console.log('🔧 파일 선택됨 (새 이벤트):', e.target.files);
            if (e.target.files && e.target.files.length > 0) {
                const file = e.target.files[0];
                console.log('📸 선택된 파일 정보:', {
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    lastModified: new Date(file.lastModified).toLocaleString()
                });
                processImageFile(file);
                // 파일 선택 후 input 값 초기화 (같은 파일 재선택 가능하도록)
                e.target.value = '';
            } else {
                console.log('⚠️ 파일이 선택되지 않았습니다');
            }
        });
        
        // 태블릿에서 파일 선택이 취소되었을 때도 처리
        newInput.addEventListener('cancel', function(e) {
            console.log('📱 파일 선택이 취소되었습니다 (태블릿)');
        });
        console.log('🔧 파일 입력 이벤트 리스너 재설정 완료');
    } else {
        console.error('🔧 파일 입력 요소를 찾을 수 없습니다');
    }
    
    // 드래그 앤 드롭 설정 (중복 방지)
    if (dropZone && !dropZone.hasAttribute('data-event-bound')) {
        dropZone.setAttribute('data-event-bound', 'true');
        
        // 드래그 오버
        dropZone.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.stopPropagation();
            this.classList.add('dragover');
        });
        
        // 드래그 떠남
        dropZone.addEventListener('dragleave', function(e) {
            e.preventDefault();
            e.stopPropagation();
            this.classList.remove('dragover');
        });
        
        // 드롭
        dropZone.addEventListener('drop', function(e) {
            e.preventDefault();
            e.stopPropagation();
            this.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files && files.length > 0) {
                processImageFile(files[0]);
            }
        });
    }
    
    // 🔧 브러시 크기 슬라이더 이벤트 재설정
    const brushSizeInput = document.getElementById('brush-size');
    if (brushSizeInput) {
        // 기존 이벤트 리스너 제거
        const newSlider = brushSizeInput.cloneNode(true);
        brushSizeInput.parentNode.replaceChild(newSlider, brushSizeInput);
        
        // 새 슬라이더에 이벤트 리스너 추가
        newSlider.addEventListener('input', function(e) {
            console.log('🔧 브러시 크기 변경:', e.target.value);
            updateBrushSize(e.target.value);
        });
        console.log('🔧 브러시 크기 슬라이더 이벤트 재설정 완료');
    }
    
    console.log('🔧 그리기 도구 및 파일 업로드 설정 완료');
}

// 다국어 지원 커스텀 알림 함수
function showHtpAlert(message, isReflectionAlert = false, emptyFields = [], alertType = 'incompleteAlert') {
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

        
        // 임시 하드코딩 번역 (번역 시스템 문제 해결용)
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
    const existingAlert = document.getElementById('htp-custom-alert');
    if (existingAlert) {
        existingAlert.remove();
    }

    // 커스텀 알림 팝업 생성
    const alertOverlay = document.createElement('div');
    alertOverlay.id = 'htp-custom-alert';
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
        font-family: 'Noto Sans KR', sans-serif;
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
        confirmButton.style.backgroundColor = '#0056b3';
    });

    confirmButton.addEventListener('mouseleave', function() {
        confirmButton.style.backgroundColor = '#007bff';
    });

    alertBox.appendChild(messageDiv);
    alertBox.appendChild(confirmButton);
    alertOverlay.appendChild(alertBox);

    // CSS 애니메이션 추가
    if (!document.getElementById('htp-alert-styles')) {
        const style = document.createElement('style');
        style.id = 'htp-alert-styles';
        style.textContent = `
            @keyframes alertFadeIn {
                from {
                    opacity: 0;
                    transform: scale(0.8) translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: scale(1) translateY(0);
                }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(alertOverlay);

    // 확인 버튼에 포커스
    setTimeout(() => {
        confirmButton.focus();
    }, 100);

    // ESC 키로 닫기
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            alertOverlay.remove();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

function processImageFile(file) {
    // 🔧 안전한 번역 함수 정의 (한국어 명시적 처리)
    const currentLanguage = window.I18n?.currentLanguage || 'ko';
    const safeT = (key, fallback) => {
        if (currentLanguage === 'ko') {
            // 한국어일 때는 기본 텍스트 사용
            return fallback;
        } else if (window.I18n && typeof window.I18n.t === 'function') {
            const translated = window.I18n.t(key);
            return (translated && translated !== key) ? translated : fallback;
        }
        return fallback;
    };

    if (!file) {
        showHtpAlert(safeT('htp.drawing.upload.errorSelectFile', "🖼️ 파일을 선택해주세요!"));
        return;
    }

    if (!file.type.match('image.*')) {
        showHtpAlert(safeT('htp.drawing.upload.errorInvalidFile', "🖼️ 이미지 파일만 업로드할 수 있어요! (jpg, png, gif 등)"));
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        showHtpAlert(safeT('htp.drawing.upload.errorFileSize', "🖼️ 파일 크기가 너무 커요! 10MB 이하의 이미지를 선택해주세요."));
        return;
    }

    const reader = new FileReader();
    
    reader.onload = function(e) {
        const img = new Image();
        
        img.onload = function() {
            // 그리기 모드로 전환
            setDrawingMode('draw');
            
            if (!HtpState.canvas || !HtpState.ctx) {
                initCanvas();
            }
            
            const canvas = HtpState.canvas;
            const ctx = HtpState.ctx;
            
            // 캔버스 초기화
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // 이미지 크기 계산 (여백 최소화)
            let targetWidth, targetHeight;
            const imageRatio = img.width / img.height;
            const canvasRatio = canvas.width / canvas.height;
            
            // 여백을 최소화하기 위해 캔버스 크기의 95%까지 사용
            if (imageRatio > canvasRatio) {
                targetWidth = canvas.width * 0.95;
                targetHeight = targetWidth / imageRatio;
                
                // 높이가 캔버스를 벗어나지 않도록 조정
                if (targetHeight > canvas.height * 0.95) {
                    targetHeight = canvas.height * 0.95;
                    targetWidth = targetHeight * imageRatio;
                }
            } else {
                targetHeight = canvas.height * 0.95;
                targetWidth = targetHeight * imageRatio;
                
                // 너비가 캔버스를 벗어나지 않도록 조정
                if (targetWidth > canvas.width * 0.95) {
                    targetWidth = canvas.width * 0.95;
                    targetHeight = targetWidth / imageRatio;
                }
            }
            
            // 중앙 정렬로 배치
            const x = (canvas.width - targetWidth) / 2;
            const y = (canvas.height - targetHeight) / 2;
            
            // 이미지 그리기 (여백 최소화)
            ctx.drawImage(img, x, y, targetWidth, targetHeight);
            
            showHtpAlert(safeT('htp.drawing.upload.success', '🎨 이미지가 성공적으로 업로드되었어요!'));
        };
        
        img.onerror = function() {
            showHtpAlert(safeT('htp.drawing.upload.errorLoadImage', '이미지를 불러올 수 없습니다. 다른 이미지를 시도해주세요.'));
        };
        
        img.src = e.target.result;
    };
    
    reader.onerror = function() {
        showHtpAlert(safeT('htp.drawing.upload.errorReadFile', '파일을 읽을 수 없습니다. 다시 시도해주세요.'));
    };
    
    reader.readAsDataURL(file);
}

// ================================================================
// 5. 탐험 진행 관리
// ================================================================

function createExplorerProgressMap() {
    const progressContainer = document.querySelector('.progress-container');
    if (!progressContainer) return;

    progressContainer.innerHTML = `
        <div class="explorer-progress-map">
            <div class="progress-title">🗺️ 마음그림 탐험 지도</div>
            <div class="progress-bar-container">
                <div class="explorer-progress-bar" style="width: 0%;" data-progress="0%"></div>
                <div class="progress-text">진행률: 0% (0/3 단계)</div>
            </div>
            <div class="explorer-journey">
                <div class="journey-step" id="step-house" data-step="house">
                    <div class="step-icon">🏠</div>
                    <div class="step-name">집</div>
                    <div class="step-status">준비중</div>
                </div>
                <div class="journey-path" id="path-1"></div>
                <div class="journey-step" id="step-tree" data-step="tree">
                    <div class="step-icon">🌳</div>
                    <div class="step-name">나무</div>
                    <div class="step-status">잠김</div>
                </div>
                <div class="journey-path" id="path-2"></div>
                <div class="journey-step" id="step-person" data-step="person">
                    <div class="step-icon">👤</div>
                    <div class="step-name">사람</div>
                    <div class="step-status">잠김</div>
                </div>
                <div class="journey-path" id="path-3"></div>
                <div class="journey-step" id="step-complete" data-step="complete">
                    <div class="step-icon">🏆</div>
                    <div class="step-name">탐험 완료</div>
                    <div class="step-status">목표</div>
                </div>
            </div>
            <div class="explorer-character">
                <div class="character-position" id="explorer-position">🧑‍🎨</div>
            </div>
        </div>
    `;
}

function updateExplorerProgress(currentStep, isQuestion = false) {
    const steps = {
        'house': isQuestion ? 
            { progress: 33, position: 1, stepNumber: 2, label: '집 질문답변' } : 
            { progress: 17, position: 1, stepNumber: 1, label: '집 그리기' },
        'tree': isQuestion ? 
            { progress: 67, position: 2, stepNumber: 4, label: '나무 질문답변' } : 
            { progress: 50, position: 2, stepNumber: 3, label: '나무 그리기' },
        'person': isQuestion ? 
            { progress: 100, position: 3, stepNumber: 6, label: '사람 질문답변' } : 
            { progress: 83, position: 3, stepNumber: 5, label: '사람 그리기' },
        'complete': { progress: 100, position: 4, stepNumber: 6, label: '탐험 완료' }
    };

    const stepInfo = steps[currentStep];
    if (!stepInfo) return;

    HtpState.explorerProgress = stepInfo.progress;

    const progressBar = document.querySelector('.explorer-progress-bar');
    const progressText = document.querySelector('.progress-text');
    
    if (progressBar) {
        progressBar.style.width = `${stepInfo.progress}%`;
        progressBar.setAttribute('data-progress', `${stepInfo.progress}%`);
        progressBar.classList.add('animating');

        setTimeout(() => {
            progressBar.classList.remove('animating');
        }, 1500);
    }

    if (progressText) {
        const totalSteps = 3;
        const currentMainStep = stepInfo.position > 3 ? 3 : stepInfo.position;
        progressText.textContent = `진행률: ${stepInfo.progress}% (${currentMainStep}/${totalSteps} 단계)`;
    }

    // 단계별 상태 업데이트
    const basicSteps = ['house', 'tree', 'person', 'complete'];
    basicSteps.forEach((step, index) => {
        const stepElement = document.getElementById(`step-${step}`);
        const pathElement = document.getElementById(`path-${index + 1}`);

        if (stepElement) {
            const statusElement = stepElement.querySelector('.step-status');
            const stepIcon = stepElement.querySelector('.step-icon');

            if (index < stepInfo.position - 1) {
                stepElement.classList.add('completed');
                stepElement.classList.remove('current', 'locked');
                statusElement.textContent = '완료!';
                stepIcon.style.filter = 'brightness(1.2)';
            } else if (index === stepInfo.position - 1) {
                stepElement.classList.add('current');
                stepElement.classList.remove('completed', 'locked');
                statusElement.textContent = '진행중';
                stepIcon.style.animation = 'bounce 1s infinite';
            } else {
                stepElement.classList.add('locked');
                stepElement.classList.remove('completed', 'current');
                statusElement.textContent = '잠김';
                stepIcon.style.filter = 'grayscale(1) brightness(0.5)';
            }
        }

        if (pathElement && index < stepInfo.position - 1) {
            pathElement.classList.add('completed');
        }
    });

    // 탐험가 캐릭터 위치 이동
    const explorerChar = document.getElementById('explorer-position');
    if (explorerChar) {
        explorerChar.style.left = `${stepInfo.progress}%`;
    }
}

function updateHtpProgress(stage, drawingType, isQuestion = false) {
    const progressBar = document.getElementById('htp-progress-bar');
    const progressPercent = document.getElementById('htp-progress-percent');
    
    if (!progressBar || !progressPercent) {
        console.log('진행바 요소를 찾을 수 없습니다:', { progressBar, progressPercent });
        return;
    }
    
    const stageMap = {
        'house': isQuestion ? 2 : 1,
        'tree': isQuestion ? 4 : 3, 
        'person': isQuestion ? 6 : 5
    };
    
    const currentStage = stageMap[drawingType] || 1;
    const progress = (currentStage / 6) * 100;
    const roundedProgress = Math.round(progress);
    
    // 번역 함수 우선순위: window.t > window.I18n.t
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t.bind(window.I18n);
    }
    
    // 안전한 번역 함수
    const safeT = (key, fallback) => {
        if (!t) return fallback;
        try {
            const result = t(key);
            return (result && result !== key) ? result : fallback;
        } catch (error) {
            console.warn(`번역 오류: ${key}`, error);
            return fallback;
        }
    };
    
    const stageTexts = {
        1: safeT('htp.drawing.progress.stages.1', '집 그리기'),
        2: safeT('htp.drawing.progress.stages.2', '집 질문답변'),
        3: safeT('htp.drawing.progress.stages.3', '나무 그리기'),
        4: safeT('htp.drawing.progress.stages.4', '나무 질문답변'),
        5: safeT('htp.drawing.progress.stages.5', '사람 그리기'),
        6: safeT('htp.drawing.progress.stages.6', '사람 질문답변')
    };
    
    const stageIcons = {
        1: '🏠', 2: '🏠', 3: '🌳', 4: '🌳', 5: '👤', 6: '👤'
    };
    
    const currentText = stageTexts[currentStage];
    const currentIcon = stageIcons[currentStage];
    
    console.log('HTP 진행바 업데이트:', { drawingType, isQuestion, currentStage, progress, roundedProgress });
    
    // 진행바 컨테이너 확인 및 강제 표시
    const progressContainer = progressBar.parentElement;
    if (progressContainer) {
        progressContainer.style.display = 'block';
        progressContainer.style.visibility = 'visible';
        progressContainer.style.opacity = '1';
    }
    
    // 진행바 업데이트를 강제로 적용 (배경색 포함)
    progressBar.style.width = `${progress}%`;
    progressBar.style.display = 'block';
    progressBar.style.visibility = 'visible';
    progressBar.style.minWidth = progress > 0 ? `${progress}%` : '1px';
    progressBar.style.background = 'linear-gradient(90deg, #4DB6AC 0%, #26A69A 100%)';
    progressBar.style.backgroundColor = '#4DB6AC';
    progressBar.style.height = '100%';
    progressBar.style.borderRadius = '8px';
    progressBar.setAttribute('data-stage', currentStage.toString());
    
    // CSS 변수를 사용한 추가 방법
    progressBar.style.setProperty('--progress-width', `${progress}%`);
    document.documentElement.style.setProperty('--htp-progress', `${progress}%`);
    
    // 클래스 강제 적용
    progressBar.className = 'htp-progress-fill visible';
    progressBar.setAttribute('data-progress', `${progress}%`);
    
    // 진행 상태 텍스트 업데이트 (강력하게)
    const stageWord = safeT('htp.drawing.progress.stageText', '단계');
    const newText = `${roundedProgress}% (${currentIcon} ${currentText} - ${currentStage}/6${stageWord})`;
    progressPercent.textContent = newText;
    progressPercent.innerHTML = newText;
    progressPercent.innerText = newText;
    progressPercent.style.display = 'block';
    progressPercent.style.visibility = 'visible';
    
    // 모든 동일한 ID를 가진 요소들 업데이트
    const allProgressTexts = document.querySelectorAll('#htp-progress-percent, .htp-progress-label + span, [id*="progress-percent"]');
    allProgressTexts.forEach(element => {
        if (element) {
            element.textContent = newText;
            element.innerHTML = newText;
            element.style.display = 'block';
            element.style.visibility = 'visible';
        }
    });
    
    // 강제로 스타일 적용을 위한 리플로우 트리거
    progressBar.offsetHeight;
    progressPercent.offsetHeight;
    
    console.log('진행바 업데이트 후 상태:', {
        width: progressBar.style.width,
        display: progressBar.style.display,
        visibility: progressBar.style.visibility,
        background: progressBar.style.background,
        backgroundColor: progressBar.style.backgroundColor,
        text: progressPercent.textContent
    });
    
    // 추가 강제 업데이트 (더 강력하게)
    setTimeout(() => {
        progressBar.style.cssText += `
            width: ${progress}% !important; 
            display: block !important; 
            visibility: visible !important;
            background: linear-gradient(90deg, #4DB6AC 0%, #26A69A 100%) !important;
            background-color: #4DB6AC !important;
            height: 100% !important;
            border-radius: 8px !important;
        `;
        
        // 텍스트도 다시 한 번 강제 업데이트
        const finalText = `${roundedProgress}% (${currentIcon} ${currentText} - ${currentStage}/6${stageWord})`;
        progressPercent.textContent = finalText;
        progressPercent.innerHTML = finalText;
        
        // 모든 중복 요소들도 업데이트
        const allTexts = document.querySelectorAll('#htp-progress-percent, [id="htp-progress-percent"]');
        allTexts.forEach(el => {
            if (el) {
                el.textContent = finalText;
                el.innerHTML = finalText;
                el.style.display = 'block';
                el.style.visibility = 'visible';
            }
        });
        
        // 클래스도 강제 적용
        progressBar.classList.remove('hidden');
        progressBar.classList.add('visible');
        
        console.log('강제 업데이트 완료:', {
            width: progressBar.style.width,
            background: progressBar.style.background,
            backgroundColor: progressBar.style.backgroundColor,
            textContent: progressPercent.textContent,
            duplicateTexts: allTexts.length
        });
    }, 50);
}

// ================================================================
// 6. HTP 검사 진행 제어
// ================================================================

function initHtpView() {
    // 상태 초기화
    HtpState.currentStep = 'intro';
    HtpState.currentDrawingType = '';
    HtpState.drawings = { house: null, tree: null, person: null };
    HtpState.answers = { house: {}, tree: {}, person: {} };
    HtpState.analysisResult = null;
    HtpState.currentAnalysis = null;
    HtpState.isDrawing = false;
    HtpState.cursorX = 0;
    HtpState.cursorY = 0;
    HtpState.explorerProgress = 0;
    HtpState.brushSize = 2;
    HtpState.currentTool = 'pen';

    showHtpStep('intro');
    
    // HTP 모듈 진입 시 번역 강제 적용 (한국어가 아닌 경우에만)
    setTimeout(() => {
        if (window.I18n && window.I18n.currentLanguage !== 'ko' && window.I18n.translatePage) {
            console.log('HTP 모듈 진입 - 번역 강제 적용 시작');
            
            // 현재 표시된 HTP 화면에 번역 적용
            const htpIntroScreen = document.getElementById('htp-intro');
            if (htpIntroScreen && !htpIntroScreen.classList.contains('hidden')) {
                console.log('HTP 소개 화면 번역 적용');
                window.I18n.translateElement(htpIntroScreen);
            }
            
            // 전체 HTP 모듈 영역에 번역 적용
            const htpModule = document.getElementById('htp-module');
            if (htpModule) {
                console.log('HTP 모듈 전체 번역 적용');
                window.I18n.translateElement(htpModule);
            }
            
            console.log('HTP 모듈 번역 강제 적용 완료');
        } else {
            console.log('한국어이므로 HTP 모듈 번역 건너뜀');
        }
    }, 100);
}

function startHtpAdventure() {
    // 안전한 초기화 (initHtpModule이 호출되지 않은 경우 대비)
    if (!window.currentHTPQuestions) {
        window.currentHTPQuestions = {
            house: [],
            tree: [],
            person: []
        };
        console.log('window.currentHTPQuestions 안전 초기화 완료');
    }
    
    HtpState.currentDrawingType = 'house';
    setupDrawingScreen('house');
    updateExplorerProgress('house', false);
    showHtpStep('drawing');
}

function setupDrawingScreen(type) {
    HtpState.currentDrawingType = type;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    updateHtpProgress('drawing', type, false);

    const titleEl = document.getElementById('htp-drawing-title');
    const instructionEl = document.getElementById('htp-drawing-instruction');
    
    // 번역 시스템이 로드될 때까지 기다린 후 UI 업데이트
    function updateUIWithTranslations() {
        if (titleEl && instructionEl) {
            const instruction = getExplorerInstructions(type);
            
            // 학생 이름 가져오기
            let studentName = '';
            try {
                const currentUser = window.AppState?.currentUser;
                if (currentUser && currentUser.name) {
                    studentName = currentUser.name;
                } else {
                    // localStorage에서 가져오기
                    const savedUserData = localStorage.getItem('currentUser');
                    if (savedUserData) {
                        const userData = JSON.parse(savedUserData);
                        studentName = userData.name || '';
                    }
                }
            } catch (error) {
                console.warn('학생 이름 가져오기 실패:', error);
            }
            
            // 학생 이름이 있으면 치환, 없으면 기본 텍스트
            const instructionText = studentName 
                ? instruction.instruction.replace('{studentName}', studentName)
                : instruction.instruction.replace('{studentName} ', ''); // 이름 부분만 제거
            
            // 번역 함수 우선순위: window.t > window.I18n.t
            let t = null;
            if (typeof window.t === 'function') {
                t = window.t;
            } else if (window.I18n && typeof window.I18n.t === 'function') {
                t = window.I18n.t.bind(window.I18n);
            }
            
            // 안전한 번역 함수
            const safeT = (key, fallback) => {
                if (!t) return fallback;
                try {
                    const result = t(key);
                    return (result && result !== key) ? result : fallback;
                } catch (error) {
                    console.warn(`번역 오류: ${key}`, error);
                    return fallback;
                }
            };
            
            const timeEstimate = safeT('htp.drawing.timeEstimate', '⏱️ 예상 소요시간: 5-10분');
            
            // 제목 업데이트 - HTML data-i18n 속성도 함께 업데이트
            titleEl.innerHTML = `${instruction.title} <span class="time-estimate-inline">${timeEstimate}</span>`;
            titleEl.setAttribute('data-i18n', `htp.drawing.titles.${type}`);
            
            // 즉시 번역 적용 (현재 화면이 표시되어 있다면)
            if (!titleEl.closest('.hidden') && window.I18n) {
                window.I18n.translateElement(titleEl);
            }
            
            instructionEl.innerHTML = `
                <div class="explorer-instruction">
                    <div class="main-instruction">${instructionText}</div>
                    <div class="sub-instruction">${instruction.subtext}</div>
                    <div class="guide-message">${instruction.guide}</div>
                </div>
            `;
        }
        
        // 도구 영역의 번역도 강제 적용
        const drawingArea = document.getElementById('drawing-area');
        if (drawingArea && window.I18n) {
            window.I18n.translateElement(drawingArea);
        }
    }
    
    // 즉시 업데이트 시도
    updateUIWithTranslations();
    
    // 번역 시스템이 로드된 후 다시 업데이트
    if (window.I18n) {
        // 이미 로드된 경우
        setTimeout(() => {
            updateUIWithTranslations();
            // 그림 그리기 화면에서도 강제 번역 적용
            forceTranslateHtpScreen();
        }, 100);
    } else {
        // 로드될 때까지 기다림
        function waitForTranslations() {
            if (window.I18n && window.I18n.translations) {
                updateUIWithTranslations();
                forceTranslateHtpScreen();
            } else {
                setTimeout(waitForTranslations, 100);
            }
        }
        waitForTranslations();
    }
    
    // 언어가 변경될 때 UI 다시 업데이트
    function handleLanguageChange() {
        console.log('🌐 HTP 모듈 언어 변경 감지:', window.I18n ? window.I18n.currentLanguage : 'unknown');
        setTimeout(() => {
            updateUIWithTranslations();
            // 진행바도 다시 업데이트
            if (HtpState.currentDrawingType) {
                updateHtpProgress('drawing', HtpState.currentDrawingType, false);
            }
            
            // 현재 보이는 HTP 화면의 모든 요소에 번역 적용
            const currentHtpScreen = document.querySelector('#htp-module:not(.hidden) .module-content:not(.hidden)');
            if (currentHtpScreen && window.I18n) {
                console.log('🔄 HTP 현재 화면 전체 번역 재적용');
                window.I18n.translateElement(currentHtpScreen);
                
                // 질문 화면이 활성화되어 있으면 질문 제목도 번역
                const questionScreen = document.getElementById('htp-questions');
                if (questionScreen && !questionScreen.classList.contains('hidden')) {
                    const questionTitle = document.getElementById('htp-question-title');
                    if (questionTitle) {
                        window.I18n.translateElement(questionTitle);
                    }
                }
                
                // 이전 단계 버튼 텍스트도 업데이트
                if (typeof updatePreviousStepButton === 'function') {
                    updatePreviousStepButton();
                }
            }
            
            // 🔧 파일 업로드 및 도구 이벤트 재설정 (언어 변경 시)
            setTimeout(() => {
                setupFileUploadForDrawing();
                console.log('🔄 언어 변경 시 도구 이벤트 재설정 완료');
            }, 50);
            
            // 🔧 강제 번역 추가 (이벤트 재설정 후)
            setTimeout(() => {
                forceTranslateHtpScreen();
            }, 100);
        }, 100);
    }
    
    // 언어 변경 이벤트 리스너 등록 (중복 방지)
    if (!window.htpLanguageHandlerAdded) {
        window.addEventListener('languageChanged', handleLanguageChange);
        window.htpLanguageHandlerAdded = true;
        console.log('🔗 HTP 모듈 언어 변경 이벤트 리스너 등록 완료');
        
        // 🔧 언어 선택기에 직접 이벤트 리스너 추가
        const setupLanguageSelectorListener = () => {
            const languageSelector = document.getElementById('language-selector');
            if (languageSelector && !languageSelector.hasAttribute('htp-listener-added')) {
                languageSelector.setAttribute('htp-listener-added', 'true');
                languageSelector.addEventListener('change', function(e) {
                    console.log('🎛️ HTP: 언어 선택기 변경 감지:', e.target.value);
                    setTimeout(() => {
                        // 먼저 도구 이벤트 재설정
                        setupFileUploadForDrawing();
                        console.log('🔄 언어 선택기 변경 시 도구 이벤트 재설정');
                        
                        // 그 다음 번역 적용
                        setTimeout(() => {
                            forceTranslateHtpScreen();
                        }, 50);
                    }, 100);
                });
                console.log('✅ HTP: 언어 선택기에 직접 리스너 추가됨');
            }
        };
        
        // 즉시 실행 및 주기적 체크
        setupLanguageSelectorListener();
        setTimeout(setupLanguageSelectorListener, 1000);
        setTimeout(setupLanguageSelectorListener, 3000);
    }

    setTimeout(() => {
        initCanvas();
        setDrawingMode('draw');
        setDrawingTool('pen');
        restorePreviousDrawing(type);
        setupFileUploadForDrawing(); // 파일 업로드 이벤트 설정
        updatePreviousStepButton();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
        // 🔧 강제 번역 적용 추가
        forceTranslateHtpScreen();
    }, 100);
}

// ================================================================
// 7. 캔버스 그리기 기능
// ================================================================

function initCanvas() {
    const canvas = document.getElementById('htp-canvas');
    if (!canvas) return;

    const containerWidth = canvas.parentElement.clientWidth - 40;
    const canvasWidth = Math.min(containerWidth, 800);
    const canvasHeight = Math.min(canvasWidth * 0.7, 400);

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    canvas.style.width = '100%';
    canvas.style.height = `${canvasHeight}px`;
    canvas.style.maxHeight = '400px';

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawGridGuide(ctx, canvas.width, canvas.height);

    HtpState.canvas = canvas;
    HtpState.ctx = ctx;

    // 그리기 이벤트 리스너 설정 (중복 방지)
    if (!canvas.hasAttribute('data-drawing-events-bound')) {
        canvas.setAttribute('data-drawing-events-bound', 'true');
        
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);

        // 터치 이벤트 지원
        canvas.addEventListener('touchstart', handleTouchStart);
        canvas.addEventListener('touchmove', handleTouchMove);
        canvas.addEventListener('touchend', stopDrawing);
        
        console.log('캔버스 이벤트 리스너 등록됨');
    }

    canvas.style.cursor = 'crosshair';
}

function drawGridGuide(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 0.5;

    for (let x = 0; x <= width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }

    for (let y = 0; y <= height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    ctx.restore();
}

function startDrawing(e) {
    e.preventDefault();
    if (!HtpState.canvas || !HtpState.ctx) return;

    HtpState.isDrawing = true;
    const rect = HtpState.canvas.getBoundingClientRect();
    const scaleX = HtpState.canvas.width / rect.width;
    const scaleY = HtpState.canvas.height / rect.height;

    HtpState.cursorX = (e.clientX - rect.left) * scaleX;
    HtpState.cursorY = (e.clientY - rect.top) * scaleY;
}

function draw(e) {
    e.preventDefault();
    if (!HtpState.isDrawing || !HtpState.canvas || !HtpState.ctx) return;

    const rect = HtpState.canvas.getBoundingClientRect();
    const scaleX = HtpState.canvas.width / rect.width;
    const scaleY = HtpState.canvas.height / rect.height;

    const currentX = (e.clientX - rect.left) * scaleX;
    const currentY = (e.clientY - rect.top) * scaleY;

    HtpState.ctx.beginPath();

    if (HtpState.currentTool === 'eraser') {
        const eraserSize = HtpState.brushSize * 5;
        HtpState.ctx.save();
        HtpState.ctx.beginPath();
        HtpState.ctx.arc(currentX, currentY, eraserSize, 0, Math.PI * 2);
        HtpState.ctx.clip();
        HtpState.ctx.fillStyle = '#ffffff';
        HtpState.ctx.fillRect(
            currentX - eraserSize, 
            currentY - eraserSize, 
            eraserSize * 2, 
            eraserSize * 2
        );
        HtpState.ctx.restore();
    } else {
        HtpState.ctx.moveTo(HtpState.cursorX, HtpState.cursorY);
        HtpState.ctx.lineTo(currentX, currentY);
        HtpState.ctx.strokeStyle = '#000000';
        HtpState.ctx.lineWidth = HtpState.brushSize;
        HtpState.ctx.lineCap = 'round';
        HtpState.ctx.stroke();
    }

    HtpState.cursorX = currentX;
    HtpState.cursorY = currentY;
}

function stopDrawing() {
    HtpState.isDrawing = false;
}

function handleTouchStart(e) {
    e.preventDefault();
    if (!HtpState.canvas) return;

    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    HtpState.canvas.dispatchEvent(mouseEvent);
}

function handleTouchMove(e) {
    e.preventDefault();
    if (!HtpState.canvas) return;

    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    HtpState.canvas.dispatchEvent(mouseEvent);
}

// ================================================================
// 8. 그리기 도구 및 옵션 제어
// ================================================================

function setDrawingMode(mode) {
    HtpState.currentDrawingMode = mode;

    const drawBtn = document.getElementById('draw-option');
    const uploadBtn = document.getElementById('upload-option');
    const drawingArea = document.getElementById('drawing-area');
    const uploadArea = document.getElementById('upload-area');

    if (drawBtn && uploadBtn && drawingArea && uploadArea) {
        if (mode === 'draw') {
            drawBtn.classList.add('active');
            uploadBtn.classList.remove('active');
            drawingArea.classList.remove('hidden');
            uploadArea.classList.add('hidden');
            
            // 🔧 그리기 영역 표시 시 도구 레이블 명시적 적용
            setTimeout(() => {
                const currentLanguage = window.I18n?.currentLanguage || 'ko';
                const thicknessLabel = document.querySelector('label[data-i18n="htp.drawing.tools.thickness"]');
                if (thicknessLabel) {
                    if (currentLanguage === 'ko') {
                        thicknessLabel.textContent = '굵기:';
                    } else if (window.I18n && window.I18n.t) {
                        const translatedLabel = window.I18n.t('htp.drawing.tools.thickness');
                        if (translatedLabel && translatedLabel !== 'htp.drawing.tools.thickness') {
                            thicknessLabel.textContent = translatedLabel;
                        }
                    }
                    console.log(`🔧 도구 레이블 적용 완료 (${currentLanguage}): ${thicknessLabel.textContent}`);
                }
            }, 50);
        } else {
            drawBtn.classList.remove('active');
            uploadBtn.classList.add('active');
            drawingArea.classList.add('hidden');
            uploadArea.classList.remove('hidden');
            
            // 🔧 업로드 영역 표시 시 한국어 텍스트 명시적 적용
            setTimeout(() => {
                const currentLanguage = window.I18n?.currentLanguage || 'ko';
                
                // 드래그 텍스트 처리
                const dragText = uploadArea.querySelector('[data-i18n="htp.drawing.upload.dragText"]');
                if (dragText) {
                    if (currentLanguage === 'ko') {
                        dragText.textContent = '🖼️ 그림 파일을 여기에 드래그하거나';
                    } else if (window.I18n && window.I18n.t) {
                        const translated = window.I18n.t('htp.drawing.upload.dragText');
                        if (translated && translated !== 'htp.drawing.upload.dragText') {
                            dragText.textContent = translated;
                        }
                    }
                }
                
                // 파일 선택 버튼 처리
                const fileSelectBtn = uploadArea.querySelector('[data-i18n="htp.drawing.upload.selectFile"]');
                if (fileSelectBtn) {
                    if (currentLanguage === 'ko') {
                        fileSelectBtn.textContent = '📁 파일 선택';
                    } else if (window.I18n && window.I18n.t) {
                        const translated = window.I18n.t('htp.drawing.upload.selectFile');
                        if (translated && translated !== 'htp.drawing.upload.selectFile') {
                            fileSelectBtn.textContent = translated;
                        }
                    }
                    

                }
                
                console.log(`🔧 업로드 영역 언어 적용 완료 (${currentLanguage})`);
            }, 50);
        }
    }
}

function setDrawingTool(tool) {
    HtpState.currentTool = tool;

    const penBtn = document.getElementById('pen-tool');
    const eraserBtn = document.getElementById('eraser-tool');

    if (penBtn && eraserBtn) {
        if (tool === 'pen') {
            penBtn.classList.add('active');
            eraserBtn.classList.remove('active');
        } else {
            penBtn.classList.remove('active');
            eraserBtn.classList.add('active');
        }
    }

    if (HtpState.canvas) {
        if (tool === 'eraser') {
            HtpState.canvas.style.cursor = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000000\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\'%3E%3C/path%3E%3Cpath d=\'M15 3h6v6\'%3E%3C/path%3E%3Cpath d=\'M10 14L21 3\'%3E%3C/path%3E%3C/svg%3E") 0 24, auto';
        } else {
            HtpState.canvas.style.cursor = 'crosshair';
        }
    }
}

function updateBrushSize(size) {
    HtpState.brushSize = parseInt(size, 10) || 2;
    const sizeDisplay = document.getElementById('size-display');
    if (sizeDisplay) {
        sizeDisplay.textContent = HtpState.brushSize;
    }
}

async function clearCanvas() {
    if (!HtpState.canvas || !HtpState.ctx) return;

    if (await window.showConfirm(t('htp.confirmRedraw'))) {
        HtpState.ctx.fillStyle = '#ffffff';
        HtpState.ctx.fillRect(0, 0, HtpState.canvas.width, HtpState.canvas.height);
        drawGridGuide(HtpState.ctx, HtpState.canvas.width, HtpState.canvas.height);
    }
}

// ================================================================
// 9. 그림 제출 및 질문 생성
// ================================================================

function submitDrawing() {
    if (!HtpState.canvas) {
        alert("🎨 먼저 그림을 그려주세요!");
        return;
    }

    const imageData = HtpState.ctx.getImageData(0, 0, HtpState.canvas.width, HtpState.canvas.height);
    const pixels = imageData.data;

    let isCanvasEmpty = true;
    for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] !== 255 || pixels[i + 1] !== 255 || pixels[i + 2] !== 255) {
            isCanvasEmpty = false;
            break;
        }
    }

    if (isCanvasEmpty) {
        alert("🎨 아직 그림이 없어요! 멋진 그림을 그려주세요!");
        return;
    }

    // 그림은 검증하지 않고 바로 저장하고 다음 단계 진행
    HtpState.drawings[HtpState.currentDrawingType] = HtpState.canvas.toDataURL('image/png');
    generateQuestions(HtpState.currentDrawingType);
}

async function generateQuestions(type) {
    showLoading(t('htp.loading.preparingQuestions') || 'AI가 그림을 분석 중이에요...');

    try {
        const imageData = HtpState.drawings[type];

        // 학년 정보 가져오기 (기본값: 3학년)
        const userGrade = AppState.currentUser?.grade || 3;
        
        // 학년별 질문 개수 설정
        // 3, 4학년: 6개 질문
        // 5, 6학년: 7개 질문
        const targetQuestionCount = (userGrade >= 5) ? 7 : 6;

        // 백업용 대체 질문들 (AI가 없을 때 또는 보충용) - 이유와 까닭을 묻는 질문으로 개선
        const backupQuestions = {
            house: [
                "이 집에는 어떤 사람들이 살고 있을 것 같아? 어떻게 알 수 있어?",
                "이 집에서 가장 중요한 부분은 어디야? 왜 그 부분이 중요하다고 생각해?",
                "이 집의 문과 창문은 어떤 느낌이야? 어떤 모습을 보고 그렇게 생각했어?",
                "이 집 주변에는 어떤 것들이 있을까? 왜 그런 것들이 있다고 생각해?",
                "만약 이 집이 사람이라면 어떤 기분일까? 집의 어떤 모습 때문에 그런 기분일 것 같아?",
                "이 집에서는 어떤 재미있는 일들이 일어날까? 어떤 부분을 보고 그렇게 생각해?",
                "이 집에서 가장 편안한 곳은 어디일까? 왜 그곳이 편안할 것 같아?",
                "이 집에 놀러간다면 무엇을 하고 싶어? 그렇게 하고 싶은 이유는 뭐야?",
                "이 집의 지붕은 집을 잘 보호해줄까? 어떤 모습을 보고 그렇게 생각해?",
                "이 집에서 가장 마음에 드는 부분은 어디야? 왜 그 부분이 좋아?"
            ],
            tree: [
                "이 나무는 몇 살 정도로 보여? 어떤 부분을 보고 그 나이라고 생각해?",
                "이 나무의 뿌리는 어떤 모습일까? 왜 그런 모습일 것 같아?",
                "이 나무에게 바람이 불면 어떻게 될까? 어떤 모습을 보고 그렇게 생각해?",
                "이 나무 위에는 무엇이 살고 있을까? 왜 그런 것들이 살 것 같아?",
                "이 나무가 계절마다 어떻게 변할까? 어떤 부분을 보고 그렇게 생각해?",
                "이 나무가 말할 수 있다면 무엇을 말할까? 어떤 기분으로 그런 말을 할까?",
                "이 나무 주변에는 어떤 친구들이 있을까? 왜 그런 친구들이 있을 것 같아?",
                "이 나무는 어떤 날씨를 가장 좋아할까? 어떤 이유로 그 날씨를 좋아할까?",
                "이 나무의 가지들은 어떤 이야기를 할까? 가지 모습을 보고 왜 그런 이야기를 할 것 같아?",
                "이 나무가 가장 자랑스러워하는 부분은 어디일까? 왜 그 부분을 자랑스러워할까?"
            ],
            person: [
                "이 사람은 지금 무엇을 생각하고 있을까? 어떤 표정이나 모습을 보고 그렇게 생각해?",
                "이 사람이 가장 좋아하는 것은 무엇일까? 어떤 모습에서 그걸 알 수 있어?",
                "이 사람은 어디로 가고 있는 것 같아? 어떤 모습을 보고 그렇게 생각해?",
                "이 사람의 하루는 어떻게 보낼까? 어떤 모습에서 그런 하루를 보낼 것 같다고 생각해?",
                "이 사람에게 가장 소중한 것은 무엇일까? 왜 그것이 소중할 것 같아?",
                "이 사람이 꿈꾸는 것은 무엇일까? 어떤 모습을 보고 그런 꿈을 꿀 것 같다고 생각해?",
                "이 사람의 가장 친한 친구는 어떤 사람일까? 왜 그런 친구와 친할 것 같아?",
                "이 사람이 가장 행복할 때는 언제일까? 어떤 이유로 그때 행복할까?",
                "이 사람이 가장 잘하는 것은 무엇일까? 어떤 모습에서 그걸 잘할 것 같다고 생각해?",
                "이 사람은 어떤 기분이야? 어떤 표정이나 자세를 보고 그런 기분이라고 생각해?"
            ]
        };

        let finalQuestions = []; // 기본 질문 없이 AI 생성 질문만 사용

        // 🆕 통일된 API 키 관리 함수 사용
        const activeApiKey = await window.getActiveApiKey();
        if (activeApiKey && activeApiKey.trim() !== '') {
            try {
                // 번역된 분석 메시지
                const analysisMessage = window.t ? window.t('htp.analysis.loading.title') : '🤖 AI가 그림을 자세히 분석하고 있어요...';
                showLoading(analysisMessage);
                const aiQuestions = await generateGeminiQuestions(type, imageData, targetQuestionCount);

                if (aiQuestions && aiQuestions.length > 0) {
                    // AI가 생성한 질문 정리 (번호 제거)
                    const cleanedAIQuestions = aiQuestions.map(q => 
                        q.replace(/^\d+\.\s*/, '').trim()
                    );

                    // 목표 개수만큼 AI 질문 사용
                    finalQuestions = cleanedAIQuestions.slice(0, targetQuestionCount);
                    
                    // AI 질문이 부족한 경우 백업 질문에서 보충
                    if (finalQuestions.length < targetQuestionCount) {
                        const neededCount = targetQuestionCount - finalQuestions.length;
                        const supplementQuestions = backupQuestions[type]
                            .filter(q => !finalQuestions.some(fq => 
                                fq.toLowerCase().trim() === q.toLowerCase().trim()
                            ))
                            .slice(0, neededCount);
                        finalQuestions = [...finalQuestions, ...supplementQuestions];
                    }
                } else {
                    // AI 응답이 없는 경우 백업 질문에서 목표 개수만큼 선택
                    finalQuestions = backupQuestions[type].slice(0, targetQuestionCount);
                }

            } catch (error) {
                console.error('AI 질문 생성 오류:', error);
                // 오류 시 백업 질문에서 목표 개수만큼 선택
                finalQuestions = backupQuestions[type].slice(0, targetQuestionCount);
            }
        } else {
            // API 키가 없는 경우 백업 질문에서 목표 개수만큼 선택
            finalQuestions = backupQuestions[type].slice(0, targetQuestionCount);
        }

        displayHtpQuestions(type, finalQuestions);
        showHtpStep('questions');
        
        // 질문 화면 전환 후 진행바 강제 업데이트
        setTimeout(() => {
            updateHtpProgress('questions', type, true);
            updateExplorerProgress(type, true);
            console.log('질문 화면 전환 완료 - 진행바 재업데이트 실행');
        }, 100);

    } catch (error) {
        console.error('질문 생성 오류:', error);
        alert('질문을 준비하는 중 문제가 발생했어요. 다시 시도해주세요.');
    } finally {
        hideLoading();
    }
}

// 질문 유사도 계산 함수 (중복 체크용)
function calculateSimilarity(str1, str2) {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();
    
    // 간단한 단어 기반 유사도 계산
    const words1 = s1.split(/\s+/);
    const words2 = s2.split(/\s+/);
    
    const commonWords = words1.filter(word => words2.includes(word));
    const similarity = (commonWords.length * 2) / (words1.length + words2.length);
    
    return similarity;
}

async function generateGeminiQuestions(type, imageData, targetCount = 6) {
    if (!AppState.apiKey) return null;

    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    const base64ImageData = imageData.split(',')[1];
    
    // 현재 언어 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    
    // 언어별 설정
    let gradeInfo, typeLabel, prompt;
    
    if (currentLanguage === 'ko') {
        gradeInfo = AppState.currentUser?.grade ? `${AppState.currentUser.grade}학년` : '초등학생';
        typeLabel = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';
        
        // 질문 예시 생성 (목표 개수에 맞춘 번호 형식)
        const questionExamples = Array.from({length: targetCount}, (_, i) => 
            `${i + 1}. ${i === 0 ? '첫 번째' : i === 1 ? '두 번째' : i === 2 ? '세 번째' : 
                  i === 3 ? '네 번째' : i === 4 ? '다섯 번째' : i === 5 ? '여섯 번째' : `${i + 1}번째`} 질문?`
        ).join('\n    ');

        prompt = `당신은 HTP(House-Tree-Person) 그림검사 전문가입니다.
    ${gradeInfo}이 그린 ${typeLabel} 그림을 HTP 심리검사 이론에 따라 분석하고, 다음 관점에서 정확히 ${targetCount}개의 질문을 한국어로 만드세요.

    HTP 분석 관점:
    ${type === 'house' ? 
        `- 집의 구조적 요소 (문, 창문, 지붕, 굴뚝 등)
        - 접근성과 개방성 (문의 크기, 창문의 상태)
        - 안정성과 견고함 (기초, 균형감)
        - 환경과의 관계 (주변 요소들)` :
    type === 'tree' ?
        `- 나무의 생명력과 성장 (줄기, 가지, 잎)
        - 뿌리와 기반 (안정성, 지지체계)
        - 환경적응 (바람, 계절 변화에 대한 반응)
        - 나무의 전체적 인상 (건강함, 활력)` :
        `- 신체상과 자아개념 (비례, 완성도)
        - 사회적 상호작용 (표정, 자세, 방향)
        - 활동성과 에너지 (동작, 위치)
        - 정서적 상태 (전체적 분위기)`
    }

    질문 생성 규칙:
    1. ${gradeInfo}이 이해할 수 있는 쉬운 어휘 사용
    2. 그림의 구체적 특징에 기반한 질문
    3. 심리적 투사를 이끌어낼 수 있는 개방형 질문
    4. 1번부터 번호를 매겨 "1. 질문내용?" 형식으로 작성
    5. 모든 질문은 물음표(?)로 끝나야 함
    6. 정확히 ${targetCount}개의 질문만 제시 (반드시 ${targetCount}개를 모두 생성)
    
    ⭐ 중요한 질문 작성 원칙:
    - 단답형 질문을 피하고, 반드시 이유나 까닭을 함께 물어보세요
    - "왜 그렇게 생각해?", "어떤 이유로?", "그렇게 생각한 까닭은?", "어떻게 그런 기분이 들어?" 등을 질문에 포함
    - 예시: "지붕이 집을 잘 보호해줄 것 같아? 왜 그렇게 생각해?"
    - 예시: "이 나무는 건강해 보여? 어떤 부분을 보고 그렇게 생각했어?"
    - 예시: "이 사람은 어떤 기분일까? 어떤 모습을 보고 그런 기분이라고 생각해?"
    
    질문 형태 예시:
    - "○○한 것 같아? 왜 그렇게 생각해?"
    - "○○는 어떤 느낌이야? 어떤 부분 때문에 그런 느낌이 들어?"
    - "○○이 ○○한 이유는 뭘까? 어떻게 알 수 있어?"

    형식:
    ${questionExamples}`;
    
    } else if (currentLanguage === 'en') {
        gradeInfo = AppState.currentUser?.grade ? `Grade ${AppState.currentUser.grade}` : 'elementary student';
        typeLabel = type === 'house' ? 'house' : type === 'tree' ? 'tree' : 'person';
        
        const questionExamples = Array.from({length: targetCount}, (_, i) => 
            `${i + 1}. ${i === 0 ? 'First' : i === 1 ? 'Second' : i === 2 ? 'Third' : 
                  i === 3 ? 'Fourth' : i === 4 ? 'Fifth' : i === 5 ? 'Sixth' : `${i + 1}th`} question?`
        ).join('\n    ');

        prompt = `You are an HTP (House-Tree-Person) drawing test expert.
    Analyze the ${typeLabel} drawing drawn by ${gradeInfo} according to HTP psychological test theory, and create exactly ${targetCount} questions in English from the following perspectives.

    HTP Analysis Perspectives:
    ${type === 'house' ? 
        `- Structural elements of the house (door, windows, roof, chimney, etc.)
        - Accessibility and openness (door size, window condition)
        - Stability and solidity (foundation, balance)
        - Relationship with environment (surrounding elements)` :
    type === 'tree' ?
        `- Tree's vitality and growth (trunk, branches, leaves)
        - Roots and foundation (stability, support system)
        - Environmental adaptation (response to wind, seasonal changes)
        - Overall impression of the tree (health, vitality)` :
        `- Body image and self-concept (proportion, completeness)
        - Social interaction (expression, posture, direction)
        - Activity and energy (movement, position)
        - Emotional state (overall atmosphere)`
    }

    Question Creation Rules:
    1. Use easy vocabulary that ${gradeInfo} can understand
    2. Questions based on specific features of the drawing
    3. Open-ended questions that can elicit psychological projection
    4. Number from 1 and write in "1. Question content?" format
    5. All questions must end with a question mark (?)
    6. Present exactly ${targetCount} questions only (must generate all ${targetCount})
    
    ⭐ Important Question Writing Principles:
    - Avoid short answer questions, always ask for reasons or causes together
    - Include "Why do you think so?", "For what reason?", "What makes you think that?", "How does that make you feel?" etc. in questions
    - Example: "Does the roof protect the house well? Why do you think so?"
    - Example: "Does this tree look healthy? What part made you think that?"
    - Example: "What mood is this person in? What made you think they feel that way?"
    
    Question Format Examples:
    - "Does it seem ○○? Why do you think so?"
    - "How does ○○ feel? What part makes you feel that way?"
    - "What might be the reason ○○ is ○○? How can you tell?"

    Format:
    ${questionExamples}`;
    
    } else if (currentLanguage === 'th') {
        gradeInfo = AppState.currentUser?.grade ? `ชั้น ${AppState.currentUser.grade}` : 'นักเรียนประถม';
        typeLabel = type === 'house' ? 'บ้าน' : type === 'tree' ? 'ต้นไม้' : 'คน';
        
        const questionExamples = Array.from({length: targetCount}, (_, i) => 
            `${i + 1}. คำถามที่ ${i + 1}?`
        ).join('\n    ');

        prompt = `คุณเป็นผู้เชี่ยวชาญการทดสอบภาพวาด HTP (บ้าน-ต้นไม้-คน)
    วิเคราะห์ภาพวาด${typeLabel}ที่วาดโดย${gradeInfo}ตามทฤษฎีการทดสอบทางจิตวิทยา HTP และสร้างคำถามจำนวน ${targetCount} ข้อเป็นภาษาไทยจากมุมมองต่อไปนี้

    มุมมองการวิเคราะห์ HTP:
    ${type === 'house' ? 
        `- องค์ประกอบโครงสร้างของบ้าน (ประตู หน้าต่าง หลังคา ปล่องไฟ ฯลฯ)
        - การเข้าถึงและความเปิดกว้าง (ขนาดประตู สภาพหน้าต่าง)
        - ความมั่นคงและแข็งแรง (ฐานราก ความสมดุล)
        - ความสัมพันธ์กับสิ่งแวดล้อม (องค์ประกอบโดยรอบ)` :
    type === 'tree' ?
        `- พลังชีวิตและการเจริญเติบโตของต้นไม้ (ลำต้น กิ่งก้าน ใบ)
        - รากและฐานรอง (ความมั่นคง ระบบสนับสนุน)
        - การปรับตัวต่อสิ่งแวดล้อม (การตอบสนองต่อลม การเปลี่ยนแปลงของฤดูกาล)
        - ความประทับใจโดยรวมของต้นไม้ (สุขภาพ พลังชีวิต)` :
        `- ภาพลักษณ์ร่างกายและแนวคิดเรื่องตัวตน (สัดส่วน ความสมบูรณ์)
        - ปฏิสัมพันธ์ทางสังคม (การแสดงออก ท่าทาง ทิศทาง)
        - กิจกรรมและพลังงาน (การเคลื่อนไหว ตำแหน่ง)
        - สภาวะทางอารมณ์ (บรรยากาศโดยรวม)`
    }

    กฎการสร้างคำถาม:
    1. ใช้คำศัพท์ง่ายๆ ที่${gradeInfo}เข้าใจได้
    2. คำถามที่อิงจากลักษณะเฉพาะของภาพวาด
    3. คำถามปลายเปิดที่สามารถดึงการฉายภาพจิตใจได้
    4. ใส่หมายเลขตั้งแต่ 1 และเขียนในรูปแบบ "1. เนื้อหาคำถาม?"
    5. คำถามทั้งหมดต้องลงท้ายด้วยเครื่องหมายคำถาม (?)
    6. นำเสนอเพียง ${targetCount} คำถามเท่านั้น (ต้องสร้างครบ ${targetCount} ข้อ)
    
    ⭐ หลักการสำคัญในการเขียนคำถาม:
    - หลีกเลี่ยงคำถามตอบสั้นๆ ต้องถามเหตุผลหรือสาเหตุด้วยเสมอ
    - รวม "ทำไมถึงคิดแบบนั้น?", "ด้วยเหตุผลอะไร?", "อะไรทำให้คิดแบบนั้น?", "รู้สึกอย่างไร?" ฯลฯ ในคำถาม
    - ตัวอย่าง: "หลังคาปกป้องบ้านได้ดีไหม? ทำไมถึงคิดแบบนั้น?"
    - ตัวอย่าง: "ต้นไม้นี้ดูมีสุขภาพดีไหม? ส่วนไหนทำให้คิดแบบนั้น?"
    - ตัวอย่าง: "คนนี้อารมณ์เป็นอย่างไร? อะไรทำให้คิดว่าเขารู้สึกแบบนั้น?"
    
    รูปแบบคำถามตัวอย่าง:
    - "ดูเหมือน○○ไหม? ทำไมถึงคิดแบบนั้น?"
    - "○○รู้สึกอย่างไร? ส่วนไหนทำให้รู้สึกแบบนั้น?"
    - "เหตุผลที่○○เป็น○○อาจจะเป็นอะไร? รู้ได้อย่างไร?"

    รูปแบบ:
    ${questionExamples}`;
    }

    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        {
                            inline_data: {
                                mime_type: "image/png",
                                data: base64ImageData
                            }
                        }
                    ]
                }],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 1024,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

        const questionRegex = /\d+\.\s*(.*?\?)/g;
        const extractedQuestions = [];
        let match;

        while ((match = questionRegex.exec(responseText)) !== null) {
            if (match[1] && match[1].trim().length > 0) {
                extractedQuestions.push(match[0].trim());
            }
        }

        if (extractedQuestions.length >= 4) {
            return extractedQuestions.slice(0, 6);
        } else {
            return null;
        }
    } catch (error) {
        console.error('Gemini API 호출 오류:', error);
        return null;
    }
}

function displayHtpQuestions(type, questions) {
    const questionsContainer = document.getElementById('htp-questions-container');
    if (!questionsContainer) return;

    window.currentHTPQuestions[type] = questions;

    // 진행바 업데이트를 즉시 실행 (질문 화면 표시용)
    updateHtpProgress('questions', type, true);
    updateExplorerProgress(type, true);

    const questionTitle = document.getElementById('htp-question-title');
    if (questionTitle) {
        // data-i18n 속성 업데이트
        questionTitle.setAttribute('data-i18n', `htp.questions.titles.${type}`);
        
        // 번역 적용
        if (window.I18n && window.I18n.t) {
            const translatedTitle = window.I18n.t(`htp.questions.titles.${type}`);
            if (translatedTitle && translatedTitle !== `htp.questions.titles.${type}`) {
                questionTitle.innerHTML = translatedTitle;
            } else {
                // 기본값
                const titleText = type === 'house' ? '🏠 집' : 
                                 type === 'tree' ? '🌳 나무' :
                                 '👤 사람';
                questionTitle.innerHTML = `${titleText} 탐험 질문지`;
            }
        } else {
            // 번역 시스템이 없을 때 기본값
            const titleText = type === 'house' ? '🏠 집' : 
                             type === 'tree' ? '🌳 나무' :
                             '👤 사람';
            questionTitle.innerHTML = `${titleText} 탐험 질문지`;
        }
    }

    let html = `
        <div class="explorer-questions-intro">
            <div class="explorer-message-box">
                <div class="message-icon">🔍</div>
                <div class="message-text" data-i18n="htp.questions.instructions.${type}">
                    멋진 그림이 완성되었네요! 이제 그림에 대한 특별한 질문들에 답해보세요. 
                    정답은 없으니 자유롭게 생각해서 답해주세요!
                </div>
            </div>
        </div>

        <div class="drawing-preview-explorer">
            <h4 data-i18n="htp.questions.myDrawing.${type}">📋 내가 그린 ${type === 'house' ? '집' : type === 'tree' ? '나무' : '사람'}</h4>
            <div class="preview-frame">
                <img src="${HtpState.drawings[type]}" alt="${type} 그림" class="preview-image-explorer">
            </div>
        </div>

        <div class="questions-list-explorer">
            <div class="questions-header">
                <h4 data-i18n="htp.questions.questionsTitle">🎯 탐험 질문들</h4>
                <div class="questions-counter">${questions.length} <span data-i18n="htp.questions.questionCount">개 질문</span></div>
            </div>
            <div class="analysis-guide">
                <div class="guide-message">
                    <span data-i18n="htp.questions.detailedInstruction">💡 <strong>더 정확한 마음 분석을 위해</strong> 이유나 느낌을 자세히 써주세요!</span>
                </div>
            </div>
    `;

    questions.forEach((question, index) => {
        const cleanQuestion = question.replace(/^\d+\.\s*/, '');

        html += `
            <div class="question-card-explorer">
                <div class="question-number">Q${index + 1}</div>
                <div class="question-content">
                    <p class="question-text-explorer">${cleanQuestion}</p>
                    <textarea 
                        id="htp-answer-${type}-${index}" 
                        class="question-answer-explorer" 
                        data-i18n-placeholder="htp.questions.placeholder"
                        placeholder="마음속 생각과 그렇게 느끼는 이유를 함께 써주세요! 💭"
                        maxlength="200"
                    ></textarea>
                    <div class="character-count" data-target="htp-answer-${type}-${index}">0/200자</div>
                </div>
            </div>
        `;
    });

    html += `
        </div>
        <div class="questions-completion-guide">
            <div class="completion-message">
                <span data-i18n="htp.questions.completionGuide">💡 모든 질문에 답변하면 다음 탐험지로 이동할 수 있어요!</span>
            </div>
        </div>
    `;

    questionsContainer.innerHTML = html;

    // 글자 수 카운터 설정
    questions.forEach((_, index) => {
        const textarea = document.getElementById(`htp-answer-${type}-${index}`);
        const counter = document.querySelector(`[data-target="htp-answer-${type}-${index}"]`);

        if (textarea && counter) {
            const existingAnswers = HtpState.answers[type];
            if (existingAnswers && existingAnswers[index] && existingAnswers[index].answer) {
                textarea.value = existingAnswers[index].answer;
                const current = textarea.value.length;
                const characterText = window.I18n && window.I18n.t ? window.I18n.t('htp.questions.characterCount') : '자';
                const displayText = (characterText !== 'htp.questions.characterCount') ? characterText : '자';
                counter.textContent = `${current}/200${displayText}`;
                if (current > 180) {
                    counter.style.color = '#ff5722';
                } else {
                    counter.style.color = '#666';
                }
            }

            textarea.addEventListener('input', function() {
                const current = this.value.length;
                const max = 200;
                const characterText = window.I18n && window.I18n.t ? window.I18n.t('htp.questions.characterCount') : '자';
                const displayText = (characterText !== 'htp.questions.characterCount') ? characterText : '자';
                counter.textContent = `${current}/${max}${displayText}`;

                if (current > max * 0.9) {
                    counter.style.color = '#ff5722';
                } else {
                    counter.style.color = '#666';
                }
                
                // 실시간 답변 상태 피드백
                updateAnswerStatus(this, type);
            });
            
            // 포커스 아웃 시에도 상태 업데이트
            textarea.addEventListener('blur', function() {
                updateAnswerStatus(this, type);
            });
        }
    });

    // 번역 적용
    applyTranslationToQuestionScreen(type);

    setTimeout(() => {
        updatePreviousStepButton();
        // 초기 답변 상태 체크
        checkAllAnswersStatus(type);
    }, 100);

    window.scrollTo(0, 0);
}

/**
 * 질문 화면에 번역 적용
 * @param {string} type - 그림 타입 (house, tree, person)
 */
function applyTranslationToQuestionScreen(type) {
    if (!window.I18n || window.I18n.currentLanguage === 'ko') {
        return; // 한국어이거나 번역 시스템이 없으면 건너뜀
    }

    console.log('🌐 질문 화면 번역 적용 시작:', window.I18n.currentLanguage);

    // 질문 제목 번역 적용
    const questionTitle = document.getElementById('htp-question-title');
    if (questionTitle && window.I18n.translateElement) {
        window.I18n.translateElement(questionTitle);
    }

    // data-i18n 속성이 있는 모든 요소에 번역 적용
    const questionsContainer = document.getElementById('htp-questions-container');
    if (questionsContainer && window.I18n.translateElement) {
        window.I18n.translateElement(questionsContainer);
    }

    // placeholder 번역 적용
    const textareas = questionsContainer.querySelectorAll('[data-i18n-placeholder]');
    textareas.forEach(textarea => {
        const key = textarea.getAttribute('data-i18n-placeholder');
        if (key && window.I18n.t) {
            const translated = window.I18n.t(key);
            if (translated && translated !== key) {
                textarea.placeholder = translated;
            }
        }
    });

    // 글자 수 카운터 번역
    const counters = questionsContainer.querySelectorAll('.character-count');
    counters.forEach(counter => {
        const text = counter.textContent;
        const match = text.match(/(\d+)\/(\d+)자/);
        if (match && window.I18n.t) {
            const characterText = window.I18n.t('htp.questions.characterCount');
            if (characterText && characterText !== 'htp.questions.characterCount') {
                counter.textContent = `${match[1]}/${match[2]}${characterText}`;
            }
        }
    });

    console.log('✅ 질문 화면 번역 적용 완료');
}

/**
 * 실시간 답변 상태 업데이트 함수
 * @param {HTMLElement} textarea - 답변 입력란
 * @param {string} type - 그림 타입
 */
function updateAnswerStatus(textarea, type) {
    const answer = textarea.value.trim();
    const hasAnswer = answer.length > 0;
    
    // 기존 상태 클래스 제거
    textarea.classList.remove('has-answer', 'no-answer', 'error');
    
    if (hasAnswer) {
        // 답변이 있는 경우
        textarea.classList.add('has-answer');
    } else {
        // 답변이 없는 경우
        textarea.classList.add('no-answer');
    }
    
    // 전체 답변 완성도 체크
    checkAllAnswersStatus(type);
}

/**
 * 모든 답변 상태를 체크하고 완성도 표시
 * @param {string} type - 그림 타입
 */
function checkAllAnswersStatus(type) {
    const answerTextareas = document.querySelectorAll(`[id^="htp-answer-${type}-"]`);
    let answeredCount = 0;
    let totalCount = answerTextareas.length;
    
    answerTextareas.forEach(textarea => {
        if (textarea.value.trim()) {
            answeredCount++;
        }
    });
    
    // 완성도 표시 업데이트
    const completionGuide = document.querySelector('.questions-completion-guide .completion-message');
    if (completionGuide) {
        if (answeredCount === totalCount) {
            const allCompletedText = window.I18n && window.I18n.t ? window.I18n.t('htp.questions.allCompleted') : '✅ 모든 질문에 답변 완료! 다음 단계로 진행할 수 있어요!';
        completionGuide.innerHTML = allCompletedText;
            completionGuide.className = 'completion-message completed';
        } else {
            const progressText = window.I18n && window.I18n.t ? window.I18n.t('htp.questions.progressStatus') : '개 답변 완료';
        const remainingText = window.I18n && window.I18n.t ? window.I18n.t('htp.questions.remaining') : '개 남음';
        completionGuide.innerHTML = `💡 ${answeredCount}/${totalCount}${progressText} (${totalCount - answeredCount}${remainingText})`;
            completionGuide.className = 'completion-message in-progress';
        }
    }
    
    console.log(`📊 답변 진행 상황: ${answeredCount}/${totalCount}`);
}

// ================================================================
// 10. 답변 제출 및 다음 단계 진행
// ================================================================

async function submitAnswers() {
    console.log('📝 답변 제출 시작...');
    const type = HtpState.currentDrawingType;
    const answers = {};

    const answerTextareas = document.querySelectorAll(`[id^="htp-answer-${type}-"]`);
    console.log(`🔍 찾은 답변 입력란: ${answerTextareas.length}개`);
    
    let allAnswered = true;
    let emptyCount = 0;
    let answerDetails = [];

    answerTextareas.forEach((textarea, index) => {
        const answer = textarea.value.trim();
        const answerLength = answer.length;
        
        answerDetails.push({
            index: index,
            id: textarea.id,
            length: answerLength,
            isEmpty: !answer,
            content: answer.substring(0, 50) + (answer.length > 50 ? '...' : '')
        });
        
        // 기존 상태 클래스 제거
        textarea.classList.remove('has-answer', 'no-answer', 'error');
        
        if (!answer) {
            allAnswered = false;
            emptyCount++;
            textarea.classList.add('error');
        } else {
            textarea.classList.add('has-answer');
        }
        answers[index] = answer;
    });

    console.log('📊 답변 상세 정보:', answerDetails);

    if (emptyCount > 0) {
        console.log(`❌ 빈 답변 ${emptyCount}개 발견`);
        alert(`📝 아직 ${emptyCount}개의 질문에 답하지 않았어요! 모든 질문에 답해주세요.`);
        
        // 첫 번째 빈 답변으로 스크롤
        const firstEmpty = document.querySelector(`[id^="htp-answer-${type}-"]`);
        if (firstEmpty && !firstEmpty.value.trim()) {
            firstEmpty.scrollIntoView({ behavior: 'smooth', block: 'center' });
            firstEmpty.focus();
        }
        return;
    }

    console.log('✅ 모든 답변 완료, AI 검증 시작...');
    
    const questionsAndAnswers = {};
    
    // 안전한 질문 데이터 확인
    if (!window.currentHTPQuestions) {
        console.error('❌ window.currentHTPQuestions가 초기화되지 않음');
        window.currentHTPQuestions = { house: [], tree: [], person: [] };
    }
    
    const currentQuestions = window.currentHTPQuestions[type] || [];
    console.log(`📋 현재 ${type} 질문 개수: ${currentQuestions.length}개`);

    Object.entries(answers).forEach(([index, answer]) => {
        const questionIndex = parseInt(index);
        const question = currentQuestions[questionIndex] || `질문 ${questionIndex + 1}`;

        questionsAndAnswers[index] = {
            question: question.replace(/^\d+\.\s*/, ''),
            answer: answer
        };
    });
    
    console.log(`📝 생성된 질문-답변 쌍: ${Object.keys(questionsAndAnswers).length}개`);

    try {
        // 🆕 AI 실시간 답변 검증
        console.log(`🔍 ${type} 그림 답변 AI 검증 시작...`);
        console.log('검증할 답변들:', questionsAndAnswers);
        
        const validationResult = await validateAnswersWithAI(type, questionsAndAnswers);
        console.log(`🤖 ${type} AI 검증 결과:`, validationResult);
        
        // 검증 결과 상세 로그
        if (validationResult.validationType) {
            console.log(`📝 검증 유형: ${validationResult.validationType}`);
        }
        if (validationResult.score) {
            console.log(`📊 검증 점수: ${validationResult.score}/10`);
        }
        
        if (!validationResult.isValid) {
            console.log(`❌ ${type} AI 검증 실패, 모달창 표시`);
            displayAnswerValidationMessage(validationResult, type);
            return; // 검증 실패 시 다음 단계로 진행하지 않음
        }

        console.log(`✅ ${type} AI 검증 통과, 다음 단계 진행`);
        
        // 검증 통과 시 저장 및 다음 단계 진행
        HtpState.answers[type] = questionsAndAnswers;

        const nextStep = type === 'house' ? 'tree' : 
                         type === 'tree' ? 'person' : 
                         'complete';

        console.log(`🚀 다음 단계로 이동: ${nextStep}`);

        if (nextStep === 'complete') {
            customizeHtpCompleteScreen();
            updateExplorerProgress('complete', false);
            showHtpStep('complete');
        } else {
            HtpState.currentDrawingType = nextStep;
            setupDrawingScreen(nextStep);
            setTimeout(() => updateExplorerProgress(nextStep, false), 200);
            showHtpStep('drawing');
        }
        
    } catch (error) {
        console.error('💥 답변 제출 중 오류 발생:', error);
        alert('답변 처리 중 오류가 발생했습니다. 다시 시도해주세요.');
        
        // 오류 발생 시 모든 입력란 상태 초기화
        answerTextareas.forEach(textarea => {
            textarea.classList.remove('has-answer', 'no-answer', 'error');
            textarea.classList.add('no-answer');
        });
    }
}

function customizeHtpCompleteScreen() {
    const completeScreen = document.getElementById('htp-complete');
    if (!completeScreen) return;

    // 번역 함수
    const t = window.I18n && window.I18n.t ? window.I18n.t.bind(window.I18n) : null;
    const safeT = (key, fallback) => {
        if (!t) return fallback;
        try {
            const result = t(key);
            return (result && result !== key) ? result : fallback;
        } catch (error) {
            console.warn(`번역 오류: ${key}`, error);
            return fallback;
        }
    };

    completeScreen.innerHTML = `
        <div class="explorer-complete-container">
            <div class="complete-celebration">
                <div class="celebration-icon">🎉</div>
                <div class="fireworks">✨🎊✨</div>
            </div>
            <h2 class="complete-title" data-i18n="htp.completion.title">${safeT('htp.completion.title', '🏆 탐험 대성공!')}</h2>
            <div class="complete-message">
                <p class="main-message" data-i18n="htp.completion.mainMessage">${safeT('htp.completion.mainMessage', '모든 그림 탐험을 완료했어요!')}</p>
                <p class="sub-message" data-i18n="htp.completion.subMessage">${safeT('htp.completion.subMessage', '집, 나무, 사람 그림과 질문 답변이 모두 저장되었어요.')}</p>
            </div>
            <div class="journey-summary">
                <div class="summary-item">
                    <div class="summary-icon">🏠</div>
                    <div class="summary-text" data-i18n="htp.completion.houseComplete">${safeT('htp.completion.houseComplete', '집 탐험 완료')}</div>
                </div>
                <div class="summary-item">
                    <div class="summary-icon">🌳</div>
                    <div class="summary-text" data-i18n="htp.completion.treeComplete">${safeT('htp.completion.treeComplete', '나무 탐험 완료')}</div>
                </div>
                <div class="summary-item">
                    <div class="summary-icon">👤</div>
                    <div class="summary-text" data-i18n="htp.completion.personComplete">${safeT('htp.completion.personComplete', '사람 탐험 완료')}</div>
                </div>
            </div>
            <div class="final-message" data-i18n="htp.completion.finalMessage">
                ${safeT('htp.completion.finalMessage', '이제 결과 보기를 눌러서 탐험 결과를 확인해보세요!')}
            </div>
            <div class="result-button-container">
                <div class="step-navigation-buttons">
                    <button id="htp-prev-step-btn" class="btn btn-secondary" style="display: none;">⬅️ 이전으로</button>
                    <button id="show-htp-result" class="btn explorer-result-btn" data-i18n="htp.completion.showResultButton">${safeT('htp.completion.showResultButton', '🔍 탐험 결과 확인하기')}</button>
                </div>
            </div>
        </div>
    `;

    const resultButton = document.getElementById('show-htp-result');
    if (resultButton) {
        resultButton.addEventListener('click', function() {
            analyzeHtpTest();
        });
    }

    const backButton = document.getElementById('htp-back-btn');
    if (backButton) {
        if (!backButton._originalDisplay) {
            backButton._originalDisplay = backButton.style.display;
        }
        backButton.style.display = 'none';
    }

    // 완료 화면에 번역 적용
    if (window.I18n && window.I18n.translateElement && window.I18n.currentLanguage !== 'ko') {
        setTimeout(() => {
            window.I18n.translateElement(completeScreen);
            console.log('✅ HTP 완료 화면 번역 적용 완료');
        }, 100);
    }
}

// ================================================================
// 10.5. HTP 검사 데이터 유효성 검증 함수들
// ================================================================

/**
 * HTP 검사 데이터의 전체적인 유효성을 검증합니다
 * @param {Object} testData - 검사 데이터 (drawings, answers)
 * @returns {Promise<Object>} - 유효성 검증 결과
 */
async function validateHtpTestData(testData) {
    // AI 기반 유효성 검증 우선 시도
    // 🆕 통일된 API 키 관리 함수 사용
    const activeApiKey = await window.getActiveApiKey();
    if (activeApiKey && activeApiKey.trim() !== '') {
        try {
            const aiValidation = await validateWithAI(testData);
            if (aiValidation) {
                return aiValidation;
            }
        } catch (error) {
            console.error('AI 유효성 검증 오류:', error);
            // AI 검증 실패 시 기본 검증으로 fallback
        }
    }
    
    // 기본 코드 기반 검증 (AI가 없거나 실패한 경우)
    const drawingValidation = validateDrawings(testData.drawings);
    const answerValidation = validateAnswers(testData.answers);
    
    // 그림과 답변 중 하나라도 유효하지 않으면 전체가 유효하지 않음
    const isValid = drawingValidation.isValid && answerValidation.isValid;
    
    return {
        isValid: isValid,
        issues: [
            ...drawingValidation.issues,
            ...answerValidation.issues
        ],
        drawingIssues: drawingValidation.issues,
        answerIssues: answerValidation.issues,
        validationType: 'rule-based'
    };
}

/**
 * 그림 데이터의 유효성을 검증합니다
 * @param {Object} drawings - 그림 데이터
 * @returns {Object} - 그림 유효성 검증 결과
 */
function validateDrawings(drawings) {
    const issues = [];
    let tooSimpleCount = 0;
    
    // 각 그림 타입별로 검증
    ['house', 'tree', 'person'].forEach(type => {
        if (!drawings[type]) {
            issues.push(`${type === 'house' ? '집' : type === 'tree' ? '나무' : '사람'} 그림이 제출되지 않았습니다.`);
            return;
        }
        
        const drawingComplexity = analyzeDrawingComplexity(drawings[type]);
        
        if (drawingComplexity.isTooSimple) {
            tooSimpleCount++;
            issues.push(`${type === 'house' ? '집' : type === 'tree' ? '나무' : '사람'} 그림이 너무 단순합니다 (${drawingComplexity.reason}).`);
        }
    });
    
    return {
        isValid: tooSimpleCount < 2, // 2개 이상의 그림이 너무 단순하면 유효하지 않음
        issues: issues,
        tooSimpleCount: tooSimpleCount
    };
}

/**
 * 답변 데이터의 유효성을 검증합니다
 * @param {Object} answers - 답변 데이터
 * @returns {Object} - 답변 유효성 검증 결과
 */
function validateAnswers(answers) {
    const issues = [];
    let totalAnswers = 0;
    let invalidAnswers = 0;
    
    // 각 그림 타입별 답변 검증
    ['house', 'tree', 'person'].forEach(type => {
        const typeAnswers = answers[type] || {};
        
        Object.values(typeAnswers).forEach(answerData => {
            totalAnswers++;
            const answer = answerData.answer || answerData;
            
            if (isInvalidAnswer(answer)) {
                invalidAnswers++;
            }
        });
    });
    
    // 전체 답변의 50% 이상이 무의미한 경우 유효하지 않음
    const invalidRatio = totalAnswers > 0 ? invalidAnswers / totalAnswers : 0;
    
    if (invalidRatio >= 0.5) {
        issues.push(`답변의 ${Math.round(invalidRatio * 100)}%가 의미있는 내용이 아닙니다.`);
    }
    
    // 답변이 너무 적은 경우
    if (totalAnswers < 10) {
        issues.push('충분한 답변이 제출되지 않았습니다.');
    }
    
    return {
        isValid: issues.length === 0,
        issues: issues,
        totalAnswers: totalAnswers,
        invalidAnswers: invalidAnswers,
        invalidRatio: invalidRatio
    };
}

/**
 * 그림의 복잡도를 분석합니다
 * @param {string} imageData - Base64 이미지 데이터
 * @returns {Object} - 복잡도 분석 결과
 */
function analyzeDrawingComplexity(imageData) {
    try {
        // Canvas를 생성하여 이미지 분석
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        const img = new Image();
        
        // 동기적으로 처리하기 위해 임시로 간단한 분석
        // 실제로는 이미지 데이터의 크기나 복잡도를 체크
        const base64Data = imageData.split(',')[1];
        const dataLength = base64Data.length;
        
        // Base64 데이터가 너무 작으면 단순한 그림으로 판정
        let isTooSimple = false;
        let reason = '';
        
        if (dataLength < 2000) {
            isTooSimple = true;
            reason = '그린 내용이 너무 적음';
        }
        
        return {
            isTooSimple: isTooSimple,
            reason: reason,
            dataLength: dataLength
        };
        
    } catch (error) {
        console.error('그림 복잡도 분석 오류:', error);
        return {
            isTooSimple: false, // 오류 시 분석을 진행하도록 함
            reason: '분석 오류',
            dataLength: 0
        };
    }
}

/**
 * 답변이 무의미한 내용인지 확인합니다
 * @param {string} answer - 답변 텍스트
 * @returns {boolean} - 무의미한 답변 여부
 */
function isInvalidAnswer(answer) {
    if (!answer || typeof answer !== 'string') {
        return true;
    }
    
    const trimmedAnswer = answer.trim();
    
    // 너무 짧은 답변
    if (trimmedAnswer.length < 2) {
        return true;
    }
    
    // 숫자나 알파벳만 나열된 경우
    if (/^[0-9a-zA-Z\s]+$/.test(trimmedAnswer) && trimmedAnswer.length < 10) {
        // 단순 숫자나 알파벳 나열 패턴 검사
        if (/^[0-9]+$/.test(trimmedAnswer.replace(/\s/g, ''))) {
            return true; // 숫자만
        }
        if (/^[a-zA-Z]+$/.test(trimmedAnswer.replace(/\s/g, ''))) {
            return true; // 알파벳만
        }
        if (/^[0-9a-zA-Z]*$/.test(trimmedAnswer.replace(/\s/g, '')) && !/[가-힣]/.test(trimmedAnswer)) {
            return true; // 한글이 없는 숫자+알파벳 조합
        }
    }
    
    // 의미없는 반복 문자
    if (/^(.)\1{3,}$/.test(trimmedAnswer)) {
        return true; // 같은 문자 4번 이상 반복
    }
    
    // 키보드 순서대로 입력된 경우
    const keyboardPatterns = [
        'qwerty', 'asdf', 'zxcv', '1234', 'abcd',
        'ㅂㅈㄷㄱ', 'ㅁㄴㅇㄹ', 'ㅎㅗㅓㅏ'
    ];
    
    const lowerAnswer = trimmedAnswer.toLowerCase();
    for (const pattern of keyboardPatterns) {
        if (lowerAnswer.includes(pattern)) {
            return true;
        }
    }
    
    // 무의미한 감탄사나 단어만 반복
    const meaninglessWords = ['ㅋ', 'ㅎ', 'ㅇ', '아', '어', '음', '으', '하'];
    if (meaninglessWords.some(word => trimmedAnswer === word.repeat(trimmedAnswer.length / word.length))) {
        return true;
    }
    
    return false;
}

/**
 * AI를 사용하여 HTP 검사 데이터의 유효성을 검증합니다
 * @param {Object} testData - 검사 데이터 (drawings, answers)
 * @returns {Promise<Object|null>} - AI 유효성 검증 결과
 */
async function validateWithAI(testData) {
    if (!AppState.apiKey) return null;

    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    
    const grade = AppState.currentUser?.grade || '초등학생';
    const studentName = AppState.currentUser?.name || '학생';

    // 모든 질문-답변 쌍을 문자열로 정리
    const allQuestionsAndAnswers = [];
    
    ['house', 'tree', 'person'].forEach(type => {
        const typeAnswers = testData.answers[type] || {};
        const typeName = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';
        
        allQuestionsAndAnswers.push(`=== ${typeName} 그림 관련 답변 ===`);
        
        Object.entries(typeAnswers).forEach(([index, answerData]) => {
            const question = answerData.question || `질문 ${parseInt(index) + 1}`;
            const answer = answerData.answer || answerData;
            allQuestionsAndAnswers.push(`Q: ${question}`);
            allQuestionsAndAnswers.push(`A: ${answer}`);
            allQuestionsAndAnswers.push('');
        });
    });

    const prompt = `당신은 아동심리검사 전문가입니다. ${grade}학년 ${studentName} 학생의 HTP(마음그림여행) 검사 데이터를 분석하여 유효성을 검증해주세요.

검증할 데이터:
${allQuestionsAndAnswers.join('\n')}

검증 기준:
1. 질문과 답변의 연관성 - 질문에 대한 답변이 적절한가?
2. 참여 성의도 - 진솔하고 성의있게 답변했는가?
3. 연령대 적합성 - ${grade}학년 수준에서 이해할 수 있는 답변인가?
4. 의미 있는 내용 - 심리분석에 활용할 수 있을 정도의 정보가 있는가?
5. 창의적 표현 고려 - 겉보기에 단순해도 의미가 있는 답변은 인정

특별 고려사항:
- 초등학생의 다양한 언어 표현 방식을 고려해주세요
- "123", "abc" 같은 답변도 맥락상 의미가 있다면 유효로 인정
- 짧은 답변이라도 질문과 연관성이 있다면 유효로 판단
- 이모티콘, 감탄사도 감정 표현의 일부로 고려
- 무의미한 키보드 타이핑이나 완전히 관련 없는 답변만 무효로 판정

판정 결과를 다음 JSON 형식으로 제공해주세요:

{
  "isValid": true/false,
  "validationType": "ai-based",
  "overallScore": 1-10점 (참여도 종합 점수),
  "issues": [
    "구체적인 문제점들 (무효인 경우만)"
  ],
  "positiveAspects": [
    "긍정적인 참여 모습들"
  ],
  "suggestions": [
    "더 나은 답변을 위한 구체적 제안들"
  ],
  "summary": "전체적인 검사 참여도에 대한 한 줄 평가"
}

전체 답변의 70% 이상이 의미있고 성의있다면 유효로 판정해주세요.
초등학생의 특성을 충분히 고려하여 관대하게 평가해주세요.`;

    try {
        const parts = [{ text: prompt }];

        // 그림 데이터도 함께 전송하여 더 정확한 검증
        if (testData.drawings?.house) {
            const base64HouseData = testData.drawings.house.split(',')[1];
            parts.push({
                inline_data: {
                    mime_type: "image/png",
                    data: base64HouseData
                }
            });
        }

        if (testData.drawings?.tree) {
            const base64TreeData = testData.drawings.tree.split(',')[1];
            parts.push({
                inline_data: {
                    mime_type: "image/png",
                    data: base64TreeData
                }
            });
        }

        if (testData.drawings?.person) {
            const base64PersonData = testData.drawings.person.split(',')[1];
            parts.push({
                inline_data: {
                    mime_type: "image/png",
                    data: base64PersonData
                }
            });
        }

        const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: parts
                }],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 1024,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`AI 유효성 검증 API 오류: ${response.status}`);
        }

        const result = await response.json();
        
        if (!result.candidates || !result.candidates[0]?.content?.parts?.[0]?.text) {
            throw new Error('AI 유효성 검증 응답이 비어있습니다.');
        }

        const aiResponseText = result.candidates[0].content.parts[0].text;
        
        try {
            // JSON 응답 파싱
            const jsonMatch = aiResponseText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const aiValidation = JSON.parse(jsonMatch[0]);
                
                // AI 검증 결과 반환
                return {
                    isValid: aiValidation.isValid,
                    validationType: 'ai-based',
                    overallScore: aiValidation.overallScore || 5,
                    issues: aiValidation.issues || [],
                    positiveAspects: aiValidation.positiveAspects || [],
                    suggestions: aiValidation.suggestions || [],
                    summary: aiValidation.summary || 'AI 검증 완료',
                    aiResponse: aiResponseText
                };
            }
        } catch (parseError) {
            console.error('AI 응답 파싱 오류:', parseError);
            throw new Error('AI 응답을 파싱할 수 없습니다.');
        }

    } catch (error) {
        console.error('AI 유효성 검증 상세 오류:', error);
        throw error;
    }

    return null;
}

// ================================================================
// 10.6. 실시간 AI 검증 시스템
// ================================================================

/**
 * 그림 실시간 AI 검증 함수 (현재 사용 안함 - 답변만 검증)
 * @param {string} type - 그림 타입 (house, tree, person)
 * @param {string} imageData - 그림 데이터 (base64)
 * @returns {Promise<Object>} - 검증 결과
 */
/* 그림 검증 비활성화 - 창의적 표현 존중
async function validateDrawingWithAI(type, imageData) {
    // AI API가 없는 경우 기본 통과
    // 🆕 통일된 API 키 관리 함수 사용
    const activeApiKey = await window.getActiveApiKey();
    if (!activeApiKey || activeApiKey.trim() === '') {
        console.log('AI API 없음 - 그림 검증 건너뜀');
        return { isValid: true, validationType: 'no-api' };
    }

    try {
        showLoading(t('htp.loading.checkingDrawing'));
        
        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        const base64ImageData = imageData.split(',')[1];
        const gradeInfo = AppState.currentUser?.grade ? `${AppState.currentUser.grade}학년` : '초등학생';
        const typeLabel = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';

        const prompt = `당신은 아동심리검사 전문가입니다. ${gradeInfo}이 그린 ${typeLabel} 그림을 HTP(House-Tree-Person) 검사 관점에서 평가해주세요.

평가 기준:
1. 성의성 - 진정성 있게 그렸는가?
2. 완성도 - ${typeLabel}의 기본 요소들이 포함되어 있는가?
3. 분석 가능성 - 심리 분석에 활용할 수 있을 정도의 정보가 있는가?
4. 연령 적합성 - ${gradeInfo} 수준에서 이해할 수 있는 그림인가?

${typeLabel} 그림에 필요한 기본 요소:
${type === 'house' ? 
    '- 기본 구조 (벽, 문 또는 창문 중 하나 이상)\n- 거주 가능한 형태\n- 집임을 인식할 수 있는 모습' :
    type === 'tree' ?
    '- 기본 구조 (줄기, 가지 또는 잎 중 하나 이상)\n- 나무임을 인식할 수 있는 모습\n- 생명체로서의 특징' :
    '- 기본 구조 (머리, 몸 중 하나 이상)\n- 사람임을 인식할 수 있는 모습\n- 인간의 기본적 특징'
}

특별 고려사항:
- 초등학생의 다양한 표현 방식을 존중
- 간단해도 의미가 있는 그림은 인정
- 창의적이고 개성적인 표현도 긍정적으로 평가
- 단순한 선 몇 개나 점, 동그라미 하나만 있는 경우는 성의 없음으로 판정

다음 JSON 형식으로 응답해주세요:

{
  "isValid": true/false,
  "validationType": "ai-drawing-check",
  "score": 1-10점 (그림의 성의성과 완성도),
  "issues": [
    "문제점들 (무효인 경우만)"
  ],
  "positiveAspects": [
    "잘한 부분들"
  ],
  "suggestions": [
    "더 나은 그림을 위한 구체적 제안들"
  ],
  "summary": "그림에 대한 한 줄 평가"
}

점수 7점 이상이면 유효로 판정해주세요. 초등학생의 발달 수준을 고려하여 관대하게 평가해주세요.`;

        const requestBody = {
            contents: [{
                parts: [
                    { text: prompt },
                    {
                        inline_data: {
                            mime_type: "image/png",
                            data: base64ImageData
                        }
                    }
                ]
            }],
            generationConfig: {
                temperature: 0.3,
                topK: 32,
                topP: 1,
                maxOutputTokens: 1000,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            throw new Error('AI 응답을 받을 수 없습니다');
        }

        const validationResult = parseJsonResponse(text);
        console.log('AI 그림 검증 결과:', validationResult);
        
        return validationResult;

    } catch (error) {
        console.error('AI 그림 검증 오류:', error);
        // 오류 시 기본 통과 (사용자 경험 저해 방지)
        return { 
            isValid: true, 
            validationType: 'error-fallback',
            summary: 'AI 검증 중 오류가 발생하여 건너뜀'
        };
    } finally {
        hideLoading();
    }
}
*/

/**
 * 답변 실시간 AI 검증 함수
 * @param {string} type - 그림 타입 (house, tree, person) 
 * @param {Object} questionsAndAnswers - 질문과 답변 객체
 * @returns {Promise<Object>} - 검증 결과
 */
async function validateAnswersWithAI(type, questionsAndAnswers) {
    // 현재 언어 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    console.log(`🌍 AI 답변 검증 - 현재 언어: ${currentLanguage}`);
    
    // 언어별 레이블 설정
    const getTypeLabel = (type, lang) => {
        if (lang === 'en') {
            return type === 'house' ? 'house' : type === 'tree' ? 'tree' : 'person';
        } else if (lang === 'th') {
            return type === 'house' ? 'บ้าน' : type === 'tree' ? 'ต้นไม้' : 'คน';
        } else {
            return type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';
        }
    };
    
    const typeLabel = getTypeLabel(type, currentLanguage);
    console.log(`🔍 ${typeLabel} 그림 답변 AI 검증 함수 시작 (언어: ${currentLanguage})`);
    
    // AI API가 없는 경우 기본 통과
    // 🆕 통일된 API 키 관리 함수 사용
    const activeApiKey = await window.getActiveApiKey();
    if (!activeApiKey || activeApiKey.trim() === '') {
        console.log('⚠️ AI API 키 없음 - 답변 검증 건너뜀');
        return { isValid: true, validationType: 'no-api' };
    }

    // 답변 개수 확인
    const answerCount = Object.keys(questionsAndAnswers).length;
    console.log(`📝 검증할 답변 개수: ${answerCount}개`);

    try {
        // HTP 모듈 전용 showLoading 함수를 직접 호출 (화면 하단 기준 뷰포트 중앙)
        console.log('🔍 HTP 전용 AI 분석 모달 표시 시작');
        htpShowAIAnalysisModal(t('htp.loading.checkingAnswers') || 'AI가 답변을 분석하고 있어요...');
        
        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        
        // 언어별 학년 정보 설정
        const getGradeInfo = (lang) => {
            const grade = AppState.currentUser?.grade;
            if (lang === 'en') {
                return grade ? `Grade ${grade}` : 'elementary student';
            } else if (lang === 'th') {
                return grade ? `ชั้น ${grade}` : 'นักเรียนประถม';
            } else {
                return grade ? `${grade}학년` : '초등학생';
            }
        };
        
        const gradeInfo = getGradeInfo(currentLanguage);
        
        console.log(`🎯 ${gradeInfo} ${typeLabel} 그림 답변 검증 시작`);
        console.log('답변 내용:', Object.values(questionsAndAnswers).map(qa => qa.answer));

        // 언어별 질문과 답변 텍스트 생성
        const generateQAText = (lang) => {
            const questionLabel = lang === 'en' ? 'Question' : lang === 'th' ? 'คำถาม' : '질문';
            const answerLabel = lang === 'en' ? 'Answer' : lang === 'th' ? 'คำตอบ' : '답변';
            
            return Object.values(questionsAndAnswers)
                .map(qa => `${questionLabel}: "${qa.question}"\n${answerLabel}: "${qa.answer}"`)
                .join('\n\n');
        };

        const qaText = generateQAText(currentLanguage);

        // 언어별 프롬프트 생성
        let prompt;
        console.log(`🔍 AI 프롬프트 생성 - 언어: ${currentLanguage}`);
        
        if (currentLanguage === 'ko') {
            prompt = `당신은 아동심리검사 전문가입니다. ${gradeInfo}이 ${typeLabel} 그림에 대한 질문들에 작성한 답변을 평가해주세요.

${qaText}

평가 기준:
1. 성의성 - 진정성 있게 답변했는가?
2. 연관성 - 질문과 관련된 답변인가?
3. 의미성 - 심리 분석에 활용할 수 있는 답변인가?
4. 연령 적합성 - ${gradeInfo} 수준에서 이해할 수 있는 답변인가?

무효한 답변 예시 (낮은 점수 1-3점):
- 완전히 무의미한 키보드 타자 (예: "ㅁㄴㅇㄹㅎ", "ㄴㅁㅎㅇ", "asdfgh", "12345")
- 한글 자음/모음만 나열 (예: "ㄱㄴㄷㄹ", "ㅏㅑㅓㅕ")
- 숫자나 영문자만 나열 (예: "123456", "abcdef")
- 모든 질문을 동일한 무의미한 문자로만 답변
- 욕설이나 부적절한 내용

애매한 답변 (중간 점수 4-5점):
- 극도로 짧은 단답 (예: "ㅇㅇ", "ㄴㄴ", "그냥")
- 의미는 있지만 성의가 부족한 답변

유효한 답변으로 인정 (높은 점수 6-10점):
- "아무것도 없다", "없을 것 같다", "모르겠다" → 충분히 의미 있는 답변
- "그냥 좋다", "별로 안 좋다", "무서워" → 감정이나 판단을 나타내는 답변
- 초등학생다운 솔직하고 직관적인 표현
- 창의적이고 개성적인 답변
- 질문과 관련된 구체적인 답변
- 이모티콘이나 감탄사도 감정 표현으로 인정

다음 JSON 형식으로 한국어로만 응답해주세요:

{
  "isValid": true/false,
  "validationType": "ai-answer-check",
  "score": 1-10점 (답변의 성의성과 의미성),
  "overallScore": 1-10점 (전체적인 참여도),
  "positiveAspects": [
    "학생이 잘한 부분들을 한국어로만 작성 (예: '감정을 솔직하게 표현했어요', '창의적인 답변을 했어요', '상상력이 풍부해요')"
  ],
  "issues": [
    "개선이 필요한 부분들을 한국어로만 작성 (예: '좀 더 자세한 설명이 필요해요', '질문과 관련된 답변이 부족해요', '더 구체적인 답변이 필요해요')"
  ],
  "suggestions": [
    "질문 번호와 함께 ${gradeInfo}에게 답변 작성을 도와주는 제안들을 한국어로만 작성 (예: '1번 질문: 이 집에서 누가 살고 있는지 써보세요', '3번 질문: 이 나무의 나이가 몇 살인지 생각해서 답변해보세요' 같은 형식)"
  ],
  "summary": "답변에 대한 한 줄 평가를 한국어로만 작성"
}

점수 5점 초과면 유효로 판정해주세요. 무의미한 키보드 타자는 1-3점으로 엄격하게 평가하되, 의미가 있는 답변은 초등학생의 표현 능력을 고려하여 관대하게 평가해주세요.
특히 "아무것도 없다", "모르겠다", "그냥 좋다" 같은 답변은 아이의 솔직한 표현으로 인정하고 6점 이상을 주세요.
suggestions는 반드시 질문 번호를 앞에 포함하고, 답변 작성에 도움이 되는 구체적이고 친근한 가이드를 한국어로 제공해주세요.`;
            console.log('🇰🇷 한국어 프롬프트 사용');
        } else if (currentLanguage === 'en') {
            console.log('🇺🇸 영어 프롬프트 사용 - ENGLISH ONLY 지시문 포함');
            prompt = `You are a child psychology assessment expert. Please evaluate the answers written by ${gradeInfo} student for questions about their ${typeLabel} drawing.

${qaText}

Evaluation Criteria:
1. Sincerity - Did they answer genuinely?
2. Relevance - Are the answers related to the questions?
3. Meaningfulness - Can the answers be used for psychological analysis?
4. Age-appropriateness - Are the answers understandable at ${gradeInfo} level?

Invalid answer examples (low score 1-3 points):
- Completely meaningless keyboard typing (e.g., "asdfgh", "12345", "qwerty")
- Random letter/number sequences
- All questions answered with identical meaningless characters
- Profanity or inappropriate content

Ambiguous answers (medium score 4-5 points):
- Extremely short responses (e.g., "ok", "no", "just")
- Meaningful but lacking effort

Valid answers (high score 6-10 points):
- "Nothing there", "I don't know", "Don't think so" → Meaningful responses
- "Just good", "Not really good", "Scary" → Emotional or judgmental expressions
- Honest and intuitive expressions typical of elementary students
- Creative and individual answers
- Specific answers related to questions
- Emoticons and exclamations also count as emotional expression

CRITICAL INSTRUCTION: You are REQUIRED to respond EXCLUSIVELY in English language. 
- DO NOT use Korean (한국어) under any circumstances
- DO NOT use Thai (ภาษาไทย) under any circumstances  
- DO NOT mix languages
- ALL text in your response must be in English only
- This is a strict requirement that cannot be ignored

Please respond in the following JSON format with ALL content in English:

{
  "isValid": true/false,
  "validationType": "ai-answer-check",
  "score": 1-10 points (sincerity and meaningfulness of answers),
  "overallScore": 1-10 points (overall participation level),
  "positiveAspects": [
    "Things the student did well - WRITE IN ENGLISH ONLY (e.g., 'Expressed emotions honestly', 'Gave creative answers', 'Showed good imagination')"
  ],
  "issues": [
    "Areas that need improvement - WRITE IN ENGLISH ONLY (e.g., 'Need more detailed explanations', 'Answers not closely related to questions', 'Could provide more specific responses')"
  ],
  "suggestions": [
    "Suggestions to help ${gradeInfo} student write better answers - WRITE IN ENGLISH ONLY (e.g., 'Question 1: Try to describe who lives in this house', 'Question 3: Think about how old this tree might be and write your answer')"
  ],
  "summary": "One-line evaluation of the answers - WRITE IN ENGLISH ONLY"
}

Score above 5 points should be considered valid. Evaluate meaningless keyboard typing strictly with 1-3 points, but be generous with meaningful answers considering elementary students' expression abilities.
Especially "nothing there", "don't know", "just good" should be recognized as honest expressions and given 6+ points.
Suggestions must include question numbers and provide specific, friendly guidance in English to help with answer writing.`;
        } else if (currentLanguage === 'th') {
            prompt = `คุณเป็นผู้เชี่ยวชาญการประเมินทางจิตวิทยาเด็ก กรุณาประเมินคำตอบที่เขียนโดย${gradeInfo}สำหรับคำถามเกี่ยวกับภาพวาด${typeLabel}ของพวกเขา

${qaText}

เกณฑ์การประเมิน:
1. ความจริงใจ - ตอบด้วยความจริงใจหรือไม่?
2. ความเกี่ยวข้อง - คำตอบเกี่ยวข้องกับคำถามหรือไม่?
3. ความมีความหมาย - สามารถใช้คำตอบเพื่อการวิเคราะห์ทางจิตวิทยาได้หรือไม่?
4. ความเหมาะสมตามวัย - คำตอบเข้าใจได้ในระดับ${gradeInfo}หรือไม่?

ตัวอย่างคำตอบที่ไม่ถูกต้อง (คะแนนต่ำ 1-3 คะแนน):
- การพิมพ์แป้นพิมพ์ที่ไม่มีความหมาย (เช่น "asdfgh", "12345", "qwerty")
- ลำดับตัวอักษร/ตัวเลขแบบสุ่ม
- ตอบคำถามทั้งหมดด้วยตัวอักษรไม่มีความหมายเหมือนกัน
- คำหยาบหรือเนื้อหาไม่เหมาะสม

คำตอบที่คลุมเครือ (คะแนนปานกลาง 4-5 คะแนน):
- การตอบสั้นมาก (เช่น "โอเค", "ไม่", "แค่นั้น")
- มีความหมายแต่ขาดความพยายาม

คำตอบที่ถูกต้อง (คะแนนสูง 6-10 คะแนน):
- "ไม่มีอะไร", "ไม่รู้", "ไม่คิดว่าจะมี" → การตอบที่มีความหมาย
- "ดี", "ไม่ค่อยดี", "น่ากลัว" → การแสดงอารมณ์หรือการตัดสิน
- การแสดงออกที่จริงใจและเป็นสัญชาตญาณตามลักษณะของนักเรียนประถม
- คำตอบที่สร้างสรรค์และเป็นเอกลักษณ์
- คำตอบที่เฉพาะเจาะจงเกี่ยวข้องกับคำถาม
- อีโมติคอนและคำอุทานก็นับเป็นการแสดงอารมณ์ด้วย

คำสั่งที่สำคัญมาก: คุณต้องตอบเป็นภาษาไทยเท่านั้น
- ห้ามใช้ภาษาเกาหลี (한국어) ในทุกกรณี
- ห้ามใช้ภาษาอังกฤษ (English) ในทุกกรณี
- ห้ามผสมภาษา
- ข้อความทั้งหมดในการตอบกลับต้องเป็นภาษาไทยเท่านั้น
- นี่เป็นข้อกำหนดที่เข้มงวดและไม่สามารถละเลยได้

กรุณาตอบในรูปแบบ JSON ต่อไปนี้โดยเนื้อหาทั้งหมดเป็นภาษาไทย:

{
  "isValid": true/false,
  "validationType": "ai-answer-check",
  "score": 1-10 คะแนน (ความจริงใจและความมีความหมายของคำตอบ),
  "overallScore": 1-10 คะแนน (ระดับการมีส่วนร่วมโดยรวม),
  "positiveAspects": [
    "สิ่งที่นักเรียนทำได้ดี - เขียนเป็นภาษาไทยเท่านั้น (เช่น 'แสดงอารมณ์อย่างจริงใจ', 'ให้คำตอบที่สร้างสรรค์', 'แสดงจินตนาการที่ดี')"
  ],
  "issues": [
    "ประเด็นที่ต้องปรับปรุง - เขียนเป็นภาษาไทยเท่านั้น (เช่น 'ต้องการคำอธิบายที่ละเอียดมากขึ้น', 'คำตอบไม่เกี่ยวข้องกับคำถาม', 'ควรให้คำตอบที่เฉพาะเจาะจงมากขึ้น')"
  ],
  "suggestions": [
    "ข้อเสนอแนะเพื่อช่วย${gradeInfo}เขียนคำตอบที่ดีขึ้น - เขียนเป็นภาษาไทยเท่านั้น (เช่น 'คำถามที่ 1: ลองบอกว่าใครอาศัยอยู่ในบ้านนี้', 'คำถามที่ 3: คิดดูว่าต้นไม้นี้อายุเท่าไหร่และเขียนคำตอบ')"
  ],
  "summary": "การประเมินคำตอบในหนึ่งบรรทัด - เขียนเป็นภาษาไทยเท่านั้น"
}

 คะแนนเกิน 5 คะแนนควรถือว่าถูกต้อง ประเมินการพิมพ์แป้นพิมพ์ไม่มีความหมายอย่างเข้มงวดด้วย 1-3 คะแนน แต่ใจกว้างกับคำตอบที่มีความหมายโดยพิจารณาความสามารถในการแสดงออกของนักเรียนประถม
 โดยเฉพาะ "ไม่มีอะไร", "ไม่รู้", "ดี" ควรได้รับการยอมรับว่าเป็นการแสดงออกที่จริงใจและให้ 6+ คะแนน
 ข้อเสนอแนะต้องรวมหมายเลขคำถามและให้คำแนะนำที่เฉพาะเจาะจงและเป็นมิตรเป็นภาษาไทยเพื่อช่วยในการเขียนคำตอบ`;
            console.log('🇹🇭 태국어 프롬프트 사용 - THAI ONLY 지시문 포함');
        }

        const requestBody = {
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.3,
                topK: 32,
                topP: 1,
                maxOutputTokens: 800,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            throw new Error('AI 응답을 받을 수 없습니다');
        }

        const validationResult = parseJsonResponse(text);
        console.log(`🎯 ${typeLabel} AI 답변 검증 결과 (언어: ${currentLanguage}):`, validationResult);
        
        if (validationResult && validationResult.issues) {
            console.log(`📝 AI가 생성한 issues (${currentLanguage}):`, validationResult.issues);
            validationResult.issues.forEach((issue, index) => {
                console.log(`   ${index + 1}. "${issue}"`);
            });
        }
        
        // 점수가 5점 초과면 유효로 판정 (성의없는 답변 차단)
        if (validationResult && typeof validationResult.score === 'number') {
            validationResult.isValid = validationResult.score > 5;
        }
        
        return validationResult;

    } catch (error) {
        // 오류 시 기본 통과 처리
        return { 
            isValid: true, 
            validationType: 'error-fallback',
            summary: `AI 검증 중 오류가 발생하여 건너뜀`
        };
    } finally {
        // HTP 전용 AI 분석 모달 숨기기
        htpHideAIAnalysisModal();
        
        // 전역 hideLoading도 호출 (안전장치)
        if (typeof window.hideLoading === 'function') {
            window.hideLoading();
        }
        
        console.log('🔍 HTP AI 분석 완료 - 모든 모달 제거');
    }
}

/**
 * 그림 검증 실패 시 메시지 표시 (현재 사용 안함 - 답변만 검증)
 * @param {Object} validationResult - 검증 결과
 */
/* 그림 검증 모달 비활성화 - 창의적 표현 존중
function displayDrawingValidationMessage(validationResult) {
    const type = HtpState.currentDrawingType;
    const typeLabel = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';
    
    const modal = document.createElement('div');
    modal.className = 'htp-validation-modal';
    modal.innerHTML = `
        <div class="htp-validation-overlay">
            <div class="htp-validation-content">
                <div class="validation-header">
                    <div class="validation-icon">🎨</div>
                    <h3>${typeLabel} 그림을 더 멋지게 그려볼까요?</h3>
                </div>
                
                <div class="validation-body">
                    <div class="validation-score">
                        <span class="score-label">현재 점수:</span>
                        <span class="score-value">${validationResult.score || '?'}/10점</span>
                    </div>
                    
                    <div class="validation-summary">
                        <p>${validationResult.summary || 'AI가 그림을 더 자세히 그리면 좋겠다고 말해요!'}</p>
                    </div>
                    
                    ${validationResult.positiveAspects?.length > 0 ? `
                    <div class="validation-positive">
                        <h4>👍 잘한 부분들:</h4>
                        <ul>
                            ${validationResult.positiveAspects.map(aspect => `<li>${aspect}</li>`).join('')}
                        </ul>
                    </div>
                    ` : ''}
                    
                    ${validationResult.issues?.length > 0 ? `
                    <div class="validation-issues">
                        <h4>💡 개선할 부분들:</h4>
                        <ul>
                            ${validationResult.issues.map(issue => `<li>${issue}</li>`).join('')}
                        </ul>
                    </div>
                    ` : ''}
                    
                    ${validationResult.suggestions?.length > 0 ? `
                    <div class="validation-suggestions">
                        <h4>✨ 더 멋진 ${typeLabel} 그림을 위한 제안:</h4>
                        <ul>
                            ${validationResult.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                        </ul>
                    </div>
                    ` : ''}
                </div>
                
                <div class="validation-actions">
                    <button class="btn-retry">🔄 다시 그리기</button>
                    <button class="btn-continue">➡️ 이대로 계속하기</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // 버튼 이벤트
    modal.querySelector('.btn-retry').addEventListener('click', () => {
        modal.remove();
        clearCanvas(); // 캔버스 지우기
    });
    
    modal.querySelector('.btn-continue').addEventListener('click', () => {
        modal.remove();
        // 검증 무시하고 다음 단계 진행
        HtpState.drawings[type] = HtpState.canvas.toDataURL('image/png');
        generateQuestions(type);
    });
}
*/

/**
 * 답변 검증 실패 시 메시지 표시
 * @param {Object} validationResult - 검증 결과
 * @param {string} type - 그림 타입
 */
function displayAnswerValidationMessage(validationResult, type) {
    const typeLabel = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';
    
    const modal = document.createElement('div');
    modal.className = 'htp-validation-modal';
    // 번역 함수
    const t = window.I18n && window.I18n.t ? window.I18n.t.bind(window.I18n) : null;
    const safeT = (key, fallback) => {
        if (!t) return fallback;
        try {
            const result = t(key);
            return (result && result !== key) ? result : fallback;
        } catch (error) {
            console.warn(`번역 오류: ${key}`, error);
            return fallback;
        }
    };

    modal.innerHTML = `
        <div class="htp-validation-overlay">
            <div class="htp-validation-content">
                <div class="validation-header">
                    <div class="validation-icon">📝</div>
                    <h3>${typeLabel} ${safeT('htp.validation.title', '그림에 대해 더 자세히 알려주세요!')}</h3>
                </div>
                
                <div class="validation-body">
                    <div class="validation-main-message">
                        <p>${safeT('htp.validation.mainMessage1', '🤔 현재 작성된 답변으로는 정확한 분석이 어려워요.')}</p>
                        <p>${safeT('htp.validation.mainMessage2', '더 정확한 마음 분석을 위해 답변을 보충해서 작성해줄수 있을까요?')}</p>
                    </div>
                    
                    ${validationResult.suggestions?.length > 0 ? `
                    <div class="validation-suggestions">
                        <h4>${safeT('htp.validation.suggestionsTitle', '✨ 각 질문을 이렇게 다시 생각해보세요!')}</h4>
                        <ul>
                            ${validationResult.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                        </ul>
                    </div>
                    ` : ''}
                </div>
                
                <div class="validation-actions">
                    <button class="btn-retry">${safeT('htp.validation.retryButton', '🔄 답변 보충하기')}</button>
                    <button class="btn-continue">${safeT('htp.validation.continueButton', '➡️ 이대로 계속하기')}</button>
                </div>
            </div>
        </div>
    `;
    
    // 현재 스크롤 위치와 뷰포트 크기 계산 (모달 추가 전에)
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // 사용자가 현재 보고 있는 화면의 중간 위치 계산  
    const viewportCenter = currentScrollTop + (viewportHeight * 0.5); // 화면 높이의 50% 지점 (중앙)
    
    console.log(`답변 보충 모달 표시: 스크롤=${currentScrollTop}, 중앙위치=${viewportCenter}`);
    
    document.body.appendChild(modal);
    
    // 스크롤 위치 유지 (화면이 위로 이동하는 것 방지)
    setTimeout(() => {
        window.scrollTo({
            top: currentScrollTop,
            left: 0,
            behavior: 'instant'
        });
        console.log(`스크롤 위치 복원: ${currentScrollTop}`);
    }, 10);
    
    // position: absolute로 전체 화면에 회색 배경과 함께 모달 배치
    modal.style.cssText = `
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: ${document.body.scrollHeight}px !important;
        background: rgba(128, 128, 128, 0.7) !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        z-index: 9999999 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        border: none !important;
        outline: none !important;
    `;
    
    // 모달 내용을 현재 뷰포트 중앙에 위치시키기
    const modalContent = modal.querySelector('.htp-validation-content');
    if (modalContent) {
        modalContent.style.cssText = `
            position: absolute !important;
            top: ${viewportCenter}px !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            background: rgba(255, 255, 255, 0.95) !important;
            border-radius: 15px !important;
            padding: 20px !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3) !important;
            border: 2px solid #4CAF50 !important;
            width: 600px !important;
            max-width: 85vw !important;
            z-index: 10000000 !important;
        `;
    }
    

    
    // 버튼 이벤트
    modal.querySelector('.btn-retry').addEventListener('click', () => {
        modal.remove();
        // 답변 필드들을 다시 활성화하고 포커스
        const firstTextarea = document.querySelector(`[id^="htp-answer-${type}-"]`);
        if (firstTextarea) {
            firstTextarea.focus();
            firstTextarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
    
    modal.querySelector('.btn-continue').addEventListener('click', () => {
        modal.remove();
        // 검증 무시하고 다음 단계 진행 (원래 submitAnswers 로직 실행)
        const questionsAndAnswers = {};
        const currentQuestions = window.currentHTPQuestions[type] || [];
        const answerTextareas = document.querySelectorAll(`[id^="htp-answer-${type}-"]`);
        
        answerTextareas.forEach((textarea, index) => {
            const answer = textarea.value.trim();
            const questionIndex = parseInt(index);
            const question = currentQuestions[questionIndex] || `질문 ${questionIndex + 1}`;

            questionsAndAnswers[index] = {
                question: question.replace(/^\d+\.\s*/, ''),
                answer: answer
            };
        });
        
        HtpState.answers[type] = questionsAndAnswers;

        const nextStep = type === 'house' ? 'tree' : 
                         type === 'tree' ? 'person' : 
                         'complete';

        if (nextStep === 'complete') {
            customizeHtpCompleteScreen();
            updateExplorerProgress('complete', false);
            showHtpStep('complete');
        } else {
            HtpState.currentDrawingType = nextStep;
            setupDrawingScreen(nextStep);
            setTimeout(() => updateExplorerProgress(nextStep, false), 200);
            showHtpStep('drawing');
        }
    });
}

/**
 * 유효하지 않은 검사 데이터에 대한 메시지를 표시합니다
 * @param {Object} validationResult - 유효성 검증 결과
 */
function displayInvalidTestMessage(validationResult) {
    const resultContainer = document.getElementById('htp-result');
    if (!resultContainer) return;
    
    const isAIValidation = validationResult.validationType === 'ai-based';
    
    // 번역 함수
    const t = window.I18n && window.I18n.t ? window.I18n.t.bind(window.I18n) : null;
    const safeT = (key, fallback) => {
        if (!t) return fallback;
        try {
            const result = t(key);
            return (result && result !== key) ? result : fallback;
        } catch (error) {
            console.warn(`번역 오류: ${key}`, error);
            return fallback;
        }
    };
    
    // AI 검증과 규칙 기반 검증에 따른 다른 메시지
    const headerIcon = isAIValidation ? (validationResult.overallScore >= 7 ? '🤔' : '⚠️') : '⚠️';
    const headerTitle = isAIValidation 
        ? safeT('htp.analysisError.aiTitle', '마음그림여행을 더 깊이 있게 해봐요')
        : safeT('htp.analysisError.ruleTitle', '마음그림여행 분석이 어려워요');
    
    // AI 검증인 경우 더 개인화된 설명
    const explanationSection = isAIValidation ? `
        <div class="htp-invalid-explanation">
            <p><strong>${safeT('htp.analysisError.scoreLabel', '참여도 점수:')} ${validationResult.overallScore}/10점</strong></p>
            <p>${validationResult.summary}</p>
            <p>${safeT('htp.analysisError.needMoreDetail', '더 깊이 있는 마음 분석을 위해 조금 더 자세한 답변이 필요해요.')}</p>
        </div>
    ` : `
        <div class="htp-invalid-explanation">
            <p>${safeT('htp.analysisError.notEnoughData', '검사 결과를 분석하기에는 제출해주신 그림과 답변이 충분하지 않아요.')}</p>
            <p>${safeT('htp.analysisError.needSincereAnswer', '정확한 마음 분석을 위해서는 더 성의있는 그림과 답변이 필요해요.')}</p>
        </div>
    `;
    
    // 긍정적 측면 표시 (AI 검증인 경우)
    const positiveSection = isAIValidation && validationResult.positiveAspects?.length > 0 ? `
        <div class="htp-invalid-positive">
            <h3>${safeT('htp.analysisError.goodPartsTitle', '👏 잘한 부분들:')}</h3>
            <ul>
                ${validationResult.positiveAspects.map(aspect => `<li>${aspect}</li>`).join('')}
            </ul>
        </div>
    ` : '';
    
    // 개선사항 (AI의 구체적 제안 또는 기본 제안)
    const suggestions = isAIValidation && validationResult.suggestions?.length > 0 
        ? validationResult.suggestions 
        : [
            safeT('htp.analysisError.defaultSuggestion1', '🎨 각 그림을 더 자세하고 정성스럽게 그려주세요'),
            safeT('htp.analysisError.defaultSuggestion2', '💭 질문에 대해 진솔하고 구체적인 답변을 해주세요'),
            safeT('htp.analysisError.defaultSuggestion3', '🌟 여러분의 마음을 표현하는 것이니 천천히 생각해서 답해주세요'),
            safeT('htp.analysisError.defaultSuggestion4', '❤️ 정답이 없으니 자유롭게 표현해도 괜찮아요')
        ];
    
    const invalidTestHTML = `
        <div class="htp-invalid-test-container">
            <div class="htp-invalid-test-header">
                <div class="htp-invalid-icon">${headerIcon}</div>
                <h2>${headerTitle}</h2>
            </div>
            
            <div class="htp-invalid-test-content">
                ${explanationSection}
                
                ${positiveSection}
                
                ${validationResult.issues?.length > 0 ? `
                <div class="htp-invalid-issues">
                    <h3>${safeT('htp.analysisError.issuesTitle', '📝 개선이 필요한 부분들:')}</h3>
                    <ul>
                        ${validationResult.issues.map(issue => `<li>${issue}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                
                <div class="htp-invalid-suggestions">
                    <h3>${safeT('htp.analysisError.suggestionsTitle', '💡 다음에는 이렇게 해보세요:')}</h3>
                    <ul>
                        ${suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="htp-invalid-retry">
                    <p>${safeT('htp.analysisError.retryMessage', '다시 차근차근 마음그림여행을 떠나보실래요?')}</p>
                    <div class="htp-retry-buttons">
                        <button id="retry-htp-test" class="htp-retry-btn">
                            ${safeT('htp.analysisError.retryButton', '🔄 다시 검사하기')}
                        </button>
                        <button id="exit-htp-test" class="htp-exit-btn">
                            ${safeT('htp.analysisError.exitButton', '🚪 종료하기')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    resultContainer.innerHTML = invalidTestHTML;
    
    // 분석 에러 화면에 번역 적용
    if (window.I18n && window.I18n.translateElement && window.I18n.currentLanguage !== 'ko') {
        setTimeout(() => {
            window.I18n.translateElement(resultContainer);
            console.log('✅ HTP 분석 에러 화면 번역 적용 완료');
        }, 100);
    }
    
    // 다시 검사하기 버튼 이벤트
    const retryBtn = document.getElementById('retry-htp-test');
    if (retryBtn) {
        retryBtn.addEventListener('click', function() {
            console.log('🔄 HTP 검사 다시 시작 - 완전 초기화');
            
            // 🆕 완전한 상태 초기화
            HtpState.currentStep = 'intro';
            HtpState.currentDrawingType = 'house';
            HtpState.drawings = { house: null, tree: null, person: null };
            HtpState.answers = { house: {}, tree: {}, person: {} };
            HtpState.analysisResult = null;
            HtpState.canGoBack = false;
            
            // 질문 데이터 초기화
            if (window.currentHTPQuestions) {
                window.currentHTPQuestions = { house: [], tree: [], person: [] };
            }
            
            // 🆕 모듈 초기화 플래그 리셋하여 완전한 재초기화 허용
            window.htpModuleInitialized = false;
            
            // 🆕 완전한 HTP 모듈 재초기화 (이벤트, 진행상태 포함)
            initHtpModule();
            
            // 🆕 HTP 뷰 초기화
            initHtpView();
            
            // 🆕 대시보드 버튼 확실히 표시 및 재설정
                    setTimeout(() => {
            // htp-back-btn은 HTML에서 제거되어 더 이상 필요하지 않음
            
            // HTP 확인 버튼 재설정
            setupHtpConfirmButton();
        }, 200);
            
            console.log('✅ HTP 검사 초기화 완료 (이벤트 리스너 포함)');
        });
    }
    
    // 🆕 종료하기 버튼 이벤트
    const exitBtn = document.getElementById('exit-htp-test');
    if (exitBtn) {
        exitBtn.addEventListener('click', async function() {
            console.log('🚪 HTP 검사 종료 - 대시보드로 돌아가기');
            
            // 검사 종료 확인
            const confirmExit = await window.showConfirm(t('htp.confirmExit'));
            
            if (confirmExit) {
                // 상태 완전 초기화
                HtpState.currentStep = 'intro';
                HtpState.currentDrawingType = '';
                HtpState.drawings = { house: null, tree: null, person: null };
                HtpState.answers = { house: {}, tree: {}, person: {} };
                HtpState.analysisResult = null;
                
                // 대시보드로 돌아가기
                goBackFromHtp();
            }
        });
    }
    
    // 결과 화면으로 이동
    showHtpStep('result');
}

// ================================================================
// 11. HTP 테스트 분석 및 결과 표시
// ================================================================

async function analyzeHtpTest() {
    const loadingMessage = window.t ? window.t('htp.analysis.loading.title') + ' ' + window.t('htp.analysis.loading.subtitle') : '🔍 탐험 결과를 분석하고 있어요... 잠시만 기다려주세요!';
    showLoading(loadingMessage);

    try {
        const testData = {
            drawings: HtpState.drawings,
            answers: HtpState.answers
        };

        // 🆕 최종 분석 전 종합적인 데이터 검증
        console.log('최종 분석 전 종합 검증 시작...');
        
        const finalValidationResult = await validateFinalTestData(testData);
        
        if (!finalValidationResult.isValid) {
            console.log('최종 검증 실패 - 분석 불가능한 데이터');
            hideLoading(); // 🔧 검증 실패시 로딩창 닫기
            displayInvalidTestMessage(finalValidationResult);
            return;
        }
        
        console.log('최종 검증 통과 - 분석 시작');

        // 🔧 분석 단계별 로딩 메시지 업데이트
        const comprehensiveMessage = window.t ? window.t('htp.analysis.loading.comprehensive') : '🎨 AI가 그림과 답변을 종합분석하고 있어요... (30-60초 소요)';
        showLoading(comprehensiveMessage);
        
        HtpState.analysisResult = null;

        // 🔧 AI 분석 시작 알림
        setTimeout(() => {
            const mindMessage = window.t ? window.t('htp.analysis.loading.mindAnalysis') : '🧠 AI가 마음의 특성을 분석하고 있어요... 조금 더 기다려주세요!';
            showLoading(mindMessage);
        }, 5000);

        const analysisResult = await generateHtpAnalysis(testData);
        HtpState.analysisResult = analysisResult;

        // 🔧 분석 완료 후 저장 단계
        const savingMessage = window.t ? window.t('htp.analysis.loading.saving') : '💾 분석 결과를 저장하고 있어요...';
        showLoading(savingMessage);

        const testId = await saveHtpResult(testData, analysisResult);
        if (testId) {
            AppState.currentTestId = testId;
        }

        const currentDate = new Date();
        const testDate = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

        // 🔧 결과 표시 준비 단계
        const finalMessage = window.t ? window.t('htp.result.messages.finalSteps.0') : '📄 결과지를 준비하고 있어요... 곧 완료됩니다!';
        showLoading(finalMessage);

        // 🔧 결과 표시와 화면 전환을 한 번에 처리
        await displayHtpResults(analysisResult, testDate);
        
        // 🔧 화면 전환 (displayHtpResults 중복 호출 방지)
        const steps = ['intro', 'drawing', 'questions', 'complete', 'result'];
        steps.forEach(s => {
            const stepEl = document.getElementById(`htp-${s}`);
            if (stepEl) {
                stepEl.classList.add('hidden');
            }
        });

        const targetStep = document.getElementById('htp-result');
        if (targetStep) {
            targetStep.classList.remove('hidden');
        }
        
        HtpState.currentStep = 'result';

        const backButton = document.getElementById('htp-back-btn');
        if (backButton && backButton._originalDisplay !== undefined) {
            backButton.style.display = backButton._originalDisplay;
        }

        // 🔧 모든 결과 표시 완료 후 로딩창 닫기
        hideLoading();

    } catch (error) {
        console.error('HTP 테스트 분석 오류:', error);
        hideLoading(); // 🔧 오류시 로딩창 닫기
        alert(t('htp.alerts.analysisError'));
    }
}

/**
 * 최종 분석 전 종합적인 데이터 검증
 * @param {Object} testData - 전체 검사 데이터
 * @returns {Promise<Object>} - 검증 결과
 */
async function validateFinalTestData(testData) {
    console.log('🔍 최종 데이터 종합 검증 시작');
    
    // 현재 언어 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    console.log(`🌍 최종 검증 - 현재 언어: ${currentLanguage}`);
    
    // AI API가 없는 경우 기본 통과
    // 🆕 통일된 API 키 관리 함수 사용
    const activeApiKey = await window.getActiveApiKey();
    if (!activeApiKey || activeApiKey.trim() === '') {
        console.log('AI API 없음 - 최종 검증 건너뜀');
        return { isValid: true, validationType: 'no-api' };
    }

    try {
        showLoading(t('htp.loading.validatingAll'));
        
        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        
        // 언어별 gradeInfo 생성
        const getGradeInfo = (lang) => {
            if (!AppState.currentUser?.grade) {
                return lang === 'en' ? 'elementary student' : lang === 'th' ? 'นักเรียนประถม' : '초등학생';
            }
            const grade = AppState.currentUser.grade;
            if (lang === 'en') {
                return `${grade}th grade student`;
            } else if (lang === 'th') {
                return `นักเรียนชั้นประถมศึกษาปีที่ ${grade}`;
            } else {
                return `${grade}학년`;
            }
        };
        
        const gradeInfo = getGradeInfo(currentLanguage);

        // 전체 답변 텍스트 생성
        const allAnswers = {
            house: testData.answers.house || {},
            tree: testData.answers.tree || {},
            person: testData.answers.person || {}
        };

        // 언어별 라벨 생성
        const getTypeLabels = (lang) => {
            if (lang === 'en') {
                return { house: 'House', tree: 'Tree', person: 'Person' };
            } else if (lang === 'th') {
                return { house: 'บ้าน', tree: 'ต้นไม้', person: 'คน' };
            } else {
                return { house: '집', tree: '나무', person: '사람' };
            }
        };

        const typeLabels = getTypeLabels(currentLanguage);
        const questionLabel = currentLanguage === 'en' ? 'Drawing Questions & Answers' : 
                             currentLanguage === 'th' ? 'คำถามและคำตอบเกี่ยวกับการวาดภาพ' : '그림 질문 답변';

        const totalAnswerText = Object.keys(allAnswers).map(type => {
            const typeLabel = typeLabels[type];
            const answers = Object.values(allAnswers[type])
                .map(qa => `"${qa.question || 'No question'}" → "${qa.answer || qa}"`)
                .join('\n');
            return `=== ${typeLabel} ${questionLabel} ===\n${answers}`;
        }).join('\n\n');

        // 언어별 프롬프트 생성
        let prompt;
        console.log(`🔍 최종 검증 프롬프트 생성 - 언어: ${currentLanguage}`);
        
        if (currentLanguage === 'ko') {
            console.log('🇰🇷 한국어 최종 검증 프롬프트 사용');
            prompt = `당신은 아동심리검사 전문가입니다. ${gradeInfo}이 HTP 검사의 모든 질문에 작성한 답변을 종합적으로 평가하여 심리 분석이 가능한지 판단해주세요.

${totalAnswerText}

최종 분석 가능성 평가 기준:
1. 전체적인 성의성 - 진지하게 참여했는가?
2. 답변의 질적 수준 - 심리 분석에 활용할 수 있는 내용인가?
3. 일관성과 신뢰성 - 모순되거나 의도적으로 허위인 답변은 없는가?
4. 연령 적합성 - ${gradeInfo} 수준에서 충분한 참여도를 보였는가?

분석 불가능한 경우:
- 전체 답변의 70% 이상이 무의미한 내용 (예: "123", "ㅁㄴㅇ", "asdf" 등)
- 모든 질문에 동일하거나 매우 유사한 답변을 반복
- 의도적으로 성의없는 답변이 대부분 (예: 모든 답변이 "몰라", "없어", "그냥" 등으로만 구성)
- 질문과 전혀 관련없는 답변들이 다수
- 욕설이나 부적절한 내용이 포함된 경우

분석 가능한 경우:
- 일부 간단한 답변이 있어도 전반적으로 의미있는 내용
- 아이다운 솔직하고 자연스러운 답변들
- 질문에 대한 개인적인 생각이나 감정이 표현된 경우
- 창의적이거나 독특한 관점의 답변들

다음 JSON 형식으로 한국어로만 응답해주세요:

{
  "isValid": true/false,
  "validationType": "final-comprehensive-check",
  "score": 1-10점 (전체 답변의 분석 가능성),
  "participationRate": 1-10점 (전체적인 참여 성의도),
  "analysisQuality": 1-10점 (심리 분석 활용 가능성),
  "issues": [
    "분석이 어려운 이유들을 한국어로만 작성 (무효인 경우만)"
  ],
  "positiveAspects": [
    "분석에 도움이 되는 긍정적 측면들을 한국어로만 작성"
  ],
  "summary": "전체 데이터에 대한 종합 평가를 한국어로만 작성"
}

점수 5점 초과면 분석 가능으로 판정해주세요. 
초등학생의 발달 특성을 고려하되, 최종 심리 분석을 위한 최소한의 품질 기준은 유지해주세요.`;
        } else if (currentLanguage === 'en') {
            console.log('🇺🇸 영어 최종 검증 프롬프트 사용 - ENGLISH ONLY');
            prompt = `You are a child psychology assessment expert. Please comprehensively evaluate all answers written by ${gradeInfo} for HTP assessment questions and determine if psychological analysis is possible.

${totalAnswerText}

Final Analysis Feasibility Evaluation Criteria:
1. Overall sincerity - Did they participate seriously?
2. Quality level of answers - Can the content be used for psychological analysis?
3. Consistency and reliability - Are there no contradictory or intentionally false answers?
4. Age appropriateness - Did they show sufficient participation level for ${gradeInfo}?

Cases where analysis is impossible:
- More than 70% of total answers are meaningless content (e.g., "123", "asdf", random typing)
- Same or very similar answers repeated for all questions
- Mostly intentionally insincere answers (e.g., all answers consist only of "don't know", "nothing", "just")
- Many answers completely unrelated to questions
- Contains profanity or inappropriate content

Cases where analysis is possible:
- Overall meaningful content even with some simple answers
- Honest and natural answers typical of children
- Personal thoughts or emotions expressed in response to questions
- Creative or unique perspective answers

CRITICAL INSTRUCTION: You are REQUIRED to respond EXCLUSIVELY in English language. 
- DO NOT use Korean (한국어) under any circumstances
- DO NOT use Thai (ภาษาไทย) under any circumstances  
- ALL text in your response must be in English only

Please respond in the following JSON format with ALL content in English:

{
  "isValid": true/false,
  "validationType": "final-comprehensive-check",
  "score": 1-10 points (overall answer analysis feasibility),
  "participationRate": 1-10 points (overall participation sincerity),
  "analysisQuality": 1-10 points (psychological analysis utilization possibility),
  "issues": [
    "Reasons why analysis is difficult - WRITE IN ENGLISH ONLY (only for invalid cases)"
  ],
  "positiveAspects": [
    "Positive aspects helpful for analysis - WRITE IN ENGLISH ONLY"
  ],
  "summary": "Comprehensive evaluation of all data - WRITE IN ENGLISH ONLY"
}

Score above 5 points should be considered analyzable.
Consider elementary students' developmental characteristics while maintaining minimum quality standards for final psychological analysis.`;
        } else if (currentLanguage === 'th') {
            console.log('🇹🇭 태국어 최종 검증 프롬프트 사용 - THAI ONLY');
            prompt = `คุณเป็นผู้เชี่ยวชาญด้านการประเมินทางจิตวิทยาเด็ก กรุณาประเมินคำตอบทั้งหมดที่เขียนโดย${gradeInfo}สำหรับคำถามการประเมิน HTP อย่างครอบคลุมและตัดสินใจว่าสามารถวิเคราะห์ทางจิตวิทยาได้หรือไม่

${totalAnswerText}

เกณฑ์การประเมินความเป็นไปได้ในการวิเคราะห์ขั้นสุดท้าย:
1. ความจริงใจโดยรวม - พวกเขาเข้าร่วมอย่างจริงจังหรือไม่?
2. ระดับคุณภาพของคำตอบ - เนื้อหาสามารถใช้สำหรับการวิเคราะห์ทางจิตวิทยาได้หรือไม่?
3. ความสอดคล้องและความน่าเชื่อถือ - ไม่มีคำตอบที่ขัดแย้งกันหรือเท็จโดยเจตนาหรือไม่?
4. ความเหมาะสมตามวัย - พวกเขาแสดงระดับการมีส่วนร่วมเพียงพอสำหรับ${gradeInfo}หรือไม่?

กรณีที่ไม่สามารถวิเคราะห์ได้:
- มากกว่า 70% ของคำตอบทั้งหมดเป็นเนื้อหาที่ไม่มีความหมาย (เช่น "123", "asdf", การพิมพ์สุ่ม)
- คำตอบเดียวกันหรือคล้ายกันมากซ้ำสำหรับคำถามทั้งหมด
- คำตอบไม่จริงใจโดยเจตนาเป็นส่วนใหญ่ (เช่น คำตอบทั้งหมดประกอบด้วย "ไม่รู้", "ไม่มีอะไร", "แค่นั้น" เท่านั้น)
- คำตอบจำนวนมากที่ไม่เกี่ยวข้องกับคำถามอย่างสมบูรณ์
- มีคำหยาบหรือเนื้อหาไม่เหมาะสม

กรณีที่สามารถวิเคราะห์ได้:
- เนื้อหามีความหมายโดยรวมแม้จะมีคำตอบง่ายๆ บางส่วน
- คำตอบที่ซื่อสัตย์และเป็นธรรมชาติตามลักษณะเด็ก
- ความคิดส่วนตัวหรืออารมณ์ที่แสดงออกในการตอบคำถาม
- คำตอบที่สร้างสรรค์หรือมุมมองที่เป็นเอกลักษณ์

คำสั่งที่สำคัญมาก: คุณต้องตอบเป็นภาษาไทยเท่านั้น
- ห้ามใช้ภาษาเกาหลี (한국어) ในทุกกรณี
- ห้ามใช้ภาษาอังกฤษ (English) ในทุกกรณี
- ข้อความทั้งหมดในการตอบกลับต้องเป็นภาษาไทยเท่านั้น

กรุณาตอบในรูปแบบ JSON ต่อไปนี้โดยเนื้อหาทั้งหมดเป็นภาษาไทย:

{
  "isValid": true/false,
  "validationType": "final-comprehensive-check",
  "score": 1-10 คะแนน (ความเป็นไปได้ในการวิเคราะห์คำตอบโดยรวม),
  "participationRate": 1-10 คะแนน (ความจริงใจในการมีส่วนร่วมโดยรวม),
  "analysisQuality": 1-10 คะแนน (ความเป็นไปได้ในการใช้วิเคราะห์ทางจิตวิทยา),
  "issues": [
    "เหตุผลที่ทำให้การวิเคราะห์เป็นเรื่องยาก - เขียนเป็นภาษาไทยเท่านั้น (เฉพาะกรณีไม่ถูกต้องเท่านั้น)"
  ],
  "positiveAspects": [
    "ด้านบวกที่เป็นประโยชน์สำหรับการวิเคราะห์ - เขียนเป็นภาษาไทยเท่านั้น"
  ],
  "summary": "การประเมินข้อมูลทั้งหมดอย่างครอบคลุม - เขียนเป็นภาษาไทยเท่านั้น"
}

คะแนนเกิน 5 คะแนนควรถือว่าสามารถวิเคราะห์ได้
พิจารณาลักษณะการพัฒนาของนักเรียนประถมศึกษาในขณะที่รักษามาตรฐานคุณภาพขั้นต่ำสำหรับการวิเคราะห์ทางจิตวิทยาขั้นสุดท้าย`;
        }

        const requestBody = {
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.3,
                topK: 32,
                topP: 1,
                maxOutputTokens: 1000,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            throw new Error('AI 응답을 받을 수 없습니다');
        }

        const validationResult = parseJsonResponse(text);
        console.log('🤖 최종 검증 결과:', validationResult);
        
        // 점수가 5점 초과면 분석 가능으로 판정
        if (validationResult && typeof validationResult.score === 'number') {
            validationResult.isValid = validationResult.score > 5;
        }
        
        return validationResult;

    } catch (error) {
        console.error('최종 검증 오류:', error);
        // 오류 시 기본 통과 (사용자 경험 저해 방지)
        return { 
            isValid: true, 
            validationType: 'error-fallback',
            summary: '최종 검증 중 오류가 발생하여 건너뜀'
        };
    } finally {
        // 🔧 검증 완료 후 로딩 메시지 업데이트 (숨기지 않음)
        console.log('🔍 최종 검증 완료 - 분석 단계로 이동');
    }
}

async function generateHtpAnalysis(testData) {
    const defaultAnalysis = {
        comprehensive: {
            overallMindState: "전반적으로 안정된 정서적 발달을 보이며, 집중력과 신중함이 두드러지는 특성을 나타냅니다. 개인적 성향이 강하면서도 타인에 대한 배려심을 가지고 있어 균형잡힌 성격 발달을 보여줍니다. 완벽주의적 성향이 있어 스트레스 관리가 필요한 상황이 관찰됩니다.",
            positiveFindings: [
                "차분하고 신중하게 생각한 후 행동하는 능력이 뛰어나요",
                "한 번 시작한 일은 끝까지 해내려는 끈기와 집중력이 있어요",
                "다른 사람의 감정을 세심하게 관찰하고 배려할 줄 알아요",
                "혼자만의 시간을 소중히 여기고 깊이 있는 관계를 선호해요"
            ],
            challengingFindings: [
                "처음 만나는 사람들과 대화하는 것을 조금 어려워해요",
                "실수하는 것을 너무 걱정해서 새로운 도전을 망설일 때가 있어요",
                "자신의 의견을 표현하는 것을 조금 어려워해요",
                "완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요"
            ],
            recommendations: [
                "매일 가족에게 오늘 느낀 감정을 한 가지씩 말해보세요",
                "일주일에 한 번은 새로운 취미활동이나 놀이를 시도해보세요", 
                "친구에게 먼저 말을 걸어보는 연습을 해보세요"
            ],
            encouragementLetter: `안녕하세요! 오늘 마음그림여행을 통해 여러분의 특별한 마음을 발견할 수 있었어요. 차분하고 신중한 모습, 그리고 다른 사람을 배려하는 따뜻한 마음이 정말 인상적이었답니다. 앞으로도 자신만의 특별한 장점들을 소중히 여기면서, 조금씩 새로운 것에 도전해보는 용기도 키워나가길 바라요!`
        }
    };

    if (AppState.apiKey) {
        try {
            const timestamp = new Date().toLocaleTimeString();
            console.log(`🤖 AI 분석 시작 - Gemini API 호출 [${timestamp}]`);
            
            // 🔧 AI 분석 중 상세한 진행 상황 표시
            // 번역 함수 설정
            let t = null;
            if (typeof window.t === 'function') {
                t = window.t;
            } else if (window.I18n && typeof window.I18n.t === 'function') {
                t = window.I18n.t;
            }

            const safeT = (key, fallback) => {
                if (t) {
                    const translated = t(key);
                    if (translated && translated !== key) {
                        return translated;
                    }
                }
                return fallback;
            };

            const defaultMessages = safeT('htp.result.messages.analysisProgress', null);
            const progressMessages = defaultMessages && Array.isArray(defaultMessages) ? defaultMessages : [
                '🔍 집 그림을 분석하고 있어요...',
                '🌳 나무 그림을 분석하고 있어요...',
                '👤 사람 그림을 분석하고 있어요...',
                '📝 질문 답변을 분석하고 있어요...',
                '🧠 종합적인 마음 특성을 파악하고 있어요...'
            ];
            
            let messageIndex = 0;
            const progressInterval = setInterval(() => {
                if (messageIndex < progressMessages.length) {
                    showLoading(progressMessages[messageIndex]);
                    messageIndex++;
                }
            }, 8000); // 8초마다 메시지 변경
            
            const geminiAnalysis = await generateGeminiAnalysisNew(testData);
            
            // 🔧 진행 상황 업데이트 중단
            clearInterval(progressInterval);
            
            console.log('✅ AI 분석 완료');
            return geminiAnalysis || defaultAnalysis;
            
        } catch (error) {
            console.error('Gemini 분석 오류:', error);
            console.log('🔄 기본 분석 결과로 대체');
            return defaultAnalysis;
        }
    } else {
        console.log('📝 API 키 없음 - 기본 분석 결과 사용');
        return defaultAnalysis;
    }
}

async function generateGeminiAnalysisNew(testData) {
    if (!AppState.apiKey) return null;

    const grade = AppState.currentUser?.grade || '초등학생';
    const studentName = AppState.currentUser?.name || '학생';

    // 현재 언어 확인
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    
    let newUnifiedAnalysisPrompt = '';
    
    if (currentLanguage === 'ko') {
        newUnifiedAnalysisPrompt = `당신은 아동심리분석전문가입니다. ${grade}학년 ${studentName} 학생의 마음그림여행 결과를 종합적으로 분석해주세요.

    첨부된 3개의 그림(집, 나무, 사람)과 아래 모든 질문 답변을 종합하여 학생의 구체적이고 개별적인 마음특성을 한국어로 분석해주세요.

    이 분석에서는 "HTP 검사" 대신 "마음그림여행"이라는 용어를 사용해주세요. 초등학생에게 친근하고 부담 없는 표현으로 작성해주세요.`;
    } else if (currentLanguage === 'en') {
        newUnifiedAnalysisPrompt = `You are a child psychology analysis expert. Please comprehensively analyze Grade ${grade} student ${studentName}'s Mind Art Journey results.

    Based on the attached 3 drawings (house, tree, person) and all question responses below, please analyze the student's specific and individual mind characteristics in English.

    In this analysis, please use the term "Mind Art Journey" instead of "HTP test." Please write in a friendly and non-burdensome expression for elementary students.`;
    } else if (currentLanguage === 'th') {
        newUnifiedAnalysisPrompt = `คุณเป็นผู้เชี่ยวชาญด้านการวิเคราะห์จิตวิทยาเด็ก กรุณาวิเคราะห์ผลลัพธ์การเดินทางศิลปะจิตใจของนักเรียนชั้น ${grade} ${studentName} อย่างครอบคลุม

    จากภาพวาด 3 ภาพที่แนบมา (บ้าน ต้นไม้ คน) และคำตอบทุกคำถามด้านล่าง กรุณาวิเคราะห์ลักษณะจิตใจที่เฉพาะเจาะจงและเป็นรายบุคคลของนักเรียนเป็นภาษาไทย

    ในการวิเคราะห์นี้ กรุณาใช้คำว่า "การเดินทางศิลปะจิตใจ" แทน "การทดสอบ HTP" กรุณาเขียนด้วยการแสดงออกที่เป็นมิตรและไม่สร้างภาระให้กับนักเรียนประถม`;
    }
    
    newUnifiedAnalysisPrompt += `

=== 집 그림에 대한 답변 ===
${Object.entries(testData.answers.house || {}).map(([index, answerObj]) => {
    const questionText = answerObj.question || `질문 ${parseInt(index) + 1}`;
    const answerText = answerObj.answer || answerObj;
    return `${questionText}: ${answerText}`;
}).join('\n')}

=== 나무 그림에 대한 답변 ===
${Object.entries(testData.answers.tree || {}).map(([index, answerObj]) => {
    const questionText = answerObj.question || `질문 ${parseInt(index) + 1}`;
    const answerText = answerObj.answer || answerObj;
    return `${questionText}: ${answerText}`;
}).join('\n')}

=== 사람 그림에 대한 답변 ===
${Object.entries(testData.answers.person || {}).map(([index, answerObj]) => {
    const questionText = answerObj.question || `질문 ${parseInt(index) + 1}`;
    const answerText = answerObj.answer || answerObj;
    return `${questionText}: ${answerText}`;
}).join('\n')}

`;

    // 언어별 분석 조건과 JSON 형식 추가
    if (currentLanguage === 'ko') {
        newUnifiedAnalysisPrompt += `

분석 조건:
1. 그림의 시각적 특징이나 그림 요소는 절대 언급하지 마세요
2. 초등학생이 "아, 나는 이런 사람이구나"라고 느낄 수 있을 정도로 구체적이고 개별적으로 분석
3. 일반적이고 뻔한 내용 피하기
4. overallMindState는 반드시 높임말(~합니다, ~습니다, ~나타냅니다)로만 작성
5. overallMindState에서 절대 반말(~해요, ~이에요, ~거야) 사용 금지
6. encouragementLetter는 편지 형식으로 ${studentName}님에게 개인적으로 보내는 따뜻하고 격려하는 메시지

다음 형식으로 분석 결과를 한국어로 JSON 형태로 제공해 주세요:
{
 "overallMindState": "전문적인 심리검사 보고서 형식의 종합평가 (4-5문장, 반드시 '~합니다', '~습니다', '~나타냅니다' 등의 높임말만 사용, 반말 절대 금지)",
 "positiveFindings": [
   "긍정적인 마음특성1 (친근한 톤으로 작성)",
   "긍정적인 마음특성2",
   "긍정적인 마음특성3",
   "긍정적인 마음특성4"
 ],
 "challengingFindings": [
   "성장이 필요한 부분1 (친근한 톤으로 작성)",
   "성장이 필요한 부분2",
   "성장이 필요한 부분3",
   "성장이 필요한 부분4"
 ],
 "recommendations": [
   "구체적인 실천 활동1",
   "구체적인 실천 활동2",
   "구체적인 실천 활동3"
 ],
  "encouragementLetter": "${studentName}님에게 보내는 개인적이고 따뜻한 편지글 (8-12줄, 3-4개 문단으로 구성, <p>태그로 문단 구분, 구체적인 칭찬과 격려, 용기를 북돋는 내용, '탐험대님께', '마음 심리 분석가 드림', '마음탐험대 대장 올림' 등의 형식적 문구는 사용하지 말고 바로 본문 내용으로 시작)"
 }

 반드시 위의 JSON 형식으로 응답해주세요.`;
    } else if (currentLanguage === 'en') {
        newUnifiedAnalysisPrompt += `

Analysis conditions:
1. Never mention visual features or drawing elements
2. Analyze specifically and individually so that elementary students can feel "Oh, I am this kind of person"
3. Avoid general and obvious content
4. overallMindState should be written in formal tone
5. encouragementLetter should be a warm and encouraging personal message to ${studentName}

Please provide analysis results in English in the following JSON format:
{
 "overallMindState": "Professional psychological assessment report format comprehensive evaluation (4-5 sentences, formal tone)",
 "positiveFindings": [
   "Positive mind characteristic 1 (written in friendly tone)",
   "Positive mind characteristic 2",
   "Positive mind characteristic 3",
   "Positive mind characteristic 4"
 ],
 "challengingFindings": [
   "Area needing growth 1 (written in friendly tone)",
   "Area needing growth 2",
   "Area needing growth 3",
   "Area needing growth 4"
 ],
 "recommendations": [
   "Specific practical activity 1",
   "Specific practical activity 2",
   "Specific practical activity 3"
 ],
  "encouragementLetter": "Personal and warm letter to ${studentName} (8-12 lines, 3-4 paragraphs, separate with <p> tags, specific praise and encouragement, uplifting content)"
 }

 Please respond strictly in the above JSON format.`;
    } else if (currentLanguage === 'th') {
        newUnifiedAnalysisPrompt += `

เงื่อนไขการวิเคราะห์:
1. ห้ามกล่าวถึงลักษณะทางสายตาหรือองค์ประกอบของภาพวาดเด็ดขาด
2. วิเคราะห์เฉพาะเจาะจงและเป็นรายบุคคลเพื่อให้นักเรียนประถมรู้สึกว่า "โอ้ ฉันเป็นคนแบบนี้"
3. หลีกเลี่ยงเนื้อหาที่ทั่วไปและชัดเจน
4. overallMindState ควรเขียนในน้ำเสียงที่เป็นทางการ
5. encouragementLetter ควรเป็นข้อความส่วนตัวที่อบอุ่นและให้กำลังใจแก่ ${studentName}

กรุณาให้ผลการวิเคราะห์เป็นภาษาไทยในรูปแบบ JSON ต่อไปนี้:
{
 "overallMindState": "การประเมินครอบคลุมในรูปแบบรายงานการประเมินทางจิตวิทยาแบบมืออาชีพ (4-5 ประโยค น้ำเสียงเป็นทางการ)",
 "positiveFindings": [
   "ลักษณะจิตใจเชิงบวก 1 (เขียนในน้ำเสียงเป็นมิตร)",
   "ลักษณะจิตใจเชิงบวก 2",
   "ลักษณะจิตใจเชิงบวก 3",
   "ลักษณะจิตใจเชิงบวก 4"
 ],
 "challengingFindings": [
   "พื้นที่ที่ต้องการการเติบโต 1 (เขียนในน้ำเสียงเป็นมิตร)",
   "พื้นที่ที่ต้องการการเติบโต 2",
   "พื้นที่ที่ต้องการการเติบโต 3",
   "พื้นที่ที่ต้องการการเติบโต 4"
 ],
 "recommendations": [
   "กิจกรรมปฏิบัติเฉพาะ 1",
   "กิจกรรมปฏิบัติเฉพาะ 2",
   "กิจกรรมปฏิบัติเฉพาะ 3"
 ],
  "encouragementLetter": "จดหมายส่วนตัวและอบอุ่นถึง ${studentName} (8-12 บรรทัด 3-4 ย่อหน้า แยกด้วยแท็ก <p> คำชมเชยและการให้กำลังใจที่เฉพาะเจาะจง เนื้อหาที่ให้กำลังใจ)"
 }

 กรุณาตอบในรูปแบบ JSON ข้างต้นอย่างเคร่งครัด`;
    }

    try {
        const analysis = await callGeminiAPIWithAllImages(
            newUnifiedAnalysisPrompt, 
            testData.drawings?.house,
            testData.drawings?.tree, 
            testData.drawings?.person
        );

        const parsedResult = parseJsonResponse(analysis);
        const timestamp = new Date().toLocaleTimeString();
        console.log(`✅ AI 분석 완료 및 결과 파싱 완료 [${timestamp}]`);
        console.log('📊 분석 결과 미리보기:', parsedResult ? '새로운 AI 분석 결과' : '기본 분석 결과 사용');

        return {
            comprehensive: parsedResult || {
                overallMindState: `${studentName}님은 마음그림여행을 통해 전반적으로 안정된 정서적 발달을 보이며, 집중력과 신중함이 두드러지는 특성을 나타냅니다.`,
                positiveFindings: [
                    "차분하고 신중하게 생각한 후 행동하는 능력이 뛰어나요",
                    "한 번 시작한 일은 끝까지 해내려는 끈기와 집중력이 있어요",
                    "다른 사람의 감정을 세심하게 관찰하고 배려할 줄 알아요",
                    "혼자만의 시간을 소중히 여기고 깊이 있는 관계를 선호해요"
                ],
                challengingFindings: [
                    "처음 만나는 사람들과 대화하는 것을 조금 어려워해요",
                    "실수하는 것을 너무 걱정해서 새로운 도전을 망설일 때가 있어요",
                    "자신의 의견을 표현하는 것을 조금 어려워해요",
                    "완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요"
                ],
                recommendations: [
                    "매일 가족에게 오늘 느낀 감정을 한 가지씩 말해보세요",
                    "일주일에 한 번은 새로운 취미활동이나 놀이를 시도해보세요",
                    "친구에게 먼저 말을 걸어보는 연습을 해보세요"
                ],
                encouragementLetter: `<p>안녕하세요, ${studentName}님! 오늘 마음그림여행을 함께 떠나면서 ${studentName}님의 특별한 마음을 발견할 수 있었어요. ${studentName}님이 그린 세 개의 그림에는 정말 많은 이야기가 담겨 있었답니다.</p>

                <p>특히 ${studentName}님의 차분하고 신중한 모습, 그리고 다른 사람을 배려하는 따뜻한 마음이 정말 인상적이었어요. 이런 것들은 ${studentName}님만이 가진 소중한 보물 같은 마음이에요.</p>

                <p>물론 때로는 새로운 일에 도전하는 것이 어렵게 느껴질 수도 있고, 완벽하게 하려는 마음 때문에 힘들 때도 있을 거예요. 하지만 그런 것들도 ${studentName}님이 더욱 멋진 사람으로 성장하기 위한 과정이랍니다.</p>

                <p>앞으로도 ${studentName}님만의 특별한 장점들을 소중히 여기면서, 조금씩 새로운 것에 도전해보는 용기도 키워나가길 바라요. ${studentName}님의 밝은 미래를 진심으로 응원할게요!</p>`
            }
        };
    } catch (error) {
        console.error('새로운 HTP 5섹션 분석 오류:', error);
        return null;
    }
}

async function callGeminiAPIWithAllImages(prompt, houseImage, treeImage, personImage) {
  if (!AppState.apiKey) return null;

  console.log('🚀 Gemini API 호출 준비 중...');

  const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  const parts = [{ text: prompt }];

  // 🔧 이미지 준비 과정 표시
  let imageCount = 0;
  if (houseImage) {
      console.log('🏠 집 그림 데이터 준비 중...');
      const base64HouseData = houseImage.split(',')[1];
      parts.push({
          inline_data: {
              mime_type: "image/png",
              data: base64HouseData
          }
      });
      imageCount++;
  }

  if (treeImage) {
      console.log('🌳 나무 그림 데이터 준비 중...');
      const base64TreeData = treeImage.split(',')[1];
      parts.push({
          inline_data: {
              mime_type: "image/png", 
              data: base64TreeData
          }
      });
      imageCount++;
  }

  if (personImage) {
      console.log('👤 사람 그림 데이터 준비 중...');
      const base64PersonData = personImage.split(',')[1];
      parts.push({
          inline_data: {
              mime_type: "image/png",
              data: base64PersonData
          }
      });
      imageCount++;
  }

  console.log(`🎨 총 ${imageCount}개의 그림과 함께 AI 분석 요청 중...`);

  // 🔧 API 호출 전 로딩 메시지 업데이트
          const aiMessage = window.t ? window.t('htp.analysis.loading.title') + ' ' + window.t('htp.analysis.loading.subtitle') : '🤖 AI가 그림들을 꼼꼼히 살펴보고 있어요... 잠시만 기다려주세요!';
        showLoading(aiMessage);

  const response = await fetch(`${GEMINI_API_URL}?key=${AppState.apiKey}`, {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json'
      },
      body: JSON.stringify({
          contents: [{
              parts: parts
          }],
          generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 4000,
              thinkingConfig: { thinkingBudget: 0 }
          }
      })
  });

  if (!response.ok) {
      console.error(`❌ API 요청 실패: ${response.status} ${response.statusText}`);
      throw new Error(`API 요청 실패: ${response.status} ${response.statusText}`);
  }

  console.log('📨 AI 응답 받음 - 데이터 파싱 중...');
          showLoading(t('htp.loading.organizingResults'));

  const data = await response.json();
  const result = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  
  console.log('✅ AI 분석 텍스트 파싱 완료');
  return result;
}

function parseJsonResponse(response) {
  try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
      }
  } catch (error) {
      console.error('JSON 파싱 오류:', error);
  }
  return null;
}

// ================================================================
// 12. 결과 표시 및 저장 기능
// ================================================================

async function displayStudentResults(analysisResult, studentName, studentInfo, testDate = null) {
    const resultContent = document.getElementById('htp-result');

    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    window.scrollTo({ top: 0, behavior: 'auto' });
    
    if (resultContent) {
        resultContent.scrollTop = 0;
        resultContent.style.scrollBehavior = 'auto';
    }

    let dateString;
    if (testDate) {
        // 🆕 testDate가 이미 포맷된 문자열인지 확인
        if (typeof testDate === 'string' && testDate.includes('년')) {
            // 이미 "YYYY년 M월 D일" 형식인 경우 그대로 사용
            dateString = safeT('htp.result.header.testDate', '여행일: {date}').replace('{date}', testDate);
            console.log('📅 이미 포맷된 여행일 사용:', testDate);
        } else {
            // Date 객체나 다른 형식인 경우 변환
            const examDate = new Date(testDate);
            if (isNaN(examDate.getTime())) {
                // 유효하지 않은 날짜인 경우 현재 날짜 사용
                const today = new Date();
                dateString = safeT('htp.result.header.testDate', '여행일: {date}').replace('{date}', `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`);
                console.log('📅 유효하지 않은 testDate, 현재 날짜 사용:', testDate);
            } else {
                dateString = safeT('htp.result.header.testDate', '여행일: {date}').replace('{date}', `${examDate.getFullYear()}년 ${examDate.getMonth() + 1}월 ${examDate.getDate()}일`);
                console.log('📅 Date 객체로 변환된 여행일 사용:', examDate);
            }
        }
    } else {
        const today = new Date();
        dateString = safeT('htp.result.header.testDate', '여행일: {date}').replace('{date}', `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`);
        console.log('📅 testDate가 없어 현재 날짜 사용');
    }

    const resultHeaderTitle = safeT('htp.result.header.studentName', '{name}님의 마음그림여행 결과').replace('{name}', studentName);
    const reanalyzeButton = safeT('htp.result.header.reanalyzeButton', '🔄 재분석하기');

    let html = `
        <div class="htp-student-result-new">
            <div class="htp-result-header-new">
                <div class="htp-title-icon">🎨</div>
                <div class="header-content">
                    <h2 style="color: rgba(255, 255, 255, 1.0) !important; font-size: 1.5rem; line-height: 1.3;">${resultHeaderTitle}</h2>
                    <p class="result-date" style="color: rgba(255, 255, 255, 1.0) !important;">${dateString}</p>
                </div>
                <div class="htp-reanalyze-container">
                    <button id="htp-reanalyze-btn" class="reanalyze-btn" title="${reanalyzeButton}">
                        <span>${reanalyzeButton}</span>
                    </button>
                </div>
            </div>

            <div class="comprehensive-analysis-section-new">
                <h3 class="section-title-new">
                    <span class="title-icon">${safeT('htp.result.sections.comprehensiveAnalysis.icon', '📋')}</span>
                    ${safeT('htp.result.sections.comprehensiveAnalysis.title', '종합 분석')}
                </h3>
                <div class="analysis-content-new">
                    ${getComprehensiveAnalysis(analysisResult, studentName)}
                </div>
            </div>

            <div class="gallery-section-new">
                <h3 class="section-title-new">
                    <span class="title-icon">🖼️</span>
                    ${safeT('htp.result.sections.gallery.title', '그림 여행에서 발견한 내 마음')}
                </h3>
                <div class="gallery-grid-new">
                    <div class="gallery-item-new">
                        <div class="gallery-label">🏠 ${safeT('htp.navigation.house', '집')}</div>
                        <img src="${HtpState.drawings.house}" alt="${safeT('htp.navigation.house', '집')} 그림" class="gallery-image-new" data-image-type="house">
                    </div>
                    <div class="gallery-item-new">
                        <div class="gallery-label">🌳 ${safeT('htp.navigation.tree', '나무')}</div>
                        <img src="${HtpState.drawings.tree}" alt="${safeT('htp.navigation.tree', '나무')} 그림" class="gallery-image-new" data-image-type="tree">
                    </div>
                    <div class="gallery-item-new">
                        <div class="gallery-label">👤 ${safeT('htp.navigation.person', '사람')}</div>
                        <img src="${HtpState.drawings.person}" alt="${safeT('htp.navigation.person', '사람')} 그림" class="gallery-image-new" data-image-type="person">
                    </div>
                </div>
            </div>

            <div class="mind-findings-section-new">
                <h3 class="section-title-new">
                    <span class="title-icon">🔍</span>
                    ${safeT('htp.result.sections.mindFindings.title', '그림에서 발견한 내 마음')}
                </h3>

                <div class="findings-container-new positive-findings">
                    <h4 class="findings-title positive">
                        <span class="findings-icon">${safeT('htp.result.sections.positiveFindings.icon', '💎')}</span>
                        ${safeT('htp.result.sections.positiveFindings.title', '긍정적인 마음특성')}
                    </h4>
                    <div class="findings-grid-new">
    `;

    const positiveFindings = getPositiveFindings(analysisResult);
    positiveFindings.forEach((finding, index) => {
        const icons = ['💝', '🌟', '🎈', '🌸'];
        const icon = icons[index % icons.length];
        html += `
            <div class="finding-card-new positive">
                <div class="finding-icon">${icon}</div>
                <div class="finding-text">${finding}</div>
            </div>
        `;
    });

    html += `
                    </div>
                </div>

                <div class="findings-container-new challenging-findings">
                    <h4 class="findings-title challenging">
                        <span class="findings-icon">${safeT('htp.result.sections.challengingFindings.icon', '🌱')}</span>
                        ${safeT('htp.result.sections.challengingFindings.title', '성장할 수 있는 부분')}
                    </h4>
                    <div class="findings-grid-new">
    `;

    const challengingFindings = getChallengingFindings(analysisResult);
    challengingFindings.forEach((finding, index) => {
        const icons = ['🌿', '💪', '🎯', '⚡'];
        const icon = icons[index % icons.length];
        html += `
            <div class="finding-card-new challenging">
                <div class="finding-icon">${icon}</div>
                <div class="finding-text">${finding}</div>
            </div>
        `;
    });

    html += `
                    </div>
                </div>
            </div>

            <div class="recommendations-section-new">
                <h3 class="section-title-new">
                    <span class="title-icon">${safeT('htp.result.sections.recommendations.icon', '🎯')}</span>
                    ${safeT('htp.result.sections.recommendations.title', '마음성장 실천하기')}
                </h3>
                <div class="recommendation-cards-new">
    `;

    const recommendations = getRecommendations(analysisResult);
    recommendations.forEach((rec, index) => {
        html += `
            <div class="recommendation-card-new">
                <div class="rec-number-new">${index + 1}</div>
                <div class="rec-content-new">
                    <p>${rec}</p>
                </div>
            </div>
        `;
    });

    html += `
                </div>
            </div>



           <div class="captain-message-section-new">
               <h3 class="section-title-new">
                   <span class="title-icon">${safeT('htp.result.sections.captainMessage.icon', '💌')}</span>
                   ${safeT('htp.result.sections.captainMessage.title', '마음탐험대 대장의 메시지')}
               </h3>
               <div class="captain-letter-new">
                   <div class="letter-header-new">
                       <div class="letter-to">${safeT('htp.result.sections.captainMessage.to', '{name}님에게').replace('{name}', studentName)}</div>
                       <div class="letter-from">${safeT('htp.result.sections.captainMessage.from', '응원의 마음을 담아')}</div>
                   </div>
                   <div class="letter-content-new">
                       ${getCaptainMessage(analysisResult, studentName)}
                   </div>
                   <div class="letter-signature-new">
                       <div class="signature-text">${safeT('htp.result.sections.captainMessage.signature', '언제나 {name}님을 응원합니다 🌈').replace('{name}', studentName)}</div>
                   </div>
               </div>
           </div>

           <!-- 🆕 성찰일기 작성 섹션 -->
           <div class="reflection-section" id="htp-reflection-section" style="background: #f8fafe; padding: 25px; border-radius: 15px; margin: 30px 0; border: 1px solid #e6f2ff;">
               <div class="htp-diary-header">
                   <h3 style="text-align: center; margin: 0 0 15px 0; color: #4a5568; font-size: 1.4rem; font-weight: 700;">📝 마음그림여행 소감 일기</h3>
                   <p class="reflection-subtitle" style="color: #6c757d; font-size: 0.9rem; margin-bottom: 25px; line-height: 1.5; text-align: center;">${safeT('htp.result.sections.reflection.subtitle', '그림을 그리고 분석 결과를 보며 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요')}</p>
               </div>
               <div class="reflection-questions" style="background: #ffffff; border-radius: 15px; padding: 20px; border: 1px solid #e2e8f0;">
                   <div class="reflection-question-group" style="margin-bottom: 20px;">
                       <label class="reflection-question" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                           <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                           그림 분석 결과 중 가장 놀라웠던 부분은?
                       </label>
                       <textarea id="htp-reflection-surprised" 
                                 class="reflection-textarea" 
                                 placeholder="예: 내가 그린 집에서 따뜻한 마음이 보인다는 게 신기했어요" 
                                 rows="4"
                                 style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568; margin-bottom: 15px;"></textarea>
                   </div>
                   
                   <div class="reflection-question-group" style="margin-bottom: 20px;">
                       <label class="reflection-question" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                           <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                           마음그림여행을 통해서 새롭게 알게 된 나의 모습은 어떤 모습인가요?
                       </label>
                       <textarea id="htp-reflection-discovery" 
                                 class="reflection-textarea" 
                                 placeholder="예: 평소에 몰랐는데 나는 꼼꼼하고 섬세한 사람이라는 걸 알았어요" 
                                 rows="4"
                                 style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568; margin-bottom: 15px;"></textarea>
                   </div>
                   
                   <div class="reflection-question-group">
                       <label class="reflection-question" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                           <span style="color: #f6ad55; font-size: 1rem; margin-right: 8px;">👑</span>
                           앞으로 더 키우고 싶은 나의 모습은?
                       </label>
                       <textarea id="htp-reflection-strengths" 
                                 class="reflection-textarea" 
                                 placeholder="예: 창의적으로 생각하는 능력을 더 키우고 싶어요" 
                                 rows="4"
                                 style="width: 100%; padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; resize: vertical; min-height: 100px; background: #f7fafc; color: #4a5568;"></textarea>
                   </div>
               </div>
               <!-- 성찰일기 액션 버튼들 -->
               <div class="reflection-actions" style="margin-top: 20px; text-align: center;">
                   <button id="save-htp-reflection" class="btn" style="background: #6c757d; border: none; padding: 12px 25px; border-radius: 25px; color: white; font-weight: 500;">${safeT('htp.result.sections.reflection.saveButton', '← 저장하고 학생 대시보드로 돌아가기')}</button>
               </div>
           </div>

           <!-- 검사 결과 안내 문구 -->
           <div class="test-disclaimer" style="background: #f8f9fa; padding: 20px; border-radius: 15px; border: 1px solid #dee2e6; margin: 30px 0;">
               <div class="disclaimer-header">
                   <div style="display: flex; align-items: center; margin-bottom: 15px;">
                       <h4 style="margin: 0; color: #495057; font-size: 1rem; font-weight: 600;">${safeT('htp.result.sections.disclaimer.header', '💡 이 결과는 AI가 도와준 참고자료예요!')}</h4>
                   </div>
               </div>
               <div class="disclaimer-content">
                   <ul style="margin: 0; padding-left: 20px; color: #6c757d; font-size: 0.9rem; line-height: 1.8;">
                       <li>${safeT('htp.result.sections.disclaimer.content.0', '이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다')}</li>
                       <li>${safeT('htp.result.sections.disclaimer.content.1', '정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요')}</li>
                       <li>${safeT('htp.result.sections.disclaimer.content.2', '궁금한 점이 있으면 언제든 담임 선생님께 물어보세요')}</li>
                   </ul>
               </div>
           </div>
        </div>
    `;

    resultContent.innerHTML = html;
    
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (resultContent) {
        resultContent.scrollTop = 0;
    }
    
    // 🆕 헤더 텍스트 색상 즉시 강제 적용
    const resultDate = document.querySelector('.result-date');
    const headerTitle = document.querySelector('.header-content h2');
    
    if (resultDate) {
        resultDate.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
        console.log('HTP 여행일 텍스트 색상 즉시 적용');
    }
    
    if (headerTitle) {
        headerTitle.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
        console.log('HTP 헤더 제목 텍스트 색상 즉시 적용');
    }
    
    // 🔧 버튼과 상호작용을 동시에 설정
    setupHtpResultButtons();
    
    // 🔧 성찰일기 처리를 포함한 상호작용 설정
    await setupStudentResultInteractions();
    
    // 🆕 성찰일기 실시간 피드백 설정
    setTimeout(() => {
        setupHtpReflectionFeedback();
        
        // 🆕 최종 색상 확인 및 보정
        const resultDate = document.querySelector('.result-date');
        const headerTitle = document.querySelector('.header-content h2');
        
        if (resultDate) {
            resultDate.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
        }
        
        if (headerTitle) {
            headerTitle.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
        }
        
        console.log('HTP 결과지 렌더링 및 색상 적용 완료');
    }, 100);
}

function getPositiveFindings(analysisResult) {
    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.positiveFindings 
        && Array.isArray(analysisResult.comprehensive.positiveFindings) 
        && analysisResult.comprehensive.positiveFindings.length > 0) {
        return analysisResult.comprehensive.positiveFindings.slice(0, 4);
    } else if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.strengths
        && Array.isArray(analysisResult.comprehensive.strengths)
        && analysisResult.comprehensive.strengths.length > 0) {
        return analysisResult.comprehensive.strengths.slice(0, 4);
    } else {
        const defaultFindings = safeT('htp.result.defaultAnalysis.positiveFindings', null);
        if (defaultFindings && Array.isArray(defaultFindings)) {
            return defaultFindings.slice(0, 4);
        }
        return [
            "차분하고 신중하게 생각한 후 행동하는 능력이 뛰어나요",
            "한 번 시작한 일은 끝까지 해내려는 끈기와 집중력이 있어요",
            "다른 사람의 감정을 세심하게 관찰하고 배려할 줄 알아요",
            "혼자만의 시간을 소중히 여기고 깊이 있는 관계를 선호해요"
        ];
    }
}

function getChallengingFindings(analysisResult) {
    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.challengingFindings 
        && Array.isArray(analysisResult.comprehensive.challengingFindings) 
        && analysisResult.comprehensive.challengingFindings.length > 0) {
        return analysisResult.comprehensive.challengingFindings.slice(0, 4);
    } else if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.developmentAreas
        && Array.isArray(analysisResult.comprehensive.developmentAreas)
        && analysisResult.comprehensive.developmentAreas.length > 0) {
        const areas = analysisResult.comprehensive.developmentAreas;
        const expanded = [...areas];

        const defaultChallenging = safeT('htp.result.defaultAnalysis.challengingFindings', null);
        const additionalAreas = defaultChallenging && Array.isArray(defaultChallenging) ? defaultChallenging : [
            "새로운 환경에 적응하는데 시간이 필요해요",
            "자신의 의견을 표현하는 것을 조금 어려워해요",
            "완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요",
            "처음 보는 사람들과 친해지는데 시간이 걸려요"
        ];

        while (expanded.length < 4) {
            for (let area of additionalAreas) {
                if (!expanded.includes(area) && expanded.length < 4) {
                    expanded.push(area);
                }
            }
        }

        return expanded.slice(0, 4);
    } else {
        const defaultChallenging = safeT('htp.result.defaultAnalysis.challengingFindings', null);
        if (defaultChallenging && Array.isArray(defaultChallenging)) {
            return defaultChallenging.slice(0, 4);
        }
        return [
            "처음 만나는 사람들과 대화하는 것을 조금 어려워해요",
            "실수하는 것을 너무 걱정해서 새로운 도전을 망설일 때가 있어요",
            "자신의 의견을 표현하는 것을 조금 어려워해요",
            "완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요"
        ];
    }
}

function getRecommendations(analysisResult) {
    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.recommendations 
        && Array.isArray(analysisResult.comprehensive.recommendations) 
        && analysisResult.comprehensive.recommendations.length > 0) {
        return analysisResult.comprehensive.recommendations;
    } else {
        const defaultRecommendations = safeT('htp.result.defaultAnalysis.recommendations', null);
        if (defaultRecommendations && Array.isArray(defaultRecommendations)) {
            return defaultRecommendations;
        }
        return [
            "매일 가족에게 오늘 느낀 감정을 한 가지씩 말해보세요",
            "일주일에 한 번은 새로운 취미활동이나 놀이를 시도해보세요",
            "친구에게 먼저 말을 걸어보는 연습을 해보세요"
        ];
    }
}

function getComprehensiveAnalysis(analysisResult, studentName) {
    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    let overallState = '';

    if (analysisResult && analysisResult.comprehensive) {
        overallState = analysisResult.comprehensive.overallMindState || 
                      analysisResult.comprehensive.analysis || '';
    }

    if (!overallState || overallState.trim() === '') {
        const defaultOverallState = safeT('htp.result.defaultAnalysis.overallMindState', null);
        if (defaultOverallState) {
            overallState = defaultOverallState;
        } else {
            overallState = `${studentName}님은 전반적으로 안정된 정서적 발달을 보이며, 집중력과 신중함이 두드러지는 특성을 나타냅니다. 개인적 성향이 강하면서도 타인에 대한 배려심을 가지고 있어 균형잡힌 성격 발달을 보여줍니다.`;
        }
    }

    overallState = overallState
    .replace(/네가/g, `${studentName}님이`)
    .replace(/너는/g, `${studentName}님은`)
    .replace(/너의/g, `${studentName}님의`);

    const explanation = `
        <div class="analysis-explanation">
            <p class="main-analysis">${overallState}</p>
        </div>
    `;

    return explanation;
}

function getCaptainMessage(analysisResult, studentName) {
    // 번역 함수 설정
    let t = null;
    if (typeof window.t === 'function') {
        t = window.t;
    } else if (window.I18n && typeof window.I18n.t === 'function') {
        t = window.I18n.t;
    }

    const safeT = (key, fallback) => {
        if (t) {
            const translated = t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        return fallback;
    };

    if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.encouragementLetter) {
        let message = analysisResult.comprehensive.encouragementLetter;

        message = message.replace(/탐험대님께[,:]?\s*/gi, '');
        message = message.replace(/마음\s*심리\s*분석가\s*드림[,.]?\s*/gi, '');
        message = message.replace(/마음탐험대\s*대장\s*올림[,.]?\s*/gi, '');
        message = message.replace(/-\s*마음탐험대\s*대장\s*-/gi, '');
        message = message.replace(/^<p>\s*안녕하세요[,.]?\s*탐험대님[,!]?\s*/gi, '<p>');
        message = message.replace(/^안녕하세요[,.]?\s*탐험대님[,!]?\s*/gi, '');

        return message;
    }

    const defaultEncouragement = safeT('htp.result.defaultAnalysis.encouragementLetter', null);
    if (defaultEncouragement) {
        return `<p>${defaultEncouragement.replace('{name}', studentName)}</p>`;
    }

    return `
        <p>오늘 마음그림여행을 함께 떠나면서 ${studentName}님의 특별한 마음을 발견할 수 있었어요. 
        ${studentName}님이 그린 세 개의 그림에는 정말 많은 이야기가 담겨 있었답니다.</p>

        <p>특히 ${studentName}님의 차분하고 신중한 모습, 그리고 다른 사람을 배려하는 따뜻한 마음이 
        정말 인상적이었어요. 이런 것들은 ${studentName}님만이 가진 소중한 보물 같은 마음이에요.</p>

        <p>물론 때로는 새로운 일에 도전하는 것이 어렵게 느껴질 수도 있고, 
        완벽하게 하려는 마음 때문에 힘들 때도 있을 거예요. 
        하지만 그런 것들도 ${studentName}님이 더욱 멋진 사람으로 성장하기 위한 과정이랍니다.</p>

        <p>앞으로도 ${studentName}님만의 특별한 장점들을 소중히 여기면서, 
        조금씩 새로운 것에 도전해보는 용기도 키워나가길 바라요. 
        실수해도 괜찮고, 천천히 해도 괜찮아요. 중요한 건 ${studentName}님만의 속도로 성장해나가는 거니까요.</p>

        <p>언제든 힘들거나 궁금한 것이 있으면 주변의 가족, 선생님, 친구들에게 이야기해보세요. 
        ${studentName}님 주변에는 ${studentName}님을 사랑하고 응원하는 사람들이 많이 있답니다.</p>

        <p>오늘의 마음그림여행이 ${studentName}님에게 자신을 더 잘 알아가는 특별한 시간이 되었길 바라요. 
        ${studentName}님의 밝은 미래를 진심으로 응원할게요!</p>
    `;
}

async function saveHtpResult(testData, analysisResult) {
  if (!AppState.currentUser) {
      console.error('사용자 정보가 없습니다.');
      return;
  }

  try {
      // ⚠️ 새로운 검사 저장 전에 해당 학생의 기존 HTP AI 분석 보고서만 안전하게 삭제
      const studentInfo = {
          school: AppState.currentUser.school,
          grade: AppState.currentUser.grade,
          class: AppState.currentUser.class,
          number: AppState.currentUser.number,
          name: AppState.currentUser.name
      };
      
      // 기존 HTP 검사 찾기 (Firestore에서 직접 조회)
      if (typeof window.deleteSingleStudentTestReport === 'function') {
          try {
              console.log(`🔍 ${studentInfo.name} 학생의 기존 HTP 검사 Firestore에서 조회 중...`);
              
              // Firestore에서 해당 학생의 기존 HTP 검사들 조회
              const htpTestsRef = collection(window.db, "htp_tests");
              const q = query(htpTestsRef, 
                  where("studentInfo.number", "==", studentInfo.number),
                  where("studentInfo.school", "==", studentInfo.school),
                  where("studentInfo.grade", "==", studentInfo.grade),
                  where("studentInfo.class", "==", studentInfo.class)
              );
              
              const querySnapshot = await getDocs(q);
              const existingHtpTests = [];
              querySnapshot.forEach((doc) => {
                  existingHtpTests.push({
                      id: doc.id,
                      ...doc.data()
                  });
              });
              
              console.log(`🔍 ${studentInfo.name} 학생의 기존 HTP 검사 ${existingHtpTests.length}개 발견`);
              
              if (existingHtpTests.length === 0) {
                  console.log(`ℹ️ 기존 HTP 검사가 없습니다. 삭제할 것이 없음.`);
              } else {
                  // 현재 분기의 기존 HTP AI 분석 보고서 모두 삭제 (UI 업데이트를 위해)
                  console.log(`🗑️ 모든 기존 HTP AI 분석 보고서 삭제 시작 (총 ${existingHtpTests.length}개)`);
                  
                  for (const existingTest of existingHtpTests) {
                      console.log(`🗑️ 기존 HTP AI 분석 보고서 삭제 시작: ${existingTest.id} (날짜: ${existingTest.date || existingTest.completedAt})`);
                      const deleteResult = await window.deleteSingleStudentTestReport(existingTest.id, 'htp', studentInfo);
                      console.log(`🗑️ 삭제 결과: ${deleteResult}`);
                  }
                  
                  console.log(`✅ 모든 기존 HTP AI 분석 보고서 삭제 완료`);
              }
              
              // 종합분석 보고서도 삭제 (새로운 검사에 맞춰 재생성을 위해)
              if (typeof window.deleteSingleStudentComprehensiveReport === 'function') {
                  console.log(`🗑️ ${studentInfo.name} 학생의 종합분석 보고서 삭제 시작`);
                  await window.deleteSingleStudentComprehensiveReport(studentInfo);
              }
              
              console.log(`✅ ${studentInfo.name} 학생의 기존 AI 분석 보고서 삭제 완료 (학생 검사 기록은 보존됨)`);
          } catch (deleteError) {
              console.warn('⚠️ 기존 보고서 삭제 중 오류 (검사 저장은 계속됨):', deleteError);
          }
      }

      const htpTestsRef = collection(window.db, "htp_tests");
      const currentDate = getCurrentDate();
      const currentDateTime = new Date().toISOString();

      const docRef = await addDoc(htpTestsRef, {
          studentId: AppState.currentUser.id,
          studentInfo: {
              school: AppState.currentUser.school,
              grade: AppState.currentUser.grade,
              class: AppState.currentUser.class,
              number: AppState.currentUser.number,
              name: AppState.currentUser.name
          },
          date: currentDate, // YYYY-MM-DD 형식 날짜
          timestamp: currentDateTime, // ISO 형식 날짜/시간
          createdAt: currentDateTime, // 추가 호환성
          completedAt: currentDateTime, // 완료 시간
          drawings: {
              house: testData.drawings.house,
              tree: testData.drawings.tree,
              person: testData.drawings.person
          },
          answers: testData.answers,
          questionsAndAnswers: testData.answers,
          analysis: analysisResult
      });

      AppState.currentTestId = docRef.id;
      return docRef.id;
  } catch (error) {
      console.error('HTP 결과 저장 오류:', error);
      alert('결과 저장 중 오류가 발생했습니다.');
      return null;
  }
}

async function displayHtpResults(analysisResult, testDate = null) {
    console.log('📄 HTP 결과 표시 시작');
    
    const resultContent = document.getElementById('htp-result');
    if (!resultContent) {
        console.error('❌ 결과 표시 영역을 찾을 수 없음');
        return;
    }

    // 🔧 결과 데이터 로드 단계
    if (AppState.currentTestId) {
        console.log('💾 저장된 결과 데이터 로드 중...');
        await loadHtpResultFromDB(AppState.currentTestId);
    }

    // 🔧 그림 데이터 검증
    if (!HtpState.drawings || !HtpState.drawings.house || !HtpState.drawings.tree || !HtpState.drawings.person) {
        console.error('❌ 그림 데이터를 찾을 수 없습니다.');
        alert('그림 데이터를 불러올 수 없습니다.');
        return;
    }

    console.log('✅ 그림 데이터 검증 완료');

    const studentName = AppState.currentUser?.name || '학생';
    const studentInfo = AppState.currentUser ? 
        `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번` : '';

    if (!analysisResult && HtpState.analysisResult) {
        analysisResult = HtpState.analysisResult;
    }

    console.log('🎨 결과지 렌더링 시작...');
    
    // 🔧 결과 표시 함수 호출
    await displayStudentResults(analysisResult, studentName, studentInfo, testDate);
    
    // 🔧 렌더링 완료 대기 (DOM 업데이트 완료까지) - 지연 시간 단축
    await new Promise(resolve => {
        setTimeout(() => {
            console.log('✅ HTP 결과 표시 완료');
            resolve();
        }, 100); // 0.1초로 단축하여 빠른 표시
    });
}

async function setupStudentResultInteractions() {
    window.openImageModal = function(imageSrc) {
        // 기존 이미지 모달이 있으면 먼저 제거
        const existingModals = document.querySelectorAll('.image-modal');
        existingModals.forEach(modal => modal.remove());
        
        const modal = document.createElement('div');
        modal.className = 'image-modal';
        
        // 현재 스크롤 위치 계산 후 모달을 페이지 상단에 배치하고 스크롤 이동
        const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        console.log('이미지 모달 표시 - 페이지 상단 배치 후 스크롤 이동');
        
        // position: absolute로 페이지 상단에 모달 배치
        modal.style.cssText = `
            position: absolute !important;
            top: 0px !important;
            left: 0px !important;
            width: ${viewportWidth}px !important;
            height: ${viewportHeight}px !important;
            background: rgba(0,0,0,0.8) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            z-index: 10000 !important;
            cursor: pointer !important;
            padding: 20px !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            border: none !important;
            outline: none !important;
        `;
        
        modal.innerHTML = `
            <img src="${imageSrc}" class="modal-image" alt="그림 확대보기" style="
                max-width: 90% !important;
                max-height: 90% !important;
                object-fit: contain !important;
                border-radius: 8px !important;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5) !important;
            ">
            <div class="modal-close" onclick="closeImageModal(this)" style="
                position: absolute !important;
                top: 20px !important;
                right: 20px !important;
                color: white !important;
                font-size: 28px !important;
                font-weight: bold !important;
                cursor: pointer !important;
                background: rgba(0, 0, 0, 0.5) !important;
                border-radius: 50% !important;
                width: 40px !important;
                height: 40px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                line-height: 1 !important;
                z-index: 10001 !important;
            ">&times;</div>
        `;

        document.body.appendChild(modal);
        
        // 모달이 DOM에 추가된 후 페이지 상단으로 부드럽게 스크롤
        setTimeout(() => {
            window.scrollTo({
                top: 0,
                left: 0,
                behavior: 'smooth'
            });
            console.log('이미지 모달을 위해 페이지를 상단으로 스크롤 이동 완료');
        }, 100);

        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeImageModal(e.target);
            }
        });
    };

    window.closeImageModal = function(element) {
        // X 버튼이 클릭된 경우, 가장 가까운 .image-modal 요소를 찾아서 제거
        let modalToRemove;
        
        if (element && element.classList && element.classList.contains('modal-close')) {
            // X 버튼에서 호출된 경우, 부모 모달 요소 찾기
            modalToRemove = element.closest('.image-modal');
        } else if (element && element.classList && element.classList.contains('image-modal')) {
            // 모달 배경을 클릭한 경우
            modalToRemove = element;
        } else {
            // 기타 경우: 모든 이미지 모달 제거
            const allModals = document.querySelectorAll('.image-modal');
            allModals.forEach(modal => modal.remove());
            return;
        }
        
        if (modalToRemove) {
            modalToRemove.remove();
            console.log('이미지 모달 닫기 완료');
        }
    };

    // 갤러리 이미지 클릭 이벤트 리스너 (중복 방지)
    setTimeout(() => {
        // 기존 이벤트 리스너가 있는 이미지들의 클릭 이벤트 제거
        const galleryImages = document.querySelectorAll('.gallery-image-new');
        galleryImages.forEach(img => {
            // 새로운 클론 요소로 교체하여 기존 이벤트 리스너 제거
            const newImg = img.cloneNode(true);
            img.parentNode.replaceChild(newImg, img);
            
            // 새 이벤트 리스너 추가
            newImg.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('갤러리 이미지 클릭:', this.src);
                window.openImageModal(this.src);
            });
        });
    }, 100);

    // 재분석 버튼 이벤트 리스너
    setTimeout(() => {
        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
        if (reanalyzeBtn) {
            reanalyzeBtn.addEventListener('click', async function(e) {
                // 이벤트 전파 차단 및 기본 동작 방지
                e.preventDefault();
                e.stopPropagation();
                
                // 현재 스크롤 위치 저장
                const currentScrollY = window.scrollY;
                
        // 🆕 재분석 전 현재 표시된 여행일 저장
        const currentDisplayedDate = document.querySelector('.result-date')?.textContent?.replace('여행일: ', '') || '';
        console.log('📅 재분석 전 표시된 여행일 저장:', currentDisplayedDate);
                
                if (await window.showConfirm(t('htp.confirmReanalysis', '🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.'))) {
                    try {
                        console.log('🔄 HTP 재분석 시작');
                        
                        // 🆕 재분석 중 표시를 위한 작은 로딩 인디케이터 생성
                        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
                        const originalBtnText = reanalyzeBtn.innerHTML;
                        reanalyzeBtn.innerHTML = '<span>🔄 재분석 중...</span>';
                        reanalyzeBtn.disabled = true;
                        reanalyzeBtn.style.opacity = '0.7';

                        // 기존 분석 결과 초기화
                        const oldAnalysisResult = HtpState.analysisResult;
                        HtpState.analysisResult = null;
                        console.log('🗑️ 기존 분석 결과 초기화 완료');

                        const testData = {
                            drawings: HtpState.drawings,
                            answers: HtpState.answers
                        };
                        console.log('📋 재분석용 테스트 데이터 준비:', testData);

                        const newAnalysisResult = await generateHtpAnalysis(testData);
                        console.log('✨ 새로운 분석 결과 생성 완료:', newAnalysisResult);
                        HtpState.analysisResult = newAnalysisResult;

                        await updateHtpResult(newAnalysisResult);

                        // 🆕 재분석 시 이전에 표시된 여행일 그대로 사용
                        let currentTestDate = currentDisplayedDate;
                        
                        // 표시된 날짜가 없거나 유효하지 않은 경우에만 현재 날짜 사용
                        if (!currentTestDate || currentTestDate.includes('NaN') || currentTestDate.trim() === '') {
                            const today = new Date();
                            currentTestDate = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
                            console.log('📅 표시된 여행일이 유효하지 않아 현재 날짜 사용:', currentTestDate);
                        } else {
                            console.log('📅 재분석 전 표시된 여행일 그대로 사용:', currentTestDate);
                        }

                        const studentName = AppState.currentUser?.name || '학생';
                        const studentInfo = AppState.currentUser ? 
                            `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번` : '';

                        console.log('📊 displayStudentResults 호출 전 데이터 확인:', {
                            studentName,
                            studentInfo,
                            currentTestDate,
                            currentTestDateType: typeof currentTestDate
                        });
                        
                        await displayStudentResults(newAnalysisResult, studentName, studentInfo, currentTestDate);
                        console.log('📊 재분석 결과 화면 표시 완료');

                        // 🆕 재분석 후 소감일기 리셋
                        resetHtpReflectionForReanalysis();
                        
                        // 🆕 재분석 후 성찰일기 실시간 피드백 재설정
                        setTimeout(() => {
                            setupHtpReflectionFeedback();
                            console.log('🎨 재분석 후 성찰일기 실시간 피드백 재설정 완료');
                        }, 100);

                        // 🆕 재분석 후 즉시 헤더 텍스트 색상 강제 적용
                        const resultDate = document.querySelector('.result-date');
                        const headerTitle = document.querySelector('.header-content h2');
                        
                        if (resultDate) {
                            resultDate.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
                            console.log('재분석 후 HTP 여행일 텍스트 색상 즉시 적용');
                        }
                        
                        if (headerTitle) {
                            headerTitle.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
                            console.log('재분석 후 HTP 헤더 제목 텍스트 색상 즉시 적용');
                        }

                        // 🆕 스크롤 위치 복원 (약간의 지연 후)
                        setTimeout(() => {
                            window.scrollTo({
                                top: currentScrollY,
                                behavior: 'smooth'
                            });
                            console.log('재분석 후 스크롤 위치 복원:', currentScrollY);
                        }, 100);

                        // 🆕 재분석 버튼 상태 복원
                        setTimeout(() => {
                            const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
                            if (reanalyzeBtn) {
                                reanalyzeBtn.innerHTML = originalBtnText;
                                reanalyzeBtn.disabled = false;
                                reanalyzeBtn.style.opacity = '1';
                            }
                        }, 200);

                        setTimeout(() => {
                            console.log('✅ HTP 재분석 전체 과정 완료');
                            alert(t('htp.alerts.reanalysisComplete', '🎉 재분석이 완료되었습니다!\n\n새로운 분석 결과로 업데이트되었어요.\n\n소감일기를 새로 작성해주세요.'));
                        }, 500);

                    } catch (error) {
                        console.error('HTP 재분석 오류:', error);
                        
                        // 🆕 오류 시에도 재분석 버튼 상태 복원
                        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
                        if (reanalyzeBtn) {
                            reanalyzeBtn.innerHTML = originalBtnText;
                            reanalyzeBtn.disabled = false;
                            reanalyzeBtn.style.opacity = '1';
                        }
                        
                        alert(t('htp.alerts.reanalysisError', '재분석 중 오류가 발생했습니다.\n\n다시 시도해주세요.'));
                    } finally {
        hideLoading();
    }
}
            });
        }
    }, 200);

    // 🆕 성찰일기 이벤트 리스너 추가 (즉시 처리)
    await setupHtpReflectionInteractions();
}

// 🆕 HTP 성찰일기 이벤트 설정 함수
async function setupHtpReflectionInteractions() {
    // 상황 판단: 교사가 조회하는지 학생이 조회하는지 확인
    const urlParams = new URLSearchParams(window.location.search);
    const testIdFromUrl = urlParams.get('testId');
    
    // 🔧 수정: 더 엄격한 교사 모드 판단 (SCT 모듈과 동일)
    const isRealTeacher = AppState.currentUser?.userType === 'teacher' || 
                         AppState.currentUser?.isTeacher === true ||
                         AppState.isTeacher === true;
    
    const isTeacherDashboardActive = AppState.currentScreen === 'teacher-dashboard';
    
    // 확실한 교사 모드에서만 읽기 전용 처리
    const isTeacherViewing = isRealTeacher && isTeacherDashboardActive && AppState.currentScreen === 'teacher-dashboard';
    
    console.log('🔍 HTP 성찰일기 상황 판단:', {
        testIdFromUrl,
        previousScreen: AppState.previousScreen,
        userType: AppState.currentUser?.userType,
        isRealTeacher,
        isTeacherDashboardActive,
        isTeacherViewing
    });

    // 확실한 교사 모드에서만 읽기 전용으로 처리
    if (isTeacherViewing) {
        console.log('👨‍🏫 확실한 교사 조회 - 성찰일기 읽기 전용');
        const reflectionSection = document.getElementById('htp-reflection-section');
        if (reflectionSection) {
            reflectionSection.style.display = 'none';
        }
        
        // 기존 성찰일기가 있다면 별도 섹션으로 읽기 전용 표시
        let testId = testIdFromUrl || AppState.currentTestId;
        if (testId) {
            await showExistingReflectionReadOnly(testId);
        }
        
        return; // 더 이상 진행하지 않음
    } else {
        // 학생 조회 시: 성찰일기 섹션 표시 (수정 가능)
        console.log('👨‍🎓 학생 조회 - 성찰일기 수정 가능');
        const reflectionSection = document.getElementById('htp-reflection-section');
        if (reflectionSection) {
            reflectionSection.style.display = 'block';
        }
    }

    // 🆕 기존 결과 조회인 경우 성찰일기 로드 (URL 파라미터와 AppState 모두 확인)
    let testId = AppState.currentTestId;
    
    // URL 파라미터에서 testId 확인 (검사기록 보기인 경우)
    if (!testId) {
        testId = testIdFromUrl;
    }
    
    if (testId) {
        console.log('HTP 성찰일기 로드 시작:', testId);
        // 🆕 성찰일기 로드 완료까지 대기
        await loadHtpReflection(testId);
        console.log('HTP 성찰일기 로드 완료:', testId);
    }

    // 성찰일기 저장 버튼
    const saveHtpReflectionBtn = document.getElementById('save-htp-reflection');
    if (saveHtpReflectionBtn) {
        saveHtpReflectionBtn.addEventListener('click', function(e) {
            // 🆕 이벤트 전파 차단
            e.preventDefault();
            e.stopPropagation();
            
            // 원래 저장 함수 호출
            saveHtpReflection();
        });
    }


}

// 🆕 HTP 성찰일기 실시간 피드백 시스템
function setupHtpReflectionFeedback() {
    console.log('🎨 HTP 성찰일기 실시간 피드백 설정 시작');
    
    const reflectionTextareas = document.querySelectorAll('#htp-reflection-section .reflection-textarea');
    if (reflectionTextareas.length === 0) {
        console.log('⚠️ HTP 성찰일기 텍스트 영역을 찾을 수 없음');
        return;
    }
    
    // 각 텍스트 영역에 실시간 피드백 이벤트 추가
    reflectionTextareas.forEach(textarea => {
        // input 이벤트로 실시간 검증
        textarea.addEventListener('input', function() {
            updateHtpReflectionFieldStatus(this);
        });
        
        // blur 이벤트로 포커스 아웃 시에도 검증
        textarea.addEventListener('blur', function() {
            updateHtpReflectionFieldStatus(this);
        });
        
        // 초기 상태 설정 (기존에 내용이 있는 경우)
        updateHtpReflectionFieldStatus(textarea);
    });
    
    console.log('✅ HTP 성찰일기 실시간 피드백 설정 완료');
}

// 🆕 HTP 성찰일기 개별 필드 상태 업데이트
function updateHtpReflectionFieldStatus(textarea) {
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
    updateHtpReflectionCompletionStatus();
}

// 🆕 재분석 시 HTP 성찰일기 리셋 함수
function resetHtpReflectionForReanalysis() {
    console.log('🔄 재분석으로 인한 HTP 성찰일기 리셋 시작');
    
    // 성찰일기 텍스트 영역들 초기화
    const surprisedField = document.getElementById('htp-reflection-surprised');
    const discoveryField = document.getElementById('htp-reflection-discovery');
    const strengthsField = document.getElementById('htp-reflection-strengths');
    
    if (surprisedField) {
        surprisedField.value = '';
        surprisedField.classList.remove('reflection-completed', 'reflection-incomplete');
        surprisedField.dataset.original = '';
        console.log('📝 "놀라웠던 부분" 필드 리셋 완료');
    }
    
    if (discoveryField) {
        discoveryField.value = '';
        discoveryField.classList.remove('reflection-completed', 'reflection-incomplete');
        discoveryField.dataset.original = '';
        console.log('📝 "새롭게 알게 된 모습" 필드 리셋 완료');
    }
    
    if (strengthsField) {
        strengthsField.value = '';
        strengthsField.classList.remove('reflection-completed', 'reflection-incomplete');
        strengthsField.dataset.original = '';
        console.log('📝 "키우고 싶은 모습" 필드 리셋 완료');
    }
    
    // 저장 버튼 텍스트 초기화
    const saveBtn = document.getElementById('save-htp-reflection');
    if (saveBtn) {
        saveBtn.textContent = '← 저장하고 학생 대시보드로 돌아가기';
        console.log('💾 저장 버튼 텍스트 초기화 완료');
    }
    
    // 성찰일기 섹션 표시 (혹시 숨겨져 있을 경우)
    const reflectionSection = document.getElementById('htp-reflection-section');
    if (reflectionSection) {
        reflectionSection.style.display = 'block';
        console.log('📋 성찰일기 섹션 표시 확인');
    }
    
    console.log('✅ HTP 성찰일기 리셋 완료 - 새로운 분석 결과에 맞게 다시 작성 가능');
}

// 🆕 HTP 성찰일기 전체 완성도 확인
function updateHtpReflectionCompletionStatus() {
    const reflectionTextareas = document.querySelectorAll('#htp-reflection-section .reflection-textarea');
    let completedCount = 0;
    
    reflectionTextareas.forEach(textarea => {
        const content = textarea.value.trim();
        if (content.length >= 5) {
            completedCount++;
        }
    });
    
    const isAllCompleted = completedCount === reflectionTextareas.length;
    
    // 이전 상태와 비교하여 변경된 경우에만 로그 출력
    if (window.htpLastCompletionStatus === undefined || 
        window.htpLastCompletionStatus.completed !== completedCount || 
        window.htpLastCompletionStatus.total !== reflectionTextareas.length) {
        
        // 돌아가기 버튼들의 상태 업데이트 (필요시)
        updateHtpReturnButtonsState(isAllCompleted);
        
        console.log(`📊 HTP 성찰일기 완성도: ${completedCount}/${reflectionTextareas.length}`);
        
        // 현재 상태 저장
        window.htpLastCompletionStatus = {
            completed: completedCount,
            total: reflectionTextareas.length,
            isAllCompleted: isAllCompleted
        };
    }
}

// 🆕 HTP 돌아가기 버튼들 상태 업데이트
function updateHtpReturnButtonsState(isAllCompleted) {
    // 이전 버튼 상태와 비교하여 변경된 경우에만 로그 출력
    if (window.htpLastButtonState === undefined || window.htpLastButtonState !== isAllCompleted) {
        // 현재는 버튼 비활성화 기능이 없으므로 로그만 출력
        // 필요하면 나중에 버튼 활성화/비활성화 기능 추가 가능
        console.log(`🔄 HTP 돌아가기 버튼 상태 업데이트: ${isAllCompleted ? '활성화' : '대기'}`);
        
        // 현재 버튼 상태 저장
        window.htpLastButtonState = isAllCompleted;
    }
}

// 🆕 HTP 미완성 필드 강조표시 함수
function highlightHtpIncompleteFields(isEmpty) {
    console.log('🔴 HTP 미완성 필드 강조표시 시작');
    
    // 모든 필드에서 기존 강조 클래스 제거
    const allTextareas = document.querySelectorAll('.reflection-textarea');
    allTextareas.forEach(textarea => {
        textarea.classList.remove('reflection-incomplete');
    });
    
    // 미완성 필드들에 빨간색 테두리 적용
    if (isEmpty.surprised) {
        const surprisedField = document.getElementById('htp-reflection-surprised');
        if (surprisedField) {
            surprisedField.classList.add('reflection-incomplete');
            console.log('🔴 "놀라웠던 부분" 필드 강조표시');
        }
    }
    
    if (isEmpty.discovery) {
        const discoveryField = document.getElementById('htp-reflection-discovery');
        if (discoveryField) {
            discoveryField.classList.add('reflection-incomplete');
            console.log('🔴 "새롭게 알게 된 모습" 필드 강조표시');
        }
    }
    
    if (isEmpty.strengths) {
        const strengthsField = document.getElementById('htp-reflection-strengths');
        if (strengthsField) {
            strengthsField.classList.add('reflection-incomplete');
            console.log('🔴 "키우고 싶은 모습" 필드 강조표시');
        }
    }
    
    console.log('✅ HTP 미완성 필드 강조표시 완료');
}

// 🆕 HTP 성찰일기 저장 함수
async function saveHtpReflection() {
    try {
        // 현재 테스트 ID 확인
        const testId = AppState.currentTestId;
        if (!testId) {
            alert('검사 결과를 먼저 저장해주세요.');
            return;
        }

        // 성찰일기 내용 수집
        const reflectionData = {
            surprised: document.getElementById('htp-reflection-surprised')?.value.trim() || '',
            discovery: document.getElementById('htp-reflection-discovery')?.value.trim() || '',
            strengths: document.getElementById('htp-reflection-strengths')?.value.trim() || '',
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

        // 현재 언어 확인
        const currentLang4 = window.I18n?.currentLanguage || 'ko';
        
        // 직접 번역 데이터에서 필드명 가져오기
        const getFieldName4 = (field) => {
            try {
                const translations = window.TranslationData || {};
                const langData = translations[currentLang4] || translations['ko'];
                
                if (langData?.htp?.reflection?.fieldNames?.[field]) {
                    return langData.htp.reflection.fieldNames[field];
                }
                
                // 폴백
                const fieldNames = {
                    'surprised': '그림 분석 결과 중 가장 놀라웠던 부분',
                    'discovery': '새롭게 알게 된 나의 모습', 
                    'strengths': '앞으로 더 키우고 싶은 나의 모습'
                };
                return fieldNames[field] || field;
            } catch (error) {
                console.error('필드명 번역 오류:', error);
                return field;
            }
        };

        // 작성되지 않은 필드 확인
        const emptyFields = [];
        if (isEmpty.surprised) emptyFields.push(getFieldName4('surprised'));
        if (isEmpty.discovery) emptyFields.push(getFieldName4('discovery'));
        if (isEmpty.strengths) emptyFields.push(getFieldName4('strengths'));

        if (emptyFields.length > 0) {
            // 🆕 미완성 필드를 빨간색으로 강조표시
            highlightHtpIncompleteFields(isEmpty);
            
            // 번역 함수 가져오기
            let t = null;
            if (typeof window.t === 'function') {
                t = window.t;
            } else if (window.I18n && typeof window.I18n.t === 'function') {
                t = window.I18n.t;
            }
            
            const alertMessage = `${t ? t('htp.reflection.incompleteSaveAlert') : '📝 성찰일기를 모두 작성해야 저장됩니다!'}\n\n${t ? t('htp.reflection.requiredItems') : '작성이 필요한 항목:'}\n• ${emptyFields.join('\n• ')}\n\n${t ? t('htp.reflection.minCharacters') : '각 항목마다 최소 5자 이상 작성해주세요.'}`;
            showHtpAlert(alertMessage);
            
            // 첫 번째 빈 필드로 포커스 이동
            const firstEmptyField = isEmpty.surprised ? 'htp-reflection-surprised' :
                                   isEmpty.discovery ? 'htp-reflection-discovery' :
                                   'htp-reflection-strengths';
            
            const fieldElement = document.getElementById(firstEmptyField);
            if (fieldElement) {
                fieldElement.focus();
                fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        showLoading(t('htp.loading.savingReflection'));

        // Firestore에서 해당 테스트 문서 업데이트
        const testRef = doc(window.db, "htp_tests", testId);
        await updateDoc(testRef, {
            reflection: reflectionData,
            reflectionSavedAt: new Date().toISOString()
        });

        hideLoading();
        alert('✨ 성찰일기가 성공적으로 저장되었어요!\n선생님께서 확인하실 수 있습니다.');
        
        // 성찰일기 섹션 숨기기
        hideHtpReflectionSection();

    } catch (error) {
        hideLoading();
        console.error('성찰일기 저장 오류:', error);
        alert('성찰일기 저장 중 오류가 발생했어요. 다시 시도해주세요.');
    }
}

// 🆕 기존 HTP 성찰일기 로드 함수
async function loadHtpReflection(testId) {
    try {
        const testRef = doc(window.db, "htp_tests", testId);
        const testDoc = await getDoc(testRef);
        
        if (testDoc.exists() && testDoc.data().reflection) {
            const reflection = testDoc.data().reflection;
            
            // 성찰일기 내용 채우기 및 원본 데이터 저장
            const surprisedField = document.getElementById('htp-reflection-surprised');
            const discoveryField = document.getElementById('htp-reflection-discovery');
            const strengthsField = document.getElementById('htp-reflection-strengths');
            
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
            const saveBtn = document.getElementById('save-htp-reflection');
            if (saveBtn && (reflection.surprised || reflection.discovery || reflection.strengths)) {
                saveBtn.textContent = '💾 성찰일기 수정하기';
            }
        } else {
            // 성찰일기가 없는 경우 빈 문자열로 원본 데이터 설정
            const surprisedField = document.getElementById('htp-reflection-surprised');
            const discoveryField = document.getElementById('htp-reflection-discovery');
            const strengthsField = document.getElementById('htp-reflection-strengths');
            
            if (surprisedField) surprisedField.dataset.original = '';
            if (discoveryField) discoveryField.dataset.original = '';
            if (strengthsField) strengthsField.dataset.original = '';
        }
    } catch (error) {
        console.error('성찰일기 로드 오류:', error);
    }
}

// 🆕 HTP 성찰일기 섹션 숨기기 함수
function hideHtpReflectionSection() {
    const reflectionSection = document.querySelector('.reflection-section');
    if (reflectionSection) {
        reflectionSection.style.display = 'none';
    }
}

// 🆕 검사 기록 조회 시 기존 성찰일기를 읽기 전용으로 표시
async function showExistingReflectionReadOnly(testId) {
    try {
        const testRef = doc(window.db, "htp_tests", testId);
        const testDoc = await getDoc(testRef);
        
        if (testDoc.exists() && testDoc.data().reflection) {
            const reflection = testDoc.data().reflection;
            
            // 성찰일기 내용이 있는 경우만 표시
            const hasContent = reflection.surprised || reflection.discovery || reflection.strengths;
            
            if (hasContent) {
                console.log('📖 기존 성찰일기 발견 - 읽기 전용으로 표시');
                
                // 결과 화면에 성찰일기 읽기 전용 섹션 추가
                const resultContainer = document.getElementById('htp-result');
                if (resultContainer) {
                    const readOnlyReflectionHTML = `
                        <div class="readonly-reflection-section" style="background: #f0f4ff; padding: 25px; margin: 30px 0; border-radius: 20px; border: 2px solid #e6efff;">
                            <div class="htp-diary-header">
                                <h3 style="text-align: center; margin: 0 0 15px 0; color: #4a5568; font-size: 1.4rem; font-weight: 700;">📝 마음그림여행 소감 일기</h3>
                                <p class="reflection-subtitle" style="color: #6c757d; font-size: 0.9rem; margin-bottom: 25px; line-height: 1.5; text-align: center;">이전에 작성한 마음그림여행 소감입니다</p>
                            </div>
                            <div class="readonly-reflection-content" style="background: #ffffff; border-radius: 15px; padding: 20px; border: 1px solid #e2e8f0;">
                                ${reflection.surprised ? `
                                    <div class="readonly-reflection-item" style="margin-bottom: 20px;">
                                        <div class="reflection-label" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                                            <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                                            그림 분석 결과 중 가장 놀라웠던 부분은?
                                        </div>
                                        <div class="reflection-text" style="padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; background: #f7fafc; color: #4a5568; line-height: 1.6;">${reflection.surprised}</div>
                                    </div>
                                ` : ''}
                                ${reflection.discovery ? `
                                    <div class="readonly-reflection-item" style="margin-bottom: 20px;">
                                        <div class="reflection-label" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                                            <span style="color: #e53e3e; font-size: 1rem; margin-right: 8px;">🤍</span>
                                            마음그림여행을 통해서 새롭게 알게 된 나의 모습은 어떤 모습인가요?
                                        </div>
                                        <div class="reflection-text" style="padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; background: #f7fafc; color: #4a5568; line-height: 1.6;">${reflection.discovery}</div>
                                    </div>
                                ` : ''}
                                ${reflection.strengths ? `
                                    <div class="readonly-reflection-item" style="margin-bottom: 0;">
                                        <div class="reflection-label" style="display: flex; align-items: center; margin-bottom: 10px; color: #2d3748; font-weight: 500; font-size: 0.95rem;">
                                            <span style="color: #f6ad55; font-size: 1rem; margin-right: 8px;">👑</span>
                                            앞으로 더 키우고 싶은 나의 모습은?
                                        </div>
                                        <div class="reflection-text" style="padding: 15px; border: 2px solid #bee3f8; border-radius: 12px; background: #f7fafc; color: #4a5568; line-height: 1.6;">${reflection.strengths}</div>
                                    </div>
                                ` : ''}
                            </div>
                        </div>

                    `;
                    
                    // 기존 disclaimer 앞에 삽입
                    const disclaimer = resultContainer.querySelector('.test-disclaimer');
                    if (disclaimer) {
                        disclaimer.insertAdjacentHTML('beforebegin', readOnlyReflectionHTML);
                    } else {
                        resultContainer.insertAdjacentHTML('beforeend', readOnlyReflectionHTML);
                    }
                }
            } else {
                console.log('📝 성찰일기가 작성되지 않았거나 비어있음');
            }
        } else {
            console.log('📝 성찰일기 데이터 없음');
        }
    } catch (error) {
        console.error('성찰일기 읽기 전용 표시 오류:', error);
    }
}

// 🆕 교사용 HTP 성찰일기 읽기 전용으로 변경 함수
async function makeHtpReflectionReadOnlyForTeacher(testId) {
    try {
        const testRef = doc(window.db, "htp_tests", testId);
        const testDoc = await getDoc(testRef);
        
        if (testDoc.exists() && testDoc.data().reflection) {
            const reflection = testDoc.data().reflection;
            const studentInfo = testDoc.data().studentInfo;
            
            // 성찰일기 내용 채우기
            const surprisedField = document.getElementById('htp-reflection-surprised');
            const discoveryField = document.getElementById('htp-reflection-discovery');
            const strengthsField = document.getElementById('htp-reflection-strengths');
            
            if (surprisedField) {
                surprisedField.value = reflection.surprised || '';
                surprisedField.disabled = true;
            }
            if (discoveryField) {
                discoveryField.value = reflection.discovery || '';
                discoveryField.disabled = true;
            }
            if (strengthsField) {
                strengthsField.value = reflection.strengths || '';
                strengthsField.disabled = true;
            }
            
            // 헤더와 버튼 교사용으로 변경
            const reflectionHeader = document.querySelector('.reflection-header h3');
            if (reflectionHeader) {
                reflectionHeader.textContent = `📝 ${studentInfo.name} 학생의 성찰일기`;
            }
            
            const reflectionSubtitle = document.querySelector('.reflection-subtitle');
            if (reflectionSubtitle) {
                const createdAt = new Date(reflection.createdAt).toLocaleDateString('ko-KR');
                reflectionSubtitle.textContent = `작성일: ${createdAt}`;
            }
            
            // 버튼 영역 숨기기
            const reflectionActions = document.querySelector('.reflection-actions');
            if (reflectionActions) {
                reflectionActions.style.display = 'none';
            }
            
            // 성찰일기가 없는 경우 메시지 표시
        } else {
            const reflectionSection = document.querySelector('.reflection-section');
            if (reflectionSection) {
                reflectionSection.innerHTML = `
                    <div class="reflection-header">
                        <h3>📝 학생 성찰일기</h3>
                        <p class="reflection-subtitle">아직 성찰일기가 작성되지 않았습니다.</p>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('교사용 HTP 성찰일기 로드 오류:', error);
    }
}

// ================================================================
// 12.5. 강제 번역 함수
// ================================================================

/**
 * HTP 화면의 모든 요소에 강제로 번역을 적용하는 함수
 */
function forceTranslateHtpScreen() {
    console.log('🔧 HTP 화면 강제 번역 시작');
    
    // 번역 시스템이 준비되지 않았으면 대기 후 재시도
    if (!window.I18n || !window.I18n.translations || !window.I18n.currentLanguage) {
        console.log('⏳ 번역 시스템 대기 중... 200ms 후 재시도');
        setTimeout(forceTranslateHtpScreen, 200);
        return;
    }
    
    const currentLanguage = window.I18n.currentLanguage;
    console.log(`🌐 현재 언어: ${currentLanguage}`);
    
    // 🔧 한국어일 때도 data-i18n 속성의 기본 텍스트 적용 필요
    console.log(`🌐 언어별 번역 처리 시작: ${currentLanguage}`);
    
    try {
        // HTP 소개 화면 번역 처리
        const htpIntroScreen = document.getElementById('htp-intro');
        if (htpIntroScreen && !htpIntroScreen.classList.contains('hidden')) {
            console.log('🏠 HTP 소개 화면 번역 처리');
            
            // 전체 소개 화면에 번역 적용
            if (window.I18n.translateElement) {
                window.I18n.translateElement(htpIntroScreen);
                console.log('✅ HTP 소개 화면 전체 번역 적용 완료');
            }
        }
        
        // 1. 제목 번역
        const titleEl = document.getElementById('htp-drawing-title');
        if (titleEl) {
            const titleKey = titleEl.getAttribute('data-i18n');
            if (titleKey) {
                const translatedTitle = window.I18n.t(titleKey);
                if (translatedTitle && translatedTitle !== titleKey) {
                    const timeEstimate = window.I18n.t('htp.drawing.timeEstimate');
                    titleEl.innerHTML = `${translatedTitle} <span class="time-estimate-inline">${timeEstimate}</span>`;
                    console.log(`✅ 제목 번역: ${titleKey} → ${translatedTitle}`);
                }
            }
        }
        
        // 2. 도구 레이블 번역 (한국어 명시적 처리)
        const thicknessLabel = document.querySelector('label[data-i18n="htp.drawing.tools.thickness"]');
        if (thicknessLabel) {
            if (currentLanguage === 'ko') {
                // 한국어일 때는 기본 텍스트 사용
                thicknessLabel.textContent = '굵기:';
            } else {
                // 다른 언어일 때는 번역 적용
                const translatedLabel = window.I18n.t('htp.drawing.tools.thickness');
                if (translatedLabel && translatedLabel !== 'htp.drawing.tools.thickness') {
                    thicknessLabel.textContent = translatedLabel;
                }
            }
            console.log(`✅ 도구 레이블 적용 (${currentLanguage}): ${thicknessLabel.textContent}`);
        }
        
        // 3. 버튼들 번역 (도구 버튼은 title만 번역)
        const buttonsToTranslate = [
            { id: 'draw-option', key: 'htp.drawing.drawOption', type: 'text' },
            { id: 'upload-option', key: 'htp.drawing.uploadOption', type: 'text' },
            { id: 'pen-tool', key: 'htp.drawing.penTool', type: 'title' },
            { id: 'eraser-tool', key: 'htp.drawing.eraserTool', type: 'title' },
            { id: 'clear-canvas', key: 'htp.drawing.clearCanvas', type: 'title' },
            { id: 'submit-drawing', key: 'htp.drawing.navigation.complete', type: 'text' },
            { id: 'htp-drawing-back-btn', key: 'htp.drawing.navigation.backToDashboard', type: 'text' }
        ];
        
        buttonsToTranslate.forEach(({ id, key, type }) => {
            const element = document.getElementById(id);
            if (element) {
                const translated = window.I18n.t(key);
                if (translated && translated !== key) {
                    if (type === 'title') {
                        element.title = translated;
                        console.log(`✅ 버튼 title 번역: ${id} → ${translated}`);
                    } else {
                        element.textContent = translated;
                        console.log(`✅ 버튼 텍스트 번역: ${id} → ${translated}`);
                    }
                }
            }
        });
        
        // 4. 진행률 텍스트 번역
        const progressLabel = document.querySelector('.htp-progress-label');
        if (progressLabel) {
            const translated = window.I18n.t('htp.drawing.progress.label');
            if (translated && translated !== 'htp.drawing.progress.label') {
                progressLabel.textContent = translated;
                console.log(`✅ 진행률 레이블 번역: ${translated}`);
            }
        }
        
        // 5. 업로드 영역 명시적 처리 (한국어 포함)
        const uploadArea = document.getElementById('upload-area');
        if (uploadArea && !uploadArea.classList.contains('hidden')) {
            // 드래그 텍스트 처리
            const dragText = uploadArea.querySelector('[data-i18n="htp.drawing.upload.dragText"]');
            if (dragText) {
                if (currentLanguage === 'ko') {
                    // 한국어일 때는 기본 텍스트 사용
                    dragText.textContent = '🖼️ 그림 파일을 여기에 드래그하거나';
                } else {
                    // 다른 언어일 때는 번역 적용
                    const translated = window.I18n.t('htp.drawing.upload.dragText');
                    if (translated && translated !== 'htp.drawing.upload.dragText') {
                        dragText.textContent = translated;
                    }
                }
                console.log(`✅ 드래그 텍스트 적용 (${currentLanguage}): ${dragText.textContent}`);
            }
            
            // 파일 선택 버튼 처리
            const fileSelectBtn = uploadArea.querySelector('[data-i18n="htp.drawing.upload.selectFile"]');
            if (fileSelectBtn) {
                if (currentLanguage === 'ko') {
                    // 한국어일 때는 기본 텍스트 사용
                    fileSelectBtn.textContent = '📁 파일 선택';
                } else {
                    // 다른 언어일 때는 번역 적용
                    const translated = window.I18n.t('htp.drawing.upload.selectFile');
                    if (translated && translated !== 'htp.drawing.upload.selectFile') {
                        fileSelectBtn.textContent = translated;
                    }
                }
                

                
                console.log(`✅ 파일 선택 버튼 적용 (${currentLanguage}): ${fileSelectBtn.textContent}`);
            }
        }

        // 6. 전체 화면에 번역 적용 (선택적 적용)
        const htpDrawingScreen = document.getElementById('htp-drawing');
        if (htpDrawingScreen && !htpDrawingScreen.classList.contains('hidden')) {
            // 캔버스와 도구 영역을 제외하고 번역 적용
            const elementsToTranslate = htpDrawingScreen.querySelectorAll('[data-i18n]:not(#upload-area [data-i18n]):not(#upload-area):not(.drawing-tools [data-i18n]):not(.drawing-canvas)');
            elementsToTranslate.forEach(element => {
                if (window.I18n.translateElement && !element.closest('.drawing-tools') && !element.closest('#upload-area')) {
                    window.I18n.translateElement(element);
                }
            });
            console.log('✅ 전체 화면 번역 적용 완료 (캔버스 및 도구 영역 제외)');
        }

        // 7. 질문 화면 번역 적용
        const htpQuestionsScreen = document.getElementById('htp-questions');
        if (htpQuestionsScreen && !htpQuestionsScreen.classList.contains('hidden')) {
            window.I18n.translateElement(htpQuestionsScreen);
            console.log('✅ HTP 질문 화면 번역 적용 완료');
        }

        // 8. 완료 화면 번역 적용
        const htpCompleteScreen = document.getElementById('htp-complete');
        if (htpCompleteScreen && !htpCompleteScreen.classList.contains('hidden')) {
            window.I18n.translateElement(htpCompleteScreen);
            console.log('✅ HTP 완료 화면 번역 적용 완료');
        }
        
        // 이전 단계 버튼 텍스트 업데이트
        if (typeof updatePreviousStepButton === 'function') {
            updatePreviousStepButton();
            console.log('✅ 이전 단계 버튼 번역 완료');
        }
        
        console.log('🎉 HTP 화면 강제 번역 완료');
        
    } catch (error) {
        console.error('❌ HTP 강제 번역 중 오류:', error);
    }
}

// ================================================================
// 13. 유틸리티 함수
// ================================================================

function showHtpStep(step) {
    const steps = ['intro', 'drawing', 'questions', 'complete', 'result'];
    steps.forEach(s => {
        const stepEl = document.getElementById(`htp-${s}`);
        if (stepEl) {
            stepEl.classList.add('hidden');
        }
    });

    const targetStep = document.getElementById(`htp-${step}`);
    if (targetStep) {
        targetStep.classList.remove('hidden');
        
        if (step === 'questions') {
            // 질문 화면으로 전환 시 진행바 업데이트
            // displayHtpQuestions에서 이미 업데이트되므로 추가로 확실히 처리
            setTimeout(() => {
                if (HtpState.currentDrawingType) {
                    updateHtpProgress('questions', HtpState.currentDrawingType, true);
                    updateExplorerProgress(HtpState.currentDrawingType, true);
                }
            }, 50);
        }
        
        if (step === 'result' && HtpState.analysisResult) {
            const resultContent = document.getElementById('htp-result');
            // 🆕 결과가 이미 표시되어 있으면 중복 호출하지 않음
            if (resultContent && resultContent.innerHTML.trim() === '') {
                console.log('HTP 결과 콘텐츠가 비어있음 - displayHtpResults 호출');
                displayHtpResults(HtpState.analysisResult);
            } else {
                console.log('HTP 결과 콘텐츠가 이미 존재 - displayHtpResults 호출 생략');
            }
        }
    }

    updateStepHistory(step);
    
    // 화면 전환 후 번역 강제 적용
    setTimeout(() => {
        updatePreviousStepButton();
        
        // 번역 강제 적용 (한국어가 아닌 경우에만)
        if (window.I18n && window.I18n.currentLanguage !== 'ko' && window.I18n.translateElement) {
            const currentStepElement = document.getElementById(`htp-${step}`);
            if (currentStepElement && !currentStepElement.classList.contains('hidden')) {
                console.log(`🌐 HTP ${step} 화면 번역 강제 적용`);
                window.I18n.translateElement(currentStepElement);
            }
            
            // 강제 번역 함수도 호출
            if (typeof forceTranslateHtpScreen === 'function') {
                forceTranslateHtpScreen();
            }
        } else {
            console.log(`한국어이므로 HTP ${step} 화면 번역 건너뜀`);
        }
    }, 150);

    HtpState.currentStep = step;
}

async function goBackFromHtp() {
    console.log('🏠 goBackFromHtp 함수 실행');
    console.log('📍 현재 URL:', window.location.href);
    console.log('📍 현재 HtpState.currentStep:', HtpState.currentStep);
    
    // 🆕 현재 사용자 타입 확인 (교사 vs 학생) - 다중 체크 방식
    const teacherDashboard = document.getElementById('teacher-dashboard');
    const isTeacherDashboardActive = teacherDashboard && !teacherDashboard.classList.contains('hidden');
    
    const isTeacher = AppState.isTeacher || 
                     (AppState.currentUser && AppState.currentUser.userType === 'teacher') ||
                     (window.TeacherDashboard && window.TeacherDashboard.isLoggedIn) ||
                     AppState.previousScreen === 'teacher-dashboard' ||
                     isTeacherDashboardActive;
    
    console.log('👤 사용자 타입 확인:', {
        isTeacher: isTeacher,
        AppState_isTeacher: AppState.isTeacher,
        userType: AppState.currentUser?.userType,
        TeacherDashboard_isLoggedIn: window.TeacherDashboard?.isLoggedIn,
        previousScreen: AppState.previousScreen,
        isTeacherDashboardActive: isTeacherDashboardActive
    });
    
    // 🆕 URL에 testId가 있으면 검사기록 보기 상황이므로 확인 메시지 없이 바로 이동
    const urlParams = new URLSearchParams(window.location.search);
    const testIdFromUrl = urlParams.get('testId');
    
    if (testIdFromUrl && testIdFromUrl.trim() !== '') {
        console.log('✅ 검사기록 보기 상황 - 확인 메시지 없이 대시보드로 이동');
        
        AppState.currentTestId = null;

        // 🆕 교사인 경우 교사 대시보드로, 학생인 경우 학생 화면으로 이동
        if (isTeacher) {
            console.log('🎓 교사 사용자 - 교사 대시보드로 이동');
            showScreen('teacher-dashboard');
            
            // 학생 관리 탭 활성화
            setTimeout(() => {
                const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                if (studentManagementTab) {
                    studentManagementTab.click();
                    console.log('🎓 교사 - 학생 관리 탭 활성화');
                }
            }, 100);
        } else if (AppState.previousScreen === 'student-profile') {
            console.log('👨‍🎓 학생 사용자 - 학생 프로필로 이동');
            showScreen('student-profile');
            setTimeout(() => {
                const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                if (testHistoryTab) {
                    testHistoryTab.click();
                }
            }, 100);
        } else {
            console.log('👨‍🎓 학생 사용자 - 학생 대시보드로 이동');
            
            // 🔧 최적화: 대시보드로 직접 전환 (깜빡임 방지)
            window.isScreenTransitioning = true;
            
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

            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-dashboard';
            window.scrollTo({ top: 0, behavior: 'auto' });
            document.body.classList.add('student-dashboard-active');
            
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        }
        return;
    }
    
    // URL에 testId가 없는 경우에만 기존 로직 적용
    console.log('⚠️ 일반 상황 - 기존 로직 적용');
    
    if (HtpState.currentStep !== 'intro' && 
        HtpState.currentStep !== 'complete' && 
        HtpState.currentStep !== 'result') {

        if (!(await window.showConfirm(t('htp.confirmExitInProgress')))) {
            return;
        }
    }

    if (HtpState.currentStep === 'result') {
        AppState.currentTestId = null;

        // 🆕 교사인 경우 교사 대시보드로, 학생인 경우 학생 화면으로 이동
        if (isTeacher) {
            console.log('🎓 교사 사용자 - 교사 대시보드로 이동 (result 상태)');
            showScreen('teacher-dashboard');
            
            // 학생 관리 탭 활성화
            setTimeout(() => {
                const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                if (studentManagementTab) {
                    studentManagementTab.click();
                    console.log('🎓 교사 - 학생 관리 탭 활성화 (result 상태)');
                }
            }, 100);
        } else if (AppState.previousScreen === 'student-profile') {
            console.log('👨‍🎓 학생 사용자 - 학생 프로필로 이동 (result 상태)');
            showScreen('student-profile');

            setTimeout(() => {
                const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                if (testHistoryTab) {
                    testHistoryTab.click();
                }
            }, 100);
        } else {
            console.log('👨‍🎓 학생 사용자 - 학생 대시보드로 이동 (result 상태)');
            
            // 🔧 최적화: 대시보드로 직접 전환 (깜빡임 방지)
            window.isScreenTransitioning = true;
            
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

            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-dashboard';
            window.scrollTo({ top: 0, behavior: 'auto' });
            document.body.classList.add('student-dashboard-active');
            
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        }
    } else {
        // 🆕 교사인 경우 교사 대시보드로, 학생인 경우 학생 화면으로 이동
        if (isTeacher) {
            console.log('🎓 교사 사용자 - 교사 대시보드로 이동 (기타 상태)');
            showScreen('teacher-dashboard');
            
            // 학생 관리 탭 활성화
            setTimeout(() => {
                const studentManagementTab = document.querySelector('.tab-btn[data-tab="student-management"]');
                if (studentManagementTab) {
                    studentManagementTab.click();
                    console.log('🎓 교사 - 학생 관리 탭 활성화 (기타 상태)');
                }
            }, 100);
        } else if (AppState.previousScreen === 'student-profile') {
            console.log('👨‍🎓 학생 사용자 - 학생 프로필로 이동 (기타 상태)');
            showScreen('student-profile');
            setTimeout(() => {
                const profileTabButtons = document.querySelectorAll('#student-profile .tab-btn');
                if (profileTabButtons.length > 0) {
                    profileTabButtons.forEach(btn => {
                        if (btn.dataset.tab === 'test-history') {
                            btn.click();
                        }
                    });
                }
            }, 100);
        } else {
            console.log('👨‍🎓 학생 사용자 - 학생 대시보드로 이동 (기타 상태)');
            
            // 🔧 최적화: 대시보드로 직접 전환 (깜빡임 방지)
            window.isScreenTransitioning = true;
            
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

            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-dashboard';
            window.scrollTo({ top: 0, behavior: 'auto' });
            document.body.classList.add('student-dashboard-active');
            
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        }
    }
}

// 🆕 HTP 대시보드로 돌아가기 버튼 설정 함수
/**
 * 🆕 상황별 HTP 결과지 버튼 설정
 */
function setupHtpResultButtons() {
    console.log('🎨 HTP 결과지 버튼 설정 시작');
    
    // 상황 판단
    const situation = determineCurrentHtpSituation();
    console.log('🔍 현재 HTP 상황:', situation);
    
    // 🔧 수정: 추가 안전장치 - 사용자 타입 직접 확인
    const isRealTeacher = AppState.currentUser?.userType === 'teacher' || 
                         AppState.currentUser?.isTeacher === true ||
                         AppState.isTeacher === true;
                         
    const isTeacherDashboardActive = AppState.currentScreen === 'teacher-dashboard';
    
    console.log('🔍 DEBUG - setupHtpResultButtons 추가 확인:', {
        'situation.type': situation.type,
        'isRealTeacher': isRealTeacher,
        'isTeacherDashboardActive': isTeacherDashboardActive,
        'AppState.currentScreen': AppState.currentScreen
    });
    
    // 기존 하단 버튼 영역 정리
    cleanupExistingHtpButtons();
    
    // 🔧 수정: 더 명확한 버튼 생성 로직
    if (situation.type === 'teacher_view' && isRealTeacher && isTeacherDashboardActive) {
        console.log('✅ 교사용 버튼 생성');
        createTeacherViewButton();
    } else if (situation.type === 'after_test_completion') {
        console.log('✅ 검사 완료용 버튼 생성');
        createTestCompletionButton();
    } else if (situation.type === 'viewing_history') {
        console.log('✅ 학생 검사기록용 버튼 생성');
        createStudentHistoryButton();
    } else {
        console.log('⚠️ 알 수 없는 상황 - 학생 검사기록용 버튼으로 기본 설정');
        createStudentHistoryButton();
    }
}

/**
 * 기존 HTP 버튼들 정리
 */
function cleanupExistingHtpButtons() {
    // module-footer는 HTML에서 제거되었으므로 관련 코드 불필요
    
    // 기존 결과 영역의 버튼들과 컨테이너들 정리
    const existingButtons = document.querySelectorAll('.htp-result-actions, .htp-action-buttons');
    existingButtons.forEach(btn => btn.remove());
    
    // 개별적으로 생성된 버튼들도 정리
    const individualButtons = document.querySelectorAll('#htp-back-to-dashboard-btn, #htp-complete-test-btn, #htp-back-to-teacher-btn');
    individualButtons.forEach(btn => btn.remove());
}

/**
 * 1. 검사 완료 후 상황 - "검사 완료하기" 버튼
 */
function createTestCompletionButton() {
    const resultContainer = document.getElementById('htp-result');
    if (!resultContainer) return;
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'htp-result-actions';
    buttonContainer.innerHTML = `
        <div class="completion-guide">
            <p><i class='bx bx-info-circle'></i> 성찰일기를 작성하고 검사를 완료해주세요.</p>
        </div>
        <div class="action-buttons">
            <button id="htp-complete-test-btn" class="btn btn-primary">
                <i class='bx bx-check-circle'></i> 검사 완료하기
            </button>
        </div>
        <style>
            .htp-result-actions {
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
    const completeBtn = document.getElementById('htp-complete-test-btn');
    if (completeBtn) {
        completeBtn.addEventListener('click', async function() {
            await handleTestCompletion();
        });
    }
    
    console.log('✅ HTP 검사 완료 버튼 생성 완료');
}

/**
 * 2. 학생 대시보드 검사기록 상황 - "학생 대시보드로 돌아가기" 버튼
 */
function createStudentHistoryButton() {
    const resultContainer = document.getElementById('htp-result');
    if (!resultContainer) return;
    
    // 🔧 수정: 성찰일기 섹션을 표시하되, 저장/건너뛰기 버튼은 숨김
    const reflectionSection = document.getElementById('htp-reflection-section');
    if (reflectionSection) {
        reflectionSection.style.display = 'block';
        console.log('✅ HTP 학생 검사기록 - 성찰일기 섹션 표시');
    }
    
    // 성찰일기 저장/건너뛰기 버튼들 숨기기
    hideHtpReflectionButtons();
    
    // 하늘색 컨테이너 없이 버튼만 생성
    const backBtn = document.createElement('button');
    backBtn.id = 'htp-back-to-dashboard-btn';
    backBtn.className = 'btn btn-secondary';
            backBtn.innerHTML = `<i class="bx bx-arrow-back"></i> ${typeof window.t === 'function' ? window.t('buttons.saveAndBackToDashboard') : '저장하고 학생 대시보드로 돌아가기'}`;
    
    backBtn.style.cssText = `
        margin-top: 20px;
        display: block;
        margin-left: auto;
        margin-right: auto;
    `;
    
    resultContainer.appendChild(backBtn);
    
    // 학생용: 학생 대시보드로 돌아가기
    backBtn.addEventListener('click', async function() {
        await handleStudentHistoryReturn();
    });
    
    console.log('✅ HTP 학생 대시보드 돌아가기 버튼 생성 완료');
}

/**
 * 🆕 HTP 성찰일기 섹션의 버튼들 숨기기
 */
function hideHtpReflectionButtons() {
    // 성찰일기 액션 버튼들 숨기기
    const reflectionActions = document.querySelector('.reflection-actions');
    if (reflectionActions) {
        reflectionActions.style.display = 'none';
    }
    
    // 개별 버튼들도 확인해서 숨기기
    const saveBtn = document.getElementById('save-htp-reflection');
    
    if (saveBtn) {
        saveBtn.style.display = 'none';
    }
    
    // HTP 성찰일기 전용 저장 버튼도 확인
    const htpSaveBtn = document.querySelector('.reflection-section button[onclick*="save"]');
    
    if (htpSaveBtn) {
        htpSaveBtn.style.display = 'none';
    }
    
    console.log('🚫 HTP 성찰일기 버튼들 숨김 처리 완료');
}

/**
 * 3. 교사 대시보드 상황 - "교사 대시보드로 돌아가기" 버튼
 */
function createTeacherViewButton() {
    const resultContainer = document.getElementById('htp-result');
    if (!resultContainer) return;
    
    // 🆕 성찰일기 섹션의 버튼들 숨기기 (교사용에서도)
    hideHtpReflectionButtons();
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'htp-result-actions';
    buttonContainer.innerHTML = `
        <div class="action-buttons">
            <button id="htp-back-to-teacher-btn" class="btn btn-secondary">
                <i class='bx bx-arrow-back'></i> 교사 대시보드로 돌아가기
            </button>
        </div>
        <style>
            .htp-result-actions {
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
    const backBtn = document.getElementById('htp-back-to-teacher-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            handleTeacherReturn();
        });
    }
    
    console.log('✅ HTP 교사 화면 돌아가기 버튼 생성 완료');
}

/**
 * 1. 검사 완료 처리
 */
async function handleTestCompletion() {
    console.log('🎨 HTP 검사 완료 처리 시작');
    
    // 🔧 수정: handleAfterTestCompletion과 동일한 엄격한 검증 사용
    // 성찰일기 작성 완전성 검사 - 더 엄격한 검증
    const reflectionData = {
        surprised: document.getElementById('htp-reflection-surprised')?.value || '',
        discovery: document.getElementById('htp-reflection-discovery')?.value || '',
        strengths: document.getElementById('htp-reflection-strengths')?.value || ''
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
        try {
            const translations = window.TranslationData || {};
            const langData = translations[currentLang] || translations['ko'];
            
            if (langData?.htp?.reflection?.fieldNames?.[field]) {
                return langData.htp.reflection.fieldNames[field];
            }
            
            // 폴백
            const fieldNames = {
                'surprised': '그림 분석 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            };
            return fieldNames[field] || field;
        } catch (error) {
            console.error('필드명 번역 오류:', error);
            return field;
        }
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightHtpIncompleteFields(isEmpty);
        
        // 🔧 성찰일기 미작성 시 작성 요청 - 절대 대시보드로 이동하지 않음
        // 하드코딩 번역으로 alert 메시지 생성 (완료 알림)
        const currentLang = window.I18n?.currentLanguage || 'ko';
        const alertTexts = {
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
        
        const texts = alertTexts[currentLang] || alertTexts['ko'];
        const alertMessage = `${texts.incompleteAlert}\n\n${texts.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${texts.minCharacters}`;
        alert(alertMessage);
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'htp-reflection-surprised' :
                               isEmpty.discovery ? 'htp-reflection-discovery' :
                               'htp-reflection-strengths';
        
        const fieldElement = document.getElementById(firstEmptyField);
        if (fieldElement) {
            fieldElement.focus();
            fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // 🔧 명시적으로 함수 종료하여 대시보드 이동 차단
        console.log('❌ 성찰일기 미완성으로 검사 완료 차단됨 (handleTestCompletion)');
        return; // 대시보드로 이동하지 않고 함수 종료
    }
    
    // 성찰일기 작성이 모두 완료된 경우에만 저장 후 대시보드로 이동
    try {
        console.log('성찰일기 저장 후 대시보드로 돌아가기');
        const saveResult = await saveHtpReflectionAuto();
        
        if (saveResult === true) {
            // 저장 성공 시 대시보드로 이동
            console.log('성찰일기 저장 성공, 대시보드로 이동');
            alert('🎉 마음 그림여행 검사가 완료되었습니다!');
            showScreen('student-dashboard');
        } else {
            // 저장 실패 시에도 작성이 완료되었으면 사용자에게 선택권 부여
            const forceReturn = await window.showConfirm(t('htp.reflection.saveFailure'));
            if (forceReturn) {
                console.log('사용자 선택에 의해 대시보드로 이동');
                showScreen('student-dashboard');
            }
        }
    } catch (error) {
        console.error('HTP 검사 완료 처리 오류:', error);
        // 예외 발생 시에도 사용자에게 선택권 부여
        const forceReturn = await window.showConfirm(t('htp.reflection.saveException'));
        if (forceReturn) {
            showScreen('student-dashboard');
        }
    }
}

/**
 * 2. 학생 대시보드 검사기록에서 돌아가기 처리
 */
async function handleStudentHistoryReturn() {
    console.log('👨‍🎓 HTP 학생 검사기록에서 돌아가기 처리');
    
    // 🆕 먼저 성찰일기 작성 완전성 검사
    const reflectionData = {
        surprised: document.getElementById('htp-reflection-surprised')?.value || '',
        discovery: document.getElementById('htp-reflection-discovery')?.value || '',
        strengths: document.getElementById('htp-reflection-strengths')?.value || ''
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
        try {
            const translations = window.TranslationData || {};
            const langData = translations[currentLang2] || translations['ko'];
            
            if (langData?.htp?.reflection?.fieldNames?.[field]) {
                return langData.htp.reflection.fieldNames[field];
            }
            
            // 폴백
            const fieldNames = {
                'surprised': '그림 분석 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            };
            return fieldNames[field] || field;
        } catch (error) {
            console.error('필드명 번역 오류:', error);
            return field;
        }
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName2('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName2('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName2('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightHtpIncompleteFields(isEmpty);
        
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
        alert(alertMessage2);
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'htp-reflection-surprised' :
                               isEmpty.discovery ? 'htp-reflection-discovery' :
                               'htp-reflection-strengths';
        
        const fieldElement = document.getElementById(firstEmptyField);
        if (fieldElement) {
            fieldElement.focus();
            fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // 🔧 명시적으로 함수 종료하여 대시보드 이동 차단
        console.log('❌ 성찰일기 미완성으로 돌아가기 차단됨 (handleStudentHistoryReturn)');
        return; // 대시보드로 이동하지 않고 함수 종료
    }
    
    // 🆕 성찰일기가 완성된 경우 자동 저장 시도
    try {
        console.log('📝 성찰일기 완성됨 - 자동 저장 시도');
        const saveResult = await saveHtpReflectionAuto();
        
        if (saveResult === false) {
            // 저장 실패 시 (이론적으로는 발생하지 않아야 함)
            console.log('⚠️ 예상치 못한 저장 실패');
            return;
        }
        
        console.log('✅ 성찰일기 자동 저장 완료');
    } catch (error) {
        console.error('성찰일기 자동 저장 오류:', error);
        alert('성찰일기 저장 중 오류가 발생했습니다.\n그래도 돌아가시겠어요?');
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
function handleTeacherReturn() {
    console.log('🎓 HTP 교사 화면으로 돌아가기 처리');
    
    // 교사 보기 플래그 정리
    AppState.isTeacherViewing = false;
    window.AppState.isTeacherViewing = false;
    
    // 🆕 교사용 모드 플래그 초기화
    window.isTeacherViewMode = false;
    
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
function setupHtpConfirmButton() {
    console.log('⚠️ setupHtpConfirmButton 호출됨 - 새로운 방식으로 처리');
    setTimeout(() => {
        setupHtpResultButtons();
    }, 100);
}

// 🆕 HTP 확인 처리 진행 중 플래그
let htpConfirmInProgress = false;

// 🆕 HTP 확인 버튼 처리 함수
async function handleHtpConfirm() {
    // 중복 실행 방지
    if (htpConfirmInProgress) {
        console.log('HTP 확인 처리가 이미 진행 중입니다.');
        return;
    }
    
    htpConfirmInProgress = true;
    console.log('🚀 HTP 확인 처리 시작');
    console.log('📍 현재 URL:', window.location.href);
    console.log('📍 현재 HtpState.currentStep:', HtpState.currentStep);
    
    try {
        // 🆕 URL에 testId가 있으면 무조건 기록보기로 처리 (최우선 체크)
        const urlParams = new URLSearchParams(window.location.search);
        const testIdFromUrl = urlParams.get('testId');
        
        console.log('🔍 URL 파라미터 분석:', {
            search: window.location.search,
            testId: testIdFromUrl,
            allParams: Object.fromEntries(urlParams.entries())
        });
        
        if (testIdFromUrl && testIdFromUrl.trim() !== '') {
            console.log('✅ URL testId 확인됨 - 기록보기 모드로 즉시 처리:', testIdFromUrl);
            
            // 성찰일기 변경사항 간단히 확인
            let hasChanges = false;
            try {
                const surprisedField = document.getElementById('htp-reflection-surprised');
                const discoveryField = document.getElementById('htp-reflection-discovery');
                const strengthsField = document.getElementById('htp-reflection-strengths');
                
                console.log('📝 성찰일기 필드 확인:', {
                    surprisedExists: !!surprisedField,
                    discoveryExists: !!discoveryField,
                    strengthsExists: !!strengthsField,
                    surprisedOriginal: surprisedField?.dataset.original,
                    discoveryOriginal: discoveryField?.dataset.original,
                    strengthsOriginal: strengthsField?.dataset.original
                });
                
                if (surprisedField && discoveryField && strengthsField &&
                    surprisedField.dataset.original !== undefined &&
                    discoveryField.dataset.original !== undefined &&
                    strengthsField.dataset.original !== undefined) {
                    hasChanges = checkHtpReflectionChanges();
                } else {
                    hasChanges = false; // 원본 데이터 없으면 변경사항 없음
                }
            } catch (error) {
                console.error('성찰일기 변경사항 확인 오류:', error);
                hasChanges = false;
            }
            
            console.log('📝 성찰일기 변경사항 최종 결과:', hasChanges);
            await handleViewingHistory(hasChanges);
            return;
        }
        
        console.log('❌ URL에 testId가 없음 - 다른 상황 판단 진행');
        
        // URL에 testId가 없는 경우에만 상황 판단
        const currentSituation = determineCurrentHtpSituation();
        console.log('📊 현재 HTP 상황:', currentSituation);
        
        // 상황에 따른 처리
        switch (currentSituation.type) {
            case 'after_test_completion':
                console.log('🎯 검사 완료 직후 처리 실행');
                await handleAfterTestCompletion();
                break;
            case 'viewing_history':
                console.log('📖 기록보기 처리 실행');
                await handleViewingHistory(currentSituation.hasReflectionChanges);
                break;
            case 'during_test':
                console.log('🚧 검사 진행 중 처리 실행');
                await handleDuringTest();
                break;
            default:
                console.log('❓ 알 수 없는 상황, 기본 처리');
                goBackFromHtp();
        }
        
    } catch (error) {
        console.error('❌ HTP 확인 처리 오류:', error);
        alert('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        // 처리 완료 후 플래그 해제
        setTimeout(() => {
            htpConfirmInProgress = false;
            console.log('✅ HTP 확인 처리 완료 - 플래그 해제');
        }, 1000);
    }
}

/**
 * 🆕 간단한 HTP 상황 판단 함수 (3가지 경우의 수)
 * @returns {Object} - 상황 정보
 */
function determineCurrentHtpSituation() {
    console.log('🎨 HTP 상황 판단 시작');
    
    // 1. 교사 보기 모드 플래그 우선 확인
    const isTeacherViewMode = window.isTeacherViewMode === true;
    
    // 🔧 수정: 더 엄격한 교사 모드 판단
    const isRealTeacher = AppState.currentUser?.userType === 'teacher' || 
                         AppState.currentUser?.isTeacher === true ||
                         AppState.isTeacher === true;
    
    // 교사 대시보드에서 학생 검사기록을 보는 경우 확인
    const isTeacherViewing = AppState.isTeacherViewing === true ||
                           window.AppState?.isTeacherViewing === true;
    
    const isTeacherDashboardActive = AppState.currentScreen === 'teacher-dashboard';
    
    console.log('🔍 DEBUG - determineCurrentHtpSituation 교사 모드 확인:', {
        'isTeacherViewMode': isTeacherViewMode,
        'isRealTeacher': isRealTeacher,
        'isTeacherViewing': isTeacherViewing,
        'isTeacherDashboardActive': isTeacherDashboardActive,
        'AppState.currentScreen': AppState.currentScreen,
        'AppState.currentUser?.userType': AppState.currentUser?.userType
    });
    
    // 1. 교사 대시보드에서 접근한 경우 확인 (isTeacherViewMode 플래그 우선)
    if (isTeacherViewMode || (isRealTeacher && (isTeacherDashboardActive || isTeacherViewing))) {
        console.log('🎓 확실한 교사 모드 - 교사 대시보드로 돌아가기 (isTeacherViewMode:', isTeacherViewMode, ')');
        return {
            type: 'teacher_view',
            description: '교사가 학생 검사 결과 조회'
        };
    }
    
    // 2. 기존 검사 결과 조회인지 확인 (testId 존재 또는 학생 프로필에서 진입)
    const urlParams = new URLSearchParams(window.location.search);
    const testIdFromUrl = urlParams.get('testId');
    const testIdFromAppState = AppState.currentTestId;
    const isFromStudentProfile = AppState.previousScreen === 'student-profile';
    
    const hasTestId = (testIdFromUrl && testIdFromUrl.trim() !== '') || 
                      (testIdFromAppState && testIdFromAppState.trim() !== '');
    
    if (hasTestId || isFromStudentProfile) {
        console.log('📖 학생 검사기록 조회 - 검사기록 모드');
        return {
            type: 'viewing_history',
            testId: testIdFromUrl || testIdFromAppState,
            description: '학생이 과거 검사 결과 조회'
        };
    }
    
    // 3. 검사 완료 직후 상황 (새로 검사를 마친 경우)
    // 🔧 수정: 검사 완료 직후 판단 조건 개선 - 성찰일기 작성 필요 여부 확인
    const currentStep = HtpState.currentStep;
    const isStudentUser = AppState.currentUser?.userType === 'student';
    
    // 성찰일기 섹션이 있고 아직 저장되지 않은 상태라면 검사 완료 직후로 판단
    const reflectionSection = document.getElementById('htp-reflection-section');
    const hasReflectionSection = reflectionSection && reflectionSection.style.display !== 'none';
    const hasUnsavedReflection = hasReflectionSection && !checkHtpReflectionSaved();
    
    if (currentStep === 'result' && hasUnsavedReflection && isStudentUser) {
        console.log('🎯 검사 완료 직후 - 성찰일기 작성 필요 (검사 완료 모드)');
        return {
            type: 'after_test_completion',
            description: '학생이 방금 검사를 완료한 상황 - 성찰일기 작성 필요'
        };
    }
    
    // 기본값 (예외 상황) - 학생이 검사 기록을 조회하는 것으로 가정
    console.log('❓ 알 수 없는 상황 - 검사 기록 조회로 간주');
    return {
        type: 'viewing_history',
        description: '알 수 없는 상황 - 검사 기록 조회로 처리'
    };
}

/**
 * 🆕 성찰일기가 이미 저장되었는지 확인하는 함수
 */
function checkHtpReflectionSaved() {
    // 성찰일기 섹션이 숨겨져 있으면 이미 저장된 것으로 판단
    const reflectionSection = document.getElementById('htp-reflection-section');
    if (!reflectionSection || reflectionSection.style.display === 'none') {
        return true;
    }
    
    // 성찰일기 저장 버튼이 "수정하기"로 변경되어 있으면 이미 저장된 것
    const saveBtn = document.getElementById('save-htp-reflection');
    if (saveBtn && saveBtn.textContent.includes('수정하기')) {
        return true;
    }
    
    // 성찰일기 내용이 모두 작성되어 있고 원본 데이터가 있으면 이미 저장된 것으로 판단
    const surprisedField = document.getElementById('htp-reflection-surprised');
    const discoveryField = document.getElementById('htp-reflection-discovery');
    const strengthsField = document.getElementById('htp-reflection-strengths');
    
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

/**
 * 성찰일기 내용이 있는지 확인합니다
 * @returns {boolean}
 */
function checkHtpReflectionContent() {
    const surprised = document.getElementById('htp-reflection-surprised')?.value.trim() || '';
    const discovery = document.getElementById('htp-reflection-discovery')?.value.trim() || '';
    const strengths = document.getElementById('htp-reflection-strengths')?.value.trim() || '';
    
    return surprised.length > 0 || discovery.length > 0 || strengths.length > 0;
}

/**
 * 성찰일기가 수정되었는지 확인합니다
 * @returns {boolean}
 */
function checkHtpReflectionChanges() {
    // 성찰일기 필드들이 존재하는지 확인
    const surprisedField = document.getElementById('htp-reflection-surprised');
    const discoveryField = document.getElementById('htp-reflection-discovery');
    const strengthsField = document.getElementById('htp-reflection-strengths');
    
    if (!surprisedField || !discoveryField || !strengthsField) {
        // 성찰일기 필드가 없으면 변경 사항 없음으로 간주
        return false;
    }
    
    // 현재 입력된 내용
    const currentSurprised = surprisedField.value.trim() || '';
    const currentDiscovery = discoveryField.value.trim() || '';
    const currentStrengths = strengthsField.value.trim() || '';
    
    // 원본 데이터 확인 (data 속성으로 저장됨)
    const originalSurprised = surprisedField.dataset.original;
    const originalDiscovery = discoveryField.dataset.original;
    const originalStrengths = strengthsField.dataset.original;
    
    // 🆕 원본 데이터가 설정되지 않은 경우 (아직 로드되지 않았거나 새로운 검사)
    // 변경 사항이 없는 것으로 간주
    if (originalSurprised === undefined || originalDiscovery === undefined || originalStrengths === undefined) {
        console.log('HTP 성찰일기 원본 데이터가 설정되지 않음 - 변경 사항 없음으로 간주');
        return false;
    }
    
    // 원본과 현재 내용 비교
    const hasChanges = currentSurprised !== originalSurprised || 
                      currentDiscovery !== originalDiscovery || 
                      currentStrengths !== originalStrengths;
    
    console.log('HTP 성찰일기 변경 사항 확인:', {
        hasChanges,
        currentSurprised,
        originalSurprised,
        currentDiscovery,
        originalDiscovery,
        currentStrengths,
        originalStrengths
    });
    
    return hasChanges;
}

/**
 * 검사 완료 직후 상황 처리
 */
async function handleAfterTestCompletion() {
    // 성찰일기 작성 완전성 검사 - 더 엄격한 검증
    const reflectionData = {
        surprised: document.getElementById('htp-reflection-surprised')?.value || '',
        discovery: document.getElementById('htp-reflection-discovery')?.value || '',
        strengths: document.getElementById('htp-reflection-strengths')?.value || ''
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
        try {
            const translations = window.TranslationData || {};
            const langData = translations[currentLang3] || translations['ko'];
            
            if (langData?.htp?.reflection?.fieldNames?.[field]) {
                return langData.htp.reflection.fieldNames[field];
            }
            
            // 폴백
            const fieldNames = {
                'surprised': '그림 분석 결과 중 가장 놀라웠던 부분',
                'discovery': '새롭게 알게 된 나의 모습', 
                'strengths': '앞으로 더 키우고 싶은 나의 모습'
            };
            return fieldNames[field] || field;
        } catch (error) {
            console.error('필드명 번역 오류:', error);
            return field;
        }
    };

    // 작성되지 않은 필드 확인
    const emptyFields = [];
    if (isEmpty.surprised) emptyFields.push(getFieldName3('surprised'));
    if (isEmpty.discovery) emptyFields.push(getFieldName3('discovery'));
    if (isEmpty.strengths) emptyFields.push(getFieldName3('strengths'));

    if (emptyFields.length > 0) {
        // 🆕 미완성 필드를 빨간색으로 강조표시
        highlightHtpIncompleteFields(isEmpty);
        
        // 🔧 성찰일기 미작성 시 작성 요청 - 절대 대시보드로 이동하지 않음
        // 하드코딩 번역으로 alert 메시지 생성 (완료 직후 알림)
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
        alert(alertMessage3);
        
        // 첫 번째 빈 필드로 포커스 이동
        const firstEmptyField = isEmpty.surprised ? 'htp-reflection-surprised' :
                               isEmpty.discovery ? 'htp-reflection-discovery' :
                               'htp-reflection-strengths';
        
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
        const saveResult = await saveHtpReflectionAuto();
        
        if (saveResult === true) {
            // 저장 성공 시 대시보드로 이동
            console.log('성찰일기 저장 성공, 대시보드로 이동');
            goBackFromHtp();
        } else {
            // 저장 실패 시에도 작성이 완료되었으면 사용자에게 선택권 부여
            const forceReturn = await window.showConfirm(t('htp.reflection.saveFailure'));
            if (forceReturn) {
                console.log('사용자 선택에 의해 대시보드로 이동');
                goBackFromHtp();
            }
        }
    } catch (error) {
        console.error('성찰일기 저장 처리 오류:', error);
        // 예외 발생 시에도 사용자에게 선택권 부여
        const forceReturn = await window.showConfirm(t('htp.reflection.saveException'));
        if (forceReturn) {
            goBackFromHtp();
        }
    }
}

/**
 * 기록 보기 상황 처리
 * @param {boolean} hasChanges - 성찰일기 수정 여부
 */
async function handleViewingHistory(hasChanges) {
    console.log('📖 HTP 기록보기 상황 처리:', { hasChanges });
    
    // 🆕 추가 안전장치: 성찰일기 필드가 없거나 원본 데이터가 로드되지 않은 경우 바로 이동
    const surprisedField = document.getElementById('htp-reflection-surprised');
    const discoveryField = document.getElementById('htp-reflection-discovery');
    const strengthsField = document.getElementById('htp-reflection-strengths');
    
    if (!surprisedField || !discoveryField || !strengthsField) {
        console.log('성찰일기 필드가 없음 - 바로 대시보드로 이동');
        goBackFromHtp();
        return;
    }
    
    if (surprisedField.dataset.original === undefined || 
        discoveryField.dataset.original === undefined || 
        strengthsField.dataset.original === undefined) {
        console.log('성찰일기 원본 데이터가 로드되지 않음 - 바로 대시보드로 이동');
        goBackFromHtp();
        return;
    }
    
    if (hasChanges) {
        // 🔥 성찰일기 수정 시 저장 확인 메시지 표시
        const result = await window.showConfirm(t('htp.reflection.modified'));
        
        if (result) {
            try {
                console.log('성찰일기 수정 내용 저장 후 대시보드로 돌아가기');
                await saveHtpReflection();
                goBackFromHtp();
            } catch (error) {
                console.error('성찰일기 저장 오류:', error);
                const forceReturn = await window.showConfirm(t('htp.reflection.saveError', '성찰일기 저장 중 오류가 발생했어요.\n그래도 대시보드로 돌아가시겠어요?'));
                if (forceReturn) {
                    goBackFromHtp();
                }
            }
        } else {
            console.log('성찰일기 계속 수정');
        }
    } else {
        // 🔥 수정 내용 없으면 바로 대시보드로 이동 (메시지 없음)
        console.log('🏠 기록 확인 완료 - 수정 내용 없어 바로 대시보드로 돌아가기');
        goBackFromHtp();
    }
}

/**
 * 검사 진행 중 상황 처리
 */
async function handleDuringTest() {
    // 기존과 동일한 검사 중단 확인
    const result = await window.showConfirm(t('htp.confirmExitDuringTest'));
    
    if (result) {
        console.log('🔙 HTP 검사 중단 - 대시보드로 돌아가기');
        
        // 🔧 최적화: 학생 대시보드로 직접 전환 (깜빡임 방지)
        window.isScreenTransitioning = true;
        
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

        AppState.previousScreen = AppState.currentScreen;
        AppState.currentScreen = 'student-dashboard';
        window.scrollTo({ top: 0, behavior: 'auto' });
        document.body.classList.add('student-dashboard-active');
        
        // 로딩 화면 숨기기 (혹시 켜져있을 경우)
        if (typeof hideLoading === 'function') {
            hideLoading();
        }
        
        setTimeout(() => {
            window.isScreenTransitioning = false;
        }, 100);
        
        console.log('🔙 HTP 검사 중단 완료 - 학생 대시보드로 전환됨');
    } else {
        console.log('HTP 검사 계속 진행');
    }
}

// 🆕 HTP 성찰일기 자동 저장 함수
async function saveHtpReflectionAuto() {
    try {
        // testId를 여러 곳에서 찾아보기
        let testId = HtpState.currentTestId || AppState.currentTestId;
        
        // URL 파라미터에서 testId 찾기
        if (!testId) {
            const urlParams = new URLSearchParams(window.location.search);
            testId = urlParams.get('testId');
        }
        
        // 🔧 Firebase에서 현재 학생의 최신 HTP 검사 결과 testId 찾기 (강화된 백업 방법)
        if (!testId && window.AppState?.currentUser) {
            try {
                console.log('🔍 Firebase에서 최신 HTP 검사 결과 조회 시작');
                const htpTestsRef = collection(window.db, "htp_tests");
                
                let htpQuery;
                try {
                    // 타임스탬프 정렬 시도
                    htpQuery = query(htpTestsRef, 
                        where("studentInfo.school", "==", AppState.currentUser.school),
                        where("studentInfo.grade", "==", AppState.currentUser.grade),
                        where("studentInfo.class", "==", AppState.currentUser.class),
                        where("studentInfo.number", "==", AppState.currentUser.number),
                        orderBy("timestamp", "desc"),
                        limit(1)
                    );
                } catch (sortError) {
                    console.log('타임스탬프 정렬 실패, 정렬 없이 조회:', sortError);
                    // 정렬 없이 조회
                    htpQuery = query(htpTestsRef, 
                        where("studentInfo.school", "==", AppState.currentUser.school),
                        where("studentInfo.grade", "==", AppState.currentUser.grade),
                        where("studentInfo.class", "==", AppState.currentUser.class),
                        where("studentInfo.number", "==", AppState.currentUser.number)
                    );
                }
                
                const htpSnapshot = await getDocs(htpQuery);
                if (!htpSnapshot.empty) {
                    // 가장 최신 검사 결과 선택
                    let latestTest = null;
                    let latestTimestamp = 0;
                    
                    htpSnapshot.forEach(doc => {
                        const data = doc.data();
                        const timestamp = new Date(data.timestamp || data.testDate || data.date).getTime();
                        if (timestamp > latestTimestamp) {
                            latestTimestamp = timestamp;
                            latestTest = { id: doc.id, ...data };
                        }
                    });
                    
                    if (latestTest) {
                        testId = latestTest.id;
                        console.log('✅ Firebase에서 최신 HTP 검사 testId 찾음:', testId);
                        
                        // 로컬스토리지에도 저장 (백업용)
                        localStorage.setItem('currentHtpTestId', testId);
                    }
                }
            } catch (error) {
                console.error('Firebase HTP 검사 조회 오류:', error);
            }
        }
        
        // 로컬 스토리지에서 찾기 (백업 방법)
        if (!testId) {
            const storedTestId = localStorage.getItem('currentHtpTestId');
            if (storedTestId) {
                testId = storedTestId;
            }
        }
        
        console.log('HTP 자동 저장 - testId 확인:', {
            'HtpState.currentTestId': HtpState.currentTestId,
            'AppState.currentTestId': AppState.currentTestId,
            '최종 사용할 testId': testId
        });
        
        if (!testId) {
            alert('검사 ID를 찾을 수 없습니다. 검사를 다시 실행해주세요.');
            return;
        }

        // 성찰일기 내용 수집
        const reflectionData = {
            surprised: document.getElementById('htp-reflection-surprised')?.value.trim() || '',
            discovery: document.getElementById('htp-reflection-discovery')?.value.trim() || '',
            strengths: document.getElementById('htp-reflection-strengths')?.value.trim() || '',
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
            const currentLang5 = window.I18n?.currentLanguage || 'ko';
            
            // 직접 번역 데이터에서 필드명 가져오기
            const getFieldName5 = (field) => {
                try {
                    const translations = window.TranslationData || {};
                    const langData = translations[currentLang5] || translations['ko'];
                    
                    if (langData?.htp?.reflection?.fieldNames?.[field]) {
                        return langData.htp.reflection.fieldNames[field];
                    }
                    
                    // 폴백
                    const fieldNames = {
                        'surprised': '그림 분석 결과 중 가장 놀라웠던 부분',
                        'discovery': '새롭게 알게 된 나의 모습', 
                        'strengths': '앞으로 더 키우고 싶은 나의 모습'
                    };
                    return fieldNames[field] || field;
                } catch (error) {
                    console.error('필드명 번역 오류:', error);
                    return field;
                }
            };

            const emptyFields = [];
            if (isEmpty.surprised) emptyFields.push(getFieldName5('surprised'));
            if (isEmpty.discovery) emptyFields.push(getFieldName5('discovery'));
            if (isEmpty.strengths) emptyFields.push(getFieldName5('strengths'));
            
            // 🆕 미완성 필드를 빨간색으로 강조표시
            highlightHtpIncompleteFields(isEmpty);
            
            // 번역 함수 가져오기
            let t_save = null;
            if (typeof window.t === 'function') {
                t_save = window.t;
            } else if (window.I18n && typeof window.I18n.t === 'function') {
                t_save = window.I18n.t;
            }
            
            // 하드코딩 번역으로 alert 메시지 생성 (저장 알림)
            const currentLang4 = window.I18n?.currentLanguage || 'ko';
            const alertTexts4 = {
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
            
            const texts4 = alertTexts4[currentLang4] || alertTexts4['ko'];
            const alertMessage4 = `${texts4.incompleteSaveAlert}\n\n${texts4.requiredItems}\n• ${emptyFields.join('\n• ')}\n\n${texts4.minCharacters}`;
            alert(alertMessage4);
            
            // 첫 번째 빈 필드로 포커스 이동
            const firstEmptyField = isEmpty.surprised ? 'htp-reflection-surprised' :
                                   isEmpty.discovery ? 'htp-reflection-discovery' :
                                   'htp-reflection-strengths';
            
            const fieldElement = document.getElementById(firstEmptyField);
            if (fieldElement) {
                fieldElement.focus();
                fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            console.log('성찰일기 내용이 불완전하여 저장하지 않습니다.');
            return false; // boolean 반환으로 변경
        }

        console.log('HTP 성찰일기 저장 데이터:', reflectionData);

        // Firestore에서 해당 테스트 문서 업데이트
        const testRef = doc(window.db, "htp_tests", testId);
        await updateDoc(testRef, {
            reflection: reflectionData,
            reflectionSavedAt: new Date().toISOString()
        });

        console.log('HTP 성찰일기 자동 저장 완료:', testId);
        return true; // 저장 성공

    } catch (error) {
        console.error('HTP 성찰일기 자동 저장 오류:', error);
        
        // Firestore 접근 권한 오류인 경우 특별 처리
        if (error.code === 'permission-denied') {
            alert('💾 성찰일기 저장 권한이 없습니다.\n\n선생님께 문의하시거나 다시 로그인해주세요.');
        } else {
            alert('성찰일기 저장 중 오류가 발생했어요.\n\n오류: ' + error.message + '\n\n다시 시도해주세요.');
        }
        
        return false; // 저장 실패
    }
}

async function loadHtpResultFromDB(testId) {
    if (!testId) {
        console.error('테스트 ID가 없습니다.');
        return null;
    }

    try {
        const docRef = doc(window.db, "htp_tests", testId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const testData = docSnap.data();

            if (testData.drawings) {
                HtpState.drawings = testData.drawings;
            }

            return testData;
        } else {
            console.error('해당 테스트 결과를 찾을 수 없습니다.');
            return null;
        }
    } catch (error) {
        console.error('HTP 결과 불러오기 오류:', error);
        return null;
    }
}

function getCurrentDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// HTP 전용 AI 분석 모달 표시 함수 (답변 보충 모달과 동일한 방식)
function htpShowAIAnalysisModal(message) {
    console.log('🔍 HTP 전용 AI 분석 모달 생성 시작:', message);
    
    // 기존 AI 분석 모달이 있다면 제거
    const existingModal = document.querySelector('.htp-ai-analysis-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // 현재 스크롤 위치와 뷰포트 크기 계산 (모달 추가 전에)
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // 사용자가 현재 보고 있는 화면의 중간 위치 계산  
    const viewportCenter = currentScrollTop + (viewportHeight * 0.5); // 화면 높이의 50% 지점 (중앙)
    
    console.log(`HTP AI 분석 모달 표시: 스크롤=${currentScrollTop}, 중앙위치=${viewportCenter}`);
    
    // AI 분석 모달 생성 (이전 AI 분석 모달과 동일한 스타일)
    const modal = document.createElement('div');
    modal.className = 'htp-ai-analysis-modal';
    modal.innerHTML = `
        <div class="htp-ai-analysis-content">
            <div class="loading-spinner">
                <div class="spinner"></div>
            </div>
            <div class="ai-analysis-message">${message}</div>
            <div class="ai-analysis-subtext">잠시만 기다려주세요...</div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // 스크롤 위치 유지 (화면이 위로 이동하는 것 방지)
    setTimeout(() => {
        window.scrollTo({
            top: currentScrollTop,
            left: 0,
            behavior: 'instant'
        });
        console.log(`HTP AI 분석 모달 - 스크롤 위치 복원: ${currentScrollTop}`);
    }, 10);
    
    // position: absolute로 전체 화면에 회색 배경과 함께 모달 배치
    modal.style.cssText = `
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: ${document.body.scrollHeight}px !important;
        background: rgba(128, 128, 128, 0.7) !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        z-index: 9999999 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        border: none !important;
        outline: none !important;
    `;
    
    // 모달 내용을 현재 뷰포트 중앙에 위치시키기
    const modalContent = modal.querySelector('.htp-ai-analysis-content');
    if (modalContent) {
        modalContent.style.cssText = `
            position: absolute !important;
            top: ${viewportCenter}px !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            background: rgba(255, 255, 255, 0.95) !important;
            border-radius: 15px !important;
            padding: 30px !important;
            color: #333 !important;
            text-align: center !important;
            pointer-events: auto !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3) !important;
            border: 1px solid #4CAF50 !important;
            min-width: 400px !important;
            max-width: 600px !important;
            z-index: 10000000 !important;
        `;
    }
    
    // 스피너 스타일 적용
    const spinner = modal.querySelector('.spinner');
    if (spinner) {
        spinner.style.cssText = `
            width: 40px !important;
            height: 40px !important;
            border: 4px solid #f3f3f3 !important;
            border-top: 4px solid #4CAF50 !important;
            border-radius: 50% !important;
            animation: spin 1s linear infinite !important;
            margin: 0 auto 20px auto !important;
        `;
    }
    
    // 메시지 스타일 적용
    const messageEl = modal.querySelector('.ai-analysis-message');
    if (messageEl) {
        messageEl.style.cssText = `
            font-size: 16px !important;
            font-weight: bold !important;
            color: #333 !important;
            margin-bottom: 10px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            line-height: 1.2 !important;
        `;
    }
    
    // 서브텍스트 스타일 적용
    const subtextEl = modal.querySelector('.ai-analysis-subtext');
    if (subtextEl) {
        subtextEl.style.cssText = `
            font-size: 14px !important;
            color: #666 !important;
            margin-top: 10px !important;
        `;
    }
    
    // 스피너 애니메이션 추가
    if (!document.getElementById('htp-spinner-style')) {
        const style = document.createElement('style');
        style.id = 'htp-spinner-style';
        style.textContent = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
    
    console.log('🔍 HTP AI 분석 모달 표시 완료');
}

// HTP 전용 AI 분석 모달 숨기기 함수
function htpHideAIAnalysisModal() {
    const modal = document.querySelector('.htp-ai-analysis-modal');
    if (modal) {
        modal.remove();
        console.log('🔍 HTP AI 분석 모달 제거 완료');
    }
}

function showLoading(message) {
    const loadingEl = document.getElementById('loading');
    const loadingTextEl = document.getElementById('loading-text');

    if (loadingEl) {
        if (loadingTextEl && message) {
            loadingTextEl.textContent = message;
        }
        loadingEl.classList.remove('hidden');
        
        console.log('HTP AI 분석 로딩 모달 표시 - 화면 하단 기준 뷰포트 중앙에 배치');
        
        // 현재 스크롤 위치와 뷰포트 크기 계산
        const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // 사용자가 현재 보고 있는 화면의 중간 위치 계산
        const viewportCenter = currentScrollTop + (viewportHeight * 0.5); // 화면 높이의 50% 지점 (중앙)
        
        console.log(`AI 분석 모달 표시: 스크롤=${currentScrollTop}, 중앙위치=${viewportCenter}`);
        
        // 스크롤 위치 유지 (화면이 위로 이동하는 것 방지)
        setTimeout(() => {
            window.scrollTo({
                top: currentScrollTop,
                left: 0,
                behavior: 'instant'
            });
            console.log(`AI 분석 모달 - 스크롤 위치 복원: ${currentScrollTop}`);
        }, 10);
        
        // position: absolute로 전체 화면에 회색 배경과 함께 모달 배치
        loadingEl.style.cssText = `
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: ${document.body.scrollHeight}px !important;
            background: rgba(128, 128, 128, 0.7) !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            z-index: 9999999 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            border: none !important;
            outline: none !important;
            pointer-events: none !important;
        `;
        
        // 로딩 내용을 현재 뷰포트 중앙에 위치시키기
        const loadingContent = loadingEl.querySelector('.loading-content');
        if (loadingContent) {
            loadingContent.style.cssText = `
                position: absolute !important;
                top: ${viewportCenter}px !important;
                left: 50% !important;
                transform: translate(-50%, -50%) !important;
                background: rgba(255, 255, 255, 0.95) !important;
                border-radius: 15px !important;
                padding: 30px !important;
                color: #333 !important;
                text-align: center !important;
                pointer-events: auto !important;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3) !important;
                border: 1px solid #4CAF50 !important;
                min-width: 500px !important;
                max-width: 700px !important;
                z-index: 10000000 !important;
            `;
        }
        
        // 로딩 텍스트를 한 줄로 표시
        const loadingText = loadingEl.querySelector('#loading-text');
        if (loadingText) {
            loadingText.style.cssText = `
                font-size: 15px !important;
                font-weight: bold !important;
                color: #333 !important;
                margin-bottom: 10px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                line-height: 1.2 !important;
                max-width: 100% !important;
            `;
        }
        
        // 서브 텍스트 스타일 적용
        const loadingSubtext = loadingEl.querySelector('#loading-subtext');
        if (loadingSubtext) {
            loadingSubtext.style.cssText = `
                font-size: 14px !important;
                color: #666 !important;
                margin-top: 10px !important;
            `;
        }
    }
}

function hideLoading() {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.add('hidden');
        loadingEl.style.display = 'none';
        
        // 로딩 텍스트 초기화
        const loadingTextEl = document.getElementById('loading-text');
        if (loadingTextEl) {
            loadingTextEl.textContent = '분석 중...';
        }
        
        console.log('HTP 로딩 모달 숨김 완료');
    }
    
    // 배경 오버레이 없으므로 제거할 필요 없음
}

async function updateHtpResult(newAnalysisResult) {
    if (!AppState.currentTestId) {
        return;
    }

    try {
        if (typeof window.updateDoc === 'function' && typeof window.doc === 'function') {
            const docRef = window.doc(window.db, "htp_tests", AppState.currentTestId);
            await window.updateDoc(docRef, {
                analysis: newAnalysisResult,
                reanalyzed: true,
                reanalysisDate: new Date().toISOString()
            });
        }
    } catch (error) {
        console.error('HTP 결과 업데이트 오류:', error);
    }
}

// ================================================================
// 14. 이전 단계 되돌아가기 기능
// ================================================================

function updateStepHistory(newStep) {
    HtpState.canGoBack = canGoBackToPreviousStep();
}

// ================================================================
// 15. 디버깅 및 테스트 함수들
// ================================================================

/**
 * 답변 검증 시스템 테스트 함수 (콘솔에서 사용)
 * @param {string} type - 테스트할 그림 타입 ('house', 'tree', 'person')
 * @param {Array} testAnswers - 테스트할 답변 배열
 */
// 디버깅용 테스트 함수 (개발 환경에서만 사용)
window.testHtpValidation = async function(type = 'person', testAnswers = ['ㅁㄴㅇ', '123', 'ㅋㅋㅋ', 'ㅇㅇ', 'ㄴㄴ', 'ㅁㅁ']) {
    // 가짜 질문-답변 데이터 생성
    const questionsAndAnswers = {};
    testAnswers.forEach((answer, index) => {
        questionsAndAnswers[index] = {
            question: `${type} 그림에 대한 질문 ${index + 1}`,
            answer: answer
        };
    });
    
    try {
        const result = await validateAnswersWithAI(type, questionsAndAnswers);
        
        if (!result.isValid) {
            displayAnswerValidationMessage(result, type);
        }
        
        return result;
    } catch (error) {
        return null;
    }
};

/**
 * 현재 HTP 상태 디버깅 정보 출력 (개발 환경용)
 */
window.debugHtpValidation = function() {
    // 현재 화면의 답변 입력란 확인
    const type = HtpState.currentDrawingType || 'person';
    const textareas = document.querySelectorAll(`[id^="htp-answer-${type}-"]`);
    
    const currentAnswers = [];
    textareas.forEach((textarea, index) => {
        currentAnswers.push({
            index: index,
            value: textarea.value,
            length: textarea.value.length
        });
    });
    
    return {
        currentDrawingType: HtpState.currentDrawingType,
        apiKeyExists: !!AppState.apiKey,
        questionsCount: window.currentHTPQuestions?.length || 0,
        answersCount: textareas.length,
        currentAnswers: currentAnswers
    };
};

function canGoBackToPreviousStep() {
    if (HtpState.currentStep === 'intro') return false;
    if (HtpState.currentStep === 'drawing' && HtpState.currentDrawingType === 'house') return false;
    if (HtpState.currentStep === 'result') return false;
    
    return calculatePreviousStep() !== null;
}

function updatePreviousStepButton() {
    const currentStepScreen = document.getElementById(`htp-${HtpState.currentStep}`);
    if (!currentStepScreen || currentStepScreen.classList.contains('hidden')) {
        return;
    }
    
    let prevButtonId = '';
    if (HtpState.currentStep === 'drawing') {
        prevButtonId = '#htp-prev-step-drawing-btn';
    } else if (HtpState.currentStep === 'questions') {
        prevButtonId = '#htp-prev-step-questions-btn';
    } else if (HtpState.currentStep === 'complete') {
        prevButtonId = '#htp-prev-step-complete-btn';
    }
    
    if (!prevButtonId) {
        return;
    }
    
    const prevButton = currentStepScreen.querySelector(prevButtonId);
    if (!prevButton) {
        return;
    }
    
    const canGoBack = canGoBackToPreviousStep();
    
    if (canGoBack) {
        prevButton.style.display = 'inline-block';
        prevButton.disabled = false;
        
        const buttonText = getPreviousStepButtonText();
        prevButton.innerHTML = buttonText;
        
        setTimeout(() => {
            prevButton.classList.add('show-with-animation');
        }, 50);
    } else {
        prevButton.style.display = 'none';
        prevButton.disabled = true;
        prevButton.classList.remove('show-with-animation');
    }
}

function getPreviousStepButtonText() {
    const previousStepInfo = calculatePreviousStep();
    if (!previousStepInfo) {
        return window.I18n && window.I18n.t ? window.I18n.t('htp.drawing.navigation.previous') : '⬅️ 이전으로';
    }
    
    // 번역된 그림 타입 이름
    const getDrawingTypeName = (type) => {
        if (window.I18n && window.I18n.t) {
            const key = type === 'house' ? 'htp.navigation.house' : 
                       type === 'tree' ? 'htp.navigation.tree' : 
                       type === 'person' ? 'htp.navigation.person' : type;
            const translated = window.I18n.t(key);
            if (translated && translated !== key) {
                return translated;
            }
        }
        // 기본값
        return type === 'house' ? '집' : 
               type === 'tree' ? '나무' : 
               type === 'person' ? '사람' : type;
    };
    
    let buttonText = '⬅️ ';
    
    if (previousStepInfo.step === 'drawing') {
        const drawingName = getDrawingTypeName(previousStepInfo.drawingType);
        const drawingText = window.I18n && window.I18n.t ? window.I18n.t('htp.navigation.toDrawing') : '그리기로';
        buttonText += `${drawingName} ${drawingText}`;
    } else if (previousStepInfo.step === 'questions') {
        const drawingName = getDrawingTypeName(previousStepInfo.drawingType);
        const questionText = window.I18n && window.I18n.t ? window.I18n.t('htp.navigation.toQuestions') : '질문으로';
        buttonText += `${drawingName} ${questionText}`;
    } else {
        const backText = window.I18n && window.I18n.t ? window.I18n.t('htp.navigation.back') : '이전으로';
        buttonText += backText;
    }
    
    return buttonText;
}

function goBackToPreviousStep() {
    if (!canGoBackToPreviousStep()) {
        return;
    }
    
    const hasCurrentData = checkCurrentStepData();
    if (hasCurrentData) {
        const confirmMessage = getGoBackConfirmMessage();
        if (!confirm(confirmMessage)) {
            return;
        }
    }
    
    backupCurrentStepData();
    
    const previousStepInfo = calculatePreviousStep();
    if (!previousStepInfo) {
        console.error('이전 단계를 계산할 수 없습니다.');
        return;
    }
    
    HtpState.currentDrawingType = previousStepInfo.drawingType;
    
    if (previousStepInfo.step === 'drawing') {
        setupDrawingScreen(previousStepInfo.drawingType);
        updateExplorerProgress(previousStepInfo.drawingType, false);
        showHtpStep('drawing');
    } else if (previousStepInfo.step === 'questions') {
        if (window.currentHTPQuestions[previousStepInfo.drawingType]) {
            displayHtpQuestions(previousStepInfo.drawingType, window.currentHTPQuestions[previousStepInfo.drawingType]);
        }
        updateExplorerProgress(previousStepInfo.drawingType, true);
        showHtpStep('questions');
    }
}

function calculatePreviousStep() {
    const currentType = HtpState.currentDrawingType;
    const currentStep = HtpState.currentStep;
    
    if (currentStep === 'questions' && currentType === 'house') {
        return { step: 'drawing', drawingType: 'house' };
    }
    
    if (currentStep === 'drawing' && currentType === 'tree') {
        return { step: 'questions', drawingType: 'house' };
    }
    
    if (currentStep === 'questions' && currentType === 'tree') {
        return { step: 'drawing', drawingType: 'tree' };
    }
    
    if (currentStep === 'drawing' && currentType === 'person') {
        return { step: 'questions', drawingType: 'tree' };
    }
    
    if (currentStep === 'questions' && currentType === 'person') {
        return { step: 'drawing', drawingType: 'person' };
    }
    
    if (currentStep === 'complete') {
        return { step: 'questions', drawingType: 'person' };
    }
    
    return null;
}

function checkCurrentStepData() {
    if (HtpState.currentStep === 'drawing') {
        if (HtpState.canvas && HtpState.ctx) {
            const imageData = HtpState.ctx.getImageData(0, 0, HtpState.canvas.width, HtpState.canvas.height);
            const pixels = imageData.data;
            
            for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i] !== 255 || pixels[i + 1] !== 255 || pixels[i + 2] !== 255) {
                    return true;
                }
            }
        }
    } else if (HtpState.currentStep === 'questions') {
        const currentAnswers = HtpState.answers[HtpState.currentDrawingType];
        if (currentAnswers) {
            return Object.values(currentAnswers).some(answer => 
                answer && answer.answer && answer.answer.trim() !== ''
            );
        }
    }
    
    return false;
}

function getGoBackConfirmMessage() {
    if (HtpState.currentStep === 'drawing') {
        const drawingName = {
            'house': '집',
            'tree': '나무',
            'person': '사람'
        }[HtpState.currentDrawingType] || '';
        
        return `🎨 현재 그리고 있는 ${drawingName} 그림이 있습니다.\n\n이전 단계로 돌아가면 현재 그림이 사라질 수 있어요.\n정말 돌아가시겠습니까?`;
    } else if (HtpState.currentStep === 'questions') {
        const drawingName = {
            'house': '집',
            'tree': '나무',
            'person': '사람'
        }[HtpState.currentDrawingType] || '';
        
        return `📝 현재 작성 중인 ${drawingName} 질문 답변이 있습니다.\n\n이전 단계로 돌아가면 현재 답변이 사라질 수 있어요.\n정말 돌아가시겠습니까?`;
    }
    
    return '⚠️ 이전 단계로 돌아가시겠습니까?\n현재 진행 상황이 초기화될 수 있습니다.';
}

function backupCurrentStepData() {
    if (HtpState.currentStep === 'drawing' && HtpState.canvas) {
        HtpState.backupData.drawings[HtpState.currentDrawingType] = HtpState.canvas.toDataURL('image/png');
    } else if (HtpState.currentStep === 'questions') {
        HtpState.backupData.answers[HtpState.currentDrawingType] = { ...HtpState.answers[HtpState.currentDrawingType] };
    }
}

function restorePreviousDrawing(drawingType) {
    if (!HtpState.canvas || !HtpState.ctx) return;
    
    const savedDrawing = HtpState.drawings[drawingType];
    if (savedDrawing) {
        const img = new Image();
        img.onload = function() {
            HtpState.ctx.fillStyle = '#ffffff';
            HtpState.ctx.fillRect(0, 0, HtpState.canvas.width, HtpState.canvas.height);
            
            drawGridGuide(HtpState.ctx, HtpState.canvas.width, HtpState.canvas.height);
            
            HtpState.ctx.drawImage(img, 0, 0, HtpState.canvas.width, HtpState.canvas.height);
        };
        img.src = savedDrawing;
    }
}

async function triggerHTPAutoanalysis(savedTestId) {
    if (!savedTestId) {
        console.error('HTP 자동 분석: 테스트 ID가 제공되지 않았습니다.');
        return false;
    }

    try {
        const docRef = doc(window.db, "htp_tests", savedTestId);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
            console.error('HTP 자동 분석: 테스트 데이터를 찾을 수 없습니다.');
            return false;
        }

        const testData = docSnap.data();

        if (testData.drawings) {
            HtpState.drawings = testData.drawings;
        }

        if (testData.answers) {
            HtpState.answers = testData.answers;
        }

        if (testData.analysis) {
            HtpState.analysisResult = testData.analysis;
        } else {
            const testDataForAnalysis = {
                drawings: testData.drawings,
                answers: testData.answers
            };

            HtpState.analysisResult = await generateHtpAnalysis(testDataForAnalysis);

            await updateDoc(docRef, {
                analysis: HtpState.analysisResult,
                analysisDate: new Date().toISOString()
            });
        }

        return true;

    } catch (error) {
        console.error('HTP 자동 분석 오류:', error);
        return false;
    }
}

// ================================================================
// 15. 디버깅 및 헬퍼 함수
// ================================================================

// 진행바 상태 확인 디버깅 함수 (개발 환경용)
function debugHtpProgress() {
    const progressBar = document.getElementById('htp-progress-bar');
    const progressPercent = document.getElementById('htp-progress-percent');
    
    // 중복된 요소들 확인
    const allProgressBars = document.querySelectorAll('[id="htp-progress-bar"]');
    const allProgressTexts = document.querySelectorAll('[id="htp-progress-percent"]');
    
    return { 
        progressBar, 
        progressPercent, 
        allProgressBars, 
        allProgressTexts, 
        state: HtpState,
        duplicateCount: allProgressTexts.length
    };
}

// 진행바 강제 업데이트 함수
function forceUpdateHtpProgress() {
    const type = HtpState.currentDrawingType;
    const isQuestion = HtpState.currentStep === 'questions';
    
    console.log('진행바 강제 업데이트 실행:', { type, isQuestion });
    
    if (type) {
        updateHtpProgress('force', type, isQuestion);
        updateExplorerProgress(type, isQuestion);
    }
}

// ================================================================
// 16. 전역 함수 노출
// ================================================================

window.initHtpModule = initHtpModule;
window.initHtpView = initHtpView;
window.displayHtpResults = displayHtpResults;
window.goBackFromHtp = goBackFromHtp;
window.triggerHTPAutoanalysis = triggerHTPAutoanalysis;
window.updateHtpProgress = updateHtpProgress;
window.debugHtpProgress = debugHtpProgress;
window.forceUpdateHtpProgress = forceUpdateHtpProgress;

// 교사용 HTP 결과 표시 함수
window.displayTeacherHtpResults = function(analysisResult, testDate = null, testId = null, studentData = null) {
    console.log('교사용 HTP 결과 표시 시작:', testId);
    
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
        console.log('교사용 HTP - 학생 정보로 임시 설정:', studentData.name);
    }
    
    // 결과 표시
    const result = displayHtpResults(analysisResult, testDate);
    
    // 🆕 HTP 헤더 색상 감시 함수 시작
    const htpHeaderColorWatcher = setInterval(() => {
        const resultDate = document.querySelector('.result-date');
        const headerTitle = document.querySelector('.header-content h2');
        
        if (resultDate && window.getComputedStyle(resultDate).color !== 'rgb(255, 255, 255)') {
            resultDate.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
            console.log('HTP 여행일 색상 자동 복원');
        }
        
        if (headerTitle && window.getComputedStyle(headerTitle).color !== 'rgb(255, 255, 255)') {
            headerTitle.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
            console.log('HTP 제목 색상 자동 복원');
        }
    }, 1000);
    
    // 10초 후 감시 중단
    setTimeout(() => {
        clearInterval(htpHeaderColorWatcher);
        console.log('HTP 헤더 색상 감시 종료');
    }, 10000);
    
    // 교사용에서는 재분석 버튼과 성찰일기 작성 버튼 숨기기
    setTimeout(() => {
        const reanalyzeBtn = document.getElementById('htp-reanalyze-btn');
        if (reanalyzeBtn) {
            reanalyzeBtn.style.display = 'none';
            console.log('교사용 HTP - 재분석 버튼 숨김');
        }
        
        // 🆕 교사용에서도 헤더 텍스트 색상 강제 적용
        const resultDate = document.querySelector('.result-date');
        const headerTitle = document.querySelector('.header-content h2');
        
        if (resultDate) {
            resultDate.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
            console.log('교사용 HTP 여행일 텍스트 색상 강제 적용');
        }
        
        if (headerTitle) {
            headerTitle.style.setProperty('color', 'rgba(255, 255, 255, 1.0)', 'important');
            console.log('교사용 HTP 헤더 제목 텍스트 색상 강제 적용');
        }
        
        // 🆕 교사용에서는 성찰일기 작성 버튼을 읽기 전용으로 변경
        const reflectionSection = document.querySelector('.reflection-section');
        if (reflectionSection && testId) {
            makeHtpReflectionReadOnlyForTeacher(testId);
        }
        
        // 🆕 원래 사용자 정보 복원
        if (originalUser) {
            AppState.currentUser = originalUser;
            console.log('교사용 HTP - 원래 사용자 정보 복원:', originalUser.name);
        }
    }, 200);
    
    return result;
};
