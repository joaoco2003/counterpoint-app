import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import type { Metadata } from "next";
import { DIFFICULTIES, DIFFICULTY_IDS, PERSONAS, PERSONA_IDS, TOPIC_SUGGESTIONS } from "@/modules/ai-debate-engine";
import { MAX_OPINION_CHARS } from "@/modules/debate";
import { NewDebateFlow } from "./new-debate-flow";

export const metadata: Metadata = { title: "Start a debate" };

export default function NewDebatePage(props: PageProps<"/debate/new">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewDebatePageContent {...props} />
    </Suspense>
  );
}

async function NewDebatePageContent(props: PageProps<"/debate/new">) {
  const { opinion } = await props.searchParams;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <NewDebateFlow
        initialOpinion={typeof opinion === "string" ? opinion.slice(0, MAX_OPINION_CHARS) : ""}
        maxOpinionChars={MAX_OPINION_CHARS}
        topics={[...TOPIC_SUGGESTIONS]}
        personas={PERSONA_IDS.map((id) => ({
          id,
          name: PERSONAS[id].name,
          tagline: PERSONAS[id].tagline,
          description: PERSONAS[id].description,
        }))}
        difficulties={DIFFICULTY_IDS.map((id) => ({ id, ...DIFFICULTIES[id] }))}
      />
    </div>
  );
}
