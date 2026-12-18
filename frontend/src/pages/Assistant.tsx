import { useState } from "react";
import { Bot,Send } from "lucide-react";
import { api } from "../services/api";

export default function Assistant(){
 const [prompt,setPrompt]=useState("");const [messages,setMessages]=useState<any[]>([]);
 async function send(e:React.FormEvent){e.preventDefault();if(!prompt.trim())return;const question=prompt;setPrompt("");setMessages(m=>[...m,{role:"user",text:question}]);try{const {data}=await api.post("/api/ai/chat",{prompt:question});setMessages(m=>[...m,{role:"ai",text:data.response}])}catch{setMessages(m=>[...m,{role:"ai",text:"The assistant could not reach the backend."}])}}
 async function report(){const {data}=await api.post("/api/ai/report",{prompt:"Generate a concise operational report with priorities and risks.",report_type:"operations-report"});setMessages(m=>[...m,{role:"ai",text:data.content}])}
 return <><div className="page-title"><div><h1>AI Network Assistant</h1><p>Gemini-assisted analysis of structured simulated metrics</p></div><button className="secondary" onClick={report}>Generate report</button></div>
 <section className="chat card"><div className="messages">{messages.length===0&&<div className="empty"><Bot/><h3>Ask about network health</h3><p>Try “Why might latency be increasing?”</p></div>}{messages.map((m,i)=><div key={i} className={`message ${m.role}`}>{m.text}</div>)}</div>
 <form onSubmit={send}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask for analysis or recommendations"/><button className="primary" aria-label="Send"><Send size={18}/></button></form></section></>;
}
