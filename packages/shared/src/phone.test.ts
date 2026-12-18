import { describe, expect, it } from "vitest";
import { detectNetwork, normalizeUgPhone, phoneHint } from "./phone";

describe("Uganda phone numbers", () => {
  it("reads the ways people type a number", () => {
    for (const n of ["0772 123 456", "+256772123456", "256-772-123456", "772123456"])
      expect(normalizeUgPhone(n), n).toBe("256772123456");
  });
  it("refuses what is not a Uganda mobile number", () => {
    for (const n of ["0412 123456", "12345", "+254712345678", "07721234567"])
      expect(normalizeUgPhone(n), n).toBeNull();
  });
  it("guesses the network from the prefix", () => {
    expect(detectNetwork("256772123456")).toBe("mtn");
    expect(detectNetwork("256782123456")).toBe("mtn");
    expect(detectNetwork("256702123456")).toBe("airtel");
    expect(detectNetwork("256752123456")).toBe("airtel");
    expect(detectNetwork("256712123456")).toBeNull();
  });
  it("keeps only the last digits", () => {
    expect(phoneHint("256772123456")).toBe("•••• 3456");
  });
});
