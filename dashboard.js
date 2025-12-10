// Student Dashboard Functionality
class StudentDashboard {
    constructor() {
        this.currentUser = authManager.getCurrentUser();
        this.init();
    }

    async init() {
        await this.loadUserData();
        await this.loadAppointments();
        this.setupEventListeners();
    }

    async loadUserData() {
        try {
            const user = authManager.getCurrentUser();
            this.updateUIWithUserData(user);
        } catch (error) {
            console.error('Error loading user data:', error);
            this.showToast('Error loading user data', 'error');
        }
    }

    async loadAppointments() {
        try {
            const appointments = db.getAppointmentsByStudentId(this.currentUser.id);
            this.renderAppointments(appointments);
        } catch (error) {
            console.error('Error loading appointments:', error);
            this.showToast('Error loading appointments', 'error');
        }
    }

    renderAppointments(appointments) {
        const container = document.getElementById('appointmentsContainer');
        if (!container) return;

        if (appointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <h3>No Appointments</h3>
                    <p>You haven't scheduled any appointments yet.</p>
                </div>
            `;
            return;
        }

        // Sort appointments by date (newest first)
        appointments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        container.innerHTML = appointments.map(appointment => `
            <div class="appointment-card" data-id="${appointment.id}">
                <div class="appointment-header">
                    <h4>${this.getAppointmentTypeText(appointment.type)}</h4>
                    <span class="status-badge status-${appointment.status}">
                        ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                    </span>
                </div>
                <div class="appointment-body">
                    <div class="appointment-info">
                        <p><strong>Requested Date:</strong> ${formatDate(appointment.preferredDate)}</p>
                        <p><strong>Preferred Time:</strong> ${this.getTimeText(appointment.preferredTime)}</p>
                        <p><strong>Submitted:</strong> ${formatDate(appointment.createdAt)}</p>
                        ${appointment.notes ? `<p><strong>Notes:</strong> ${appointment.notes}</p>` : ''}
                    </div>
                    ${appointment.adminRemarks ? `
                        <div class="admin-remarks">
                            <strong>Admin Remarks:</strong>
                            <p>${appointment.adminRemarks}</p>
                        </div>
                    ` : ''}
                </div>
                <div class="appointment-progress">
                    <div class="progress-bar">
                        <div class="progress" style="width: ${this.getProgressWidth(appointment.status)}%"></div>
                    </div>
                    <div class="progress-labels">
                        <span class="${appointment.status === 'pending' ? 'active' : ''}">Pending</span>
                        <span class="${appointment.status === 'approved' ? 'active' : ''}">Approved</span>
                        <span class="${appointment.status === 'scheduled' ? 'active' : ''}">Scheduled</span>
                        <span class="${appointment.status === 'completed' ? 'active' : ''}">Completed</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    getProgressWidth(status) {
        const progressMap = {
            'pending': 25,
            'approved': 50,
            'scheduled': 75,
            'completed': 100,
            'rejected': 0
        };
        return progressMap[status] || 0;
    }

    updateUIWithUserData(userData) {
        // Update user info in dashboard
        const userNameElement = document.getElementById('userName');
        const userAvatarElement = document.getElementById('userAvatar');
        const welcomeNameElement = document.getElementById('welcomeName');

        if (userNameElement) {
            userNameElement.textContent = userData.fullName || 'Student';
        }

        if (welcomeNameElement) {
            welcomeNameElement.textContent = userData.fullName || 'Student';
        }

        if (userAvatarElement) {
            if (userData.profilePicture) {
                userAvatarElement.src = userData.profilePicture;
            } else {
                // Generate avatar based on name
                const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.fullName || 'Student')}&background=random`;
                userAvatarElement.src = avatarUrl;
            }
        }
    }

    setupEventListeners() {
        // Sidebar buttons
        const scheduleBtn = document.getElementById('scheduleAppointmentBtn');
        if (scheduleBtn) {
            scheduleBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.openScheduleModal();
            });
        }

        const uploadBtn = document.getElementById('uploadDocumentsBtn');
        if (uploadBtn) {
            uploadBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.openUploadModal();
            });
        }

        // Header action buttons
        const topSchedule = document.getElementById('topScheduleBtn');
        if (topSchedule) {
            topSchedule.addEventListener('click', () => {
                this.openScheduleModal();
                showToast('Schedule Appointment opened', 'info');
            });
        }

        const topStatus = document.getElementById('topStatusBtn');
        if (topStatus) {
            topStatus.addEventListener('click', () => {
                setTimeout(() => {
                    const statusSection = document.getElementById('idstatus');
                    if (statusSection) {
                        statusSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        statusSection.parentElement.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('ID Status loaded', 'success');
            });
        }

        const topDocuments = document.getElementById('topDocumentsBtn');
        if (topDocuments) {
            topDocuments.addEventListener('click', () => {
                this.openUploadModal();
                showToast('Document Upload opened', 'info');
            });
        }

        const topHistory = document.getElementById('topHistoryBtn');
        if (topHistory) {
            topHistory.addEventListener('click', () => {
                setTimeout(() => {
                    const appointmentsSection = document.getElementById('appointments');
                    if (appointmentsSection) {
                        appointmentsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        appointmentsSection.parentElement.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Appointment History loaded', 'success');
            });
        }

        // Quick action buttons
        const quickSchedule = document.getElementById('quickScheduleBtn');
        if (quickSchedule) {
            quickSchedule.addEventListener('click', () => this.openScheduleModal());
        }

        const quickUpload = document.getElementById('quickUploadBtn');
        if (quickUpload) {
            quickUpload.addEventListener('click', () => this.openUploadModal());
        }

        const quickStatus = document.getElementById('quickStatusBtn');
        if (quickStatus) {
            quickStatus.addEventListener('click', () => {
                setTimeout(() => {
                    const statusSection = document.getElementById('idstatus');
                    if (statusSection) {
                        statusSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        statusSection.parentElement.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
            });
        }

        // Refresh buttons
        const refreshStatus = document.getElementById('refreshStatusBtn');
        if (refreshStatus) {
            refreshStatus.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadUserData();
                showToast('ID Status refreshed', 'info');
            });
        }

        const refreshAppointment = document.getElementById('refreshAppointmentBtn');
        if (refreshAppointment) {
            refreshAppointment.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadAppointments();
                showToast('Appointment Status refreshed', 'info');
            });
        }

        const refreshHistory = document.getElementById('refreshHistoryBtn');
        if (refreshHistory) {
            refreshHistory.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadAppointments();
                showToast('Appointment History refreshed', 'info');
            });
        }

        const refreshDocuments = document.getElementById('refreshDocumentsBtn');
        if (refreshDocuments) {
            refreshDocuments.addEventListener('click', (e) => {
                e.preventDefault();
                showToast('Document Status refreshed', 'info');
            });
        }
    }

    openScheduleModal() {
        document.getElementById('scheduleModal').style.display = 'flex';
        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('preferredDate').min = today;
    }

    openUploadModal() {
        document.getElementById('uploadModal').style.display = 'flex';
    }

    showToast(message, type) {
        showToast(message, type);
    }

    getAppointmentTypeText(type) {
        const types = {
            'new_id': 'New ID Application',
            'replacement': 'ID Replacement',
            'renewal': 'ID Renewal'
        };
        return types[type] || 'ID Appointment';
    }

    getTimeText(time) {
        const times = {
            'morning': 'Morning (9:00 AM - 12:00 PM)',
            'afternoon': 'Afternoon (1:00 PM - 4:00 PM)'
        };
        return times[time] || time;
    }
}

// Initialize dashboard when available
let studentDashboard;