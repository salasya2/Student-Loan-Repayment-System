from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import csv
import io
import pandas as pd
import sys
import os
import json
import re
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from DataPipeline import DataPipeline, LLM
from database import connect_to_mongo, close_mongo_connection, get_database
from models import Employee, OptInRequest, ChatMessage, ChatRequest, InsightsRequest
from employee_service import EmployeeService
from tunnel_simple import create_simple_tunnel_endpoints, simple_cleanup_task


# Models are now imported from models.py

def _clean_markdown_response(text):
    """Clean up markdown response to make it more readable"""
    if not text:
        return text
    
    # Remove excessive headers (keep only one level)
    text = text.replace('##', '#')
    text = text.replace('###', '#')
    
    # Remove excessive bold formatting
    text = text.replace('****', '**')
    text = text.replace('***', '**')
    
    # Clean up multiple line breaks
    text = text.replace('\n\n\n', '\n\n')
    
    # Remove standalone # characters
    text = text.replace('\n#\n', '\n')
    
    return text.strip()

def parse_ai_response(response_text):
    """
    Parse AI response text into a clean list of items.
    Handles various formats: numbered lists, bullet points, plain text.
    """
    if not response_text:
        return []
    
    # Clean the response first
    cleaned_text = _clean_markdown_response(response_text)
    
    # Split by lines and filter out empty lines
    lines = [line.strip() for line in cleaned_text.split('\n') if line.strip()]
    
    if not lines:
        return []
    
    parsed_items = []
    
    for line in lines:
        # Skip headers and section titles
        if line.lower().startswith(('insights:', 'recommendations:', 'key findings:', 'summary:')):
            continue
            
        # Handle numbered lists (1., 2., 3., etc.)
        numbered_match = re.match(r'^\d+\.\s*(.+)$', line)
        if numbered_match:
            parsed_items.append(numbered_match.group(1).strip())
            continue
            
        # Handle bullet points (-, *, •)
        bullet_match = re.match(r'^[-*•]\s*(.+)$', line)
        if bullet_match:
            parsed_items.append(bullet_match.group(1).strip())
            continue
            
        # Handle lines that start with numbers but not numbered lists
        if re.match(r'^\d+\s', line):
            # Extract text after the number
            text_after_number = re.sub(r'^\d+\s+', '', line)
            if text_after_number:
                parsed_items.append(text_after_number.strip())
            continue
            
        # Handle plain text lines (but skip very short lines that might be headers)
        if len(line) > 10 and not line.isupper():
            parsed_items.append(line)
    
    # Remove duplicates while preserving order
    seen = set()
    unique_items = []
    for item in parsed_items:
        if item not in seen and len(item) > 5:  # Filter out very short items
            seen.add(item)
            unique_items.append(item)
    
    # Limit to 5 items maximum
    return unique_items[:5]


app = FastAPI(title="Hackathon Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # dev: allow all
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
# Add tunnel endpoints
create_simple_tunnel_endpoints(app)
# Initialize employee service
employee_service = EmployeeService()

@app.on_event("startup")
async def startup_event():
    """Initialize database connection on startup"""
    try:
        await connect_to_mongo()
        print("🚀 Application startup complete")
    except Exception as e:
        print(f"❌ Failed to start application: {e}")
        # Continue without database for development
        print("⚠️ Running without database connection")

@app.on_event("shutdown")
async def shutdown_event():
    """Close database connection on shutdown"""
    await close_mongo_connection()
    print("🛑 Application shutdown complete")

# Initialize LLM (with error handling for missing credentials)
llm = None
try:
    # Try to load credentials if they exist
    if os.path.exists('credentials.json'):
        creds = json.load(open('credentials.json'))
        proxy = "https://api-llm.ctl-gait.clientlabsaft.com"
        llm = LLM(proxy, creds)
        print("LLM initialized successfully")
    else:
        print("No credentials.json found, LLM functionality disabled")
except Exception as e:
    print(f"Failed to initialize LLM: {e}")
    llm = None


@app.get("/")
def root():
    return {"service": "hackathon-backend", "status": "ok"}


@app.get("/health")
async def health():
    try:
        # Check database connection
        db = get_database()
        if db is not None:
            await db.command("ping")
            db_status = "connected"
            employee_count = await db.employees.count_documents({})
        else:
            db_status = "disconnected"
            employee_count = 0
    except Exception as e:
        db_status = f"error: {str(e)}"
        employee_count = 0
    
    # Get credential status
    from db_credentials import db_credentials
    credential_info = db_credentials.get_connection_info()
    
    return {
        "ok": True, 
        "service": "hackathon-backend",
        "version": "1.0.0",
        "database_status": db_status,
        "employees_loaded": employee_count,
        "llm_available": llm is not None,
        "credentials_configured": credential_info["is_ready"]
    }


@app.post("/debug/csv")
async def debug_csv(file: UploadFile = File(...)):
    """Debug endpoint to inspect CSV processing"""
    content = await file.read()
    try:
        text = content.decode("utf-8")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file encoding; expected utf-8")

    df = pd.read_csv(io.StringIO(text))
    
    return {
        "original_columns": df.columns.tolist(),
        "original_shape": df.shape,
        "sample_data": df.head(3).to_dict('records'),
        "llm_available": llm is not None
    }


@app.get("/employees", response_model=List[Employee])
async def list_employees():
    """Get all employees from database"""
    try:
        employees = await employee_service.get_all_employees()
        return employees
    except Exception as e:
        print(f"Error getting employees: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve employees")


@app.get("/debug/employees")
async def debug_employees():
    """Debug endpoint to inspect employee data structure"""
    try:
        employees = await employee_service.get_all_employees()
        if not employees:
            return {"message": "No employees in database", "count": 0}
        
        sample_employee = employees[0] if employees else None
        return {
            "count": len(employees),
            "sample_employee": sample_employee.dict() if sample_employee else None,
            "all_employees": [emp.dict() for emp in employees[:3]]  # First 3 employees
        }
    except Exception as e:
        print(f"Error in debug_employees: {e}")
        return {"message": f"Error: {str(e)}", "count": 0}


@app.post("/employees/upload", response_model=List[Employee])
async def upload_employees(file: UploadFile = File(...)):
    """Upload CSV file and process employees with duplicate handling (latest wins)"""
    try:
        content = await file.read()
        try:
            text = content.decode("utf-8")
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid file encoding; expected utf-8")

        # Convert CSV to DataFrame
        df = pd.read_csv(io.StringIO(text))
        
        # Use DataPipeline with LLM to process the data
        pipeline = DataPipeline(df)
        try:
            processed_df = pipeline.process_uploaded_data(df, llm)
            print(f"Processed DataFrame columns: {processed_df.columns.tolist()}")
            print(f"Processed DataFrame shape: {processed_df.shape}")
            print(f"Processed DataFrame head:")
            print(processed_df.head())
        except Exception as e:
            print(f"DataPipeline processing failed: {e}")
            # Fallback to manual mapping
            processed_df = pipeline._manual_column_mapping(df)
        
        # Process CSV data using the service layer (handles duplicates)
        employees = await employee_service.process_csv_data(processed_df)
        
        print(f"✅ Successfully processed {len(employees)} employees from CSV")
        return employees
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error uploading employees: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process CSV: {str(e)}")


@app.get("/employees/{employee_id}", response_model=Employee)
async def get_employee(employee_id: str):
    """Get employee by ID"""
    try:
        employee = await employee_service.get_employee_by_id(employee_id)
        if employee:
            return employee
        raise HTTPException(status_code=404, detail="Employee not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting employee {employee_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve employee")


@app.get("/employees/by-email/{email}", response_model=Employee)
async def get_employee_by_email(email: str):
    """Get employee by email address"""
    try:
        employee = await employee_service.get_employee_by_email(email)
        if employee:
            return employee
        raise HTTPException(status_code=404, detail="Employee not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting employee by email {email}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve employee")


@app.post("/employees/{employee_id}/opt-in", response_model=Employee)
async def opt_in(employee_id: str, req: OptInRequest):
    
    try:
        
        employee = await employee_service.get_employee_by_id(employee_id)
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        # Keep the original years to payoff - don't recalculate
        years_to_payoff = employee.yearsToPayoff or 0
        
        update_data = {
            "optedIn": True,
            "annualContribution": float(req.annualContribution),
            "employerMatch": float(req.employerMatch),
            "yearsToPayoff": years_to_payoff,
        }
        
        updated_employee = await employee_service.update_employee(employee_id, update_data)
        if updated_employee:
            return updated_employee
        raise HTTPException(status_code=404, detail="Employee not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating employee {employee_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update employee")


@app.post("/employees/by-email/{email}/opt-in", response_model=Employee)
async def opt_in_by_email(email: str, req: OptInRequest):
    """Update employee opt-in status using email address"""
    try:
        print(f"🔍 Looking for employee with email: {email}")
        
        # Get the employee by email
        employee = await employee_service.get_employee_by_email(email)
        if not employee:
            print(f"❌ Employee not found with email: {email}")
            raise HTTPException(status_code=404, detail=f"Employee not found with email: {email}")
        
        print(f"✅ Found employee: {employee.name} (ID: {employee.id})")
        
        # Keep the original years to payoff - don't recalculate
        years_to_payoff = employee.yearsToPayoff or 0
        
        update_data = {
            "optedIn": True,
            "annualContribution": float(req.annualContribution),
            "employerMatch": float(req.employerMatch),
            "yearsToPayoff": years_to_payoff,
        }
        
        print(f"📝 Updating employee with data: {update_data}")
        
        # Update using the employee ID we found
        updated_employee = await employee_service.update_employee(str(employee.id), update_data)
        if updated_employee:
            print(f"✅ Successfully updated employee: {updated_employee.name}")
            return updated_employee
        else:
            print(f"❌ Failed to update employee in database")
            raise HTTPException(status_code=500, detail="Failed to update employee in database")
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error updating employee by email {email}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to update employee: {str(e)}")


@app.post("/insights")
async def get_insights(req: InsightsRequest):
    """Generate AI-powered insights from employee data"""
    try:
        employees = req.employees
        
        # Calculate basic statistics
        total_employees = len(employees)
        with_loans = len([e for e in employees if e.hasLoan])
        opted_in = len([e for e in employees if e.optedIn])
        participation_rate = round((opted_in / with_loans * 100) if with_loans > 0 else 0, 1)
        
        total_loan_amount = sum(e.loanAmount or 0 for e in employees)
        total_employer_match = sum(e.employerMatch or 0 for e in employees)
        total_annual_contribution = sum(e.annualContribution or 0 for e in employees)
        
        # Calculate average values
        avg_salary = sum(e.salary or 0 for e in employees) / total_employees if total_employees > 0 else 0
        avg_loan_amount = total_loan_amount / with_loans if with_loans > 0 else 0
        avg_contribution = total_annual_contribution / opted_in if opted_in > 0 else 0
        
        # Generate insights using LLM if available
        insights = []
        recommendations = []
        
        if llm is not None:
            try:
                # Prepare data summary for LLM
                data_summary = f"""
                Employee Data Summary:
                - Total employees: {total_employees}
                - Employees with loans: {with_loans}
                - Opted into program: {opted_in}
                - Participation rate: {participation_rate}%
                - Total loan amount: ${total_loan_amount:,.0f}
                - Total employer match: ${total_employer_match:,.0f}
                - Average salary: ${avg_salary:,.0f}
                - Average loan amount: ${avg_loan_amount:,.0f}
                - Average contribution: ${avg_contribution:,.0f}
                """
                
                # Generate insights
                insight_prompt = f"""
                Based on this employee loan assistance program data, provide 3-5 key insights about the program's performance and employee engagement:
                
                {data_summary}
                
                Focus on:
                1. Program participation trends
                2. Financial impact analysis
                3. Employee engagement patterns
                4. Potential areas for improvement
                
                Format your response as a numbered list (1., 2., 3., etc.) with each insight on a new line.
                Provide concise, actionable insights.
                """
                
                sys_prompt = "You are a business analyst specializing in employee benefits programs. Provide clear, actionable insights and recommendations based on data analysis. Always format your response as a numbered list."
                insight_response = llm.invoke(sys_prompt, insight_prompt)
                print(f"Raw insight response: {insight_response}")
                insights = parse_ai_response(insight_response)
                print(f"Parsed insights: {insights}")
                
                # Generate recommendations
                recommendation_prompt = f"""
                Based on this employee loan assistance program data, provide 3-5 specific recommendations for improving the program:
                
                {data_summary}
                
                Focus on:
                1. Increasing participation rates
                2. Optimizing employer matching
                3. Employee engagement strategies
                4. Program communication improvements
                
                Format your response as a numbered list (1., 2., 3., etc.) with each recommendation on a new line.
                Provide specific, actionable recommendations.
                """
                
                recommendation_response = llm.invoke(sys_prompt, recommendation_prompt)
                print(f"Raw recommendation response: {recommendation_response}")
                recommendations = parse_ai_response(recommendation_response)
                print(f"Parsed recommendations: {recommendations}")
                
            except Exception as e:
                print(f"LLM insights generation failed: {e}")
                # Fallback insights
                insights = [
                    f"Participation rate is {participation_rate}% among employees with loans",
                    f"Total employer investment: ${total_employer_match:,.0f} annually",
                    f"Average employee contribution: ${avg_contribution:,.0f} per year",
                    f"Program covers {with_loans} employees with total debt of ${total_loan_amount:,.0f}"
                ]
                recommendations = [
                    "Consider targeted communication to increase participation",
                    "Review contribution limits to optimize employer matching",
                    "Implement employee education programs about loan benefits",
                    "Track engagement metrics to identify improvement opportunities"
                ]
        else:
            # Fallback insights without LLM
            insights = [
                f"Participation rate is {participation_rate}% among employees with loans",
                f"Total employer investment: ${total_employer_match:,.0f} annually",
                f"Average employee contribution: ${avg_contribution:,.0f} per year",
                f"Program covers {with_loans} employees with total debt of ${total_loan_amount:,.0f}"
            ]
            recommendations = [
                "Consider targeted communication to increase participation",
                "Review contribution limits to optimize employer matching",
                "Implement employee education programs about loan benefits",
                "Track engagement metrics to identify improvement opportunities"
            ]
        
        return {
            "totalEmployees": total_employees,
            "withLoans": with_loans,
            "optedIn": opted_in,
            "participationRate": participation_rate,
            "totalLoanAmount": total_loan_amount,
            "totalEmployerMatch": total_employer_match,
            "totalAnnualContribution": total_annual_contribution,
            "avgSalary": avg_salary,
            "avgLoanAmount": avg_loan_amount,
            "avgContribution": avg_contribution,
            "insights": insights[:5],  # Limit to 5 insights
            "recommendations": recommendations[:5]  # Limit to 5 recommendations
        }
        
    except Exception as e:
        print(f"Error generating insights: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")


@app.post("/chat")
async def chat(req: ChatRequest):
    """Handle chat requests with LLM integration"""
    try:
        # Extract the last user message
        last_user_message = None
        if req.messages:
            for msg in reversed(req.messages):
                if msg.role == "user":
                    last_user_message = msg.text
                    break
        
        if not last_user_message:
            last_user_message = "Hello"
        
        # Initialize chatbot if not already done
        if not hasattr(chat, '_bot_initialized'):
            try:
                # Try to load credentials if they exist
                if os.path.exists('credentials.json'):
                    creds = json.load(open('credentials.json'))
                    username = creds.get("cognito_username")
                    password = creds.get("cognito_password") 
                    bearer_token = creds.get("bearer_token")
                    
                    if username and password and bearer_token:
                        from complete_auto_refresh_auth import create_client
                        from chat import ChatBot
                        from mask import PIIMasker
                        
                        # Authenticate
                        client = create_client(
                            username=username,
                            password=password,
                            bearer_token=bearer_token
                        )
                        cognito_jwt_token = client.cognito_auth.get_access_key()
                        
                        # Initialize chatbot
                        litellm_proxy_endpoint = os.environ.get(
                            "litellm_proxy_endpoint",
                            "https://api-llm.ctl-gait.clientlabsaft.com"
                        )
                        
                        chat._bot = ChatBot(
                            bearer_token=bearer_token,
                            cognito_jwt_token=cognito_jwt_token,
                            llm_endpoint=litellm_proxy_endpoint
                        )
                        chat._pii_masker = PIIMasker()
                        chat._bot_initialized = True
                        print("✅ Chatbot initialized successfully")
                    else:
                        print("⚠️ Missing credentials for chatbot")
                        chat._bot_initialized = False
                else:
                    print("⚠️ No credentials.json found")
                    chat._bot_initialized = False
            except Exception as e:
                print(f"❌ Failed to initialize chatbot: {e}")
                chat._bot_initialized = False
        
        # Use LLM if available, otherwise fallback to simple response
        if hasattr(chat, '_bot_initialized') and chat._bot_initialized and hasattr(chat, '_bot'):
            try:
                # Mask PII in the message
                masked_message = chat._pii_masker.mask_pii(last_user_message)
                print(f"Original message: {last_user_message}")
                print(f"Masked message: {masked_message}")
                
                # Get response from LLM
                response = chat._bot.ask(masked_message)
                
                # Clean up the response to remove excessive markdown formatting
                cleaned_response = _clean_markdown_response(response)
                
                return {
                    "response": cleaned_response,
                    "message": last_user_message
                }
            except Exception as e:
                print(f"❌ LLM error: {e}")
                # Fallback to simple response
                pass
        
        # Fallback response
        total = (req.annualContribution or 0) + (req.employerMatch or 0)
        loan_amount = req.loanAmount or 0
        
        if loan_amount > 0:
            return {
                "response": (
                    f"With your current annual payment of ${int(total):,}, you're on track to finish paying off your ${int(loan_amount):,} loan in ~{int(loan_amount/total)} years. "
                    "Increasing your own contribution boosts the employer match (capped at $5,000) and shortens payoff even more."
                ),
                "message": last_user_message
            }
        else:
            return {
                "response": (
                    f"Great! You're contributing ${int(total):,} annually to your savings. "
                    "With employer matching, you're building a strong financial foundation for your future."
                ),
                "message": last_user_message
            }
            
    except Exception as e:
        print(f"❌ Chat error: {e}")
        return {
            "response": "I'm here to help with your financial questions. Please try again.",
            "message": last_user_message or "Hello"
        }


