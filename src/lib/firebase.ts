// Firebase initialization for the "Brain Gym" web app.
// Config fetched with: npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID>
// (Firebase web config values are not secrets; access is enforced by Security Rules.)
import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
} from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAut_oYUbPt4H_dKpI0Ni711460ZTGa9BE",
  authDomain: "ai-trip-planner-33eb1.firebaseapp.com",
  projectId: "ai-trip-planner-33eb1",
  storageBucket: "ai-trip-planner-33eb1.firebasestorage.app",
  messagingSenderId: "143506685113",
  appId: "1:143506685113:web:ebede188b560c010306f68",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Opt-in local emulators: set VITE_USE_EMULATORS=true in .env.local
if (import.meta.env.VITE_USE_EMULATORS === "true") {
  connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "localhost", 8080);
}
