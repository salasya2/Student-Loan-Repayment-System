#!/usr/bin/env python3
"""
Database credentials setup script
"""
import os
import json
import getpass
from db_credentials import db_credentials

def setup_credentials():
    """Interactive setup for database credentials"""
    print("🔐 MongoDB Database Credentials Setup")
    print("=" * 50)
    
    # Check if already configured
    if db_credentials.is_configured():
        print("✅ Database credentials are already configured!")
        info = db_credentials.get_connection_info()
        print(f"   URL configured: {info['url_configured']}")
        print(f"   Password configured: {info['password_configured']}")
        print(f"   Database: {info['database_name']}")
        
        choice = input("\nDo you want to reconfigure? (y/N): ").lower()
        if choice != 'y':
            return
    
    print("\n📝 Please provide your MongoDB credentials:")
    print("   (You can get these from MongoDB Atlas or your MongoDB setup)")
    
    # Get URL
    print("\n1. MongoDB Connection URL:")
    print("   Example: mongodb+srv://username:password@cluster.mongodb.net/")
    print("   Or: mongodb://username:password@localhost:27017/")
    
    url = input("   Enter your MongoDB URL: ").strip()
    
    if not url:
        print("❌ URL is required")
        return
    
    # Get password
    print("\n2. MongoDB Password:")
    password = getpass.getpass("   Enter your MongoDB password: ").strip()
    
    if not password:
        print("❌ Password is required")
        return
    
    # Get database name
    print("\n3. Database Name:")
    database_name = input("   Enter database name (default: employee_loan_db): ").strip()
    if not database_name:
        database_name = "employee_loan_db"
    
    # Save to config file
    config = {
        "mongodb_url": url,
        "mongodb_password": password,
        "mongodb_database": database_name
    }
    
    try:
        with open("db_config.json", "w") as f:
            json.dump(config, f, indent=2)
        
        print("\n✅ Credentials saved to db_config.json")
        print("🔒 Make sure to add db_config.json to your .gitignore file!")
        
        # Test the credentials
        print("\n🧪 Testing connection...")
        test_connection(url, password, database_name)
        
    except Exception as e:
        print(f"❌ Error saving credentials: {e}")

def test_connection(url: str, password: str, database_name: str):
    """Test the database connection"""
    try:
        import asyncio
        from motor.motor_asyncio import AsyncIOMotorClient
        
        # Replace password placeholder if present
        if "<db_password>" in url:
            connection_string = url.replace("<db_password>", password)
        else:
            connection_string = url
        
        async def test():
            client = AsyncIOMotorClient(connection_string)
            try:
                await client.admin.command('ping')
                print("✅ Connection successful!")
                return True
            except Exception as e:
                print(f"❌ Connection failed: {e}")
                return False
            finally:
                client.close()
        
        result = asyncio.run(test())
        return result
        
    except ImportError:
        print("⚠️ Cannot test connection - motor not installed")
        return False
    except Exception as e:
        print(f"❌ Error testing connection: {e}")
        return False

def setup_environment_variables():
    """Show how to set up environment variables"""
    print("\n🌍 Alternative: Environment Variables Setup")
    print("=" * 50)
    print("For production deployment, set these environment variables:")
    print()
    print("Windows (PowerShell):")
    print('$env:MONGODB_URL="mongodb+srv://username:password@cluster.mongodb.net/"')
    print('$env:MONGODB_PASSWORD="your_password"')
    print('$env:MONGODB_DATABASE="employee_loan_db"')
    print()
    print("Linux/Mac (Bash):")
    print('export MONGODB_URL="mongodb+srv://username:password@cluster.mongodb.net/"')
    print('export MONGODB_PASSWORD="your_password"')
    print('export MONGODB_DATABASE="employee_loan_db"')
    print()
    print("Docker:")
    print('docker run -e MONGODB_URL="..." -e MONGODB_PASSWORD="..." your-app')

def main():
    """Main setup function"""
    print("Choose setup method:")
    print("1. Interactive setup (recommended for development)")
    print("2. Show environment variables setup (for production)")
    print("3. Exit")
    
    choice = input("\nEnter your choice (1-3): ").strip()
    
    if choice == "1":
        setup_credentials()
    elif choice == "2":
        setup_environment_variables()
    elif choice == "3":
        print("👋 Goodbye!")
    else:
        print("❌ Invalid choice")

if __name__ == "__main__":
    main()
