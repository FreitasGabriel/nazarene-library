import { Sidebar } from "@/components/sidebar";
import { requireUser } from "@/lib/auth";
import { hasBrandFiles } from "@/lib/brand";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar name={user.name} isAdmin={user.role === "ADMIN"} showLogo={hasBrandFiles()} />
      <main className="flex-1 min-w-0 px-6 pt-8 pb-12 lg:px-12 xl:px-18 lg:pt-16 lg:pb-18">
        <div className="mx-auto max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}
