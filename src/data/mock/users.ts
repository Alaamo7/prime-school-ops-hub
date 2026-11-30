import type { User } from "@/types/desk";

const u = (
  id: string,
  name: string,
  email: string,
  role: User["role"],
  departmentId: string,
  jobTitle: User["jobTitle"],
  active = true,
): User => ({ id, schoolId: "sch-001", name, email, role, departmentId, jobTitle, active });

export const USERS: User[] = [
  u("u01", "Omar Farouk", "omar.farouk@prime-school.edu", "admin", "it", {
    en: "IT Manager",
    ar: "مدير تقنية المعلومات",
  }),
  u("u02", "Sarah Mitchell", "sarah.mitchell@prime-school.edu", "it_manager", "it", {
    en: "Service Desk Lead",
    ar: "مسؤولة مكتب الدعم",
  }),
  u("u03", "Karim Adel", "karim.adel@prime-school.edu", "technician", "it", {
    en: "IT Technician",
    ar: "فني تقنية معلومات",
  }),
  u("u04", "Mona Saeed", "mona.saeed@prime-school.edu", "technician", "it", {
    en: "Systems Technician",
    ar: "فنية أنظمة",
  }),
  u("u05", "Daniel Brooks", "daniel.brooks@prime-school.edu", "technician", "it", {
    en: "Network Technician",
    ar: "فني شبكات",
  }),
  u("u06", "Youssef Nabil", "youssef.nabil@prime-school.edu", "technician", "it", {
    en: "AV & Classroom Tech",
    ar: "فني الصوتيات والفصول",
  }),
  u("u07", "Laila Hassan", "laila.hassan@prime-school.edu", "staff", "science", {
    en: "Chemistry Teacher",
    ar: "معلمة كيمياء",
  }),
  u("u08", "James Carter", "james.carter@prime-school.edu", "staff", "math", {
    en: "Head of Mathematics",
    ar: "رئيس قسم الرياضيات",
  }),
  u("u09", "Nour El-Din Mahmoud", "nour.mahmoud@prime-school.edu", "staff", "arabic", {
    en: "Arabic Teacher",
    ar: "معلم لغة عربية",
  }),
  u("u10", "Emily Watson", "emily.watson@prime-school.edu", "staff", "primary", {
    en: "Year 3 Teacher",
    ar: "معلمة الصف الثالث",
  }),
  u("u11", "Hana Ibrahim", "hana.ibrahim@prime-school.edu", "staff", "admissions", {
    en: "Admissions Officer",
    ar: "مسؤولة القبول",
  }),
  u("u12", "Michael O'Connor", "michael.oconnor@prime-school.edu", "staff", "pe", {
    en: "PE Coordinator",
    ar: "منسق التربية البدنية",
  }),
  u("u13", "Rania Mostafa", "rania.mostafa@prime-school.edu", "staff", "finance", {
    en: "Accountant",
    ar: "محاسبة",
  }),
  u("u14", "Ahmed Tarek", "ahmed.tarek@prime-school.edu", "staff", "library", {
    en: "Librarian",
    ar: "أمين المكتبة",
  }),
  u("u15", "Sophie Laurent", "sophie.laurent@prime-school.edu", "staff", "languages", {
    en: "French Teacher",
    ar: "معلمة لغة فرنسية",
  }),
  u("u16", "Mariam Khaled", "mariam.khaled@prime-school.edu", "it_manager", "administration", {
    en: "Deputy Principal",
    ar: "وكيلة المدرسة",
  }),
  u("u17", "Tom Henderson", "tom.henderson@prime-school.edu", "staff", "arts", {
    en: "Music Teacher",
    ar: "معلم موسيقى",
  }),
  u(
    "u18",
    "Dina Samir",
    "dina.samir@prime-school.edu",
    "staff",
    "administration",
    { en: "Executive Assistant", ar: "مساعدة تنفيذية" },
    false,
  ),
];
