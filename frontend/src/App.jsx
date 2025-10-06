import React, { useState } from "react";
import LoginScreen from "./components/LoginScreen.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import EmployeeDashboard from "./components/EmployeeDashboard.jsx";

// Simple demo data used for both dashboards
const demoEmployees = [
  { id:"1", name:"Sarah Johnson",  email:"sarah.j@company.com",  salary:75000, hasLoan:true,  loanAmount:45000, optedIn:true,  annualContribution:3000, employerMatch:3000 },
  { id:"2", name:"Michael Chen",   email:"michael.c@company.com",salary:82000, hasLoan:true,  loanAmount:52000, optedIn:true,  annualContribution:4000, employerMatch:4000 },
  { id:"3", name:"Emily Rodriguez",email:"emily.r@company.com",  salary:68000, hasLoan:true,  loanAmount:38000, optedIn:false, annualContribution:0,    employerMatch:0    },
  { id:"4", name:"David Park",     email:"david.p@company.com",  salary:91000, hasLoan:true,  loanAmount:61000, optedIn:true,  annualContribution:5000, employerMatch:5000 },
];

export default function App(){
  const [view, setView] = useState("login");           // 'login' | 'admin' | 'employee'
  const [employees, setEmployees] = useState(demoEmployees);
  const [currentEmployee, setCurrentEmployee] = useState(demoEmployees[0]);

  const handleLogin = (role, email) => {
    if(role === "admin") setView("admin");
    else {
      // choose Sarah by default or match on email if you want
      setCurrentEmployee(demoEmployees[0]);
      setView("employee");
    }
  };
  const handleLogout = () => setView("login");

  const handleEmployeeOptIn = (contribution, match) => {
    setEmployees(prev => prev.map(e => 
      e.id === currentEmployee.id
        ? { ...e, annualContribution:contribution, employerMatch:match, optedIn:true }
        : e
    ));
    setCurrentEmployee(prev => ({...prev, annualContribution:contribution, employerMatch:match, optedIn:true}));
  };

  const handleCSVUpload = (newEmployees) => setEmployees(newEmployees);

  return (
    <div className={view === "login" ? "app-surface" : ""}>
      {view === "login" && <LoginScreen onLogin={handleLogin} />}

      {view === "admin" && (
        <AdminDashboard
          employees={employees}
          onUploadCSV={handleCSVUpload}
          onLogout={handleLogout}
        />
      )}

      {view === "employee" && (
        <EmployeeDashboard
          employee={currentEmployee}
          onOptIn={handleEmployeeOptIn}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}
