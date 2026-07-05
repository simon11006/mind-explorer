// teacher/t-screenshot-module.js Phase P 이전 — "오늘 마음 날씨" 탭 스크린샷 다운로드.
// 원본 로직 그대로(html2canvas 옵션/파일명 포맷/토스트 문구 불변). 버튼 이벤트 부착은
// 더 이상 필요 없어 제거했다: 원본은 React가 그린 버튼을 MutationObserver+setInterval로
// 찾아 cloneNode(true)+replaceChild로 "새 버튼"을 만들어 이벤트를 붙였는데, 이 교체가
// React의 내부 fiber 참조를 끊어버려 실제로는 버튼의 onClick(React가 붙인 진짜 핸들러)이
// 조용히 무력화돼 있었다(2026-07-05 라이브로 확인: 클릭해도 downloadTodayWeatherScreenshot이
// 전혀 호출되지 않음 — 이전부터 있던 회귀, 이번 이전으로 같이 고쳐짐). React가 버튼을
// 직접 그리고 onClick으로 바로 이 함수를 부르므로 그 부착 메커니즘 자체가 불필요해졌다.

let isProcessing = false;

async function loadHtml2Canvas() {
  if (window.html2canvas) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('html2canvas 라이브러리를 로드할 수 없습니다.'));
    document.head.appendChild(script);
  });
}

function findTodayWeatherContainer() {
  const selectors = [
    '.today-dashboard',
    '.today-emotions-container',
    '#tab-content .today-dashboard',
    '#tab-content .today-emotions-container',
    '#tab-content',
  ];
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element && element.offsetHeight > 0) return element;
  }
  return document.querySelector('#tab-content') || document.body;
}

function cleanupClonedStyles(clonedDoc) {
  try {
    const elementsToHide = ['.loading-spinner', '.loading-container', '.modal', '.dropdown.show', '.tooltip', '.popover'];
    elementsToHide.forEach((selector) => {
      clonedDoc.querySelectorAll(selector).forEach((el) => { el.style.display = 'none'; });
    });

    const style = clonedDoc.createElement('style');
    style.textContent = `
      * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
      *::-webkit-scrollbar { display: none !important; }
    `;
    clonedDoc.head.appendChild(style);
  } catch (error) {
    console.warn('⚠️ 클론 스타일 정리 중 오류:', error);
  }
}

function downloadCanvas(canvas, filename) {
  try {
    canvas.toBlob((blob) => {
      if (!blob) throw new Error('이미지 생성에 실패했습니다.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 100);
    }, 'image/png', 1.0);
  } catch (error) {
    throw new Error('파일 다운로드 중 오류가 발생했습니다: ' + error.message);
  }
}

function showToast(message, type = 'info', duration = 3000) {
  const existingToast = document.getElementById('screenshot-toast');
  if (existingToast) existingToast.remove();

  const toast = document.createElement('div');
  toast.id = 'screenshot-toast';
  toast.style.cssText = `
    position: fixed; top: 20px; right: 20px;
    background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
    color: white; padding: 12px 20px; border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 10001;
    font-weight: 500; max-width: 400px; word-wrap: break-word;
    animation: slideInRight 0.3s ease-out;
  `;
  toast.textContent = message;

  if (!document.getElementById('screenshot-toast-styles')) {
    const style = document.createElement('style');
    style.id = 'screenshot-toast-styles';
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'slideInRight 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
      }
    }, duration);
  }
}

function showProcessingIndicator() {
  const button = document.getElementById('screenshot-download-btn-unique');
  if (button) {
    button.disabled = true;
    button.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성 중...';
  }
  showToast('📸 스크린샷을 생성하고 있습니다...', 'info', 0);
}

function hideProcessingIndicator() {
  const button = document.getElementById('screenshot-download-btn-unique');
  if (button) {
    button.disabled = false;
    button.innerHTML = '<i class="bx bx-download"></i> 결과 다운로드';
  }
  const processingToast = document.getElementById('screenshot-toast');
  if (processingToast) processingToast.remove();
}

export async function downloadTodayWeatherScreenshot() {
  if (isProcessing) return;

  try {
    isProcessing = true;
    showProcessingIndicator();

    await loadHtml2Canvas();
    if (!window.html2canvas) {
      throw new Error('html2canvas 라이브러리를 사용할 수 없습니다.');
    }

    const targetElement = findTodayWeatherContainer();
    if (!targetElement) {
      throw new Error('오늘 마음 날씨 콘텐츠를 찾을 수 없습니다.');
    }

    const options = {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      allowTaint: true,
      scrollX: 0,
      scrollY: 0,
      width: targetElement.scrollWidth,
      height: targetElement.scrollHeight,
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      onclone: (clonedDoc) => cleanupClonedStyles(clonedDoc),
    };

    const canvas = await window.html2canvas(targetElement, options);

    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const timeStr = today.toTimeString().split(' ')[0].replace(/:/g, '');
    const filename = `마음날씨_${dateStr}_${timeStr}.png`;

    downloadCanvas(canvas, filename);
    showToast('✅ 스크린샷이 성공적으로 다운로드되었습니다!', 'success');
  } catch (error) {
    console.error('❌ 스크린샷 생성 오류:', error);
    showToast(`❌ 스크린샷 생성 실패: ${error.message}`, 'error');
  } finally {
    isProcessing = false;
    hideProcessingIndicator();
  }
}
