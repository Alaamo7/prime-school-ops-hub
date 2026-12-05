import { createMiddleware } from "@tanstack/react-start";
import { getSupabase, isSupabaseConfigured } from "./supabase";

export const attachDeskAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  if (!isSupabaseConfigured()) return next();
  const { data } = await getSupabase().auth.getSession();
  return next({ headers: data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {} });
});