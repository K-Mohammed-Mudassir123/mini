// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC-P4BETX5vQFpC2e9mAaKsSGSSEw6QxTU",
  authDomain: "appointment-92c21.firebaseapp.com",
  projectId: "appointment-92c21",
  storageBucket: "appointment-92c21.firebasestorage.app",
  messagingSenderId: "1057300277511",
  appId: "1:1057300277511:web:f87bb3ac470fdcb85e7da2",
  measurementId: "G-S2MR1G0Q8J"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, analytics, db, storage };
