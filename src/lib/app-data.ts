import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PrefsValue } from "@/components/PrefsForm";
import type { ProfileValue } from "@/components/ProfileForm";
import { DEMO_PREFS, isDemoSession } from "@/lib/demo";

export interface AppContext {
  userId: string;
  email: string;
  plan: "free" | "premium";
  profile: ProfileValue;
  onboarded: boolean;
  prefs: PrefsValue & { active: boolean; last_search_at: string | null };
  telegram: { username: string | null; linked_at: string } | null;
  demo: boolean;
}

/** Loads everything the signed-in pages need. Redirects to /login if there is no session. */
export const getAppContext = cache(async (): Promise<AppContext & { supabase: Awaited<ReturnType<typeof createClient>> }> => {
  if (await isDemoSession()) {
    const jar = await cookies();
    const dec = (k: string) => { try { return decodeURIComponent(jar.get(k)?.value ?? ""); } catch { return ""; } };
    return {
      supabase: null as unknown as Awaited<ReturnType<typeof createClient>>,
      userId: "demo", email: dec("jp_demo_email") || "demo@jobping.app", plan: "free", demo: true,
      onboarded: jar.get("jp_demo_onboarded")?.value === "1",
      profile: { full_name: dec("jp_demo_name"), phone: "", job_title: "Product Manager", notice_period: "", search_urgency: "" },
      prefs: { ...DEMO_PREFS }, telegram: null,
    };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const uid = data.user.id;
  const [profile, prefs, tg] = await Promise.all([
    supabase.from("profiles").select("plan, full_name, phone, job_title, notice_period, search_urgency, onboarded").eq("id", uid).maybeSingle(),
    supabase.from("preferences").select("*").eq("user_id", uid).maybeSingle(),
    supabase.from("telegram_links").select("username, linked_at").eq("user_id", uid).maybeSingle(),
  ]);
  const p = prefs.data;
  const pr = profile.data;
  return {
    supabase,
    userId: uid,
    email: data.user.email ?? "",
    plan: (pr?.plan as "free" | "premium") ?? "free",
    onboarded: pr?.onboarded ?? false,
    profile: { full_name: pr?.onboarded ? pr?.full_name ?? "" : "", phone: pr?.phone ?? "", job_title: pr?.job_title ?? "", notice_period: pr?.notice_period ?? "", search_urgency: pr?.search_urgency ?? "" },
    prefs: {
      titles: p?.titles ?? [], exclude_keywords: p?.exclude_keywords ?? [], locations: p?.locations ?? [],
      work_modes: p?.work_modes ?? ["remote", "hybrid", "onsite"], levels: p?.levels ?? [], experience_years: p?.experience_years ?? null, experience_months: p?.experience_months ?? 0,
      tech_stack: p?.tech_stack ?? [], company_types: p?.company_types ?? [], company_sizes: p?.company_sizes ?? [],
      delivery_hour: p?.delivery_hour ?? 8, email_digest: p?.email_digest ?? true,
      min_salary: p?.min_salary ?? null, salary_currency: p?.salary_currency ?? "INR",
      sources: p?.sources ?? [], active: p?.active ?? true, last_search_at: p?.last_search_at ?? null,
    },
    telegram: tg.data ?? null,
    demo: false,
  };
});
