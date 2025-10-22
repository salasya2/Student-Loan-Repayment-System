"""
Secure Tunnel Integration for Backend
Simplified integration with existing authentication system
"""

import asyncio
import json
import hashlib
import secrets
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Set, Tuple
from dataclasses import dataclass, asdict
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
import base64
import os

from fastapi import HTTPException, Depends, WebSocket, WebSocketDisconnect, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

# Import existing authentication system
from complete_auto_refresh_auth import AutoRefreshCognitoAuth

# Security configuration
SECURITY_CONFIG = {
    'TOKEN_EXPIRY_HOURS': 24,
    'MAX_FILE_SIZE_MB': 100,
    'CHUNK_SIZE': 64 * 1024,  # 64KB chunks
    'MAX_CONNECTIONS_PER_TUNNEL': 2,
    'CLEANUP_INTERVAL_MINUTES': 60
}

# Data models
@dataclass
class TunnelEndpoint:
    tunnel_id: str
    endpoint_id: str
    user_id: str
    public_key: str
    is_active: bool
    created_at: datetime
    last_activity: datetime
    session_token: str

@dataclass
class SecureTunnel:
    tunnel_id: str
    creator_user_id: str
    created_at: datetime
    expires_at: datetime
    is_active: bool
    endpoints: Dict[str, TunnelEndpoint]
    shared_key: bytes
    description: str

@dataclass
class FileTransfer:
    transfer_id: str
    tunnel_id: str
    sender_id: str
    filename: str
    file_size: int
    file_hash: str
    chunks: List[str]
    created_at: datetime
    status: str  # 'uploading', 'completed', 'failed'

# Request/Response models
class CreateTunnelRequest(BaseModel):
    description: str
    expires_hours: Optional[int] = 24

class JoinTunnelRequest(BaseModel):
    tunnel_id: str

class TunnelInfo(BaseModel):
    tunnel_id: str
    description: str
    creator_user_id: str
    created_at: datetime
    expires_at: datetime
    endpoint_count: int
    is_active: bool

class FileTransferRequest(BaseModel):
    tunnel_id: str
    filename: str
    file_size: int
    file_hash: str

# Global storage (in production, use Redis or database)
active_tunnels: Dict[str, SecureTunnel] = {}
active_connections: Dict[str, WebSocket] = {}
file_transfers: Dict[str, FileTransfer] = {}

# Authentication dependency
security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Extract user from JWT token"""
    try:
        # Decode JWT token to get user info
        token = credentials.credentials
        # In a real implementation, you'd validate the JWT token
        # For now, we'll extract user info from the token
        parts = token.split('.')
        if len(parts) == 3:
            payload = parts[1]
            payload += '=' * (4 - len(payload) % 4)
            decoded_bytes = base64.urlsafe_b64decode(payload)
            decoded_json = json.loads(decoded_bytes)
            return decoded_json.get('username', 'anonymous')
    except:
        pass
    raise HTTPException(status_code=401, detail="Invalid authentication credentials")

# Utility functions
def generate_tunnel_id() -> str:
    """Generate unique tunnel ID"""
    return f"tunnel_{secrets.token_urlsafe(16)}"

def generate_endpoint_id() -> str:
    """Generate unique endpoint ID"""
    return f"endpoint_{secrets.token_urlsafe(12)}"

def generate_session_token() -> str:
    """Generate secure session token"""
    return secrets.token_urlsafe(32)

def generate_shared_key() -> bytes:
    """Generate AES encryption key"""
    return Fernet.generate_key()

def calculate_file_hash(file_data: bytes) -> str:
    """Calculate SHA-256 hash of file data"""
    return hashlib.sha256(file_data).hexdigest()

def cleanup_expired_tunnels():
    """Remove expired tunnels"""
    current_time = datetime.now()
    expired_tunnels = [
        tunnel_id for tunnel_id, tunnel in active_tunnels.items()
        if tunnel.expires_at < current_time
    ]
    
    for tunnel_id in expired_tunnels:
        del active_tunnels[tunnel_id]
        # Close any active connections
        for endpoint_id, websocket in list(active_connections.items()):
            if endpoint_id.startswith(tunnel_id):
                try:
                    asyncio.create_task(websocket.close())
                except:
                    pass
                del active_connections[endpoint_id]

# Tunnel API endpoints
def create_tunnel_endpoints(app: FastAPI):
    """Add tunnel endpoints to the FastAPI app"""
    
    @app.get("/tunnel/health")
    async def tunnel_health_check():
        """Health check endpoint for tunnel service"""
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "active_tunnels": len(active_tunnels),
            "active_connections": len(active_connections)
        }

    @app.post("/tunnel/create")
    async def create_tunnel(
        request: CreateTunnelRequest,
        current_user: str = Depends(get_current_user)
    ) -> dict:
        """Create a new secure tunnel"""
        
        # Generate tunnel ID and encryption key
        tunnel_id = generate_tunnel_id()
        shared_key = generate_shared_key()
        
        # Calculate expiry time
        expires_at = datetime.now() + timedelta(hours=request.expires_hours)
        
        # Create tunnel
        tunnel = SecureTunnel(
            tunnel_id=tunnel_id,
            creator_user_id=current_user,
            created_at=datetime.now(),
            expires_at=expires_at,
            is_active=True,
            endpoints={},
            shared_key=shared_key,
            description=request.description
        )
        
        active_tunnels[tunnel_id] = tunnel
        
        return {
            "tunnel_id": tunnel_id,
            "shared_key": base64.b64encode(shared_key).decode(),
            "expires_at": expires_at.isoformat(),
            "message": "Tunnel created successfully"
        }

    @app.post("/tunnel/join")
    async def join_tunnel(
        request: JoinTunnelRequest,
        current_user: str = Depends(get_current_user)
    ) -> dict:
        """Join an existing tunnel"""
        
        tunnel_id = request.tunnel_id
        if tunnel_id not in active_tunnels:
            raise HTTPException(status_code=404, detail="Tunnel not found")
        
        tunnel = active_tunnels[tunnel_id]
        
        # Check if tunnel is still active and not expired
        if not tunnel.is_active or tunnel.expires_at < datetime.now():
            raise HTTPException(status_code=410, detail="Tunnel has expired")
        
        # Check if tunnel is full
        if len(tunnel.endpoints) >= SECURITY_CONFIG['MAX_CONNECTIONS_PER_TUNNEL']:
            raise HTTPException(status_code=403, detail="Tunnel is full")
        
        # Check if user is already in tunnel
        for endpoint in tunnel.endpoints.values():
            if endpoint.user_id == current_user:
                raise HTTPException(status_code=409, detail="User already in tunnel")
        
        # Generate endpoint ID and session token
        endpoint_id = generate_endpoint_id()
        session_token = generate_session_token()
        
        # Generate RSA key pair for this endpoint
        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048
        )
        public_key = private_key.public_key()
        public_key_pem = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        ).decode()
        
        # Create endpoint
        endpoint = TunnelEndpoint(
            tunnel_id=tunnel_id,
            endpoint_id=endpoint_id,
            user_id=current_user,
            public_key=public_key_pem,
            is_active=True,
            created_at=datetime.now(),
            last_activity=datetime.now(),
            session_token=session_token
        )
        
        tunnel.endpoints[endpoint_id] = endpoint
        
        return {
            "endpoint_id": endpoint_id,
            "session_token": session_token,
            "shared_key": base64.b64encode(tunnel.shared_key).decode(),
            "message": "Successfully joined tunnel"
        }

    @app.get("/tunnel/{tunnel_id}/info")
    async def get_tunnel_info(
        tunnel_id: str,
        current_user: str = Depends(get_current_user)
    ) -> TunnelInfo:
        """Get tunnel information"""
        
        if tunnel_id not in active_tunnels:
            raise HTTPException(status_code=404, detail="Tunnel not found")
        
        tunnel = active_tunnels[tunnel_id]
        
        # Check if user has access to this tunnel
        has_access = (
            tunnel.creator_user_id == current_user or
            any(endpoint.user_id == current_user for endpoint in tunnel.endpoints.values())
        )
        
        if not has_access:
            raise HTTPException(status_code=403, detail="Access denied")
        
        return TunnelInfo(
            tunnel_id=tunnel.tunnel_id,
            description=tunnel.description,
            creator_user_id=tunnel.creator_user_id,
            created_at=tunnel.created_at,
            expires_at=tunnel.expires_at,
            endpoint_count=len(tunnel.endpoints),
            is_active=tunnel.is_active
        )

    @app.get("/tunnel/{tunnel_id}/endpoints")
    async def get_tunnel_endpoints(
        tunnel_id: str,
        current_user: str = Depends(get_current_user)
    ) -> dict:
        """Get tunnel endpoints (for connection establishment)"""
        
        if tunnel_id not in active_tunnels:
            raise HTTPException(status_code=404, detail="Tunnel not found")
        
        tunnel = active_tunnels[tunnel_id]
        
        # Check if user has access to this tunnel
        has_access = (
            tunnel.creator_user_id == current_user or
            any(endpoint.user_id == current_user for endpoint in tunnel.endpoints.values())
        )
        
        if not has_access:
            raise HTTPException(status_code=403, detail="Access denied")
        
        endpoints_info = []
        for endpoint in tunnel.endpoints.values():
            endpoints_info.append({
                "endpoint_id": endpoint.endpoint_id,
                "user_id": endpoint.user_id,
                "public_key": endpoint.public_key,
                "is_active": endpoint.is_active,
                "last_activity": endpoint.last_activity.isoformat()
            })
        
        return {
            "tunnel_id": tunnel_id,
            "endpoints": endpoints_info
        }

    @app.websocket("/tunnel/{tunnel_id}/connect/{endpoint_id}")
    async def tunnel_websocket(
        websocket: WebSocket,
        tunnel_id: str,
        endpoint_id: str
    ):
        """WebSocket connection for tunnel communication"""
        
        await websocket.accept()
        active_connections[endpoint_id] = websocket
        
        try:
            # Verify tunnel and endpoint exist
            if tunnel_id not in active_tunnels:
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "message": "Tunnel not found"
                }))
                return
            
            tunnel = active_tunnels[tunnel_id]
            if endpoint_id not in tunnel.endpoints:
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "message": "Endpoint not found"
                }))
                return
            
            endpoint = tunnel.endpoints[endpoint_id]
            
            # Send connection established message
            await websocket.send_text(json.dumps({
                "type": "connected",
                "tunnel_id": tunnel_id,
                "endpoint_id": endpoint_id,
                "message": "Connected to secure tunnel"
            }))
            
            # Handle incoming messages
            while True:
                try:
                    data = await websocket.receive_text()
                    message = json.loads(data)
                    
                    # Update last activity
                    endpoint.last_activity = datetime.now()
                    
                    # Handle different message types
                    if message.get("type") == "message":
                        await handle_tunnel_message(tunnel_id, endpoint_id, message)
                    elif message.get("type") == "file_chunk":
                        await handle_file_chunk(tunnel_id, endpoint_id, message)
                    elif message.get("type") == "ping":
                        await websocket.send_text(json.dumps({
                            "type": "pong",
                            "timestamp": datetime.now().isoformat()
                        }))
                    
                except WebSocketDisconnect:
                    break
                except Exception as e:
                    await websocket.send_text(json.dumps({
                        "type": "error",
                        "message": f"Error processing message: {str(e)}"
                    }))
        
        finally:
            # Clean up connection
            if endpoint_id in active_connections:
                del active_connections[endpoint_id]
            
            # Mark endpoint as inactive
            if tunnel_id in active_tunnels and endpoint_id in tunnel.endpoints:
                tunnel.endpoints[endpoint_id].is_active = False

    @app.post("/tunnel/{tunnel_id}/file/start")
    async def start_file_transfer(
        tunnel_id: str,
        request: FileTransferRequest,
        current_user: str = Depends(get_current_user)
    ) -> dict:
        """Start a new file transfer"""
        
        if tunnel_id not in active_tunnels:
            raise HTTPException(status_code=404, detail="Tunnel not found")
        
        tunnel = active_tunnels[tunnel_id]
        
        # Check if user has access to this tunnel
        has_access = (
            tunnel.creator_user_id == current_user or
            any(endpoint.user_id == current_user for endpoint in tunnel.endpoints.values())
        )
        
        if not has_access:
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Validate file size
        if request.file_size > SECURITY_CONFIG['MAX_FILE_SIZE_MB'] * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large")
        
        # Generate transfer ID
        transfer_id = f"transfer_{secrets.token_urlsafe(16)}"
        
        # Calculate number of chunks
        num_chunks = (request.file_size + SECURITY_CONFIG['CHUNK_SIZE'] - 1) // SECURITY_CONFIG['CHUNK_SIZE']
        
        # Create file transfer record
        file_transfer = FileTransfer(
            transfer_id=transfer_id,
            tunnel_id=tunnel_id,
            sender_id=current_user,
            filename=request.filename,
            file_size=request.file_size,
            file_hash=request.file_hash,
            chunks=[],
            created_at=datetime.now(),
            status='uploading'
        )
        
        file_transfers[transfer_id] = file_transfer
        
        return {
            "transfer_id": transfer_id,
            "num_chunks": num_chunks,
            "chunk_size": SECURITY_CONFIG['CHUNK_SIZE'],
            "message": "File transfer started"
        }

    @app.get("/tunnel/{tunnel_id}/file/{transfer_id}/status")
    async def get_file_transfer_status(
        tunnel_id: str,
        transfer_id: str,
        current_user: str = Depends(get_current_user)
    ) -> dict:
        """Get file transfer status"""
        
        if transfer_id not in file_transfers:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        file_transfer = file_transfers[transfer_id]
        
        # Check if user has access to this transfer
        if file_transfer.tunnel_id != tunnel_id:
            raise HTTPException(status_code=404, detail="Transfer not found in this tunnel")
        
        tunnel = active_tunnels.get(tunnel_id)
        if not tunnel:
            raise HTTPException(status_code=404, detail="Tunnel not found")
        
        has_access = (
            tunnel.creator_user_id == current_user or
            any(endpoint.user_id == current_user for endpoint in tunnel.endpoints.values())
        )
        
        if not has_access:
            raise HTTPException(status_code=403, detail="Access denied")
        
        return {
            "transfer_id": transfer_id,
            "filename": file_transfer.filename,
            "file_size": file_transfer.file_size,
            "file_hash": file_transfer.file_hash,
            "status": file_transfer.status,
            "chunks_received": len(file_transfer.chunks),
            "total_chunks": (file_transfer.file_size + SECURITY_CONFIG['CHUNK_SIZE'] - 1) // SECURITY_CONFIG['CHUNK_SIZE'],
            "created_at": file_transfer.created_at.isoformat()
        }

async def handle_tunnel_message(tunnel_id: str, sender_endpoint_id: str, message: dict):
    """Handle encrypted message routing"""
    
    tunnel = active_tunnels.get(tunnel_id)
    if not tunnel:
        return
    
    # Route message to other endpoints
    for endpoint_id, endpoint in tunnel.endpoints.items():
        if endpoint_id != sender_endpoint_id and endpoint.is_active:
            websocket = active_connections.get(endpoint_id)
            if websocket:
                try:
                    await websocket.send_text(json.dumps({
                        "type": "message",
                        "from": sender_endpoint_id,
                        "encrypted_data": message.get("encrypted_data"),
                        "timestamp": datetime.now().isoformat()
                    }))
                except:
                    # Mark endpoint as inactive if connection fails
                    endpoint.is_active = False

async def handle_file_chunk(tunnel_id: str, sender_endpoint_id: str, message: dict):
    """Handle file chunk routing"""
    
    tunnel = active_tunnels.get(tunnel_id)
    if not tunnel:
        return
    
    # Route file chunk to other endpoints
    for endpoint_id, endpoint in tunnel.endpoints.items():
        if endpoint_id != sender_endpoint_id and endpoint.is_active:
            websocket = active_connections.get(endpoint_id)
            if websocket:
                try:
                    await websocket.send_text(json.dumps({
                        "type": "file_chunk",
                        "from": sender_endpoint_id,
                        "transfer_id": message.get("transfer_id"),
                        "chunk_index": message.get("chunk_index"),
                        "encrypted_chunk": message.get("encrypted_chunk"),
                        "is_final": message.get("is_final", False),
                        "timestamp": datetime.now().isoformat()
                    }))
                except:
                    # Mark endpoint as inactive if connection fails
                    endpoint.is_active = False

# Background cleanup task
async def cleanup_task():
    """Background task to clean up expired tunnels"""
    while True:
        try:
            cleanup_expired_tunnels()
            await asyncio.sleep(SECURITY_CONFIG['CLEANUP_INTERVAL_MINUTES'] * 60)
        except Exception as e:
            print(f"Cleanup task error: {e}")
            await asyncio.sleep(60)
