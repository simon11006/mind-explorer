/*
 * Firestore 스냅샷 매핑 seam (순수). 기존 gtFetch*의
 *   snap.forEach(doc => results.push({ id: doc.id, ...doc.data() }))
 * 패턴을 그대로 고정한다. (data.id가 있으면 전개로 doc.id를 덮는 현재 동작 보존)
 */
export function mapSnapshot(snapshot) {
  const results = [];
  snapshot.forEach((doc) => {
    results.push({ id: doc.id, ...doc.data() });
  });
  return results;
}
