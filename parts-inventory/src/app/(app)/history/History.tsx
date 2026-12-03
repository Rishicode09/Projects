import { formatPartNumber } from "@/lib/rules";
import { db } from "@/lib/supabase";
import { ago, Avatar, MOVE } from "../ui";

/** Activity feed of stock movements: who did what, where and when. */
export async function History({ limit }: { limit: number }) {
  const supabase = await db();
  const { data } = await supabase
    .from("movements")
    .select(`id, type, qty, note, created_at, parts(part_number, description),
             from:bins!movements_from_bin_fkey(code), to:bins!movements_to_bin_fkey(code), profiles(full_name)`)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data?.length) return <p className="muted">No movements yet.</p>;
  return (
    <ul className="feed">
      {data.map((m: any) => {
        const t = MOVE[m.type as keyof typeof MOVE];
        return (
          <li key={m.id}>
            <Avatar name={m.profiles?.full_name ?? "?"} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div><strong>{m.profiles?.full_name}</strong> · {m.qty} × {m.parts?.description}</div>
              <div className="muted">
                {formatPartNumber(m.parts?.part_number ?? "")} · {[m.from?.code, m.to?.code].filter(Boolean).join(" → ")}
                {m.note && ` · ${m.note}`}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <span className={`pill ${t.cls}`}>{t.label}</span>
              <div className="muted nowrap" title={new Date(m.created_at).toLocaleString("en-GB")}>{ago(m.created_at)}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
