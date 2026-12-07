import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TicketEventTimeline } from "@/components/desk/TicketEventTimeline";
import { I18nProvider } from "@/i18n/I18nProvider";
import type { TicketEvent } from "@/lib/ticket-events";

const event = (over: Partial<TicketEvent>): TicketEvent => ({ id: "e", school_id: "s", ticket_id: "T", actor_id: "a", action: "created", from_status: null, to_status: null,
  from_assignee_id: null, to_assignee_id: null, from_priority: null, to_priority: null, created_at: "2026-12-01T10:00:00Z",
  actor_name: "Mona Requester", from_assignee_name: null, to_assignee_name: null, ...over });
const events = [
  event({ id: "1" }),
  event({ id: "2", action: "assigned", actor_name: "Iris Manager", to_assignee_id: "t", to_assignee_name: "Tariq Tech", created_at: "2026-12-02T10:00:00Z" }),
  event({ id: "3", action: "status_changed", actor_name: "Iris Manager", from_status: "open", to_status: "in_progress", created_at: "2026-12-03T10:00:00Z" }),
];

beforeEach(() => { localStorage.clear(); document.cookie = "itsd_lang=; path=/; max-age=0"; });
afterEach(cleanup);

describe("ticket event timeline", () => {
  it("renders recorded events newest first with actor, values and timestamp", () => {
    render(<I18nProvider initialLang="en"><TicketEventTimeline events={events} /></I18nProvider>);
    const items = within(screen.getByRole("list", { name: "Ticket timeline" })).getAllByRole("listitem");
    expect(items.map((i) => i.querySelector("p")?.textContent)).toEqual(["Status changed", "Technician assigned", "Ticket created"]);
    expect(items[0]).toHaveTextContent("By: Iris Manager");
    expect(items[0]).toHaveTextContent("Open → In Progress");
    expect(items[1]).toHaveTextContent("Unassigned → Tariq Tech");
    expect(items[2]?.querySelector("time")).toHaveAttribute("dateTime", "2026-12-01T10:00:00Z");
  });
  it("localizes labels in Arabic", () => {
    render(<I18nProvider initialLang="ar"><TicketEventTimeline events={events} /></I18nProvider>);
    expect(screen.getByText("تم تغيير الحالة")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("مفتوحة → قيد التنفيذ");
  });
  it("shows an empty state", () => {
    render(<I18nProvider initialLang="en"><TicketEventTimeline events={[]} /></I18nProvider>);
    expect(screen.getByText("No recorded events")).toBeInTheDocument();
  });
});