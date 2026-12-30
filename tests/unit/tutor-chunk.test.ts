import { describe, expect, it } from "vitest";
import { chunkLesson } from "@/lib/tutor/chunk";

const para = (n: number, size: number) => `Paragraph ${n}. ${"word ".repeat(size / 5)}`.trim();

describe("chunkLesson", () => {
  it("keeps a short lesson in one part that starts with the title", () => {
    const parts = chunkLesson("Loops", "A loop repeats code.\n\nfor and while are loops.");
    expect(parts).toEqual(["Loops\n\nA loop repeats code.\n\nfor and while are loops."]);
  });

  it("groups whole paragraphs, never over the limit", () => {
    const body = [1, 2, 3, 4, 5].map((n) => para(n, 300)).join("\n\n");
    const parts = chunkLesson("Functions", body, 700);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(700 + "Functions\n\n".length);
    expect(parts.join(" ")).toContain("Paragraph 5.");
  });

  it("cuts a very long paragraph at sentence ends", () => {
    const long = Array.from({ length: 30 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const parts = chunkLesson("Long", long, 200);
    expect(parts.length).toBeGreaterThan(3);
    expect(parts.every((p) => p.trim().endsWith("."))).toBe(true);
  });
});
