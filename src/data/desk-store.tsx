/**
 * Session data store for the prototype.
 * Seeds from the sample data in ./mock and keeps changes in memory only (lost on reload).
 * When the database is connected, swap the state + actions here for real queries/mutations;
 * pages only use the hook below, so they will not need to change.
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { computeDueAt } from "@/lib/ticket-rules";
import type { Activity, Asset, Ticket, User } from "@/types/desk";
import { ASSETS } from "./mock/assets";
import {
  ASSET_CATEGORIES,
  DEPARTMENTS,
  LOCATIONS,
  SCHOOL,
  TICKET_CATEGORIES,
} from "./mock/reference";
import { buildSampleActivity, buildSampleTickets } from "./mock/tickets";
import { USERS } from "./mock/users";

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

interface DeskStore {
  tickets: Ticket[];
  assets: Asset[];
  users: User[];
  activity: Activity[];
  createTicket: (input: NewTicketInput) => Ticket;
  createAsset: (input: NewAssetInput) => Asset;
}

const DeskContext = createContext<DeskStore | null>(null);

/** `seedTime` must be the same value on server and browser (it comes from the root loader). */
export function DeskStoreProvider({
  seedTime,
  children,
}: {
  seedTime: number;
  children: ReactNode;
}) {
  const [seed] = useState(() => {
    const tickets = buildSampleTickets(seedTime);
    return { tickets, activity: buildSampleActivity(tickets) };
  });
  const [tickets, setTickets] = useState<Ticket[]>(seed.tickets);
  const [assets, setAssets] = useState<Asset[]>(ASSETS);
  const [activity, setActivity] = useState<Activity[]>(seed.activity);
  // Ref-based counter so two quick submits can never produce the same ticket ID.
  const lastTicketNum = useRef(
    Math.max(...seed.tickets.map((t) => Number(t.id.replace("TCK-", "")))),
  );

  const createTicket = useCallback((input: NewTicketInput) => {
    lastTicketNum.current += 1;
    const nextNum = lastTicketNum.current;
    const now = new Date().toISOString();
    const ticket: Ticket = {
      ...input,
      id: `TCK-${nextNum}`,
      schoolId: SCHOOL.id,
      status: "open",
      assigneeId: null,
      createdAt: now,
      updatedAt: now,
      dueAt: computeDueAt(now, input.priority),
      resolvedAt: null,
    };
    setTickets((prev) => [ticket, ...prev]);
    setActivity((prev) => [
      {
        id: `${ticket.id}-c`,
        ticketId: ticket.id,
        actorId: input.requesterId,
        type: "created",
        at: now,
      },
      ...prev,
    ]);
    return ticket;
  }, []);

  // Counter instead of Date.now(): two adds in the same millisecond can never share an ID.
  const lastAssetNum = useRef(0);
  const createAsset = useCallback((input: NewAssetInput) => {
    lastAssetNum.current += 1;
    const id = `a-new-${String(lastAssetNum.current).padStart(3, "0")}`;
    const asset: Asset = { ...input, id, schoolId: SCHOOL.id };
    setAssets((prev) => [asset, ...prev]);
    return asset;
  }, []);

  const value = useMemo(
    () => ({ tickets, assets, users: USERS, activity, createTicket, createAsset }),
    [tickets, assets, activity, createTicket, createAsset],
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk(): DeskStore {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error("useDesk must be used inside <DeskStoreProvider>");
  return ctx;
}

/* Reference lookups (static lists, same for every school record today). */
const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const userMap = byId(USERS);
const deptMap = byId(DEPARTMENTS);
const locMap = byId(LOCATIONS);
const catMap = byId(TICKET_CATEGORIES);
const assetCatMap = byId(ASSET_CATEGORIES);

export const lookup = {
  user: (id: string | null) => (id ? userMap.get(id) : undefined),
  department: (id: string) => deptMap.get(id),
  location: (id: string) => locMap.get(id),
  category: (id: string) => catMap.get(id),
  assetCategory: (id: string) => assetCatMap.get(id),
};

export { ASSET_CATEGORIES, DEPARTMENTS, LOCATIONS, SCHOOL, TICKET_CATEGORIES };
