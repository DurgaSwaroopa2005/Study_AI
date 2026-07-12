import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCkU3K4izdxVT-cHKZ5ylD-2jthXcFC8SE",
  authDomain: "studyai-1a23a.firebaseapp.com",
  projectId: "studyai-1a23a",
  storageBucket: "studyai-1a23a.firebasestorage.app",
  messagingSenderId: "380051211261",
  appId: "1:380051211261:web:4cdd9c73c9d164fd7b8f94",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);