/**
 * Main Application Logic for Secure Tunnel Client
 */

class SecureTunnelApp {
    constructor() {
        this.tunnelClient = window.tunnelClient;
        this.securityUtils = window.securityUtils;
        this.selectedFiles = [];
        this.receivedFiles = [];
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupTunnelHandlers();
    }

    /**
     * Initialize DOM elements
     */
    initializeElements() {
        this.elements = {
            // Status elements
            statusPanel: document.getElementById('statusPanel'),
            statusIndicator: document.getElementById('statusIndicator'),
            statusText: document.querySelector('.status-text'),
            connectionInfo: document.getElementById('connectionInfo'),
            
            // Connection elements
            connectionPanel: document.getElementById('connectionPanel'),
            tunnelIdInput: document.getElementById('tunnelId'),
            userNameInput: document.getElementById('userName'),
            connectBtn: document.getElementById('connectBtn'),
            
            // Tunnel elements
            tunnelPanel: document.getElementById('tunnelPanel'),
            currentTunnelId: document.getElementById('currentTunnelId'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            
            // File elements
            fileUploadArea: document.getElementById('fileUploadArea'),
            fileInput: document.getElementById('fileInput'),
            selectedFiles: document.getElementById('selectedFiles'),
            uploadBtn: document.getElementById('uploadBtn'),
            uploadProgress: document.getElementById('uploadProgress'),
            progressFill: document.getElementById('progressFill'),
            progressText: document.getElementById('progressText'),
            
            // Chat elements
            chatMessages: document.getElementById('chatMessages'),
            messageInput: document.getElementById('messageInput'),
            sendBtn: document.getElementById('sendBtn'),
            
            // Received files
            receivedFiles: document.getElementById('receivedFiles'),
            
            // Error elements
            errorPanel: document.getElementById('errorPanel'),
            errorMessage: document.getElementById('errorMessage'),
            dismissError: document.getElementById('dismissError')
        };
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Connection events
        this.elements.connectBtn.addEventListener('click', () => this.handleConnect());
        this.elements.disconnectBtn.addEventListener('click', () => this.handleDisconnect());
        
        // File events
        this.elements.fileUploadArea.addEventListener('click', () => this.elements.fileInput.click());
        this.elements.fileUploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.elements.fileUploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.elements.fileUploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        this.elements.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        this.elements.uploadBtn.addEventListener('click', () => this.handleUpload());
        
        // Chat events
        this.elements.sendBtn.addEventListener('click', () => this.handleSendMessage());
        this.elements.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSendMessage();
            }
        });
        
        // Error handling
        this.elements.dismissError.addEventListener('click', () => this.hideError());
        
        // Input validation
        this.elements.tunnelIdInput.addEventListener('input', () => this.validateInputs());
        this.elements.userNameInput.addEventListener('input', () => this.validateInputs());
    }

    /**
     * Setup tunnel message handlers
     */
    setupTunnelHandlers() {
        this.tunnelClient.on('connected', (message) => {
            this.onTunnelConnected(message);
        });

        this.tunnelClient.on('message', (message) => {
            this.onTunnelMessage(message);
        });

        this.tunnelClient.on('fileReceived', (data) => {
            this.onFileReceived(data);
        });

        this.tunnelClient.on('fileChunk', (chunk) => {
            this.onFileChunk(chunk);
        });

        this.tunnelClient.on('error', (error) => {
            this.onTunnelError(error);
        });
    }

    /**
     * Validate input fields
     */
    validateInputs() {
        const tunnelId = this.elements.tunnelIdInput.value.trim();
        const userName = this.elements.userNameInput.value.trim();
        const isValid = tunnelId.length > 0 && userName.length > 0;
        
        this.elements.connectBtn.disabled = !isValid;
    }

    /**
     * Handle connect button click
     */
    async handleConnect() {
        const tunnelId = this.elements.tunnelIdInput.value.trim();
        const userName = this.elements.userNameInput.value.trim();
        
        if (!tunnelId || !userName) {
            this.showError('Please enter both tunnel ID and your name');
            return;
        }

        try {
            this.updateStatus('connecting', 'Connecting to tunnel...');
            this.elements.connectBtn.disabled = true;
            
            // Join the tunnel
            const joinResult = await this.tunnelClient.joinTunnel(tunnelId, userName);
            
            // Connect via WebSocket
            await this.tunnelClient.connect(tunnelId, joinResult.endpoint_id);
            
            // Update UI
            this.onTunnelConnected({ tunnel_id: tunnelId });
            
        } catch (error) {
            console.error('Connection error:', error);
            this.showError(`Failed to connect: ${error.message}`);
            this.updateStatus('disconnected', 'Connection failed');
            this.elements.connectBtn.disabled = false;
        }
    }

    /**
     * Handle disconnect
     */
    handleDisconnect() {
        this.tunnelClient.disconnect();
        this.showConnectionPanel();
        this.updateStatus('disconnected', 'Disconnected');
        this.clearFiles();
        this.clearMessages();
        this.clearReceivedFiles();
    }

    /**
     * Handle file drag over
     */
    handleDragOver(e) {
        e.preventDefault();
        this.elements.fileUploadArea.classList.add('dragover');
    }

    /**
     * Handle file drag leave
     */
    handleDragLeave(e) {
        e.preventDefault();
        this.elements.fileUploadArea.classList.remove('dragover');
    }

    /**
     * Handle file drop
     */
    handleDrop(e) {
        e.preventDefault();
        this.elements.fileUploadArea.classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files);
        this.processFiles(files);
    }

    /**
     * Handle file input change
     */
    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.processFiles(files);
    }

    /**
     * Process selected files
     */
    async processFiles(files) {
        for (const file of files) {
            try {
                // Validate file
                this.securityUtils.validateFile(file, {
                    maxSize: 100 * 1024 * 1024, // 100MB
                    allowedTypes: null,
                    allowedExtensions: null
                });
                
                // Calculate file hash
                const fileHash = await this.securityUtils.calculateFileHash(file);
                
                // Add to selected files
                this.selectedFiles.push({
                    file: file,
                    hash: fileHash,
                    id: this.securityUtils.generateId()
                });
                
            } catch (error) {
                this.showError(`File validation failed for ${file.name}: ${error.message}`);
            }
        }
        
        this.updateSelectedFilesDisplay();
    }

    /**
     * Update selected files display
     */
    updateSelectedFilesDisplay() {
        this.elements.selectedFiles.innerHTML = '';
        
        if (this.selectedFiles.length === 0) {
            this.elements.uploadBtn.disabled = true;
            return;
        }
        
        this.selectedFiles.forEach((fileData, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            fileItem.innerHTML = `
                <div class="file-info">
                    <div class="file-icon">📄</div>
                    <div class="file-details">
                        <h4>${fileData.file.name}</h4>
                        <p>${this.securityUtils.formatFileSize(fileData.file.size)} • Hash: ${fileData.hash.substring(0, 16)}...</p>
                    </div>
                </div>
                <button class="remove-file" onclick="app.removeFile(${index})">Remove</button>
            `;
            this.elements.selectedFiles.appendChild(fileItem);
        });
        
        this.elements.uploadBtn.disabled = false;
    }

    /**
     * Remove a file from selection
     */
    removeFile(index) {
        this.selectedFiles.splice(index, 1);
        this.updateSelectedFilesDisplay();
    }

    /**
     * Handle file upload
     */
    async handleUpload() {
        if (this.selectedFiles.length === 0) {
            this.showError('No files selected for upload');
            return;
        }

        try {
            this.elements.uploadBtn.disabled = true;
            this.elements.uploadProgress.style.display = 'block';
            
            for (let i = 0; i < this.selectedFiles.length; i++) {
                const fileData = this.selectedFiles[i];
                
                // Update progress
                const baseProgress = (i / this.selectedFiles.length) * 100;
                
                const transferId = await this.tunnelClient.sendFile(fileData.file, (progress) => {
                    const totalProgress = baseProgress + (progress / this.selectedFiles.length);
                    this.updateUploadProgress(totalProgress);
                });
                
                // Add system message
                this.addMessage('system', `File "${fileData.file.name}" uploaded securely with transfer ID: ${transferId}`);
            }
            
            // Clear selected files
            this.selectedFiles = [];
            this.updateSelectedFilesDisplay();
            this.elements.uploadProgress.style.display = 'none';
            
        } catch (error) {
            console.error('Upload error:', error);
            this.showError(`Upload failed: ${error.message}`);
            this.elements.uploadProgress.style.display = 'none';
        } finally {
            this.elements.uploadBtn.disabled = false;
        }
    }

    /**
     * Update upload progress
     */
    updateUploadProgress(progress) {
        this.elements.progressFill.style.width = `${progress}%`;
        this.elements.progressText.textContent = `${Math.round(progress)}%`;
    }

    /**
     * Handle send message
     */
    async handleSendMessage() {
        const message = this.elements.messageInput.value.trim();
        if (!message) return;

        try {
            // Send message through tunnel
            this.tunnelClient.sendMessage(message);
            
            // Add to chat display
            this.addMessage('sent', message);
            
            // Clear input
            this.elements.messageInput.value = '';
            
        } catch (error) {
            console.error('Send message error:', error);
            this.showError(`Failed to send message: ${error.message}`);
        }
    }

    /**
     * Handle tunnel connected
     */
    onTunnelConnected(message) {
        this.updateStatus('connected', 'Connected to secure tunnel');
        this.elements.currentTunnelId.textContent = message.tunnel_id;
        this.showTunnelPanel();
        this.addMessage('system', 'Connected to secure tunnel. All communication is end-to-end encrypted.');
    }

    /**
     * Handle tunnel message
     */
    onTunnelMessage(message) {
        if (message.content && message.sender !== this.tunnelClient.currentEndpoint) {
            this.addMessage('received', message.content);
        }
    }

    /**
     * Handle file received
     */
    onFileReceived(data) {
        // Add to received files
        this.receivedFiles.push(data);
        
        // Update display
        this.updateReceivedFilesDisplay();
        
        // Add system message
        this.addMessage('system', `File "${data.filename}" received securely (${this.securityUtils.formatFileSize(data.size)})`);
    }

    /**
     * Handle file chunk
     */
    onFileChunk(chunk) {
        // File chunk handling is done automatically by the tunnel client
        console.log('File chunk received:', chunk.chunk_index);
    }

    /**
     * Handle tunnel error
     */
    onTunnelError(error) {
        this.showError(`Tunnel error: ${error.message}`);
        if (error.type === 'connection_error') {
            this.handleDisconnect();
        }
    }

    /**
     * Update received files display
     */
    updateReceivedFilesDisplay() {
        if (this.receivedFiles.length === 0) {
            this.elements.receivedFiles.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📂</div>
                    <p>No files received yet</p>
                </div>
            `;
            return;
        }

        this.elements.receivedFiles.innerHTML = '';
        this.receivedFiles.forEach((fileData, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'received-file-item';
            fileItem.innerHTML = `
                <div class="received-file-header">
                    <span class="received-file-name">${fileData.filename}</span>
                    <button class="download-btn" onclick="app.downloadFile(${index})">Download</button>
                </div>
                <div class="received-file-info">
                    Size: ${this.securityUtils.formatFileSize(fileData.size)} • 
                    Received: ${new Date().toLocaleString()}
                </div>
            `;
            this.elements.receivedFiles.appendChild(fileItem);
        });
    }

    /**
     * Download received file
     */
    async downloadFile(index) {
        try {
            const fileData = this.receivedFiles[index];
            
            // Create download link directly from File object
            const url = URL.createObjectURL(fileData.file);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileData.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            this.addMessage('system', `File "${fileData.filename}" downloaded`);
        } catch (error) {
            console.error('Download error:', error);
            this.showError(`Download failed: ${error.message}`);
        }
    }

    /**
     * Add message to chat
     */
    addMessage(type, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        
        const time = new Date().toLocaleTimeString();
        messageDiv.innerHTML = `
            <span class="message-time">${time}</span>
            <span class="message-content">${this.escapeHtml(content)}</span>
        `;
        
        this.elements.chatMessages.appendChild(messageDiv);
        this.elements.chatMessages.scrollTop = this.elements.chatMessages.scrollHeight;
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Update connection status
     */
    updateStatus(status, text) {
        const statusDot = this.elements.statusIndicator.querySelector('.status-dot');
        statusDot.className = `status-dot ${status}`;
        this.elements.statusText.textContent = text;
    }

    /**
     * Show connection panel
     */
    showConnectionPanel() {
        this.elements.connectionPanel.classList.remove('hidden');
        this.elements.tunnelPanel.classList.add('hidden');
    }

    /**
     * Show tunnel panel
     */
    showTunnelPanel() {
        this.elements.connectionPanel.classList.add('hidden');
        this.elements.tunnelPanel.classList.remove('hidden');
    }

    /**
     * Show error message
     */
    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorPanel.classList.remove('hidden');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    /**
     * Hide error message
     */
    hideError() {
        this.elements.errorPanel.classList.add('hidden');
    }

    /**
     * Clear selected files
     */
    clearFiles() {
        this.selectedFiles = [];
        this.updateSelectedFilesDisplay();
    }

    /**
     * Clear chat messages
     */
    clearMessages() {
        this.elements.chatMessages.innerHTML = `
            <div class="system-message">
                <span class="message-time">System</span>
                <span class="message-content">Connected to secure tunnel. All messages are end-to-end encrypted.</span>
            </div>
        `;
    }

    /**
     * Clear received files
     */
    clearReceivedFiles() {
        this.receivedFiles = [];
        this.updateReceivedFilesDisplay();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SecureTunnelApp();
});
