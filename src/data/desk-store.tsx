import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Activity, Asset, Role, Ticket, User } from "@/types/desk";
import {
  DEPARTMENTS,
  LOCATIONS,
  SCHOOL,
  TICKET_CATEGORIES,
  ASSET_CATEGORIES,
} from "./mock/reference";
import {
  loadServiceDesk,
  createTicketRecord,
  createAssetRecord,
  loadTicketRecord,
  loadTicketEvents,
  updateTicketRecord,
  type TicketDetailRecord,
  type UserActivity,
  type UserAsset,
  type UserTicket,
} from "./service-desk";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { currentProfile } from "./auth";

export type NewTicketInput = Pick<
  Ticket,
  | "subject"
  | "description"
  | "categoryId"
  | "priority"
  | "departmentId"
  | "locationId"
  | "requesterId"
  | "assetId"
>;
export type NewAssetInput = Omit<Asset, "id" | "schoolId">;
type DeskState = {
  role: Role;
  directory: { id: string; name: string }[];
  tickets: Ticket[];
  assets: Asset[];
  users: User[];
  activity: Activity[];
  loading: boolean;
  error: string | null;
  configured: boolean;
};
interface DeskStore extends DeskState {
  refresh: () => Promise<void>;
  createTicket: (input: NewTicketInput) => Promise<Ticket>;
  createAsset: (input: NewAssetInput) => Promise<Asset>;
  loadTicket: (ticketId: string) => Promise<TicketDetail>;
  loadEvents: (ticketId: string, offset: number) => Promise<import("@/lib/ticket-events").TicketEventPage>;
  updateTicket: (ticketId: string, expectedUpdatedAt: string, action: TicketAction) => Promise<Ticket>;
}
export type TicketDetail = Omit<TicketDetailRecord, "ticket" | "asset"> & { ticket: Ticket; asset: Asset | null };
export type TicketAction = { type: "assign"; technicianId: string } | { type: "status"; status: "in_progress" | "pending" | "resolved" | "closed" } | { type: "priority"; priority: Ticket["priority"] };
const DeskContext = createContext<DeskStore | null>(null);

const toTicket = (t: UserTicket): Ticket => ({
  id: t.id,
  schoolId: t.school_id,
  subject: t.subject,
  description: t.description,
  requesterId: t.requester_id,
  departmentId: t.department_id,
  locationId: t.location_id,
  categoryId: t.category,
  priority: t.priority,
  status: t.status,
  assigneeId: t.assignee_id,
  assetId: t.asset_id,
  createdAt: t.created_at,
  updatedAt: t.updated_at,
  dueAt: t.due_at,
  resolvedAt: t.resolved_at,
});
const toAsset = (a: UserAsset): Asset => ({
  id: a.id,
  schoolId: a.school_id,
  tag: a.tag,
  name: a.name,
  categoryId: a.category,
  brand: a.brand,
  model: a.model,
  serialNumber: a.serial_number,
  departmentId: a.department_id,
  locationId: a.location_id,
  assignedUserId: a.assigned_user_id,
  status: a.status,
});
const toActivity = (a: UserActivity): Activity => {
  const status = a.changes["status"];
  const base: Activity = {
    id: a.id,
    ticketId: a.ticket_id,
    actorId: a.actor_id ?? "",
    type:
      a.event_type === "created" || a.event_type === "assigned" || a.event_type === "resolved"
        ? a.event_type
        : "status_changed",
    at: a.created_at,
  };
  return typeof status === "string"
    ? { ...base, toStatus: status as NonNullable<Activity["toStatus"]> }
    : base;
};

export function DeskStoreProvider({ children }: { seedTime?: number; children: ReactNode }) {
  const [state, setState] = useState<DeskState>({
    role: "staff",
    directory: [],
    tickets: [],
    assets: [],
    users: [],
    activity: [],
    loading: true,
    error: null,
    configured: isSupabaseConfigured(),
  });
  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setState({
        role: "staff",
        directory: [],
        tickets: [],
        assets: [],
        users: [],
        activity: [],
        loading: false,
        error: null,
        configured: false,
      });
      return;
    }
    setState((old) => ({ ...old, loading: true, error: null, configured: true }));
    try {
      const { data: authData } = await getSupabase().auth.getSession();
      if (!authData.session) {
        setState({
          role: "staff",
          directory: [],
          tickets: [],
          assets: [],
          users: [],
          activity: [],
          loading: false,
          error: null,
          configured: true,
        });
        return;
      }
      const profile = await currentProfile({
        data: { accessToken: authData.session.access_token },
      });
      if (!profile) {
        setState({
          role: "staff",
          directory: [],
          tickets: [],
          assets: [],
          users: [],
          activity: [],
          loading: false,
          error: "Account is inactive or has no profile.",
          configured: true,
        });
        return;
      }
      const data: import("./service-desk").ServiceDeskSnapshot = await loadServiceDesk({
        data: { accessToken: authData.session.access_token },
      });
      setState({
        role: profile.role,
        directory: data.directory,
        tickets: data.tickets.map(toTicket),
        assets: data.assets.map(toAsset),
        users: data.users.length ? data.users : [profile],
        activity: data.activity.map(toActivity),
        loading: false,
        error: null,
        configured: true,
      });
    } catch (error) {
      setState((old) => ({
        ...old,
        loading: false,
        configured: true,
        error: error instanceof Error ? error.message : "Could not load service desk data.",
      }));
    }
  }, []);
  useEffect(() => {
    void refresh();
    if (!isSupabaseConfigured()) return;
    try {
      const supabase = getSupabase();
      const { data: listener } = supabase.auth.onAuthStateChange(() => {
        void refresh();
      });
      return () => listener.subscription.unsubscribe();
    } catch {
      return;
    }
  }, [refresh]);
  const createTicket = useCallback(
    async (input: NewTicketInput) => {
      const { data: sessionData, error } = await getSupabase().auth.getSession();
      if (error) throw error;
      const session = sessionData.session;
      if (!session) throw new Error("Sign in before creating a ticket.");
      const row = await createTicketRecord({ data: { accessToken: session.access_token, input } });
      await refresh();
      return toTicket(row);
    },
    [refresh],
  );
  const createAsset = useCallback(
    async (input: NewAssetInput) => {
      const { data, error } = await getSupabase().auth.getSession();
      if (error) throw error;
      if (!data.session) throw new Error("Sign in before adding an asset.");
      const row = await createAssetRecord({
        data: { accessToken: data.session.access_token, input },
      });
      await refresh();
      return toAsset(row);
    },
    [refresh],
  );
  const loadTicket = useCallback(async (ticketId: string): Promise<TicketDetail> => {
    const detail = await loadTicketRecord({ data: { ticketId } });
    return { ...detail, ticket: toTicket(detail.ticket), asset: detail.asset ? toAsset(detail.asset) : null };
  }, []);
  const updateTicket = useCallback(async (ticketId: string, expectedUpdatedAt: string, action: TicketAction) => {
    const row = await updateTicketRecord({ data: { ticketId, expectedUpdatedAt, action } });
    const ticket = toTicket(row);
    setState((old) => ({ ...old, tickets: old.tickets.map((t) => t.id === ticket.id ? ticket : t) }));
    await refresh();
    return ticket;
  }, [refresh]);
  const loadEvents = useCallback((ticketId: string, offset: number) => loadTicketEvents({ data: { ticketId, offset } }), []);
  const value = useMemo(() => {
    userMap.clear();
    for (const user of state.users) userMap.set(user.id, user);
    nameMap.clear();
    for (const person of state.directory) nameMap.set(person.id, person.name);
    return { ...state, refresh, createTicket, createAsset, loadTicket, updateTicket, loadEvents };
  }, [state, refresh, createTicket, createAsset, loadTicket, updateTicket, loadEvents]);
  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk(): DeskStore {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error("useDesk must be used inside <DeskStoreProvider>");
  return ctx;
}
const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
export const lookup = {
  user: (id: string | null) => (id ? userMap.get(id) : undefined),
  name: (id: string | null) => (id ? nameMap.get(id) : undefined),
  department: (id: string) => deptMap.get(id),
  location: (id: string) => locMap.get(id),
  category: (id: string) => catMap.get(id),
  assetCategory: (id: string) => assetCatMap.get(id),
};
const userMap = new Map<string, User>();
const nameMap = new Map<string, string>();
const deptMap = byId(DEPARTMENTS);
const locMap = byId(LOCATIONS);
const catMap = byId(TICKET_CATEGORIES);
const assetCatMap = byId(ASSET_CATEGORIES);
export { ASSET_CATEGORIES, DEPARTMENTS, LOCATIONS, SCHOOL, TICKET_CATEGORIES };
