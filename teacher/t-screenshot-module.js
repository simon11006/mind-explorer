/**
 * 마음탐험대 - 스크린샷 다운로드 모듈
 * 파일: teacher/t-screenshot-module.js
 * 
 * 주요 기능:
 * - 오늘 마음 날씨 탭 전체 스크린샷 생성
 * - 독립적인 모듈로 기존 코드에 영향 없음
 * - html2canvas 라이브러리 사용
 */

class TodayWeatherScreenshot {
    constructor() {
        this.isProcessing = false;
        this.buttonSetupComplete = false; // 버튼 설정 완료 플래그
        this.intervalId = null; // 백그라운드 체크 인터벌 ID
        
        // 공통 스타일 정의 (일관성 보장)
        this.defaultButtonStyle = {
            background: 'rgba(255, 255, 255, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: 'white',
            padding: '10px 16px',
            borderRadius: '8px',
            fontWeight: '600',
            fontSize: '0.9rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.3s ease',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
            cursor: 'pointer',
            whiteSpace: 'nowrap'
        };

        this.hoverButtonStyle = {
            background: 'rgba(255, 255, 255, 0.3)',
            borderColor: 'rgba(255, 255, 255, 0.5)',
            transform: 'translateY(-1px)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            color: 'white'
        };

        // disabledButtonStyle 제거 - 색상 변경 없이 일관성 유지
        
        this.loadHtml2Canvas();
        this.initializeButtonEvents();
    }

    /**
     * 버튼 이벤트 초기화 - CSS 충돌 방지를 위한 JavaScript 직접 제어
     */
    initializeButtonEvents() {
        // DOM이 로드된 후 실행
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupButtonEvents());
        } else {
            this.setupButtonEvents();
        }
    }

    /**
     * 버튼 이벤트 설정
     */
    setupButtonEvents() {
        // 즉시 버튼 찾기
        this.findAndSetupButton();
        
        // MutationObserver로 DOM 변화 감지 (즉시 반응)
        const observer = new MutationObserver(() => {
            this.findAndSetupButton();
        });
        
        // 전체 문서와 teacher-dashboard 영역 감시
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: false
        });
        
        // tab-content 영역도 별도 감시
        const tabContent = document.getElementById('tab-content');
        if (tabContent) {
            observer.observe(tabContent, {
                childList: true,
                subtree: true,
                attributes: false
            });
        }
        
        // 추가 안전장치: 짧은 간격으로도 체크 (버튼 설정 완료 시 중단)
        this.intervalId = setInterval(() => {
            if (!this.buttonSetupComplete) {
                this.findAndSetupButton();
            } else {
                clearInterval(this.intervalId);
                console.log('🎯 백그라운드 버튼 체크 중단 - 설정 완료됨');
            }
        }, 50); // 50ms로 더 단축
    }

    /**
     * 버튼을 찾아서 이벤트 설정
     */
    findAndSetupButton() {
        // 이미 설정 완료된 경우 스킵
        if (this.buttonSetupComplete) {
            return true;
        }

        const button = document.getElementById('screenshot-download-btn-unique');
        if (button && !button.hasAttribute('data-events-setup')) {
            this.setupSingleButton(button);
            button.setAttribute('data-events-setup', 'true');
            this.buttonSetupComplete = true; // 설정 완료 플래그 설정
            console.log('🎯 스크린샷 버튼 이벤트 즉시 설정 완료');
            return true;
        }
        return false;
    }

    /**
     * 개별 버튼에 이벤트 설정
     */
    setupSingleButton(button) {
        // 기존 이벤트 리스너 제거 (중복 방지)
        const newButton = button.cloneNode(true);
        button.parentNode.replaceChild(newButton, button);
        
        // 기본 스타일 적용 (공통 스타일 객체 사용)
        this.applyStyles(newButton, this.defaultButtonStyle);

        // 마우스 이벤트 리스너 추가
        newButton.addEventListener('mouseenter', () => {
            if (!newButton.disabled) {
                this.applyStyles(newButton, { ...this.defaultButtonStyle, ...this.hoverButtonStyle });
            } else {
                // disabled 상태에서도 기본 색상 유지 (호버 효과 없음)
                this.applyStyles(newButton, this.defaultButtonStyle);
            }
        });

        newButton.addEventListener('mouseleave', () => {
            // disabled 상태와 관계없이 항상 기본 스타일 유지
            this.applyStyles(newButton, this.defaultButtonStyle);
        });

        // 포커스 이벤트
        newButton.addEventListener('focus', () => {
            if (!newButton.disabled) {
                this.applyStyles(newButton, { ...this.defaultButtonStyle, ...this.hoverButtonStyle });
            } else {
                // disabled 상태에서도 기본 색상 유지
                this.applyStyles(newButton, this.defaultButtonStyle);
            }
        });

        newButton.addEventListener('blur', () => {
            // disabled 상태와 관계없이 항상 기본 스타일 유지
            this.applyStyles(newButton, this.defaultButtonStyle);
        });

        console.log('✅ 스크린샷 버튼 이벤트 설정 완료');
    }

    /**
     * 스타일 적용 헬퍼 함수
     */
    applyStyles(element, styles) {
        Object.keys(styles).forEach(key => {
            element.style.setProperty(key, styles[key], 'important');
        });
    }

    /**
     * html2canvas 라이브러리 동적 로드
     */
    async loadHtml2Canvas() {
        if (window.html2canvas) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = () => {
                console.log('✅ html2canvas 라이브러리 로드 완료');
                resolve();
            };
            script.onerror = () => {
                console.error('❌ html2canvas 라이브러리 로드 실패');
                reject(new Error('html2canvas 라이브러리를 로드할 수 없습니다.'));
            };
            document.head.appendChild(script);
        });
    }

    /**
     * 오늘 마음 날씨 탭 스크린샷 생성 및 다운로드
     */
    async downloadTodayWeatherScreenshot() {
        if (this.isProcessing) {
            console.log('⏳ 이미 스크린샷 처리 중입니다.');
            return;
        }

        try {
            this.isProcessing = true;
            this.showProcessingIndicator();

            // html2canvas 라이브러리 확인
            await this.loadHtml2Canvas();

            if (!window.html2canvas) {
                throw new Error('html2canvas 라이브러리를 사용할 수 없습니다.');
            }

            // 스크린샷 대상 요소 찾기
            const targetElement = this.findTodayWeatherContainer();
            if (!targetElement) {
                throw new Error('오늘 마음 날씨 콘텐츠를 찾을 수 없습니다.');
            }

            // 스크린샷 생성 옵션
            const options = {
                backgroundColor: '#ffffff',
                scale: 2, // 고해상도
                useCORS: true,
                allowTaint: true,
                scrollX: 0,
                scrollY: 0,
                width: targetElement.scrollWidth,
                height: targetElement.scrollHeight,
                windowWidth: window.innerWidth,
                windowHeight: window.innerHeight,
                onclone: (clonedDoc) => {
                    // 클론된 문서에서 스타일 정리
                    this.cleanupClonedStyles(clonedDoc);
                }
            };

            console.log('📸 스크린샷 생성 시작...');
            const canvas = await window.html2canvas(targetElement, options);

            // 파일명 생성 (현재 날짜 포함)
            const today = new Date();
            const dateStr = today.toISOString().split('T')[0];
            const timeStr = today.toTimeString().split(' ')[0].replace(/:/g, '');
            const filename = `마음날씨_${dateStr}_${timeStr}.png`;

            // 다운로드 실행
            this.downloadCanvas(canvas, filename);

            console.log('✅ 스크린샷 다운로드 완료');
            this.showSuccessMessage();

        } catch (error) {
            console.error('❌ 스크린샷 생성 오류:', error);
            this.showErrorMessage(error.message);
        } finally {
            this.isProcessing = false;
            this.hideProcessingIndicator();
        }
    }

    /**
     * 오늘 마음 날씨 컨테이너 요소 찾기
     */
    findTodayWeatherContainer() {
        // 여러 가능한 선택자로 시도
        const selectors = [
            '.today-dashboard',
            '.today-emotions-container',
            '#tab-content .today-dashboard',
            '#tab-content .today-emotions-container',
            '#tab-content'
        ];

        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.offsetHeight > 0) {
                console.log(`📍 스크린샷 대상 요소 발견: ${selector}`);
                return element;
            }
        }

        console.warn('⚠️ 적절한 스크린샷 대상을 찾지 못했습니다. 전체 콘텐츠 영역을 사용합니다.');
        return document.querySelector('#tab-content') || document.body;
    }

    /**
     * 클론된 문서의 스타일 정리
     */
    cleanupClonedStyles(clonedDoc) {
        try {
            // 불필요한 요소들 숨기기
            const elementsToHide = [
                '.loading-spinner',
                '.loading-container',
                '.modal',
                '.dropdown.show',
                '.tooltip',
                '.popover'
            ];

            elementsToHide.forEach(selector => {
                const elements = clonedDoc.querySelectorAll(selector);
                elements.forEach(el => {
                    el.style.display = 'none';
                });
            });

            // 스크롤바 숨기기
            const style = clonedDoc.createElement('style');
            style.textContent = `
                * {
                    scrollbar-width: none !important;
                    -ms-overflow-style: none !important;
                }
                *::-webkit-scrollbar {
                    display: none !important;
                }
            `;
            clonedDoc.head.appendChild(style);

        } catch (error) {
            console.warn('⚠️ 클론 스타일 정리 중 오류:', error);
        }
    }

    /**
     * 캔버스를 파일로 다운로드
     */
    downloadCanvas(canvas, filename) {
        try {
            // 캔버스를 blob으로 변환
            canvas.toBlob((blob) => {
                if (!blob) {
                    throw new Error('이미지 생성에 실패했습니다.');
                }

                // 다운로드 링크 생성
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                
                // 다운로드 실행
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                // 메모리 정리
                setTimeout(() => URL.revokeObjectURL(url), 100);
                
            }, 'image/png', 1.0);
        } catch (error) {
            throw new Error('파일 다운로드 중 오류가 발생했습니다: ' + error.message);
        }
    }

    /**
     * 처리 중 표시기 표시
     */
    showProcessingIndicator() {
        const button = document.getElementById('screenshot-download-btn-unique');
        if (button) {
            button.disabled = true;
            button.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성 중...';
            
            // 색상 변경 없이 기본 스타일 유지 (disabled 상태여도 동일한 색상)
            this.applyStyles(button, this.defaultButtonStyle);
        }

        // 비침해적 알림 표시 (우상단 토스트)
        this.showToast('📸 스크린샷을 생성하고 있습니다...', 'info', 0); // 0 = 자동 제거 안함
    }

    /**
     * 처리 중 표시기 숨기기
     */
    hideProcessingIndicator() {
        const button = document.getElementById('screenshot-download-btn-unique');
        if (button) {
            button.disabled = false;
            button.innerHTML = '<i class="bx bx-download"></i> 결과 다운로드';
            
            // 기본 스타일 유지 (색상 변경 없음)
            this.applyStyles(button, this.defaultButtonStyle);
        }

        // 처리 중 토스트 제거
        const processingToast = document.getElementById('screenshot-toast');
        if (processingToast) {
            processingToast.remove();
        }
    }

    /**
     * 성공 메시지 표시
     */
    showSuccessMessage() {
        this.showToast('✅ 스크린샷이 성공적으로 다운로드되었습니다!', 'success');
    }

    /**
     * 오류 메시지 표시
     */
    showErrorMessage(message) {
        this.showToast(`❌ 스크린샷 생성 실패: ${message}`, 'error');
    }

    /**
     * 토스트 메시지 표시
     */
    showToast(message, type = 'info', duration = 3000) {
        // 기존 토스트 제거
        const existingToast = document.getElementById('screenshot-toast');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.id = 'screenshot-toast';
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10001;
            font-weight: 500;
            max-width: 400px;
            word-wrap: break-word;
            animation: slideInRight 0.3s ease-out;
        `;
        toast.textContent = message;

        // 애니메이션 스타일 추가
        if (!document.getElementById('screenshot-toast-styles')) {
            const style = document.createElement('style');
            style.id = 'screenshot-toast-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(toast);

        // 지정된 시간 후 자동 제거 (0이면 자동 제거 안함)
        if (duration > 0) {
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.style.animation = 'slideInRight 0.3s ease-out reverse';
                    setTimeout(() => toast.remove(), 300);
                }
            }, duration);
        }
    }
}

// 전역 인스턴스 생성
window.todayWeatherScreenshot = new TodayWeatherScreenshot();

/**
 * 스크린샷 다운로드 함수 (전역 함수로 노출)
 */
window.downloadTodayWeatherScreenshot = function() {
    if (window.todayWeatherScreenshot) {
        window.todayWeatherScreenshot.downloadTodayWeatherScreenshot();
    } else {
        console.error('❌ 스크린샷 모듈이 초기화되지 않았습니다.');
    }
};

/**
 * 즉시 버튼 이벤트 설정 함수 (전역 함수로 노출)
 */
window.setupScreenshotButtonNow = function() {
    if (window.todayWeatherScreenshot) {
        // 새로운 탭 렌더링이므로 플래그 리셋
        window.todayWeatherScreenshot.buttonSetupComplete = false;
        return window.todayWeatherScreenshot.findAndSetupButton();
    }
    return false;
};

console.log('✅ 오늘 마음 날씨 스크린샷 모듈 로드 완료');
