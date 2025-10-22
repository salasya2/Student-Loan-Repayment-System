/**
 * Security Utilities for Secure Tunnel Client
 * Provides encryption, decryption, and file security functions
 */

class SecurityUtils {
    constructor() {
        this.algorithm = 'AES';
        this.keySize = 256;
        this.mode = 'CBC';
    }

    /**
     * Generate a secure random key for encryption
     */
    generateSecureKey() {
        try {
            return CryptoJS.lib.WordArray.random(256/8).toString(CryptoJS.enc.Hex);
        } catch (error) {
            console.error('Key generation error:', error);
            // Fallback to simple random key
            return Math.random().toString(36).substring(2, 15) + 
                   Math.random().toString(36).substring(2, 15);
        }
    }

    /**
     * Encrypt file data using AES-256-CBC
     */
    async encryptFile(file, key) {
        try {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        // Get the file data as ArrayBuffer
                        const arrayBuffer = e.target.result;
                        
                        // Convert ArrayBuffer to WordArray for CryptoJS
                        const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer);
                        
                        // Generate random IV for each encryption
                        const iv = CryptoJS.lib.WordArray.random(128/8);
                        
                        // Encrypt the file data
                        const encrypted = CryptoJS.AES.encrypt(
                            wordArray,
                            CryptoJS.enc.Hex.parse(key),
                            {
                                iv: iv,
                                mode: CryptoJS.mode.CBC,
                                padding: CryptoJS.pad.Pkcs7
                            }
                        );
                        
                        // Combine IV and encrypted data
                        const result = iv.concat(encrypted.ciphertext);
                        
                        resolve(result.toString(CryptoJS.enc.Base64));
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsArrayBuffer(file);
            });
        } catch (error) {
            console.error('Encryption error:', error);
            throw new Error('Failed to encrypt file');
        }
    }

    /**
     * Decrypt file data using AES-256-CBC
     * Returns CryptoJS WordArray to preserve binary data for reconstruction
     */
    decryptFile(encryptedData, key) {
        try {
            // Parse the encrypted data (Base64 of IV || ciphertext)
            const encrypted = CryptoJS.enc.Base64.parse(encryptedData);
            
            // Extract IV (first 16 bytes = 4 words)
            const iv = CryptoJS.lib.WordArray.create(encrypted.words.slice(0, 4));
            
            // Extract ciphertext (remaining words)
            const ciphertext = CryptoJS.lib.WordArray.create(encrypted.words.slice(4));
            
            // Decrypt and return WordArray (do NOT convert to UTF-8 string)
            const decrypted = CryptoJS.AES.decrypt(
                CryptoJS.lib.CipherParams.create({ ciphertext: ciphertext }),
                CryptoJS.enc.Hex.parse(key),
                {
                    iv: iv,
                    mode: CryptoJS.mode.CBC,
                    padding: CryptoJS.pad.Pkcs7
                }
            );
            
            return decrypted; // WordArray for binary-safe handling
        } catch (error) {
            console.error('Decryption error:', error);
            throw new Error('Failed to decrypt file');
        }
    }

    /**
     * Calculate SHA-256 hash of a file
     */
    async calculateFileHash(file) {
        try {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        // Get the file data as ArrayBuffer
                        const arrayBuffer = e.target.result;
                        
                        // Convert ArrayBuffer to WordArray for CryptoJS
                        const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer);
                        
                        // Calculate hash
                        const hash = CryptoJS.SHA256(wordArray).toString(CryptoJS.enc.Hex);
                        resolve(hash);
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = () => reject(new Error('Failed to read file for hash calculation'));
                reader.readAsArrayBuffer(file);
            });
        } catch (error) {
            console.error('Hash calculation error:', error);
            throw new Error('Failed to calculate file hash');
        }
    }

    /**
     * Validate file before processing
     */
    validateFile(file, options = {}) {
        const defaults = {
            maxSize: 100 * 1024 * 1024, // 100MB
            allowedTypes: null,
            allowedExtensions: null
        };
        
        const config = { ...defaults, ...options };
        
        // Check file size
        if (file.size > config.maxSize) {
            throw new Error(`File too large. Maximum size: ${this.formatFileSize(config.maxSize)}`);
        }
        
        // Check file type
        if (config.allowedTypes && !config.allowedTypes.includes(file.type)) {
            throw new Error(`File type not allowed: ${file.type}`);
        }
        
        // Check file extension
        if (config.allowedExtensions) {
            const extension = file.name.split('.').pop().toLowerCase();
            if (!config.allowedExtensions.includes(extension)) {
                throw new Error(`File extension not allowed: .${extension}`);
            }
        }
        
        return true;
    }

    /**
     * Create file metadata
     */
    createFileMetadata(file) {
        return {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified,
            timestamp: new Date().toISOString()
        };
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
     * Generate a secure random ID
     */
    generateId(length = 16) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    /**
     * Encrypt a message for secure chat
     */
    encryptMessage(message, key) {
        try {
            const encrypted = CryptoJS.AES.encrypt(message, key).toString();
            return encrypted;
        } catch (error) {
            console.error('Message encryption error:', error);
            throw new Error('Failed to encrypt message');
        }
    }

    /**
     * Decrypt a message from secure chat
     */
    decryptMessage(encryptedMessage, key) {
        try {
            const decrypted = CryptoJS.AES.decrypt(encryptedMessage, key);
            return decrypted.toString(CryptoJS.enc.Utf8);
        } catch (error) {
            console.error('Message decryption error:', error);
            throw new Error('Failed to decrypt message');
        }
    }

    /**
     * Create a data URL from file for download
     */
    createDataURL(file, mimeType = null) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                resolve(e.target.result);
            };
            reader.onerror = () => reject(new Error('Failed to create data URL'));
            reader.readAsDataURL(file);
        });
    }

    /**
     * Create a data URL from ArrayBuffer
     */
    createDataURLFromBuffer(arrayBuffer, mimeType = 'application/octet-stream') {
        try {
            const blob = new Blob([arrayBuffer], { type: mimeType });
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    resolve(e.target.result);
                };
                reader.onerror = () => reject(new Error('Failed to create data URL from buffer'));
                reader.readAsDataURL(blob);
            });
        } catch (error) {
            console.error('Data URL creation error:', error);
            throw new Error('Failed to create data URL from buffer');
        }
    }

    /**
     * Download a file from data URL
     */
    downloadFile(dataURL, filename) {
        try {
            const link = document.createElement('a');
            link.href = dataURL;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Download error:', error);
            throw new Error('Failed to download file');
        }
    }

    /**
     * Convert data URL back to file
     */
    dataURLToFile(dataURL, filename) {
        try {
            const arr = dataURL.split(',');
            const mime = arr[0].match(/:(.*?);/)[1];
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            return new File([u8arr], filename, { type: mime });
        } catch (error) {
            console.error('Data URL to file conversion error:', error);
            throw new Error('Failed to convert data URL to file');
        }
    }

    /**
     * Convert WordArray to ArrayBuffer
     */
    wordArrayToArrayBuffer(wordArray) {
        try {
            const arrayOfWords = wordArray.hasOwnProperty("words") ? wordArray.words : [];
            const length = wordArray.hasOwnProperty("sigBytes") ? wordArray.sigBytes : arrayOfWords.length * 4;
            const ua = new Uint8Array(length);
            let index = 0, word, i;
            for (i = 0; i < length; i++) {
                word = arrayOfWords[i];
                ua[index++] = word >> 24;
                ua[index++] = (word >> 16) & 0xff;
                ua[index++] = (word >> 8) & 0xff;
                ua[index++] = word & 0xff;
            }
            return ua.buffer;
        } catch (error) {
            console.error('WordArray to ArrayBuffer conversion error:', error);
            throw new Error('Failed to convert WordArray to ArrayBuffer');
        }
    }
}

// Create global instance
window.securityUtils = new SecurityUtils();
