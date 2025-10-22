/**
 * Secure Tunnel Client
 * Handles communication with the secure tunnel backend
 */

class SecureTunnelClient {
    constructor(serverUrl = 'http://localhost:8000') {
        this.serverUrl = serverUrl;
        this.websocket = null;
        this.isConnected = false;
        this.currentTunnel = null;
        this.currentEndpoint = null;
        this.sessionToken = null;
        this.messageHandlers = {};
        this.fileTransfers = {};
        this.encryptionKey = null;
    }

    /**
     * Join an existing tunnel
     */
    async joinTunnel(tunnelId, userName) {
        try {
            const response = await fetch(`${this.serverUrl}/tunnel/join`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.getDemoToken()}`
                },
                body: JSON.stringify({
                    tunnel_id: tunnelId
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Failed to join tunnel');
            }

            const data = await response.json();
            this.currentTunnel = tunnelId;
            this.currentEndpoint = data.endpoint_id;
            this.sessionToken = data.session_token;
            
            return data;
        } catch (error) {
            console.error('Join tunnel error:', error);
            throw error;
        }
    }

    /**
     * Get tunnel information
     */
    async getTunnelInfo(tunnelId) {
        try {
            const response = await fetch(`${this.serverUrl}/tunnel/${tunnelId}/info`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.getDemoToken()}`
                }
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Failed to get tunnel info');
            }

            return await response.json();
        } catch (error) {
            console.error('Get tunnel info error:', error);
            throw error;
        }
    }

    /**
     * Get tunnel endpoints
     */
    async getTunnelEndpoints(tunnelId) {
        try {
            const response = await fetch(`${this.serverUrl}/tunnel/${tunnelId}/endpoints`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.getDemoToken()}`
                }
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Failed to get tunnel endpoints');
            }

            return await response.json();
        } catch (error) {
            console.error('Get tunnel endpoints error:', error);
            throw error;
        }
    }

    /**
     * Connect to tunnel via WebSocket
     */
    async connect(tunnelId, endpointId) {
        return new Promise((resolve, reject) => {
            try {
                const wsUrl = `${this.serverUrl.replace('http', 'ws')}/tunnel/${tunnelId}/connect/${endpointId}`;
                this.websocket = new WebSocket(wsUrl);

                this.websocket.onopen = () => {
                    console.log('WebSocket connected');
                    this.isConnected = true;
                    resolve();
                };

                this.websocket.onmessage = (event) => {
                    this.handleMessage(event);
                };

                this.websocket.onclose = () => {
                    console.log('WebSocket disconnected');
                    this.isConnected = false;
                    this.currentTunnel = null;
                    this.currentEndpoint = null;
                };

                this.websocket.onerror = (error) => {
                    console.error('WebSocket error:', error);
                    reject(error);
                };

                // Set timeout for connection
                setTimeout(() => {
                    if (!this.isConnected) {
                        reject(new Error('Connection timeout'));
                    }
                }, 10000);

            } catch (error) {
                console.error('Connection error:', error);
                reject(error);
            }
        });
    }

    /**
     * Disconnect from tunnel
     */
    disconnect() {
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
        }
        this.isConnected = false;
        this.currentTunnel = null;
        this.currentEndpoint = null;
        this.sessionToken = null;
        this.encryptionKey = null;
    }

    /**
     * Send a message through the tunnel
     */
    sendMessage(message, messageType = 'message') {
        if (!this.isConnected || !this.websocket) {
            throw new Error('Not connected to tunnel');
        }

        try {
            const messageData = {
                type: messageType,
                content: message,
                timestamp: new Date().toISOString(),
                sender: this.currentEndpoint
            };

            this.websocket.send(JSON.stringify(messageData));
        } catch (error) {
            console.error('Send message error:', error);
            throw error;
        }
    }

    /**
     * Send a file through the tunnel
     */
    async sendFile(file, progressCallback = null) {
        if (!this.isConnected) {
            throw new Error('Not connected to tunnel');
        }

        try {
            // Generate encryption key for this file
            this.encryptionKey = securityUtils.generateSecureKey();
            
            // Encrypt the file
            const encryptedFile = await securityUtils.encryptFile(file, this.encryptionKey);
            
            // Calculate file hash
            const fileHash = await securityUtils.calculateFileHash(file);
            
            // Start file transfer
            const transferResponse = await fetch(`${this.serverUrl}/tunnel/${this.currentTunnel}/file/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.getDemoToken()}`
                },
                body: JSON.stringify({
                    tunnel_id: this.currentTunnel,
                    filename: file.name,
                    file_size: file.size,
                    file_hash: fileHash
                })
            });

            if (!transferResponse.ok) {
                const error = await transferResponse.json();
                throw new Error(error.detail || 'Failed to start file transfer');
            }

            const transferData = await transferResponse.json();
            const transferId = transferData.transfer_id;
            
            // Store transfer info
            this.fileTransfers[transferId] = {
                file: file,
                encryptedFile: encryptedFile,
                hash: fileHash,
                chunks: [],
                status: 'uploading'
            };

            // Send encrypted file data
            await this.sendEncryptedFile(transferId, encryptedFile, progressCallback);
            
            return transferId;
        } catch (error) {
            console.error('Send file error:', error);
            throw error;
        }
    }

    /**
     * Send encrypted file data
     */
    async sendEncryptedFile(transferId, encryptedFile, progressCallback = null) {
        const chunkSize = 8192; // 8KB chunks
        const totalChunks = Math.ceil(encryptedFile.length / chunkSize);
        
        for (let i = 0; i < totalChunks; i++) {
            const start = i * chunkSize;
            const end = Math.min(start + chunkSize, encryptedFile.length);
            const chunk = encryptedFile.slice(start, end);
            
            const messageData = {
                type: 'file_chunk',
                transfer_id: transferId,
                chunk_index: i,
                encrypted_chunk: chunk,
                is_final: i === totalChunks - 1,
                encryption_key: this.encryptionKey,
                timestamp: new Date().toISOString()
            };

            this.websocket.send(JSON.stringify(messageData));
            
            // Update progress
            if (progressCallback) {
                const progress = ((i + 1) / totalChunks) * 100;
                progressCallback(progress);
            }
            
            // Small delay to prevent overwhelming the server
            await new Promise(resolve => setTimeout(resolve, 10));
        }
    }

    /**
     * Handle incoming messages
     */
    handleMessage(event) {
        try {
            const message = JSON.parse(event.data);
            
            switch (message.type) {
                case 'connected':
                    this.onConnected(message);
                    break;
                case 'message':
                    this.onMessage(message);
                    break;
                case 'file_chunk':
                    this.onFileChunk(message);
                    break;
                case 'error':
                    this.onError(message);
                    break;
                default:
                    console.log('Unknown message type:', message.type);
            }
        } catch (error) {
            console.error('Message handling error:', error);
        }
    }

    /**
     * Handle connection established message
     */
    onConnected(message) {
        console.log('Connected to tunnel:', message);
        if (this.messageHandlers.connected) {
            this.messageHandlers.connected(message);
        }
    }

    /**
     * Handle incoming message
     */
    onMessage(message) {
        console.log('Received message:', message);
        const content = message.content || message.encrypted_data || '';
        if (this.messageHandlers.message) {
            this.messageHandlers.message({ ...message, content });
        }
    }

    /**
     * Handle incoming file chunk
     */
    onFileChunk(message) {
        console.log('Received file chunk:', message);
        
        if (!this.fileTransfers[message.transfer_id]) {
            this.fileTransfers[message.transfer_id] = {
                chunks: [],
                encryption_key: message.encryption_key,
                filename: message.filename || '',
                file_size: message.file_size || 0,
                status: 'receiving'
            };
        }
        
        const transfer = this.fileTransfers[message.transfer_id];
        transfer.chunks[message.chunk_index] = message.encrypted_chunk;
        if (message.filename && !transfer.filename) transfer.filename = message.filename;
        if (message.file_size && !transfer.file_size) transfer.file_size = message.file_size;
        
        if (message.is_final) {
            transfer.status = 'complete';
            this.reconstructFile({
                transfer_id: message.transfer_id,
                chunks: transfer.chunks,
                encryption_key: transfer.encryption_key,
                filename: transfer.filename || `received_${Date.now()}`,
                file_size: transfer.file_size || 0
            });
        }
        
        if (this.messageHandlers.fileChunk) {
            this.messageHandlers.fileChunk(message);
        }
    }

    /**
     * Reconstruct file from chunks
     */
    async reconstructFile(transfer) {
        try {
            // Combine all chunks
            const encryptedData = transfer.chunks.join('');
            
            // Decrypt the file
            const decryptedWordArray = securityUtils.decryptFile(encryptedData, transfer.encryption_key);
            
            // Convert WordArray to ArrayBuffer
            const arrayBuffer = securityUtils.wordArrayToArrayBuffer(decryptedWordArray);
            
            // Create Blob from ArrayBuffer
            const blob = new Blob([arrayBuffer], { type: 'application/octet-stream' });
            
            // Create File object
            const file = new File([blob], transfer.filename, { type: blob.type });
            
            // Trigger file received handler
            if (this.messageHandlers.fileReceived) {
                this.messageHandlers.fileReceived({
                    file: file,
                    filename: transfer.filename,
                    size: transfer.file_size,
                    transfer_id: transfer.transfer_id
                });
            }
        } catch (error) {
            console.error('File reconstruction error:', error);
            if (this.messageHandlers.error) {
                this.messageHandlers.error({
                    type: 'file_error',
                    message: 'Failed to reconstruct received file',
                    error: error.message
                });
            }
        }
    }

    /**
     * Handle error messages
     */
    onError(message) {
        console.error('Tunnel error:', message);
        if (this.messageHandlers.error) {
            this.messageHandlers.error(message);
        }
    }

    /**
     * Register message handler
     */
    on(event, handler) {
        this.messageHandlers[event] = handler;
    }

    /**
     * Get demo authentication token
     */
    getDemoToken() {
        // In production, this would be a real JWT token from your authentication system
        return "eyJraWQiOiJpb2dUeXR5amt4WFVtcWM5TFVEVmN4NEx3VkY4WEtnN0RzRlwvUU1yMngzWT0iLCJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxNGU4NzRiOC1jMGUxLTcwNzQtOTQwNC1hMWRhYTM5NWYxODMiLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0xLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMV82cU4zY0tGZWIiLCJ2ZXJzaW9uIjoyLCJjbGllbnRfaWQiOiI3djE1ZW01YTBpcXZiM2huNXI2OWNnMzQ4NSIsIm9yaWdpbl9qdGkiOiI4ZjFlNmEzMi01N2YxLTRjOGEtOTljZC0xY2Q1YTY3N2JjMDgiLCJ0b2tlbl91c2UiOiJhY2Nlc3MiLCJzY29wZSI6Im9wZW5pZCIsImF1dGhfdGltZSI6MTc1MjkzMDA1NCwiZXhwIjoxNzUzMDE2NDU0LCJpYXQiOjE3NTI5MzAwNTQsImp0aSI6ImQxOTc1Yjg2LTAzOGYtNDVmYS05MjFiLWZiNTc2ZjcxNDNhMyIsInVzZXJuYW1lIjoiMTRlODc0YjgtYzBlMS03MDc0LTk0MDQtYTFkYWEzOTVmMTgzIn0.LX5AtqzXpd38oxslT2nuAm9we0ZnhP3CgcqHnfkBBsaJupPYTH-F0PZrT2tnSShkyY0KGHuu_cO73g4hT1kD6zVs7a0CPAI_aBFjgBftCs6JEqlFMvkX_xJFjjivC9xJvnRd4oxOshW6MZiSX91Vy15ElI62BSAPuuDRayZ_bEowyYrRrzyij_7JrU7WjYsDywFCZ0CQFduu4ayvR_tpML50KoC25yeaJVU8sjL3msPDTEq7s9RktlNa7H3TU4RB2OB-yH6sSbscdLv1ErKUMqhueUrZaFm3o0QMyloyIw1MGmlDom7-zr2dEX6JBplQO-Z3bA93dGOn9UxcNIUXUw";
    }

    /**
     * Ping the server to check connection
     */
    async ping() {
        if (!this.isConnected) {
            return false;
        }

        try {
            this.sendMessage('ping', 'ping');
            return true;
        } catch (error) {
            console.error('Ping error:', error);
            return false;
        }
    }
}

// Create global instance
window.tunnelClient = new SecureTunnelClient();
