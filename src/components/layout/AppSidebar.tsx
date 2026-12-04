import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  Headset,
  LayoutDashboard,
  MonitorSmartphone,
  PlusCircle,
  Settings,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { SCHOOL, useDesk } from "@/data/desk-store";
import { useI18n } from "@/i18n/I18nProvider";
import type { Dict } from "@/i18n/en";
import { hasPermission, type Permission } from "@/lib/permissions";

type NavPath =
  | "/"
  | "/tickets"
  | "/tickets/new"
  | "/assets"
  | "/knowledge-base"
  | "/reports"
  | "/users"
  | "/settings";
type NavItem = { to: NavPath; label: keyof Dict["nav"]; icon: LucideIcon; permission?: Permission };

const GROUPS: { label: keyof Dict["nav"]; items: NavItem[] }[] = [
  {
    label: "groupDesk",
    items: [
      { to: "/", label: "dashboard", icon: LayoutDashboard },
      { to: "/tickets", label: "tickets", icon: Ticket },
      { to: "/tickets/new", label: "createTicket", icon: PlusCircle },
    ],
  },
  {
    label: "groupResources",
    items: [
      { to: "/assets", label: "assets", icon: MonitorSmartphone, permission: "view_assets" },
      { to: "/knowledge-base", label: "knowledgeBase", icon: BookOpen },
    ],
  },
  {
    label: "groupAdmin",
    items: [
      { to: "/reports", label: "reports", icon: BarChart3, permission: "view_reports" },
      { to: "/users", label: "users", icon: Users, permission: "view_users" },
      { to: "/settings", label: "settings", icon: Settings, permission: "manage_settings" },
    ],
  },
];

export function AppSidebar() {
  const { t, dir, l } = useI18n();
  const { configured, role } = useDesk();
  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || hasPermission(role, item.permission)),
  })).filter((group) => group.items.length > 0);
  const { setOpenMobile, isMobile } = useSidebar();
  const pathname = useRouterState({ select: (s) => s.location.pathname.replace(/\/$/, "") || "/" });

  return (
    <Sidebar collapsible="icon" side={dir === "rtl" ? "right" : "left"}>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Headset className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">
              {t.app.name}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/70">{l(SCHOOL.name)}</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-sidebar-foreground/55">
              {t.nav[group.label]}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.to;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={{
                          children: t.nav[item.label],
                          side: dir === "rtl" ? "left" : "right",
                        }}
                        className="data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground data-[active=true]:[&>svg]:text-sidebar-primary"
                      >
                        <Link
                          to={item.to}
                          aria-current={active ? "page" : undefined}
                          onClick={() => isMobile && setOpenMobile(false)}
                        >
                          <item.icon aria-hidden />
                          <span>{t.nav[item.label]}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border group-data-[collapsible=icon]:hidden">
        <p className="px-2 py-1 text-xs leading-relaxed text-sidebar-foreground/60">
          {configured ? t.app.databaseReady : t.app.sampleDataHint}
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
