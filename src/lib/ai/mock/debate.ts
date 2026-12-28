import type { Difficulty, PersonaId, RebuttalRequest } from "../types";

/**
 * Canned, persona-specific rebuttals. They are placeholders until real models are
 * chosen, but they follow the PRD's persona rules (5.3) so the product can be
 * built, tested and demoed end to end. `{quote}` is replaced with a fragment of
 * the user's last message so replies visibly respond to what was said.
 */
const MOVES: Record<PersonaId, string[]> = {
  skeptic: [
    'You say "{quote}". What\'s the evidence for that? A specific example would help me take it seriously.',
    "Let's slow down on \"{quote}\". That rests on an assumption you haven't stated: that what's true in the cases you have in mind is true in general. Why should I accept that?",
    'I notice a tension. Earlier you framed this as a general rule, but "{quote}" sounds like an exception. Which is it?',
    "How would you know if you were wrong about this? What observation would change your mind?",
    'Suppose I grant "{quote}". Does your conclusion actually follow, or is there a step missing in between?',
  ],
  devils_advocate: [
    'I\'ll take the other side. "{quote}" ignores the people for whom the opposite is true, and there are plenty of them. Why should your experience outweigh theirs?',
    'Even if "{quote}" holds, the costs of your position are bigger than the benefits. Weigh them against each other and tell me why yours wins.',
    "Here's the strongest case against you: the trend you're describing is already reversing, and your argument depends on it continuing.",
    "You're treating this as settled, but reasonable people land on the opposite side for good reasons. Answer their best argument, not the weakest one.",
    "I'm not convinced. Take \"{quote}\" to its logical end and it leads somewhere you probably don't want to defend.",
  ],
  fact_checker: [
    "\"{quote}\" sounds like a factual claim. What's the source? I can't verify it from here, so I'm treating it as unverified for now.",
    'Let\'s separate fact from opinion. Which part of "{quote}" could be measured, and which part is your judgement?',
    'That\'s a generalisation. "Most" or "always" needs data behind it. Without a number, the claim is weaker than it sounds.',
    "Correlation isn't causation. Even if both things you describe are true, what shows one causes the other?",
    'Your argument would need independent verification on one point in particular: "{quote}". What would that check look like?',
  ],
};

const ACKNOWLEDGEMENTS: Record<PersonaId, string> = {
  skeptic: "That's a fair point, and better supported than before.",
  devils_advocate: "Fine, I'll grant you that one.",
  fact_checker: "That's a more careful claim, and I can accept it as stated.",
};

const EXPERT_FOLLOW_UPS: Record<PersonaId, string> = {
  skeptic: "And be precise: what exactly do you mean by the key term in your thesis?",
  devils_advocate: "Also consider the second-order effects, which usually cut against positions like yours.",
  fact_checker: "Note too that the base rate matters here, and you haven't mentioned it.",
};

function quoteFrom(text: string): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const fragment = words
    .slice(0, 9)
    .join(" ")
    .replace(/[.,;:!?]+$/, "");
  return words.length > 9 ? `${fragment}…` : fragment;
}

/** A message counts as supported when it gives a reason, an example or a number. */
export function looksSupported(text: string): boolean {
  return /\b(because|for example|for instance|e\.g\.|study|studies|data|research|evidence|percent)\b|\d/i.test(text);
}

function simplify(sentence: string, difficulty: Difficulty): string {
  if (difficulty !== "beginner") return sentence;
  // Beginner: keep only the first sentence of each move.
  const first = sentence.match(/^.*?[.?!](\s|$)/);
  return (first?.[0] ?? sentence).trim();
}

export function buildMockRebuttal(request: RebuttalRequest): string {
  const userMessages = request.transcript.filter((m) => m.sender === "user");
  const last = userMessages.at(-1);
  if (!last) throw new Error("A rebuttal needs at least one user message.");

  const turn = userMessages.length - 1;
  const moves = MOVES[request.personaId];
  const move = (moves[turn % moves.length] ?? "").replaceAll("{quote}", quoteFrom(last.content));

  const parts: string[] = [];
  if (turn > 0 && looksSupported(last.content)) parts.push(ACKNOWLEDGEMENTS[request.personaId]);
  parts.push(simplify(move, request.difficulty));
  if (request.difficulty === "expert") parts.push(EXPERT_FOLLOW_UPS[request.personaId]);
  return parts.join(" ");
}

/** Splits text into word-sized chunks and yields them, optionally with a delay. */
export async function* streamWords(text: string, delayMs: number): AsyncGenerator<string> {
  const chunks = text.match(/\S+\s*/g) ?? [];
  for (const chunk of chunks) {
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    yield chunk;
  }
}
