/*
 * 데이터 계층 런타임 브리지.
 * 테스트된 src/data/* ESM 함수를 클래식 스크립트가 쓸 수 있도록 window.MaumData에 노출한다.
 * (레거시 스크립트는 import 불가 → 전역 네임스페이스 하나로 공유.
 *  module 스크립트는 모든 클래식 defer 스크립트 이후 실행되지만,
 *  소비처는 사용자 상호작용 시점에 호출되므로 그때는 항상 준비돼 있다.)
 */
import { firestoreToYM, firestoreToYMD } from './dates.js';
import { mapSnapshot } from './repository.js';
import { testCollections, getCollection } from './collections.js';

window.MaumData = Object.assign(window.MaumData || {}, {
  firestoreToYM,
  firestoreToYMD,
  mapSnapshot,
  testCollections,
  getCollection,
});

console.log('[MaumData] data layer bridge ready:', Object.keys(window.MaumData));
