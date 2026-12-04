import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/layout/AppShell";
import { DeskStoreProvider } from "@/data/desk-store";
import { getSupabase, isSupabaseConfigured } from "@/data/supabase";

export const Route = createFileRoute("/_authenticated")({
  // The existing session is browser-owned; never render protected pages during SSR.
  ssr: false,
  beforeLoad: async () => {
    if (!isSupabaseConfigured()) throw redirect({ to: "/login", replace: true });
    const { data, error } = await getSupabase().auth.getSession();
    if (error || !data.session) throw redirect({ to: "/login", replace: true });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <DeskStoreProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </DeskStoreProvider>
  );
}