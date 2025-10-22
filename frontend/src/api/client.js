const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function handleJsonResponse(res) {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed with ${res.status}`);
  }
  return res.json();
}

export async function uploadEmployees(file) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${BASE_URL}/employees/upload`, { method: "POST", body: fd });
  return handleJsonResponse(res);
}

export async function listEmployees() {
  const res = await fetch(`${BASE_URL}/employees`);
  return handleJsonResponse(res);
}

export async function getEmployeeByEmail(email) {
  const res = await fetch(`${BASE_URL}/employees/by-email/${encodeURIComponent(email)}`);
  return handleJsonResponse(res);
}

export async function optIn(employeeId, annualContribution, employerMatch) {
  const res = await fetch(`${BASE_URL}/employees/${employeeId}/opt-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ annualContribution, employerMatch })
  });
  return handleJsonResponse(res);
}

export async function optInByEmail(email, annualContribution, employerMatch) {
  const res = await fetch(`${BASE_URL}/employees/by-email/${encodeURIComponent(email)}/opt-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ annualContribution, employerMatch })
  });
  return handleJsonResponse(res);
}

export async function chat(messages, annualContribution, employerMatch, loanAmount = 0) {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      messages: messages,
      loanAmount: loanAmount || 0,
      annualContribution: annualContribution || 0,
      employerMatch: employerMatch || 0
    })
  });
  return handleJsonResponse(res);
}

export async function getInsights(employees) {
  const res = await fetch(`${BASE_URL}/insights`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ employees: employees })
  });
  return handleJsonResponse(res);
}


