// Firebase Configuration - Using Compat API (for CDN/script tag loading)
// This MUST load BEFORE any other Firebase code

console.log('Firebase config loading...');

// Load config from environment variables (set in Vercel)
// For local development, these will be loaded from a build process
const firebaseConfig = {
    apiKey: window.ENV?.VITE_FIREBASE_API_KEY || "AIzaSyDdvvcyUfcTrKBf5cO5zd_g8PObmuuqEDI",
    authDomain: window.ENV?.VITE_FIREBASE_AUTH_DOMAIN || "id-appointment-system-56357.firebaseapp.com",
    projectId: window.ENV?.VITE_FIREBASE_PROJECT_ID || "id-appointment-system-56357",
    storageBucket: window.ENV?.VITE_FIREBASE_STORAGE_BUCKET || "id-appointment-system-56357.firebasestorage.app",
    messagingSenderId: window.ENV?.VITE_FIREBASE_MESSAGING_SENDER_ID || "816003722176",
    appId: window.ENV?.VITE_FIREBASE_APP_ID || "1:816003722176:web:f63377264eab664cb3b625",
    measurementId: window.ENV?.VITE_FIREBASE_MEASUREMENT_ID || "G-Z6S3R3717K"
};

// Initialize Firebase using compat API (global firebase object from CDN)
try {
    firebase.initializeApp(firebaseConfig);
    console.log('✓ Firebase initialized successfully');
} catch (error) {
    console.error('✗ Firebase initialization error:', error);
}

// Export Firebase services for use in other files
const auth = firebase.auth();
const firebaseDb = firebase.firestore();
const storage = firebase.storage();

console.log('✓ Firebase config loaded, services ready');

// Utility function to handle Firebase errors
function handleFirebaseError(error) {
    console.error('Firebase Error:', error);
    
    const errorMessages = {
        'auth/user-not-found': 'No user found with this email address.',
        'auth/wrong-password': 'Invalid password.',
        'auth/email-already-in-use': 'This email is already registered.',
        'auth/weak-password': 'Password should be at least 6 characters.',
        'auth/invalid-email': 'Invalid email address.',
        'auth/network-request-failed': 'Network error. Please check your connection.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
        'auth/popup-closed-by-user': 'Sign-in was cancelled.',
        'auth/popup-blocked': 'Popup was blocked. Please allow popups for this site.'
    };
    
    return errorMessages[error.code] || error.message;
}