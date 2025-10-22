"""
Secure database credentials management
"""
import os
from typing import Optional

class DatabaseCredentials:
    """Secure database credentials management"""
    
    def __init__(self):
        self._url: Optional[str] = None
        self._password: Optional[str] = None
        self._database_name: Optional[str] = None
        self._load_credentials()
    
    def _load_credentials(self):
        """Load credentials from environment variables or config file"""
        # Try environment variables first (most secure for production)
        self._url = os.getenv("MONGODB_URL")
        self._password = os.getenv("MONGODB_PASSWORD")
        self._database_name = os.getenv("MONGODB_DATABASE", "employee_loan_db")
        
        # If not in environment, try to load from config file
        if not self._url or not self._password:
            self._load_from_config_file()
    
    def _load_from_config_file(self):
        """Load credentials from config file (for development)"""
        config_file = "./db_config.json"
        
        if os.path.exists(config_file):
            try:
                import json
                with open(config_file, 'r') as f:
                    config = json.load(f)
                
                self._url = config.get("mongodb_url") or self._url
                self._password = config.get("mongodb_password") or self._password
                self._database_name = config.get("mongodb_database", self._database_name)
                
                print("✅ Loaded database credentials from config file")
            except Exception as e:
                print(f"⚠️ Could not load config file: {e}")
        else:
            # Create a template config file
            self._create_config_template()
    
    def _create_config_template(self):
        """Create a template config file for the user to fill in"""
        config_template = {
            "mongodb_url": "mongodb+srv://username:password@cluster.mongodb.net/",
            "mongodb_password": "your_password_here",
            "mongodb_database": "employee_loan_db",
            "note": "Replace the values above with your actual MongoDB credentials"
        }
        
        try:
            import json
            with open("db_config.json", 'w') as f:
                json.dump(config_template, f, indent=2)
            
            print("📝 Created db_config.json template file")
            print("💡 Please edit db_config.json with your actual MongoDB credentials")
        except Exception as e:
            print(f"⚠️ Could not create config template: {e}")
    
    @property
    def url(self) -> Optional[str]:
        """Get MongoDB URL"""
        return self._url
    
    @property
    def password(self) -> Optional[str]:
        """Get MongoDB password"""
        return self._password
    
    @property
    def database_name(self) -> str:
        """Get database name"""
        return self._database_name or "employee_loan_db"
    
    def get_connection_string(self) -> Optional[str]:
        """Get complete MongoDB connection string with authentication"""
        if not self._url or not self._password:
            return None
        
        # Replace <db_password> placeholder with actual password
        if "<db_password>" in self._url:
            connection_string = self._url.replace("<db_password>", self._password)
        else:
            # If URL doesn't have placeholder, construct it properly
            if "://" in self._url:
                # Extract username from URL if present
                if "@" in self._url:
                    # URL already has credentials
                    connection_string = self._url
                else:
                    # Add credentials to URL
                    base_url = self._url.replace("mongodb://", "").replace("mongodb+srv://", "")
                    connection_string = f"mongodb+srv://username:{self._password}@{base_url}"
            else:
                connection_string = f"mongodb+srv://username:{self._password}@{self._url}"
        
        return connection_string
    
    def is_configured(self) -> bool:
        """Check if credentials are properly configured"""
        return bool(self._url and self._password)
    
    def get_connection_info(self) -> dict:
        """Get connection information (without sensitive data)"""
        return {
            "url_configured": bool(self._url),
            "password_configured": bool(self._password),
            "database_name": self._database_name,
            "is_ready": self.is_configured()
        }

# Global credentials instance
db_credentials = DatabaseCredentials()
