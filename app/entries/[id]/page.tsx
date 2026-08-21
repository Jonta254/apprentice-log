"use client";
import { use, useState } from "react";
import Link from "next/link";
import { AppShell } from "../../components/app-shell";
import { EntryForm } from "../../components/entry-form";
import { useAppData } from "../../components/data-provider";
import { formatHours } from "../../lib/progress";
export default function EntryPage({params}:{params:Promise<{id:string}>}){
 const {id}=use(params); const {data,loaded}=useAppData(); const [editing,setEditing]=useState(false);
 if(!loaded)return <AppShell title="Work entry"><p role="status">Loading entry...</p></AppShell>;
 const entry=data?.entries.find((item)=>item.id===id); if(!entry)return <AppShell title="Entry not found"><p>This entry is not available in this browser.</p><Link href="/entries">Return to entries</Link></AppShell>;
 if(editing)return <AppShell title="Edit work entry" eyebrow={entry.reference}><EntryForm existing={entry}/></AppShell>;
 return <AppShell title={entry.task} eyebrow={entry.reference} actions={<button className="button" onClick={()=>setEditing(true)}>Edit entry</button>}><article className="entry-detail panel"><div className="detail-summary"><span className={`status status-${entry.status}`}>{entry.status}</span><strong>{formatHours(entry.durationMinutes/60)}</strong><span>{entry.workDate}</span><span>{entry.site||"Site not recorded"}</span></div><h2>Work record</h2><dl><div><dt>Responsibility</dt><dd>{entry.responsibility||"Not recorded"}</dd></div><div><dt>Method, tools and materials</dt><dd>{entry.methods||"Not recorded"}</dd></div><div><dt>Safety checks</dt><dd>{entry.safety||"Not recorded"}</dd></div><div><dt>Learning</dt><dd>{entry.learning||"Not recorded"}</dd></div></dl><h2>Entry history</h2><ol className="history-list">{entry.history.slice().reverse().map((event)=><li key={event.id}><strong>{event.action.replaceAll("-"," ")}</strong><span>{new Date(event.occurredAt).toLocaleString()} · version {event.contentVersion}</span>{event.note&&<p>{event.note}</p>}</li>)}</ol></article></AppShell>;
}
