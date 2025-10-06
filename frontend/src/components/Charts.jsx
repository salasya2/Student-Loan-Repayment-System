import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts'

const COLORS = ['#22c55e', '#9ca3af', '#e5e7eb'] // green, gray, light gray
const BLUE = '#3b82f6'
const GREEN = '#22c55e'

export function ParticipationPie({ counts }) {
  const data = [
    { name: 'Opted In', value: counts.optedIn },
    { name: 'Not Opted In', value: counts.notOptedIn },
    { name: 'No Loan', value: counts.noLoan },
  ]

  return (
    <div className="rounded-2xl border bg-white p-5">
      <div className="font-semibold mb-1">Program Participation</div>
      <div className="text-sm text-gray-500 mb-4">Employee enrollment breakdown</div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={2}>
              {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-gray-600">
        <div className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm" style={{background:COLORS[0]}}/>Opted In: {counts.optedIn}</div>
        <div className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm" style={{background:COLORS[1]}}/>Not Opted In: {counts.notOptedIn}</div>
        <div className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm" style={{background:COLORS[2]}}/>No Loan: {counts.noLoan}</div>
      </div>
    </div>
  )
}

export function ContributionsBar({ rows }) {
  const data = rows
    .filter(e => e.hasLoan)
    .map(e => ({
      name: e.name.split(' ')[0],
      Employee: e.annualContribution,
      'Employer Match': e.employerMatch,
    }))

  return (
    <div className="rounded-2xl border bg-white p-5">
      <div className="font-semibold mb-1">Annual Contributions</div>
      <div className="text-sm text-gray-500 mb-4">Employee vs Employer contributions</div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="Employee" fill={BLUE} radius={[6,6,0,0]} />
            <Bar dataKey="Employer Match" fill={GREEN} radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
