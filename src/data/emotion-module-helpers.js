// emotion-module.js의 작은 순수 헬퍼 함수들. 그대로 옮긴 것이다.

export function formatDateFromDateObject(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 로컬 시간 기준 ISO 형식 문자열(한국 시간대 +09:00 명시 — 원본 그대로).
export function formatDateTimeFromDateObject(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  const seconds = String(dateObj.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+09:00`;
}

// dateString: 상담 예정일, currentLanguage: window.I18n.currentLanguage
export function formatCounselingDate(dateString, currentLanguage) {
  const date = new Date(dateString);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  today.setHours(0, 0, 0, 0);
  tomorrow.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);

  if (date.getTime() === today.getTime()) {
    if (currentLanguage === 'en') return 'Today';
    if (currentLanguage === 'th') return 'วันนี้';
    return '오늘';
  } else if (date.getTime() === tomorrow.getTime()) {
    if (currentLanguage === 'en') return 'Tomorrow';
    if (currentLanguage === 'th') return 'พรุ่งนี้';
    return '내일';
  } else {
    if (currentLanguage === 'en') {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${monthNames[date.getMonth()]} ${date.getDate()}`;
    } else if (currentLanguage === 'th') {
      const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
        'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return `${date.getDate()} ${thaiMonths[date.getMonth()]}`;
    } else {
      return `${date.getMonth() + 1}월 ${date.getDate()}일`;
    }
  }
}

// emotionsCatalog: emotion-module.js의 module-level `emotions` 배열.
export function getEmotionsForGrade(grade, emotionsCatalog) {
  return emotionsCatalog.filter((emotion) => emotion.grades.includes(grade));
}

export function detectInappropriateContent(message) {
  const content = message.toLowerCase();

  const koreanBadWords = [
    '시발', '씨발', '개새끼', '병신', '바보', '멍청이', '죽어', '꺼져',
    '닥쳐', '엿먹어', '좆', '씹', '개놈', '년', '지랄', '미친',
  ];

  const englishBadWords = [
    'fuck', 'shit', 'damn', 'bitch', 'asshole', 'stupid', 'idiot',
    'die', 'kill', 'hate', 'shut up',
  ];

  const thaiBadWords = [
    'ไอ้', 'เหี้ย', 'สัส', 'ควาย', 'บ้า', 'โง่', 'ตาย', 'หุบปาก',
  ];

  const allBadWords = [...koreanBadWords, ...englishBadWords, ...thaiBadWords];

  const violentWords = [
    '때리', '죽이', '자살', '칼', '총', 'suicide', 'kill myself', 'hurt',
    'ฆ่า', 'ตาย', 'ทำร้าย',
  ];

  let detected = false;
  let type = '';

  for (const word of allBadWords) {
    if (content.includes(word)) {
      detected = true;
      type = 'profanity';
      break;
    }
  }

  if (!detected) {
    for (const word of violentWords) {
      if (content.includes(word)) {
        detected = true;
        type = 'violence';
        break;
      }
    }
  }

  return { detected, type, message };
}

export function analyzeConversationPattern(messages, language) {
  if (!messages || messages.length === 0) return '';

  const userMessages = messages.filter((msg) => msg.role === 'user');
  const aiMessages = messages.filter((msg) => msg.role === 'ai');

  const topics = [];
  const emotions = [];
  const questions = [];

  userMessages.forEach((msg) => {
    const content = msg.content.toLowerCase();

    if (content.includes('슬프') || content.includes('sad') || content.includes('เศร้า')) emotions.push('슬픔');
    if (content.includes('화나') || content.includes('angry') || content.includes('โกรธ')) emotions.push('화남');
    if (content.includes('기쁘') || content.includes('happy') || content.includes('ดีใจ')) emotions.push('기쁨');
    if (content.includes('무서') || content.includes('scared') || content.includes('กลัว')) emotions.push('두려움');

    if (content.includes('친구') || content.includes('friend') || content.includes('เพื่อน')) topics.push('친구관계');
    if (content.includes('학교') || content.includes('school') || content.includes('โรงเรียน')) topics.push('학교생활');
    if (content.includes('가족') || content.includes('family') || content.includes('ครอบครัว')) topics.push('가족');
    if (content.includes('공부') || content.includes('study') || content.includes('เรียน')) topics.push('학습');
  });

  aiMessages.forEach((msg) => {
    if (msg.content.includes('?') || msg.content.includes('어때') || msg.content.includes('어떤')) {
      questions.push(msg.content);
    }
  });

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

const ALLERGY_MAP = {
  1: '난류', 2: '우유', 3: '메밀', 4: '땅콩', 5: '대두',
  6: '밀', 7: '고등어', 8: '게', 9: '새우', 10: '돼지고기',
  11: '복숭아', 12: '토마토', 13: '아황산류', 14: '호두',
  15: '닭고기', 16: '쇠고기', 17: '오징어', 18: '조개류', 19: '잣',
};

// 급식 메뉴 텍스트에서 알레르기 번호를 추출(정렬된 숫자 배열). DOM 렌더링은 호출부 소유.
export function extractAllergyNumbers(meals) {
  const used = new Set();
  meals.forEach((meal) => {
    (meal.menu || []).forEach((item) => {
      const matches = item.match(/\(([\d.]+)\)/g) || [];
      matches.forEach((m) => {
        m.replace(/[()]/g, '').split('.').forEach((n) => {
          const num = n.trim();
          if (num && ALLERGY_MAP[num]) used.add(num);
        });
      });
      (item.match(/\b(\d{1,2})\./g) || []).forEach((m) => {
        const num = m.replace('.', '');
        if (ALLERGY_MAP[num]) used.add(num);
      });
    });
  });

  return Array.from(used).sort((a, b) => parseInt(a) - parseInt(b));
}

export function getAllergyName(num) {
  return ALLERGY_MAP[num];
}
