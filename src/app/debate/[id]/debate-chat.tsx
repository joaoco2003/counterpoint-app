"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { endDebateAction } from "../actions";

interface ChatMessage {
  id: string;
  sender: "user" | "opponent";
  content: string;
  sequenceNumber: number;
}

interface Props {
  debateId: string;
  thesis: string;
  personaName: string;
  personaTagline: string;
  difficultyLabel: string;
  maxMessageChars: number;
  maxUserMessages: number;
  initialMessages: ChatMessage[];
}

export function DebateChat(props: Props) {
  const { debateId, thesis, personaName, personaTagline, difficultyLabel, maxMessageChars, maxUserMessages } = props;
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(props.initialMessages);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ending, startEnding] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  const userCount = messages.filter((m) => m.sender === "user").length;
  const busy = streaming !== null || ending;
  const awaitingReply = messages.at(-1)?.sender === "user" && streaming === null;
  const capReached = userCount >= maxUserMessages;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streaming]);

  async function requestReply(body: { content: string } | { retry: true }) {
    setError(null);
    setStreaming("");
    try {
      const response = await fetch(`/api/debates/${debateId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as { error?: string; code?: string } | null;
        if (data?.code === "not_active") return router.push(`/debate/${debateId}/report`);
        throw new Error(data?.error ?? "Something went wrong. Try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setStreaming(text);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          sender: "opponent",
          content: text.trim(),
          sequenceNumber: (prev.at(-1)?.sequenceNumber ?? 0) + 1,
        },
      ]);
      // The server ends the debate automatically when the safety cap is reached.
      if (userCount + ("content" in body ? 1 : 0) >= maxUserMessages) router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The reply didn't arrive. Try again.");
    } finally {
      setStreaming(null);
    }
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setDraft("");
    setMessages((prev) => [
      ...prev,
      { id: `local-${Date.now()}`, sender: "user", content, sequenceNumber: (prev.at(-1)?.sequenceNumber ?? 0) + 1 },
    ]);
    await requestReply({ content });
  }

  function end() {
    setError(null);
    startEnding(async () => {
      const result = await endDebateAction(debateId);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 py-4 backdrop-blur">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted">You&apos;re defending</p>
          <h1 className="truncate font-semibold" title={thesis}>
            {thesis}
          </h1>
          <p className="text-sm text-muted">
            vs <span className="text-accent">{personaName}</span> · {difficultyLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={end}
          disabled={busy || userCount === 0}
          className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-accent disabled:opacity-50"
        >
          {ending ? "Ending…" : "End debate and review"}
        </button>
      </header>

      <ol className="flex flex-1 flex-col gap-4 py-6" aria-live="polite">
        {messages.length === 0 && (
          <li className="rounded-lg border border-dashed border-border p-5 text-muted">
            <p className="font-semibold text-foreground">{personaName}</p>
            <p className="text-sm">{personaTagline}</p>
            <p className="mt-3 text-sm">
              Make your opening argument. Why do you believe it? Give reasons and examples.
            </p>
          </li>
        )}
        {messages.map((message) => (
          <Bubble key={message.id} sender={message.sender} personaName={personaName} content={message.content} />
        ))}
        {streaming !== null && (
          <Bubble sender="opponent" personaName={personaName} content={streaming || "…"} pending />
        )}
        <div ref={bottomRef} />
      </ol>

      <div className="sticky bottom-0 border-t border-border bg-background/95 py-4 backdrop-blur">
        {error && (
          <p role="alert" className="mb-3 text-sm text-danger">
            {error}{" "}
            {awaitingReply && (
              <button type="button" onClick={() => requestReply({ retry: true })} className="font-semibold underline">
                Retry
              </button>
            )}
          </p>
        )}
        {capReached ? (
          <p className="text-sm text-muted">
            You&apos;ve reached the message limit for this debate. Time for your review.
          </p>
        ) : (
          <form onSubmit={send} className="flex flex-col gap-2">
            <label htmlFor="argument" className="sr-only">
              Your argument
            </label>
            <textarea
              id="argument"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={maxMessageChars}
              rows={3}
              disabled={busy || awaitingReply}
              placeholder={userCount === 0 ? "Make your opening argument…" : "Respond to your opponent…"}
              className="w-full resize-none rounded-lg border border-border bg-surface p-3 placeholder:text-muted/60 focus:border-accent focus:outline-none disabled:opacity-60"
            />
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                {draft.length}/{maxMessageChars} · Enter to send, Shift+Enter for a new line
              </span>
              <button
                type="submit"
                disabled={busy || awaitingReply || draft.trim().length === 0}
                className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:brightness-110 disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Bubble({
  sender,
  personaName,
  content,
  pending = false,
}: {
  sender: "user" | "opponent";
  personaName: string;
  content: string;
  pending?: boolean;
}) {
  const mine = sender === "user";
  return (
    <li className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
      <span className="text-xs text-muted">{mine ? "You" : personaName}</span>
      <p
        className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 ${
          mine ? "bg-accent/15 text-foreground" : "border border-border bg-surface"
        } ${pending ? "opacity-90" : ""}`}
        data-testid={mine ? "user-message" : pending ? "opponent-streaming" : "opponent-message"}
        aria-busy={pending}
      >
        {content}
      </p>
    </li>
  );
}
