"use client";
import Link from "next/link";
import { ArrowRight, Clock3, FileCheck2, Hourglass, Plus } from "lucide-react";
import { AppShell } from "../components/app-shell";
import { EmptyState } from "../components/empty-state";
import { useAppData } from "../components/data-provider";
import { approvedHours, formatHours, progressPercent, totalHours } from "../lib/progress";
export default function DashboardPage() {
  const { data, loaded } = useAppData();
  if (!loaded || !data) return <AppShell title="Overview"><p role="status">Loading your records...</p></AppShell>;
  const pending = data.entries.filter((entry) => entry.status === "submitted").length;
  return <AppShell title={data.profile.name ? `Welcome back, ${data.profile.name.split(" ")[0]}` : "Your apprenticeship overview"} eyebrow="Workspace" actions={<Link className="button primary" href="/entries/new"><Plus />Record work</Link>}>
    <section className="metric-grid" aria-label="Progress summary">
      <article className="metric-card"><Clock3 /><span>Total recorded</span><strong>{formatHours(totalHours(data.entries))}</strong><small>Target {formatHours(data.settings.targetHours)}</small></article>
      <article className="metric-card"><FileCheck2 /><span>Approved time</span><strong>{formatHours(approvedHours(data.entries))}</strong><small>Supervisor-confirmed entries</small></article>
      <article className="metric-card"><Hourglass /><span>Awaiting review</span><strong>{pending}</strong><small>{pending === 1 ? "entry" : "entries"} submitted</small></article>
    </section>
    <section className="panel progress-panel"><div><p className="eyebrow">Recorded time</p><h2>{progressPercent(data)}% of your current target</h2></div><div className="progress-track" role="progressbar" aria-label="Hours progress" aria-valuenow={progressPercent(data)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progressPercent(data)}%` }} /></div><p>Targets are configurable and are not a claim about any apprenticeship standard.</p></section>
    {data.entries.length === 0 ? <EmptyState title="No work entries yet" message="Start with one specific task. You can keep it as a draft until the record is ready to submit." /> : <section className="panel"><div className="section-head"><div><p className="eyebrow">Recent activity</p><h2>Latest work entries</h2></div><Link className="text-link" href="/entries">View all <ArrowRight /></Link></div><div className="entry-list">{data.entries.slice(0,5).map((entry) => <Link href={`/entries/${entry.id}`} key={entry.id} className="entry-row"><div><strong>{entry.task}</strong><span>{entry.workDate} - {entry.site || "Site not recorded"}</span></div><span className={`status status-${entry.status}`}>{entry.status}</span><b>{formatHours(entry.durationMinutes / 60)}</b></Link>)}</div></section>}
  </AppShell>;
}
