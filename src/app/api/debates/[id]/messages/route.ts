import { z } from "zod";
import { DebateError, retryOpponentReply, sendUserMessage, type DebateErrorCode } from "@/modules/debate";
import { getViewer } from "@/modules/identity";

const BodySchema = z.union([z.object({ content: z.string() }), z.object({ retry: z.literal(true) })]);

const STATUS: Record<DebateErrorCode, number> = {
  not_found: 404,
  not_active: 409,
  invalid_message: 400,
  cap_reached: 409,
  awaiting_reply: 409,
  nothing_to_retry: 409,
  too_short_to_review: 409,
};

/**
 * POST { content } saves the user's argument and streams the opponent's reply as text.
 * POST { retry: true } re-streams a reply that failed to arrive.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/debates/[id]/messages">) {
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return Response.json({ error: "No session." }, { status: 401 });

  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  try {
    const stream =
      "retry" in body.data
        ? await retryOpponentReply(viewer.userId, id)
        : await sendUserMessage(viewer.userId, id, body.data.content);
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof DebateError) {
      return Response.json({ error: error.message, code: error.code }, { status: STATUS[error.code] });
    }
    throw error;
  }
}
