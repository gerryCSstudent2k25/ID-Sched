// Add these functions to your existing data.js file

// Admin Settings Functions
const db = {
    // ... existing functions ...
    
    // Admin Settings
    async saveSystemConfig(config) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('config');
            await docRef.set({
                system: config,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving system config:', error);
            return { success: false, error: error.message };
        }
    },
    
    async saveAppointmentSchedule(schedule) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('appointment');
            await docRef.set({
                schedule: schedule,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving appointment schedule:', error);
            return { success: false, error: error.message };
        }
    },
    
    async saveAppointmentRules(rules) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('appointment');
            await docRef.set({
                rules: rules,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving appointment rules:', error);
            return { success: false, error: error.message };
        }
    },
    
    async saveProcessingWorkflow(workflow) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('processing');
            await docRef.set({
                workflow: workflow,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving processing workflow:', error);
            return { success: false, error: error.message };
        }
    },
    
    async saveEmailSettings(settings) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('notifications');
            await docRef.set({
                email: settings,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving email settings:', error);
            return { success: false, error: error.message };
        }
    },
    
    async saveSecuritySettings(settings) {
        try {
            const docRef = firebase.firestore().collection('system_settings').doc('security');
            await docRef.set({
                settings: settings,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: authManager.getCurrentUser().id
            }, { merge: true });
            return { success: true };
        } catch (error) {
            console.error('Error saving security settings:', error);
            return { success: false, error: error.message };
        }
    },
    
    async getAdminSettings() {
        try {
            const settings = {};
            
            // Get all settings documents
            const collections = ['config', 'appointment', 'processing', 'notifications', 'security'];
            
            for (const collection of collections) {
                const doc = await firebase.firestore().collection('system_settings').doc(collection).get();
                if (doc.exists) {
                    const data = doc.data();
                    switch(collection) {
                        case 'config':
                            settings.system = data.system || {};
                            break;
                        case 'appointment':
                            settings.appointment = { ...data.schedule, ...data.rules };
                            break;
                        case 'processing':
                            settings.processing = data.workflow || {};
                            break;
                        case 'notifications':
                            settings.notifications = data.email || {};
                            break;
                        case 'security':
                            settings.security = data.settings || {};
                            break;
                    }
                }
            }
            
            return settings;
        } catch (error) {
            console.error('Error getting admin settings:', error);
            return null;
        }
    },
    
    // User Management
    async getAllUsers() {
        try {
            const snapshot = await firebase.firestore().collection('users').get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting users:', error);
            return [];
        }
    },
    
    async getAdmins() {
        try {
            const snapshot = await firebase.firestore().collection('users')
                .where('role', '==', 'admin')
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting admins:', error);
            return [];
        }
    },
    
    async getUserById(userId) {
        try {
            const doc = await firebase.firestore().collection('users').doc(userId).get();
            if (doc.exists) {
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting user:', error);
            return null;
        }
    },
    
    async addAdmin(email) {
        try {
            // Check if user exists
            const userQuery = await firebase.firestore().collection('users')
                .where('email', '==', email)
                .limit(1)
                .get();
            
            if (userQuery.empty) {
                return { success: false, error: 'User not found' };
            }
            
            const userDoc = userQuery.docs[0];
            
            // Update user role to admin
            await firebase.firestore().collection('users').doc(userDoc.id).update({
                role: 'admin',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            return { success: true };
        } catch (error) {
            console.error('Error adding admin:', error);
            return { success: false, error: error.message };
        }
    },
    
    async removeAdmin(userId) {
        try {
            // Don't allow removing the last admin
            const admins = await this.getAdmins();
            if (admins.length <= 1) {
                return { success: false, error: 'Cannot remove the last admin' };
            }
            
            // Update user role to student
            await firebase.firestore().collection('users').doc(userId).update({
                role: 'student',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            return { success: true };
        } catch (error) {
            console.error('Error removing admin:', error);
            return { success: false, error: error.message };
        }
    },
    
    async updateUser(userId, userData) {
        try {
            await firebase.firestore().collection('users').doc(userId).update({
                ...userData,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            return { success: true };
        } catch (error) {
            console.error('Error updating user:', error);
            return { success: false, error: error.message };
        }
    },
    
    async updateAdminProfile(adminId, profileData) {
        try {
            await firebase.firestore().collection('users').doc(adminId).update({
                ...profileData,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            return { success: true };
        } catch (error) {
            console.error('Error updating admin profile:', error);
            return { success: false, error: error.message };
        }
    },
    
    // Audit Logs
    async logAdminAction(logEntry) {
        try {
            await firebase.firestore().collection('audit_logs').add({
                ...logEntry,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('Error logging admin action:', error);
        }
    },
    
    async getAuditLogs() {
        try {
            const snapshot = await firebase.firestore().collection('audit_logs')
                .orderBy('timestamp', 'desc')
                .limit(100)
                .get();
            return snapshot.docs.map(doc => doc.data());
        } catch (error) {
            console.error('Error getting audit logs:', error);
            return [];
        }
    },
    
    async clearOldAuditLogs(retentionDays) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
            
            const snapshot = await firebase.firestore().collection('audit_logs')
                .where('timestamp', '<', cutoffDate)
                .get();
            
            const batch = firebase.firestore().batch();
            snapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });
            
            await batch.commit();
            return { success: true, deleted: snapshot.size };
        } catch (error) {
            console.error('Error clearing old logs:', error);
            return { success: false, error: error.message };
        }
    },
    
    // Real-time Listeners
    onUsersChanged(callback) {
        return firebase.firestore().collection('users')
            .onSnapshot((snapshot) => {
                const users = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                callback(users);
            });
    },
    
    onSettingsChanged(callback) {
        return firebase.firestore().collection('system_settings')
            .onSnapshot((snapshot) => {
                const settings = {};
                snapshot.docs.forEach(doc => {
                    const data = doc.data();
                    settings[doc.id] = data;
                });
                callback(settings);
            });
    }
};

// Make db globally available
window.db = db;