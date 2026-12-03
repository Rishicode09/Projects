"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, House, Package, ScanLine, Settings } from "lucide-react";

const LINKS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/scan", label: "Scan", Icon: ScanLine },
  { href: "/stock", label: "Stock", Icon: Package },
  { href: "/history", label: "History", Icon: History },
  { href: "/admin", label: "Admin", Icon: Settings, admin: true },
];

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  return LINKS.filter((l) => isAdmin || !l.admin).map(({ href, label, Icon }) => (
    <Link key={href} href={href} className={path === href ? "on" : ""}><Icon size={18} />{label}</Link>
  ));
}
