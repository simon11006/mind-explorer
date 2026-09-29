// 클래식 코드가 읽는 window.db / window.getDocs … 전역을 채운다.
//
// 값은 모두 src/app/firebase.js(단일 입구)에서 가져온다. 예전에는 여기서 SDK를 따로 import해
// 초기화했는데, 그러면 체험 모드에서 React 쪽만 가짜 DB를 쓰고 클래식 쪽은 운영 DB를 쓰는
// 식으로 두 갈래가 어긋날 수 있다. 입구를 하나로 합쳐 그 가능성을 없앴다.
import {
  app,
  db,
  auth,
  storage,
  analytics,
  isDemoFirestore,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  increment,
  arrayUnion,
  orderBy,
  limit,
  startAfter,
  endBefore,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from './firebase.js';

function installConsoleNoiseFilter(windowRef = window) {
  if (windowRef.console.__maumFirebaseNoiseFilter) {
    return;
  }

  const originalError = windowRef.console.error;
  windowRef.console.error = function filteredConsoleError(...args) {
    const message = args.join(' ');
    if (
      message.includes('cleardot.gif') ||
      message.includes('Tracking Prevention') ||
      message.includes('googleapis.com')
    ) {
      return;
    }
    originalError.apply(windowRef.console, args);
  };

  windowRef.console.__maumFirebaseNoiseFilter = true;
}

function exposeFirebaseGlobals({ windowRef = window }) {
  Object.assign(windowRef, {
    db,
    firebaseApp: app,
    auth,
    storage,
    collection,
    query,
    where,
    getDocs,
    getDoc,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    writeBatch,
    increment,
    arrayUnion,
    orderBy,
    limit,
    startAfter,
    endBefore,
    ref,
    uploadBytes,
    getDownloadURL,
    deleteObject,
  });
}

export function bootstrapFirebase({ windowRef = window } = {}) {
  installConsoleNoiseFilter(windowRef);

  try {
    if (!isDemoFirestore && (windowRef.location.hostname === 'localhost' || windowRef.location.hostname === '127.0.0.1')) {
      console.log('[firebase] analytics disabled for local development');
    }

    exposeFirebaseGlobals({ windowRef });
    windowRef.dispatchEvent(new CustomEvent('firebaseReady', {
      detail: { db, app, auth, storage, analytics },
    }));

    return { app, db, auth, storage, analytics };
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    windowRef.alert?.('Database connection failed. Please refresh the page.');
    return null;
  }
}

bootstrapFirebase();
