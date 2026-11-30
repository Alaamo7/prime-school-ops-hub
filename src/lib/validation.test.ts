import { describe, expect, it } from "vitest";

import { assetSchema, ticketSchema } from "./validation";

const validTicket = {
  subject: "Projector shows no signal",
  description: "The projector in room 2.14 shows no signal from the wall plate.",
  categoryId: "classroom",
  priority: "high",
  requesterId: "u08",
  departmentId: "math",
  locationId: "main-2",
  assetId: "none",
};

const validAsset = {
  tag: "PC-0001",
  name: "Lab PC 1",
  categoryId: "computers",
  brand: "Dell",
  model: "OptiPlex 3000",
  serialNumber: "SN12345",
  departmentId: "it",
  locationId: "comp-lab-a",
  assignedUserId: "none",
  status: "in_use",
};

const firstMessage = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.error?.issues[0]?.message;

describe("ticket form validation", () => {
  it("accepts a complete ticket", () => {
    expect(ticketSchema.safeParse(validTicket).success).toBe(true);
  });

  it("rejects a too short subject or description", () => {
    expect(firstMessage(ticketSchema.safeParse({ ...validTicket, subject: "Hi" }))).toBe(
      "subjectMin",
    );
    expect(firstMessage(ticketSchema.safeParse({ ...validTicket, description: "short" }))).toBe(
      "descriptionMin",
    );
  });

  it("trims spaces before checking length", () => {
    expect(ticketSchema.safeParse({ ...validTicket, subject: "     a    " }).success).toBe(false);
  });

  it("rejects too long text", () => {
    expect(ticketSchema.safeParse({ ...validTicket, subject: "x".repeat(121) }).success).toBe(
      false,
    );
    expect(ticketSchema.safeParse({ ...validTicket, description: "x".repeat(2001) }).success).toBe(
      false,
    );
  });

  it("requires category, requester, department and location", () => {
    for (const key of ["categoryId", "requesterId", "departmentId", "locationId"] as const) {
      expect(firstMessage(ticketSchema.safeParse({ ...validTicket, [key]: "" }))).toBe("choose");
    }
  });

  it("rejects an unknown priority", () => {
    expect(ticketSchema.safeParse({ ...validTicket, priority: "urgent" }).success).toBe(false);
  });
});

describe("asset form validation", () => {
  it("accepts a complete asset", () => {
    expect(assetSchema.safeParse(validAsset).success).toBe(true);
  });

  it("requires every text field", () => {
    for (const key of ["tag", "name", "brand", "model", "serialNumber"] as const) {
      expect(firstMessage(assetSchema.safeParse({ ...validAsset, [key]: "   " }))).toBe("required");
    }
  });

  it("only allows letters, digits and dashes in the asset tag", () => {
    expect(firstMessage(assetSchema.safeParse({ ...validAsset, tag: "PC 0001" }))).toBe(
      "tagFormat",
    );
    expect(firstMessage(assetSchema.safeParse({ ...validAsset, tag: "PC_01" }))).toBe("tagFormat");
    expect(assetSchema.safeParse({ ...validAsset, tag: "Ab-12" }).success).toBe(true);
  });

  it("rejects an unknown status and an over-long tag", () => {
    expect(assetSchema.safeParse({ ...validAsset, status: "lost" }).success).toBe(false);
    expect(assetSchema.safeParse({ ...validAsset, tag: "A".repeat(31) }).success).toBe(false);
  });
});
