import { describe, expect, it } from "vitest";
import { bin, formatPartNumber, movement, newPassword, parseScan, part, partNumber } from "./rules";

describe("part numbers", () => {
  it("accept spaced labels and store digits only", () => {
    expect(partNumber.parse("11 42 7 953 129")).toBe("11427953129");
  });
  it("reject wrong length or letters", () => {
    expect(partNumber.safeParse("1142").success).toBe(false);
    expect(partNumber.safeParse("11A27953129").success).toBe(false);
  });
  it("format like the label", () => {
    expect(formatPartNumber("11427953129")).toBe("11 42 7 953 129");
  });
});

describe("movements", () => {
  const base = { partNumber: "11427953129", qty: "2" };

  it("receive needs a destination shelf", () => {
    expect(movement.safeParse({ ...base, type: "receive" }).success).toBe(false);
    expect(movement.safeParse({ ...base, type: "receive", toBin: "a-01-01" }).success).toBe(true);
  });
  it("pick needs a source shelf", () => {
    expect(movement.safeParse({ ...base, type: "pick", toBin: "A-01-01" }).success).toBe(false);
    expect(movement.safeParse({ ...base, type: "pick", fromBin: "A-01-01" }).success).toBe(true);
  });
  it("move needs two different shelves", () => {
    expect(movement.safeParse({ ...base, type: "move", fromBin: "A-01-01", toBin: "A-01-01" }).success).toBe(false);
    expect(movement.safeParse({ ...base, type: "move", fromBin: "A-01-01", toBin: "B-02-01" }).success).toBe(true);
  });
  it("rejects zero, negative and fractional quantities", () => {
    for (const qty of ["0", "-3", "1.5", "abc"]) {
      expect(movement.safeParse({ ...base, qty, type: "receive", toBin: "A-01-01" }).success).toBe(false);
    }
  });
});

describe("scanning", () => {
  it("recognises shelf QR codes", () => {
    expect(parseScan("BIN:c-05-03")).toEqual({ kind: "bin", code: "C-05-03" });
  });
  it("pulls the part number out of label text", () => {
    expect(parseScan("PN 11 42 7 953 129 QTY 1")).toEqual({ kind: "part", partNumber: "11427953129" });
  });
  it("ignores junk and control characters", () => {
    expect(parseScan("hello").kind).toBe("unknown");
    expect(parseScan("BIN:\u0000A-01-01").kind).toBe("unknown");
  });
});

describe("admin forms", () => {
  it("validate parts and shelves", () => {
    expect(part.safeParse({ partNumber: "11427953129", description: "", reorderLevel: "5" }).success).toBe(false);
    expect(part.safeParse({ partNumber: "11427953129", description: "Oil filter", reorderLevel: "5" }).success).toBe(true);
    expect(bin.safeParse({ code: "A3-2" }).success).toBe(false);
  });
  it("accept a designated shelf letter or none, and reject anything else", () => {
    const p = { partNumber: "11427953129", description: "Oil filter", reorderLevel: "5" };
    expect(part.parse({ ...p, section: "A" }).section).toBe("A");
    expect(part.parse({ ...p, section: "" }).section).toBeUndefined();
    expect(part.safeParse({ ...p, section: "A-01" }).success).toBe(false);
  });
});

describe("new password", () => {
  it("accepts a matching password of 8+ characters", () => {
    expect(newPassword.safeParse({ password: "Warehouse-2027", confirm: "Warehouse-2027" }).success).toBe(true);
  });
  it("rejects short or mismatched passwords", () => {
    expect(newPassword.safeParse({ password: "short", confirm: "short" }).success).toBe(false);
    expect(newPassword.safeParse({ password: "Warehouse-2027", confirm: "Warehouse-2028" }).success).toBe(false);
  });
});
