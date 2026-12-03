import { redirect } from "next/navigation";
import { db, getMe } from "@/lib/supabase";
import { Avatar, sectionColor } from "../ui";
import { updatePerson } from "./actions";
import { BinForm, PartForm } from "./Forms";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const me = await getMe();
  if (me?.role !== "admin") redirect("/");

  const supabase = await db();
  const [{ data: people }, { data: bins }, { data: sections }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role, active").order("full_name"),
    supabase.from("bins").select("code, note").order("code"),
    supabase.from("sections").select("code, name").order("code"),
  ]);

  return (
    <>
      <div className="head"><div><h1>Admin</h1><p className="muted">Parts, shelves and the people who use the app.</p></div></div>

      <section className="card">
        <h2>Add or update a part</h2>
        <p className="muted" style={{ marginTop: -8 }}>Saving an existing part number updates its description, designated shelf and reorder level.</p>
        <PartForm sections={sections ?? []} />
      </section>

      <div className="grid">
        <section className="card">
          <h2>Shelves</h2>
          <BinForm />
          <div style={{ marginTop: 14 }}>
            {(bins ?? []).map((b) => (
              <span key={b.code} className="chip" style={{ borderLeft: `4px solid ${sectionColor(b.code[0])}` }} title={b.note ?? ""}>{b.code}</span>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>People</h2>
          <p className="muted" style={{ marginTop: -8 }}>Add people in Supabase (Authentication → Add user). They appear here as not approved.</p>
          <ul className="feed">
            {(people ?? []).map((p) => (
              <li key={p.id} style={{ alignItems: "center", flexWrap: "wrap" }}>
                <Avatar name={p.full_name || "?"} />
                <div style={{ flex: "1 1 170px" }}>
                  <strong className="nowrap">{p.full_name || "(no name)"}</strong>{" "}
                  <span className={`pill ${p.active ? "ok" : "warn"}`}>{p.active ? p.role : "waiting"}</span>
                </div>
                {p.id === me.id ? <span className="muted">you</span> : (
                  <form className="row" action={updatePerson}>
                    <input type="hidden" name="id" value={p.id} />
                    <select name="role" defaultValue={p.role} aria-label="Role">
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                    <select name="active" defaultValue={String(p.active)} aria-label="Approved">
                      <option value="true">Approved</option>
                      <option value="false">Not approved</option>
                    </select>
                    <button className="ghost">Save</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
