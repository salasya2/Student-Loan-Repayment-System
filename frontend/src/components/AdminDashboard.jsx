import React, { useState } from "react";
import EmployeeStats from "./EmployeeStats.jsx";
import CSVUploader from "./CSVUploader.jsx";

export default function AdminDashboard({ employees: initial, onUploadCSV, onLogout }){
  const [employees, setEmployees] = useState(initial);
  const [showUploader, setShowUploader] = useState(false);

  const totalEmployees = employees.length;
  const withLoans = employees.filter(e=>e.hasLoan).length;
  const optedIn = employees.filter(e=>e.optedIn).length;
  const totalMatch = employees.reduce((s,e)=>s+e.employerMatch,0);
  const totalLoan = employees.reduce((s,e)=>s+e.loanAmount,0);

  const handleUploaded = (rows)=>{
    setEmployees(rows);
    onUploadCSV?.(rows);
    setShowUploader(false);
  };

  return (
    <div className="container-xl">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="h1">Admin Dashboard</h1>
          <p className="mt-1 muted">Manage student loan assistance program</p>
        </div>
        <button className="btn btn--light" onClick={onLogout}>Logout</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 grid-gap mb-8">
        <div className="card p-5">
          <div className="text-sm muted">Total Employees</div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>{totalEmployees}</div>
          <div className="text-xs muted mt-1">{withLoans} with student loans</div>
        </div>
        <div className="card p-5">
          <div className="text-sm muted">Opted In</div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>{optedIn}</div>
          <div className="text-xs muted mt-1">
            {withLoans>0 ? Math.round((optedIn/withLoans)*100) : 0}% participation rate
          </div>
        </div>
        <div className="card p-5">
          <div className="text-sm muted">Annual Match</div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>${totalMatch.toLocaleString()}</div>
          <div className="text-xs muted mt-1">Employer contribution</div>
        </div>
        <div className="card p-5">
          <div className="text-sm muted">Total Loan Value</div>
          <div style={{fontSize:'var(--stat)', fontWeight:600}}>${totalLoan.toLocaleString()}</div>
          <div className="text-xs muted mt-1">Combined employee debt</div>
        </div>
      </div>

      {/* Charts */}
      <div className="mb-8">
        <EmployeeStats employees={employees} />
      </div>

      {/* Employee list + uploader */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="section-title">Employee List</div>
            <div className="section-sub">Manage employee loan assistance data</div>
          </div>
          <button className="btn btn--dark" onClick={()=>setShowUploader(v=>!v)}>
            {showUploader ? "Cancel Upload" : "Upload CSV"}
          </button>
        </div>

        {showUploader && (
          <div className="mb-6">
            <CSVUploader onUpload={handleUploaded} />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Salary</th><th>Loan Amount</th>
                <th>Status</th><th>Annual Contribution</th><th>Employer Match</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(e=>(
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td>{e.email}</td>
                  <td>${e.salary.toLocaleString()}</td>
                  <td>{e.hasLoan ? `$${e.loanAmount.toLocaleString()}` : "No loan"}</td>
                  <td>
                    {e.hasLoan ? (
                      <span className={`badge ${e.optedIn?'badge--default':'badge--muted'}`}>
                        {e.optedIn ? "Opted In" : "Not Opted In"}
                      </span>
                    ) : null}
                  </td>
                  <td>${e.annualContribution.toLocaleString()}</td>
                  <td>${e.employerMatch.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
