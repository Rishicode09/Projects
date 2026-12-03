import Link from "next/link";
import { AlertTriangle, ArrowLeftRight, Boxes, ScanLine } from "lucide-react";
import { db, getMe } from "@/lib/supabase";
import { History } from "./history/History";
import { StockRing, stockStatus } from "./ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await db();
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
  const [me, { data: all }, { data: low }, { count: moves }] = await Promise.all([
    getMe(),
    supabase.from("parts").select("reorder_level, stock(qty)"),
    supabase.from("low_stock").select("*").order("on_hand"),
    supabase.from("movements").select("id", { count: "exact", head: true }).gte("created_at", today),
  ]);
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const out = (low ?? []).filter((p) => p.on_hand === 0).length;
  const parts = all?.length ?? 0;
  const ok = (all ?? []).filter((p: any) => stockStatus(p.stock.reduce((n: number, s: any) => n + s.qty, 0), p.reorder_level).cls === "ok").length;

  const stats = [
    { n: parts, label: "Parts", Icon: Boxes, bg: "var(--primary-soft)", fg: "var(--primary)" },
    { n: (low?.length ?? 0) - out, label: "Running low", Icon: AlertTriangle, bg: "var(--warn-bg)", fg: "var(--warn)" },
    { n: out, label: "Out of stock", Icon: AlertTriangle, bg: "var(--bad-bg)", fg: "var(--bad)" },
    { n: moves ?? 0, label: "Movements today", Icon: ArrowLeftRight, bg: "var(--info-bg)", fg: "var(--info)" },
  ];

  return (
    <>
      <div className="head">
        <div>
          <h1>{hello}, {me?.name.split(" ")[0]} 👋</h1>
          <p className="muted">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link href="/scan"><button><ScanLine size={18} />Scan stock</button></Link>
      </div>

      <div className="stats">
        {stats.map(({ n, label, Icon, bg, fg }) => (
          <div key={label} className="card stat">
            <span className="icon" style={{ background: bg, color: fg }}><Icon size={20} /></span>
            <div><div className="big">{n}</div><div className="muted">{label}</div></div>
          </div>
        ))}
      </div>

      <div className="grid">
        <section className="card">
          <h2>Stock health</h2>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            <StockRing ok={ok} short={parts - ok} size={140} />
            <p className="muted" style={{ fontSize: 15 }}><strong style={{ color: "var(--ink)" }}>{ok} of {parts}</strong> parts have enough stock. {parts - ok} need restocking.</p>
          </div>
        </section>
        <section className="card">
          <h2>Reorder soon</h2>
          {low?.length ? (
            <table>
              <tbody>
                {low.map((p) => {
                  const s = stockStatus(p.on_hand, p.reorder_level);
                  const pct = Math.min(100, (p.on_hand / Math.max(1, p.reorder_level)) * 100);
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.description}</strong><div className="muted">{p.on_hand} of {p.reorder_level} minimum</div></td>
                      <td style={{ width: "28%" }}><div className="bar"><i style={{ width: `${pct}%`, background: `var(--${s.cls})` }} /></div></td>
                      <td className="num"><span className={`pill ${s.cls}`}>{s.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <p className="muted">Everything is above its reorder level. 🎉</p>}
        </section>
      </div>
      <section className="card">
        <h2>Latest activity</h2>
        <History limit={6} />
      </section>
    </>
  );
}
