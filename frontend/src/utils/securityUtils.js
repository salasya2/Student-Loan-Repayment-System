/**
 * Security Utilities for Secure File Sharing
 * Implements encryption, file integrity verification, and secure key management
 */

import CryptoJS from 'crypto-js';

class SecurityUtils {
  constructor() {
    this.algorithm = 'AES-256-CBC';
    this.keySize = 256;
    this.ivSize = 128;
  }

  /**
   * Generate a cryptographically secure random key
   */
  generateSecureKey() {
    const key = CryptoJS.lib.WordArray.random(this.keySize / 8);
    return key.toString(CryptoJS.enc.Base64);
  }

  /**
   * Generate a random initialization vector (IV)
   */
  generateIV() {
    const iv = CryptoJS.lib.WordArray.random(this.ivSize / 8);
    return iv.toString(CryptoJS.enc.Base64);
  }

  /**
   * Encrypt data using AES-256-CBC
   */
  encryptData(data, key) {
    try {
      const keyBytes = CryptoJS.enc.Base64.parse(key);
      const iv = this.generateIV();
      const ivBytes = CryptoJS.enc.Base64.parse(iv);
      
      const encrypted = CryptoJS.AES.encrypt(data, keyBytes, {
        iv: ivBytes,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      
      return {
        encryptedData: encrypted.toString(),
        iv: iv,
        algorithm: this.algorithm
      };
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt data using AES-256-CBC
   */
  decryptData(encryptedData, iv, key) {
    try {
      const keyBytes = CryptoJS.enc.Base64.parse(key);
      const ivBytes = CryptoJS.enc.Base64.parse(iv);
      
      const decrypted = CryptoJS.AES.decrypt(encryptedData, keyBytes, {
        iv: ivBytes,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Calculate SHA-256 hash of file data
   */
  async calculateFileHash(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = function(e) {
        try {
          const wordArray = CryptoJS.lib.WordArray.create(e.target.result);
          const hash = CryptoJS.SHA256(wordArray);
          resolve(hash.toString(CryptoJS.enc.Hex));
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = function() {
        reject(new Error('Failed to read file for hash calculation'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Verify file integrity by comparing hashes
   */
  verifyFileIntegrity(file, expectedHash) {
    return this.calculateFileHash(file).then(calculatedHash => {
      return calculatedHash === expectedHash;
    });
  }

  /**
   * Encrypt file data for secure transmission
   */
  async encryptFile(file, key) {
    try {
      const fileBuffer = await this.fileToBuffer(file);
      const fileData = CryptoJS.lib.WordArray.create(fileBuffer);
      const fileString = fileData.toString(CryptoJS.enc.Base64);
      
      return this.encryptData(fileString, key);
    } catch (error) {
      console.error('File encryption error:', error);
      throw new Error('Failed to encrypt file');
    }
  }

  /**
   * Decrypt file data
   */
  async decryptFile(encryptedData, iv, key) {
    try {
      const decryptedString = this.decryptData(encryptedData, iv, key);
      const wordArray = CryptoJS.enc.Base64.parse(decryptedString);
      return wordArray.sigBytes > 0 ? wordArray : null;
    } catch (error) {
      console.error('File decryption error:', error);
      throw new Error('Failed to decrypt file');
    }
  }

  /**
   * Convert file to buffer
   */
  fileToBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = function(e) {
        resolve(e.target.result);
      };
      
      reader.onerror = function() {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Convert buffer to blob
   */
  bufferToBlob(buffer, mimeType = 'application/octet-stream') {
    return new Blob([buffer], { type: mimeType });
  }

  /**
   * Generate secure tunnel ID
   */
  generateTunnelId() {
    const randomBytes = CryptoJS.lib.WordArray.random(16);
    return 'tunnel_' + randomBytes.toString(CryptoJS.enc.Hex);
  }

  /**
   * Generate secure session token
   */
  generateSessionToken() {
    const randomBytes = CryptoJS.lib.WordArray.random(32);
    return randomBytes.toString(CryptoJS.enc.Base64);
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
  encryptSensitiveData(data, key) {
    const jsonString = JSON.stringify(data);
    return this.encryptData(jsonString, key);
  }

  /**
   * Decrypt sensitive data from storage
   */
  decryptSensitiveData(encryptedData, iv, key) {
    try {
      const decryptedString = this.decryptData(encryptedData, iv, key);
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
const securityUtils = new SecurityUtils();

export default securityUtils;
export { SecurityUtils };
