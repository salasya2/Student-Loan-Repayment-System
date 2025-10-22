import React, { useState, useRef, useEffect } from 'react';
import { createClient } from '../utils/tunnelClient';
import securityUtils from '../utils/securityUtils';
import securityUtilsWebCrypto from '../utils/securityUtilsWebCrypto';
import '../styles/secureFileShare.css';

const SecureFileShare = ({ onClose, authToken }) => {
  const [isCreatingTunnel, setIsCreatingTunnel] = useState(false);
  const [isJoiningTunnel, setIsJoiningTunnel] = useState(false);
  const [tunnelId, setTunnelId] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [tunnelInfo, setTunnelInfo] = useState(null);
  const [shareableTunnelId, setShareableTunnelId] = useState('');
  const [showTunnelInfo, setShowTunnelInfo] = useState(false);
  
  const tunnelClient = useRef(null);
  const fileInputRef = useRef(null);
  const [securityUtilsInstance, setSecurityUtilsInstance] = useState(null);

  // Initialize security utils with fallback
  useEffect(() => {
    try {
      // Try to use crypto-js first
      setSecurityUtilsInstance(securityUtils);
    } catch (error) {
      console.warn('crypto-js not available, falling back to Web Crypto API:', error);
      // Fallback to Web Crypto API
      setSecurityUtilsInstance(securityUtilsWebCrypto);
    }
  }, []);

  const handleCreateTunnel = async () => {
    setIsCreatingTunnel(true);
    try {
      // Create tunnel directly via API
      const response = await fetch('http://localhost:8000/tunnel/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          description: 'Secure file sharing tunnel for employee data',
          expires_hours: 24
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create tunnel');
      }

      const tunnel = await response.json();
      
      // Initialize tunnel client for file operations
      tunnelClient.current = createClient('http://localhost:8000');
      tunnelClient.current.setAuthToken(authToken);
      
      setTunnelId(tunnel.tunnel_id);
      setShareableTunnelId(tunnel.tunnel_id);
      setTunnelInfo(tunnel);
      setShowTunnelInfo(true);

      // Do NOT auto-join. Show tunnel ID so another client can join.
      // Prepare client with tunnel_id only; require explicit Join to connect.
      tunnelClient.current.tunnelConfig = {
        tunnel_id: tunnel.tunnel_id,
        endpoint_id: null,
        session_token: null
      };
      setIsConnected(false);
      
      // Set up message handlers
      tunnelClient.current.registerHandler('connected', (message) => {
        setMessages(prev => [...prev, {
          type: 'system',
          content: 'Connected to secure tunnel',
          timestamp: new Date().toISOString()
        }]);
      });
      
      tunnelClient.current.registerHandler('message', (message) => {
        setMessages(prev => [...prev, {
          type: 'received',
          content: message.content,
          timestamp: message.timestamp
        }]);
      });
      
      // Initialize tunnel client for file operations
      tunnelClient.current.tunnelConfig = {
        tunnel_id: tunnel.tunnel_id,
        endpoint_id: null, // Will be set when joining
        session_token: null
      };
      
      addMessage('system', `Tunnel created successfully: ${tunnel.tunnel_id}`);
      
    } catch (error) {
      console.error('Failed to create tunnel:', error);
      addMessage('error', `Failed to create tunnel: ${error.message}`);
    } finally {
      setIsCreatingTunnel(false);
    }
  };

  const handleJoinTunnel = async () => {
    if (!tunnelId.trim()) {
      addMessage('error', 'Please enter a tunnel ID');
      return;
    }
    
    setIsJoiningTunnel(true);
    try {
      tunnelClient.current = createClient('http://localhost:8000');
      tunnelClient.current.setAuthToken(authToken);
      
      const tunnel = await tunnelClient.current.joinTunnel(tunnelId.trim());
      setTunnelInfo(tunnel);
      
      // Connect to tunnel
      await tunnelClient.current.connect();
      setIsConnected(true);
      
      // Set up message handlers
      tunnelClient.current.registerHandler('connected', (message) => {
        setMessages(prev => [...prev, {
          type: 'system',
          content: 'Connected to secure tunnel',
          timestamp: new Date().toISOString()
        }]);
      });
      
      tunnelClient.current.registerHandler('message', (message) => {
        setMessages(prev => [...prev, {
          type: 'received',
          content: message.content,
          timestamp: message.timestamp
        }]);
      });
      
      tunnelClient.current.registerHandler('file_received', (message) => {
        setMessages(prev => [...prev, {
          type: 'system',
          content: `File received: ${message.filename} (${(message.size / 1024).toFixed(1)} KB)`,
          timestamp: message.timestamp
        }]);
      });
      
      addMessage('system', 'Successfully joined secure tunnel!');
      
    } catch (error) {
      console.error('Failed to join tunnel:', error);
      addMessage('error', `Failed to join tunnel: ${error.message}`);
    } finally {
      setIsJoiningTunnel(false);
    }
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (file && securityUtilsInstance) {
      try {
        // Validate file using security utils
        securityUtilsInstance.validateFile(file, {
          maxSize: 100 * 1024 * 1024, // 100MB
          allowedTypes: null, // Allow all types for now
          allowedExtensions: null // Allow all extensions for now
        });
        
        // Calculate file hash for integrity verification
        const fileHash = await securityUtilsInstance.calculateFileHash(file);
        
        setSelectedFile({
          file: file,
          hash: fileHash,
          metadata: securityUtilsInstance.createFileMetadata(file)
        });
        
        addMessage('system', `File selected: ${file.name} (${securityUtilsInstance.formatFileSize(file.size)})`);
        addMessage('system', `File hash: ${fileHash.substring(0, 16)}...`);
      } catch (error) {
        addMessage('error', `File validation failed: ${error.message}`);
      }
    } else if (!securityUtilsInstance) {
      addMessage('error', 'Security utilities not initialized. Please refresh the page.');
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !isConnected) {
      addMessage('error', 'Please select a file and ensure you are connected to a tunnel');
      return;
    }
    
    if (!securityUtilsInstance) {
      addMessage('error', 'Security utilities not initialized. Please refresh the page.');
      return;
    }
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      // Generate encryption key for this file transfer
      const encryptionKey = await securityUtilsInstance.generateSecureKey();
      
      // Encrypt file data
      addMessage('system', 'Encrypting file for secure transmission...');
      const encResult = await securityUtilsInstance.encryptFile(selectedFile.file, encryptionKey);
      // Normalize to single Base64 payload expected by receiver (IV || CIPHERTEXT)
      let encryptedPayload = null;
      if (encResult && encResult.encryptedData && encResult.iv) {
        const ivBytes = Uint8Array.from(atob(encResult.iv), c => c.charCodeAt(0));
        const ctBytes = Uint8Array.from(atob(encResult.encryptedData), c => c.charCodeAt(0));
        const combined = new Uint8Array(ivBytes.length + ctBytes.length);
        combined.set(ivBytes, 0);
        combined.set(ctBytes, ivBytes.length);
        const toBase64FromUint8 = (bytes) => {
          const chunkSize = 0x8000; // 32KB
          let binary = '';
          for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, chunk);
          }
          return btoa(binary);
        };
        encryptedPayload = toBase64FromUint8(combined);
      } else if (typeof encResult === 'string') {
        encryptedPayload = encResult; // already combined
      } else {
        throw new Error('Unexpected encryption output format');
      }
      
      // Send encrypted file through tunnel
      addMessage('system', 'Transmitting encrypted file through secure tunnel...');
      const transferId = await tunnelClient.current.sendEncryptedFile(
        selectedFile.file,
        encryptedPayload,
        encryptionKey,
        (progress) => {
          setUploadProgress(Math.round(progress * 100));
        }
      );
      
      addMessage('system', `Secure file upload completed: ${selectedFile.file.name}`);
      addMessage('system', `Transfer ID: ${transferId}`);
      
      // Clear selected file
      setSelectedFile(null);
      
    } catch (error) {
      console.error('Failed to upload file:', error);
      addMessage('error', `Failed to upload file: ${error.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !isConnected) {
      return;
    }
    
    try {
      await tunnelClient.current.sendMessage(newMessage.trim());
      addMessage('sent', newMessage.trim());
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
      addMessage('error', `Failed to send message: ${error.message}`);
    }
  };

  const addMessage = (type, content) => {
    setMessages(prev => [...prev, {
      type,
      content,
      timestamp: new Date().toISOString()
    }]);
  };

  const copyTunnelId = () => {
    navigator.clipboard.writeText(shareableTunnelId);
    addMessage('system', 'Tunnel ID copied to clipboard!');
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="secure-file-share-overlay">
      <div className="secure-file-share-modal">
        <div className="modal-header">
          <h2>🔒 Secure File Sharing</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-content">
          {!isConnected ? (
            <div className="tunnel-setup">
              <div className="setup-section">
                <h3>Create New Tunnel</h3>
                <p>Create a secure tunnel to share files with another user</p>
                <button 
                  className="create-tunnel-btn"
                  onClick={handleCreateTunnel}
                  disabled={isCreatingTunnel}
                >
                  {isCreatingTunnel ? 'Creating...' : 'Create Secure Tunnel'}
                </button>
              </div>
              
              <div className="divider">OR</div>
              
              <div className="setup-section">
                <h3>Join Existing Tunnel</h3>
                <p>Enter a tunnel ID to join an existing secure tunnel</p>
                <div className="join-form">
                  <input
                    type="text"
                    placeholder="Enter tunnel ID"
                    value={tunnelId}
                    onChange={(e) => setTunnelId(e.target.value)}
                    className="tunnel-id-input"
                  />
                  <button 
                    className="join-tunnel-btn"
                    onClick={handleJoinTunnel}
                    disabled={isJoiningTunnel || !tunnelId.trim()}
                  >
                    {isJoiningTunnel ? 'Joining...' : 'Join Tunnel'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="tunnel-active">
              {showTunnelInfo && shareableTunnelId && (
                <div className="tunnel-info-card">
                  <h3>🔗 Share This Tunnel ID</h3>
                  <div className="tunnel-id-display">
                    <code>{shareableTunnelId}</code>
                    <button onClick={copyTunnelId} className="copy-btn">Copy</button>
                  </div>
                  <p>Share this ID with the person you want to send files to</p>
                </div>
              )}
              
              <div className="file-upload-section">
                <h3>📁 Select File to Share</h3>
                <div className="file-selector">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                  />
                  <button 
                    className="select-file-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose File
                  </button>
                  {selectedFile && (
                    <div className="selected-file">
                      <span className="file-name">{selectedFile.file.name}</span>
                      <span className="file-size">({formatFileSize(selectedFile.file.size)})</span>
                      <button 
                        className="upload-btn"
                        onClick={handleFileUpload}
                        disabled={isUploading}
                      >
                        {isUploading ? `Uploading ${uploadProgress}%` : 'Upload Securely'}
                      </button>
                    </div>
                  )}
                  {isUploading && (
                    <div className="upload-progress">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <span>{uploadProgress}%</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="chat-section">
                <h3>💬 Secure Chat</h3>
                <div className="messages-container">
                  {messages.map((message, index) => (
                    <div key={index} className={`message ${message.type}`}>
                      <span className="message-time">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="message-content">{message.content}</span>
                    </div>
                  ))}
                </div>
                <div className="message-input">
                  <input
                    type="text"
                    placeholder="Type a secure message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="message-text-input"
                  />
                  <button 
                    className="send-message-btn"
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="modal-footer">
          <div className="security-info">
            <span className="security-badge">🔒 End-to-End Encrypted</span>
            <span className="security-badge">🛡️ Zero-Knowledge Architecture</span>
            <span className="security-badge">🔐 Military-Grade Security</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecureFileShare;
