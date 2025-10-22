import os
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING
from typing import List, Optional
import asyncio
from db_credentials import db_credentials

class MongoDB:
    client: AsyncIOMotorClient = None
    database = None

# Global database instance
db = MongoDB()

async def connect_to_mongo():
    """Create database connection with secure authentication"""
    try:
        # Check if credentials are configured
        if not db_credentials.is_configured():
            print("❌ Database credentials not configured")
            print("💡 Please set up your MongoDB credentials:")
            print("   1. Set environment variables: MONGODB_URL and MONGODB_PASSWORD")
            print("   2. Or edit db_config.json file with your credentials")
            print("⚠️ Application will continue without database connection")
            db.client = None
            db.database = None
            return
        
        # Get connection string with authentication
        connection_string = db_credentials.get_connection_string()
        database_name = db_credentials.database_name
        
        if not connection_string:
            print("❌ Could not construct MongoDB connection string")
            print("⚠️ Application will continue without database connection")
            db.client = None
            db.database = None
            return
        
        # Create connection
        db.client = AsyncIOMotorClient(connection_string)
        db.database = db.client[database_name]
        
        # Test the connection
        await db.client.admin.command('ping')
        print(f"✅ Connected to MongoDB successfully")
        print(f"📊 Using database: {database_name}")
        
        # Create indexes for better performance
        await create_indexes()
        
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        print("💡 Please check your MongoDB credentials and network connection")
        print("⚠️ Application will continue without database connection")
        # Set database to None to indicate no connection
        db.client = None
        db.database = None

async def close_mongo_connection():
    """Close database connection"""
    if db.client:
        db.client.close()
        print("🔌 Disconnected from MongoDB")

async def create_indexes():
    """Create database indexes for better performance"""
    try:
        # Create unique index on employee name and email combination
        await db.database.employees.create_index([
            ("name", ASCENDING),
            ("email", ASCENDING)
        ], unique=True, sparse=True)
        
        # Create index on hasLoan for faster queries
        await db.database.employees.create_index("hasLoan")
        
        # Create index on optedIn for faster queries
        await db.database.employees.create_index("optedIn")
        
        print("📈 Database indexes created successfully")
    except Exception as e:
        print(f"⚠️ Warning: Could not create indexes: {e}")

def get_database():
    """Get database instance"""
    return db.database if db.database is not None else None
