"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createId, entryReference, type WorkEntry } from "../lib/data-model";
import { editEntry, submitEntry } from "../lib/entry-transitions";
import { useAppData } from "./data-provider";

function newEntry(): WorkEntry {
  const now = new Date().toISOString(), id = createId("entry");
  return { id, reference: entryReference(id), workDate: now.slice(0,10), task: "", site: "", durationMinutes: 60, category: "", classification: "on-the-job", responsibility: "", methods: "", safety: "", learning: "", challenge: "", resolution: "", improvement: "", supportRequired: false, notes: "", competencyIds: [], evidence: [], status: "draft", contentVersion: 1, reviews: [], history: [{ id:createId("history"), action:"created", toStatus:"draft", occurredAt:now, contentVersion:1 }], createdAt:now, updatedAt:now };
}
export function EntryForm({ existing }: { existing?: WorkEntry }) {
  const { data, save } = useAppData();
  const router = useRouter();
  const initial = useMemo(() => existing ?? newEntry(), [existing]);
  const [entry, setEntry] = useState(initial);
  const [message, setMessage] = useState("");
  const framework = data?.frameworks.find((item) => item.active) ?? data?.frameworks[0];
  const update = <K extends keyof WorkEntry>(key: K, value: WorkEntry[K]) => setEntry((current) => ({ ...current, [key]: value }));
  function persist(submit: boolean) {
    if (!data) return;
    if (!entry.task.trim() || !entry.workDate || entry.durationMinutes <= 0) { setMessage("Add a work date, task and a duration greater than zero."); return; }
    let nextEntry = existing ? editEntry(existing, entry) : entry;
    if (submit) nextEntry = submitEntry(nextEntry);
    const exists = data.entries.some((item) => item.id === nextEntry.id);
    if (save({ ...data, entries: exists ? data.entries.map((item) => item.id === nextEntry.id ? nextEntry : item) : [nextEntry, ...data.entries] })) { setMessage(submit ? "Entry submitted for review." : "Draft saved."); router.push(`/entries/${nextEntry.id}`); }
  }
  return <form className="entry-form" onSubmit={(event) => { event.preventDefault(); persist(false); }} noValidate>
    {message && <p className="form-message" role="alert">{message}</p>}
    <section className="panel form-section"><div className="section-head"><div><span className="form-step">01</span><h2>Work details</h2></div><p>Describe one useful block of practical work.</p></div><div className="form-grid">
      <label><span>Work date *</span><input type="date" required value={entry.workDate} onChange={(e)=>update("workDate",e.target.value)} /></label>
      <label><span>Duration (minutes) *</span><input type="number" min="1" required value={entry.durationMinutes} onChange={(e)=>update("durationMinutes",Number(e.target.value))} /></label>
      <label className="wide"><span>Task or activity *</span><input required value={entry.task} onChange={(e)=>update("task",e.target.value)} placeholder="e.g. Tested final sub-circuits before energising" /></label>
      <label><span>Site or location</span><input value={entry.site} onChange={(e)=>update("site",e.target.value)} /></label>
      <label><span>Learning classification</span><select value={entry.classification} onChange={(e)=>update("classification",e.target.value as WorkEntry["classification"])}><option value="on-the-job">On the job</option><option value="off-the-job">Off the job</option><option value="custom">Custom</option></select></label>
    </div></section>
    <section className="panel form-section"><div className="section-head"><div><span className="form-step">02</span><h2>Method and reflection</h2></div><p>Enough detail for someone else to understand your contribution.</p></div><div className="form-grid">
      <label className="wide"><span>What were you responsible for?</span><textarea rows={3} value={entry.responsibility} onChange={(e)=>update("responsibility",e.target.value)} /></label>
      <label className="wide"><span>Method, tools and materials</span><textarea rows={4} value={entry.methods} onChange={(e)=>update("methods",e.target.value)} /></label>
      <label className="wide"><span>Safety checks and controls</span><textarea rows={3} value={entry.safety} onChange={(e)=>update("safety",e.target.value)} /></label>
      <label className="wide"><span>What did you learn?</span><textarea rows={3} value={entry.learning} onChange={(e)=>update("learning",e.target.value)} /></label>
    </div></section>
    <section className="panel form-section"><div className="section-head"><div><span className="form-step">03</span><h2>Competency evidence</h2></div><p>Select only competencies this entry genuinely supports.</p></div><fieldset className="competency-picker"><legend className="sr-only">Competencies demonstrated</legend>{framework?.competencies.filter((item)=>item.active).map((item)=><label key={item.id}><input type="checkbox" checked={entry.competencyIds.includes(item.id)} onChange={(e)=>update("competencyIds",e.target.checked?[...entry.competencyIds,item.id]:entry.competencyIds.filter((id)=>id!==item.id))}/><span><strong>{item.code}</strong>{item.title}</span></label>)}</fieldset></section>
    <div className="sticky-actions"><button className="button" type="submit">Save draft</button><button className="button primary" type="button" onClick={()=>persist(true)}>Submit for review</button></div>
  </form>;
}
