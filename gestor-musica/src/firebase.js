import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCj5srUo5WYWPpkDc-EJQgUjNbNYuHjdRg",
  authDomain: "gestormusica.firebaseapp.com",
  databaseURL: "https://gestormusica-default-rtdb.firebaseio.com",
  projectId: "gestormusica",
  storageBucket: "gestormusica.firebasestorage.app",
  messagingSenderId: "277803515429",
  appId: "1:277803515429:web:28e935239808ddb7bb09cc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Exporta la base de datos para poder usarla en otras partes de tu programa
export const db = getDatabase(app);
