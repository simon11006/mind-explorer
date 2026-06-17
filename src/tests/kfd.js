/*
 * 가족 동적화 검사(KFD — Kinetic Family Drawing).
 * 공용 그림검사 팩토리(./drawing-test.js)에 KFD 설정만 얹은 얇은 모듈.
 * 브리지가 window.initKfdView / window.renderKfdResultHTML로 노출.
 *
 * ⚠️ 보조 질문은 임상 표준 기반 초안 — 학교 현장/전문가 검토 권장(PITR과 동일 정책).
 */
import { createDrawingTest } from './drawing-test.js';
import { generateExtraQuestions } from './ai-questions.js';
import { generateAnalysis } from './ai-analysis.js';

// 표준 질문 4개(고정, 서로 다른 측면). 그림 제출 후 AI가 "이와 겹치지 않는" 추가 질문 3~5개를 생성(2단계).
export const KFD_QUESTIONS = [
  { id: 'q1', text: '그림 속에 누가 있나요? (가족을 모두 적어줘)' },        // 구성원
  { id: 'q2', text: '가족들이 지금 무엇을 하고 있나요?' },                  // 활동(동적)
  { id: 'q3', text: '그림 속에서 나와 가장 가까이 있는 사람은 누구인가요?' }, // 친밀/거리
  { id: 'q4', text: '가족과 함께 있을 때 나는 어떤 기분인가요?' },          // 정서
];

const kfd = createDrawingTest({
  testType: 'kfd',
  saveCollection: 'kfd_tests',
  screenId: 'kfd-module',
  emoji: '🏡',
  title: '우리 가족',
  introLead: '우리 가족이 무언가를 <b>함께 하고 있는</b> 모습을 그려보는 그림 탐험이에요.',
  introGuide: [
    '👨‍👩‍👧‍👦 가족들을 그려주세요. 나도 꼭 함께 그려주세요.',
    '🏃 모두가 무언가를 <b>하고 있는</b> 모습으로 그려주세요.',
    '🎨 그림 실력은 중요하지 않아요. 마음으로 그리면 돼요!',
  ],
  stepTitle: '🏡 함께 있는 우리 가족을 그려요',
  questionsTitle: '🙂 그림에 대해 알려줘',
  completeLead: '우리 가족 그림 탐험을 모두 마쳤어요.<br>그림과 이야기는 선생님이 따뜻하게 살펴볼 거예요.',
  emptyDrawAlert: '먼저 그림을 그려주세요. 🏡',
  standardQuestions: KFD_QUESTIONS,
  extraQuestionProvider: (dataUrl, standardQuestions) =>
    generateExtraQuestions(dataUrl, standardQuestions, { testTitle: '우리 가족', min: 3, max: 5 }),
  analysisProvider: (dataUrl, responses) =>
    generateAnalysis(dataUrl, responses, {
      testTitle: '우리 가족',
      guidance: 'KFD 관찰 포인트: ①포함된 가족 구성원과 생략된 구성원(빠진 인물=관계 긴장 가능), ②각 구성원이 하는 활동(동적 요소가 핵심 — 무엇을 함께 하는가), ③나와 가족 간 물리적 거리·크기·배치(친밀감·소외감), ④인물 간 상호작용·접촉 여부(온기·고립·갈등), ⑤전반적 그림 분위기(따뜻함·긴장·어수선함). 나의 위치=가족 내 소속감.',
    }),
});

export const buildKfdPayload = kfd.buildPayload;
export const renderKfdResultHTML = kfd.renderResultHTML;
export const renderKfdResultsSection = kfd.renderResultsSection;
export const initKfdView = kfd.initView;
