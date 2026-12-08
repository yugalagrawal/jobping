"use client";
import { useRouter } from "next/navigation";

export function AdminLogout() {
  const router = useRouter();
  return <button className="btn btn-ghost btn-sm" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.refresh(); }}>Lock</button>;
}
