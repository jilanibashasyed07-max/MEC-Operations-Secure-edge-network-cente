import { useState } from "react";
import { Sparkles,Send } from "lucide-react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { PageHeader } from "../components/DesignSystem";

export default function Assistant(){
 const [prompt,setPrompt]=useState("");const [messages,setMessages]=useState<any[]>([]);
 const [sending,setSending]=useState(false);const [generating,setGenerating]=useState(false);
 const [error,setError]=useState("");
 async function send(e:React.FormEvent){
  e.preventDefault();if(!prompt.trim()||sending)return;
  const question=prompt.trim();setPrompt("");setError("");setSending(true);setMessages(m=>[...m,{role:"user",text:question}]);
  try{const {data}=await api.post("/api/ai/chat",{prompt:question});setMessages(m=>[...m,{role:"ai",text:data.response}])}
  catch(reason){setPrompt(question);setError(apiErrorMessage(reason,"The assistant could not complete the request."))}
  finally{setSending(false)}
 }
 async function report(){
  if(generating)return;
  setError("");setGenerating(true);
  try{const {data}=await api.post("/api/ai/report",{prompt:"Generate a concise operational report with priorities and risks.",report_type:"operations-report"});setMessages(m=>[...m,{role:"ai",text:data.content}])}
  catch(reason){setError(apiErrorMessage(reason,"Report generation failed."))}
  finally{setGenerating(false)}
 }
 return <><PageHeader title="AI Network Assistant" description="Gemini-assisted analysis of structured simulated metrics" actions={<button className="secondary" onClick={report} disabled={generating}><Sparkles size={16}/>{generating?"Generating...":"Generate report"}</button>}/>
 {error&&<div className="alert error" role="alert">{error}</div>}
 <section className="chat card"><div className="messages">{messages.length===0&&<div className="empty"><Sparkles/><h3>Ask about network health</h3><p>Try “Why might latency be increasing?”</p></div>}{messages.map((m,i)=><div key={i} className={`message ${m.role}`}>{m.text}</div>)}</div>
 <form onSubmit={send}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask for analysis or recommendations" disabled={sending}/><button className="primary" aria-label="Send" disabled={sending||!prompt.trim()}>{sending?"Sending...":<Send size={18}/>}</button></form></section></>;
}
