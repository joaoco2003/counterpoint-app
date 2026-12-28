import "server-only";
import { env } from "@/lib/env";
import { createMockEngines } from "./mock";
import type { AiEngines } from "./types";

export type * from "./types";

let engines: AiEngines | undefined;

/**
 * The single entry point for every AI call in the app (PRD 10).
 * Only mock engines exist until the model research task picks real models;
 * a real implementation of `AiEngines` will be selected here by `AI_MODE`.
 */
export function ai(): AiEngines {
  if (!engines) {
    const { AI_MODE, MOCK_STREAM_DELAY_MS } = env();
    switch (AI_MODE) {
      case "mock":
        engines = createMockEngines({ streamDelayMs: MOCK_STREAM_DELAY_MS });
        break;
    }
  }
  return engines;
}
