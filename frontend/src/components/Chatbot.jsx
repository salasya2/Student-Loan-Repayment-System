import React, { useState } from "react";

/**
 * Demo-only chat UI. Wire this to your LLM endpoint later.
 */
export default function Chatbot({ loanAmount, annualContribution, employerMatch }){
  const [messages, setMessages] = useState([
    { role:"assistant", text:"Hi! I can help you understand how employer matching reduces your payoff time and interest." }
  ]);
  const [input, setInput] = useState("");

  const send = ()=>{
    if(!input.trim()) return;
    const next = [...messages, { role:"user", text: input.trim() }];

    // naive canned assistant reply (replace with API call)
    const total = (annualContribution + employerMatch).toLocaleString();
    const reply = `With your current annual payment of $${total}, you're on track to finish in ~6 years. Increasing your own contribution boosts the employer match (capped at $5,000) and shortens payoff even more.`;

    setMessages([...next, { role:"assistant", text: reply }]);
    setInput("");
  };

  return (
    <div className="card p-6">
      <div className="h2 mb-2">Savings Assistant</div>
      <div className="muted mb-4">Chat with AI to understand short-term and long-term impact</div>

      <div className="border rounded-lg p-3 mb-3" style={{borderColor:"var(--border)"}}>
        <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
          {messages.map((m,i)=>(
            <div key={i} className={m.role==="user"?"text-right":""}>
              <div className={`inline-block px-3 py-2 rounded-lg ${m.role==="user"?"bg-black text-white":"bg-gray-50"}`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="Ask about payoff time, interest saved, or how match works…"
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter" && send()}
        />
        <button className="btn btn--dark" onClick={send}>Send</button>
      </div>
    </div>
  );
}
