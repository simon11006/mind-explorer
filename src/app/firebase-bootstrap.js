import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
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
  getFirestore,
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAJhjkDfhGrktd87kWkIXLv6lsTbbvtIsQ',
  authDomain: 'reademotion-916b4.firebaseapp.com',
  projectId: 'reademotion-916b4',
  storageBucket: 'reademotion-916b4.firebasestorage.app',
  messagingSenderId: '337808809822',
  appId: '1:337808809822:web:7e9c40665191d6946eb9cf',
  measurementId: 'G-18HH0TR783',
};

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

function exposeFirebaseGlobals({ windowRef = window, app, db, auth, storage }) {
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
    const app = initializeApp(firebaseConfig);
    let analytics = null;

    if (windowRef.location.hostname !== 'localhost' && windowRef.location.hostname !== '127.0.0.1') {
      try {
        analytics = getAnalytics(app);
      } catch (analyticsError) {
        console.warn('Firebase analytics initialization failed:', analyticsError);
      }
    } else {
      console.log('[firebase] analytics disabled for local development');
    }

    const db = getFirestore(app);
    const auth = getAuth(app);
    const storage = getStorage(app);

    exposeFirebaseGlobals({ windowRef, app, db, auth, storage });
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
