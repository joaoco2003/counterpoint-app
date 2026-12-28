import type { AiEngines, AiUsage } from "../types";
import { buildMockRebuttal, streamWords } from "./debate";
import { buildMockEvaluation } from "./evaluation";
import { mockAnalyzeThesis } from "./thesis";

const estimateTokens = (text: string) => Math.ceil(text.length / 4);

function usage(model: string, input: string, output: string): AiUsage {
  return { model, tokensIn: estimateTokens(input), tokensOut: estimateTokens(output), estimatedCost: 0 };
}

export function createMockEngines(options: { streamDelayMs: number }): AiEngines {
  return {
    mode: "mock",

    async analyzeThesis(opinion) {
      const result = mockAnalyzeThesis(opinion);
      return { result, usage: usage("mock-thesis", opinion, JSON.stringify(result)) };
    },

    streamRebuttal(request) {
      const text = buildMockRebuttal(request);
      const input = request.instructions + request.transcript.map((m) => m.content).join("\n");
      let finish: (u: AiUsage) => void = () => {};
      const done = new Promise<AiUsage>((resolve) => (finish = resolve));
      async function* textStream() {
        yield* streamWords(text, options.streamDelayMs);
        finish(usage(`mock-${request.personaId}`, input, text));
      }
      return { textStream: textStream(), usage: done };
    },

    async evaluate(request) {
      const output = buildMockEvaluation(request);
      const input = request.rubric + request.transcript.map((m) => m.content).join("\n");
      return { output, usage: usage("mock-evaluator", input, JSON.stringify(output)) };
    },
  };
}
