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
    ui: { icon: '🧭', i18nKey: 'emotion', screenId: 'emotion-module' },
    collection: 'emotions',
    getSchool: (doc) => doc.school,
    getYMD: (doc) => firestoreToYMD(doc.date),
    getYM: (doc) => firestoreToYM(doc.date),
  },
  {
    id: 'sct',
    ui: { icon: '📝', i18nKey: 'sct', screenId: 'sct-module' },
    collection: 'sct_tests',
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'htp',
    ui: { icon: '🎨', i18nKey: 'htp', screenId: 'htp-module' },
    collection: 'htp_tests',
    getSchool: (doc) => doc.student && doc.student.school,
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'worry',
    ui: { icon: '👀', i18nKey: 'worry', screenId: 'worry-module' },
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
    ui: { icon: '🔍', i18nKey: 'personality', screenId: 'personality-module' },
    collection: 'personalityResults',
    // gtFetchPersonalityTests의 OR 조건 그대로: 최상위 school 우선, 없으면 student.school
    getSchool: (doc) => doc.school || (doc.student && doc.student.school),
    getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
    getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
  },
  {
    id: 'relationship',
    ui: { icon: '🤝', i18nKey: 'friendship', screenId: 'relationship-module' },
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
