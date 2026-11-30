import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "autoagronordeste.firebaseapp.com",
  projectId: "autoagronordeste",
  storageBucket: "autoagronordeste.firebasestorage.app",
  messagingSenderId: "807257873555",
  appId: "1:807257873555:web:5405471a7b50930236c166",
  measurementId: "G-SJS8VFZG34",
};

const app = initializeApp(firebaseConfig);

const analytics = getAnalytics(app);

export { app, analytics };
