import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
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
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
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

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

let analytics = null;
if (typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1') {
  try {
    analytics = getAnalytics(app);
  } catch (_e) {
    // analytics is optional
  }
}
export { analytics };

export {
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
};
