// 성격돋보기 추천 활동(학생용) 텍스트 파싱·포맷팅의 순수 함수들.
// personality-module.js가 갖고 있던 로직을 그대로 옮긴 것이다. window.t 호출은 매개변수로
// 주입받는다(없으면 한국어 기본값 사용 — 기존 동작과 동일).

export function getFallbackRecommendations(currentLanguage) {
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
  }
  return `
🎨 만들기와 그리기: 그림 그리기나 만들기를 통해 자신의 생각을 표현하는 활동이 좋아요.
🏃 몸을 움직이는 놀이: 친구들과 함께하는 운동이나 댄스 활동을 추천해요.
📚 재미있는 공부법: 관심 있는 주제의 책을 읽고 친구들과 토론하는 방법을 시도해보세요.
`;
}

// AI가 "[제목N] ... [설명N] ..." 형식으로 생성한 자연어 응답에서 활동 제목/설명 추출.
export function parsePersonalityRecommendation(text) {
  const activities = [];
  const sections = text.split('[제목');

  for (let i = 1; i < Math.min(sections.length, 4); i++) {
    const section = sections[i];
    const titleMatch = section.match(/^(\d+)\]\s*(.+)/);
    const descMatch = section.match(/\[설명\d+\]\s*([^[]+)/);

    if (titleMatch && descMatch) {
      const title = titleMatch[2].trim();
      const description = descMatch[1].replace(/[^\S\r\n]+/g, ' ').trim();

      activities.push({ title, description });
    }
  }

  return activities;
}

// 활동 설명을 요약 1문장 + 포인트 목록(최대 3개)으로 구조화한 HTML.
export function formatActivityContent(description) {
  if (!description) return '<p class="activity-summary">재미있는 활동을 통해 성장해보세요!</p>';

  const sentences = description.split(/[.!?]/).filter((s) => s.trim().length > 10);

  if (sentences.length <= 1) {
    return `<p class="activity-summary">${description}</p>`;
  }

  const summary = sentences[0].trim() + '.';
  const points = sentences.slice(1, 4).map((s) => s.trim()).filter((s) => s.length > 5);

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

const DEFAULT_CATEGORIES = [
  { icon: '🎨', category: '예술\n활동', theme: 'creative' },
  { icon: '🏃', category: '신체\n활동', theme: 'emotion' },
  { icon: '📚', category: '재미있는\n공부법', theme: 'communication' },
];
const DEFAULT_TITLES = ['나만의 창의 만들기', '재미있는 몸놀이', '맞춤형 학습법'];
const DEFAULT_DESCRIPTIONS = [
  '색칠하기, 만들기, 그리기 등 창의적인 활동을 통해 상상력을 키워보세요.',
  '춤추기, 게임하기, 운동하기 등 몸을 움직이는 재미있는 놀이를 해보세요.',
  '퀴즈, 독서, 실험 등 재미있는 방법으로 새로운 것을 배워보세요.',
];

// 추천 활동 텍스트를 3열 카드 HTML로. t는 window.t와 동일한 시그니처(없으면 한국어 기본값).
export function formatRecommendationCards(text, t) {
  if (!text) return '';

  const categories = t
    ? [
      { icon: '🎨', category: t('personality.recommendations.categories.creative'), theme: 'creative' },
      { icon: '🏃', category: t('personality.recommendations.categories.physical'), theme: 'emotion' },
      { icon: '📚', category: t('personality.recommendations.categories.learning'), theme: 'communication' },
    ]
    : DEFAULT_CATEGORIES;

  const activities = parsePersonalityRecommendation(text);

  const defaultTitles = t
    ? [
      t('personality.recommendations.defaultTitles.creative'),
      t('personality.recommendations.defaultTitles.physical'),
      t('personality.recommendations.defaultTitles.learning'),
    ]
    : DEFAULT_TITLES;

  const defaultDescriptions = t
    ? [
      t('personality.recommendations.defaultDescriptions.creative'),
      t('personality.recommendations.defaultDescriptions.physical'),
      t('personality.recommendations.defaultDescriptions.learning'),
    ]
    : DEFAULT_DESCRIPTIONS;

  while (activities.length < 3) {
    const index = activities.length;
    activities.push({ title: defaultTitles[index], description: defaultDescriptions[index] });
  }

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
