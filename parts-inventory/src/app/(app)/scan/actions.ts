"use server";
import { revalidatePath } from "next/cache";
import { firstError, formatPartNumber, movement } from "@/lib/rules";
import { db } from "@/lib/supabase";

export type Result = { ok: boolean; message: string } | null;

const done = { receive: "Received", pick: "Picked", move: "Moved" } as const;

export async function recordMovement(_prev: Result, form: FormData): Promise<Result> {
  const parsed = movement.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const m = parsed.data;

  const { error } = await (await db()).rpc("record_movement", {
    p_type: m.type,
    p_part_number: m.partNumber,
    p_from: m.fromBin ?? null,
    p_to: m.toBin ?? null,
    p_qty: m.qty,
    p_note: m.note ?? null,
  });
  // P0001 = a rule in record_movement() said no; its message is written for people.
  if (error) return { ok: false, message: error.code === "P0001" ? error.message : "Couldn't save. Please try again." };

  revalidatePath("/");
  const where = [m.fromBin, m.toBin].filter(Boolean).join(" → ");
  return { ok: true, message: `${done[m.type]} ${m.qty} × ${formatPartNumber(m.partNumber)} (${where})` };
}
