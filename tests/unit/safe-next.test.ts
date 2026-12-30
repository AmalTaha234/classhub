// The return address after sign-in must stay on FoodDash.
import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext", () => {
  it("keeps a path on this site", () => {
    expect(safeNext("/orders")).toBe("/orders");
    expect(safeNext("/partner?tab=new")).toBe("/partner?tab=new");
  });

  it("refuses another website", () => {
    expect(safeNext("https://evil.example")).toBeUndefined();
    expect(safeNext("//evil.example")).toBeUndefined();
    expect(safeNext("/\\evil.example")).toBeUndefined();
  });

  it("refuses an empty value", () => {
    expect(safeNext(undefined)).toBeUndefined();
    expect(safeNext("")).toBeUndefined();
  });
});
