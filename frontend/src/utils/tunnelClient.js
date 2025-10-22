/**
 * Secure Tunnel Client for Frontend
 * Integrates with the secure information tunnel backend
 */

class SecureTunnelClient {
  constructor(serverUrl = 'http://localhost:8000') {
    this.serverUrl = serverUrl;
    this.authToken = null;
    this.websocket = null;
    this.isConnected = false;
    this.messageHandlers = {};
    this.fileTransfers = {};
    this.tunnelConfig = null;
  }

  setAuthToken(token) {
    this.authToken = token;
  }

  async createTunnel(description, expiresHours = 24) {
    const response = await fetch(`${this.serverUrl}/tunnel/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.authToken}`
      },
      body: JSON.stringify({
        description,
        expires_hours: expiresHours
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create tunnel');
    }

    const data = await response.json();
    
    // Store tunnel configuration
    this.tunnelConfig = {
      tunnel_id: data.tunnel_id,
      shared_key: data.shared_key,
      expires_at: data.expires_at,
      description,
      created_at: new Date().toISOString()
    };
    
    return this.tunnelConfig;
  }

  async joinTunnel(tunnelId) {
    const response = await fetch(`${this.serverUrl}/tunnel/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.authToken}`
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
    
    // Store tunnel configuration
    this.tunnelConfig = {
      tunnel_id: tunnelId,
      endpoint_id: data.endpoint_id,
      session_token: data.session_token,
      shared_key: data.shared_key,
      joined_at: new Date().toISOString()
    };
    
    return this.tunnelConfig;
  }

  async getTunnelInfo(tunnelId) {
    const response = await fetch(`${this.serverUrl}/tunnel/${tunnelId}/info`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to get tunnel info');
    }

    return await response.json();
  }

  async getTunnelEndpoints(tunnelId) {
    const response = await fetch(`${this.serverUrl}/tunnel/${tunnelId}/endpoints`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to get tunnel endpoints');
    }

    return await response.json();
  }

  async connect() {
    if (!this.tunnelConfig) {
      throw new Error('No tunnel configuration. Create or join a tunnel first.');
    }

    try {
      // Connect to the actual WebSocket endpoint
      const wsUrl = `ws://localhost:8000/tunnel/${this.tunnelConfig.tunnel_id}/connect/${this.tunnelConfig.endpoint_id}`;
      
      this.websocket = new WebSocket(wsUrl);
      
      return new Promise((resolve, reject) => {
        this.websocket.onopen = () => {
          this.isConnected = true;
          resolve(true);
        };
        
        this.websocket.onmessage = (event) => {
          this.handleMessage(event);
        };
        
        this.websocket.onclose = () => {
          this.isConnected = false;
        };
        
        this.websocket.onerror = (error) => {
          this.isConnected = false;
          reject(error);
        };
        
        // Set timeout for connection
        setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);
      });
    } catch (error) {
      console.error('Failed to connect:', error);
      this.isConnected = false;
      return false;
    }
  }

  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'connected':
          if (this.messageHandlers['connected']) {
            this.messageHandlers['connected'](message);
          }
          break;
        case 'message':
          if (this.messageHandlers['message']) {
            this.messageHandlers['message'](message);
          }
          break;
        case 'file_chunk':
          if (this.messageHandlers['fileChunk']) {
            this.messageHandlers['fileChunk'](message);
          }
          break;
        case 'error':
          if (this.messageHandlers['error']) {
            this.messageHandlers['error'](message);
          }
          break;
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  }

  async disconnect() {
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
    this.isConnected = false;
  }

  async sendMessage(message) {
    if (!this.isConnected) {
      throw new Error('Not connected to tunnel');
    }

    if (!this.tunnelConfig) {
      throw new Error('No tunnel configuration');
    }

    try {
      const messageData = {
        type: 'message',
        content: message,
        timestamp: new Date().toISOString(),
        sender: this.tunnelConfig.endpoint_id
      };
      
      this.websocket.send(JSON.stringify(messageData));
      return true;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  async sendFile(file, progressCallback) {
    if (!this.isConnected) {
      throw new Error('Not connected to tunnel');
    }

    if (!this.tunnelConfig) {
      throw new Error('No tunnel configuration');
    }

    try {
      // Start file transfer
      const transferId = `transfer_${this.generateId(16)}`;
      
      // Calculate file hash (simplified for demo)
      const fileHash = await this.calculateFileHash(file);
      
      // Start file transfer on server
      const response = await fetch(`${this.serverUrl}/tunnel/${this.tunnelConfig.tunnel_id}/file/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify({
          filename: file.name,
          file_size: file.size,
          file_hash: fileHash
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start file transfer');
      }

      const transferData = await response.json();
      const actualTransferId = transferData.transfer_id;
      
      // Initialize file transfer tracking
      this.fileTransfers[actualTransferId] = {
        filename: file.name,
        file_size: file.size,
        file_hash: fileHash,
        chunks_sent: 0,
        total_chunks: transferData.num_chunks
      };

      // Simulate file upload with progress
      const totalChunks = transferData.num_chunks;
      let uploadedChunks = 0;

      const uploadInterval = setInterval(() => {
        uploadedChunks++;
        const progress = uploadedChunks / totalChunks;
        
        if (progressCallback) {
          progressCallback(progress);
        }

        if (uploadedChunks >= totalChunks) {
          clearInterval(uploadInterval);
          
          // Simulate file received notification
          setTimeout(() => {
            if (this.messageHandlers['file_received']) {
              this.messageHandlers['file_received']({
                type: 'file_received',
                transfer_id: actualTransferId,
                filename: file.name,
                size: file.size,
                timestamp: new Date().toISOString()
              });
            }
          }, 500);
        }
      }, 200);

      return actualTransferId;
      
    } catch (error) {
      console.error('Failed to upload file:', error);
      throw error;
    }
  }

  async sendEncryptedFile(file, encryptedData, encryptionKey, progressCallback) {
    if (!this.isConnected) {
      throw new Error('Not connected to tunnel');
    }

    if (!this.tunnelConfig) {
      throw new Error('No tunnel configuration');
    }

    try {
      // Start file transfer on server to get transferId and chunking plan
      const fileHash = file.hash || await this.calculateFileHash(file);
      const startResp = await fetch(`${this.serverUrl}/tunnel/${this.tunnelConfig.tunnel_id}/file/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify({
          filename: file.name,
          file_size: file.size,
          file_hash: fileHash
        })
      });

      if (!startResp.ok) {
        const err = await startResp.json();
        throw new Error(err.detail || 'Failed to start file transfer');
      }

      const startData = await startResp.json();
      const transferId = startData.transfer_id;
      const chunkSize = startData.chunk_size || 64 * 1024;

      // Initialize tracking
      this.fileTransfers[transferId] = {
        filename: file.name,
        file_size: file.size,
        file_hash: fileHash,
        chunks_sent: 0,
        total_chunks: Math.ceil(encryptedData.length / chunkSize),
        encryption_key: encryptionKey
      };

      // Stream encrypted chunks over WebSocket to be broadcast by server
      const totalChunks = Math.ceil(encryptedData.length / chunkSize);
      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, encryptedData.length);
        const chunk = encryptedData.slice(start, end);

        const wsMessage = {
          type: 'file_chunk',
          transfer_id: transferId,
          chunk_index: i,
          encrypted_chunk: chunk,
          is_final: i === totalChunks - 1,
          // include encryption key so receiver can decrypt (backend forwards it)
          encryption_key: encryptionKey
        };

        this.websocket.send(JSON.stringify(wsMessage));

        if (progressCallback) {
          progressCallback(((i + 1) / totalChunks) * 100);
        }

        await new Promise(r => setTimeout(r, 10));
      }

      return transferId;
    } catch (error) {
      console.error('Failed to upload encrypted file:', error);
      throw error;
    }
  }

  async getFileTransferStatus(transferId) {
    if (!this.tunnelConfig) {
      throw new Error('No tunnel configuration');
    }

    const response = await fetch(`${this.serverUrl}/tunnel/${this.tunnelConfig.tunnel_id}/file/${transferId}/status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to get transfer status');
    }

    return await response.json();
  }

  registerHandler(messageType, handler) {
    this.messageHandlers[messageType] = handler;
  }

  generateId(length) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  async calculateFileHash(file) {
    try {
      // Use Web Crypto API for file hash calculation
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (error) {
      console.error('File hash calculation error:', error);
      // Fallback to simple hash for demo
      return 'demo_hash_' + Math.random().toString(36).substring(7);
    }
  }

  async ping() {
    if (!this.isConnected) {
      return false;
    }

    try {
      // Simulate ping for demo
      console.log('Pinging tunnel...');
      return true;
    } catch (error) {
      console.error('Ping failed:', error);
      return false;
    }
  }
}

export const createClient = (serverUrl) => {
  return new SecureTunnelClient(serverUrl);
};

export default SecureTunnelClient;
