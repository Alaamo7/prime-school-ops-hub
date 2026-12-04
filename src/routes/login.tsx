import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/desk/Panel";
import { signIn } from "@/data/auth";
import { getSupabase } from "@/data/supabase";
import { useI18n } from "@/i18n/I18nProvider";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Smart IT Service Desk" },
      { name: "description", content: "Sign in to the Prime International School IT service desk." },
      { property: "og:title", content: "Sign in · Smart IT Service Desk" },
      { property: "og:description", content: "Sign in to the Prime International School IT service desk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});
function LoginPage() {
  const { lang } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ar = lang === "ar";
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-md content-center px-4">
      <Panel
        title={ar ? "تسجيل الدخول" : "Sign in"}
        description={ar ? "استخدم حساب مكتب الدعم" : "Use your service desk account"}
      >
        <form
          className="grid gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              const session = await signIn({ data: { email, password } });
              await getSupabase().auth.setSession({
                access_token: session.accessToken,
                refresh_token: session.refreshToken,
              });
              window.location.assign("/");
            } catch (e) {
              setError(
                e instanceof Error ? e.message : ar ? "تعذر تسجيل الدخول." : "Could not sign in.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{ar ? "كلمة المرور" : "Password"}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? (ar ? "جارٍ الدخول…" : "Signing in…") : ar ? "دخول" : "Sign in"}
          </Button>
        </form>
      </Panel>
    </main>
  );
}
