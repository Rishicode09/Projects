"use server";
import { revalidatePath } from "next/cache";
import { bin, firstError, part, person } from "@/lib/rules";
import { db, getMe } from "@/lib/supabase";

export type Result = { ok: boolean; message: string } | null;

// Server actions can be called by anyone who can reach the site, so each one
// checks the caller is an admin. The database enforces the same rule again.
async function adminDb() {
  const me = await getMe();
  if (me?.role !== "admin" || !me.active) throw new Error("Admins only");
  return db();
}

/** Add a part, or update the description / reorder level if it already exists. */
export async function savePart(_prev: Result, form: FormData): Promise<Result> {
  const p = part.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, message: firstError(p.error) };
  const { error } = await (await adminDb())
    .from("parts")
    .upsert(
      {
        part_number: p.data.partNumber,
        description: p.data.description,
        reorder_level: p.data.reorderLevel,
        section: p.data.section ?? null,
      },
      { onConflict: "part_number" },
    );
  if (error) return { ok: false, message: "Couldn't save the part." };
  revalidatePath("/", "layout");
  return { ok: true, message: `Saved ${p.data.description}` };
}

export async function addBin(_prev: Result, form: FormData): Promise<Result> {
  const b = bin.safeParse(Object.fromEntries(form));
  if (!b.success) return { ok: false, message: firstError(b.error) };
  const { error } = await (await adminDb()).from("bins").insert({ code: b.data.code, note: b.data.note || null });
  if (error) return { ok: false, message: error.code === "23505" ? "That shelf already exists." : "Couldn't add the shelf." };
  revalidatePath("/admin");
  return { ok: true, message: `Added shelf ${b.data.code}. Print a QR label reading BIN:${b.data.code}` };
}

export async function updatePerson(form: FormData) {
  const p = person.safeParse(Object.fromEntries(form));
  if (!p.success) return;
  await (await adminDb()).from("profiles").update({ role: p.data.role, active: p.data.active }).eq("id", p.data.id);
  revalidatePath("/admin");
}
