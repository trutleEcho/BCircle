import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithCredential, onAuthStateChanged } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import Constants from 'expo-constants';

let app: FirebaseApp | null = null;

export const getFirebase = () => {
  if (!app) {
    const firebaseConfig = Constants.expoConfig?.extra?.firebase;
    if (!firebaseConfig) {
      throw new Error('Firebase config missing in app config (expo.extra.firebase)');
    }
    app = initializeApp(firebaseConfig);
  }
  const auth = getAuth(app);
  const db = getFirestore(app);
  return { app, auth, db, GoogleAuthProvider };
};


