import React, { useRef, useState } from "react";

/**
 * Very simple CSV parser (expects headers: name,email,salary,hasLoan,loanAmount,optedIn,annualContribution,employerMatch)
 * In your real app, you can replace with Papaparse or your AI-normalizer.
 */
function parseCSV(text){
  const [headerLine, ...rows] = text.trim().split(/\r?\n/);
  const headers = headerLine.split(",").map(h=>h.trim());
  return rows.map((r, idx)=>{
    const vals = r.split(",").map(v=>v.trim());
    const obj = {};
    headers.forEach((h,i)=> obj[h] = vals[i]);
    // coerce types
    return {
      id: String(idx+1),
      name: obj.name || "",
      email: obj.email || "",
      salary: Number(obj.salary || 0),
      hasLoan: (obj.hasLoan || "true").toLowerCase() === "true",
      loanAmount: Number(obj.loanAmount || 0),
      optedIn: (obj.optedIn || "false").toLowerCase() === "true",
      annualContribution: Number(obj.annualContribution || 0),
      employerMatch: Number(obj.employerMatch || 0),
    };
  });
}

export default function CSVUploader({ onUpload, onUploadToServer }){
  const fileRef = useRef(null);
  const [error, setError] = useState("");

  const onFile = async (e)=>{
    setError("");
    const f = e.target.files?.[0];
    if(!f) return;
    try{
      if (onUploadToServer) {
        await onUploadToServer(f);
      } else {
        const text = await f.text();
        const rows = parseCSV(text);
        onUpload?.(rows);
      }
    }catch(err){
      setError("Could not parse CSV. Ensure headers and numeric values are valid.");
    }finally{
      if(fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-3">
      <input ref={fileRef} type="file" accept=".csv" onChange={onFile} />
      {error && <div className="text-red-600 text-sm">{error}</div>}
    </div>
  );
}
