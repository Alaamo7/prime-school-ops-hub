import type { Activity, Ticket, TicketPriority, TicketStatus } from "@/types/desk";
import { computeDueAt } from "@/lib/ticket-rules";

/**
 * Sample timestamps are relative to a "seed time" so the data always looks recent.
 * Never read the clock at module scope: on Cloudflare Workers Date.now() is 0 outside a
 * request (dates showed as 1969/1970), and server/browser would disagree (hydration errors).
 * The seed comes from the root route loader, so SSR and the browser build identical data.
 */
const HOUR = 3_600_000;

/** Current time rounded down to the hour — call inside a request/handler, never at module scope. */
export const currentSeedTime = () => Math.floor(Date.now() / HOUR) * HOUR;

type Row = [
  num: number,
  subject: string,
  description: string,
  requesterId: string,
  departmentId: string,
  locationId: string,
  categoryId: string,
  priority: TicketPriority,
  status: TicketStatus,
  assigneeId: string | null,
  assetId: string | null,
  createdHoursAgo: number,
  resolvedHoursAgo?: number,
];

const rows: Row[] = [
  [1047, "Projector in room 2.14 shows no signal", "The Epson projector powers on but shows 'No Signal' from the HDMI wall plate. Tried two laptops. Year 10 maths lesson at 10:00.", "u08", "math", "main-2", "classroom", "high", "in_progress", "u06", "a03", 3],
  [1046, "Cannot log in to the student information system", "Getting 'account locked' after the password reset this morning. Need access to enter attendance.", "u11", "admissions", "admin-office", "accounts", "high", "open", null, null, 2],
  [1045, "Wi-Fi drops in the Sports Hall", "Tablets lose connection every few minutes during PE classes. Started after the weekend.", "u12", "pe", "sports-hall", "network", "medium", "in_progress", "u05", "a11", 20],
  [1044, "الطابعة في غرفة المعلمين لا تطبع", "الطابعة تظهر رسالة انحشار ورق رغم عدم وجود ورق عالق. نحتاج طباعة أوراق الامتحان اليوم.", "u09", "arabic", "main-1", "printing", "high", "open", null, "a05", 30],
  [1043, "Interactive display touch not responding", "The ActivPanel in Year 3 responds to the pen but not to finger touch on the left half.", "u10", "primary", "primary-wing", "classroom", "medium", "on_hold", "u06", "a04", 52],
  [1042, "Request: install GeoGebra on lab PCs", "Please install GeoGebra Classic on all Computer Lab A stations before next week's unit.", "u08", "math", "comp-lab-a", "software", "low", "in_progress", "u04", null, 40],
  [1041, "Outlook keeps asking for password", "Outlook on my laptop prompts for my password every hour, even after entering it.", "u15", "languages", "main-1", "email", "medium", "resolved", "u04", "a17", 70, 60],
  [1040, "Finance workstation very slow", "The PC takes 10+ minutes to boot and the accounting software freezes when exporting reports.", "u13", "finance", "admin-office", "hardware", "high", "in_progress", "u03", "a08", 26],
  [1039, "New staff account for substitute teacher", "Please create a temporary account for Ms. Aya Fathy (Science) starting Sunday, with Teams and LMS access.", "u07", "science", "sci-lab3", "accounts", "medium", "resolved", "u04", null, 96, 80],
  [1038, "Library scanner saves blank PDFs", "Scan-to-email from the Canon MFP sends empty PDF files.", "u14", "library", "library", "printing", "low", "open", null, "a06", 58],
  [1037, "Station 12 in Computer Lab A won't boot", "Black screen with a blinking cursor. Other stations are fine.", "u08", "math", "comp-lab-a", "hardware", "medium", "on_hold", "u03", "a16", 120],
  [1036, "Auditorium sound system humming", "Loud hum from the speakers when the projector is on. Concert rehearsal on Thursday.", "u17", "arts", "auditorium", "classroom", "high", "resolved", "u06", "a15", 140, 128],
  [1035, "Shared drive folder missing for Science", "The 'Science – Assessments' folder disappeared from the S: drive.", "u07", "science", "sci-lab3", "software", "critical", "closed", "u01", "a13", 170, 167],
  [1034, "لا يمكن الوصول إلى منصة التعلم", "تظهر رسالة خطأ 403 عند محاولة فتح صفحة المقرر من حساب المعلم.", "u09", "arabic", "main-1", "accounts", "medium", "resolved", "u04", null, 190, 176],
  [1033, "Email bouncing from parents' domain", "Messages from several parent addresses are being rejected as spam.", "u11", "admissions", "admin-office", "email", "high", "closed", "u05", null, 215, 205],
  [1032, "Laptop battery swelling", "Laptop lid does not close properly and the trackpad is raised. Laptop is currently switched off.", "u12", "pe", "sports-hall", "hardware", "critical", "resolved", "u03", "a20", 240, 237],
  [1031, "iPad cart unit 04 not charging", "Unit 04 shows no charging icon when placed in the cart.", "u10", "primary", "primary-wing", "hardware", "low", "closed", "u03", "a09", 260, 200],
  [1030, "Teams meeting audio echo in boardroom", "Remote participants hear strong echo during board meetings.", "u16", "administration", "admin-office", "classroom", "medium", "resolved", "u06", null, 300, 270],
  [1029, "Request: second monitor for admissions", "Requesting a second monitor to handle the enrolment season workload.", "u11", "admissions", "admin-office", "hardware", "low", "closed", "u03", "a07", 330, 260],
  [1028, "VPN not connecting from home", "Need remote access to the finance system during the holiday period.", "u13", "finance", "admin-office", "network", "medium", "resolved", "u05", null, 360, 340],
  [1027, "Chemistry lab PC needs data logger driver", "Vernier data logger is not recognised on the lab PC.", "u07", "science", "sci-lab3", "software", "medium", "closed", "u04", "a01", 400, 380],
  [1026, "Password reset for student accounts (Year 3)", "Six students forgot their passwords after the break. List attached to the email.", "u10", "primary", "primary-wing", "accounts", "low", "resolved", "u04", null, 420, 400],
  [1025, "Wi-Fi slow on Main Building floor 2", "Pages load very slowly in classrooms 2.10–2.16 between 9:00 and 11:00.", "u08", "math", "main-2", "network", "high", "closed", "u05", "a12", 450, 430],
  [1024, "Printer driver missing on new laptop", "Cannot print to the staffroom printer from the newly issued laptop.", "u15", "languages", "main-1", "printing", "low", "resolved", "u03", "a17", 470, 455],
];

export function buildSampleTickets(seedTime: number): Ticket[] {
  const hoursAgo = (h: number) => new Date(seedTime - h * HOUR).toISOString();
  return rows.map(
  ([num, subject, description, requesterId, departmentId, locationId, categoryId, priority, status, assigneeId, assetId, created, resolved]) => {
    const createdAt = hoursAgo(created);
    const resolvedAt = resolved !== undefined ? hoursAgo(resolved) : null;
    return {
      id: `TCK-${num}`,
      schoolId: "sch-001",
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
      updatedAt: resolvedAt ?? hoursAgo(Math.max(0, created - 1)),
      dueAt: computeDueAt(createdAt, priority),
      resolvedAt,
    };
  },
  );
}

/** Activity feed derived from the tickets so it always matches them. */
export function buildSampleActivity(tickets: Ticket[]): Activity[] {
  return tickets.flatMap((t) => {
  const events: Activity[] = [
    { id: `${t.id}-c`, ticketId: t.id, actorId: t.requesterId, type: "created", at: t.createdAt },
  ];
  if (t.assigneeId) {
    events.push({
      id: `${t.id}-a`,
      ticketId: t.id,
      actorId: "u02",
      type: "assigned",
      at: new Date(new Date(t.createdAt).getTime() + HOUR / 2).toISOString(),
    });
  }
  if (t.status === "in_progress" || t.status === "on_hold") {
    events.push({
      id: `${t.id}-s`,
      ticketId: t.id,
      actorId: t.assigneeId ?? "u02",
      type: "status_changed",
      toStatus: t.status,
      at: t.updatedAt,
    });
  }
  if (t.resolvedAt && t.assigneeId) {
    events.push({
      id: `${t.id}-r`,
      ticketId: t.id,
      actorId: t.assigneeId,
      type: "resolved",
      at: t.resolvedAt,
    });
  }
  return events;
  }).sort((a, b) => b.at.localeCompare(a.at));
}

/** Monthly totals for the previous months (the current month is counted from the live tickets). */
export const MONTHLY_HISTORY: { monthsAgo: number; created: number; resolved: number }[] = [
  { monthsAgo: 5, created: 58, resolved: 54 },
  { monthsAgo: 4, created: 71, resolved: 66 },
  { monthsAgo: 3, created: 49, resolved: 51 },
  { monthsAgo: 2, created: 83, resolved: 77 },
  { monthsAgo: 1, created: 76, resolved: 79 },
];
