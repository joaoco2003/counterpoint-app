import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";

export interface Viewer {
  userId: string;
  isAnonymous: boolean;
}

/** The signed-in or anonymous visitor for this request, or null if they have no session yet. */
export async function getViewer(): Promise<Viewer | null> {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const isAnonymous = Boolean((session.user as { isAnonymous?: boolean | null }).isAnonymous);
  return { userId: session.user.id, isAnonymous };
}

/**
 * The current visitor, creating an anonymous identity (and its cookie) if needed.
 * Call only from a Server Action or Route Handler, where cookies can be written.
 */
export async function ensureViewer(): Promise<Viewer> {
  const existing = await getViewer();
  if (existing) return existing;
  const result = await auth().api.signInAnonymous({ headers: await headers() });
  if (!result?.user) throw new Error("Could not create an anonymous session.");
  return { userId: result.user.id, isAnonymous: true };
}

/** Request handler for Better Auth's own endpoints (mounted at /api/auth/[...all]). */
export function authHandler(request: Request): Promise<Response> {
  return auth().handler(request);
}
