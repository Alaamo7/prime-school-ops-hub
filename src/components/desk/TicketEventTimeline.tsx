import { useI18n } from "@/i18n/I18nProvider";
import {
  eventChange,
  isTicketPriority,
  isTicketStatus,
  newestEvents,
  type TicketEvent,
} from "@/lib/ticket-events";

export function TicketEventTimeline({ events }: { events: TicketEvent[] }) {
  const { t, fmtDateTime } = useI18n();
  if (!events.length)
    return <p className="text-sm text-muted-foreground">{t.ticketEvents.empty}</p>;
  return (
    <ol className="space-y-5 border-s ps-4" aria-label={t.ticketDetail.timeline}>
      {newestEvents(events).map((event) => {
        const change = eventChange(event);
        const label =
          event.action === "created" ||
          event.action === "assigned" ||
          event.action === "status_changed" ||
          event.action === "priority_changed"
            ? t.ticketEvents.actions[event.action]
            : event.action;
        const value = (raw: string | null) => {
          if (!raw) return t.common.unassigned;
          if (change?.kind === "status" && isTicketStatus(raw)) return t.status[raw];
          if (change?.kind === "priority" && isTicketPriority(raw)) return t.priority[raw];
          return raw;
        };
        return (
          <li key={event.id} className="min-w-0 break-words">
            <p className="text-sm font-medium">{label}</p>
            <p className="mt-1 text-sm">
              {t.ticketEvents.actor}: {event.actor_name ?? t.ticketDetail.unavailable}
            </p>
            {change && (
              <p className="mt-1 text-sm">
                {value(change.from)} <span aria-hidden>→</span> {value(change.to)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              <time dateTime={event.created_at}>{fmtDateTime(event.created_at)}</time>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
