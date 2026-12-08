import type {
  AssetCategory,
  Department,
  Location,
  School,
  TicketCategory,
  TicketPriority,
} from "@/types/desk";

export const SCHOOL: School = {
  id: "00000000-0000-4000-8000-000000000001",
  name: { en: "Development School", ar: "مدرسة التطوير" },
  timeZone: "Africa/Cairo",
};

/** Resolution targets in hours, used to calculate each ticket's due date. */
export const SLA_HOURS: Record<TicketPriority, { response: number; resolution: number }> = {
  critical: { response: 1, resolution: 4 },
  high: { response: 2, resolution: 8 },
  medium: { response: 4, resolution: 24 },
  low: { response: 8, resolution: 72 },
};

export const DEPARTMENTS: Department[] = [
  { id: "dev-it", name: { en: "IT", ar: "تقنية المعلومات" } },
  { id: "dev-science", name: { en: "Science", ar: "العلوم" } },
  { id: "dev-arabic", name: { en: "Arabic", ar: "اللغة العربية" } },
  { id: "dev-math", name: { en: "Mathematics", ar: "الرياضيات" } },
  { id: "dev-admin", name: { en: "Administration", ar: "الإدارة" } },
  { id: "dev-library", name: { en: "Library", ar: "المكتبة" } },
];

export const LOCATIONS: Location[] = [
  { id: "dev-lab", name: { en: "Development Lab", ar: "معمل التطوير" } },
  { id: "dev-library-loc", name: { en: "Library", ar: "المكتبة" } },
  { id: "dev-admin-bldg", name: { en: "Administration Building", ar: "مبنى الإدارة" } },
  { id: "dev-classrooms", name: { en: "Classrooms Wing", ar: "مبنى الفصول" } },
];

export const TICKET_CATEGORIES: TicketCategory[] = [
  { id: "hardware", name: { en: "Hardware", ar: "الأجهزة" } },
  { id: "software", name: { en: "Software", ar: "البرمجيات" } },
  { id: "network", name: { en: "Network & Wi-Fi", ar: "الشبكة والواي فاي" } },
  { id: "printing", name: { en: "Printing", ar: "الطباعة" } },
  { id: "accounts", name: { en: "Accounts & Access", ar: "الحسابات والصلاحيات" } },
  { id: "classroom", name: { en: "Classroom Technology", ar: "تقنيات الفصول" } },
];

export const ASSET_CATEGORIES: AssetCategory[] = [
  { id: "laptop", name: { en: "Laptop", ar: "حاسب محمول" } },
  { id: "desktop", name: { en: "Desktop", ar: "حاسب مكتبي" } },
  { id: "projector", name: { en: "Projector", ar: "جهاز عرض" } },
  { id: "display", name: { en: "Interactive Display", ar: "شاشة تفاعلية" } },
  { id: "printer", name: { en: "Printer", ar: "طابعة" } },
  { id: "tablet", name: { en: "Tablet", ar: "جهاز لوحي" } },
];
