"use client";
import { useActionState, useEffect, useState } from "react";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Check } from "lucide-react";
import { firstError, movement, parseScan } from "@/lib/rules";
import { recordMovement, type Result } from "./actions";
import { Scanner } from "./Scanner";

type Type = "receive" | "pick" | "move";
const TYPES = [
  { value: "receive", label: "In", Icon: ArrowDownToLine },
  { value: "pick", label: "Out", Icon: ArrowUpFromLine },
  { value: "move", label: "Move", Icon: ArrowLeftRight },
] as const;

export function ScanForm() {
  const [type, setType] = useState<Type>("pick");
  const [fields, setFields] = useState({ partNumber: "", fromBin: "", toBin: "", qty: "1", note: "" });
  const [hint, setHint] = useState<string | null>(null);
  const [result, submit, saving] = useActionState<Result, FormData>(recordMovement, null);
  const [stale, setStale] = useState(false); // hide the last result once the form is edited
  const set = (k: keyof typeof fields) => (e: { target: { value: string } }) => {
    setStale(true);
    setFields({ ...fields, [k]: e.target.value });
  };

  // Clear the part and quantity after a successful save, ready for the next scan.
  useEffect(() => {
    if (result?.ok) setFields((f) => ({ ...f, partNumber: "", qty: "1", note: "" }));
  }, [result]);

  /** Put a scanned label into the right box. */
  function onScan(text: string) {
    const s = parseScan(text);
    if (s.kind === "part") return setFields((f) => ({ ...f, partNumber: s.partNumber }));
    if (s.kind === "bin") {
      return setFields((f) => {
        if (type === "receive") return { ...f, toBin: s.code };
        if (type === "pick") return { ...f, fromBin: s.code };
        return f.fromBin && !f.toBin ? { ...f, toBin: s.code } : { ...f, fromBin: s.code, toBin: "" };
      });
    }
    setHint("That label wasn't recognised. Type the code instead.");
  }

  // Quick check before sending (the server checks again).
  function check(form: FormData) {
    const r = movement.safeParse(Object.fromEntries(form));
    setHint(r.success ? null : firstError(r.error));
    setStale(false);
    if (r.success) submit(form);
  }

  return (
    <form className="stack card" action={check}>
      <div className="seg" role="group" aria-label="Movement type">
        {TYPES.map(({ value, label, Icon }) => (
          <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)}><Icon size={17} />{label}</button>
        ))}
      </div>
      <input type="hidden" name="type" value={type} />

      <Scanner onScan={onScan} />

      <label>Part number<input name="partNumber" value={fields.partNumber} onChange={set("partNumber")} placeholder="11 42 7 953 129" inputMode="numeric" /></label>
      {type !== "receive" && <label>From shelf<input name="fromBin" value={fields.fromBin} onChange={set("fromBin")} placeholder="A-01-01" autoCapitalize="characters" /></label>}
      {type !== "pick" && <label>To shelf<input name="toBin" value={fields.toBin} onChange={set("toBin")} placeholder="B-02-01" autoCapitalize="characters" /></label>}
      <label>Quantity<input name="qty" type="number" min={1} value={fields.qty} onChange={set("qty")} inputMode="numeric" /></label>
      <label>Note (optional)<input name="note" value={fields.note} onChange={set("note")} maxLength={200} placeholder="e.g. job number" /></label>

      {hint && <p className="note bad" role="alert">{hint}</p>}
      {!hint && !stale && result && <p className={`note ${result.ok ? "ok" : "bad"}`} role="status">{result.ok && <Check size={16} style={{ verticalAlign: -3, marginRight: 6 }} />}{result.message}</p>}
      <button disabled={saving}>{saving ? "Saving…" : "Save movement"}</button>
    </form>
  );
}
