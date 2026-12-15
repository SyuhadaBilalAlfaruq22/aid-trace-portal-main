import { describe, expect, it } from "vitest";
import {
  getDevnetConnection,
  lamportsToSol,
  solToLamports,
  validateSolanaAddress,
} from "@/lib/solana";

describe("getDevnetConnection", () => {
  it("uses the configured Solana Devnet RPC endpoint", async () => {
    const connection = await getDevnetConnection();
    expect(connection.rpcEndpoint).toBe(
      import.meta.env["VITE_SOLANA_RPC_URL"] || "https://api.devnet.solana.com",
    );
  });
});

describe("lamportsToSol", () => {
  it("converts bigint lamports to SOL using an explicit Number conversion", () => {
    expect(lamportsToSol(1_234_567_890n)).toBeCloseTo(1.23456789);
  });

  it("returns null when the balance has not loaded", () => {
    expect(lamportsToSol(null)).toBeNull();
    expect(lamportsToSol(undefined)).toBeNull();
  });

  it("converts a SOL amount to integer lamports", () => {
    expect(solToLamports(0.125)).toBe(125_000_000);
    expect(() => solToLamports(0)).toThrow("Nominal transfer SOL harus lebih dari 0.");
  });

  it("accepts and normalizes a valid Solana public key", async () => {
    await expect(validateSolanaAddress("11111111111111111111111111111111")).resolves.toBe(
      "11111111111111111111111111111111",
    );
  });

  it("accepts the configured sample recipient Devnet wallet", async () => {
    const address = "AjJdhLqCytZv6Zeafk9JV3YyhXyGCPqGUNVBDLNHjwW8";
    await expect(validateSolanaAddress(address)).resolves.toBe(address);
  });

  it("rejects an invalid Solana public key", async () => {
    await expect(validateSolanaAddress("not-a-public-key")).rejects.toThrow(
      "Alamat wallet Solana tidak valid.",
    );
  });
});
