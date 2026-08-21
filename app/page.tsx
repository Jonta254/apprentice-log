import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Download, FileText, LockKeyhole, ShieldCheck, TimerReset } from "lucide-react";
import { Brand } from "./components/brand";
const capabilities = [
  [TimerReset, "Work records", "Capture dates, time, tasks, safety notes and learning while the detail is still fresh."],
  [ClipboardCheck, "Supervisor review", "Submit entries for a clear approve-or-return decision with feedback kept beside the record."],
  [FileText, "Competency evidence", "Connect practical work to a configurable competency framework and see where evidence is thin."],
  [Download, "Portable reports", "Download your data, export CSV and prepare clean print records for a provider or assessor."],
] as const;
export default function HomePage() {
  return <div className="public-site">
    <header className="site-header"><div className="site-header-inner"><Brand /><nav aria-label="Public navigation"><a href="#how-it-works">How it works</a><a href="#for-teams">For supervisors</a><a href="#privacy">Data and privacy</a></nav><Link className="button small" href="/dashboard">Open workspace</Link></div></header>
    <main>
      <section className="hero"><div className="hero-copy"><p className="eyebrow">Practical apprenticeship records</p><h1>Keep a work record you can stand behind.</h1><p className="hero-lead">Apprentice Log helps apprentices record practical work, connect it to competencies and prepare evidence for supervisor review - without pretending every programme follows the same rules.</p><div className="hero-actions"><Link className="button primary" href="/dashboard">Open the preview <ArrowRight aria-hidden="true" /></Link><a className="text-link" href="#how-it-works">See how it works</a></div><p className="local-note"><LockKeyhole aria-hidden="true" /> Open preview. Your records are stored in this browser; no account or cloud sync is active.</p></div>
      <figure className="hero-media"><Image src="/images/electrician-panel.jpg" fill priority sizes="(max-width: 768px) 100vw, 48vw" alt="A structural electrician checks a power distribution panel during field training." /><figcaption>Electrical troubleshooting in field training. U.S. National Archives / Wikimedia Commons, public domain.</figcaption></figure></section>
      <section className="trust-strip" aria-label="Product principles"><span><CheckCircle2 />Built for real work records</span><span><ShieldCheck />Configurable standards</span><span><Download />Backup and export controls</span></section>
      <section className="section" id="how-it-works"><div className="section-intro"><p className="eyebrow">One dependable record</p><h2>From a day&apos;s work to review-ready evidence.</h2><p>Record the useful detail once, then use it across progress checks, competency conversations and reporting.</p></div><div className="capability-grid">{capabilities.map(([Icon, title, body], index) => <article key={title}><span className="step-number">0{index + 1}</span><Icon aria-hidden="true" /><h3>{title}</h3><p>{body}</p></article>)}</div></section>
      <section className="split-section" id="for-teams"><div><p className="eyebrow">For apprentices</p><h2>Make progress visible without turning every entry into paperwork.</h2><ul className="check-list"><li>Keep drafts until the record is ready</li><li>Track time and supporting evidence</li><li>See gaps across the active framework</li></ul></div><div><p className="eyebrow">For supervisors</p><h2>Review the work, not a pile of disconnected notes.</h2><ul className="check-list"><li>See submitted entries in one queue</li><li>Approve or return with clear feedback</li><li>Keep review decisions in entry history</li></ul></div></section>
      <section className="section privacy-panel" id="privacy"><div><p className="eyebrow">Honest by design</p><h2>A useful preview, with clear limits.</h2></div><div><p>This version uses local browser storage. It does not provide authentication, shared organization access, cloud uploads, notifications or a tamper-proof audit trail.</p><p>Export a backup before clearing browser data or moving devices. Production database, identity and role controls remain roadmap work.</p></div></section>
      <section className="final-cta"><h2>Start with the work you did today.</h2><p>No signup is required for the open preview.</p><Link className="button primary" href="/entries/new">Record a work entry <ArrowRight /></Link></section>
    </main>
    <footer className="site-footer"><Brand /><p>Local-first apprenticeship record keeping. Requirements must be confirmed with your employer and training provider.</p><Link href="/settings">Data controls</Link></footer>
  </div>;
}
