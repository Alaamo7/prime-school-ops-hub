import type { User } from "@/types/desk";

const u = (
  id: string,
  name: string,
  role: User["role"],
  departmentId: string,
  jobTitle: User["jobTitle"],
): User => ({
  id,
  schoolId: "00000000-0000-4000-8000-000000000001",
  name,
  email: `${id}@example.invalid`,
  role,
  departmentId,
  jobTitle,
  active: true,
});

/** Synthetic-only users for isolated UI/domain tests. Never use these as operational identities. */
export const USERS: User[] = [
  u("dev-admin", "Alex Example", "admin", "it", {
    en: "IT Administrator",
    ar: "مدير تقنية المعلومات",
  }),
  u("dev-it-manager", "Sam Example", "it_manager", "it", {
    en: "IT Manager",
    ar: "مدير مكتب الدعم",
  }),
  u("dev-tech", "Taylor Example", "technician", "it", {
    en: "IT Technician",
    ar: "فني تقنية المعلومات",
  }),
  u("dev-requester", "Jordan Example", "staff", "science", { en: "Teacher", ar: "معلم" }),
];
