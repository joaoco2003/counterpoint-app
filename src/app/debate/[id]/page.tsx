import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DIFFICULTIES, PERSONAS } from "@/modules/ai-debate-engine";
import { getDebate, MAX_MESSAGE_CHARS, MAX_USER_MESSAGES } from "@/modules/debate";
import { getViewer } from "@/modules/identity";
import { DebateChat } from "./debate-chat";

export const metadata: Metadata = { title: "Debate" };

export default function DebatePage(props: PageProps<"/debate/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Loading your debate…" />}>
      <DebatePageContent {...props} />
    </Suspense>
  );
}

async function DebatePageContent(props: PageProps<"/debate/[id]">) {
  const { id } = await props.params;
  const viewer = await getViewer();
  if (!viewer) notFound();
  const found = await getDebate(viewer.userId, id);
  if (!found) notFound();
  if (found.debate.status !== "active") redirect(`/debate/${id}/report`);

  const persona = PERSONAS[found.debate.personaId];
  return (
    <DebateChat
      debateId={id}
      thesis={found.debate.clarifiedThesis}
      personaName={persona.name}
      personaTagline={persona.tagline}
      difficultyLabel={DIFFICULTIES[found.debate.difficulty].label}
      maxMessageChars={MAX_MESSAGE_CHARS}
      maxUserMessages={MAX_USER_MESSAGES}
      initialMessages={found.messages.map((m) => ({
        id: m.id,
        sender: m.sender,
        content: m.content,
        sequenceNumber: m.sequenceNumber,
      }))}
    />
  );
}
