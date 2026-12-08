import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, UserRoundCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/desk/PageHeader";
import { Panel } from "@/components/desk/Panel";
import { PriorityBadge, StatusBadge } from "@/components/desk/badges";
import { TicketEventTimeline } from "@/components/desk/TicketEventTimeline";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { lookup, useDesk, type TicketAction, type TicketDetail } from "@/data/desk-store";
import { useI18n } from "@/i18n/I18nProvider";
import { requirePermission } from "@/lib/require-permission";
import { canAssignTicket, validNextStatuses } from "@/lib/ticket-rules";

export const Route = createFileRoute("/_authenticated/tickets/$ticketId")({
  beforeLoad: () => requirePermission("view_own_tickets"),
  head: ({ params }) => ({
    meta: [
      { title: `${params.ticketId} · Smart IT Service Desk` },
      {
        name: "description",
        content: "School IT ticket details, assignment, status and timestamps.",
      },
      { property: "og:title", content: `${params.ticketId} · Smart IT Service Desk` },
      {
        property: "og:description",
        content: "School IT ticket details, assignment, status and timestamps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TicketDetailPage,
});

function TicketDetailPage() {
  const { ticketId } = Route.useParams();
  return <TicketDetailView ticketId={ticketId} />;
}

export function TicketDetailView({ ticketId }: { ticketId: string }) {
  const { t, l, fmtDateTime } = useI18n();
  const { loadTicket, updateTicket, loadEvents } = useDesk();
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [technicianId, setTechnicianId] = useState("");
  const [attempt, setAttempt] = useState(0);
  const saving = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setDetail(null);
    setFailed(false);
    void loadTicket(ticketId)
      .then((value) => {
        if (!active) return;
        setDetail(value);
        setTechnicianId(value.ticket.assigneeId ?? "");
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticketId, loadTicket, attempt]);

  const save = async (action: TicketAction) => {
    if (!detail || saving.current) return;
    saving.current = true;
    setBusy(true);
    setSaveError(false);
    try {
      const ticket = await updateTicket(ticketId, detail.ticket.updatedAt, action);
      setDetail((old) => (old ? { ...old, ticket } : old));
      // Read back the persisted record and references, not an optimistic/demo result.
      setDetail(await loadTicket(ticketId));
      toast.success(t.ticketDetail.saved);
    } catch {
      setSaveError(true);
      try {
        setDetail(await loadTicket(ticketId));
      } catch {
        /* Keep the last visible record for retry. */
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const back = (
    <Button asChild variant="ghost">
      <Link to="/tickets">
        <ArrowLeft aria-hidden />
        {t.ticketDetail.back}
      </Link>
    </Button>
  );
  const loadMore = async () => {
    if (!detail || moreBusy) return;
    setMoreBusy(true);
    setMoreError(false);
    try {
      const page = await loadEvents(ticketId, detail.events.length);
      setDetail((old) =>
        old
          ? {
              ...old,
              events: [
                ...old.events,
                ...page.events.filter((e) => !old.events.some((x) => x.id === e.id)),
              ],
              hasMoreEvents: page.hasMore,
            }
          : old,
      );
    } catch {
      setMoreError(true);
    } finally {
      setMoreBusy(false);
    }
  };
  if (loading)
    return (
      <>
        <PageHeader title={t.ticketDetail.title} actions={back} />
        <p role="status">{t.common.loading}</p>
      </>
    );
  if (failed || !detail)
    return (
      <>
        <PageHeader title={t.ticketDetail.title} actions={back} />
        <p role="alert">{t.ticketDetail.notFound}</p>
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
          {t.ticketDetail.retry}
        </Button>
      </>
    );
  const { ticket, requester, assignee, asset, technicians, role, callerId } = detail;
  const next = validNextStatuses(role, callerId, ticket).filter(
    (status) => status !== "open" && !(ticket.status === "open" && !ticket.assigneeId),
  );
  const fields = [
    [t.tickets.columns.id, ticket.id],
    [t.tickets.columns.subject, ticket.subject],
    [
      t.tickets.columns.category,
      l(
        lookup.category(ticket.categoryId)?.name,
        ticket.categoryId || t.common.unassignedReference,
      ),
    ],
    [
      t.tickets.columns.department,
      l(
        lookup.department(ticket.departmentId)?.name,
        ticket.departmentId || t.common.unassignedReference,
      ),
    ],
    [
      t.tickets.columns.location,
      l(
        lookup.location(ticket.locationId)?.name,
        ticket.locationId || t.common.unassignedReference,
      ),
    ],
    [
      t.tickets.columns.requester,
      requester?.name ?? lookup.name(ticket.requesterId) ?? t.ticketDetail.unavailable,
    ],
    [t.ticketDetail.email, requester?.email ?? t.ticketDetail.unavailable],
    [t.ticketDetail.asset, asset ? `${asset.tag} · ${asset.name}` : t.common.none],
    [t.tickets.columns.assignee, assignee?.name ?? t.common.unassigned],
    [t.ticketDetail.created, fmtDateTime(ticket.createdAt)],
    [t.ticketDetail.updated, fmtDateTime(ticket.updatedAt)],
    [t.ticketDetail.resolved, fmtDateTime(ticket.resolvedAt)],
    [t.ticketDetail.due, fmtDateTime(ticket.dueAt)],
  ];
  return (
    <>
      <PageHeader title={`${ticket.id} · ${ticket.subject}`} actions={back} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusBadge status={ticket.status} />
        <PriorityBadge priority={ticket.priority} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title={t.ticketDetail.title}>
            <dl className="grid gap-4 sm:grid-cols-2">
              {fields.map(([label, value], index) => (
                <div key={index} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-sm">{value}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-6 text-sm font-semibold">{t.ticketDetail.description}</h3>
            <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-sm">
              {ticket.description}
            </p>
          </Panel>
          {(canAssignTicket(role) || next.length > 0) && (
            <Panel title={t.tickets.columns.status}>
              {canAssignTicket(role) && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Select
                    value={technicianId}
                    onValueChange={setTechnicianId}
                    disabled={busy || technicians.length === 0}
                  >
                    <SelectTrigger
                      aria-label={t.ticketDetail.technician}
                      className="w-full sm:w-80"
                    >
                      <SelectValue
                        placeholder={
                          technicians.length
                            ? t.ticketDetail.chooseTechnician
                            : t.ticketDetail.noTechnicians
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {technicians.map((person) => (
                        <SelectItem key={person.id} value={person.id}>
                          {person.name} · {person.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    disabled={busy || !technicianId || technicianId === ticket.assigneeId}
                    onClick={() => void save({ type: "assign", technicianId })}
                  >
                    <UserRoundCheck aria-hidden />
                    {t.ticketDetail.assign}
                  </Button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {next.map(
                  (status) =>
                    status !== "open" && (
                      <Button
                        key={status}
                        variant="outline"
                        disabled={busy}
                        onClick={() => void save({ type: "status", status })}
                      >
                        {t.ticketDetail.actions[status]}
                      </Button>
                    ),
                )}
              </div>
            </Panel>
          )}
          {saveError && (
            <p role="alert" className="text-sm text-destructive">
              {t.ticketDetail.saveError}
            </p>
          )}
        </div>
        <Panel title={t.ticketDetail.timeline}>
          <TicketEventTimeline events={detail.events} />
          {detail.hasMoreEvents && (
            <Button
              className="mt-4"
              variant="outline"
              disabled={moreBusy}
              onClick={() => void loadMore()}
            >
              {t.ticketEvents.more}
            </Button>
          )}
          {moreError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {t.ticketEvents.loadError}
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}
