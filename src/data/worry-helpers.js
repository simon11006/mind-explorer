// 걱정거리 게시판(worry-module.js)의 작은 순수 헬퍼 함수들. 그대로 옮긴 것이다.
// emotionTags 배열은 worry-module.js 여러 곳에서 화면 렌더링에 쓰여서 그대로 두고,
// 매개변수로 주입받는다.

export function getEmotionTagById(tagId, tags) {
  let tag = tags.find((t) => t.id === tagId);

  if (!tag) {
    const legacyTags = {
      happy: { id: 'happy', name: '기쁨', icon: '😊', color: '#FFD700' },
      excited: { id: 'excited', name: '설렘', icon: '😃', color: '#00CED1' },
      annoyed: { id: 'annoyed', name: '짜증', icon: '😤', color: '#8B0000' },
      embarrassed: { id: 'embarrassed', name: '당황', icon: '😳', color: '#FF69B4' },
      stressed: { id: 'stressed', name: '스트레스', icon: '😩', color: '#B22222' },
      confused: { id: 'confused', name: '혼란', icon: '😕', color: '#CD853F' },
    };
    tag = legacyTags[tagId];
  }

  return tag || tags[0];
}

// now는 "오늘"/"어제" 판정에 쓰이는 기준 시각(기본값: 현재 시각).
export function formatDateFriendly(dateString, now = new Date()) {
  if (!dateString) return '';

  const date = new Date(dateString);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.getTime() === today.getTime()) {
    return '오늘';
  } else if (date.getTime() === yesterday.getTime()) {
    return '어제';
  } else {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
