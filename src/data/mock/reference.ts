import type {
  AssetCategory,
  Department,
  Location,
  School,
  TicketCategory,
  TicketPriority,
} from "@/types/desk";

export const SCHOOL: School = {
  id: "sch-001",
  name: { en: "Horizon International School", ar: "مدرسة الأفق الدولية" },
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
  { id: "it", name: { en: "IT Department", ar: "قسم تقنية المعلومات" } },
  { id: "science", name: { en: "Science", ar: "العلوم" } },
  { id: "math", name: { en: "Mathematics", ar: "الرياضيات" } },
  { id: "arabic", name: { en: "Arabic Language", ar: "اللغة العربية" } },
  { id: "languages", name: { en: "Modern Languages", ar: "اللغات الحديثة" } },
  { id: "primary", name: { en: "Primary School", ar: "المرحلة الابتدائية" } },
  { id: "admissions", name: { en: "Admissions", ar: "القبول والتسجيل" } },
  { id: "finance", name: { en: "Finance", ar: "الشؤون المالية" } },
  { id: "library", name: { en: "Library", ar: "المكتبة" } },
  { id: "pe", name: { en: "Physical Education", ar: "التربية البدنية" } },
  { id: "arts", name: { en: "Arts & Music", ar: "الفنون والموسيقى" } },
  { id: "administration", name: { en: "Administration", ar: "الإدارة" } },
];

export const LOCATIONS: Location[] = [
  { id: "main-1", name: { en: "Main Building · Floor 1", ar: "المبنى الرئيسي · الطابق 1" } },
  { id: "main-2", name: { en: "Main Building · Floor 2", ar: "المبنى الرئيسي · الطابق 2" } },
  { id: "sci-lab3", name: { en: "Science Block · Lab 3", ar: "مبنى العلوم · المعمل 3" } },
  { id: "primary-wing", name: { en: "Primary Wing", ar: "جناح الابتدائي" } },
  { id: "comp-lab-a", name: { en: "Computer Lab A", ar: "معمل الحاسب أ" } },
  { id: "library", name: { en: "Library", ar: "المكتبة" } },
  { id: "sports-hall", name: { en: "Sports Hall", ar: "الصالة الرياضية" } },
  { id: "admin-office", name: { en: "Admin Office", ar: "المكتب الإداري" } },
  { id: "auditorium", name: { en: "Auditorium", ar: "المسرح" } },
  { id: "server-room", name: { en: "Server Room", ar: "غرفة الخوادم" } },
];

export const TICKET_CATEGORIES: TicketCategory[] = [
  { id: "hardware", name: { en: "Hardware", ar: "الأجهزة" } },
  { id: "software", name: { en: "Software", ar: "البرمجيات" } },
  { id: "network", name: { en: "Network & Wi-Fi", ar: "الشبكة والواي فاي" } },
  { id: "printing", name: { en: "Printing", ar: "الطباعة" } },
  { id: "accounts", name: { en: "Accounts & Access", ar: "الحسابات والصلاحيات" } },
  { id: "classroom", name: { en: "Classroom Technology", ar: "تقنيات الفصول" } },
  { id: "email", name: { en: "Email & Collaboration", ar: "البريد والتعاون" } },
];

export const ASSET_CATEGORIES: AssetCategory[] = [
  { id: "laptop", name: { en: "Laptop", ar: "حاسب محمول" } },
  { id: "desktop", name: { en: "Desktop", ar: "حاسب مكتبي" } },
  { id: "projector", name: { en: "Projector", ar: "جهاز عرض" } },
  { id: "display", name: { en: "Interactive Display", ar: "شاشة تفاعلية" } },
  { id: "printer", name: { en: "Printer", ar: "طابعة" } },
  { id: "tablet", name: { en: "Tablet", ar: "جهاز لوحي" } },
  { id: "network", name: { en: "Network Device", ar: "جهاز شبكة" } },
  { id: "server", name: { en: "Server", ar: "خادم" } },
];
