import React, { useState } from "react";

export default function LoginScreen({ onLogin }){
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(null); // 'admin' | 'employee'

  return (
    <div className="app-surface flex items-center justify-center p-6">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">🎓</div>
            <h1 className="h1">Student Loan Assistance</h1>
          </div>
          <p className="hero-title">
            Empowering employees to pay off student loans faster with employer matching
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <button
            className={`card card--hover text-left p-6 ${role==='admin'?'ring-2 ring-blue-600':''}`}
            onClick={()=>setRole("admin")}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-3 rounded-lg bg-blue-50">🏢</div>
              <div>
                <div className="h2">Admin Portal</div>
                <div className="muted">For HR and company administrators</div>
              </div>
            </div>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>• Upload employee data via CSV</li>
              <li>• View program participation rates</li>
              <li>• Track employer contributions</li>
              <li>• Monitor employee engagement</li>
            </ul>
          </button>

          <button
            className={`card card--hover text-left p-6 ${role==='employee'?'ring-2 ring-green-500':''}`}
            onClick={()=>setRole("employee")}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-3 rounded-lg bg-green-50">👤</div>
              <div>
                <div className="h2">Employee Portal</div>
                <div className="muted">For employees with student loans</div>
              </div>
            </div>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>• Calculate loan savings with matching</li>
              <li>• Chat with AI savings assistant</li>
              <li>• Enroll in the matching program</li>
              <li>• Track your contribution and match</li>
            </ul>
          </button>
        </div>

        {/* Login Form */}
        {role && (
          <div className="card max-w-md mx-auto p-6">
            <div className="mb-1 h2">{role==='admin'?'Admin Login':'Employee Login'}</div>
            <div className="mb-4 muted">
              {role==='admin' ? 'Access the admin dashboard' : 'View your loan assistance options'}
            </div>
            <label className="block text-sm mb-2">Email</label>
            <input
              className="input mb-4"
              type="email"
              placeholder={role==='admin'?'admin@company.com':'sarah.j@company.com'}
              value={email}
              onChange={(e)=>setEmail(e.target.value)}
              onKeyDown={(e)=> e.key==='Enter' && onLogin(role, email || undefined)}
            />
            <button className="btn btn--dark w-full" onClick={()=>onLogin(role, email || undefined)}>
              Continue to {role==='admin'?'Dashboard':'Portal'}
            </button>
            <p className="text-center text-xs muted mt-3">Demo mode: Use any email to continue</p>
          </div>
        )}
      </div>
    </div>
  );
}
