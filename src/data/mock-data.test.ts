import { describe, expect, it } from "vitest";

import { KB_ARTICLES } from "./mock/knowledge";
import { TICKET_CATEGORIES } from "./mock/reference";

describe("knowledge base mock data", () => {
  it("gives every article a category that exists in the ticket categories", () => {
    const ids = new Set(TICKET_CATEGORIES.map((c) => c.id));
    const orphans = KB_ARTICLES.filter((a) => !ids.has(a.categoryId)).map(
      (a) => `${a.id}:${a.categoryId}`,
    );
    expect(orphans).toEqual([]);
  });
});
