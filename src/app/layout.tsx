import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Counterpoint: Challenge your beliefs", template: "%s · Counterpoint" },
  description:
    "Put your opinions to the test. Debate AI opponents, challenge your assumptions and discover how to become a better thinker.",
  openGraph: {
    title: "Counterpoint: Challenge your beliefs. Sharpen your thinking.",
    description: "Debate AI opponents and get honest feedback on how well you argue.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-border">
          <nav className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Counter<span className="text-accent">point</span>
            </Link>
            <Link
              href="/debate/new"
              className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink hover:brightness-110"
            >
              Start a debate
            </Link>
          </nav>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-border">
          <p className="mx-auto w-full max-w-5xl px-4 py-4 text-xs text-muted">
            Debates and evaluations are AI-generated formative feedback, not an objective measure. During development,
            AI replies are placeholders.
          </p>
        </footer>
      </body>
    </html>
  );
}
