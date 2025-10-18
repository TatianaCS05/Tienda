// --- Importa los módulos desde el CDN de Firebase ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

// --- CONFIGURACIÓN DEL PROYECTO (reemplaza con tus credenciales de Firebase) ---
const firebaseConfig = {
  apiKey: "AIzaSyBrJhP4uHVhjz5ePlMS4D3bMI1Fmly0wyc",
  authDomain: "tienda-2dce0.firebaseapp.com",
  projectId: "tienda-2dce0",
  storageBucket: "tienda-2dce0.firebasestorage.app",
  messagingSenderId: "876256752993",
  appId: "1:876256752993:web:96f7c98fea9e3908538120"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// LOGIN
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("✅ Login exitoso");
    window.location.href = "productos.html"; // redirige al CRUD
  } catch (error) {
    alert("❌ Error: " + error.message);
  }
});

// RECUPERAR CONTRASEÑA
document.getElementById("recoverLink").addEventListener("click", () => {
  document.getElementById("recoverModal").classList.remove("oculto");
});

// Cerrar modal
document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("recoverModal").classList.add("oculto");
});

// Enviar correo de recuperación
document.getElementById("sendRecover").addEventListener("click", async () => {
  const email = document.getElementById("recoverEmail").value;
  if (!email) {
    alert("⚠️ Por favor ingresa un correo.");
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    alert("✅ Se ha enviado un enlace de recuperación a tu correo.");
    document.getElementById("recoverModal").classList.add("oculto");
  } catch (error) {
    alert("❌ Error: " + error.message);
  }
});
