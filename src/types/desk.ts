/**
 * Domain model for the service desk.
 * Shapes mirror the planned database tables (one row per record, foreign keys by id),
 * and every school-owned record carries `schoolId` so more schools can be added later.
 */

export type Lang = "en" | "ar";
export type Localized = Record<Lang, string>;

export type Role = "admin" | "supervisor" | "technician" | "requester";

export type TicketStatus = "open" | "in_progress" | "on_hold" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "critical";
export type AssetStatus = "in_use" | "in_stock" | "in_repair" | "retired";

export interface School {
  id: string;
  name: Localized;
  timeZone: string;
}

export interface Department {
  id: string;
  name: Localized;
}

export interface Location {
  id: string;
  name: Localized;
}

export interface TicketCategory {
  id: string;
  name: Localized;
}

export interface AssetCategory {
  id: string;
  name: Localized;
}

export interface User {
  id: string;
  schoolId: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string;
  jobTitle: Localized;
  active: boolean;
}

export interface Ticket {
  id: string;
  schoolId: string;
  subject: string;
  description: string;
  requesterId: string;
  departmentId: string;
  locationId: string;
  categoryId: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigneeId: string | null;
  assetId: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  dueAt: string; // ISO, derived from SLA target for the priority
  resolvedAt: string | null;
}

export interface Asset {
  id: string;
  schoolId: string;
  tag: string;
  name: string;
  categoryId: string;
  brand: string;
  model: string;
  serialNumber: string;
  departmentId: string;
  locationId: string;
  assignedUserId: string | null;
  status: AssetStatus;
}

export type ActivityType = "created" | "assigned" | "status_changed" | "resolved";

export interface Activity {
  id: string;
  ticketId: string;
  actorId: string;
  type: ActivityType;
  toStatus?: TicketStatus;
  at: string; // ISO
}

export interface KbArticle {
  id: string;
  categoryId: string;
  title: Localized;
  summary: Localized;
  steps: Localized[];
  updatedAt: string;
  views: number;
}
