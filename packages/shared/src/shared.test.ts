import { describe, expect, it } from "vitest";
import { PORTS, POEM_GENRES, healthSchema } from "./index";

describe("constants", () => {
  it("keeps every local port in the 78xx series", () => {
    for (const port of Object.values(PORTS)) {
      expect(port).toBeGreaterThanOrEqual(7800);
      expect(port).toBeLessThan(7900);
    }
  });

  it("uses a different port for every service", () => {
    const ports = Object.values(PORTS);
    expect(new Set(ports).size).toBe(ports.length);
  });

  it("lists the eight poem genres from the brief, in order", () => {
    expect(POEM_GENRES).toEqual([
      "romance",
      "terror",
      "wit",
      "gothic",
      "sorrow",
      "dramatic",
      "humorous",
      "emotional",
    ]);
  });
});

describe("healthSchema", () => {
  const valid = {
    status: "ok",
    service: "pen-to-paper-api",
    version: "0.1.0",
    uptimeSeconds: 1,
    time: new Date().toISOString(),
    db: { ok: true, latencyMs: 2, migrations: 1 },
  };

  it("accepts a well-formed health response", () => {
    expect(healthSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an unknown status", () => {
    expect(healthSchema.safeParse({ ...valid, status: "fine" }).success).toBe(false);
  });
});
