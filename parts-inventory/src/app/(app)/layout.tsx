import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Boxes, LogOut } from "lucide-react";
import { getMe } from "@/lib/supabase";
import { Nav } from "./Nav";
import { Avatar } from "./ui";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/login");

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><span className="logo"><Boxes size={18} /></span>Parts Inventory</div>
        <Nav isAdmin={me.role === "admin"} />
        <div className="me">
          <Avatar name={me.name} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600 }}>{me.name}</div><div className="muted">{me.role}</div></div>
          <form action="/logout" method="post"><button className="ghost" title="Sign out" style={{ padding: 9 }}><LogOut size={16} /></button></form>
        </div>
      </aside>
      <main>
        {me.active ? children : <p className="card">Your account is waiting for an admin to approve it.</p>}
      </main>
    </div>
  );
}
