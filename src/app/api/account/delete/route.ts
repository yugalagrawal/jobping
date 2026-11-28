import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Permanently deletes the signed-in user and all their data (cascades through every table). */
export async function POST() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { error } = await createAdminClient().auth.admin.deleteUser(data.user.id);
  if (error) return NextResponse.json({ error: "Could not delete account" }, { status: 500 });
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
