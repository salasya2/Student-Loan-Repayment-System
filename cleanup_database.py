#!/usr/bin/env python3
"""
Database cleanup script - removes all employee data from MongoDB
"""
import asyncio
import sys
import os

# Add backend directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from database import connect_to_mongo, close_mongo_connection, get_database
from db_credentials import db_credentials

async def cleanup_database():
    """Clean up all employee data from the database"""
    print("🧹 Database Cleanup Script")
    print("=" * 40)
    
    # Check if credentials are configured
    if not db_credentials.is_configured():
        print("❌ Database credentials not configured")
        print("💡 Please set up your MongoDB credentials first")
        return False
    
    try:
        # Connect to database
        print("1. Connecting to MongoDB...")
        await connect_to_mongo()
        
        db = get_database()
        if db is None:
            print("❌ Failed to connect to database")
            return False
        
        print("✅ Connected to MongoDB successfully")
        
        # Get current employee count
        print("\n2. Checking current data...")
        employee_count = await db.employees.count_documents({})
        print(f"   Current employees in database: {employee_count}")
        
        if employee_count == 0:
            print("✅ Database is already empty - nothing to clean up")
            return True
        
        # Show some sample data before deletion
        print("\n3. Sample data to be deleted:")
        sample_employees = await db.employees.find().limit(3).to_list(3)
        for i, emp in enumerate(sample_employees, 1):
            print(f"   {i}. {emp.get('name', 'N/A')} - Loan: ${emp.get('loanAmount', 0):,.2f}")
        
        # Confirm deletion
        print(f"\n⚠️  WARNING: This will delete ALL {employee_count} employees from the database!")
        confirm = input("Are you sure you want to proceed? (yes/no): ").lower().strip()
        
        if confirm not in ['yes', 'y']:
            print("❌ Cleanup cancelled by user")
            return False
        
        # Delete all employees
        print("\n4. Deleting all employee data...")
        result = await db.employees.delete_many({})
        deleted_count = result.deleted_count
        
        print(f"✅ Successfully deleted {deleted_count} employees")
        
        # Verify cleanup
        print("\n5. Verifying cleanup...")
        remaining_count = await db.employees.count_documents({})
        if remaining_count == 0:
            print("✅ Database cleanup completed successfully")
            print("📊 Database is now empty and ready for new data")
        else:
            print(f"⚠️  Warning: {remaining_count} employees still remain in database")
        
        return True
        
    except Exception as e:
        print(f"❌ Error during cleanup: {e}")
        return False
    
    finally:
        # Close database connection
        await close_mongo_connection()
        print("\n🔌 Database connection closed")

def main():
    """Main function"""
    print("This script will permanently delete ALL employee data from the database.")
    print("Make sure you have a backup if needed.\n")
    
    # Run the cleanup
    success = asyncio.run(cleanup_database())
    
    if success:
        print("\n🎉 Database cleanup completed successfully!")
    else:
        print("\n❌ Database cleanup failed!")
        sys.exit(1)

if __name__ == "__main__":
    main()
