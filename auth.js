// Authentication Manager with Firebase Google Auth
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Check existing local user first
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            console.log('[AuthManager] Loaded user from localStorage:', this.currentUser.email);
        }

        // Firebase Auth State Listener
        firebase.auth().onAuthStateChanged(async (user) => {
            console.log('[Firebase Auth State Changed]', user ? `Firebase user: ${user.email}` : 'No Firebase user');
            
            if (user) {
                // User signed in with Firebase
                console.log('[AuthManager] Handling Firebase user...');
                await this.handleFirebaseUser(user);
            } else {
                // Only sign out if there's no local user saved
                if (!localStorage.getItem('currentUser')) {
                    console.log('[AuthManager] No Firebase user and no local user, clearing auth');
                    this.currentUser = null;
                } else {
                    console.log('[AuthManager] No Firebase user but local user exists, keeping local session');
                }
            }
        });
    }

    async handleFirebaseUser(firebaseUser) {
        try {
            // Sync Firebase user with local database
            const localUser = await firebaseGoogleAuth.syncUserToLocalDB(firebaseUser);
            
            // Set as current user
            this.currentUser = localUser;
            localStorage.setItem('currentUser', JSON.stringify(localUser));
            
            console.log('Firebase user handled:', localUser.email);
            
        } catch (error) {
            console.error('Error handling Firebase user:', error);
        }
    }

    // Email/Password Registration with Firebase (with local DB fallback)
    async registerWithEmail(email, password, userData) {
        try {
            showLoading(true);

            // Check if user already exists in local DB
            const existingLocalUser = db.getUserByEmail(email);
            if (existingLocalUser) {
                showLoading(false);
                return { success: false, error: 'Email already registered' };
            }

            // Try to create in Firebase Auth first
            let firebaseUser = null;
            try {
                const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
                firebaseUser = userCredential.user;
                
                await firebaseUser.updateProfile({
                    displayName: userData.fullName
                });
            } catch (firebaseError) {
                // If Firebase fails, we'll still create in local DB (for demo purposes)
                console.warn('Firebase registration failed, creating local user:', firebaseError.message);
            }

            // Create user in local database
            const localUser = db.createUser({
                ...userData,
                email: email,
                password: password, // Store plain password for local DB (not recommended for production)
                profilePicture: null,
                role: 'student',
                emailVerified: false,
                authProvider: firebaseUser ? 'firebase' : 'local',
                firebaseUid: firebaseUser ? firebaseUser.uid : null
            });

            // Set current user
            this.currentUser = localUser;
            localStorage.setItem('currentUser', JSON.stringify(localUser));

            db.logActivity('register_email', `Email registration: ${email}`);
            showLoading(false);
            return { success: true, user: localUser };
            
        } catch (error) {
            showLoading(false);
            return { success: false, error: error.message };
        }
    }

    // Email/Password Login with Firebase (with local DB fallback)
    async loginWithEmail(email, password) {
        try {
            showLoading(true);

            // First, try local database authentication (for demo accounts)
            const localUser = db.getUserByEmail(email);
            if (localUser && localUser.password === password) {
                // Local database authentication successful
                this.currentUser = localUser;
                localStorage.setItem('currentUser', JSON.stringify(localUser));
                
                db.logActivity('login_local_email', `Local email login: ${email}`);
                showLoading(false);
                return { success: true, user: localUser };
            }

            // If no local user found or password doesn't match, try Firebase Auth
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            const firebaseUser = userCredential.user;

            // Try to get user from local DB or create one
            let appUser = db.getUserByEmail(firebaseUser.email);
            if (!appUser) {
                // Create user in local DB if doesn't exist
                appUser = db.createUser({
                    fullName: firebaseUser.displayName || firebaseUser.email,
                    email: firebaseUser.email,
                    role: 'student',
                    profilePicture: firebaseUser.photoURL,
                    emailVerified: firebaseUser.emailVerified,
                    authProvider: 'firebase',
                    firebaseUid: firebaseUser.uid
                });
            }

            // Set current user with full data (including role)
            this.currentUser = appUser;
            localStorage.setItem('currentUser', JSON.stringify(appUser));
            
            showLoading(false);
            return { success: true, user: appUser };
            
        } catch (error) {
            showLoading(false);
            
            // If both local DB and Firebase fail, return error
            const localUser = db.getUserByEmail(email);
            if (localUser) {
                return { success: false, error: 'Invalid password' };
            } else {
                return { success: false, error: error.message };
            }
        }
    }

    // Google Authentication with Firebase
    async signInWithGoogle() {
        return await firebaseGoogleAuth.signInWithGoogle();
    }

    // Password Reset with Firebase
    async resetPassword(email) {
        try {
            showLoading(true);
            // Try the normal Firebase flow first
            await firebase.auth().sendPasswordResetEmail(email);

            showLoading(false);
            return { success: true };
            
        } catch (error) {
            // If the user is not found in Firebase but exists in our local DB (demo account),
            // attempt to create the Firebase account (dev-only) so reset email can be sent.
            console.warn('Password reset error:', error.code || error.message);
            const localUser = db.getUserByEmail(email);
            if (error.code === 'auth/user-not-found' && localUser) {
                try {
                    // Create Firebase user using local demo credentials (DEVELOPMENT ONLY)
                    await this.ensureFirebaseUser(localUser.email, localUser.password, localUser.fullName);

                    // Try sending reset email again
                    await firebase.auth().sendPasswordResetEmail(email);
                    showLoading(false);
                    return { success: true, simulated: true };
                } catch (innerError) {
                    showLoading(false);
                    return { success: false, error: innerError.message };
                }
            }

            showLoading(false);
            return { success: false, error: error.message };
        }
    }

    // Ensure a Firebase Auth user exists for a given email (dev helper)
    // This will create the user with the provided password and set displayName, then sign out.
    // WARNING: This is intended for development/demo environments only. Do NOT use in production.
    async ensureFirebaseUser(email, password, displayName) {
        try {
            // Try to create the user in Firebase Auth
            await firebase.auth().createUserWithEmailAndPassword(email, password);

            const user = firebase.auth().currentUser;
            if (user && displayName) {
                await user.updateProfile({ displayName });
            }

            // Immediately sign out so we don't change the current session
            await firebase.auth().signOut();
            return { success: true };
        } catch (error) {
            // If the user already exists in Firebase, that's fine — ignore that specific error
            if (error.code === 'auth/email-already-in-use') {
                try {
                    // Make sure we are signed out
                    await firebase.auth().signOut();
                } catch (e) {
                    // ignore
                }
                return { success: true, note: 'already_exists' };
            }

            return { success: false, error: error.message };
        }
    }

    // Logout
    async logout() {
        try {
            console.log('[AuthManager] Logout called');
            // Sign out from Firebase
            await firebase.auth().signOut();
            
            // Clear local state
            this.currentUser = null;
            localStorage.removeItem('currentUser');
            
            console.log('[AuthManager] Logout complete');
            return { success: true };
            
        } catch (error) {
            console.error('[AuthManager] Logout error:', error);
            return { success: false, error: error.message };
        }
    }

    // Check authentication
    isAuthenticated() {
        // Check both this.currentUser and localStorage to handle timing issues
        if (this.currentUser !== null) {
            return true;
        }
        // Fallback to localStorage if currentUser not set yet
        const savedUser = localStorage.getItem('currentUser');
        return savedUser !== null;
    }

    isAdmin() {
        // Check this.currentUser first
        if (this.currentUser && this.currentUser.role === 'admin') {
            console.log('[isAdmin] Returning true from this.currentUser');
            return true;
        }
        // Fallback to localStorage
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
        const isAdmin = currentUser && currentUser.role === 'admin';
        console.log('[isAdmin] role=' + (currentUser?.role) + ', isAdmin=' + isAdmin);
        if (currentUser) {
            console.log('[isAdmin] Full user object:', JSON.stringify(currentUser));
        }
        return isAdmin;
    }

    getCurrentUser() {
        // Return this.currentUser, but fallback to localStorage if needed
        if (this.currentUser) {
            return this.currentUser;
        }
        const savedUser = localStorage.getItem('currentUser');
        return savedUser ? JSON.parse(savedUser) : null;
    }
}

// Initialize Auth Manager
const authManager = new AuthManager();