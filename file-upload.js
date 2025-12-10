// File Upload Handler for Firebase Storage
console.log('File upload module loading...');

class FileUploadManager {
    constructor() {
        this.storage = storage; // From firebase-config.js
        this.maxFileSize = 5 * 1024 * 1024; // 5MB limit per file
        this.allowedTypes = [
            'application/pdf',
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/gif',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
    }

    /**
     * Validate file before upload
     */
    validateFile(file) {
        if (!file) {
            throw new Error('No file selected');
        }

        if (file.size > this.maxFileSize) {
            throw new Error(`File size exceeds 5MB limit. Your file is ${(file.size / 1024 / 1024).toFixed(2)}MB`);
        }

        if (!this.allowedTypes.includes(file.type)) {
            throw new Error('Invalid file type. Allowed: PDF, JPG, PNG, GIF, DOC, DOCX');
        }

        return true;
    }

    /**
     * Upload file to Firebase Storage
     * @param {File} file - The file to upload
     * @param {string} userId - User ID for folder organization
     * @param {string} documentType - Type of document (e.g., 'id', 'form137', 'photo')
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<Object>} Upload result with downloadURL
     */
    async uploadFile(file, userId, documentType, progressCallback = null) {
        try {
            // Validate file
            this.validateFile(file);

            // Create unique filename
            const timestamp = Date.now();
            const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const fileName = `${timestamp}_${sanitizedFileName}`;
            
            // Create storage reference: students/{userId}/{documentType}/{fileName}
            const storageRef = this.storage.ref(`students/${userId}/${documentType}/${fileName}`);

            // Create upload task
            const uploadTask = storageRef.put(file, {
                contentType: file.type,
                customMetadata: {
                    uploadedAt: new Date().toISOString(),
                    userId: userId,
                    documentType: documentType,
                    originalName: file.name
                }
            });

            // Monitor upload progress
            return new Promise((resolve, reject) => {
                uploadTask.on('state_changed',
                    // Progress callback
                    (snapshot) => {
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        console.log(`Upload progress: ${progress.toFixed(2)}%`);
                        
                        if (progressCallback) {
                            progressCallback(progress, snapshot);
                        }
                    },
                    // Error callback
                    (error) => {
                        console.error('Upload error:', error);
                        reject(this.handleStorageError(error));
                    },
                    // Success callback
                    async () => {
                        try {
                            const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
                            const result = {
                                fileName: fileName,
                                originalName: file.name,
                                downloadURL: downloadURL,
                                fullPath: uploadTask.snapshot.ref.fullPath,
                                size: file.size,
                                type: file.type,
                                uploadedAt: new Date().toISOString(),
                                documentType: documentType
                            };
                            
                            console.log('✓ File uploaded successfully:', result);
                            resolve(result);
                        } catch (error) {
                            reject(error);
                        }
                    }
                );
            });
        } catch (error) {
            console.error('Upload validation error:', error);
            throw error;
        }
    }

    /**
     * Upload multiple files
     */
    async uploadMultipleFiles(files, userId, documentType, progressCallback = null) {
        const results = [];
        const errors = [];

        for (let i = 0; i < files.length; i++) {
            try {
                const file = files[i];
                const result = await this.uploadFile(
                    file, 
                    userId, 
                    documentType,
                    (progress) => {
                        if (progressCallback) {
                            progressCallback(i, files.length, progress, file.name);
                        }
                    }
                );
                results.push(result);
            } catch (error) {
                errors.push({ file: files[i].name, error: error.message });
            }
        }

        return { results, errors };
    }

    /**
     * Delete file from Firebase Storage
     */
    async deleteFile(filePath) {
        try {
            const fileRef = this.storage.ref(filePath);
            await fileRef.delete();
            console.log('✓ File deleted successfully:', filePath);
            return true;
        } catch (error) {
            console.error('Delete error:', error);
            throw this.handleStorageError(error);
        }
    }

    /**
     * Get download URL for a file
     */
    async getDownloadURL(filePath) {
        try {
            const fileRef = this.storage.ref(filePath);
            const url = await fileRef.getDownloadURL();
            return url;
        } catch (error) {
            console.error('Error getting download URL:', error);
            throw this.handleStorageError(error);
        }
    }

    /**
     * List files for a user
     */
    async listUserFiles(userId, documentType = null) {
        try {
            const path = documentType 
                ? `students/${userId}/${documentType}/`
                : `students/${userId}/`;
            
            const listRef = this.storage.ref(path);
            const result = await listRef.listAll();
            
            const files = await Promise.all(
                result.items.map(async (itemRef) => {
                    const metadata = await itemRef.getMetadata();
                    const downloadURL = await itemRef.getDownloadURL();
                    
                    return {
                        name: itemRef.name,
                        fullPath: itemRef.fullPath,
                        downloadURL: downloadURL,
                        size: metadata.size,
                        contentType: metadata.contentType,
                        timeCreated: metadata.timeCreated,
                        customMetadata: metadata.customMetadata || {}
                    };
                })
            );

            return files;
        } catch (error) {
            console.error('Error listing files:', error);
            throw this.handleStorageError(error);
        }
    }

    /**
     * Save file metadata to Firestore
     */
    async saveFileMetadataToFirestore(uploadResult, userId) {
        try {
            await firebaseDb.collection('documents').add({
                userId: userId,
                fileName: uploadResult.fileName,
                originalName: uploadResult.originalName,
                downloadURL: uploadResult.downloadURL,
                fullPath: uploadResult.fullPath,
                size: uploadResult.size,
                type: uploadResult.type,
                documentType: uploadResult.documentType,
                uploadedAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: 'pending' // pending, approved, rejected
            });
            console.log('✓ File metadata saved to Firestore');
        } catch (error) {
            console.error('Error saving metadata:', error);
            throw error;
        }
    }

    /**
     * Handle Firebase Storage errors
     */
    handleStorageError(error) {
        const errorMessages = {
            'storage/unauthorized': 'You do not have permission to access this file.',
            'storage/canceled': 'Upload was cancelled.',
            'storage/unknown': 'An unknown error occurred.',
            'storage/object-not-found': 'File not found.',
            'storage/quota-exceeded': 'Storage quota exceeded.',
            'storage/unauthenticated': 'Please login to upload files.'
        };

        const message = errorMessages[error.code] || error.message;
        return new Error(message);
    }

    /**
     * Format file size for display
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }
}

// Initialize file upload manager
const fileUploadManager = new FileUploadManager();

console.log('✓ File upload module loaded');
