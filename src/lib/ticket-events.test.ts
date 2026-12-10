import { describe, expect, it } from "vitest";
import {
  activityFromEvents,
  eventChange,
  newestEvents,
  type ActivitySourceEvent,
  type TicketEvent,
} from "./ticket-events";

const base: TicketEvent = {
  id: "e1",
  school_id: "s",
  ticket_id: "T",
  actor_id: "a",
  action: "created",
  from_status: null,
  to_status: null,
  from_assignee_id: null,
  to_assignee_id: null,
  from_priority: null,
  to_priority: null,
  created_at: "2026-12-01T10:00:00Z",
  actor_name: "Actor",
  from_assignee_name: null,
  to_assignee_name: null,
};

describe("ticket event mapping", () => {
  it("has no change pair for created", () => expect(eventChange(base)).toBeNull());
  it("maps status changes", () =>
    expect(
      eventChange({
        ...base,
        action: "status_changed",
        from_status: "open",
        to_status: "in_progress",
      }),
    ).toEqual({ kind: "status", from: "open", to: "in_progress" }));
  it("maps assignments to names, falling back to ids", () => {
    expect(
      eventChange({ ...base, action: "assigned", to_assignee_id: "u2", to_assignee_name: "Tech" }),
    ).toEqual({ kind: "assignee", from: null, to: "Tech" });
    expect(eventChange({ ...base, action: "assigned", to_assignee_id: "u2" })).toEqual({
      kind: "assignee",
      from: null,
      to: "u2",
    });
  });
  it("maps priority changes", () =>
    expect(
      eventChange({
        ...base,
        action: "priority_changed",
        from_priority: "low",
        to_priority: "high",
      }),
    ).toEqual({ kind: "priority", from: "low", to: "high" }));
  it("orders newest first", () => {
    expect(
      newestEvents([base, { ...base, id: "e2", created_at: "2026-12-02T10:00:00Z" }]).map(
        (e) => e.id,
      ),
    ).toEqual(["e2", "e1"]);
  });
});

describe("activityFromEvents", () => {
  const events = [
    { id: "e3", ticket_id: "TCK-1", actor_id: "a1", action: "status_changed", to_status: "resolved", created_at: "2026-12-08T12:00:00.000Z" },
    { id: "e2", ticket_id: "TCK-1", actor_id: "a2", action: "assigned", to_status: null, created_at: "2026-12-08T11:00:00.000Z" },
    { id: "e1", ticket_id: "TCK-1", actor_id: "a1", action: "created", to_status: null, created_at: "2026-12-08T10:00:00.000Z" },
  ];

  it("keeps the event order it is given", () => {
    expect(activityFromEvents(events).map((row) => row.id)).toEqual(["e3", "e2", "e1"]);
  });

  it("carries the new status only for status changes", () => {
    const rows = activityFromEvents(events);
    expect(rows.map((row) => row.event_type)).toEqual(["status_changed", "assigned", "created"]);
    expect(rows.map((row) => row.changes)).toEqual([
      { status: "resolved" },
      {},
      {},
    ]);
  });

  it("drops actions outside the activity vocabulary", () => {
    const rows = activityFromEvents([
      { id: "p1", ticket_id: "TCK-1", actor_id: "a1", action: "priority_changed", to_status: null, created_at: "2026-12-08T13:00:00.000Z" },
      ...events,
    ]);
    expect(rows.map((row) => row.id)).toEqual(["e3", "e2", "e1"]);
  });

  it("ignores a status change with no target status", () => {
    const [row] = activityFromEvents([{ ...events[0], to_status: null } as ActivitySourceEvent]);
    expect(row?.changes).toEqual({});
  });
});
