from typing import List, Optional
from datetime import datetime
from database import get_database
from models import Employee
import pandas as pd

class EmployeeService:
    def __init__(self):
        # Don't initialize database connection here - it will be done dynamically
        pass
    
    def _get_collection(self):
        """Get the employees collection dynamically"""
        db = get_database()
        return db.employees if db is not None else None

    async def get_all_employees(self) -> List[Employee]:
        """Get all employees from database"""
        collection = self._get_collection()
        if collection is None:
            print("⚠️ Database not available, returning empty list")
            return []
        
        try:
            cursor = collection.find()
            employees = []
            async for doc in cursor:
                employees.append(Employee(**doc))
            return employees
        except Exception as e:
            print(f"Error getting employees: {e}")
            return []

    async def get_employee_by_id(self, employee_id: str) -> Optional[Employee]:
        """Get employee by ID"""
        collection = self._get_collection()
        if collection is None:
            print("⚠️ Database not available")
            return None
            
        try:
            from bson import ObjectId
            doc = await collection.find_one({"_id": ObjectId(employee_id)})
            if doc:
                return Employee(**doc)
            return None
        except Exception as e:
            print(f"Error getting employee {employee_id}: {e}")
            return None

    async def get_employee_by_email(self, email: str) -> Optional[Employee]:
        """Get employee by email address"""
        collection = self._get_collection()
        if collection is None:
            print("⚠️ Database not available")
            return None
            
        try:
            doc = await collection.find_one({"email": email})
            if doc:
                return Employee(**doc)
            return None
        except Exception as e:
            print(f"Error getting employee by email {email}: {e}")
            return None

    async def create_employee(self, employee: Employee) -> Employee:
        """Create a new employee"""
        collection = self._get_collection()
        if collection is None:
            raise Exception("Database not available")
            
        try:
            employee_dict = employee.dict(by_alias=True, exclude={"id"})
            employee_dict["createdAt"] = datetime.utcnow()
            employee_dict["updatedAt"] = datetime.utcnow()
            
            result = await collection.insert_one(employee_dict)
            employee.id = result.inserted_id
            return employee
        except Exception as e:
            print(f"Error creating employee: {e}")
            raise e

    async def update_employee(self, employee_id: str, update_data: dict) -> Optional[Employee]:
        """Update an employee"""
        collection = self._get_collection()
        if collection is None:
            return None
            
        try:
            from bson import ObjectId
            update_data["updatedAt"] = datetime.utcnow()
            
            result = await collection.update_one(
                {"_id": ObjectId(employee_id)},
                {"$set": update_data}
            )
            
            if result.modified_count > 0:
                return await self.get_employee_by_id(employee_id)
            return None
        except Exception as e:
            print(f"Error updating employee {employee_id}: {e}")
            return None

    async def delete_employee(self, employee_id: str) -> bool:
        """Delete an employee"""
        collection = self._get_collection()
        if collection is None:
            return False
            
        try:
            from bson import ObjectId
            result = await collection.delete_one({"_id": ObjectId(employee_id)})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting employee {employee_id}: {e}")
            return False

    async def upsert_employee_by_name_email(self, employee: Employee) -> Employee:
        """Upsert employee by name and email (for duplicate handling)"""
        collection = self._get_collection()
        if collection is None:
            raise Exception("Database not available")
            
        try:
            # Create filter for name and email
            filter_dict = {
                "name": employee.name,
                "email": employee.email
            }
            
            # Prepare employee data for upsert
            employee_dict = employee.dict(by_alias=True, exclude={"id"})
            employee_dict["updatedAt"] = datetime.utcnow()
            
            # Use replace_one with upsert to handle duplicates properly
            result = await collection.replace_one(
                filter_dict,
                employee_dict,
                upsert=True
            )
            
            # Get the employee (either updated or newly created)
            if result.upserted_id:
                employee.id = result.upserted_id
            else:
                # Find the updated employee
                doc = await collection.find_one(filter_dict)
                if doc:
                    employee.id = doc["_id"]
            
            return employee
        except Exception as e:
            print(f"Error upserting employee: {e}")
            raise e

    async def process_csv_data(self, df: pd.DataFrame) -> List[Employee]:
        """Process CSV data and handle duplicates (latest wins)"""
        collection = self._get_collection()
        if collection is None:
            print("⚠️ Database not available, cannot process CSV data")
            return []
            
        try:
            employees = []
            
            # Helper functions for data processing
            def safe_float(v, default=None):
                if pd.isna(v) or v is None:
                    return default
                try:
                    if isinstance(v, str):
                        v = v.replace("_", "").strip()
                        if v.lower() in ["nan", "none", ""]:
                            return default
                    return float(v)
                except (ValueError, TypeError):
                    return default
            
            def safe_str(v, default=None):
                if pd.isna(v) or v is None:
                    return default
                return str(v)
            
            def safe_bool(v, default=None):
                if pd.isna(v) or v is None:
                    return default
                return str(v).strip().lower() in ["true", "1", "yes", "y"]
            
            def has_loan_amount(loan_amount):
                """Check if the loan amount indicates the person has a loan"""
                if pd.isna(loan_amount) or loan_amount is None:
                    return False
                try:
                    if isinstance(loan_amount, str):
                        loan_amount = loan_amount.replace("_", "").strip()
                        if loan_amount.lower() in ["nan", "none", ""]:
                            return False
                    amount = float(loan_amount)
                    return amount > 0
                except (ValueError, TypeError):
                    return False
            
            # Process each row
            for idx, row in df.iterrows():
                try:
                    # Get the raw loan amount from the processed data
                    raw_loan_amount = row.get("Loan Amount")
                    
                    # Determine if person has a loan based on loan amount
                    has_loan = has_loan_amount(raw_loan_amount)
                    
                    # Get the actual loan amount (0 if no loan)
                    loan_amount = safe_float(raw_loan_amount, 0) if has_loan else 0
                    
                    # Create employee object
                    employee_data = {
                        "name": safe_str(row.get("Employee Name")),
                        "email": safe_str(row.get("email")),
                        "salary": safe_float(row.get("Salary")),
                        "hasLoan": has_loan,
                        "loanAmount": loan_amount,
                        "optedIn": safe_bool(row.get("optedIn"), False),
                        "annualContribution": safe_float(row.get("annualContribution"), 0),
                        "employerMatch": safe_float(row.get("employerMatch"), 0),
                        "yearsToPayoff": safe_float(row.get("yearsToPayoff"), 0),
                    }
                    
                    # Skip employees with no name (email is optional)
                    if not employee_data["name"]:
                        print(f"⚠️ Skipping employee {idx + 1}: Missing name")
                        continue
                    
                    # If no email, set a placeholder to avoid duplicate key errors
                    if not employee_data["email"]:
                        employee_data["email"] = f"no-email-{idx + 1}@placeholder.com"
                        print(f"⚠️ Employee {idx + 1} has no email, using placeholder")
                    
                    employee = Employee(**employee_data)
                    
                    # Upsert employee (handles duplicates with latest wins)
                    upserted_employee = await self.upsert_employee_by_name_email(employee)
                    employees.append(upserted_employee)
                    
                except Exception as e:
                    print(f"❌ Error processing row {idx + 1}: {e}")
                    import traceback
                    traceback.print_exc()
                    continue
            
            return employees
            
        except Exception as e:
            print(f"Error processing CSV data: {e}")
            raise e

    async def get_employee_stats(self) -> dict:
        """Get employee statistics"""
        collection = self._get_collection()
        if collection is None:
            return {
                "totalEmployees": 0,
                "withLoans": 0,
                "optedIn": 0,
                "totalMatch": 0,
                "totalLoan": 0,
                "totalYearsToPayoff": 0
            }
            
        try:
            total_employees = await collection.count_documents({})
            with_loans = await collection.count_documents({"hasLoan": True})
            opted_in = await collection.count_documents({"optedIn": True})
            
            # Get total match, loan amounts, and years to payoff
            pipeline = [
                {
                    "$group": {
                        "_id": None,
                        "totalMatch": {"$sum": "$employerMatch"},
                        "totalLoan": {"$sum": "$loanAmount"},
                        "totalYearsToPayoff": {"$sum": "$yearsToPayoff"}
                    }
                }
            ]
            
            result = await collection.aggregate(pipeline).to_list(1)
            stats = result[0] if result else {"totalMatch": 0, "totalLoan": 0, "totalYearsToPayoff": 0}
            
            return {
                "totalEmployees": total_employees,
                "withLoans": with_loans,
                "optedIn": opted_in,
                "totalMatch": stats.get("totalMatch", 0),
                "totalLoan": stats.get("totalLoan", 0),
                "totalYearsToPayoff": stats.get("totalYearsToPayoff", 0)
            }
        except Exception as e:
            print(f"Error getting employee stats: {e}")
            return {
                "totalEmployees": 0,
                "withLoans": 0,
                "optedIn": 0,
                "totalMatch": 0,
                "totalLoan": 0,
                "totalYearsToPayoff": 0
            }
