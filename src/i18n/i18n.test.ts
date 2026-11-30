import { describe, expect, it } from "vitest";

import { ar } from "./ar";
import { en } from "./en";

/** Flattens a dictionary to dotted paths; functions count as leaves. */
function paths(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => paths(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  it("English and Arabic define exactly the same keys", () => {
    expect(paths(ar).sort()).toEqual(paths(en).sort());
  });

  it("has no empty text", () => {
    const empty = (d: Record<string, unknown>, name: string) =>
      paths(d)
        .filter((p) => {
          const v = p.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d);
          return typeof v === "string" && v.trim() === "";
        })
        .map((p) => `${name}:${p}`);
    expect([...empty(en, "en"), ...empty(ar, "ar")]).toEqual([]);
  });

  it("does not claim AI features that do not exist yet", () => {
    expect(en.app.tagline).not.toMatch(/\bAI\b/i);
    expect(ar.app.tagline).not.toMatch(/ذكاء|ذكي/);
  });

  it("labels every ticket status in both languages", () => {
    for (const s of ["open", "in_progress", "pending", "resolved", "closed"] as const) {
      expect(en.status[s]).toBeTruthy();
      expect(ar.status[s]).toBeTruthy();
    }
  });
});
