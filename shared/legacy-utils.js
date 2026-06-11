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
function formatDate(date) {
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
function getCurrentDate() {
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
function getEmotionIcon(emotion) {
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
function getEmotionCategory(emotion) {
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];
    
    if (positiveEmotions.includes(emotion)) {
        return 'positive';
    } else if (negativeEmotions.includes(emotion)) {
        return 'negative';
    } else {
        return 'neutral';
    }
}

// getStudentEmoji — 승자 출처: teacher/t-counseling.js
function getStudentEmoji(studentNumber) {
    const emojis = ['👦', '👧', '🧒', '👶', '🙋‍♂️', '🙋‍♀️', '👨‍🎓', '👩‍🎓'];
    return emojis[parseInt(studentNumber) % emojis.length];
}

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
