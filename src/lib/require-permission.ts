import { redirect } from "@tanstack/react-router";
import { currentProfile } from "@/data/auth";
import { getSupabase } from "@/data/supabase";
import { hasPermission, type Permission } from "./permissions";

export async function requirePermission(permission: Permission) {
  const { data, error } = await getSupabase().auth.getSession();
  if (error || !data.session) throw redirect({ to: "/", replace: true });
  const profile = await currentProfile({ data: { accessToken: data.session.access_token } });
  if (!profile || !hasPermission(profile.role, permission)) {
    throw redirect({ to: "/", replace: true });
  }
}
