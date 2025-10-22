import pandas as pd
import numpy as np
import openai
import boto3
import os
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
import os
import json
from pprint import pprint
import re
from complete_auto_refresh_auth import create_client, AutoRefreshCognitoAuth

class LLM:
    def __init__(self, proxy, creds, temperature = 0, max_tokens = 4096):
        self.litellm_proxy_endpoint = proxy
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.username=creds['cognito_username']
        self.password=creds['cognito_password']
        self.bearer_token = creds['bearer_token']
        
        self.client = create_client(
            username=self.username,
            password=self.password, 
            bearer_token=self.bearer_token
        )   
        self.cognito_jwt_token = self.client.cognito_auth.get_access_key()

    def invoke(self, sys_prompt, human_prompt, model="Anthropic Claude-V3.5 Sonnet Vertex AI (Internal)"):
        chat = ChatOpenAI(
            openai_api_base= self.litellm_proxy_endpoint,
            model = model,
            temperature=self.temperature,
            api_key = self.bearer_token,
            streaming=False,
            # max_tokens=self.max_tokens,
            default_headers = {
                "x-api-key": f"Bearer {self.bearer_token}",
                "Authorization": f"Bearer {self.cognito_jwt_token}" if hasattr(self, 'cognito_jwt_token') else f"Bearer {self.bearer_token}"
            }
        )

        response = chat.invoke([SystemMessage(content=sys_prompt), HumanMessage(content=human_prompt)])

        return response.content

class DataPipeline:
    def __init__(self, df):
        self.df = df

    def extract_json(self, response_text):
        patterns = [
            r'json\s*:\s*(\{.*?\})',
            r'```json\s*(\{.*?\})\s*```',
            r'```(?:\s*\{.*?\}\s*)```',
            r'(\{.*?\})'
        ]
        for pattern in patterns:
            match = re.search(pattern, response_text, re.DOTALL)
            if match:
                try:
                    json_str = match.group(1).strip()
                    return json.loads(json_str)
                except json.JSONDecodeError:
                    continue
        return None


    def process_df_with_nulls(self, data):
        
        # Define all required columns
        required_columns = ["Employee Name", "Salary", "hasLoan", "Loan Amount", "optedIn", "annualContribution", "employerMatch", "email"]
        
        # Create a new dataframe with all required columns
        result_df = pd.DataFrame(index=self.df.index)
        
        # Map existing columns to required columns
        columns_to_keep = []
        rename_map = {}
        for key, value in data.items():
            if value in self.df.columns:
                columns_to_keep.append(value)
                rename_map[value] = key

        if columns_to_keep:
            result_df = self.df[columns_to_keep].rename(columns=rename_map)
        else:
            # If no columns match, create empty dataframe with required columns
            result_df = pd.DataFrame(index=self.df.index)

        # Clean numeric fields only if they exist and are not null
        for col in ['Salary', 'Loan Amount']:
            if col in result_df.columns:
                # Only process non-null values
                non_null_mask = result_df[col].notna()
                if non_null_mask.any():
                    result_df.loc[non_null_mask, col] = (
                        result_df.loc[non_null_mask, col]
                        .astype(str)
                        .str.replace(r"[^\d\.]", "", regex=True)
                        .replace("", "0")
                        .astype(float)
                    )
        
        return result_df

    def ensure_required_columns(self, df):
        """
        Ensure the final DataFrame has all required columns with proper names
        """
        # Define the exact column names expected by the frontend
        required_columns = {
            "Employee Name": "Employee Name",
            "Salary": "Salary", 
            "hasLoan": "hasLoan",
            "Loan Amount": "Loan Amount",
            "optedIn": "optedIn",
            "annualContribution": "annualContribution",
            "employerMatch": "employerMatch",
            "email": "email",
            "yearsToPayoff": "Years_to_Payoff"
        }
        
        # Create a new DataFrame with all required columns
        result_df = pd.DataFrame(index=df.index)
        
        for col_name in required_columns.keys():
            if col_name in df.columns:
                result_df[col_name] = df[col_name]
            else:
                result_df[col_name] = None
                
        return result_df

    def process_uploaded_data(self, df, llm=None):
        """
        Process uploaded CSV data using LLM to map columns to required attributes
        """
        if llm is None:
            # Fallback to manual mapping if no LLM available
            return self._manual_column_mapping(df)
        
        sys_prompt = "You are a helpful data analyst. You will be provided a dataframe and required attributes. Understand the dataframe and which attributes correspond to our required attributes."
        
        human_prompt = f"""Here is the dataframe: {self.df.head(5).to_string()}.
        Required attributes are:
        1. Employee Name - name of the employee (look for columns like 'Employee', 'Name', 'Full Name')
        2. Salary - annual salary of the employee in USD (look for 'salary', 'Salary', 'Annual Salary')
        3. hasLoan - whether the employee has a loan (look for 'hasLoan', 'Loan Status', or derive from Loan Amount > 0)
        4. Loan Amount - total amount of loan taken by the employee in USD (look for 'Loan Amount', 'loan_amount', 'Debt')
        5. optedIn - whether the employee has opted in to the program (look for 'optedIn', 'Opted In', 'Enrolled')
        6. annualContribution - annual contribution of the employee to the program (look for 'Annual Contribution', 'Contribution')
        7. employerMatch - employer match contribution of the employee to the program (look for 'Employer_Match', 'Employer Match')
        8. email - email address of the employee (look for 'email', 'Email', 'Email Address', 'e_mail')
        9. yearsToPayoff - years to payoff the loan (look for 'Years_to_Payoff', 'Years to Payoff')

        IMPORTANT: Look carefully at all column names. Common email column names include 'email', 'Email', 'Email Address', 'e_mail', 'mail'. 
        If you find an email column, use its exact name. If no email column exists, use "null".
        
        Using the dataframe provided, identify which columns correspond to the required attributes. If a required attribute is not found in the dataframe, use "null" as the value. Only output the required attributes and strictly provide your answer in the following JSON format:

        json:{{
            "Employee Name": "<column_name_or_null>",
            "Salary": "<column_name_or_null>",
            "hasLoan": "<column_name_or_null>",
            "optedIn": "<column_name_or_null>",
            "annualContribution": "<column_name_or_null>",
            "employerMatch": "<column_name_or_null>",
            "Loan Amount": "<column_name_or_null>",
            "email": "<column_name_or_null>",
            "yearsToPayoff": "<column_name_or_null>"

        }}
        """

        try:
            response = llm.invoke(sys_prompt, human_prompt)
            print(response)
            data = self.extract_json(response)
            
            if data:
                processed_df = self.process_df_with_nulls(data)
            else:
                processed_df = self._manual_column_mapping(self.df)
        except Exception as e:
            print(f"LLM processing failed: {e}")
            processed_df = self._manual_column_mapping(df)
        
        # Ensure all required columns are present
        return self.ensure_required_columns(processed_df)

    def _manual_column_mapping(self, df):
        """
        Fallback manual column mapping when LLM is not available
        """
        # Try to find columns that match our requirements
        column_mapping = {}
        
        # Common variations for each field
        name_variations = ['name', 'employee_name', 'employee', 'full_name', 'first_name', 'last_name']
        salary_variations = ['salary', 'annual_salary', 'income', 'wage', 'pay']
        loan_variations = ['has_loan', 'hasloan', 'loan_status']
        loan_amount_variations = ['loan_amount', 'loan_balance', 'debt', 'outstanding_loan', 'loan amount']
        opted_variations = ['opted_in', 'optedin', 'enrolled', 'participation']
        contribution_variations = ['annual_contribution', 'contribution', 'employee_contribution']
        match_variations = ['employer_match', 'employer_contribution', 'company_match']
        email_variations = ['email', 'email_address', 'e_mail', 'mail', 'email_addr', 'contact_email', 'work_email']
        years_to_payoff_variations = ['years_to_payoff', 'years_to_payoff', 'years_to_payoff', 'years_to_payoff', 'years_to_payoff']
        
        # Map columns
        for col in df.columns:
            col_lower = col.lower().replace(' ', '_').replace('-', '_')
            
            if any(var in col_lower for var in name_variations):
                column_mapping['Employee Name'] = col
            elif any(var in col_lower for var in salary_variations):
                column_mapping['Salary'] = col
            elif any(var in col_lower for var in loan_variations):
                column_mapping['hasLoan'] = col
            elif any(var in col_lower for var in loan_amount_variations):
                column_mapping['Loan Amount'] = col
            elif any(var in col_lower for var in opted_variations):
                column_mapping['optedIn'] = col
            elif any(var in col_lower for var in contribution_variations):
                column_mapping['annualContribution'] = col
            elif any(var in col_lower for var in match_variations):
                column_mapping['employerMatch'] = col
            elif any(var in col_lower for var in email_variations):
                column_mapping['email'] = col
            elif any(var in col_lower for var in years_to_payoff_variations):
                column_mapping['yearsToPayoff'] = col
        
        # Always return a dataframe with all required columns
        return self.process_df_with_nulls(column_mapping)


