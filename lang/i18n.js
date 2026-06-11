/**
 * 마음탐험대 다국어 지원 시스템 (i18n)
 * 학생용 인터페이스 다국어 지원
 */

// 다국어 시스템 전역 객체
window.I18n = {
    currentLanguage: 'ko', // 기본 언어: 한국어 (항상)
    translations: {},
    availableLanguages: {
        'ko': '한국어',
        'en': 'English', 
        'th': 'ไทย'
    },
    
    // 초기화
    async init() {
        console.log('다국어 시스템 초기화 시작');
        
        // 로그인 상태 확인
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const isLoggedIn = currentUser && currentUser.userType === 'student';
        
        if (isLoggedIn) {
            // 학생이 로그인된 상태인 경우 저장된 언어 설정 사용
            const savedLanguage = localStorage.getItem('studentLanguage');
            const selectedLanguage = localStorage.getItem('selectedLanguage'); // 추가 확인
            
            console.log('🌐 언어 설정 디버깅:', {
                savedLanguage,
                selectedLanguage,
                currentUser: currentUser.name || 'unknown',
                availableLanguages: Object.keys(this.availableLanguages)
            });
            
            // 저장된 언어 우선 사용
            if (savedLanguage && this.availableLanguages[savedLanguage]) {
                this.currentLanguage = savedLanguage;
                console.log('✅ 저장된 언어 설정 적용:', savedLanguage);
            } else if (selectedLanguage && this.availableLanguages[selectedLanguage]) {
                this.currentLanguage = selectedLanguage;
                console.log('✅ 선택된 언어 설정 적용:', selectedLanguage);
            } else {
                this.currentLanguage = 'ko';
                console.log('⚠️ 기본 언어 설정 적용: ko');
            }
        } else {
            // 로그인하지 않은 상태에서는 항상 한국어로 시작
            this.currentLanguage = 'ko';
            console.log('🏠 로그인 화면 - 기본 언어 설정: ko');
        }
        
        // 모든 언어 데이터 미리 로드
        await this.loadLanguage('ko');
        await this.loadLanguage('en');
        await this.loadLanguage('th');
        
        // 언어 변경 이벤트 설정
        this.setupLanguageSelector();
        
        // 현재 언어가 한국어가 아니면 번역 적용
        if (this.currentLanguage !== 'ko') {
            this.translatePage();
        }
        
        console.log(`다국어 시스템 초기화 완료: ${this.currentLanguage}`);
    },
    
    // 언어 데이터 로드 (CORS 문제 해결을 위해 JavaScript 객체 사용)
    async loadLanguage(langCode) {
        try {
            console.log(`📁 언어 로드 시작: ${langCode}`);
            console.log(`🔍 TranslationData 상태:`, !!window.TranslationData);
            console.log(`🔍 사용 가능한 언어:`, window.TranslationData ? Object.keys(window.TranslationData) : 'undefined');
            
            if (this.translations[langCode]) {
                console.log(`✅ 이미 로드된 언어: ${langCode}`);
                return true;
            }
            
            // TranslationData 객체에서 번역 데이터 가져오기
            if (window.TranslationData && window.TranslationData[langCode]) {
                this.translations[langCode] = window.TranslationData[langCode];
                
                console.log(`✅ 언어 로드 완료: ${langCode}`);
                console.log(`📖 로드된 번역 데이터 샘플:`, {
                    app: this.translations[langCode].app,
                    login: this.translations[langCode].login
                });
                return true;
            } else {
                console.error(`❌ TranslationData 디버깅:`, {
                    windowTranslationData: !!window.TranslationData,
                    requestedLang: langCode,
                    availableKeys: window.TranslationData ? Object.keys(window.TranslationData) : null,
                    hasRequestedLang: window.TranslationData ? !!window.TranslationData[langCode] : false
                });
                throw new Error(`번역 데이터를 찾을 수 없음: ${langCode}`);
            }
            
        } catch (error) {
            console.error(`❌ 언어 로드 오류 (${langCode}):`, error);
            
            // 기본 언어(한국어)가 아닌 경우 한국어로 폴백
            if (langCode !== 'ko') {
                console.log('🔄 한국어로 폴백');
                return await this.loadLanguage('ko');
            }
            
            return false;
        }
    },
    
    // 번역 텍스트 가져오기
    t(key, params = {}) {
        try {
            // 번역 데이터가 로드되지 않은 경우 대기
            if (!this.translations[this.currentLanguage]) {
                console.warn(`⚠️ 번역 데이터가 아직 로드되지 않음: ${this.currentLanguage}`);
                return key;
            }
            
            const translation = this.getNestedValue(this.translations[this.currentLanguage], key);
            
            if (!translation) {
                // 한국어 폴백
                if (this.currentLanguage !== 'ko' && this.translations['ko']) {
                    const koTranslation = this.getNestedValue(this.translations['ko'], key);
                    if (koTranslation) {
                        return this.interpolate(koTranslation, params);
                    }
                }
                
                // 키 자체 반환
                return key;
            }
            
            return this.interpolate(translation, params);
            
        } catch (error) {
            console.error(`❌ 번역 오류: ${key}`, error);
            return key;
        }
    },
    
    // 중첩된 객체에서 값 가져오기
    getNestedValue(obj, key) {
        // 키에 점이 없는 경우 직접 값 반환 (배열 포함)
        if (key.indexOf('.') === -1) {
            return obj && obj[key] !== undefined ? obj[key] : null;
        }
        
        return key.split('.').reduce((current, prop) => {
            return current && current[prop] !== undefined ? current[prop] : null;
        }, obj);
    },
    
    // 매개변수 치환
    interpolate(text, params) {
        if (!params || Object.keys(params).length === 0) {
            return text;
        }
        
        return text.replace(/\{(\w+)\}/g, (match, key) => {
            return params[key] !== undefined ? params[key] : match;
        });
    },
    
    // 언어 변경
    async changeLanguage(langCode) {
        console.log(`🔄 언어 변경 요청: ${this.currentLanguage} → ${langCode}`);
        
        if (!this.availableLanguages[langCode]) {
            console.error(`❌ 지원하지 않는 언어: ${langCode}`);
            return false;
        }
        
        // 언어 파일 로드
        console.log(`📁 언어 파일 로드 시작: ${langCode}`);
        const loaded = await this.loadLanguage(langCode);
        if (!loaded) {
            console.error(`❌ 언어 파일 로드 실패: ${langCode}`);
            return false;
        }
        
        // 현재 언어 설정
        this.currentLanguage = langCode;
        console.log(`✅ 현재 언어 설정 완료: ${this.currentLanguage}`);
        
        // 로컬 스토리지에 저장 (다중 키로 저장)
        localStorage.setItem('studentLanguage', langCode);
        localStorage.setItem('selectedLanguage', langCode);
        console.log(`💾 로컬 스토리지 저장 완료: ${langCode} (studentLanguage, selectedLanguage)`);
        
        // 페이지 번역 적용
        console.log(`🌐 페이지 번역 시작: ${langCode}`);
        this.translatePage();
        console.log(`✅ 페이지 번역 완료: ${langCode}`);
        
        // 학생용 AI 인사이트 캐시 정리 (언어 변경으로 인한 기존 캐시 무효화)
        try {
            if (typeof clearStudentInsightsCache === 'function') {
                clearStudentInsightsCache();
                console.log(`🗑️ 학생 AI 인사이트 캐시 정리 완료 (언어 변경: ${langCode})`);
            }
        } catch (error) {
            console.error(`❌ 학생 AI 인사이트 캐시 정리 오류:`, error);
        }
        
        // 언어 변경 이벤트 발송
        window.dispatchEvent(new CustomEvent('languageChanged', {
            detail: { language: langCode }
        }));
        console.log(`📢 언어 변경 이벤트 발송: ${langCode}`);
        
        // 언어 선택기 업데이트
        const languageSelector = document.getElementById('language-selector');
        if (languageSelector) {
            languageSelector.value = langCode;
            console.log(`🎛️ 언어 선택기 업데이트: ${langCode}`);
        }
        
        console.log(`🎉 언어 변경 완료: ${langCode}`);
        return true;
    },
    
    // 페이지 전체 번역 적용
    translatePage() {
        console.log(`🌐 페이지 번역 적용 시작 (${this.currentLanguage})`);
        
        // data-i18n 속성을 가진 모든 요소 번역
        const i18nElements = document.querySelectorAll('[data-i18n]');
        console.log(`📋 번역할 요소 개수: ${i18nElements.length}`);
        
        i18nElements.forEach((element, index) => {
            const key = element.getAttribute('data-i18n');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            
            console.log(`${index + 1}. 번역: "${key}" → "${translation}"`);
            
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                if (element.type === 'text' || element.type === 'password' || element.tagName === 'TEXTAREA') {
                    element.placeholder = translation;
                } else {
                    element.value = translation;
                }
            } else {
                element.textContent = translation;
            }
        });

        // data-i18n-placeholder 속성을 가진 모든 요소의 placeholder 번역
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.placeholder = translation;
        });
        
        // data-i18n-title 속성을 가진 모든 요소의 title 번역
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.title = translation;
        });
        
        // data-i18n-html 속성을 가진 요소들 (HTML 포함)
        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.innerHTML = translation;
        });
        
        // select option 요소들 명시적 번역 (특히 로그인 화면용)
        document.querySelectorAll('select option[data-i18n]').forEach(option => {
            const key = option.getAttribute('data-i18n');
            const translation = this.t(key);
            if (translation && translation !== key) {
                option.textContent = translation;
                console.log(`📝 Option 번역: "${key}" → "${translation}"`);
            }
        });
        
        // 앱 제목과 메타 정보 업데이트
        this.updateAppTitle();
        
        console.log('페이지 번역 적용 완료');
    },
    
    // 요소의 매개변수 추출
    getElementParams(element) {
        const params = {};
        
        // data-i18n-* 속성에서 매개변수 추출
        Array.from(element.attributes).forEach(attr => {
            if (attr.name.startsWith('data-i18n-param-')) {
                const paramName = attr.name.replace('data-i18n-param-', '');
                params[paramName] = attr.value;
            }
        });
        
        return params;
    },
    
    // 앱 제목 업데이트
    updateAppTitle() {
        const title = this.t('app.title');
        document.title = title;
        
        // 로고 컨테이너의 제목도 업데이트
        const appTitle = document.querySelector('.app-title');
        if (appTitle) {
            appTitle.textContent = title;
        }
        
        const appSubtitle = document.querySelector('.app-subtitle');
        if (appSubtitle) {
            appSubtitle.textContent = this.t('app.subtitle');
        }
    },
    
    // 언어 선택기 설정
    setupLanguageSelector() {
        // 언어 선택 드롭다운이 있으면 이벤트 연결
        const languageSelector = document.getElementById('language-selector');
        if (languageSelector) {
            // 기존 이벤트 리스너 제거 (중복 방지)
            languageSelector.removeEventListener('change', this.languageChangeHandler);
            
            // 새 이벤트 리스너 추가
            this.languageChangeHandler = async (e) => {
                const selectedLang = e.target.value;
                console.log('🎛️ 언어 선택됨:', selectedLang, '현재 언어:', this.currentLanguage);
                
                // 한국어를 선택한 경우나 다른 언어를 선택한 경우 모두 처리
                console.log('🚀 언어 변경 시작:', selectedLang);
                const success = await this.changeLanguage(selectedLang);
                if (success) {
                    console.log('🎉 언어 변경 성공:', selectedLang);
                } else {
                    console.error('❌ 언어 변경 실패:', selectedLang);
                }
            };
            
            languageSelector.addEventListener('change', this.languageChangeHandler);
            
            // 언어 선택기를 현재 언어로 설정
            languageSelector.value = this.currentLanguage;
            console.log('언어 선택기 설정 완료:', this.currentLanguage);
        }
    },
    
    // 동적 요소 번역 (새로 생성된 요소용)
    translateElement(element) {
        if (element.hasAttribute('data-i18n')) {
            const key = element.getAttribute('data-i18n');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                if (element.type === 'text' || element.type === 'password' || element.tagName === 'TEXTAREA') {
                    element.placeholder = translation;
                } else {
                    element.value = translation;
                }
            } else {
                element.textContent = translation;
            }
        }
        
        if (element.hasAttribute('data-i18n-html')) {
            const key = element.getAttribute('data-i18n-html');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.innerHTML = translation;
        }
        
        if (element.hasAttribute('data-i18n-title')) {
            const key = element.getAttribute('data-i18n-title');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.title = translation;
        }
        
        if (element.hasAttribute('data-i18n-placeholder')) {
            const key = element.getAttribute('data-i18n-placeholder');
            const params = this.getElementParams(element);
            const translation = this.t(key, params);
            element.placeholder = translation;
        }
        
        // 자식 요소들도 번역
        element.querySelectorAll('[data-i18n], [data-i18n-html], [data-i18n-title], [data-i18n-placeholder]').forEach(child => {
            this.translateElement(child);
        });
    },
    
    // 언어별 날짜 포맷
    formatDate(date, options = {}) {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        
        try {
            let locale;
            switch (this.currentLanguage) {
                case 'en':
                    locale = 'en-US';
                    break;
                case 'th':
                    locale = 'th-TH';
                    break;
                default:
                    locale = 'ko-KR';
            }
            
            const defaultOptions = {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
            };
            
            const formatOptions = { ...defaultOptions, ...options };
            return dateObj.toLocaleDateString(locale, formatOptions);
            
        } catch (error) {
            console.error('날짜 포맷 오류:', error);
            return date.toString();
        }
    },
    
    // 숫자 포맷 (언어별)
    formatNumber(number, options = {}) {
        try {
            let locale;
            switch (this.currentLanguage) {
                case 'en':
                    locale = 'en-US';
                    break;
                case 'th':
                    locale = 'th-TH';
                    break;
                default:
                    locale = 'ko-KR';
            }
            
            return number.toLocaleString(locale, options);
            
        } catch (error) {
            console.error('숫자 포맷 오류:', error);
            return number.toString();
        }
    },
    
    // 현재 언어 확인
    getCurrentLanguage() {
        return this.currentLanguage;
    },
    
    // 사용 가능한 언어 목록
    getAvailableLanguages() {
        return { ...this.availableLanguages };
    },
    
    // 언어별 감정 번역
    translateEmotion(koreanEmotion) {
        // 현재 언어가 한국어인 경우 원본 반환
        if (this.currentLanguage === 'ko') {
            return koreanEmotion;
        }
        
        const emotionKey = `emotion.emotions.${koreanEmotion}`;
        const translated = this.t(emotionKey);
        
        // 번역이 성공했고 키값이 아닌 경우 반환
        if (translated && translated !== emotionKey) {
            return translated;
        }
        
        // 번역 실패 시 원본 한국어 반환
        return koreanEmotion;
    },
    
    // 언어별 강도 레벨 번역
    translateIntensity(level) {
        const intensityKey = `emotion.intensityLevels.${level}`;
        return this.t(intensityKey);
    },
    
    // 언어별 요일 번역
    translateDayOfWeek(koreanDay) {
        const dayKey = `dayOfWeek.${koreanDay}`;
        return this.t(dayKey);
    }
};

// 전역 헬퍼 함수들
window.t = function(key, params) {
    return window.I18n.t(key, params);
};

window.translateEmotion = function(emotion) {
    if (!window.I18n) {
        return emotion;
    }
    return window.I18n.translateEmotion(emotion);
};

window.translateIntensity = function(level) {
    return window.I18n.translateIntensity(level);
};

window.getCurrentLanguage = function() {
    return window.I18n.getCurrentLanguage();
};

// AI 분석 결과 번역 함수
window.translateAIAnalysis = async function(analysisText, targetLanguage = null) {
    const lang = targetLanguage || window.I18n.currentLanguage;
    
    // 한국어이면 번역 불필요
    if (lang === 'ko') {
        return analysisText;
    }
    
    try {
        // AI 번역 요청
        const response = await requestAITranslation(analysisText, lang);
        return response || analysisText;
    } catch (error) {
        console.error('AI 분석 번역 오류:', error);
        return analysisText; // 원본 텍스트 반환
    }
};

// AI 번역 요청 함수
async function requestAITranslation(text, targetLanguage) {
    const languageNames = {
        'en': 'English',
        'th': 'Thai'
    };
    
    const targetLangName = languageNames[targetLanguage];
    if (!targetLangName) return text;

    const prompt = `다음 한국어 심리 분석 결과를 ${targetLangName}으로 번역해주세요. 
    초등학생이 이해하기 쉬운 수준으로 번역하되, 심리학적 내용의 정확성은 유지해주세요.

    한국어 원문:
    ${text}

    ${targetLangName} 번역:`;

    try {
        // 담임교사의 API 키를 우선 사용, 없으면 기본 키 사용
        let apiKey = window.AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg'; // 관리자 설정 기본 키 또는 대체 키
        
        try {
            if (typeof window.getActiveApiKey === 'function') {
                const activeApiKey = await window.getActiveApiKey();
                if (activeApiKey && activeApiKey.trim() !== '') {
                    apiKey = activeApiKey;
                    console.log('✅ 담임교사 개인 API 키 사용 (번역):', apiKey.substring(0, 10) + '...');
                } else {
                    console.log('📋 기본 공용 API 키 사용 (번역) - 교사 개인 키 없음');
                }
            }
        } catch (error) {
            console.warn('교사 API 키 조회 실패, 기본 키 사용:', error);
        }
        
        // Gemini API 호출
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
                    temperature: 0.3,
                    topK: 1,
                    topP: 1,
                    maxOutputTokens: 2048,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        const data = await response.json();
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const translatedText = data.candidates[0].content.parts[0].text;
            console.log(`AI 분석 결과 ${targetLangName} 번역 완료`);
            return translatedText.trim();
        }
    } catch (error) {
        console.error('AI 번역 API 오류:', error);
    }
    
    return text; // 실패 시 원본 반환
}

// 언어 변경 이벤트 리스너
window.addEventListener('languageChanged', function(event) {
    console.log('언어 변경됨:', event.detail.language);
    
    // 모듈별 번역 업데이트
    if (typeof window.updateModuleTranslations === 'function') {
        window.updateModuleTranslations();
    }
});

// DOM 로드 완료 시 다국어 시스템 초기화
document.addEventListener('DOMContentLoaded', function() {
    // TranslationData가 로드될 때까지 대기 (최대 5초)
    let attempts = 0;
    const maxAttempts = 100; // 5초 (50ms * 100)
    
    function waitForTranslationData() {
        attempts++;
        
        if (window.TranslationData) {
            console.log('🎯 TranslationData 로드 확인됨, 다국어 시스템 초기화 시작');
            setTimeout(async () => {
                try {
                    await window.I18n.init();
                    console.log('다국어 시스템 초기화 완료');
                } catch (error) {
                    console.error('다국어 시스템 초기화 오류:', error);
                }
            }, 100);
        } else if (attempts < maxAttempts) {
            console.log(`⏳ TranslationData 로딩 대기 중... (${attempts}/${maxAttempts})`);
            setTimeout(waitForTranslationData, 50);
        } else {
            console.error('❌ TranslationData 로드 실패: 시간 초과');
            console.log('🔍 현재 window 객체 상태:', {
                TranslationData: !!window.TranslationData,
                keys: window.TranslationData ? Object.keys(window.TranslationData) : null
            });
            
            // 폴백: 기본 번역 없이 시스템 초기화
            try {
                window.I18n.currentLanguage = 'ko';
                window.I18n.translations = {};
                console.log('⚠️ 번역 없이 기본 모드로 시스템 초기화');
            } catch (error) {
                console.error('폴백 초기화도 실패:', error);
            }
        }
    }
    
    waitForTranslationData();
});

// 페이지 가시성 변경 시에도 언어 설정 확인
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && window.I18n) {
        // 페이지가 다시 보일 때 언어 설정 재확인
        const languageSelector = document.getElementById('language-selector');
        if (languageSelector && languageSelector.value !== window.I18n.currentLanguage) {
            languageSelector.value = window.I18n.currentLanguage;
        }
    }
});

// 다국어 지원 커스텀 confirm 다이얼로그
window.showConfirm = function(message, confirmText = null, cancelText = null) {
    return new Promise((resolve) => {
        // 기본 버튼 텍스트 설정
        const confirmBtnText = confirmText || window.t('common.confirm', '확인');
        const cancelBtnText = cancelText || window.t('common.cancel', '취소');
        
        // 모달 HTML 생성
        const modalHTML = `
            <div id="custom-confirm-modal" style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: flex-start;
                padding-top: 100px;
                z-index: 10000;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Malgun Gothic', sans-serif;
            ">
                <div style="
                    background: white;
                    border-radius: 12px;
                    padding: 24px;
                    max-width: 400px;
                    min-width: 300px;
                    margin: 20px;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
                    text-align: left;
                ">
                    <div style="
                        font-size: 14px;
                        line-height: 1.5;
                        color: #333;
                        margin-bottom: 20px;
                        white-space: pre-line;
                    ">${message}</div>
                    <div style="
                        display: flex;
                        gap: 12px;
                        justify-content: flex-end;
                    ">
                        <button id="custom-confirm-cancel" style="
                            padding: 8px 16px;
                            border: 1px solid #ddd;
                            background: white;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                            min-width: 70px;
                        ">${cancelBtnText}</button>
                        <button id="custom-confirm-ok" style="
                            padding: 8px 16px;
                            border: none;
                            background: #007AFF;
                            color: white;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                            min-width: 70px;
                        ">${confirmBtnText}</button>
                    </div>
                </div>
            </div>
        `;
        
        // 모달을 body에 추가
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        const modal = document.getElementById('custom-confirm-modal');
        const okBtn = document.getElementById('custom-confirm-ok');
        const cancelBtn = document.getElementById('custom-confirm-cancel');
        
        // 버튼 호버 효과
        okBtn.addEventListener('mouseenter', () => {
            okBtn.style.background = '#0056CC';
        });
        okBtn.addEventListener('mouseleave', () => {
            okBtn.style.background = '#007AFF';
        });
        
        cancelBtn.addEventListener('mouseenter', () => {
            cancelBtn.style.background = '#f5f5f5';
        });
        cancelBtn.addEventListener('mouseleave', () => {
            cancelBtn.style.background = 'white';
        });
        
        // 이벤트 리스너
        function cleanup() {
            if (modal && modal.parentNode) {
                modal.parentNode.removeChild(modal);
            }
        }
        
        okBtn.addEventListener('click', () => {
            cleanup();
            resolve(true);
        });
        
        cancelBtn.addEventListener('click', () => {
            cleanup();
            resolve(false);
        });
        
        // ESC 키로 취소
        function handleKeydown(e) {
            if (e.key === 'Escape') {
                cleanup();
                resolve(false);
                document.removeEventListener('keydown', handleKeydown);
            } else if (e.key === 'Enter') {
                cleanup();
                resolve(true);
                document.removeEventListener('keydown', handleKeydown);
            }
        }
        
        document.addEventListener('keydown', handleKeydown);
        
        // 포커스를 확인 버튼에 설정
        setTimeout(() => {
            if (okBtn) okBtn.focus();
        }, 100);
    });
};

console.log('다국어 시스템 (i18n.js) 로드 완료'); 