import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from "react";
import { uploadEmployees, listEmployees, getInsights } from "../api/client.js";
import CSVUploader from "./CSVUploader.jsx";
import SecureFileShare from "./SecureFileShare.jsx";


// Lazy load charts for better performance
const ChartsSection = lazy(() => import("./ChartsSection.jsx"));

const ITEMS_PER_PAGE = 10;

export default function AdminDashboard({ employees: initial, onUploadCSV, onLogout }){
  const [employees, setEmployees] = useState(initial);
  const [showUploader, setShowUploader] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCharts, setShowCharts] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const [insights, setInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [showSecureFileShare, setShowSecureFileShare] = useState(false);
  
  // Sync internal state with prop changes (for real-time updates)
  useEffect(() => {
    setEmployees(initial);
  }, [initial]);

  // Memoize expensive calculations
  const dashboardStats = useMemo(() => {
    const totalEmployees = employees.length;
    const withLoans = employees.filter(e => e.hasLoan === true).length;
    const optedIn = employees.filter(e => e.optedIn === true).length;
    const totalMatch = employees.reduce((s, e) => s + (e.employerMatch || 0), 0);
    const totalLoan = employees.reduce((s, e) => s + (e.loanAmount || 0), 0);
    const totalYearsToPayoff = employees.reduce((s, e) => s + (e.yearsToPayoff || 0), 0);

    return {
      totalEmployees,
      withLoans,
      optedIn,
      totalMatch,
      totalLoan,
      totalYearsToPayoff,
      participationData: {
        optedIn: optedIn,
        notOptedIn: withLoans - optedIn,
        noLoan: totalEmployees - withLoans
      }
    };
  }, [employees]);

  // Memoize pagination data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return {
      employees: employees.slice(startIndex, endIndex),
      totalPages: Math.ceil(employees.length / ITEMS_PER_PAGE),
      hasNextPage: endIndex < employees.length,
      hasPrevPage: currentPage > 1
    };
  }, [employees, currentPage]);

  const handleUploaded = useCallback((rows) => {
    setEmployees(rows);
    onUploadCSV?.(rows);
    setShowUploader(false);
    setCurrentPage(1); // Reset to first page
  }, [onUploadCSV]);

  const handleUploadToServer = useCallback(async (file) => {
    const uploaded = await uploadEmployees(file);
    setEmployees(uploaded);
    onUploadCSV?.(uploaded);
    setShowUploader(false);
    setCurrentPage(1); // Reset to first page
  }, [onUploadCSV]);

  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
    // Scroll to top of table
    const tableElement = document.querySelector('.employee-list-card');
    if (tableElement) {
      tableElement.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleGetInsights = useCallback(async () => {
    setLoadingInsights(true);
    try {
      const insightsData = await getInsights(employees);
      setInsights(insightsData);
      setShowInsights(true);
    } catch (error) {
      console.error('Failed to get insights:', error);
      alert('Failed to generate insights. Please try again.');
    } finally {
      setLoadingInsights(false);
    }
  }, [employees]);

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1 className="dashboard-title">Admin Dashboard</h1>
          <p className="dashboard-subtitle">Manage student loan assistance program</p>
        </div>
        <button className="logout-button" onClick={onLogout}>Logout</button>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="summary-card">
          <div className="card-header">
            <h3>Total Employees</h3>
            <div className="card-icon">👥</div>
          </div>
          <div className="card-value">{dashboardStats.totalEmployees}</div>
          <div className="card-subtitle">{dashboardStats.withLoans} with student loans</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Opted In</h3>
            <div className="card-icon">↗</div>
          </div>
          <div className="card-value">{dashboardStats.optedIn}</div>
          <div className="card-subtitle">
            {dashboardStats.withLoans > 0 ? Math.round((dashboardStats.optedIn/dashboardStats.withLoans)*100) : 0}% participation rate
          </div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Annual Match</h3>
            <div className="card-icon">$</div>
          </div>
          <div className="card-value">${dashboardStats.totalMatch.toLocaleString()}</div>
          <div className="card-subtitle">Employer contribution</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Total Loan Value</h3>
            <div className="card-icon">$</div>
          </div>
          <div className="card-value">${dashboardStats.totalLoan.toLocaleString()}</div>
          <div className="card-subtitle">Combined employee debt</div>
        </div>

        <div className="summary-card">
          <div className="card-header">
            <h3>Avg Years to Payoff</h3>
            <div className="card-icon">📅</div>
          </div>
          <div className="card-value">
            {dashboardStats.withLoans > 0 ? 
              (dashboardStats.totalYearsToPayoff / dashboardStats.withLoans).toFixed(1) : 
              "0"
            }
          </div>
          <div className="card-subtitle">Average payoff time</div>
        </div>
      </div>

      {/* Charts Section with Lazy Loading */}
      <div className="charts-section">
        <button 
          className="toggle-charts-button"
          onClick={() => setShowCharts(!showCharts)}
        >
          {showCharts ? "Hide Charts" : "Show Charts"}
        </button>
        
        {showCharts && (
          <Suspense fallback={<div className="charts-loading">Loading charts...</div>}>
            <ChartsSection 
              employees={employees} 
              participationData={dashboardStats.participationData} 
            />
          </Suspense>
        )}
      </div>

      {/* Employee List with Pagination */}
      <div className="employee-list-card">
        <div className="list-header">
          <div className="list-title-section">
            <h3>Employee List</h3>
            <p>Manage employee loan assistance data ({employees.length} total employees)</p>
          </div>
          <div className="header-actions">
          <button className="secure-share-button" onClick={()=>setShowSecureFileShare(true)}>
              <span className="secure-icon">🔒</span>
              Secure File Share
            </button>
            <button className="upload-button" onClick={()=>setShowUploader(v=>!v)}>
              <span className="upload-icon">⬆</span>
              Upload CSV
            </button>
            <button 
              className="insights-button" 
              onClick={handleGetInsights}
              disabled={loadingInsights || employees.length === 0}
            >
              <span className="insights-icon">🔍</span>
              {loadingInsights ? "Generating..." : "Get Insights"}
            </button>
          </div>
        </div>

        {showUploader && (
          <div className="uploader-section">
            <CSVUploader onUpload={handleUploaded} onUploadToServer={handleUploadToServer} />
          </div>
        )}

        <div className="table-container">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Salary</th>
                <th>Loan Amount</th>
                <th>Years to Payoff</th>
                <th>Status</th>
                <th>Annual Contribution</th>
                <th>Employer Match</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.employees.map(e=>(
                <tr key={e.id}>
                  <td>{e.name || "N/A"}</td>
                  <td>{e.email || "N/A"}</td>
                  <td>{e.salary ? `$${e.salary.toLocaleString()}` : "N/A"}</td>
                  <td>{e.hasLoan ? (e.loanAmount ? `$${e.loanAmount.toLocaleString()}` : "N/A") : "No loan"}</td>
                  <td>{e.yearsToPayoff ? `${e.yearsToPayoff.toFixed(1)} years` : "N/A"}</td>
                  <td>
                    {e.hasLoan ? (
                      <span className={`status-pill ${e.optedIn ? 'opted-in' : 'not-opted'}`}>
                        <span className="status-icon">
                          {e.optedIn ? "✅" : "❌"}
                        </span>
                        <span className="status-text">
                          {e.optedIn ? "Opted In" : "Not Opted In"}
                        </span>
                      </span>
                    ) : (
                      <span className="status-pill no-loan">
                        <span className="status-icon">ℹ️</span>
                        <span className="status-text">No Loan</span>
                      </span>
                    )}
                  </td>
                  <td>{e.annualContribution ? `$${e.annualContribution.toLocaleString()}` : "N/A"}</td>
                  <td>{e.employerMatch ? `$${e.employerMatch.toLocaleString()}` : "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {paginatedData.totalPages > 1 && (
          <div className="pagination">
            <button 
              className="pagination-button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!paginatedData.hasPrevPage}
            >
              Previous
            </button>
            
            <div className="pagination-info">
              Page {currentPage} of {paginatedData.totalPages}
            </div>
            
            <button 
              className="pagination-button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!paginatedData.hasNextPage}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Insights Modal */}
      {showInsights && (
        <div className="insights-modal-overlay" onClick={() => setShowInsights(false)}>
          <div className="insights-modal" onClick={(e) => e.stopPropagation()}>
            <div className="insights-modal-header">
              <h2>📊 Employee Data Insights</h2>
              <button 
                className="close-button" 
                onClick={() => setShowInsights(false)}
              >
                ✕
              </button>
            </div>
            <div className="insights-content">
              {insights ? (
                <div className="insights-data">
                  <div className="insights-section">
                    <h3>📈 Key Statistics</h3>
                    <div className="insights-grid">
                      <div className="insight-card">
                        <div className="insight-value">{insights.totalEmployees}</div>
                        <div className="insight-label">Total Employees</div>
                      </div>
                      <div className="insight-card">
                        <div className="insight-value">{insights.participationRate}%</div>
                        <div className="insight-label">Participation Rate</div>
                      </div>
                      <div className="insight-card">
                        <div className="insight-value">${insights.totalLoanAmount?.toLocaleString()}</div>
                        <div className="insight-label">Total Loan Amount</div>
                      </div>
                      <div className="insight-card">
                        <div className="insight-value">${insights.totalEmployerMatch?.toLocaleString()}</div>
                        <div className="insight-label">Total Employer Match</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="insights-section">
                    <h3>💡 AI-Generated Insights</h3>
                    <div className="insights-text">
                      {insights.insights && insights.insights.length > 0 ? (
                        insights.insights.map((insight, index) => (
                          <div key={index} className="insight-item">
                            <div className="insight-icon">💡</div>
                            <div className="insight-text">{insight}</div>
                          </div>
                        ))
                      ) : (
                        <div className="insight-item">
                          <div className="insight-icon">ℹ️</div>
                          <div className="insight-text">No insights available at this time.</div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="insights-section">
                    <h3>🎯 Recommendations</h3>
                    <div className="insights-text">
                      {insights.recommendations && insights.recommendations.length > 0 ? (
                        insights.recommendations.map((recommendation, index) => (
                          <div key={index} className="insight-item">
                            <div className="insight-icon">🎯</div>
                            <div className="insight-text">{recommendation}</div>
                          </div>
                        ))
                      ) : (
                        <div className="insight-item">
                          <div className="insight-icon">ℹ️</div>
                          <div className="insight-text">No recommendations available at this time.</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="loading-insights">
                  <div className="loading-spinner"></div>
                  <p>Generating insights...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Secure File Share Modal */}
      {showSecureFileShare && (
        <SecureFileShare 
          onClose={() => setShowSecureFileShare(false)}
          authToken="demo-token" // You may want to pass actual auth token
        />
      )}
    </div>
  );
}

