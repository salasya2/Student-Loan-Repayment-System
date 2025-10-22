import React, { memo, useMemo } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts'

const COLORS = ['#22c55e', '#6b7280', '#e5e7eb'] // green, gray, light gray
const BLUE = '#3b82f6'
const GREEN = '#22c55e'

export const ParticipationPie = memo(({ counts }) => {
  const data = useMemo(() => [
    { name: 'Opted In', value: counts.optedIn },
    { name: 'Not Opted In', value: counts.notOptedIn },
    { name: 'No Loan', value: counts.noLoan },
  ], [counts.optedIn, counts.notOptedIn, counts.noLoan]);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Program Participation</h3>
        <p>Employee enrollment breakdown</p>
      </div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie 
              data={data} 
              dataKey="value" 
              nameKey="name" 
              innerRadius={60} 
              outerRadius={90} 
              paddingAngle={2}
            >
              {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-color" style={{background: COLORS[0]}}></span>
          Opted In: {counts.optedIn}
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{background: COLORS[1]}}></span>
          Not Opted In: {counts.notOptedIn}
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{background: COLORS[2]}}></span>
          No Loan: {counts.noLoan}
        </div>
      </div>
    </div>
  )
});

ParticipationPie.displayName = 'ParticipationPie';

export const ContributionsBar = memo(({ rows }) => {
  const data = useMemo(() => 
    rows
      .filter(e => e.hasLoan)
      .map(e => ({
        name: e.name.split(' ')[0],
        Employee: e.annualContribution || 0,
        'Employer Match': e.employerMatch || 0,
      })), [rows]);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Annual Contributions</h3>
        <p>Employee vs Employer contributions</p>
      </div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 6000]} ticks={[0, 1500, 3000, 4500, 6000]} />
            <Tooltip />
            <Legend />
            <Bar dataKey="Employee" fill={BLUE} radius={[6,6,0,0]} />
            <Bar dataKey="Employer Match" fill={GREEN} radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-color" style={{background: BLUE}}></span>
          Employee
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{background: GREEN}}></span>
          Employer Match
        </div>
      </div>
    </div>
  )
});

ContributionsBar.displayName = 'ContributionsBar';
