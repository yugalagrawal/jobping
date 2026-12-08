import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminLogout } from "@/components/AdminLogout";
import { AdminView } from "@/components/AdminView";
import { ADMIN_COOKIE, tokenOk } from "@/lib/admin-auth";
import { loadStats, type Stats } from "@/lib/admin-stats";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const authed = tokenOk((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!authed) return <AdminLogin />;
  let stats: Stats | null = null;
  let problem = "";
  try { stats = await loadStats(); } catch (e) { problem = (e as Error).message; }
  if (!stats) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Could not load the numbers</h1>
        <p className="mt-2 text-ink-2">{problem.includes("credentials") ? "The database keys are not set on this machine." : "The database did not answer."}</p>
        <div className="mt-5"><AdminLogout /></div>
      </div>
    );
  }
  return <AdminView s={stats} />;
}
