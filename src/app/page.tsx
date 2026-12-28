import Link from "next/link";

const STEPS = [
  {
    title: "State what you believe",
    body: "Type an opinion you actually hold, or pick one of ours. If it's vague, we'll help you sharpen it.",
  },
  {
    title: "Pick your opponent",
    body: "The Skeptic, The Devil's Advocate or The Fact Checker, at Beginner, Intermediate or Expert.",
  },
  {
    title: "Argue it out",
    body: "Make your case, take the rebuttal, push back. Keep going as long as you like, then end the debate.",
  },
  {
    title: "Get your report",
    body: "A score across five dimensions, your best moments, where you struggled and how to argue it better.",
  },
];

const EXAMPLES = [
  "Social media does more harm than good.",
  "University degrees are becoming obsolete.",
  "Remote work is better than working in an office.",
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-20 px-4 py-16 sm:py-24">
      <section className="flex flex-col items-start gap-6">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Challenge your beliefs. <span className="text-accent">Sharpen your thinking.</span>
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          Put your opinions to the test. Debate AI opponents, challenge your assumptions and discover how to become a
          better thinker.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/debate/new"
            className="rounded-md bg-accent px-5 py-3 font-semibold text-accent-ink hover:brightness-110"
          >
            Start a debate
          </Link>
          <a href="#how-it-works" className="rounded-md border border-border px-5 py-3 font-semibold hover:bg-surface">
            See how it works
          </a>
        </div>
        <p className="text-sm text-muted">No account needed for your first debate.</p>
      </section>

      <section id="how-it-works" className="flex scroll-mt-20 flex-col gap-8">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-lg border border-border bg-surface p-5">
              <span className="text-sm font-semibold text-accent">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">Opinions people put to the test</h2>
        <ul className="flex flex-wrap gap-3">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <Link
                href={{ pathname: "/debate/new", query: { opinion: example } }}
                className="block rounded-full border border-border px-4 py-2 text-sm hover:border-accent"
              >
                {example}
              </Link>
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm text-muted">
          The goal isn&apos;t to win. It&apos;s to find out how strong your reasoning really is, and get better at it.
        </p>
      </section>
    </div>
  );
}
