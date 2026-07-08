import { PITR_QUESTIONS } from './pitr-analysis.js';

const formatResponses = (responses = {}) => PITR_QUESTIONS.map((item) => {
  const answer = responses[item.id]?.answer || responses[item.id] || '';
  return `Q: ${item.question}\nA: ${answer}`;
}).join('\n');

export function buildPitrStudentAnalysisPrompt(responses) {
  return `당신은 초등학생의 마음을 따뜻하게 읽어주는 마음탐험대의 AI 친구입니다.
첨부된 그림은 학생이 "빗속에 있는 사람"을 그린 그림이고, 아래는 검사 후 질문(PDI)에 대한 학생의 답변입니다.

[학생 답변]
${formatResponses(responses)}

[분석 원칙]
1. 빗속의 사람(PITR/DAPR)은 진단 도구가 아니라 스트레스 지각과 대처 자원을 이해하기 위한 상담 보조 자료입니다.
2. 학생에게 보여줄 결과에서는 불안, 위축, 회피, 병리, 위험도 같은 단어를 쓰지 마세요.
3. 비=힘든 일/스트레스, 사람=나의 모습, 우산·비옷·처마 등=나를 지켜주는 힘이라는 틀을 참고하되 단정하지 마세요.
4. 학생 답변을 최소 2번 반영하고, 초등학생이 읽기 쉬운 따뜻한 말투로 작성하세요.
5. 걱정되는 내용은 학생용 결과에 직접 쓰지 말고, 도움을 요청해도 괜찮다는 메시지로 바꾸세요.

[출력 형식 — JSON만]
{
  "studentReport": {
    "title": "결과 제목",
    "weatherSummary": "마음의 날씨 요약 2~3문장",
    "strengths": "나를 지켜주는 힘 설명 2~3문장",
    "encouragement": "학생에게 보내는 따뜻한 응원 2~3문장",
    "nextSteps": ["작은 실천 1", "작은 실천 2", "작은 실천 3"]
  }
}`;
}

export function buildPitrTeacherAnalysisPrompt({ grade, responses }) {
  return `당신은 초등학생 대상 그림검사(PITR/DAPR, 빗속의 사람 검사)를 상담 보조 자료로 해석하는 학교상담 전문가입니다.
첨부된 그림은 초등학교 ${grade || ''}학년 학생이 "빗속에 있는 사람"을 그린 그림이고, 아래는 사후질문(PDI)에 대한 학생의 답변입니다.

[학생 답변]
${formatResponses(responses)}

[분석 시 반드시 지킬 원칙]
1. PITR/DAPR은 진단 도구가 아니라 스트레스 지각과 대처 자원에 대한 가설을 만드는 상담 보조 자료입니다.
2. 모든 해석은 "~일 가능성", "~을 시사할 수 있음", "추가 확인이 필요함"처럼 가설 언어로 작성하세요.
3. 그림 단독으로 병리나 위험을 확정하지 마세요. 반드시 PDI 답변과 교사의 평소 관찰을 함께 보도록 안내하세요.
4. 아동은 번개·비·웅덩이를 재미나 힘의 상징으로 그릴 수 있으므로, 부정적 의미로 단정하지 마세요.
5. "관찰된 사실"과 "가능한 해석"을 명확히 분리하세요.

[PITR 관찰 영역]
① 비/날씨 스트레스 지표: 비의 양·굵기·방향, 바람, 비가 사람에게 닿는 정도
② 보호물/대처 자원: 우산·우비·장화 등 직접 보호물, 나무·처마·건물 등 간접 보호물, 실제 보호 적절성
③ 인물/자아상: 인물 크기·위치·얼굴 노출·표정·전신 여부·선의 질
④ 부가 스트레스 표현: 구름·번개·웅덩이·바람 등 추가 요소의 수와 인물과의 거리
⑤ PDI 통합: 학생이 말한 기분, 필요한 것, 비가 그친 뒤의 기대와 그림 관찰의 일치/불일치

[출력 형식 — JSON만, 다른 텍스트 없이]
{
  "summary": "3~4문장 종합 요약 (진단 아님, 가설 언어)",
  "areas": {
    "stress": { "observed": "관찰된 사실", "interpretation": "가능한 해석", "note": "교사 참고사항" },
    "resources": { "observed": "관찰된 사실", "interpretation": "가능한 해석", "note": "교사 참고사항" },
    "selfImage": { "observed": "관찰된 사실", "interpretation": "가능한 해석", "note": "교사 참고사항" },
    "additionalStressors": { "observed": "관찰된 사실", "interpretation": "가능한 해석", "note": "교사 참고사항" },
    "pdi": { "observed": "관찰된 사실", "interpretation": "가능한 해석", "note": "교사 참고사항" }
  },
  "strengths": ["강점 2~4개"],
  "attentionPoints": ["교사가 관찰해볼 점 0~3개"],
  "conversationStarters": ["학생과 대화할 질문 2~4개"],
  "supportPlan": ["교실/상담 지원 제안 2~4개"],
  "riskLevel": "excellent|good|normal|attention|danger 중 하나",
  "safetyNote": "즉각적인 안전 우려가 있을 때만 전문상담/보호 연계 권고. 없으면 빈 문자열"
}`;
}
