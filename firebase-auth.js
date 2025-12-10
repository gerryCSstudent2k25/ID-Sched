// Firebase Google Authentication
class FirebaseGoogleAuth {
    constructor() {
        this.auth = firebase.auth();
        this.db = firebase.firestore();
        this.googleProvider = new firebase.auth.GoogleAuthProvider();
        
        // Add scopes for Google Sign-In
        this.googleProvider.addScope('email');
        this.googleProvider.addScope('profile');
        
        console.log('[FirebaseGoogleAuth] Initialized');
        console.log('[FirebaseGoogleAuth] Current location:', window.location.hostname);
        console.log('[FirebaseGoogleAuth] Make sure this domain is added to Firebase Console > Authentication > Settings > Authorized domains');
    }

    // Real Google Sign-In with Firebase
    async signInWithGoogle() {
        try {
            showLoading(true);
            console.log('Starting Google Sign-In...');
            
            // Sign in with Google popup
            const result = await this.auth.signInWithPopup(this.googleProvider);
            const user = result.user;
            
            console.log('Google Sign-In popup result:', user);
            
            // Now sync with our local database
            const syncedUser = await this.syncUserToLocalDB(user);
            console.log('User synced to local DB:', syncedUser);
            
            // Store in localStorage for immediate access
            localStorage.setItem('currentUser', JSON.stringify(syncedUser));
            console.log('User saved to localStorage');
            
            showLoading(false);
            return { success: true, user: syncedUser };
            
        } catch (error) {
            showLoading(false);
            console.error('Google sign-in error:', error);
            
            const errorMessage = this.getFirebaseError(error);
            return { success: false, error: errorMessage };
        }
    }

    async syncUserToLocalDB(firebaseUser) {
        try {
            // Check if user exists in our local database
            let user = db.getUserByEmail(firebaseUser.email);
            
            if (!user) {
                // Create new user in local database
                user = db.createUser({
                    fullName: firebaseUser.displayName || firebaseUser.email,
                    email: firebaseUser.email,
                    profilePicture: firebaseUser.photoURL,
                    role: 'student',
                    studentId: this.generateStudentId(firebaseUser.email),
                    department: 'Not Specified',
                    emailVerified: firebaseUser.emailVerified,
                    authProvider: 'google',
                    firebaseUid: firebaseUser.uid,
                    lastLogin: new Date().toISOString()
                });
                
                console.log('Created new Google user in local DB:', user.email);
                db.logActivity('firebase_google_user_registered', `New Firebase Google user: ${firebaseUser.email}`);
            } else {
                // Update existing user with Firebase data
                const updates = {
                    profilePicture: firebaseUser.photoURL || user.profilePicture,
                    emailVerified: firebaseUser.emailVerified,
                    authProvider: 'google',
                    firebaseUid: firebaseUser.uid,
                    lastLogin: new Date().toISOString()
                };
                
                // Update in database and get the updated user
                user = db.updateUser(user.id, updates);
                
                console.log('Updated existing user with Google data:', user.email);
                db.logActivity('firebase_google_login', `Firebase Google login: ${firebaseUser.email}`, user.id);
            }

            console.log('Synced user to local DB:', user);
            return user;
            
        } catch (error) {
            console.error('Error syncing Firebase user to local DB:', error);
            throw error;
        }
    }

    generateStudentId(email) {
        const username = email.split('@')[0].toUpperCase();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `G${username.slice(0, 4)}${random}`;
    }

    getFirebaseError(error) {
        const errorMessages = {
            'auth/popup-closed-by-user': 'Sign-in was cancelled.',
            'auth/popup-blocked': 'Popup was blocked. Please allow popups for this site.',
            'auth/network-request-failed': 'Network error. Please check your connection.',
            'auth/unauthorized-domain': 'This domain is not authorized for Firebase authentication.'
        };
        
        return errorMessages[error.code] || error.message;
    }

    // Sign out
    async signOut() {
        try {
            await this.auth.signOut();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// Initialize Firebase Google Auth
const firebaseGoogleAuth = new FirebaseGoogleAuth();

// Firebase Auth State Listener
// This runs on every page load and persists login state to localStorage
firebase.auth().onAuthStateChanged(async (firebaseUser) => {
    console.log('[firebase-auth.js] onAuthStateChanged fired', firebaseUser ? `Firebase user: ${firebaseUser.email}` : 'No Firebase user');
    
    if (firebaseUser) {
        try {
            // User is signed in via Firebase
            // Sync with local database and set localStorage
            const appUser = db.getUserByEmail(firebaseUser.email);
            
            if (appUser) {
                // Store in localStorage for client-side redirects
                localStorage.setItem('currentUser', JSON.stringify({
                    id: appUser.id,
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    fullName: appUser.fullName || firebaseUser.displayName,
                    role: appUser.role || 'student',
                    profilePicture: firebaseUser.photoURL || appUser.profilePicture,
                    studentId: appUser.studentId,
                    department: appUser.department,
                    emailVerified: firebaseUser.emailVerified
                }));
                
                console.log('Firebase user logged in:', firebaseUser.email);
            }
        } catch (error) {
            console.error('Error setting currentUser in localStorage:', error);
        }
    } else {
        // User is signed out from Firebase
        // BUT: Only clear localStorage if there's no local user session
        // This preserves local/demo accounts when navigating between pages
        const hasLocalUser = localStorage.getItem('currentUser');
        if (hasLocalUser) {
            console.log('[firebase-auth.js] Firebase signed out but local user exists, preserving local session');
        } else {
            console.log('[firebase-auth.js] Firebase user signed out, clearing localStorage');
            localStorage.removeItem('currentUser');
        }
    }
});