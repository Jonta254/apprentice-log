"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "../components/app-shell";
import { EmptyState } from "../components/empty-state";
import { useAppData } from "../components/data-provider";
import { formatHours } from "../lib/progress";
export default function EntriesPage(){
 const {data,loaded}=useAppData(); const [query,setQuery]=useState(""); const [status,setStatus]=useState("all");
 if(!loaded||!data)return <AppShell title="Work entries"><p role="status">Loading entries...</p></AppShell>;
 const entries=data.entries.filter((entry)=>(status==="all"||entry.status===status)&&`${entry.task} ${entry.site} ${entry.reference}`.toLowerCase().includes(query.toLowerCase()));
 return <AppShell title="Work entries" eyebrow="Logbook" actions={<Link className="button primary" href="/entries/new"><Plus/>Record work</Link>}>
  {data.entries.length===0?<EmptyState title="Your logbook is ready" message="Record the task, your contribution, relevant safety controls and what you learned."/>:<><section className="filter-bar" aria-label="Filter entries"><label><span>Search</span><input type="search" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Task, site or reference"/></label><label><span>Status</span><select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="returned">Returned</option><option value="approved">Approved</option></select></label></section><div className="entry-list panel">{entries.length?entries.map((entry)=><Link href={`/entries/${entry.id}`} key={entry.id} className="entry-row"><div><strong>{entry.task}</strong><span>{entry.reference} · {entry.workDate} · {entry.site||"No site"}</span></div><span className={`status status-${entry.status}`}>{entry.status}</span><b>{formatHours(entry.durationMinutes/60)}</b></Link>):<p role="status">No entries match these filters.</p>}</div></>}
 </AppShell>;
}
