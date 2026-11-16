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
  u("u01", "Omar Farouk", "omar.farouk@horizon-school.edu", "admin", "it", { en: "IT Manager", ar: "مدير تقنية المعلومات" }),
  u("u02", "Sarah Mitchell", "sarah.mitchell@horizon-school.edu", "supervisor", "it", { en: "Service Desk Supervisor", ar: "مشرفة مكتب الدعم" }),
  u("u03", "Karim Adel", "karim.adel@horizon-school.edu", "technician", "it", { en: "IT Technician", ar: "فني تقنية معلومات" }),
  u("u04", "Mona Saeed", "mona.saeed@horizon-school.edu", "technician", "it", { en: "Systems Technician", ar: "فنية أنظمة" }),
  u("u05", "Daniel Brooks", "daniel.brooks@horizon-school.edu", "technician", "it", { en: "Network Technician", ar: "فني شبكات" }),
  u("u06", "Youssef Nabil", "youssef.nabil@horizon-school.edu", "technician", "it", { en: "AV & Classroom Tech", ar: "فني الصوتيات والفصول" }),
  u("u07", "Laila Hassan", "laila.hassan@horizon-school.edu", "requester", "science", { en: "Chemistry Teacher", ar: "معلمة كيمياء" }),
  u("u08", "James Carter", "james.carter@horizon-school.edu", "requester", "math", { en: "Head of Mathematics", ar: "رئيس قسم الرياضيات" }),
  u("u09", "Nour El-Din Mahmoud", "nour.mahmoud@horizon-school.edu", "requester", "arabic", { en: "Arabic Teacher", ar: "معلم لغة عربية" }),
  u("u10", "Emily Watson", "emily.watson@horizon-school.edu", "requester", "primary", { en: "Year 3 Teacher", ar: "معلمة الصف الثالث" }),
  u("u11", "Hana Ibrahim", "hana.ibrahim@horizon-school.edu", "requester", "admissions", { en: "Admissions Officer", ar: "مسؤولة القبول" }),
  u("u12", "Michael O'Connor", "michael.oconnor@horizon-school.edu", "requester", "pe", { en: "PE Coordinator", ar: "منسق التربية البدنية" }),
  u("u13", "Rania Mostafa", "rania.mostafa@horizon-school.edu", "requester", "finance", { en: "Accountant", ar: "محاسبة" }),
  u("u14", "Ahmed Tarek", "ahmed.tarek@horizon-school.edu", "requester", "library", { en: "Librarian", ar: "أمين المكتبة" }),
  u("u15", "Sophie Laurent", "sophie.laurent@horizon-school.edu", "requester", "languages", { en: "French Teacher", ar: "معلمة لغة فرنسية" }),
  u("u16", "Mariam Khaled", "mariam.khaled@horizon-school.edu", "supervisor", "administration", { en: "Deputy Principal", ar: "وكيلة المدرسة" }),
  u("u17", "Tom Henderson", "tom.henderson@horizon-school.edu", "requester", "arts", { en: "Music Teacher", ar: "معلم موسيقى" }),
  u("u18", "Dina Samir", "dina.samir@horizon-school.edu", "requester", "administration", { en: "Executive Assistant", ar: "مساعدة تنفيذية" }, false),
];
