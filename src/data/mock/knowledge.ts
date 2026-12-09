import type { KbArticle } from "@/types/desk";

export const KB_ARTICLES: KbArticle[] = [
  {
    id: "kb01",
    categoryId: "classroom",
    title: { en: "Projector shows 'No Signal'", ar: "جهاز العرض يظهر «لا توجد إشارة»" },
    summary: {
      en: "Quick checks to restore the picture from a laptop or wall plate.",
      ar: "خطوات سريعة لاستعادة الصورة من الحاسب أو المنفذ الجداري.",
    },
    steps: [
      {
        en: "Press the Source/Input button and select HDMI 1.",
        ar: "اضغط زر المصدر واختر HDMI 1.",
      },
      {
        en: "On Windows press Win + P and choose Duplicate.",
        ar: "في ويندوز اضغط Win + P واختر «تكرار».",
      },
      { en: "Reseat the HDMI cable at both ends.", ar: "أعد توصيل كابل HDMI من الطرفين." },
      {
        en: "If it still fails, log a ticket with the room number.",
        ar: "إذا استمرت المشكلة، أنشئ تذكرة مع رقم الفصل.",
      },
    ],
    updatedAt: "2026-10-02T09:00:00.000Z",
    views: 412,
  },
  {
    id: "kb02",
    categoryId: "accounts",
    title: { en: "Reset your staff password", ar: "إعادة تعيين كلمة مرور الموظف" },
    summary: {
      en: "Use the self-service portal to reset a forgotten password.",
      ar: "استخدم بوابة الخدمة الذاتية لإعادة تعيين كلمة المرور المنسية.",
    },
    steps: [
      {
        en: "Open the password portal from the staff intranet.",
        ar: "افتح بوابة كلمات المرور من الشبكة الداخلية للموظفين.",
      },
      {
        en: "Enter your school email and verify with your phone.",
        ar: "أدخل بريدك المدرسي وتحقق عبر هاتفك.",
      },
      {
        en: "Choose a password of at least 12 characters.",
        ar: "اختر كلمة مرور لا تقل عن 12 حرفًا.",
      },
      { en: "Sign out and back in on every device.", ar: "سجّل الخروج ثم الدخول على جميع أجهزتك." },
    ],
    updatedAt: "2026-09-18T09:00:00.000Z",
    views: 980,
  },
  {
    id: "kb03",
    categoryId: "network",
    title: { en: "Connect to the staff Wi-Fi", ar: "الاتصال بشبكة الواي فاي للموظفين" },
    summary: {
      en: "Join Example-Staff on laptops, phones and tablets.",
      ar: "الانضمام إلى شبكة Example-Staff من الحاسب والهاتف والجهاز اللوحي.",
    },
    steps: [
      { en: "Select the Example-Staff network.", ar: "اختر شبكة Example-Staff." },
      {
        en: "Sign in with your school email and password.",
        ar: "سجّل الدخول ببريدك المدرسي وكلمة المرور.",
      },
      {
        en: "Accept the school certificate when prompted.",
        ar: "وافق على شهادة المدرسة عند ظهورها.",
      },
    ],
    updatedAt: "2026-08-30T09:00:00.000Z",
    views: 655,
  },
  {
    id: "kb04",
    categoryId: "printing",
    title: { en: "Add the staffroom printer", ar: "إضافة طابعة غرفة المعلمين" },
    summary: {
      en: "Install the follow-me print queue on a school laptop.",
      ar: "تثبيت قائمة الطباعة الموحدة على حاسب المدرسة.",
    },
    steps: [
      { en: "Open Settings › Printers & scanners.", ar: "افتح الإعدادات › الطابعات والماسحات." },
      {
        en: "Choose Add device and select Example-FollowMe.",
        ar: "اختر «إضافة جهاز» ثم Example-FollowMe.",
      },
      {
        en: "Release jobs at any printer with your staff card.",
        ar: "استلم المطبوعات من أي طابعة ببطاقة الموظف.",
      },
    ],
    updatedAt: "2026-10-11T09:00:00.000Z",
    views: 301,
  },
  {
    id: "kb05",
    categoryId: "accounts",
    title: { en: "Outlook keeps asking for a password", ar: "أوتلوك يطلب كلمة المرور باستمرار" },
    summary: {
      en: "Clear saved credentials and re-add your account.",
      ar: "امسح بيانات الدخول المحفوظة وأعد إضافة الحساب.",
    },
    steps: [
      {
        en: "Close Outlook and open Credential Manager.",
        ar: "أغلق أوتلوك وافتح «مدير بيانات الاعتماد».",
      },
      {
        en: "Remove entries that start with MicrosoftOffice.",
        ar: "احذف الإدخالات التي تبدأ بـ MicrosoftOffice.",
      },
      { en: "Reopen Outlook and sign in once.", ar: "أعد فتح أوتلوك وسجّل الدخول مرة واحدة." },
    ],
    updatedAt: "2026-07-21T09:00:00.000Z",
    views: 244,
  },
  {
    id: "kb06",
    categoryId: "hardware",
    title: { en: "Laptop care and battery safety", ar: "العناية بالحاسب المحمول وسلامة البطارية" },
    summary: {
      en: "What to do if a laptop overheats or the battery swells.",
      ar: "ما يجب فعله إذا ارتفعت حرارة الحاسب أو انتفخت البطارية.",
    },
    steps: [
      { en: "Shut the laptop down and unplug the charger.", ar: "أطفئ الحاسب وافصل الشاحن." },
      {
        en: "Do not press on the case or try to open it.",
        ar: "لا تضغط على الهيكل ولا تحاول فتحه.",
      },
      {
        en: "Bring it to the IT office for a loan device.",
        ar: "أحضره إلى مكتب تقنية المعلومات لاستلام جهاز بديل.",
      },
    ],
    updatedAt: "2026-09-05T09:00:00.000Z",
    views: 133,
  },
  {
    id: "kb07",
    categoryId: "software",
    title: { en: "Request new classroom software", ar: "طلب برنامج جديد للفصل" },
    summary: {
      en: "How software requests are reviewed and installed.",
      ar: "كيف تتم مراجعة طلبات البرامج وتثبيتها.",
    },
    steps: [
      {
        en: "Create a ticket under Software with the app name and rooms.",
        ar: "أنشئ تذكرة ضمن «البرمجيات» مع اسم البرنامج والفصول.",
      },
      {
        en: "IT checks licensing and student data privacy.",
        ar: "يراجع القسم الترخيص وخصوصية بيانات الطلاب.",
      },
      {
        en: "Allow five school days for lab-wide installs.",
        ar: "يلزم خمسة أيام دراسية للتثبيت على المعمل بالكامل.",
      },
    ],
    updatedAt: "2026-10-20T09:00:00.000Z",
    views: 187,
  },
  {
    id: "kb08",
    categoryId: "classroom",
    title: { en: "Interactive display touch calibration", ar: "معايرة اللمس في الشاشة التفاعلية" },
    summary: {
      en: "Fix touch that is offset or not responding.",
      ar: "إصلاح اللمس غير الدقيق أو غير المستجيب.",
    },
    steps: [
      { en: "Wipe the screen edges with a dry cloth.", ar: "امسح حواف الشاشة بقطعة قماش جافة." },
      {
        en: "Open the display menu › Touch › Calibrate.",
        ar: "افتح قائمة الشاشة › اللمس › المعايرة.",
      },
      { en: "Restart the display from the power button.", ar: "أعد تشغيل الشاشة من زر الطاقة." },
    ],
    updatedAt: "2026-06-14T09:00:00.000Z",
    views: 96,
  },
];
