/*
 * 빗속의 그림 검사(PITR — Person In The Rain).
 * 설계: docs/superpowers/specs/2026-06-13-pitr-test-design.md
 * 공용 그림검사 팩토리(./drawing-test.js)에 PITR 설정만 얹은 얇은 모듈.
 * 브리지(src/data/index.js)가 window.initPitrView / window.renderPitrResultHTML로 노출.
 */
import { createDrawingTest } from './drawing-test.js';
import { generateExtraQuestions } from './ai-questions.js';
import { generateAnalysis } from './ai-analysis.js';

// 표준 질문 4개(고정, 서로 다른 측면). 그림 제출 후 AI가 그림을 보고 "이와 겹치지 않는" 추가 질문 3~5개를 생성한다(2단계 연결).
export const PITR_QUESTIONS = [
  { id: 'q1', text: '지금 비가 얼마나 세게 내리고 있나요?' },        // 지각된 스트레스 강도
  { id: 'q2', text: '그림 속 나는 지금 어떤 기분인가요?' },            // 정서 상태
  { id: 'q3', text: '비를 막아주는 것이 있나요? 있다면 무엇인가요?' },  // 대처 자원
  { id: 'q4', text: '비가 그친 뒤에 나는 무엇을 하고 싶나요?' },        // 회복/미래 조망
];

const pitr = createDrawingTest({
  testType: 'pitr',
  saveCollection: 'pitr_tests',
  screenId: 'pitr-module',
  emoji: '🌧️',
  title: '빗속의 나',
  introLead: '비가 내리는 날, <b>나</b>를 그려보는 그림 탐험이에요.',
  introGuide: [
    '🌧️ 비가 내리는 모습을 그려주세요.',
    '🙂 그림 속에 <b>나</b>도 함께 그려주세요.',
    '🎨 그림 실력은 중요하지 않아요. 마음으로 그리면 돼요!',
  ],
  stepTitle: '🌧️ 비 오는 날의 나를 그려요',
  questionsTitle: '🙂 그림에 대해 알려줘',
  completeLead: '빗속의 나 그림 탐험을 모두 마쳤어요.<br>그림과 이야기는 선생님이 따뜻하게 살펴볼 거예요.',
  emptyDrawAlert: '먼저 그림을 그려주세요. 🌧️',
  standardQuestions: PITR_QUESTIONS,
  // 그림 제출 후 AI가 그림을 보고 표준질문과 겹치지 않는 추가 질문 3~5개 생성(키 없음/실패 시 표준만).
  extraQuestionProvider: (dataUrl, standardQuestions) =>
    generateExtraQuestions(dataUrl, standardQuestions, { testTitle: '빗속의 나', min: 3, max: 5 }),
  // 제출 시 그림+문답 종합 해석(교사 열람용). 실패/키없음 시 null.
  analysisProvider: (dataUrl, responses) =>
    generateAnalysis(dataUrl, responses, {
      testTitle: '빗속의 나',
      guidance: 'PITR 관찰 포인트: ①비의 양·강도(많고 강할수록 지각된 스트레스↑), ②보호 자원 유무·종류(우산·우비·건물·나무 등 → 있으면 대처력, 없으면 무방비), ③인물 위치·자세·표정(당당/위축/숨김), ④비를 맞는지/피하는지/수용하는지, ⑤전반적 그림 분위기(폭풍 vs 이슬비, 어두움 vs 밝음). 비=스트레스 자극, 인물=자기상.',
    }),
});

export const buildPitrPayload = pitr.buildPayload;
export const renderPitrResultHTML = pitr.renderResultHTML;
export const renderPitrResultsSection = pitr.renderResultsSection;
export const initPitrView = pitr.initView;
