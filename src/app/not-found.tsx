import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">We couldn&apos;t find that</h1>
      <p className="text-muted">It may belong to another browser, or the link is wrong.</p>
      <Link href="/debate/new" className="self-start font-semibold text-accent hover:underline">
        Start a new debate
      </Link>
    </div>
  );
}
