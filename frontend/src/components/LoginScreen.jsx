import React, { useState } from "react";
import LoanCalculator from "./LoanCalculator.jsx";
import AICalculator from "./AICalculator.jsx";

export default function LoginScreen({ onSignIn }){
  const [showCalculator, setShowCalculator] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSignIn = () => {
    console.log('BUTTON CLICKED - handleSignIn called!');
    
    setLoading(true);
    setError(null);
    
    try {
      if (onSignIn) {
        console.log('Calling onSignIn function...');
        onSignIn();
        console.log('onSignIn called successfully');
      } else {
        console.error('onSignIn function is undefined!');
        setError('Sign-in function not available. Please refresh the page.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Sign in error:', err);
      setError('Failed to initiate sign-in. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="landing-page">
      <div className="landing-container">
        {/* Header Section */}
        <div className="landing-header">
          <div className="graduation-icon">
            🎓
          </div>
          <h1 className="landing-title">Student Loan Assistance</h1>
          <p className="landing-subtitle">
            Empowering employees to pay off student loans faster with employer matching
          </p>
        </div>

        {/* Portal Cards */}
        <div className="portal-cards">
          {/* Admin Portal */}
          <div className="portal-card">
            <div className="card-icon admin-icon">📋</div>
            <h3 className="card-title">Admin Portal</h3>
            <p className="card-description">For HR and company administrators</p>
            <ul className="card-features">
              <li>Upload employee data via CSV</li>
              <li>View program participation rates</li>
              <li>Track employer contributions</li>
              <li>Monitor employee engagement</li>
            </ul>
          </div>

          {/* Employee Portal */}
          <div className="portal-card">
            <div className="card-icon employee-icon">👤</div>
            <h3 className="card-title">Employee Portal</h3>
            <p className="card-description">For employees with student loans</p>
            <ul className="card-features">
              <li>Calculate loan savings with matching</li>
              <li>Chat with AI savings assistant</li>
              <li>Enroll in the matching program</li>
              <li>Track your contribution and match</li>
            </ul>
          </div>
        </div>

        {/* Login Section */}
        <div className="login-section">
          <div className="login-content">
            <h3 className="login-title">Secure Authentication</h3>
            <p className="login-subtitle">
              Sign in with your company credentials to access your portal
            </p>
            
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}
            
            <button 
              className="cognito-login-button" 
              onClick={handleSignIn}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="button-spinner"></div>
                  Signing in...
                </>
              ) : (
                <>
                  <span className="aws-icon">🔐</span>
                  Sign in with AWS Cognito
                </>
              )}
            </button>
            
            <p className="login-note">
              Your role (Admin or Employee) will be automatically determined based on your group membership
            </p>
          </div>
        </div>

        {/* Loan Calculator Section */}
        <div className="calculator-section">
          <div className="calculator-header">
            <div className="calculator-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Calculator body */}
                <rect x="3" y="2" width="18" height="20" rx="3" fill="#000000" stroke="#333333" strokeWidth="1"/>
                
                {/* Display screen */}
                <rect x="5" y="4" width="14" height="5" rx="1" fill="#1a1a1a" stroke="#444444" strokeWidth="0.5"/>
                <rect x="6" y="5.5" width="12" height="2" fill="#00ff00" opacity="0.8"/>
                
                {/* Button grid */}
                <rect x="5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="8.5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="12" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="15.5" y="10" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                
                <rect x="5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="8.5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="12" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="15.5" y="13" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                
                <rect x="5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="8.5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="12" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="15.5" y="16" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                
                {/* Bottom row */}
                <rect x="5" y="19" width="7.5" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                <rect x="13" y="19" width="5.5" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                
                {/* Button labels (numbers) */}
                <text x="6.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">7</text>
                <text x="10" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">8</text>
                <text x="13.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">9</text>
                <text x="6.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">4</text>
                <text x="10" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">5</text>
                <text x="13.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">6</text>
                <text x="6.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">1</text>
                <text x="10" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">2</text>
                <text x="13.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">3</text>
                <text x="8.75" y="20.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">0</text>
              </svg>
            </div>
            <div>
                  <h2>Try Our AI Loan Calculator</h2>
                  <p>Get personalized loan payoff calculations with AI-powered insights</p>
            </div>
          </div>
          
              <button 
                className="toggle-calculator-button"
                onClick={() => setShowCalculator(!showCalculator)}
              >
                {showCalculator ? "Hide AI Calculator" : "Launch AI Calculator"}
              </button>
          
              {showCalculator && (
                <div className="calculator-content">
                  <AICalculator />
                </div>
              )}
        </div>
      </div>
    </div>
  );
}
