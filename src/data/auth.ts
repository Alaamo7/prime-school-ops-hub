import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSupabase, getSupabaseForAccessToken } from "./supabase";

export const signIn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email(), password: z.string().min(8) }))
  .handler(async ({ data }) => {
    const supabase = getSupabase();
    const { data: result, error } = await supabase.auth.signInWithPassword(data);
    if (error) throw new Error("Invalid email or password.");
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("active")
      .eq("id", result.user.id)
      .single();
    const { data: userRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", result.user.id)
      .single();
    if (profileError || !profile?.active || roleError || !userRole) {
      await supabase.auth.signOut();
      throw new Error("Account is inactive or has no service desk profile.");
    }
    if (!result.session)
      throw new Error("Email confirmation is required. Confirm your address, then sign in.");
    return {
      id: result.user.id,
      role: userRole.role,
      accessToken: result.session.access_token,
      refreshToken: result.session.refresh_token,
    };
  });

export const signUpRequester = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().email(),
      password: z.string().min(10),
      fullName: z.string().trim().min(2).max(120),
    }),
  )
  .handler(async ({ data }) => {
    const schoolId = import.meta.env["VITE_DEFAULT_SCHOOL_ID"];
    if (!schoolId)
      throw new Error("Public sign-up is disabled. Ask an administrator for an invitation.");
    const { data: result, error } = await getSupabase().auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { full_name: data.fullName } },
    });
    if (error || !result.user) throw new Error(error?.message ?? "Could not create account.");
    return { id: result.user.id, confirmationRequired: !result.session };
  });

export const signOut = createServerFn({ method: "POST" })
  .validator(z.object({ accessToken: z.string().min(20) }))
  .handler(async ({ data }) => {
    const { error } = await getSupabaseForAccessToken(data.accessToken).auth.signOut();
    if (error) throw error;
    return { ok: true };
  });

export const currentProfile = createServerFn({ method: "GET" })
  .validator(z.object({ accessToken: z.string().min(20) }))
  .handler(async ({ data }) => {
    const supabase = getSupabaseForAccessToken(data.accessToken);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(data.accessToken);
    if (error || !user) return null;
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,full_name,email,department_id,job_title_en,job_title_ar,active,school_id")
      .eq("id", user.id)
      .single();
    if (profileError || !profile?.active) return null;
    const { data: userRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .single();
    if (roleError || !userRole) return null;
    return {
      id: profile.id,
      schoolId: profile.school_id,
      name: profile.full_name,
      email: profile.email,
      role: userRole.role,
      departmentId: profile.department_id ?? "",
      jobTitle: { en: profile.job_title_en, ar: profile.job_title_ar },
      active: profile.active,
    };
  });
