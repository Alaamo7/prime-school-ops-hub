import { describe, expect, it } from "vitest";

import { buildSampleTickets } from "@/data/mock/tickets";
import { monthKey, parseDate } from "./dates";

describe("date helpers", () => {
  it("treats missing values as no date instead of 1970", () => {
    expect(parseDate(null)).toBeNull();
    expect(parseDate(undefined)).toBeNull();
    expect(parseDate("")).toBeNull();
    expect(parseDate(0)).toBeNull();
  });

  it("treats malformed values as no date", () => {
    expect(parseDate("not a date")).toBeNull();
  });

  it("parses ISO timestamps", () => {
    expect(parseDate("2026-11-17T10:00:00.000Z")?.toISOString()).toBe("2026-11-17T10:00:00.000Z");
  });

  it("uses the school time zone for month boundaries", () => {
    // 23:30 UTC on 31 Oct is already 1 Nov in Cairo (UTC+2).
    expect(monthKey(new Date("2026-10-31T23:30:00Z"), "Africa/Cairo")).toBe("2026-11");
    expect(monthKey(new Date("2026-10-31T23:30:00Z"), "UTC")).toBe("2026-10");
  });
});

describe("sample data seed", () => {
  it("builds identical tickets from the same seed time (server and browser match)", () => {
    const seed = Date.UTC(2026, 10, 17, 10);
    expect(buildSampleTickets(seed)).toEqual(buildSampleTickets(seed));
  });

  it("dates sample tickets relative to the seed, never near 1970", () => {
    const seed = Date.UTC(2026, 10, 17, 10);
    const years = buildSampleTickets(seed).map((t) => new Date(t.createdAt).getUTCFullYear());
    expect(Math.min(...years)).toBe(2026);
  });
});
