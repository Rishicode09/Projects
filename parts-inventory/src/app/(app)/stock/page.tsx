import Link from "next/link";
import { Search } from "lucide-react";
import { formatPartNumber } from "@/lib/rules";
import { db } from "@/lib/supabase";
import { sectionColor, StockRing, stockStatus } from "../ui";
import { ShelfLink } from "./ShelfLink";

export const dynamic = "force-dynamic";
const FILTERS = [["", "All parts"], ["low", "Low"], ["out", "Out of stock"]];

export default async function StockPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const params = await searchParams;
  const q = (params.q ?? "").replace(/[^\w\s-]/g, "").trim().slice(0, 50);
  const supabase = await db();

  let query = supabase
    .from("parts")
    .select("id, part_number, description, reorder_level, section, sections(name), stock(qty, bins(code))")
    .order("description")
    .limit(300);
  if (q) {
    const digits = q.replace(/\D/g, "");
    query = digits.length >= 3 ? query.like("part_number", `%${digits}%`) : query.ilike("description", `%${q}%`);
  }
  const all = ((await query).data ?? []).map((p: any) => {
    const shelves = (p.stock ?? []).filter((s: any) => s.qty > 0);
    const total = shelves.reduce((n: number, s: any) => n + s.qty, 0);
    return { ...p, shelves, total, status: stockStatus(total, p.reorder_level) };
  });
  const rows = all.filter((p) => !params.show || (params.show === "out" ? p.total === 0 : p.status.cls !== "ok"));
  // Per designated shelf: how many parts have enough stock (for the pie charts).
  const shelves = new Map<string, { name: string; ok: number; short: number }>();
  for (const p of all) {
    const key = p.section ?? "~";
    const s = shelves.get(key) ?? { name: p.section ? p.sections?.name : "No designated shelf", ok: 0, short: 0 };
    p.status.cls === "ok" ? s.ok++ : s.short++;
    shelves.set(key, s);
  }

  // One board group per designated shelf, like A Engine parts, B Brakes & Suspension…
  const groups = new Map<string, { name: string; rows: typeof rows }>();
  for (const p of rows) {
    const key = p.section ?? "~";
    if (!groups.has(key)) groups.set(key, { name: p.section ? `${p.section} · ${p.sections?.name}` : "No designated shelf", rows: [] });
    groups.get(key)!.rows.push(p);
  }

  return (
    <>
      <div className="head">
        <div><h1>Stock</h1><p className="muted">Grouped by designated shelf. ⚠ marks stock sitting on another shelf.</p></div>
        <form className="row" method="get">
          <input name="q" defaultValue={q} placeholder="Search parts…" aria-label="Search" />
          {params.show && <input type="hidden" name="show" value={params.show} />}
          <button className="ghost" aria-label="Search"><Search size={18} /></button>
        </form>
      </div>
      <div className="row" style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {FILTERS.map(([v, label]) => (
          <Link key={v} href={v ? `?show=${v}` : "?"} className={`pill ${(params.show ?? "") === v ? "info" : ""}`} style={{ border: "1px solid var(--line)" }}>{label}</Link>
        ))}
      </div>

      <div className="stats shelves">
        {[...shelves.entries()].sort().map(([key, s]) => (
          <ShelfLink key={key} target={`shelf-${key}`} className="card stat" style={{ color: "inherit", borderTop: `4px solid ${sectionColor(key === "~" ? null : key)}` }}>
            <StockRing ok={s.ok} short={s.short} size={68} />
            <div>
              <strong>{key === "~" ? "" : `${key} · `}{s.name}</strong>
              <div className="muted">{s.ok} of {s.ok + s.short} parts have enough</div>
            </div>
          </ShelfLink>
        ))}
      </div>

      {[...groups.entries()].sort().map(([key, g]) => (
        <section key={key} id={`shelf-${key}`} tabIndex={-1} className="card group" style={{ ["--c" as string]: sectionColor(key === "~" ? null : key) }}>
          <header>{g.name} <span className="muted" style={{ fontWeight: 500 }}>{g.rows.length} parts</span></header>
          <table>
            <thead><tr><th>Part</th><th>Status</th><th>Where</th><th className="num">Total</th><th className="num">Reorder at</th></tr></thead>
            <tbody>
              {g.rows.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.description}</strong><div className="muted nowrap">{formatPartNumber(p.part_number)}</div></td>
                  <td><span className={`pill ${p.status.cls}`}>{p.status.label}</span></td>
                  <td>
                    {p.shelves.map((s: any) => {
                      const misplaced = p.section && !s.bins.code.startsWith(`${p.section}-`);
                      return <span key={s.bins.code} className="chip" title={misplaced ? `Belongs on shelf ${p.section}` : undefined}>{s.bins.code} · {s.qty}{misplaced && " ⚠"}</span>;
                    })}
                  </td>
                  <td className="num"><strong>{p.total}</strong></td>
                  <td className="num muted">{p.reorder_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {!rows.length && <p className="card muted">No parts match.</p>}
    </>
  );
}
