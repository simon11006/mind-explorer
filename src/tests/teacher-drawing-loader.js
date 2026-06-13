/*
 * 교사 학생상세용 그림검사(PITR/KFD) 결과 로더.
 * filterDocsForStudent는 순수(테스트). 로딩은 gtFetch*와 동일하게 window.* 전역(Firestore)을 쓴다.
 * 브리지가 window.renderStudentDrawingTests로 노출 → teacher/t-students-detail.js 렌더 후 호출.
 */
import { renderPitrResultsSection } from './pitr.js';
import { renderKfdResultsSection } from './kfd.js';

const norm = (v) => String(v == null ? '' : v).trim();

/** 순수: 학교 쿼리로 가져온 문서들을 학년/반/번호로 좁힌다(저장 스키마 student.{grade,class,number}). */
export function filterDocsForStudent(docs, student = {}) {
  const g = norm(student.grade), c = norm(student.class), n = norm(student.number);
  return (Array.isArray(docs) ? docs : []).filter((d) => {
    const s = d.student || {};
    return norm(s.grade) === g && norm(s.class) === c && norm(s.number) === n;
  });
}

async function loadDrawingDocs(collection, student) {
  if (!window.db || typeof window.collection !== 'function' || typeof window.getDocs !== 'function') return [];
  const ref = window.collection(window.db, collection);
  // 그림검사는 student.school에 저장(레지스트리 getSchool과 동일). 학교로 쿼리 후 학생으로 좁힘.
  const q = window.query ? window.query(ref, window.where('student.school', '==', student.school)) : ref;
  const snap = await window.getDocs(q);
  const all = (window.MaumData && window.MaumData.mapSnapshot)
    ? window.MaumData.mapSnapshot(snap)
    : (() => { const r = []; snap.forEach((d) => r.push({ id: d.id, ...d.data() })); return r; })();
  return filterDocsForStudent(all, student);
}

/** mountEl에 해당 학생의 PITR·KFD 검사 기록 섹션을 그린다(교사 학생상세에서 호출). */
export async function renderStudentDrawingTests(mountEl, student) {
  if (!mountEl) return;
  mountEl.innerHTML = '<div class="dtest-result-empty">그림검사 기록 불러오는 중...</div>';
  try {
    const [pitrDocs, kfdDocs] = await Promise.all([
      loadDrawingDocs('pitr_tests', student),
      loadDrawingDocs('kfd_tests', student),
    ]);
    mountEl.innerHTML = renderPitrResultsSection(pitrDocs) + renderKfdResultsSection(kfdDocs);
  } catch (e) {
    console.error('그림검사 기록 로드 오류:', e);
    mountEl.innerHTML = '<div class="dtest-result-empty">그림검사 기록을 불러오지 못했습니다.</div>';
  }
}
