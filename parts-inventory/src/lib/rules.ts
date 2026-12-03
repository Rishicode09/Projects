/**
 * All the validation rules in one place. Used by the scan screen (instant
 * feedback) and by the server actions (the real check). The database checks
 * again with its own constraints, so bad data can't get in from anywhere.
 */
import { z } from "zod";

/** BMW part numbers: 11 digits, often printed with spaces ("11 42 7 953 129"). */
export const partNumber = z
  .string()
  .transform((v) => v.replace(/[\s.-]/g, ""))
  .pipe(z.string().regex(/^\d{11}$/, "Part number must be 11 digits"));

/** Shelf code: Aisle-Rack-Shelf, e.g. A-03-02. */
export const binCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{1,2}-\d{2}-\d{2}$/, "Shelf code must look like A-03-02");

const optionalBin = binCode.optional().or(z.literal("").transform(() => undefined));

export const movement = z
  .object({
    type: z.enum(["receive", "pick", "move"]),
    partNumber,
    fromBin: optionalBin,
    toBin: optionalBin,
    qty: z.coerce.number().int("Whole numbers only").min(1, "Quantity must be at least 1").max(10_000),
    note: z.string().trim().max(200).optional(),
  })
  .superRefine((m, ctx) => {
    if (m.type !== "receive" && !m.fromBin) ctx.addIssue({ code: "custom", path: ["fromBin"], message: "Scan the shelf you're taking from" });
    if (m.type !== "pick" && !m.toBin) ctx.addIssue({ code: "custom", path: ["toBin"], message: "Scan the shelf you're putting it on" });
    if (m.type === "move" && m.fromBin && m.fromBin === m.toBin) {
      ctx.addIssue({ code: "custom", path: ["toBin"], message: "Pick a different shelf to move to" });
    }
  });
export type Movement = z.infer<typeof movement>;

export const part = z.object({
  partNumber,
  description: z.string().trim().min(1, "Description is required").max(200),
  reorderLevel: z.coerce.number().int().min(0).max(100_000),
  // Designated shelf (section letter); empty means "not assigned".
  section: z.string().regex(/^[A-Z]{1,2}$/, "Pick a designated shelf").optional().or(z.literal("").transform(() => undefined)),
});

export const bin = z.object({ code: binCode, note: z.string().trim().max(100).optional() });

export const person = z.object({
  id: z.string().uuid(),
  role: z.enum(["staff", "admin"]),
  active: z.enum(["true", "false"]).transform((v) => v === "true"),
});

/** New password from the reset screen: typed twice, at least 8 characters. */
export const newPassword = z
  .object({ password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"), confirm: z.string() })
  .refine((p) => p.password === p.confirm, { path: ["confirm"], message: "The two passwords don't match" });

/** First error message from a failed parse, for showing to the user. */
export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Invalid input";

/**
 * Work out what a scanned label is:
 *   shelf labels are QR codes reading "BIN:A-03-02"
 *   part labels contain the 11-digit part number (spaces allowed)
 */
export type Scan = { kind: "bin"; code: string } | { kind: "part"; partNumber: string } | { kind: "unknown" };

export function parseScan(raw: string): Scan {
  const text = raw.trim();
  if (!text || text.length > 200 || /[\u0000-\u001f]/.test(text)) return { kind: "unknown" };
  const bin = /^BIN:([A-Z]{1,2}-\d{2}-\d{2})$/i.exec(text);
  if (bin?.[1]) return { kind: "bin", code: bin[1].toUpperCase() };
  const pn = /(?<!\d)(\d{2})\s?(\d{2})\s?(\d)\s?(\d{3})\s?(\d{3})(?!\d)/.exec(text);
  if (pn) return { kind: "part", partNumber: pn.slice(1, 6).join("") };
  return { kind: "unknown" };
}

/** Show a part number the way it's printed on labels: 11 42 7 953 129 */
export function formatPartNumber(pn: string) {
  return /^\d{11}$/.test(pn) ? `${pn.slice(0, 2)} ${pn.slice(2, 4)} ${pn.slice(4, 5)} ${pn.slice(5, 8)} ${pn.slice(8)}` : pn;
}
