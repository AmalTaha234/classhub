// The ClassHub mark: an open book in a teal tile, and the name.
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-ink" lang="en">
      <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-teal to-teal-deep text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" />
        </svg>
      </span>
      ClassHub
    </span>
  );
}
