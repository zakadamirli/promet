import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : undefined;

window.app = null;
window.db = null;
window.auth = null;
window.userId = null;
window.isAuthReady = false;

window.firebaseInit = async () => {
    try {
        if (Object.keys(firebaseConfig).length > 0) {
            window.app = initializeApp(firebaseConfig);
            window.db = getFirestore(window.app);
            window.auth = getAuth(window.app);
            if (initialAuthToken) {
                await signInWithCustomToken(window.auth, initialAuthToken);
            } else {
                await signInAnonymously(window.auth);
            }
            onAuthStateChanged(window.auth, (user) => {
                window.userId = user ? user.uid : crypto.randomUUID();
                window.isAuthReady = true;
                document.getElementById('auth-status').textContent = user ? `ID: ${window.userId.substring(0, 4)}...` : 'Anonymous';
                document.getElementById('start-test-btn').disabled = false;
            });
        } else {
            document.getElementById('auth-status').textContent = 'Anonymous Mode';
            document.getElementById('start-test-btn').disabled = false;
        }
    } catch (error) {
        console.error("Firebase initialization error:", error);
        document.getElementById('auth-status').textContent = 'Error';
    }
};

window.firebaseInit();