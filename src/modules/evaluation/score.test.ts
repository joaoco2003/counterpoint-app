import { describe, expect, it } from "vitest";
import { computeOverallScore } from "./score";

const dims = (...scores: number[]) =>
  scores.map((score, i) => ({ name: "logical_consistency" as const, score, explanation: String(i) }));

describe("computeOverallScore", () => {
  it("is the average of the dimensions × 20 (PRD 6.1)", () => {
    expect(computeOverallScore(dims(5, 5, 5, 5, 5))).toBe(100);
    expect(computeOverallScore(dims(1, 1, 1, 1, 1))).toBe(20);
    expect(computeOverallScore(dims(3, 4, 2, 5, 3))).toBe(68);
  });

  it("rounds to a whole number", () => {
    expect(Number.isInteger(computeOverallScore(dims(3, 3, 3, 3, 4)))).toBe(true);
  });
});
