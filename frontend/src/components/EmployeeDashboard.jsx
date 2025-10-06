import React, { useState } from "react";
import LoanCalculator from "./LoanCalculator.jsx";
import Chatbot from "./Chatbot.jsx";

export default function EmployeeDashboard({ employee, onOptIn, onLogout }){
  const [showCalc, setShowCalc] = useState(false);
  const [showChat, setShowChat] = useState(false);

  if(!employee.hasLoan){
    return (
      <div className="container-xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="h1">Employee Portal</h1>
            <p className="mt-1 muted">Welcome, {employee.name}</p>
          </div>
          <button className="btn btn--light" onClick={onLogout}>Logout</button>
        </div>
        <div className="card p-6">
          <div className="h2 mb-1">No Student Loan Detected</div>
          <div className="muted">If this is incorrect, please contact HR.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="h1">Employee Portal</h1>
          <p className="mt-1 muted">Welcome, {employee.name}</p>
        </div>
        <button className="btn btn--light" onClick={onLogout}>Logout</button>
      </div>

      {/* Top summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 grid-gap mb-8">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm muted">Your Loan</div>
            <div className="text-xs muted">↗</div>
          </div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>${employee.loanAmount.toLocaleString()}</div>
          <div className="text-xs muted mt-1">Current balance</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm muted">Your Contribution</div>
            <div className="text-xs muted">🧮</div>
          </div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>${employee.annualContribution.toLocaleString()}/year</div>
          <div className="text-xs muted mt-1">Annual payment</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm muted">Employer Match</div>
            <div className="text-xs muted">↗</div>
          </div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>${employee.employerMatch.toLocaleString()}/year</div>
          <div className="text-xs muted mt-1">Employer contribution</div>
        </div>
      </div>

      {/* Status banner */}
      <div className="card p-5 mb-8">
        <div className="flex items-start gap-3">
          <div className="text-blue-600 mt-1">ℹ️</div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="h2 m-0">Program Status</div>
              <span className={`badge ${employee.optedIn?'badge--default':'badge--muted'}`}>
                {employee.optedIn ? "Enrolled" : "Not Enrolled"}
              </span>
            </div>
            <p className="muted">
              {employee.optedIn
                ? "You're currently enrolled. Your employer matches your annual contribution up to a maximum."
                : "You haven't enrolled yet. Use the calculator to see how much you could save!"}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 grid-gap mb-8">
        <div className="card p-5 card--hover">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-50 rounded-lg">🧮</div>
            <div>
              <div className="h2">Loan Calculator</div>
              <div className="muted">Calculate your savings with employer matching</div>
            </div>
          </div>
          <button className="btn btn--dark w-full" onClick={()=>setShowCalc(v=>!v)}>
            {showCalc ? "Hide Calculator" : "Open Calculator"}
          </button>
        </div>

        <div className="card p-5 card--hover">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-50 rounded-lg">💬</div>
            <div>
              <div className="h2">Savings Assistant</div>
              <div className="muted">Chat with our AI to understand your savings</div>
            </div>
          </div>
          <button className="btn btn--dark w-full" onClick={()=>setShowChat(v=>!v)}>
            {showChat ? "Hide Chat" : "Start Chat"}
          </button>
        </div>
      </div>

      {showCalc && (
        <div className="mb-8">
          <LoanCalculator
            loanAmount={employee.loanAmount}
            salary={employee.salary}
            currentContribution={employee.annualContribution}
            onCalculate={(c,m)=>onOptIn(c,m)}
          />
        </div>
      )}

      {showChat && (
        <div className="mb-8">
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
