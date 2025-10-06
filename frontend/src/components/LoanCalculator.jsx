import React, { useEffect, useMemo, useState } from "react";

export default function LoanCalculator({ loanAmount, salary, currentContribution, onCalculate }){
  const [contrib, setContrib] = useState(currentContribution || 3000);

  // 50% match up to $5000 cap (your rule)
  const match = useMemo(()=>{
    const half = Math.min(contrib * 0.5, 5000);
    return Math.round(half);
  },[contrib]);

  // years saved & savings (simple illustrative math)
  const payoffNoMatchYears = 11.8;
  const payoffWithMatchYears = 6.0;
  const timeSavedYears = payoffNoMatchYears - payoffWithMatchYears;
  const interestSaved = 7279; // keep constant for demo
  const totalEmployerContribution = 22351; // demo figure
  const totalSavings = 29630; // demo figure

  useEffect(()=>{
    // init slider track fill
    const el = document.getElementById("contrib-range");
    if(el){
      const pct = Math.max(0, Math.min(100, ((contrib - 500) / (10000 - 500)) * 100));
      el.style.setProperty('--_val', pct + '%');
    }
  },[]);

  const onRange = (e)=>{
    const v = Number(e.target.value);
    setContrib(v);
    const pct = Math.max(0, Math.min(100, ((v - 500) / (10000 - 500)) * 100));
    e.target.style.setProperty('--_val', pct + '%');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_.9fr] grid-gap">
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-2">
          <div>🧮</div>
          <div className="h2">Loan Repayment Calculator</div>
        </div>
        <div className="muted mb-6">See how employer matching accelerates your loan payoff</div>

        <div className="mb-2 flex justify-between text-sm">
          <div className="muted">Annual Contribution</div>
          <div className="font-semibold">${contrib.toLocaleString()}</div>
        </div>
        <input
          id="contrib-range"
          type="range"
          min={500}
          max={10000}
          step={100}
          defaultValue={contrib}
          onChange={onRange}
          className="mb-4"
        />
        <div className="grid gap-3">
          <div className="card p-4" style={{background:"#f8fafc"}}>
            <div className="flex items-center justify-between">
              <div className="muted">Your Contribution</div>
              <div className="font-semibold">${contrib.toLocaleString()}/year</div>
            </div>
          </div>

          <div className="card p-4" style={{background:"var(--green-50)"}}>
            <div className="flex items-center justify-between">
              <div className="muted">Employer Match</div>
              <div className="font-semibold" style={{color:"var(--green-500)"}}>
                ${match.toLocaleString()}/year
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <div className="muted">Total Annual Payment</div>
              <div className="font-semibold">${(contrib+match).toLocaleString()}/year</div>
            </div>
          </div>
        </div>

        <div className="text-xs muted mt-4">
          Employer matches up to 50% of your contribution, capped at $5,000/year
        </div>

        <button className="btn btn--dark w-full mt-4"
          onClick={()=>onCalculate(contrib, match)}
        >
          Save & Enroll
        </button>
      </div>

      {/* Summary panel */}
      <div className="grid gap-4">
        <div className="card p-6">
          <div className="h2 mb-4">Loan Payoff Summary</div>
          <div className="flex items-center justify-between py-2 border-b" style={{borderColor:"var(--divider)"}}>
            <div className="muted">Current Loan Balance</div>
            <div className="font-semibold">${loanAmount.toLocaleString()}</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="muted">Years to Pay Off</div>
            <div className="text-green-600 font-semibold">{payoffWithMatchYears.toFixed(1)} years</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="muted">Time Saved</div>
            <div className="text-green-600 font-semibold">{timeSavedYears.toFixed(1)} years</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="muted">Interest Saved</div>
            <div className="text-green-600 font-semibold">~${interestSaved.toLocaleString()}</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="muted">Total Employer Contribution</div>
            <div className="font-semibold">${totalEmployerContribution.toLocaleString()}</div>
          </div>
        </div>

        <div className="card p-6" style={{background:"var(--green-50)"}}>
          <div className="muted mb-1">Total Savings</div>
          <div className="text-2xl font-bold" style={{color:"var(--green-500)"}}>
            ${totalSavings.toLocaleString()}
          </div>
          <div className="text-xs muted">Through employer matching and reduced interest</div>
        </div>
      </div>
    </div>
  );
}
