import React, { useEffect, useMemo, useState } from "react";

export default function LoanCalculator({ loanAmount, salary, currentContribution, onCalculate }){
  const [contrib, setContrib] = useState(currentContribution || 3000);

  // 50% match up to 5% of salary cap, but allow contributions up to 2000+ regardless of salary
  const match = useMemo(()=>{
    const maxMatch = Math.min(contrib *2, salary * 0.05);
    return Math.round(maxMatch);
  },[contrib, salary]);

  // Calculate loan payoff details dynamically
  const interestRate = 0.055; // 5.5% average interest rate
  
  // Calculate payoff without employer match (employee contribution only)
  const payoffNoMatchYears = useMemo(() => {
    if (loanAmount <= 0 || contrib <= 0) return 0;
    const monthlyPayment = contrib / 12;
    const monthlyRate = interestRate / 12;
    if (monthlyRate === 0) return loanAmount / contrib;
    
    const months = -Math.log(1 - (loanAmount * monthlyRate) / monthlyPayment) / Math.log(1 + monthlyRate);
    return months / 12;
  }, [loanAmount, contrib, interestRate]);

  // Calculate payoff with employer match
  const payoffWithMatchYears = useMemo(() => {
    if (loanAmount <= 0 || (contrib + match) <= 0) return 0;
    const totalMonthlyPayment = (contrib + match) / 12;
    const monthlyRate = interestRate / 12;
    if (monthlyRate === 0) return loanAmount / (contrib + match);
    
    const months = -Math.log(1 - (loanAmount * monthlyRate) / totalMonthlyPayment) / Math.log(1 + monthlyRate);
    return months / 12;
  }, [loanAmount, contrib, match, interestRate]);

  const timeSavedYears = payoffNoMatchYears - payoffWithMatchYears;
  
  // Calculate interest saved
  const interestSaved = useMemo(() => {
    if (payoffNoMatchYears <= 0 || payoffWithMatchYears <= 0) return 0;
    
    // Calculate total interest paid without match
    const totalPaidNoMatch = contrib * payoffNoMatchYears;
    const interestPaidNoMatch = totalPaidNoMatch - loanAmount;
    
    // Calculate total interest paid with match
    const totalPaidWithMatch = (contrib + match) * payoffWithMatchYears;
    const interestPaidWithMatch = totalPaidWithMatch - loanAmount;
    
    return Math.max(0, interestPaidNoMatch - interestPaidWithMatch);
  }, [loanAmount, contrib, match, payoffNoMatchYears, payoffWithMatchYears]);

  // Calculate total employer contribution over loan life
  const totalEmployerContribution = useMemo(() => {
    return match * payoffWithMatchYears;
  }, [match, payoffWithMatchYears]);

  // Calculate total savings
  const totalSavings = useMemo(() => {
    return interestSaved + totalEmployerContribution;
  }, [interestSaved, totalEmployerContribution]);

  useEffect(()=>{
    // Initialize slider track fill
    const el = document.getElementById("contrib-range");
    if(el){
      const maxContribution = Math.max(2000, salary * 0.05);
      const pct = Math.max(0, Math.min(100, ((contrib - 500) / (maxContribution - 500)) * 100));
      el.style.setProperty('--_val', pct + '%');
    }
  },[contrib, salary]);

  const onRange = (e)=>{
    const v = Number(e.target.value);
    setContrib(v);
    const maxContribution = Math.max(2000, salary * 0.05);
    const pct = Math.max(0, Math.min(100, ((v - 500) / (maxContribution - 500)) * 100));
    e.target.style.setProperty('--_val', pct + '%');
  };

  return (
    <div className="calculator-layout">
      {/* Left Column - Loan Repayment Calculator */}
      <div className="calculator-column">
        <div className="calculator-header">
          <div className="calculator-icon">🧮</div>
          <div>
            <h3>Loan Repayment Calculator</h3>
            <p>See how employer matching accelerates your loan payoff</p>
          </div>
        </div>

        <div className="slider-section">
          <div className="slider-header">
            <label>Annual Contribution</label>
            <span className="slider-value">${contrib.toLocaleString()}</span>
          </div>
          <input
            id="contrib-range"
            type="range"
            min={500}
            max={Math.max(2000, Math.round(salary * 0.05))}
            step={50}
            value={contrib}
            onChange={onRange}
            className="contribution-slider"
          />
          <p className="slider-instruction">Adjust how much you want to contribute annually</p>
        </div>

        <div className="contribution-breakdown">
          <div className="breakdown-row">
            <span>Your Contribution</span>
            <span className="your-contribution">${contrib.toLocaleString()}/year</span>
          </div>
          <div className="breakdown-row">
            <span>Employer Match</span>
            <span className="employer-match">${match.toLocaleString()}/year</span>
          </div>
          <div className="total-payment">
            <span>Total Annual Payment</span>
            <span>${(contrib + match).toLocaleString()}/year</span>
          </div>
        </div>

        <div className="match-limit">
          Employer matches up to 5% of your salary (${Math.round(salary * 0.05).toLocaleString()}/year). You can contribute up to ${Math.max(2000, Math.round(salary * 0.05)).toLocaleString()}/year.
        </div>

        <button className="save-enroll-button" onClick={()=>onCalculate(contrib, match, payoffWithMatchYears)}>
          Save & Enroll
        </button>
      </div>

      {/* Right Column - Loan Payoff Summary & Total Savings */}
      <div className="summary-column">
        <div className="summary-card">
          <h3>Loan Payoff Summary</h3>
          
          <div className="summary-item">
            <span>Current Loan Balance</span>
            <span>${loanAmount.toLocaleString()}</span>
          </div>
          
          <div className="summary-item">
            <span>Years to Pay Off</span>
            <div className="summary-value-group">
              <span className="green-value">{payoffWithMatchYears} years</span>
              <span className="comparison">vs {payoffNoMatchYears} years without match</span>
            </div>
          </div>
          
          <div className="summary-item">
            <span>Time Saved</span>
            <span className="green-value">{timeSavedYears} years</span>
          </div>
          
          <div className="summary-item">
            <span>Interest Saved</span>
            <div className="summary-value-group">
              <span className="green-value">~${interestSaved.toLocaleString()}</span>
              <span className="comparison">Estimated at 5.5% average interest rate</span>
            </div>
          </div>
          
          <div className="summary-item">
            <span>Total Employer Contribution</span>
            <div className="summary-value-group">
              <span className="green-value">${totalEmployerContribution.toLocaleString()}</span>
              <span className="comparison">Over the life of your loan</span>
            </div>
          </div>

          <div className="total-savings-section">
            <h4>Total Savings</h4>
            <div className="total-savings-value">${totalSavings.toLocaleString()}</div>
            <p>Through employer matching and reduced interest</p>
          </div>
        </div>
      </div>
    </div>
  );
}
