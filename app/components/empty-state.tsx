import Link from "next/link";
import { ClipboardList } from "lucide-react";

export function EmptyState({ title, message, href = "/entries/new", action = "Record first entry" }: { title: string; message: string; href?: string; action?: string }) {
  return <section className="empty-state"><ClipboardList aria-hidden="true" /><h2>{title}</h2><p>{message}</p><Link className="button primary" href={href}>{action}</Link></section>;
}
