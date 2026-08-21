import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" href="/" aria-label="Apprentice Log home">
      <svg className="brand-mark" viewBox="0 0 40 40" role="img" aria-label="Apprentice Log mark">
        <path d="M7 32V8h17l9 9v15H7Z" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M24 8v9h9M12 25h5l3-10 3 14 2-7h4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
      {!compact && <span>Apprentice <strong>Log</strong></span>}
    </Link>
  );
}
