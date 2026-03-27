
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, FacebookAuthProvider } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

/**
 * MOHISA AI Firebase Configuration
 * Updated with production credentials for project: gen-lang-client-0404598342
 */
const firebaseConfig = {
  apiKey: "AIzaSyC64I9j8KgZI1DuIs9iDyy3_zE-k-3nXz8",
  authDomain: "gen-lang-client-0404598342.firebaseapp.com",
  projectId: "gen-lang-client-0404598342",
  storageBucket: "gen-lang-client-0404598342.firebasestorage.app",
  messagingSenderId: "179046036883",
  appId: "1:179046036883:web:a077308d23fb6b17c06466",
  measurementId: "G-1VBF2HHWYT"
};

// Initialize Firebase only if it hasn't been initialized already
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Analytics
if (typeof window !== 'undefined') {
  getAnalytics(app);
}

// Initialize Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();
