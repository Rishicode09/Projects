// Small shared pieces for the soft board-style interface.
const HUES = ["#7c6cf2", "#2bb3a3", "#f0a33a", "#e86b8a", "#3fa8e8", "#8a6fdf", "#4cb76b"];

/** Colour per shelf section (A violet, B teal, C amber, D rose…), grey when unassigned. */
export const sectionColor = (code?: string | null) => (code ? HUES[(code.charCodeAt(0) - 65) % HUES.length] : "#9aa0b4");

/** Round initials badge with a colour that stays the same for each name. */
export function Avatar({ name }: { name: string }) {
  const hue = HUES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % HUES.length];
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  return <span className="avatar" style={{ background: hue }} title={name}>{initials}</span>;
}

export function stockStatus(total: number, reorderAt: number) {
  if (total === 0) return { label: "Out of stock", cls: "bad" };
  if (reorderAt > 0 && total <= reorderAt) return { label: "Low", cls: "warn" };
  return { label: "In stock", cls: "ok" };
}

export const MOVE = { receive: { label: "In", cls: "ok" }, pick: { label: "Out", cls: "warn" }, move: { label: "Move", cls: "info" } } as const;

/** "5 min ago", "3 h ago", "2 days ago". */
export function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });
  if (mins < 60) return rtf.format(-mins, "minute");
  if (mins < 1440) return rtf.format(-Math.round(mins / 60), "hour");
  return rtf.format(-Math.round(mins / 1440), "day");
}

/**
 * Ring showing the % of parts with enough stock, with the percentage in the middle.
 * White centre, tinted green or red track with a soft glow of the same colour.
 * On load the ring sweeps round to its value and the number fades in (CSS only). Green when at least half the parts have enough stock, red when fewer do.
 */
export function StockRing({ ok, short, size = 140 }: { ok: number; short: number; size?: number }) {
  const total = ok + short, pct = total ? Math.round((ok / total) * 100) : 0;
  const good = pct >= 50, C = 2 * Math.PI * 42;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" overflow="visible" className={good ? "glow-good" : "glow-bad"} style={{ flex: "none" }}
      aria-label={`${pct}% of parts have enough stock (${ok} of ${total})`}>
      <title>{`${ok} of ${total} parts have enough stock`}</title>
      <circle r="42" cx="50" cy="50" fill="none" stroke={good ? "var(--ok-bg)" : "var(--bad-bg)"} strokeWidth="7.2" />
      {pct > 0 && <circle r="42" cx="50" cy="50" fill="none" stroke={good ? "var(--good)" : "var(--critical)"} strokeWidth="7.2" className="ring-arc"
        style={{ ["--len" as string]: (pct / 100) * C }} strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} transform="rotate(-90 50 50)" />}
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fontSize="19" fontWeight="700" className="ring-num"
        fill={good ? "var(--ok)" : "var(--bad)"}>{pct}%</text>
    </svg>
  );
}
