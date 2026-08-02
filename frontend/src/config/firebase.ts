import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBbsA_ejPEHJQ4gWJ3ABN3gx0fL0du0LAU",
  authDomain: "gaptwogrowth.firebaseapp.com",
  databaseURL: "https://gaptwogrowth-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "gaptwogrowth",
  storageBucket: "gaptwogrowth.firebasestorage.app",
  messagingSenderId: "773934485799",
  appId: "1:773934485799:web:472e873ba4350fe8469902"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const rtdb = getDatabase(app);
export const storage = getStorage(app);
export default app;
