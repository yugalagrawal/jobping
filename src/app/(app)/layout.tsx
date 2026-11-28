import { AppNav } from "@/components/AppNav";
import { getAppContext } from "@/lib/app-data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAppContext();
  return (
    <>
      <AppNav email={ctx.email} plan={ctx.plan} demo={ctx.demo} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
