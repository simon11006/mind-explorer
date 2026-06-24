// AI 인사이트 텍스트의 마크다운형 표기를 HTML로 변환하는 순수 함수.
// student-dashboard.js의 processMarkdownToHtml()을 그대로 옮긴 것이다(콘솔 로그만 호출부에 남김).

export function processMarkdownToHtml(text) {
  if (!text) return text;

  let processed = text;

  // 1. 볼드 마크다운 처리 (**텍스트** → <strong>텍스트</strong>)
  processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // 2. 이탤릭 마크다운 처리는 볼드 처리 후 남은 단일 * 패턴에서만 처리
  // (간단하게 처리하여 브라우저 호환성 확보)
  processed = processed.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  // 3. 언어별 특정 키워드 패턴 처리 (마크다운이 누락된 경우 대비)
  const keywordPatterns = [
    // 한국어
    { pattern: /재미있는 발견:/g, replacement: '<strong>재미있는 발견:</strong>' },
    { pattern: /너의 감정 슈퍼파워:/g, replacement: '<strong>너의 감정 슈퍼파워:</strong>' },
    { pattern: /다음에 시도해볼 활동:/g, replacement: '<strong>다음에 시도해볼 활동:</strong>' },
    { pattern: /감정 분석 결과:/g, replacement: '<strong>감정 분석 결과:</strong>' },
    { pattern: /주요 패턴:/g, replacement: '<strong>주요 패턴:</strong>' },
    { pattern: /권장사항:/g, replacement: '<strong>권장사항:</strong>' },

    // 영어
    { pattern: /Interesting Discovery:/g, replacement: '<strong>Interesting Discovery:</strong>' },
    { pattern: /Your Emotion Superpower:/g, replacement: '<strong>Your Emotion Superpower:</strong>' },
    { pattern: /Activity to Try Next:/g, replacement: '<strong>Activity to Try Next:</strong>' },
    { pattern: /Emotion Analysis:/g, replacement: '<strong>Emotion Analysis:</strong>' },
    { pattern: /Key Patterns:/g, replacement: '<strong>Key Patterns:</strong>' },
    { pattern: /Recommendations:/g, replacement: '<strong>Recommendations:</strong>' },

    // 태국어
    { pattern: /การค้นพบที่น่าสนใจ:/g, replacement: '<strong>การค้นพบที่น่าสนใจ:</strong>' },
    { pattern: /พลังพิเศษด้านอารมณ์ของเธอ:/g, replacement: '<strong>พลังพิเศษด้านอารมณ์ของเธอ:</strong>' },
    { pattern: /กิจกรรมที่ควรลองต่อไป:/g, replacement: '<strong>กิจกรรมที่ควรลองต่อไป:</strong>' },
  ];

  // 키워드 패턴 적용 (이미 <strong> 태그가 있는 경우 중복 처리 방지)
  keywordPatterns.forEach(({ pattern, replacement }) => {
    processed = processed.replace(pattern, (match) => {
      // 이미 <strong> 태그로 감싸져 있는지 확인
      return processed.includes(`<strong>${match}</strong>`) ? match : replacement;
    });
  });

  // 4. 숫자가 포함된 제목 패턴 처리 (1. 텍스트, 2. 텍스트 등)
  processed = processed.replace(/^(\d+\.\s+)(.+)$/gm, '$1<strong>$2</strong>');

  // 5. 콜론으로 끝나는 제목 패턴 처리 (단, 이미 strong 태그가 있는 경우 제외)
  processed = processed.replace(/^([^<>\n]+:)(?!\s*<\/strong>)/gm, (match, p1) => {
    // 이미 strong 태그가 있는지 확인
    if (processed.includes(`<strong>${p1}</strong>`)) {
      return match;
    }
    return `<strong>${p1}</strong>`;
  });

  return processed;
}
