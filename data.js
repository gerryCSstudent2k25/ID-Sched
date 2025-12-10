// LocalStorage Database Manager
class Database {
    constructor() {
        this.init();
    }

    init() {
        // Initialize default data if not exists
        if (!localStorage.getItem('users')) {
            this.createDefaultData();
        } else {
            // Users exist, but ensure default admin user exists
            const users = this.getUsers();
            const adminExists = users.some(u => u.email === 'admin@school.edu');
            if (!adminExists) {
                // Add default admin user
                users.unshift({
                    id: 'admin-1',
                    fullName: 'System Administrator',
                    email: 'admin@school.edu',
                    password: 'admin123',
                    role: 'admin',
                    studentId: 'ADMIN001',
                    department: 'Administration',
                    profilePicture: null,
                    createdAt: new Date().toISOString(),
                    emailVerified: true
                });
                localStorage.setItem('users', JSON.stringify(users));
                console.log('[Database] Added default admin user');
            }
        }
    }

    createDefaultData() {
        const defaultUsers = [
            {
                id: 'admin-1',
                fullName: 'System Administrator',
                email: 'admin@school.edu',
                password: 'admin123',
                role: 'admin',
                studentId: 'ADMIN001',
                department: 'Administration',
                profilePicture: null,
                createdAt: new Date().toISOString(),
                emailVerified: true
            }
        ];

        const defaultAppointments = [];
        const defaultActivity = [];
        const defaultDocuments = [];

        localStorage.setItem('users', JSON.stringify(defaultUsers));
        localStorage.setItem('appointments', JSON.stringify(defaultAppointments));
        localStorage.setItem('activity', JSON.stringify(defaultActivity));
        localStorage.setItem('documents', JSON.stringify(defaultDocuments));
        localStorage.setItem('settings', JSON.stringify({}));
        
        // DO NOT clear currentUser - users should stay logged in when navigating between pages
    }

    // User methods
    getUsers() {
        return JSON.parse(localStorage.getItem('users') || '[]');
    }

    getUserById(id) {
        const users = this.getUsers();
        return users.find(user => user.id === id);
    }

    getUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }

    createUser(userData) {
        const users = this.getUsers();
        const newUser = {
            id: 'user-' + Date.now(),
            role: 'student', // default role
            ...userData,     // userData can override role if needed
            createdAt: new Date().toISOString(),
            emailVerified: false
        };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        return newUser;
    }

    updateUser(userId, updates) {
        const users = this.getUsers();
        const userIndex = users.findIndex(user => user.id === userId);
        if (userIndex !== -1) {
            users[userIndex] = { ...users[userIndex], ...updates };
            localStorage.setItem('users', JSON.stringify(users));
            return users[userIndex];
        }
        return null;
    }

    // Appointment methods
    getAppointments() {
        return JSON.parse(localStorage.getItem('appointments') || '[]');
    }

    getAppointmentsByStudentId(studentId) {
        const appointments = this.getAppointments();
        return appointments.filter(apt => apt.studentId === studentId);
    }

    getPendingAppointments() {
        const appointments = this.getAppointments();
        return appointments.filter(apt => apt.status === 'pending');
    }

    createAppointment(appointmentData) {
        const appointments = this.getAppointments();
        const newAppointment = {
            id: 'apt-' + Date.now(),
            ...appointmentData,
            createdAt: new Date().toISOString()
        };
        appointments.push(newAppointment);
        localStorage.setItem('appointments', JSON.stringify(appointments));
        
        // Log activity
        this.logActivity('appointment_created', `Student created appointment ${newAppointment.id}`);
        
        return newAppointment;
    }

    updateAppointment(appointmentId, updates) {
        const appointments = this.getAppointments();
        const aptIndex = appointments.findIndex(apt => apt.id === appointmentId);
        if (aptIndex !== -1) {
            appointments[aptIndex] = { ...appointments[aptIndex], ...updates };
            localStorage.setItem('appointments', JSON.stringify(appointments));
            
            // Log activity
            this.logActivity('appointment_updated', `Appointment ${appointmentId} updated to ${updates.status}`);
            
            return appointments[aptIndex];
        }
        return null;
    }

    deleteAppointment(appointmentId) {
        const appointments = this.getAppointments();
        const filtered = appointments.filter(apt => apt.id !== appointmentId);
        if (filtered.length === appointments.length) return false;
        localStorage.setItem('appointments', JSON.stringify(filtered));
        this.logActivity('appointment_deleted', `Appointment ${appointmentId} deleted`);
        return true;
    }

    // Activity methods
    getActivity() {
        return JSON.parse(localStorage.getItem('activity') || '[]');
    }

    logActivity(type, description, userId = null) {
        const activity = this.getActivity();
        const newActivity = {
            id: 'act-' + Date.now(),
            type,
            description,
            userId,
            timestamp: new Date().toISOString()
        };
        activity.unshift(newActivity);
        localStorage.setItem('activity', JSON.stringify(activity));
        return newActivity;
    }

    // Document methods
    getDocuments() {
        return JSON.parse(localStorage.getItem('documents') || '[]');
    }

    getDocumentsByStudentId(studentId) {
        const documents = this.getDocuments();
        return documents.filter(doc => doc.studentId === studentId);
    }

    createDocument(documentData) {
        const documents = this.getDocuments();
        const newDocument = {
            id: 'doc-' + Date.now(),
            ...documentData,
            uploadedAt: new Date().toISOString()
        };
        documents.push(newDocument);
        localStorage.setItem('documents', JSON.stringify(documents));
        return newDocument;
    }

    // Stats methods
    getStats() {
        const users = this.getUsers();
        const appointments = this.getAppointments();
        const documents = this.getDocuments();

        return {
            totalUsers: users.length,
            totalAppointments: appointments.length,
            pendingAppointments: appointments.filter(apt => apt.status === 'pending').length,
            pendingDocuments: documents.filter(doc => doc.status === 'pending').length,
            completedAppointments: appointments.filter(apt => apt.status === 'completed').length
        };
    }
}

// Initialize database
const db = new Database();

// Utility functions
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';
    
    toast.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

function showLoading(show = true) {
    const loadingSpinner = document.getElementById('loadingSpinner');
    if (loadingSpinner) {
        loadingSpinner.style.display = show ? 'flex' : 'none';
    }
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
}