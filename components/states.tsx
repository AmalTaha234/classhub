// Shared empty and error states, so every page says the same thing the same way.
export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="mt-1 text-slate">{body}</p>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = { error: "bg-rose-soft text-rose", success: "bg-teal-soft text-teal-hover", info: "bg-amber-soft text-amber" };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-medium ${styles[tone]}`}>
      {children}
    </p>
  );
}
