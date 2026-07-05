// 파일: src/app/legacy-utils-classic.js (Phase P: shared/legacy-utils.js에서 이전, 로직 동일)
import { emotionCategoryOf } from '../data/emotion-catalog.js';
import { checkSessionEmergency, checkAISeverityLevel, getEmergencyAnalysis } from '../data/ai-chat-safety.js';
import { getStudentRecentEmotion, evaluateStudentStatus } from '../data/student-status-legacy.js';

/*
 * 공용 레거시 유틸 (클래식 <script>, index.html에서 "맨 처음" 로드).
 *
 * 배경: 같은 이름의 top-level 함수가 여러 파일에 복붙돼 있었다. 클래식 스크립트에서는
 *       전역 함수가 "마지막에 로드된 정의"로 덮어써지므로, 실제로는 그 마지막 로드본(승자)
 *       하나만 모든 호출에서 쓰이고 있었다(나머지는 죽은 코드).
 * 정책: 그 "승자" 본문을 여기 한 곳에 두고 각 파일의 사본을 제거한다. 이 파일이 가장 먼저
 *       로드되므로 모든 후속 스크립트(로드시점·상호작용시점 모두)에서 항상 사용 가능하다.
 * 동작 보존: 통합 전에도 전역에서 쓰이던 값이 바로 이 승자 버전이다 → 동작 변화 없음.
 *
 * 각 함수 옆에 원래 "승자" 출처 파일을 적어둔다.
 */

// formatDate — 승자 출처: teacher/t-resource-share.js (가장 늦게 로드되던 정의)
export function formatDate(date) {
    if (!date) return '-';

    try {
        let d;

        // Firestore Timestamp인 경우
        if (date && typeof date.toDate === 'function') {
            d = date.toDate();
        }
        // 이미 Date 객체인 경우
        else if (date instanceof Date) {
            d = date;
        }
        // 문자열이나 숫자인 경우
        else {
            d = new Date(date);
        }

        // 유효하지 않은 날짜인지 확인
        if (isNaN(d.getTime())) {
            console.warn('Invalid date:', date);
            return '-';
        }

        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    } catch (error) {
        console.error('Date formatting error:', error, date);
        return '-';
    }
}

// getCurrentDate — 승자 출처: teacher/t-counseling.js
export function getCurrentDate() {
    const now = new Date();
    // 로컬 시간대로 변환하여 날짜 오차 방지
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// formatDateKorean — 승자 출처: teacher/t-counseling.js
function formatDateKorean(date) {
    const d = new Date(date);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

// getCurrentDateTime — 승자 출처: worry-module.js
function getCurrentDateTime() {
    const now = new Date();
    return now.toISOString(); // ISO 형식으로 저장 (정확한 정렬을 위해)
}

// getTodayDate — 승자 출처: teacher/t-today.js
function getTodayDate() {
    const now = new Date();
    // 한국 시간대로 변환 (UTC+9)
    const koreaTime = new Date(now.getTime() + (9 * 60 * 60 * 1000));
    return koreaTime.toISOString().split('T')[0];
}

// getCurrentTime — 승자 출처: teacher/t-counseling.js
function getCurrentTime() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

// formatTestDate — 승자 출처: teacher/t-students-main.js
function formatTestDate(dateString) {
    // 🔧 유효하지 않은 날짜 처리
    if (!dateString) {
        return '날짜 미상';
    }
    
    const date = new Date(dateString);
    
    // 🔧 유효한 날짜인지 확인
    if (isNaN(date.getTime())) {
        console.warn('유효하지 않은 날짜:', dateString);
        return '날짜 미상';
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
}

// getEmotionIcon — 승자 출처: teacher/t-counseling.js
export function getEmotionIcon(emotion) {
    const icons = {
        // 기존 9개 감정
        '행복해': '😊',
        '편안해': '😌',
        '기대돼': '😃',
        '지루해': '😑',
        '궁금해': '🤔',
        '피곤해': '😴',
        '슬퍼': '😢',
        '화가 나': '😠',
        '걱정돼': '😰',
        
        // 새로운 3개 감정 (5-6학년용)
        '뿌듯해': '😎',
        '고민돼': '🤷‍♀️',
        '외로워': '😔'
    };
    return icons[emotion] || '😐';
}

// getEmotionColor — 승자 출처: teacher/t-main.js
function getEmotionColor(emotion) {
    const colors = {
        // 기존 9개 감정 색상
        '행복해': '#FFD700',      // 노란색 (학생용과 동일)
        '편안해': '#90EE90',      // 연한 초록색 (학생용과 동일)
        '기대돼': '#FF69B4',      // 분홍색 (학생용과 동일)
        '지루해': '#808080',      // 회색 (학생용과 동일)
        '궁금해': '#9370DB',      // 보라색 (학생용과 동일)
        '피곤해': '#FFA07A',      // 연한 주황색 (학생용과 동일)
        '슬퍼': '#4682B4',        // 파란색 (학생용과 동일)
        '화가 나': '#DC143C',     // 빨간색 (학생용과 동일)
        '걱정돼': '#708090',      // 청회색 (학생용과 동일)
        
        // 새로운 3개 감정 색상 (5-6학년용)
        '뿌듯해': '#FF8C00',      // 진한 주황색 (성취감)
        '고민돼': '#DDA0DD',      // 연한 보라색 (고민)
        '외로워': '#B0C4DE'       // 연한 파란색 (외로움)
    };
    return colors[emotion] || '#808080';
}

// getEmotionCategory — 승자 출처: teacher/t-students-main.js
export function getEmotionCategory(emotion) {
    return emotionCategoryOf(emotion);
}

// getStudentEmoji — 승자 출처: teacher/t-counseling.js
export function getStudentEmoji(studentNumber) {
    const emojis = ['👦', '👧', '🧒', '👶', '🙋‍♂️', '🙋‍♀️', '👨‍🎓', '👩‍🎓'];
    return emojis[parseInt(studentNumber) % emojis.length];
}

// parseStudentId — 유일한 정의처: teacher/t-today.js (중복 없음, 다른 화면 참조 0)
export function parseStudentId(studentId) {
    const parts = studentId.split('_');
    return {
        school: parts[0] || '',
        grade: parts[1] || '',
        class: parts[2] || '',
        number: parts[3] || ''
    };
}

// checkSessionEmergency/checkAISeverityLevel/getEmergencyAnalysis — 원래 정의처:
// teacher/t-today.js (중복 없음). 실제 로직은 src/data/ai-chat-safety.js로 이전.
export { checkSessionEmergency, checkAISeverityLevel, getEmergencyAnalysis };

// getStudentRecentEmotion/evaluateStudentStatus — 원래 정의처: teacher/t-students-main.js.
// teacher/t-students-detail.js가 bare 식별자로 참조하므로 그대로 유지, 실제 로직은
// src/data/student-status-legacy.js로 이전.
export { getStudentRecentEmotion, evaluateStudentStatus };

// getAvatarIcon — 승자 출처: teacher/t-counseling.js
function getAvatarIcon(avatarType) {
    const avatarMap = {
        'boy': '👦',
        'girl': '👧', 
        'child': '🧒',
        'baby': '👶',
        'student-boy': '👨‍🎓',
        'student-girl': '👩‍🎓',
        'default': '🧒'
    };
    return avatarMap[avatarType] || avatarMap['default'];
}

// getTimeOptions — 승자 출처: teacher/t-counseling.js
function getTimeOptions() {
    const options = [];

    // 08:30부터 17:00까지, 5분 단위
    for (let hour = 8; hour <= 17; hour++) {
        // 시작 분 설정 (8시는 30분부터, 나머지는 0분부터)
        let startMinute = (hour === 8) ? 30 : 0;
        // 끝 분 설정 (17시는 0분까지, 나머지는 55분까지)
        let endMinute = (hour === 17) ? 0 : 55;

        for (let minute = startMinute; minute <= endMinute; minute += 5) {
            const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
            options.push(`<option value="${timeStr}">${timeStr}</option>`);
        }
    }

    return options.join('');
}

// generateDataHash — 승자 출처: teacher/t-relationship.js
function generateDataHash() {
    if (!TeacherRelationship.sociogramData) return null;
    
    const data = {
        nodes: TeacherRelationship.sociogramData.nodes?.length || 0,
        links: TeacherRelationship.sociogramData.links?.length || 0,
        timestamp: Date.now()
    };
    
    return JSON.stringify(data);
}

// formatAIAnalysisText — 승자 출처: teacher/t-today.js
function formatAIAnalysisText(text) {
    // 텍스트를 문단으로 분리
    const paragraphs = text.split('\n').filter(p => p.trim().length > 0);
    
    return paragraphs.map(paragraph => {
        // 굵은 텍스트나 특수 형식 처리
        const formattedParagraph = paragraph
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')  // **텍스트** -> <strong>텍스트</strong>
            .replace(/\*(.*?)\*/g, '<em>$1</em>');  // *텍스트* -> <em>텍스트</em>
        
        return `<p class="analysis-paragraph">${formattedParagraph}</p>`;
    }).join('');
}

// showLoading — 승자 출처: teacher/t-students-detail.js
function showLoading(message = '처리 중...') {
    const loadingEl = document.getElementById('loading');
    const loadingText = document.getElementById('loading-text');

    if (loadingEl && loadingText) {
        loadingText.textContent = message;
        loadingEl.classList.remove('hidden');
    }
}

// hideLoading — 승자 출처: teacher/t-students-detail.js
function hideLoading() {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.add('hidden');
    }
}

// showNotification — 승자 출처: teacher/t-teacher-management.js
function showNotification(message, type = 'info') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) existingNotification.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) notification.remove();
    }, 3000);
}

// showNoDataMessage — 승자 출처: teacher/t-relationship.js
function showNoDataMessage() {
    // 중복 메시지 방지: 하나의 통합된 메시지만 표시 (교우관계 탭에서만)
    const tabMainContent = document.querySelector('.relationship-container .tab-main-content');
    if (!tabMainContent) return;
    
    // 전체 콘텐츠를 하나의 메시지로 대체 (중복 방지)
    tabMainContent.innerHTML = `
        <div style="text-align: center; padding: 60px 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin: 20px;">
            <div style="font-size: 48px; margin-bottom: 16px;">📊</div>
            <h3 style="color: #6b7280; margin-bottom: 12px; font-size: 18px;">검사 기록이 없습니다</h3>
            <p style="color: #9ca3af; margin: 0; font-size: 14px;">
                아직 실시된 교우관계 검사 기록이 없습니다.<br>
                학생들이 검사를 완료한 후 다시 확인해주세요.
            </p>
        </div>
    `;
    
    // 상세 분석 섹션도 완전히 숨기기
    const detailedAnalysisSection = document.querySelector('.detailed-analysis-section');
    if (detailedAnalysisSection) {
        detailedAnalysisSection.style.display = 'none';
        console.log('🔒 상세 분석 섹션 숨김 처리');
    }
}

// goBackToStudentList — 승자 출처: teacher/t-students-detail.js
function goBackToStudentList() {
    // 교사 대시보드의 현재 탭을 'students'로 설정
    if (window.TeacherDashboard) {
        window.TeacherDashboard.currentTab = 'students';
    }
    
    // 모든 탭 버튼의 active 상태 초기화
    const tabButtons = document.querySelectorAll('.teacher-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
        // 학생 관리 탭 버튼만 active로 설정
        if (btn.dataset.tab === 'students') {
            btn.classList.add('active');
        }
    });
    
    // 학생 관리 탭 콘텐츠 렌더링
    renderStudentsTab();
}

// ESM 전환 시 클래식 스크립트의 암묵적 전역 누출(top-level function → window.X)을
// 대체하기 위한 명시적 노출. 동작 동일(기존에도 window.X로 항상 접근 가능했음).
window.formatDate = formatDate;
window.getCurrentDate = getCurrentDate;
window.formatDateKorean = formatDateKorean;
window.getCurrentDateTime = getCurrentDateTime;
window.getTodayDate = getTodayDate;
window.getCurrentTime = getCurrentTime;
window.formatTestDate = formatTestDate;
window.getEmotionIcon = getEmotionIcon;
window.getEmotionColor = getEmotionColor;
window.getEmotionCategory = getEmotionCategory;
window.getStudentEmoji = getStudentEmoji;
window.parseStudentId = parseStudentId;
window.checkSessionEmergency = checkSessionEmergency;
window.checkAISeverityLevel = checkAISeverityLevel;
window.getEmergencyAnalysis = getEmergencyAnalysis;
window.getStudentRecentEmotion = getStudentRecentEmotion;
window.evaluateStudentStatus = evaluateStudentStatus;
window.getAvatarIcon = getAvatarIcon;
window.getTimeOptions = getTimeOptions;
window.generateDataHash = generateDataHash;
window.formatAIAnalysisText = formatAIAnalysisText;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.showNotification = showNotification;
window.showNoDataMessage = showNoDataMessage;
window.goBackToStudentList = goBackToStudentList;
