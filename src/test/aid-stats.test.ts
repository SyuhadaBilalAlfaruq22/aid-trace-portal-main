import { describe, expect, it } from "vitest";
import { stats, type Recipient } from "@/lib/aid";

const r = (status: Recipient["status"], amount: number): Recipient => ({ id: "x", name: "n", program: "p", amount, transferSol: 0, wallet: "w", walletIsDemo: true, status, hash: null, date: "" });

describe("stats", () => {
  it("success rate = Valid / (Valid + Rejected), pending excluded", () => {
    expect(stats([r("Valid", 1), r("Valid", 1), r("Valid", 1), r("Rejected", 1), r("Pending", 1)]).rate).toBe(75);
  });
  it("total counts only Valid amounts", () => {
    expect(stats([r("Valid", 100), r("Pending", 50), r("Rejected", 30)]).total).toBe(100);
  });
});
