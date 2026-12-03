"use client";
import { useActionState } from "react";
import { addBin, savePart, type Result } from "./actions";

function Message({ r }: { r: Result }) {
  return r ? <p className={`note ${r.ok ? "ok" : "bad"}`} role="status" style={{ width: "100%" }}>{r.message}</p> : null;
}

export function PartForm({ sections }: { sections: { code: string; name: string }[] }) {
  const [r, action, busy] = useActionState(savePart, null);
  return (
    <form className="row" action={action}>
      <label>Part number<input name="partNumber" required placeholder="11 42 7 953 129" /></label>
      <label style={{ flex: 1 }}>Description<input name="description" required maxLength={200} /></label>
      <label>Designated shelf
        <select name="section" defaultValue="">
          <option value="">Not assigned</option>
          {sections.map((s) => <option key={s.code} value={s.code}>{s.code}: {s.name}</option>)}
        </select>
      </label>
      <label>Reorder at<input name="reorderLevel" type="number" min={0} defaultValue={0} style={{ width: 100 }} /></label>
      <button disabled={busy}>Save part</button>
      <Message r={r} />
    </form>
  );
}

export function BinForm() {
  const [r, action, busy] = useActionState(addBin, null);
  return (
    <form className="row" action={action}>
      <label>Shelf code<input name="code" required placeholder="A-03-02" /></label>
      <label style={{ flex: 1 }}>Note<input name="note" maxLength={100} placeholder="e.g. Brakes" /></label>
      <button disabled={busy}>Add shelf</button>
      <Message r={r} />
    </form>
  );
}
