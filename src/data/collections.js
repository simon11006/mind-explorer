/*
 * 검사별 컬렉션 어댑터 — 스키마 불일치를 한 곳에서 흡수한다.
 *
 * 검사마다 Firestore 컬렉션명·학교 필드 위치·날짜 필드/형식이 제각각이다
 * (teacher/t-growth-trend.js의 gtFetch*에서 검증된 사실만 코드화):
 *   - emotions:            school,         date(문자열 YYYY-MM-DD)
 *   - sct_tests:           student.school, date || createdAt (문자열/Timestamp 혼재)
 *   - htp_tests:           student.school, date || createdAt (문자열/Timestamp 혼재)
 *   - personalityResults:  school || student.school (둘 다 존재 가능)
 *   - relationshipResults: school,         month(YYYY-MM — 일 단위 날짜 없음)
 *   - worryPosts:          school,         createdAt(Timestamp/문자열) || date
 *
 * 이 어댑터는 페이즈 3(검사 레지스트리)·학기초/말 비교 기능의 입력이 된다.
 * 새 검사 추가 = 이 배열에 항목 1개 추가가 목표.
 *
 * ui: 학생 대시보드 카드/모듈 화면과의 연결 정보. **배열 순서 = 대시보드 카드 순서**이며,
 * tests/data/registry-ui.test.js 가 index.html 실제 마크업과의 일치를 강제한다.
 * (relationship의 i18nKey가 'friendship'인 것은 기존 마크업의 비일관성을 그대로 기록한 것)
 */
import { firestoreToYM, firestoreToYMD } from './dates.js';

export const testCollections = [
  {
    id: 'emotion',
    ui: { icon: '🧭', i18nKey: 'emotion', screenId: 'emotion-module', title: '감정 나침반', description: '오늘의 기분을 기록해봐요' },
    collection: 'emotions',
    getSchool: (doc) => doc.school,
    getYMD: (doc) => firestoreToYMD(doc.date),
    getYM: (doc) => firestoreToYM(doc.date),
  },
  {
    id: 'sct',
    ui: { icon: '📝', i18nKey: 'sct', screenId: 'sct-module', title: '생각 탐험수첩', description: '문장완성검사로 내 마음 탐험하기' },
    collection: 'sct_tests',
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'htp',
    ui: { icon: '🎨', i18nKey: 'htp', screenId: 'htp-module', title: '마음 그림여행', description: '그림으로 내 마음 표현하기' },
    collection: 'htp_tests',
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'pitr',
    ui: { icon: '🌧️', i18nKey: 'pitr', screenId: 'pitr-module', title: '빗속의 나', description: '비 오는 날의 나를 그려봐요' },
    collection: 'pitr_tests',
    // 저장 스키마(src/tests/pitr.js buildPitrPayload): student.school, date(YYYY-MM-DD)/createdAt(ISO)
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'kfd',
    ui: { icon: '🏡', i18nKey: 'kfd', screenId: 'kfd-module', title: '우리 가족', description: '가족이 함께 있는 모습을 그려봐요' },
    collection: 'kfd_tests',
    // 그림검사 공통 스키마(drawing-test.js): student.school, date/createdAt
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'worry',
    ui: { icon: '👀', i18nKey: 'worry', screenId: 'worry-module', title: '고민 망원경', description: '고민을 나누고 해결해요' },
    collection: 'worryPosts',
    getSchool: (doc) => doc.school,
    // gtFetchWorries의 분기 순서 그대로: createdAt(Timestamp/문자열) 우선, 없으면 date
    getYMD: (doc) => {
      if (doc.createdAt && doc.createdAt.toDate) return firestoreToYMD(doc.createdAt);
      if (typeof doc.createdAt === 'string') return doc.createdAt;
      if (doc.date) return firestoreToYMD(doc.date);
      return '';
    },
    getYM: (doc) => {
      if (doc.createdAt && doc.createdAt.toDate) return firestoreToYM(doc.createdAt);
      if (typeof doc.createdAt === 'string') return doc.createdAt.substring(0, 7);
      if (doc.date) return firestoreToYM(doc.date);
      return '';
    },
  },
  {
    id: 'personality',
    ui: { icon: '🔍', i18nKey: 'personality', screenId: 'personality-module', title: '성격돋보기', description: '나의 성격을 탐험해봐요' },
    collection: 'personalityResults',
    // gtFetchPersonalityTests의 OR 조건 그대로: 최상위 school 우선, 없으면 student.school
    getSchool: (doc) => doc.school || (doc.student && doc.student.school),
    // 저장 코드(personality-module.js personalityResult) 확인: 날짜는 timestamp(ISO 문자열)에 저장됨.
    // ISO 'YYYY-MM-DDTHH:mm:ss...'의 앞 10글자가 YMD. date/createdAt이 있으면 그것이 우선(과거 호환).
    getYMD: (doc) => {
      const v = firestoreToYMD(doc.date || doc.createdAt || doc.timestamp);
      return typeof v === 'string' ? v.substring(0, 10) : v;
    },
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt || doc.timestamp),
  },
  {
    id: 'relationship',
    ui: { icon: '🤝', i18nKey: 'friendship', screenId: 'relationship-module', title: '교우관계지도', description: '친구들과의 관계를 알아봐요' },
    collection: 'relationshipResults',
    getSchool: (doc) => doc.school,
    // 일 단위 날짜가 없는 컬렉션(month 필드만) — getYMD는 항상 빈 문자열
    getYMD: () => '',
    getYM: (doc) => (typeof doc.month === 'string' ? doc.month : ''),
  },
];

export function getCollection(id) {
  return testCollections.find((c) => c.id === id);
}
