// 교사용 성격돋보기 AI 종합분석 텍스트 파서. personality-module.js의 parseAIAnalysis()를
// 그대로 옮긴 것이다(진행 상태 console.log만 제거 — 기능에 영향 없음). 4개 섹션
// (전체적인 성격특성/교실에서 예상되는 모습/성장가능성과 지원방향/가정연계 지원방안)을
// 마크다운 굵게 표시 또는 평문 둘 다 허용하는 정규식으로 추출하고, 실패 시 안내 문구로 채운다.

const DEFAULT_SECTION_TEXT = 'AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.';
const DEFAULT_FAMILY_SUPPORT = [
  '가정에서도 학교와 일관된 접근 방식을 유지해주세요.',
  '학생의 성격 특성을 이해하고 강점을 격려해주세요.',
  '규칙적인 생활 습관과 충분한 휴식 시간을 제공해주세요.',
  '학생과의 충분한 대화 시간을 갖고 감정을 공유해주세요.',
];

function extractNumberedSection(text, number, titlePattern, nextNumber) {
  const nextBoundary = nextNumber
    ? `(?=\\n\\s*(?:#{1,6}\\s*)?(?:\\*\\*)?${nextNumber}\\.)`
    : '$';
  const pattern = new RegExp(
    `(?:^|\\n)\\s*(?:#{1,6}\\s*)?(?:\\*\\*)?${number}\\.\\s*${titlePattern}(?:\\*\\*)?\\s*\\n?([\\s\\S]*?)${nextBoundary}`,
    'i',
  );
  return text.match(pattern)?.[1]?.trim() || '';
}

function parseFamilySupportItems(familyContent) {
  const supportItems = [];
  const itemMatches = familyContent.match(/\d+\.\s*[\*]*[^*\n]*[\*]*[\s\S]*?(?=\d+\.\s*[\*]*|$)/g);

  if (itemMatches && itemMatches.length > 0) {
    itemMatches.forEach((item) => {
      let titleMatch = item.match(/\d+\.\s*\*\*([^*]+)\*\*/);
      if (!titleMatch) {
        titleMatch = item.match(/\d+\.\s*([^\n-]+)/);
      }
      const title = titleMatch ? titleMatch[1].trim() : '';

      const reasonMatch = item.match(/[−-]\s*이유[:\s]*([^\n-]+(?:\n(?!\s*[−-])[^\n-]*)*)/i);
      const reason = reasonMatch ? reasonMatch[1].trim() : '';

      const methodMatch = item.match(/[−-]\s*실행방법[:\s]*([^\n-]+(?:\n(?!\s*[−-])[^\n-]*)*)/i);
      const method = methodMatch ? methodMatch[1].trim() : '';

      if (title) {
        let fullItem = title;
        if (reason) fullItem += `\n• 이유: ${reason}`;
        if (method) fullItem += `\n• 실행방법: ${method}`;

        if (!reason && !method) {
          const descMatch = item.match(/\d+\.\s*[^:\n]+[:\s]*([^\n]+(?:\n[^\d][^\n]*)*)/);
          if (descMatch) {
            fullItem = title + '\n• ' + descMatch[1].trim();
          }
        }

        supportItems.push(fullItem);
      }
    });
  }

  if (supportItems.length > 0) {
    return supportItems.slice(0, 3);
  }

  // 새 형식으로 파싱이 안되면 줄 단위 폴백 방식 사용
  return familyContent
    .split(/\n/)
    .filter((line) => line.trim().match(/^\d+\.|\-|•/) && line.trim().length > 10)
    .map((s) => s.replace(/^\d+\.|\-|•/, '').trim())
    .slice(0, 3);
}

export function parseAIAnalysis(analysisText) {
  const result = {
    overallPersonality: '',
    classroomBehavior: '',
    growthPotential: '',
    familySupport: [],
  };

  try {
    result.overallPersonality = extractNumberedSection(analysisText, 1, '전체적인\\s*성격특성', 2);
    if (!result.overallPersonality) {
      result.overallPersonality = analysisText.match(/전체적인\s*성격특성[:\s]*([\s\S]*?)(?=교실에서|$)/i)?.[1]?.trim() || '';
    }

    result.classroomBehavior = extractNumberedSection(analysisText, 2, '교실에서\\s*예상되는\\s*모습', 3);
    if (!result.classroomBehavior) {
      result.classroomBehavior = analysisText.match(/교실에서\s*예상되는\s*모습[:\s]*([\s\S]*?)(?=성장가능성|$)/i)?.[1]?.trim() || '';
    }

    result.growthPotential = extractNumberedSection(analysisText, 3, '성장가능성과\\s*지원방향', 4);
    if (!result.growthPotential) {
      result.growthPotential = analysisText.match(/성장가능성과\s*지원방향[:\s]*([\s\S]*?)(?=가정연계|$)/i)?.[1]?.trim() || '';
    }

    let familyContent = extractNumberedSection(analysisText, 4, '가정연계\\s*지원방안');
    if (!familyContent) {
      familyContent = analysisText.match(/가정연계\s*지원방안[:\s]*([\s\S]*?)$/i)?.[1]?.trim() || '';
    }
    if (familyContent) {
      result.familySupport = parseFamilySupportItems(familyContent);
    }

    if (!result.overallPersonality) result.overallPersonality = DEFAULT_SECTION_TEXT;
    if (!result.classroomBehavior) result.classroomBehavior = DEFAULT_SECTION_TEXT;
    if (!result.growthPotential) result.growthPotential = DEFAULT_SECTION_TEXT;
    if (result.familySupport.length === 0) result.familySupport = DEFAULT_FAMILY_SUPPORT.slice(0, 3);
  } catch (error) {
    console.error('AI 분석 파싱 오류:', error);
  }

  return result;
}
