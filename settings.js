// Settings Manager
class SettingsManager {
    constructor() {
        this.currentUser = authManager.getCurrentUser();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSettings();
    }

    setupEventListeners() {
        // Profile form
        document.getElementById('profileForm').addEventListener('submit', this.handleProfileUpdate.bind(this));
        
        // Password form
        document.getElementById('changePasswordForm').addEventListener('submit', this.handlePasswordChange.bind(this));
        
        // Avatar upload
        document.getElementById('uploadAvatarBtn').addEventListener('click', () => {
            document.getElementById('avatarUpload').click();
        });
        
        document.getElementById('avatarUpload').addEventListener('change', this.handleAvatarUpload.bind(this));
        document.getElementById('removeAvatarBtn').addEventListener('click', this.handleRemoveAvatar.bind(this));
        
        // Theme selection
        document.getElementById('themeSelect').addEventListener('change', this.handleThemeChange.bind(this));
        
        // Account actions
        document.getElementById('downloadDataBtn').addEventListener('click', this.handleDownloadData.bind(this));
        document.getElementById('deleteAccountBtn').addEventListener('click', this.handleDeleteAccount.bind(this));
        document.getElementById('disconnectGoogleBtn').addEventListener('click', this.handleDisconnectGoogle.bind(this));
        
        // Toggle switches
        this.setupToggleSwitches();
    }

    async loadSettings() {
        try {
            const user = authManager.getCurrentUser();
            
            // Load notification preferences
            if (user.notificationPreferences) {
                this.loadNotificationPreferences(user.notificationPreferences);
            }
            
            // Load security settings
            if (user.securitySettings) {
                this.loadSecuritySettings(user.securitySettings);
            }
            
            // Load preferences
            this.loadPreferences(user);
        } catch (error) {
            console.error('Error loading settings:', error);
            showToast('Error loading settings', 'error');
        }
    }

    loadNotificationPreferences(preferences) {
        const toggles = {
            'emailNotificationsToggle': preferences.emailNotifications,
            'appointmentRemindersToggle': preferences.appointmentReminders,
            'statusUpdatesToggle': preferences.statusUpdates,
            'promotionalEmailsToggle': preferences.promotionalEmails
        };

        Object.entries(toggles).forEach(([toggleId, value]) => {
            const toggle = document.getElementById(toggleId);
            if (toggle) {
                toggle.checked = value || false;
            }
        });
    }

    loadSecuritySettings(settings) {
        const toggles = {
            'twoFactorToggle': settings.twoFactorAuth,
            'loginNotificationsToggle': settings.loginNotifications
        };

        Object.entries(toggles).forEach(([toggleId, value]) => {
            const toggle = document.getElementById(toggleId);
            if (toggle) {
                toggle.checked = value || false;
            }
        });
    }

    loadPreferences(userData) {
        // Theme
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.getElementById('themeSelect').value = savedTheme;

        // Language
        document.getElementById('languageSelect').value = userData.language || 'en';

        // Timezone
        document.getElementById('timezoneSelect').value = userData.timezone || 'utc';
    }

    setupToggleSwitches() {
        // Notification toggles
        const notificationToggles = [
            'emailNotificationsToggle',
            'appointmentRemindersToggle',
            'statusUpdatesToggle',
            'promotionalEmailsToggle'
        ];

        notificationToggles.forEach(toggleId => {
            const toggle = document.getElementById(toggleId);
            if (toggle) {
                toggle.addEventListener('change', () => {
                    this.saveNotificationPreferences();
                });
            }
        });

        // Security toggles
        const securityToggles = [
            'twoFactorToggle',
            'loginNotificationsToggle'
        ];

        securityToggles.forEach(toggleId => {
            const toggle = document.getElementById(toggleId);
            if (toggle) {
                toggle.addEventListener('change', () => {
                    this.saveSecuritySettings();
                });
            }
        });

        // Preference selects
        document.getElementById('languageSelect').addEventListener('change', this.savePreferences.bind(this));
        document.getElementById('timezoneSelect').addEventListener('change', this.savePreferences.bind(this));
    }

    async handleProfileUpdate(e) {
        e.preventDefault();
        
        const profileData = {
            fullName: document.getElementById('profileFullName').value,
            studentId: document.getElementById('profileStudentId').value,
            department: document.getElementById('profileDepartment').value,
            phone: document.getElementById('profilePhone').value
        };

        try {
            showLoading(true);
            const result = await authManager.updateProfile(this.currentUser.id, profileData);
            
            if (result.success) {
                showLoading(false);
                showToast('Profile updated successfully', 'success');
                
                // Update UI
                document.getElementById('settingsUserName').textContent = profileData.fullName;
                
                // Update avatar if name changed
                const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(profileData.fullName)}&background=random`;
                document.getElementById('settingsAvatar').src = avatarUrl;
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            showLoading(false);
            console.error('Error updating profile:', error);
            showToast('Error updating profile', 'error');
        }
    }

    async handlePasswordChange(e) {
        e.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmNewPassword = document.getElementById('confirmNewPassword').value;

        // Validation
        if (newPassword !== confirmNewPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            showLoading(true);
            
            // In a real app, this would verify current password and update it
            // For this demo, we'll simulate the process
            
            // Check if current password matches
            if (this.currentUser.password !== currentPassword) {
                throw new Error('Current password is incorrect');
            }

            // Update password in database
            const result = await authManager.updateProfile(this.currentUser.id, {
                password: newPassword
            });

            showLoading(false);
            showToast('Password updated successfully', 'success');
            document.getElementById('changePasswordForm').reset();
        } catch (error) {
            showLoading(false);
            console.error('Error changing password:', error);
            showToast(error.message, 'error');
        }
    }

    async handleAvatarUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type and size
        if (!file.type.startsWith('image/')) {
            showToast('Please select an image file', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            showToast('Image size must be less than 5MB', 'error');
            return;
        }

        try {
            showLoading(true);
            
            // In a real app, this would upload to a server
            // For this demo, we'll create a local URL
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageUrl = e.target.result;
                
                // Update user profile
                authManager.updateProfile(this.currentUser.id, {
                    profilePicture: imageUrl
                }).then(() => {
                    // Update UI
                    document.getElementById('settingsAvatar').src = imageUrl;
                    document.getElementById('avatarPreview').src = imageUrl;
                    
                    showLoading(false);
                    showToast('Profile picture updated successfully', 'success');
                });
            };
            reader.readAsDataURL(file);

        } catch (error) {
            showLoading(false);
            console.error('Error uploading avatar:', error);
            showToast('Error uploading profile picture', 'error');
        }
    }

    async handleRemoveAvatar() {
        try {
            showLoading(true);
            
            // Set default avatar
            const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(this.currentUser.fullName || 'User')}&background=random`;
            
            // Update user profile
            const result = await authManager.updateProfile(this.currentUser.id, {
                profilePicture: null
            });

            // Update UI
            document.getElementById('settingsAvatar').src = defaultAvatar;
            document.getElementById('avatarPreview').src = defaultAvatar;

            showLoading(false);
            showToast('Profile picture removed', 'success');
        } catch (error) {
            showLoading(false);
            console.error('Error removing avatar:', error);
            showToast('Error removing profile picture', 'error');
        }
    }

    async handleThemeChange(e) {
        const theme = e.target.value;
        localStorage.setItem('theme', theme);
        document.body.setAttribute('data-theme', theme);
        
        // Update theme toggle icon
        const themeToggle = document.getElementById('themeToggle');
        const icon = themeToggle.querySelector('i');
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        await this.savePreferences();
    }

    async saveNotificationPreferences() {
        const preferences = {
            emailNotifications: document.getElementById('emailNotificationsToggle').checked,
            appointmentReminders: document.getElementById('appointmentRemindersToggle').checked,
            statusUpdates: document.getElementById('statusUpdatesToggle').checked,
            promotionalEmails: document.getElementById('promotionalEmailsToggle').checked
        };

        try {
            await authManager.updateProfile(this.currentUser.id, {
                notificationPreferences: preferences
            });
            
            showToast('Notification preferences saved', 'success');
        } catch (error) {
            console.error('Error saving notification preferences:', error);
        }
    }

    async saveSecuritySettings() {
        const settings = {
            twoFactorAuth: document.getElementById('twoFactorToggle').checked,
            loginNotifications: document.getElementById('loginNotificationsToggle').checked
        };

        try {
            await authManager.updateProfile(this.currentUser.id, {
                securitySettings: settings
            });
            
            showToast('Security settings saved', 'success');
        } catch (error) {
            console.error('Error saving security settings:', error);
        }
    }

    async savePreferences() {
        const preferences = {
            language: document.getElementById('languageSelect').value,
            timezone: document.getElementById('timezoneSelect').value,
            theme: document.getElementById('themeSelect').value
        };

        try {
            await authManager.updateProfile(this.currentUser.id, {
                preferences: preferences
            });
            
            showToast('Preferences saved', 'success');
        } catch (error) {
            console.error('Error saving preferences:', error);
        }
    }

    async handleDownloadData() {
        try {
            showLoading(true);
            
            // Collect user data
            const user = authManager.getCurrentUser();
            const appointments = db.getAppointmentsByStudentId(user.id);
            const documents = db.getDocumentsByStudentId(user.id);

            const userData = {
                profile: user,
                appointments: appointments,
                documents: documents,
                generatedAt: new Date().toISOString()
            };

            // Create and download JSON file
            const dataStr = JSON.stringify(userData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `user-data-${user.id}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            showLoading(false);
            showToast('Data download started', 'success');
        } catch (error) {
            showLoading(false);
            console.error('Error downloading data:', error);
            showToast('Error downloading data', 'error');
        }
    }

    async handleDeleteAccount() {
        if (!confirm('Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.')) {
            return;
        }

        try {
            showLoading(true);
            
            // Get current user
            const user = authManager.getCurrentUser();
            
            // Don't allow admin to delete their own account through UI
            if (user.role === 'admin') {
                showLoading(false);
                showToast('Admin accounts cannot be deleted through this interface', 'error');
                return;
            }
            
            // Get all users and remove current user
            const users = db.getUsers().filter(u => u.id !== user.id);
            localStorage.setItem('users', JSON.stringify(users));
            
            // Remove user's appointments
            const appointments = db.getAppointments().filter(apt => apt.studentId !== user.id);
            localStorage.setItem('appointments', JSON.stringify(appointments));
            
            // Remove user's documents
            const documents = db.getDocuments().filter(doc => doc.studentId !== user.id);
            localStorage.setItem('documents', JSON.stringify(documents));
            
            // Logout user
            await authManager.logout();
            
            showLoading(false);
            showToast('Account deleted successfully', 'success');
            
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } catch (error) {
            showLoading(false);
            console.error('Error deleting account:', error);
            showToast('Error deleting account', 'error');
        }
    }

    async handleDisconnectGoogle() {
        try {
            // This would require additional setup with Firebase Auth
            showToast('Google account disconnect feature would be implemented here', 'info');
        } catch (error) {
            console.error('Error disconnecting Google:', error);
            showToast('Error disconnecting Google account', 'error');
        }
    }
}