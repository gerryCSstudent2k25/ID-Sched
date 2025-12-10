// Admin Dashboard Functionality
class AdminDashboard {
    constructor() {
        console.log('[AdminDashboard] Constructor called');
        try {
            this.currentUser = authManager.getCurrentUser();
            console.log('[AdminDashboard] Current user:', this.currentUser);
            if (!this.currentUser) {
                throw new Error('Current user is not authenticated');
            }
            this.init();
        } catch (error) {
            console.error('[AdminDashboard] Constructor error:', error);
            showToast('Error initializing admin dashboard', 'error');
        }
    }

    async init() {
        await this.loadStats();
        await this.loadPendingAppointments();
        await this.loadAllAppointments();
        await this.loadRecentActivity();
        this.setupEventListeners();
    }

    async loadStats() {
        try {
            showLoading(true);
            
            const stats = db.getStats();
            this.updateStatsUI(stats);
            showLoading(false);
        } catch (error) {
            console.error('Error loading stats:', error);
            showLoading(false);
            showToast('Error loading dashboard statistics', 'error');
        }
    }

    updateStatsUI(stats) {
        document.getElementById('totalAppointments').textContent = stats.totalAppointments;
        document.getElementById('pendingAppointments').textContent = stats.pendingAppointments;
        document.getElementById('totalUsers').textContent = stats.totalUsers;
        document.getElementById('pendingDocuments').textContent = stats.pendingDocuments;
    }

    async loadPendingAppointments() {
        try {
            const pendingAppointments = db.getPendingAppointments();
            const appointments = [];

            for (const appointment of pendingAppointments) {
                // Get student info
                const student = db.getUserById(appointment.studentId);
                appointment.student = student;
                appointments.push(appointment);
            }

            this.renderPendingAppointments(appointments);
        } catch (error) {
            console.error('Error loading pending appointments:', error);
            showToast('Error loading pending appointments', 'error');
        }
    }

    renderPendingAppointments(appointments) {
        const container = document.getElementById('pendingAppointmentsContainer');
        if (!container) return;

        if (appointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <h3>No Pending Appointments</h3>
                    <p>All appointments have been processed.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = appointments.map(appointment => `
            <div class="appointment-card" data-id="${appointment.id}">
                <div class="appointment-header">
                    <div class="student-info">
                        <img src="${appointment.student?.profilePicture || 'https://ui-avatars.com/api/?name=Student&background=random'}" 
                             alt="Student" class="student-avatar">
                        <div>
                            <h4>${appointment.student?.fullName || 'Unknown Student'}</h4>
                            <p>${appointment.student?.email || ''}</p>
                        </div>
                    </div>
                    <span class="status-badge status-pending">Pending</span>
                </div>
                <div class="appointment-body">
                    <div class="appointment-details">
                        <p><strong>Type:</strong> ${this.getAppointmentTypeText(appointment.type)}</p>
                        <p><strong>Preferred Date:</strong> ${formatDate(appointment.preferredDate)}</p>
                        <p><strong>Preferred Time:</strong> ${this.getTimeText(appointment.preferredTime)}</p>
                        <p><strong>Submitted:</strong> ${formatDate(appointment.createdAt)}</p>
                        ${appointment.notes ? `<p><strong>Notes:</strong> ${appointment.notes}</p>` : ''}
                    </div>
                    <div class="appointment-actions">
                        <button class="btn btn-success btn-sm" onclick="adminDashboard.approveAppointment('${appointment.id}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="adminDashboard.rejectAppointment('${appointment.id}')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="adminDashboard.viewAppointmentDetails('${appointment.id}')">
                            <i class="fas fa-eye"></i> Details
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="adminDashboard.manageAppointment('${appointment.id}')">
                            <i class="fas fa-edit"></i> Manage
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="adminDashboard.deleteAppointment('${appointment.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async approveAppointment(appointmentId) {
        try {
            console.log('[AdminDashboard] Approving appointment:', appointmentId);
            showLoading(true);
            const updatedAppointment = db.updateAppointment(appointmentId, {
                status: 'approved',
                processedBy: this.currentUser.id,
                processedAt: new Date().toISOString(),
                adminRemarks: 'Your appointment has been approved. Please wait for scheduling.'
            });

            // Log activity
            db.logActivity('appointment_approved', `Approved appointment ${appointmentId}`, this.currentUser.id);

            showLoading(false);
            showToast('Appointment approved successfully', 'success');
            await this.loadPendingAppointments();
            await this.loadStats();
            await this.loadRecentActivity();
        } catch (error) {
            showLoading(false);
            console.error('Error approving appointment:', error);
            showToast('Error approving appointment', 'error');
        }
    }

    async rejectAppointment(appointmentId) {
        try {
            console.log('[AdminDashboard] Opening rejection modal for appointment:', appointmentId);
            
            // Show rejection modal
            const rejectModal = document.getElementById('rejectModal');
            const rejectIdField = document.getElementById('rejectAppointmentId');
            const rejectReasonField = document.getElementById('rejectionReason');
            
            if (!rejectModal) {
                console.error('[AdminDashboard] Reject modal not found!');
                showToast('Reject modal not found', 'error');
                return;
            }
            
            if (!rejectIdField) {
                console.error('[AdminDashboard] Reject ID field not found!');
                showToast('Reject form not properly initialized', 'error');
                return;
            }
            
            rejectIdField.value = appointmentId;
            rejectReasonField.value = '';
            rejectModal.style.display = 'flex';
            
            console.log('[AdminDashboard] Rejection modal opened successfully');
        } catch (error) {
            console.error('Error opening rejection modal:', error);
            showToast('Error opening rejection form', 'error');
        }
    }

    async submitRejection(appointmentId, reason) {
        try {
            console.log('[AdminDashboard] Submitting rejection for appointment:', appointmentId, 'Reason:', reason);
            
            if (!appointmentId || !reason) {
                showToast('Missing appointment ID or reason', 'error');
                return;
            }
            
            showLoading(true);
            const updatedAppointment = db.updateAppointment(appointmentId, {
                status: 'rejected',
                processedBy: this.currentUser.id,
                processedAt: new Date().toISOString(),
                adminRemarks: reason && reason.trim() !== '' ? reason.trim() : 'Your appointment has been rejected. Please contact administration for more information.'
            });

            // Log activity
            db.logActivity('appointment_rejected', `Rejected appointment ${appointmentId}` , this.currentUser.id);

            console.log('[AdminDashboard] Appointment rejected successfully');
            showLoading(false);
            showToast('Appointment rejected successfully', 'success');
            document.getElementById('rejectModal').style.display = 'none';
            await this.loadPendingAppointments();
            await this.loadAllAppointments();
            await this.loadStats();
            await this.loadRecentActivity();
        } catch (error) {
            showLoading(false);
            console.error('Error rejecting appointment:', error);
            showToast('Error rejecting appointment', 'error');
        }
    }

    async viewAppointmentDetails(appointmentId) {
        try {
            showLoading(true);
            const appointment = db.getAppointments().find(apt => apt.id === appointmentId);
            
            if (!appointment) {
                showToast('Appointment not found', 'error');
                return;
            }

            const student = db.getUserById(appointment.studentId);
            appointment.student = student;

            this.showAppointmentDetails(appointment);
            showLoading(false);
        } catch (error) {
            showLoading(false);
            console.error('Error loading appointment details:', error);
            showToast('Error loading appointment details', 'error');
        }
    }

    showAppointmentDetails(appointment) {
        const modal = document.getElementById('appointmentDetailsModal');
        const content = document.getElementById('appointmentDetailsContent');

        content.innerHTML = `
            <div class="appointment-detail-section">
                <h4>Student Information</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <strong>Name:</strong>
                        <span>${appointment.student?.fullName || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Email:</strong>
                        <span>${appointment.student?.email || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Student ID:</strong>
                        <span>${appointment.student?.studentId || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Department:</strong>
                        <span>${appointment.student?.department || 'N/A'}</span>
                    </div>
                </div>
            </div>

            <div class="appointment-detail-section">
                <h4>Appointment Details</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <strong>Type:</strong>
                        <span>${this.getAppointmentTypeText(appointment.type)}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Status:</strong>
                        <span class="status-badge status-${appointment.status}">
                            ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </span>
                    </div>
                    <div class="detail-item">
                        <strong>Preferred Date:</strong>
                        <span>${formatDate(appointment.preferredDate)}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Preferred Time:</strong>
                        <span>${this.getTimeText(appointment.preferredTime)}</span>
                    </div>
                    <div class="detail-item">
                        <strong>Submitted:</strong>
                        <span>${formatDate(appointment.createdAt)}</span>
                    </div>
                    ${appointment.scheduledDate ? `
                    <div class="detail-item">
                        <strong>Scheduled Date:</strong>
                        <span>${formatDate(appointment.scheduledDate)}</span>
                    </div>
                    ` : ''}
                    ${appointment.scheduledTime ? `
                    <div class="detail-item">
                        <strong>Scheduled Time:</strong>
                        <span>${appointment.scheduledTime}</span>
                    </div>
                    ` : ''}
                </div>
            </div>

            ${appointment.notes ? `
            <div class="appointment-detail-section">
                <h4>Student Notes</h4>
                <p>${appointment.notes}</p>
            </div>
            ` : ''}

            ${appointment.adminRemarks ? `
            <div class="appointment-detail-section">
                <h4>Admin Remarks</h4>
                <p>${appointment.adminRemarks}</p>
            </div>
            ` : ''}

            <div class="appointment-actions" style="margin-top: 20px;">
                <button class="btn btn-primary" onclick="adminDashboard.manageAppointment('${appointment.id}')">
                    <i class="fas fa-edit"></i> Manage Appointment
                </button>
                <button class="btn btn-outline" onclick="adminDashboard.closeModal('appointmentDetailsModal')">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        `;

        modal.style.display = 'flex';
    }

    async manageAppointment(appointmentId) {
        try {
            showLoading(true);
            const appointment = db.getAppointments().find(apt => apt.id === appointmentId);
            
            if (!appointment) {
                showToast('Appointment not found', 'error');
                return;
            }
            
            // Populate the manage form
            document.getElementById('managedAppointmentId').value = appointmentId;
            document.getElementById('appointmentStatus').value = appointment.status;
            document.getElementById('scheduledDate').value = appointment.scheduledDate || '';
            document.getElementById('scheduledTime').value = appointment.scheduledTime || '';
            document.getElementById('adminRemarks').value = appointment.adminRemarks || '';

            document.getElementById('appointmentDetailsModal').style.display = 'none';
            document.getElementById('manageAppointmentModal').style.display = 'flex';
            showLoading(false);
        } catch (error) {
            showLoading(false);
            console.error('Error loading appointment for management:', error);
            showToast('Error loading appointment', 'error');
        }
    }

    // Delete appointment
    async deleteAppointment(appointmentId) {
        try {
            if (!confirm('Are you sure you want to delete this appointment? This action cannot be undone.')) return;
            showLoading(true);
            const success = db.deleteAppointment(appointmentId);
            showLoading(false);
            if (success) {
                showToast('Appointment deleted', 'success');
                await this.loadPendingAppointments();
                await this.loadAllAppointments();
                await this.loadStats();
                await this.loadRecentActivity();
            } else {
                showToast('Appointment not found', 'error');
            }
        } catch (error) {
            showLoading(false);
            console.error('Error deleting appointment:', error);
            showToast('Error deleting appointment', 'error');
        }
    }

    // Load all appointments (any status)
    async loadAllAppointments() {
        try {
            const appointments = db.getAppointments();
            // enrich with student info
            const enriched = appointments.map(appointment => {
                const student = db.getUserById(appointment.studentId) || db.getUserByEmail(appointment.studentEmail) || {};
                return { ...appointment, student };
            });
            this.renderAllAppointments(enriched);
        } catch (error) {
            console.error('Error loading all appointments:', error);
            showToast('Error loading appointments', 'error');
        }
    }

    renderAllAppointments(appointments) {
        const container = document.getElementById('manageAppointmentsContainer');
        if (!container) return;

        if (appointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tasks"></i>
                    <h3>No Appointments</h3>
                    <p>All appointments will appear here.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = appointments.map(appointment => `
            <div class="appointment-card" data-id="${appointment.id}">
                <div class="appointment-header">
                    <div class="student-info">
                        <img src="${appointment.student?.profilePicture || 'https://ui-avatars.com/api/?name=Student&background=random'}" 
                             alt="Student" class="student-avatar">
                        <div>
                            <h4>${appointment.student?.fullName || appointment.studentName || 'Unknown Student'}</h4>
                            <p>${appointment.student?.email || appointment.studentEmail || ''}</p>
                        </div>
                    </div>
                    <span class="status-badge status-${appointment.status}">${appointment.status}</span>
                </div>
                <div class="appointment-body">
                    <div class="appointment-details">
                        <p><strong>Type:</strong> ${this.getAppointmentTypeText(appointment.type)}</p>
                        <p><strong>Preferred Date:</strong> ${formatDate(appointment.preferredDate)}</p>
                        <p><strong>Preferred Time:</strong> ${this.getTimeText(appointment.preferredTime)}</p>
                        <p><strong>Submitted:</strong> ${formatDate(appointment.createdAt)}</p>
                        ${appointment.notes ? `<p><strong>Notes:</strong> ${appointment.notes}</p>` : ''}
                        ${appointment.adminRemarks ? `<p><strong>Admin Remarks:</strong> ${appointment.adminRemarks}</p>` : ''}
                    </div>
                    <div class="appointment-actions">
                        <button class="btn btn-success btn-sm" onclick="adminDashboard.approveAppointment('${appointment.id}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="adminDashboard.rejectAppointment('${appointment.id}')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="adminDashboard.manageAppointment('${appointment.id}')">
                            <i class="fas fa-edit"></i> Manage
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="adminDashboard.viewAppointmentDetails('${appointment.id}')">
                            <i class="fas fa-eye"></i> Details
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="adminDashboard.deleteAppointment('${appointment.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async loadRecentActivity() {
        try {
            const activity = db.getActivity();
            this.renderRecentActivity(activity.slice(0, 10)); // Show last 10 activities
        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    }

    renderRecentActivity(activities) {
        const container = document.getElementById('recentActivityContainer');
        if (!container) return;

        if (activities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>No Recent Activity</h3>
                    <p>Activity will appear here as users interact with the system.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="fas fa-${this.getActivityIcon(activity.type)}"></i>
                </div>
                <div class="activity-content">
                    <p>${activity.description}</p>
                    <small>${formatDateTime(activity.timestamp)}</small>
                </div>
            </div>
        `).join('');
    }

    setupEventListeners() {
        // Sidebar menu buttons
        const pendingBtn = document.getElementById('pendingAppointmentsBtn');
        if (pendingBtn) {
            pendingBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadPendingAppointments();
                // Scroll to pending appointments section
                setTimeout(() => {
                    const pendingSection = document.querySelector('.card:has(#pendingAppointmentsContainer)');
                    if (pendingSection) {
                        pendingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        pendingSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Pending appointments loaded', 'success');
            });
        }

        const manageBtn = document.getElementById('manageAllAppointmentsBtn');
        if (manageBtn) {
            manageBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadAllAppointments();
                // Scroll to manage appointments section
                setTimeout(() => {
                    const manageSection = document.querySelector('.card:has(#manageAppointmentsContainer)');
                    if (manageSection) {
                        manageSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        manageSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Manage appointments loaded', 'success');
            });
        }

        const usersBtn = document.getElementById('manageUsersBtn');
        if (usersBtn) {
            usersBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showUserManagement();
            });
        }

        const docsBtn = document.getElementById('documentReviewBtn');
        if (docsBtn) {
            docsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadDocuments();
                setTimeout(() => {
                    const docsSection = document.querySelector('.card:has(#documentReviewContainer)');
                    if (docsSection) {
                        docsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        docsSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Document review loaded', 'success');
            });
        }

        const reportsBtn = document.getElementById('reportsBtn');
        if (reportsBtn) {
            reportsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.generateReports();
                setTimeout(() => {
                    const reportsSection = document.querySelector('.card:has(#reportsContainer)');
                    if (reportsSection) {
                        reportsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        reportsSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Reports generated successfully', 'success');
            });
        }

        // Manage appointment form
        const manageForm = document.getElementById('manageAppointmentForm');
        if (manageForm) {
            manageForm.addEventListener('submit', this.handleManageAppointment.bind(this));
        } else {
            console.warn('[AdminDashboard] Manage appointment form not found');
        }

        // Reject appointment form
        const rejectFormElement = document.getElementById('rejectForm');
        if (rejectFormElement) {
            rejectFormElement.addEventListener('submit', (e) => {
                e.preventDefault();
                const appointmentId = document.getElementById('rejectAppointmentId').value;
                const reason = document.getElementById('rejectionReason').value;
                if (!reason || reason.trim() === '') {
                    showToast('Please enter a rejection reason', 'warning');
                    return;
                }
                this.submitRejection(appointmentId, reason);
            });
            console.log('[AdminDashboard] Reject form listener attached');
        } else {
            console.warn('[AdminDashboard] Reject form element not found');
        }

        // Quick action buttons
        document.getElementById('processAppointmentsBtn').addEventListener('click', () => {
            this.loadPendingAppointments();
            showToast('Loaded pending appointments', 'info');
        });

        document.getElementById('manageUsersQuickBtn').addEventListener('click', () => {
            this.showUserManagement();
        });

        document.getElementById('generateReportsBtn').addEventListener('click', () => {
            this.generateReports();
        });

        document.getElementById('systemSettingsBtn').addEventListener('click', () => {
            showToast('System settings feature would open here', 'info');
        });

        // View all pending button
        document.getElementById('viewAllPendingBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.loadPendingAppointments();
        });

        // Refresh manage appointments
        const refreshBtn = document.getElementById('refreshManageAppointmentsBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadAllAppointments();
                showToast('Manage appointments refreshed', 'info');
            });
        }

        // Refresh documents
        const refreshDocsBtn = document.getElementById('refreshDocsBtn');
        if (refreshDocsBtn) {
            refreshDocsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.loadDocuments();
                showToast('Document review refreshed', 'info');
            });
        }

        // Refresh reports
        const refreshReportsBtn = document.getElementById('refreshReportsBtn');
        if (refreshReportsBtn) {
            refreshReportsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.generateReports();
                showToast('Reports refreshed', 'info');
            });
        }

        // Close modals when clicking X
        document.querySelectorAll('.close-modal').forEach(button => {
            button.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.style.display = 'none';
                }
            });
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });

        // Header top action buttons (mirror sidebar)
        const topPending = document.getElementById('topPendingBtn');
        if (topPending) {
            topPending.addEventListener('click', () => {
                this.loadPendingAppointments();
                setTimeout(() => {
                    const pendingSection = document.querySelector('.card:has(#pendingAppointmentsContainer)');
                    if (pendingSection) {
                        pendingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        pendingSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Pending appointments loaded', 'success');
            });
        }

        const topManage = document.getElementById('topManageBtn');
        if (topManage) {
            topManage.addEventListener('click', () => {
                this.loadAllAppointments();
                setTimeout(() => {
                    const manageSection = document.querySelector('.card:has(#manageAppointmentsContainer)');
                    if (manageSection) {
                        manageSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        manageSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Manage appointments loaded', 'success');
            });
        }

        const topUsers = document.getElementById('topUsersBtn');
        if (topUsers) topUsers.addEventListener('click', () => { this.showUserManagement(); });

        const topDocs = document.getElementById('topDocsBtn');
        if (topDocs) {
            topDocs.addEventListener('click', () => {
                this.loadDocuments();
                setTimeout(() => {
                    const docsSection = document.querySelector('.card:has(#documentReviewContainer)');
                    if (docsSection) {
                        docsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        docsSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Document review loaded', 'success');
            });
        }

        const topReports = document.getElementById('topReportsBtn');
        if (topReports) {
            topReports.addEventListener('click', () => {
                this.generateReports();
                setTimeout(() => {
                    const reportsSection = document.querySelector('.card:has(#reportsContainer)');
                    if (reportsSection) {
                        reportsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        reportsSection.style.animation = 'pulse 0.5s ease-in-out';
                    }
                }, 100);
                showToast('Reports generated successfully', 'success');
            });
        }
    }

    async handleManageAppointment(e) {
        e.preventDefault();
        
        const appointmentId = document.getElementById('managedAppointmentId').value;
        const status = document.getElementById('appointmentStatus').value;
        const scheduledDate = document.getElementById('scheduledDate').value;
        const scheduledTime = document.getElementById('scheduledTime').value;
        const adminRemarks = document.getElementById('adminRemarks').value;

        try {
            showLoading(true);
            
            const updateData = {
                status: status,
                adminRemarks: adminRemarks,
                processedBy: this.currentUser.id,
                processedAt: new Date().toISOString()
            };

            if (scheduledDate) {
                updateData.scheduledDate = scheduledDate;
            }

            if (scheduledTime) {
                updateData.scheduledTime = scheduledTime;
            }

            const updatedAppointment = db.updateAppointment(appointmentId, updateData);

            showLoading(false);
            showToast('Appointment updated successfully', 'success');
            
            document.getElementById('manageAppointmentModal').style.display = 'none';
            document.getElementById('manageAppointmentForm').reset();
            
            await this.loadPendingAppointments();
            await this.loadStats();
            await this.loadRecentActivity();
        } catch (error) {
            showLoading(false);
            console.error('Error updating appointment:', error);
            showToast('Error updating appointment', 'error');
        }
    }

    async generateReports() {
        try {
            showLoading(true);
            
            // Generate basic report data
            const stats = db.getStats();
            const appointments = db.getAppointments();
            const users = db.getUsers();
            
            const reportData = {
                ...stats,
                appointmentStatus: {},
                userStats: {
                    total: users.length,
                    students: users.filter(u => u.role === 'student').length,
                    admins: users.filter(u => u.role === 'admin').length
                },
                generatedAt: new Date().toISOString(),
                generatedBy: this.currentUser.id
            };

            // Count appointments by status
            appointments.forEach(appointment => {
                const status = appointment.status;
                reportData.appointmentStatus[status] = (reportData.appointmentStatus[status] || 0) + 1;
            });

            // Log activity
            db.logActivity('report_generated', 'Generated system report', this.currentUser.id);

            // Display report in the reports container
            this.displayReports(reportData);

            showLoading(false);
            showToast('Report generated successfully', 'success');

        } catch (error) {
            showLoading(false);
            console.error('Error generating report:', error);
            showToast('Error generating report', 'error');
        }
    }

    displayReports(reportData) {
        const container = document.getElementById('reportsContainer');
        if (!container) return;

        const html = `
            <div class="report-summary">
                <div class="report-section">
                    <h4>User Statistics</h4>
                    <div class="stats-row">
                        <div class="stat-item">
                            <span class="stat-label">Total Users:</span>
                            <span class="stat-value">${reportData.userStats.total}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Students:</span>
                            <span class="stat-value">${reportData.userStats.students}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Admins:</span>
                            <span class="stat-value">${reportData.userStats.admins}</span>
                        </div>
                    </div>
                </div>

                <div class="report-section">
                    <h4>Appointment Statistics</h4>
                    <div class="stats-row">
                        <div class="stat-item">
                            <span class="stat-label">Total:</span>
                            <span class="stat-value">${reportData.totalAppointments}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Pending:</span>
                            <span class="stat-value">${reportData.pendingAppointments}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Approved:</span>
                            <span class="stat-value">${reportData.appointmentStatus.approved || 0}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Scheduled:</span>
                            <span class="stat-value">${reportData.appointmentStatus.scheduled || 0}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Completed:</span>
                            <span class="stat-value">${reportData.appointmentStatus.completed || 0}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Rejected:</span>
                            <span class="stat-value">${reportData.appointmentStatus.rejected || 0}</span>
                        </div>
                    </div>
                </div>

                <div class="report-section">
                    <h4>Document Statistics</h4>
                    <div class="stats-row">
                        <div class="stat-item">
                            <span class="stat-label">Pending Review:</span>
                            <span class="stat-value">${reportData.pendingDocuments}</span>
                        </div>
                    </div>
                </div>

                <div class="report-footer">
                    <p><small>Generated at: ${new Date(reportData.generatedAt).toLocaleString()}</small></p>
                </div>
            </div>
        `;

        container.innerHTML = html;
    }

    async loadDocuments() {
        try {
            // Get users with pending documents
            const users = db.getUsers();
            const studentsWithDocs = users.filter(u => u.role === 'student' && u.documentsPending);
            
            const documents = studentsWithDocs.map(student => ({
                studentId: student.id,
                studentName: student.fullName,
                studentEmail: student.email,
                documentsPending: student.documentsPending || [],
                submittedAt: student.documentsSubmittedAt || null
            }));

            this.displayDocuments(documents);
        } catch (error) {
            console.error('Error loading documents:', error);
            showToast('Error loading documents', 'error');
        }
    }

    displayDocuments(documents) {
        const container = document.getElementById('documentReviewContainer');
        if (!container) return;

        if (documents.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-check"></i>
                    <h3>No Pending Documents</h3>
                    <p>All student documents have been reviewed.</p>
                </div>
            `;
            return;
        }

        const html = documents.map(doc => `
            <div class="appointment-card">
                <div class="appointment-header">
                    <div class="student-info">
                        <div>
                            <h4>${doc.studentName}</h4>
                            <p>${doc.studentEmail}</p>
                        </div>
                    </div>
                    <span class="status-badge status-pending">Pending Review</span>
                </div>
                <div class="appointment-body">
                    <div class="appointment-details">
                        <p><strong>Documents:</strong> ${doc.documentsPending.join(', ') || 'No documents'}</p>
                        ${doc.submittedAt ? `<p><strong>Submitted:</strong> ${formatDate(doc.submittedAt)}</p>` : ''}
                    </div>
                    <div class="appointment-actions">
                        <button class="btn btn-success btn-sm" onclick="adminDashboard.approveDocuments('${doc.studentId}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="adminDashboard.rejectDocuments('${doc.studentId}')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="adminDashboard.viewDocuments('${doc.studentId}')">
                            <i class="fas fa-eye"></i> View
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;
    }

    async approveDocuments(studentId) {
        try {
            showLoading(true);
            const user = db.getUserById(studentId);
            if (user) {
                db.updateUser(studentId, { documentsPending: [] });
                db.logActivity('documents_approved', `Approved documents for ${user.fullName}`, this.currentUser.id);
                showToast(`Documents approved for ${user.fullName}`, 'success');
                await this.loadDocuments();
            }
            showLoading(false);
        } catch (error) {
            showLoading(false);
            showToast('Error approving documents', 'error');
        }
    }

    async rejectDocuments(studentId) {
        try {
            const reason = window.prompt('Enter rejection reason:');
            if (reason === null) return;

            showLoading(true);
            const user = db.getUserById(studentId);
            if (user) {
                db.updateUser(studentId, { documentsRejectionReason: reason });
                db.logActivity('documents_rejected', `Rejected documents for ${user.fullName}`, this.currentUser.id);
                showToast(`Documents rejected for ${user.fullName}`, 'warning');
                await this.loadDocuments();
            }
            showLoading(false);
        } catch (error) {
            showLoading(false);
            showToast('Error rejecting documents', 'error');
        }
    }

    viewDocuments(studentId) {
        const user = db.getUserById(studentId);
        if (user) {
            showToast(`Viewing documents for ${user.fullName}`, 'info');
            // In a real app, this would open a document viewer
        }
    }

    showUserManagement() {
        const users = db.getUsers();
        const userList = users.map(user => `
            <div class="appointment-card">
                <div class="appointment-header">
                    <div class="student-info">
                        <img src="${user.profilePicture || 'https://ui-avatars.com/api/?name=User&background=random'}" 
                             alt="User" class="student-avatar">
                        <div>
                            <h4>${user.fullName}</h4>
                            <p>${user.email} • ${user.studentId || 'No ID'}</p>
                        </div>
                    </div>
                    <span class="status-badge status-${user.role === 'admin' ? 'completed' : 'pending'}">
                        ${user.role}
                    </span>
                </div>
                <div class="appointment-body">
                    <div class="appointment-details">
                        <p><strong>Department:</strong> ${user.department || 'N/A'}</p>
                        <p><strong>Registered:</strong> ${formatDate(user.createdAt)}</p>
                        <p><strong>Last Login:</strong> ${user.lastLogin ? formatDateTime(user.lastLogin) : 'Never'}</p>
                    </div>
                    <div class="appointment-actions">
                        <button class="btn btn-outline btn-sm" onclick="adminDashboard.viewUserDetails('${user.id}')">
                            <i class="fas fa-eye"></i> View
                        </button>
                        ${user.role !== 'admin' ? `
                        <button class="btn btn-success btn-sm" onclick="adminDashboard.makeAdmin('${user.id}')">
                            <i class="fas fa-user-shield"></i> Make Admin
                        </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('');

        // Create a modal to show users
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3>User Management</h3>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div>
                    <div class="stats-grid" style="margin-bottom: 20px;">
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3>${users.length}</h3>
                                <p>Total Users</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3>${users.filter(u => u.role === 'student').length}</h3>
                                <p>Students</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3>${users.filter(u => u.role === 'admin').length}</h3>
                                <p>Admins</p>
                            </div>
                        </div>
                    </div>
                    <div id="usersList">
                        ${userList}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    viewUserDetails(userId) {
        const user = db.getUserById(userId);
        if (!user) {
            showToast('User not found', 'error');
            return;
        }

        const appointments = db.getAppointmentsByStudentId(userId);
        const documents = db.getDocumentsByStudentId(userId);

        alert(`
User Details:

Name: ${user.fullName}
Email: ${user.email}
Student ID: ${user.studentId || 'N/A'}
Department: ${user.department || 'N/A'}
Role: ${user.role}
Registered: ${formatDateTime(user.createdAt)}
Last Login: ${user.lastLogin ? formatDateTime(user.lastLogin) : 'Never'}

Appointments: ${appointments.length}
Documents: ${documents.length}
        `);
    }

    makeAdmin(userId) {
        if (confirm('Are you sure you want to make this user an admin?')) {
            const updatedUser = db.updateUser(userId, { role: 'admin' });
            if (updatedUser) {
                showToast('User promoted to admin successfully', 'success');
                this.showUserManagement(); // Refresh the user list
            }
        }
    }

    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    // Utility methods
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

    getActivityIcon(type) {
        const icons = {
            'appointment_approved': 'calendar-check',
            'appointment_rejected': 'calendar-times',
            'appointment_updated': 'calendar-edit',
            'appointment_created': 'calendar-plus',
            'report_generated': 'chart-bar',
            'user_registered': 'user-plus',
            'user_login': 'sign-in-alt',
            'user_logout': 'sign-out-alt',
            'google_login': 'google',
            'password_reset': 'key'
        };
        return icons[type] || 'info-circle';
    }
}

// Initialize admin dashboard global variable
let adminDashboard = null;

// Make sure adminDashboard is accessible from HTML onclick handlers
window.AdminDashboard = AdminDashboard;