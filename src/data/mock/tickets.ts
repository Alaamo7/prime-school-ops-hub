import type { Activity, ActivityType, Ticket, TicketPriority, TicketStatus } from "@/types/desk";
import { computeDueAt } from "@/lib/ticket-rules";

const HOUR = 3_600_000;
export const currentSeedTime = () => Math.floor(Date.now() / HOUR) * HOUR;

type Row = [
  number,
  string,
  string,
  string,
  string,
  string,
  string,
  TicketPriority,
  TicketStatus,
  string | null,
  string | null,
  number,
  number?,
];
const rows: Row[] = [
  [
    1047,
    "Projector in the lab shows no signal",
    "The test display shows no signal from the wall connection.",
    "dev-requester",
    "dev-science",
    "dev-lab",
    "classroom",
    "high",
    "in_progress",
    "dev-tech",
    null,
    3,
  ],
  [
    1046,
    "Cannot sign in to learning portal",
    "Account appears locked after a password reset.",
    "dev-requester",
    "dev-science",
    "dev-lab",
    "accounts",
    "high",
    "open",
    null,
    null,
    2,
  ],
  [
    1045,
    "Wi-Fi drops in the activity hall",
    "Devices lose connection during scheduled sessions.",
    "dev-requester",
    "dev-science",
    "dev-lab",
    "network",
    "medium",
    "in_progress",
    "dev-tech",
    null,
    20,
  ],
  [
    1044,
    "طابعة معمل التطوير لا تستجيب",
    "تظهر رسالة خطأ عند إرسال مستند تجريبي للطباعة.",
    "dev-requester",
    "dev-science",
    "dev-lab",
    "printing",
    "high",
    "open",
    null,
    null,
    30,
  ],
  [
    1043,
    "Interactive display touch not responding",
    "The test display responds to its pen but not touch.",
    "dev-requester",
    "dev-science",
    "dev-lab",
    "classroom",
    "medium",
    "pending",
    "dev-tech",
    null,
    52,
  ],
];

export function buildSampleTickets(seedTime: number): Ticket[] {
  return rows.map(
    ([
      num,
      subject,
      description,
      requesterId,
      departmentId,
      locationId,
      categoryId,
      priority,
      status,
      assigneeId,
      assetId,
      created,
      resolved,
    ]) => {
      const createdAt = new Date(seedTime - created * HOUR).toISOString();
      const resolvedAt =
        resolved === undefined ? null : new Date(seedTime - resolved * HOUR).toISOString();
      return {
        id: `TCK-${num}`,
        schoolId: "00000000-0000-4000-8000-000000000001",
        subject,
        description,
        requesterId,
        departmentId,
        locationId,
        categoryId,
        priority,
        status,
        assigneeId,
        assetId,
        createdAt,
        updatedAt: resolvedAt ?? createdAt,
        dueAt: computeDueAt(createdAt, priority),
        resolvedAt,
      };
    },
  );
}

export function buildSampleActivity(tickets: Ticket[]): Activity[] {
  return tickets
    .map((ticket) => ({
      id: `${ticket.id}-c`,
      ticketId: ticket.id,
      actorId: ticket.requesterId,
      type: "created" as ActivityType,
      at: ticket.createdAt,
    }))
    .sort((a, b) => b.at.localeCompare(a.at));
}
