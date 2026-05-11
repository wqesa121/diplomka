import Link from "next/link";
import { FileText, LayoutDashboard, PlusCircle, Shield } from "lucide-react";

import { auth } from "@/auth";
import { logoutAction } from "@/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const navItems = [
  {
    href: "/admin",
    title: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/admin/articles",
    title: "Articles",
    icon: FileText,
  },
  {
    href: "/admin/articles/new",
    title: "New Article",
    icon: PlusCircle,
  },
  {
    href: "/admin/audit",
    title: "Audit Logs",
    icon: Shield,
    adminOnly: true,
  },
];

export async function AdminSidebar() {
  const session = await auth();

  return (
    <aside className="w-full border-b border-zinc-200 bg-white md:sticky md:top-0 md:h-screen md:w-72 md:border-b-0 md:border-r">
      <div className="flex h-full flex-col p-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">NeuraCMS</p>
          <h2 className="mt-2 text-2xl font-semibold text-zinc-900">Admin Panel</h2>
          <p className="mt-1 text-sm text-zinc-600">{session?.user?.email}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-zinc-500">
            Role: {session?.user?.role ?? "guest"}
          </p>
        </div>
        <Separator className="my-5" />
        <nav className="flex flex-1 flex-col gap-2">
          {navItems.map((item) => {
            if (item.adminOnly && session?.user?.role !== "admin") {
              return null;
            }

            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-zinc-700 transition hover:bg-zinc-100"
              >
                <Icon className="h-4 w-4" />
                <span className="font-medium">{item.title}</span>
              </Link>
            );
          })}
        </nav>
        <form action={logoutAction}>
          <Button className="w-full" variant="outline" type="submit">
            Logout
          </Button>
        </form>
      </div>
    </aside>
  );
}
