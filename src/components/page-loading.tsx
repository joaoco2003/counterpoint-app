export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-16" role="status">
      <p className="animate-pulse text-muted">{label}</p>
    </div>
  );
}
