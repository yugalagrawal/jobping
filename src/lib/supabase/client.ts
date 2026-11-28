import { createBrowserClient } from "@supabase/ssr";

/** Harmless stand-in used only in local demo mode (no Supabase configured): every call succeeds and does nothing. */
function demoStub(): ReturnType<typeof createBrowserClient> {
  const result = { data: null, error: null };
  const chain: unknown = new Proxy(function () {}, {
    get: (_t, prop) => (prop === "then" ? (resolve: (v: unknown) => void) => resolve(result) : chain),
    apply: () => chain,
  });
  return {
    auth: {
      signOut: async () => { await fetch("/api/demo/login", { method: "DELETE" }); return { error: null }; },
    },
    from: () => chain,
  } as unknown as ReturnType<typeof createBrowserClient>;
}

export function createClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return demoStub();
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
