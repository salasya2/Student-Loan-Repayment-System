import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer
} from "recharts";

export default function EmployeeStats({ employees }){
  const participation = [
    { name: "Opted In", value: employees.filter(e=>e.optedIn === true).length },
    { name: "Not Opted In", value: employees.filter(e=>e.hasLoan === true && e.optedIn !== true).length },
    { name: "No Loan", value: employees.filter(e=>e.hasLoan !== true).length },
  ];

  const contrib = employees
    .filter(e=>e.hasLoan === true)
    .map(e=>({ 
      name: e.name || "Unknown", 
      Employee: e.annualContribution || 0, 
      Match: e.employerMatch || 0 
    }));

  const COLORS = ["#22c55e", "#9ca3af", "#e5e7eb"]; // green, gray, light gray

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 grid-gap">
      <div className="card p-5">
        <div className="section-title mb-1">Program Participation</div>
        <div className="section-sub mb-4">Employee enrollment breakdown</div>
        <div style={{width:"100%", height:260}}>
          <ResponsiveContainer>
            <PieChart>
              <Pie dataKey="value" data={participation} innerRadius={60} outerRadius={90} paddingAngle={3}>
                {participation.map((entry, idx)=>(
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <div className="section-title mb-1">Annual Contributions</div>
        <div className="section-sub mb-4">Employee vs Employer contributions</div>
        <div style={{width:"100%", height:260}}>
          <ResponsiveContainer>
            <BarChart data={contrib}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Employee" fill="#3b82f6" />
              <Bar dataKey="Match" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
