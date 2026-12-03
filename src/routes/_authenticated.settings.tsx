import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";

import { PriorityBadge } from "@/components/desk/badges";
import { PageHeader } from "@/components/desk/PageHeader";
import { Panel } from "@/components/desk/Panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SCHOOL } from "@/data/desk-store";
import { can, PERMISSIONS, ROLES, type SettingsPermission } from "@/lib/permissions";
import { requirePermission } from "@/lib/require-permission";
import { SLA_HOURS } from "@/data/mock/reference";
import { useI18n } from "@/i18n/I18nProvider";
import type { Lang, TicketPriority } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/settings")({
  beforeLoad: () => requirePermission("manage_settings"),
  head: () => ({
    meta: [
      { title: "Settings · Smart IT Service Desk" },
      {
        name: "description",
        content: "School profile, SLA targets, notifications and role permissions.",
      },
      { property: "og:title", content: "Settings · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "School profile, SLA targets, notifications and role permissions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const PRIORITIES: TicketPriority[] = ["critical", "high", "medium", "low"];
const TIME_ZONES = ["Africa/Cairo", "Asia/Riyadh", "Asia/Dubai", "Europe/London"];

function SettingsPage() {
  const { t, lang: currentLang } = useI18n();
  const s = t.settings;
  // Read-only preview: nothing can be saved until a backend exists, so the controls are
  // disabled instead of pretending to save.
  const nameEn = SCHOOL.name.en;
  const nameAr = SCHOOL.name.ar;
  const tz = SCHOOL.timeZone;
  const defaultLang: Lang = currentLang;
  const notify = { notifyAssigned: true, notifyOverdue: true, notifyResolved: false };

  return (
    <>
      <PageHeader
        title={s.title}
        subtitle={s.subtitle}
        actions={
          <Button disabled title={s.readOnlyNotice}>
            {s.save}
          </Button>
        }
      />

      <p
        role="status"
        className="mb-6 rounded-lg border bg-surface-sunken px-4 py-3 text-sm text-muted-foreground"
      >
        {s.readOnlyNotice}
      </p>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title={s.general}
          description={s.generalHint}
          bodyClassName="grid gap-4 sm:grid-cols-2"
        >
          <div className="space-y-2">
            <Label htmlFor="school-en">{s.schoolNameEn}</Label>
            <Input id="school-en" dir="ltr" value={nameEn} disabled readOnly maxLength={100} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="school-ar">{s.schoolNameAr}</Label>
            <Input
              id="school-ar"
              dir="rtl"
              lang="ar"
              value={nameAr}
              disabled
              readOnly
              maxLength={100}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tz">{s.timeZone}</Label>
            <Select value={tz} disabled>
              <SelectTrigger id="tz">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIME_ZONES.map((z) => (
                  <SelectItem key={z} value={z}>
                    <span className="ltr-text">{z}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lang">{s.defaultLanguage}</Label>
            <Select value={defaultLang} disabled>
              <SelectTrigger id="lang">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">{t.languages.en}</SelectItem>
                <SelectItem value="ar">{t.languages.ar}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Panel>

        <Panel
          title={s.notifications}
          description={s.notificationsHint}
          bodyClassName="divide-y p-0 sm:p-0"
        >
          {(Object.keys(notify) as (keyof typeof notify)[]).map((k) => (
            <div key={k} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
              <Label htmlFor={k} className="font-normal leading-snug">
                {s[k]}
              </Label>
              <Switch id={k} checked={notify[k]} disabled />
            </div>
          ))}
        </Panel>

        <Panel title={s.sla} description={s.slaHint} bodyClassName="p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t.tickets.columns.priority}</TableHead>
                <TableHead>{s.response}</TableHead>
                <TableHead>{s.resolution}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PRIORITIES.map((p) => (
                <TableRow key={p}>
                  <TableCell>
                    <PriorityBadge priority={p} />
                  </TableCell>
                  <TableCell className="tabular">{s.hours(SLA_HOURS[p].response)}</TableCell>
                  <TableCell className="tabular font-medium">
                    {s.hours(SLA_HOURS[p].resolution)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel title={s.permissions} description={s.permissionsHint} bodyClassName="p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{s.permission}</TableHead>
                {ROLES.map((r) => (
                  <TableHead key={r} className="text-center">
                    {t.role[r]}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {PERMISSIONS.map((p) => (
                <TableRow key={p}>
                  <TableCell className="whitespace-nowrap">{s.perms[p]}</TableCell>
                  {ROLES.map((r) => {
                    const ok = can(r, p);
                    return (
                      <TableCell key={r} className="text-center">
                        {ok ? (
                          <Check
                            className="mx-auto size-4 text-status-resolved"
                            aria-label={s.allowed}
                          />
                        ) : (
                          <Minus
                            className="mx-auto size-4 text-muted-foreground/50"
                            aria-label={s.notAllowed}
                          />
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </div>
    </>
  );
}
