import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LoginScreen from "./components/LoginScreen.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import EmployeeDashboard from "./components/EmployeeDashboard.jsx";
import { listEmployees, getEmployeeByEmail } from "./api/client.js";
import simpleAuth from "./services/simpleAuth.js";

// Simple demo data used for both dashboards
const demoEmployees = [
  { id:"1", name:"Sarah Johnson",  email:"sarah.j@company.com",  salary:75000, hasLoan:true,  loanAmount:45000, optedIn:true,  annualContribution:3000, employerMatch:3000 },
  { id:"2", name:"Michael Chen",   email:"michael.c@company.com",salary:82000, hasLoan:true,  loanAmount:52000, optedIn:true,  annualContribution:4000, employerMatch:4000 },
  { id:"3", name:"Emily Rodriguez",email:"emily.r@company.com",  salary:68000, hasLoan:true,  loanAmount:38000, optedIn:false, annualContribution:0,    employerMatch:0    },
  { id:"4", name:"David Park",     email:"david.p@company.com",  salary:91000, hasLoan:true,  loanAmount:61000, optedIn:true,  annualContribution:5000, employerMatch:5000 },
  { id:"5", name:"Ruthvik Dutt",   email:"ruthvik7203@gmail.com",salary:75000, hasLoan:true,  loanAmount:35000, optedIn:false, annualContribution:0,    employerMatch:0    },
];

export default function App(){
  const [authenticatedUser, setAuthenticatedUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [currentEmployee, setCurrentEmployee] = useState(null);
  const [loading, setLoading] = useState(true);


  // Initialize authentication and load data
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const isAuth = await simpleAuth.initialize();
        if (isAuth && simpleAuth.user) {
          setAuthenticatedUser(simpleAuth.user);
          console.log('User authenticated, loading employees...');
          console.log('User role check:', {
            isAuthenticated: simpleAuth.isAuthenticated(),
            isAdmin: simpleAuth.isAdmin(),
            isEmployee: simpleAuth.isEmployee(),
            userRole: simpleAuth.getUserRole(),
            userGroups: simpleAuth.user.groups,
            user: simpleAuth.user
          });
          await loadEmployees();
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        // Clear any invalid stored data
        localStorage.removeItem('cognito_user');
        simpleAuth.user = null;
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Load employees from backend
  const loadEmployees = async () => {
    try {
      console.log('Loading employees from database...');
      const employeesData = await listEmployees();
      console.log('Loaded employees from database:', employeesData.length);
      setEmployees(employeesData);
      
      // For admin users, we don't need to set currentEmployee
      if (simpleAuth.isAdmin()) {
        console.log('Admin user - no current employee needed');
        return;
      }
      
      // For employee users, find their specific data
      const userEmail = simpleAuth.getUserEmail();
      console.log('🔍 Looking for employee data for email:', userEmail);
      console.log('🔍 User role:', simpleAuth.getUserRole());
      console.log('🔍 Is employee:', simpleAuth.isEmployee());
      
      if (userEmail) {
        try {
          // Try to get user-specific employee data from database
          console.log('📡 Querying database for employee with email:', userEmail);
          const userEmployee = await getEmployeeByEmail(userEmail);
          if (userEmployee) {
            setCurrentEmployee(userEmployee);
            console.log('✅ Found user-specific employee data from database:', userEmployee);
            return;
          } else {
            console.log('❌ No employee found in database for email:', userEmail);
          }
        } catch (err) {
          console.log('❌ Error querying database for user-specific data:', err);
          if (err.message.includes('404')) {
            console.log('📝 Employee data not found in database. This could mean:');
            console.log('   1. No employee data has been uploaded yet');
            console.log('   2. Your email is not in the employee database');
            console.log('   3. Contact HR to add your information to the system');
          }
          console.log('🔄 Trying to find in all employees as fallback');
        }
        
        // Fallback: find in all employees
        const userEmployee = employeesData.find(emp => emp.email === userEmail);
        if (userEmployee) {
          setCurrentEmployee(userEmployee);
          console.log('✅ Found employee data in all employees:', userEmployee);
        } else {
          console.log('❌ No employee data found for user email:', userEmail);
          console.log('📝 This means:');
          console.log('   1. Your email is not in the employee database');
          console.log('   2. Contact HR to add your information to the system');
          console.log('   3. Or use demo data for testing');
          
          // Create a placeholder employee for users not in database
          const placeholderEmployee = {
            id: 'placeholder',
            name: simpleAuth.getUserName(),
            email: userEmail,
            salary: 0,
            hasLoan: false,
            loanAmount: 0,
            optedIn: false,
            annualContribution: 0,
            employerMatch: 0,
            isPlaceholder: true
          };
          setCurrentEmployee(placeholderEmployee);
          console.log('📋 Created placeholder employee data:', placeholderEmployee);
        }
      }
    } catch (err) {
      console.error("Failed to load employees from database:", err);
      // Fallback to demo data
      console.log('Falling back to demo data');
      setEmployees(demoEmployees);
      
      // Try to find demo employee by email or use first one
      const userEmail = simpleAuth.getUserEmail();
      const userEmployee = demoEmployees.find(emp => emp.email === userEmail);
      
      if (userEmployee) {
        setCurrentEmployee(userEmployee);
        console.log('Found demo employee data for user:', userEmployee);
      } else {
        setCurrentEmployee(demoEmployees[0]);
        console.log('Using first demo employee as fallback');
      }
    }
  };

  // Handle logout
  const handleLogout = () => {
    console.log('Handling logout...');
    setAuthenticatedUser(null);
    setEmployees([]);
    setCurrentEmployee(null);
    simpleAuth.signOut();
  };

  const handleEmployeeOptIn = (updatedEmployee) => {
    if (!currentEmployee) return;
    
    console.log('Updating employee data:', updatedEmployee);
    
    // Update the employees list with the new employee data
    setEmployees(prev => {
      const updated = prev.map(e => 
        e.id === currentEmployee.id
          ? { ...e, ...updatedEmployee }
          : e
      );
      console.log('Updated employees list:', updated);
      return updated;
    });
    
    // Update the current employee with the new data
    setCurrentEmployee(updatedEmployee);
    console.log('Updated current employee:', updatedEmployee);
  };

  const handleCSVUpload = (newEmployees) => setEmployees(newEmployees);

  // Show loading screen while initializing
  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <h2>Initializing...</h2>
          <p>Please wait while we set up your application.</p>
        </div>
      </div>
    );
  }

  // Callback component for OAuth handling
  const CallbackPage = () => {
    const [status, setStatus] = useState('Processing authentication...');
    
    useEffect(() => {
      const handleCallback = async () => {
        try {
          setStatus('Processing OAuth callback...');
          const isAuth = await simpleAuth.initialize();
          if (isAuth) {
            setStatus('Authentication successful! Redirecting...');
            // Redirect to main page after successful authentication
            setTimeout(() => {
              window.location.href = '/';
            }, 1000);
          } else {
            setStatus('Authentication failed. Redirecting to login...');
            setTimeout(() => {
              window.location.href = '/';
            }, 2000);
          }
        } catch (error) {
          console.error('Callback error:', error);
          setStatus('Authentication error. Redirecting to login...');
          setTimeout(() => {
            window.location.href = '/';
          }, 2000);
        }
      };
      
      handleCallback();
    }, []);
    
    return (
      <div className="callback-page">
        <div className="callback-content">
          <div className="loading-spinner"></div>
          <h2>{status}</h2>
          <p>Please wait while we complete your authentication.</p>
        </div>
      </div>
    );
  };

  return (
    <Router>
      <div className="app-container">
        <Routes>
          {/* OAuth callback route */}
          <Route path="/callback" element={<CallbackPage />} />
          
          {/* Main application routes */}
          <Route 
            path="/*" 
            element={
              !simpleAuth.isAuthenticated() ? (
                <LoginScreen onSignIn={() => simpleAuth.signIn()} />
              ) : simpleAuth.isAdmin() ? (
                <AdminDashboard
                  employees={employees}
                  onUploadCSV={handleCSVUpload}
                  onLogout={handleLogout}
                  user={{
                    email: simpleAuth.getUserEmail(),
                    name: simpleAuth.getUserName(),
                    role: simpleAuth.getUserRole(),
                    groups: simpleAuth.user?.groups || []
                  }}
                />
              ) : (
                <EmployeeDashboard
                  employee={currentEmployee}
                  onOptIn={handleEmployeeOptIn}
                  onLogout={handleLogout}
                  user={{
                    email: simpleAuth.getUserEmail(),
                    name: simpleAuth.getUserName(),
                    role: simpleAuth.getUserRole(),
                    groups: simpleAuth.user?.groups || []
                  }}
                />
              )
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}
