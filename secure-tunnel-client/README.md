# 🔒 Secure Tunnel Client

A simple, standalone client for secure file sharing using military-grade encryption.

## 🚀 Quick Start

1. **Open the client**: Open `index.html` in your web browser
2. **Enter tunnel ID**: Get the tunnel ID from the admin who created the secure tunnel
3. **Enter your name**: Type your name for identification
4. **Connect**: Click "Connect to Tunnel"
5. **Share files**: Drag & drop files or click to select files for secure sharing
6. **Chat securely**: Send encrypted messages to other tunnel participants

## 🔐 Security Features

- **AES-256 Encryption**: Military-grade end-to-end encryption
- **Zero-Knowledge Architecture**: Server never sees your files
- **File Integrity**: SHA-256 hash verification for all files
- **Secure Chat**: Encrypted messaging between tunnel participants
- **No Data Storage**: Files are not stored on the server

## 📁 How to Use

### For File Sharing:
1. **Join Tunnel**: Enter the tunnel ID provided by the admin
2. **Select Files**: Drag & drop files or click the upload area
3. **Upload Securely**: Files are automatically encrypted before transmission
4. **Monitor Progress**: Real-time upload progress tracking
5. **Download Received Files**: Click download button for received files

### For Secure Chat:
1. **Type Message**: Enter your message in the chat input
2. **Send**: Press Enter or click Send button
3. **View Messages**: All messages are end-to-end encrypted

## 🛡️ Security Guarantees

- ✅ **End-to-End Encryption**: Only tunnel participants can decrypt data
- ✅ **Perfect Forward Secrecy**: Past communications remain secure
- ✅ **Zero-Knowledge**: Server cannot access your files or messages
- ✅ **Integrity Verification**: All transfers are checksum-verified
- ✅ **Authentication**: Secure token-based authentication

## 🔧 Technical Details

- **Encryption**: AES-256-CBC with random IV for each file
- **Key Exchange**: Secure random key generation
- **File Transfer**: Chunked uploads with progress tracking
- **WebSocket**: Real-time bidirectional communication
- **Browser Support**: All modern browsers with Web Crypto API

## 📱 Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 60+ | ✅ Fully Supported |
| Firefox | 55+ | ✅ Fully Supported |
| Safari | 11+ | ✅ Fully Supported |
| Edge | 79+ | ✅ Fully Supported |

## 🚨 Troubleshooting

### Connection Issues:
- Ensure the backend server is running on `localhost:8000`
- Check that the tunnel ID is correct
- Verify your internet connection

### File Upload Issues:
- Maximum file size: 100MB
- Supported formats: All file types
- Ensure stable internet connection for large files

### Encryption Issues:
- Requires modern browser with Web Crypto API support
- JavaScript must be enabled
- HTTPS required in production environments

## 🔗 Integration

This client connects to the secure tunnel backend running on:
- **Backend URL**: `http://localhost:8000`
- **WebSocket**: `ws://localhost:8000`

## 📊 Features

- 🔐 **Military-Grade Encryption**: AES-256-CBC
- 🚀 **Real-Time Transfer**: WebSocket-based communication
- 📱 **Responsive Design**: Works on desktop and mobile
- 🎨 **Modern UI**: Clean, intuitive interface
- 📈 **Progress Tracking**: Real-time upload/download progress
- 💬 **Secure Chat**: Encrypted messaging
- 🔄 **Auto-Reconnection**: Handles connection drops gracefully

## 🎯 Use Cases

- **Secure File Sharing**: Share sensitive documents securely
- **Team Collaboration**: Encrypted communication and file sharing
- **Remote Work**: Secure file transfers for remote teams
- **Compliance**: Meet security requirements for data transmission
- **Privacy**: Zero-knowledge file sharing solution

---

**🔒 Your data is protected with the highest standards of cryptographic security!**
