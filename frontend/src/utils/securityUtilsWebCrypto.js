/**
 * Security Utilities using Web Crypto API (Built-in Browser API)
 * Alternative implementation using browser's native crypto capabilities
 */

class SecurityUtilsWebCrypto {
  constructor() {
    this.algorithm = 'AES-GCM';
    this.keyLength = 256;
  }

  /**
   * Generate a cryptographically secure random key
   */
  async generateSecureKey() {
    try {
      const key = await crypto.subtle.generateKey(
        {
          name: this.algorithm,
          length: this.keyLength,
        },
        true,
        ['encrypt', 'decrypt']
      );
      
      const exportedKey = await crypto.subtle.exportKey('raw', key);
      return btoa(String.fromCharCode(...new Uint8Array(exportedKey)));
    } catch (error) {
      console.error('Key generation error:', error);
      throw new Error('Failed to generate secure key');
    }
  }

  /**
   * Import a key from base64 string
   */
  async importKey(keyString) {
    try {
      const keyData = Uint8Array.from(atob(keyString), c => c.charCodeAt(0));
      return await crypto.subtle.importKey(
        'raw',
        keyData,
        {
          name: this.algorithm,
          length: this.keyLength,
        },
        false,
        ['encrypt', 'decrypt']
      );
    } catch (error) {
      console.error('Key import error:', error);
      throw new Error('Failed to import key');
    }
  }

  /**
   * Generate a random initialization vector (IV)
   */
  generateIV() {
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits for GCM
    return btoa(String.fromCharCode(...iv));
  }

  /**
   * Encrypt data using AES-GCM
   */
  async encryptData(data, keyString) {
    try {
      const key = await this.importKey(keyString);
      const iv = this.generateIV();
      const ivBytes = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
      
      const dataBuffer = new TextEncoder().encode(data);
      const encrypted = await crypto.subtle.encrypt(
        {
          name: this.algorithm,
          iv: ivBytes,
        },
        key,
        dataBuffer
      );
      
      const encryptedBase64 = btoa(String.fromCharCode(...new Uint8Array(encrypted)));
      
      return {
        encryptedData: encryptedBase64,
        iv: iv,
        algorithm: this.algorithm
      };
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt data using AES-GCM
   */
  async decryptData(encryptedData, iv, keyString) {
    try {
      const key = await this.importKey(keyString);
      const ivBytes = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
      const encryptedBytes = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
      
      const decrypted = await crypto.subtle.decrypt(
        {
          name: this.algorithm,
          iv: ivBytes,
        },
        key,
        encryptedBytes
      );
      
      return new TextDecoder().decode(decrypted);
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Calculate SHA-256 hash of file data
   */
  async calculateFileHash(file) {
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (error) {
      console.error('Hash calculation error:', error);
      throw new Error('Failed to calculate file hash');
    }
  }

  /**
   * Verify file integrity by comparing hashes
   */
  async verifyFileIntegrity(file, expectedHash) {
    try {
      const calculatedHash = await this.calculateFileHash(file);
      return calculatedHash === expectedHash;
    } catch (error) {
      console.error('File integrity verification error:', error);
      return false;
    }
  }

  /**
   * Encrypt file data for secure transmission
   */
  async encryptFile(file, keyString) {
    try {
      const buffer = await file.arrayBuffer();
      const fileData = new TextDecoder().decode(buffer);
      return await this.encryptData(fileData, keyString);
    } catch (error) {
      console.error('File encryption error:', error);
      throw new Error('Failed to encrypt file');
    }
  }

  /**
   * Decrypt file data
   */
  async decryptFile(encryptedData, iv, keyString) {
    try {
      const decryptedString = await this.decryptData(encryptedData, iv, keyString);
      return new TextEncoder().encode(decryptedString);
    } catch (error) {
      console.error('File decryption error:', error);
      throw new Error('Failed to decrypt file');
    }
  }

  /**
   * Generate secure tunnel ID
   */
  generateTunnelId() {
    const randomBytes = crypto.getRandomValues(new Uint8Array(16));
    return 'tunnel_' + Array.from(randomBytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Generate secure session token
   */
  generateSessionToken() {
    const randomBytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...randomBytes));
  }

  /**
   * Validate file type and size
   */
  validateFile(file, options = {}) {
    const {
      maxSize = 100 * 1024 * 1024, // 100MB default
      allowedTypes = null, // null means all types allowed
      allowedExtensions = null // null means all extensions allowed
    } = options;

    // Check file size
    if (file.size > maxSize) {
      throw new Error(`File size exceeds maximum allowed size of ${this.formatFileSize(maxSize)}`);
    }

    // Check file type if specified
    if (allowedTypes && !allowedTypes.includes(file.type)) {
      throw new Error(`File type ${file.type} is not allowed`);
    }

    // Check file extension if specified
    if (allowedExtensions) {
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      if (!allowedExtensions.includes(fileExtension)) {
        throw new Error(`File extension ${fileExtension} is not allowed`);
      }
    }

    return true;
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Sanitize filename for secure storage
   */
  sanitizeFilename(filename) {
    // Remove potentially dangerous characters
    return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  /**
   * Create secure file metadata
   */
  createFileMetadata(file, options = {}) {
    return {
      originalName: file.name,
      sanitizedName: this.sanitizeFilename(file.name),
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      timestamp: Date.now(),
      ...options
    };
  }

  /**
   * Encrypt sensitive data for storage
   */
  async encryptSensitiveData(data, keyString) {
    const jsonString = JSON.stringify(data);
    return await this.encryptData(jsonString, keyString);
  }

  /**
   * Decrypt sensitive data from storage
   */
  async decryptSensitiveData(encryptedData, iv, keyString) {
    try {
      const decryptedString = await this.decryptData(encryptedData, iv, keyString);
      return JSON.parse(decryptedString);
    } catch (error) {
      console.error('Failed to decrypt sensitive data:', error);
      throw new Error('Failed to decrypt sensitive data');
    }
  }

  /**
   * Generate secure password
   */
  generateSecurePassword(length = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return password;
  }

  /**
   * Validate security configuration
   */
  validateSecurityConfig(config) {
    const required = ['maxFileSize', 'allowedTypes', 'encryptionKey'];
    
    for (const field of required) {
      if (!config[field]) {
        throw new Error(`Missing required security configuration: ${field}`);
      }
    }
    
    return true;
  }
}

// Create singleton instance
const securityUtilsWebCrypto = new SecurityUtilsWebCrypto();

export default securityUtilsWebCrypto;
export { SecurityUtilsWebCrypto };
