import React, { useState } from "react";
import { optIn, optInByEmail } from "../api/client.js";
import LoanCalculator from "./LoanCalculator.jsx";
import Chatbot from "./Chatbot.jsx";

export default function EmployeeDashboard({ employee, onOptIn, onLogout }){
  const [showCalc, setShowCalc] = useState(false);
  const [showChat, setShowChat] = useState(false);

  // If employee data is placeholder (not found in database), show special message
  if(employee.isPlaceholder){
    return (
      <div className="employee-dashboard">
        <div className="dashboard-header">
          <div className="header-content">
            <h1 className="dashboard-title">Employee Portal</h1>
            <p className="welcome-message">Welcome, {employee.name}</p>
          </div>
          <button className="logout-button" onClick={onLogout}>Logout</button>
        </div>
        
        <div className="no-data-banner">
          <div className="info-icon">ℹ️</div>
          <div className="banner-content">
            <h3>Employee Data Not Found</h3>
            <p>Your email ({employee.email}) is not in the employee database.</p>
            <p>Please contact HR to add your information to the system.</p>
          </div>
        </div>

        <div className="action-cards">
          <div className="action-card">
            <div className="card-icon calculator-icon">🧮</div>
            <div className="card-content">
              <h3>Loan Calculator</h3>
              <p>Calculate potential savings with employer matching</p>
            </div>
            <button className="action-button" onClick={()=>setShowCalc(v=>!v)}>
              {showCalc ? "Hide Calculator" : "Open Calculator"}
            </button>
          </div>

          <div className="action-card">
            <div className="card-icon chat-icon">💬</div>
            <div className="card-content">
              <h3>Savings Assistant</h3>
              <p>Chat with our AI to learn about financial wellness</p>
            </div>
            <button className="action-button" onClick={()=>setShowChat(v=>!v)}>
              {showChat ? "Hide Chat" : "Start Chat"}
            </button>
          </div>
        </div>

        {showCalc && (
          <div className="calculator-section">
            <LoanCalculator
              loanAmount={0}
              salary={0}
              currentContribution={0}
              onCalculate={() => {
                alert("Please contact HR to add your student loan information to access enrollment features.");
              }}
            />
          </div>
        )}

        {showChat && (
          <div className="chatbot-section">
            <Chatbot
              loanAmount={0}
              annualContribution={0}
              employerMatch={0}
            />
          </div>
        )}
      </div>
    );
  }

  // If employee doesn't have a loan, show limited dashboard
  if(!employee.hasLoan){
    return (
      <div className="employee-dashboard">
        <div className="dashboard-header">
          <div className="header-content">
            <h1 className="dashboard-title">Employee Portal</h1>
            <p className="welcome-message">Welcome, {employee.name}</p>
          </div>
          <button className="logout-button" onClick={onLogout}>Logout</button>
        </div>
        
        <div className="no-loan-banner">
          <div className="info-icon">ℹ️</div>
          <div className="banner-content">
            <h3>No Student Loan Detected</h3>
            <p>If this is incorrect, please contact HR to update your information.</p>
          </div>
        </div>

        <div className="action-cards">
          <div className="action-card">
            <div className="card-icon calculator-icon">🧮</div>
            <div className="card-content">
              <h3>Loan Calculator</h3>
              <p>Calculate potential savings with employer matching</p>
            </div>
            <button className="action-button" onClick={()=>setShowCalc(v=>!v)}>
              {showCalc ? "Hide Calculator" : "Open Calculator"}
            </button>
          </div>

          <div className="action-card">
            <div className="card-icon chat-icon">💬</div>
            <div className="card-content">
              <h3>Savings Assistant</h3>
              <p>Chat with our AI to learn about financial wellness</p>
            </div>
            <button className="action-button" onClick={()=>setShowChat(v=>!v)}>
              {showChat ? "Hide Chat" : "Start Chat"}
            </button>
          </div>
        </div>

        {showCalc && (
          <div className="calculator-section">
            <LoanCalculator
              loanAmount={50000}
              salary={employee.salary || 75000}
              currentContribution={0}
              onCalculate={() => {
                alert("Contact HR to add your student loan information to access enrollment features.");
              }}
            />
          </div>
        )}

        {showChat && (
          <div className="chatbot-section">
            <Chatbot
              loanAmount={0}
              annualContribution={0}
              employerMatch={0}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="employee-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1 className="dashboard-title">Employee Portal</h1>
          <p className="welcome-message">Welcome, {employee.name}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>Logout</button>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="summary-card">
          <div className="card-header">
            <h3>Your Loan</h3>
            <div className="card-icon">📈</div>
          </div>
          <div className="card-value">${employee.loanAmount.toLocaleString()}</div>
          <div className="card-subtitle">Current balance</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Your Contribution</h3>
            <div className="card-icon">📅</div>
          </div>
          <div className="card-value">${employee.annualContribution.toLocaleString()}/year</div>
          <div className="card-subtitle">Annual payment</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Employer Match</h3>
            <div className="card-icon">📈</div>
          </div>
          <div className="card-value">${employee.employerMatch.toLocaleString()}/year</div>
          <div className="card-subtitle">Employer contribution</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Years to Payoff</h3>
            <div className="card-icon">📅</div>
          </div>
          <div className="card-value">{employee.yearsToPayoff ? `${employee.yearsToPayoff.toFixed(1)} years` : "N/A"}</div>
          <div className="card-subtitle">Estimated payoff time</div>
        </div>
      </div>

      {/* Program Status Banner */}
      <div className="status-banner">
        <div className="info-icon">ℹ️</div>
        <div className="banner-content">
          <div className="status-header">
            <h3>Program Status</h3>
            <span className={`status-badge ${employee.optedIn ? 'enrolled' : 'not-enrolled'}`}>
              <span className="status-icon">
                {employee.optedIn ? "✅" : "❌"}
              </span>
              <span className="status-text">
                {employee.optedIn ? "Enrolled" : "Not Enrolled"}
              </span>
            </span>
          </div>
          <p>
            {employee.optedIn
              ? "You're currently enrolled in the student loan assistance program. Your employer matches your annual contribution up to a maximum."
              : "You haven't enrolled yet. Use the calculator to see how much you could save!"}
          </p>
        </div>
      </div>

      {/* Interactive Cards */}
      <div className="interactive-cards">
        <div className="interactive-card">
          <div className="card-icon calculator-icon">🧮</div>
          <div className="card-content">
            <h3>Loan Calculator</h3>
            <p>Calculate your savings with employer matching</p>
          </div>
          <button className="action-button" onClick={()=>setShowCalc(v=>!v)}>
            {showCalc ? "Hide Calculator" : "Open Calculator"}
          </button>
        </div>

        <div className="interactive-card">
          <div className="card-icon chat-icon">💬</div>
          <div className="card-content">
            <h3>Savings Assistant</h3>
            <p>Chat with our AI to understand your savings</p>
          </div>
          <button className="action-button" onClick={()=>setShowChat(v=>!v)}>
            {showChat ? "Hide Chat" : "Start Chat"}
          </button>
        </div>
      </div>

      {/* Calculator and Summary Section */}
      {showCalc && (
        <div className="calculator-summary-section">
          <LoanCalculator
            loanAmount={employee.loanAmount}
            salary={employee.salary}
            currentContribution={employee.annualContribution}
             onCalculate={async (c,m,yearsToPayoff)=>{
               try{
                 console.log('Saving enrollment with:', { contribution: c, match: m, email: employee.email });
                 
                 // Use email-based opt-in instead of ID-based
                 const updated = await optInByEmail(employee.email, c, m);
                 console.log('Database update successful:', updated);
                 
                 // Update the employee object with new data from the server response
                 // Keep the original yearsToPayoff from the employee data, don't use calculated value
                 const updatedEmployee = {
                   ...employee,
                   ...updated, // Use the server response data (includes original yearsToPayoff)
                   annualContribution: c,
                   employerMatch: m,
                   optedIn: true
                 };
                 
                 console.log('Updating local state with:', updatedEmployee);
                 onOptIn?.(updatedEmployee);
                 
                 // Show success message
                 alert(`Successfully enrolled! Your annual contribution is $${c.toLocaleString()} with $${m.toLocaleString()} employer match.`);
               }catch(err){
                 console.error('Enrollment failed:', err);
                 alert(`Failed to update enrollment: ${err.message || 'Unknown error'}`);
               }
             }}
          />
        </div>
      )}

      {showChat && (
        <div className="chatbot-section">
          <Chatbot
            loanAmount={employee.loanAmount}
            annualContribution={employee.annualContribution}
            employerMatch={employee.employerMatch}
          />
        </div>
      )}
    </div>
  );
}
