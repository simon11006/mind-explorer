// 앱의 모든 Firestore 접근이 지나가는 단일 입구.
//
// 체험 모드(src/app/demo)에서는 실제 SDK 대신 메모리 Firestore를 내보낸다. 선택은 이 모듈이
// 처음 평가될 때 한 번만 하고 바뀌지 않는다 — 실제 SDK로 만든 쿼리가 가짜 DB로 넘어가는
// 식의 혼선이 생길 수 없고, 체험 중에는 Firebase 앱을 초기화하지도 않아 운영 DB에 연결 자체를
// 하지 않는다. 내보내는 이름은 그대로라 호출하는 쪽은 아무것도 바꿀 필요가 없다.
import { demoFirestore as fake } from './demo/demo-runtime.js';
import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import {
  collection as sdkCollection,
  query as sdkQuery,
  where as sdkWhere,
  getDocs as sdkGetDocs,
  getDoc as sdkGetDoc,
  onSnapshot as sdkOnSnapshot,
  setDoc as sdkSetDoc,
  addDoc as sdkAddDoc,
  updateDoc as sdkUpdateDoc,
  deleteDoc as sdkDeleteDoc,
  doc as sdkDoc,
  writeBatch as sdkWriteBatch,
  increment as sdkIncrement,
  arrayUnion as sdkArrayUnion,
  orderBy as sdkOrderBy,
  limit as sdkLimit,
  startAfter as sdkStartAfter,
  endBefore as sdkEndBefore,
  getFirestore,
} from 'firebase/firestore';
import {
  getStorage,
  ref as sdkRef,
  uploadBytes as sdkUploadBytes,
  getDownloadURL as sdkGetDownloadURL,
  deleteObject as sdkDeleteObject,
} from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyAJhjkDfhGrktd87kWkIXLv6lsTbbvtIsQ',
  authDomain: 'reademotion-916b4.firebaseapp.com',
  projectId: 'reademotion-916b4',
  storageBucket: 'reademotion-916b4.firebasestorage.app',
  messagingSenderId: '337808809822',
  appId: '1:337808809822:web:7e9c40665191d6946eb9cf',
  measurementId: 'G-18HH0TR783',
};

export const isDemoFirestore = !!fake;

export const app = fake ? null : initializeApp(firebaseConfig);
export const db = fake ? fake.db : getFirestore(app);
export const auth = fake ? null : getAuth(app);
export const storage = fake ? null : getStorage(app);

let analytics = null;
if (!fake && typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1') {
  try {
    analytics = getAnalytics(app);
  } catch (_e) {
    // analytics is optional
  }
}
export { analytics };

const pick = (name, real) => (fake ? fake[name] : real);

export const collection = pick('collection', sdkCollection);
export const query = pick('query', sdkQuery);
export const where = pick('where', sdkWhere);
export const getDocs = pick('getDocs', sdkGetDocs);
export const getDoc = pick('getDoc', sdkGetDoc);
export const onSnapshot = pick('onSnapshot', sdkOnSnapshot);
export const setDoc = pick('setDoc', sdkSetDoc);
export const addDoc = pick('addDoc', sdkAddDoc);
export const updateDoc = pick('updateDoc', sdkUpdateDoc);
export const deleteDoc = pick('deleteDoc', sdkDeleteDoc);
export const doc = pick('doc', sdkDoc);
export const writeBatch = pick('writeBatch', sdkWriteBatch);
export const increment = pick('increment', sdkIncrement);
export const arrayUnion = pick('arrayUnion', sdkArrayUnion);
export const orderBy = pick('orderBy', sdkOrderBy);
export const limit = pick('limit', sdkLimit);
export const startAfter = pick('startAfter', sdkStartAfter);
export const endBefore = pick('endBefore', sdkEndBefore);

// 파일 저장소는 체험에서 쓰지 않는다(현재 앱도 업로드를 하지 않는다).
const demoStorageUnavailable = async () => { throw new Error('체험 모드에서는 파일 저장소를 사용할 수 없습니다.'); };
export const ref = fake ? () => ({}) : sdkRef;
export const uploadBytes = fake ? demoStorageUnavailable : sdkUploadBytes;
export const getDownloadURL = fake ? demoStorageUnavailable : sdkGetDownloadURL;
export const deleteObject = fake ? demoStorageUnavailable : sdkDeleteObject;
