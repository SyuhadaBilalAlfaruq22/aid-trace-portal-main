import { afterEach, describe, expect, it, vi } from "vitest";
import { connectPhantomWallet, sendDevnetTransfer } from "@/lib/phantom";
import { getDevnetConnection } from "@/lib/solana";

afterEach(() => {
  delete window.solana;
  delete window.phantom;
  vi.restoreAllMocks();
});

describe("connectPhantomWallet", () => {
  it("returns the public key from the connected Phantom account", async () => {
    const address = "ExamplePublicKey111111111111111111111111111";
    const connect = vi.fn().mockResolvedValue({ publicKey: { toString: () => address } });
    window.solana = { isPhantom: true, connect };

    await expect(connectPhantomWallet()).resolves.toBe(address);
    expect(connect).toHaveBeenCalledOnce();
  });

  it("supports the current window.phantom.solana provider", async () => {
    const address = "ExamplePublicKey111111111111111111111111111";
    const connect = vi.fn().mockResolvedValue({ publicKey: { toString: () => address } });
    window.phantom = { solana: { isPhantom: true, connect } };

    await expect(connectPhantomWallet()).resolves.toBe(address);
    expect(connect).toHaveBeenCalledOnce();
  });

  it("does not accept a non-Phantom injected wallet", async () => {
    window.solana = {
      isPhantom: false,
      connect: vi.fn().mockResolvedValue({ publicKey: null }),
    };

    await expect(connectPhantomWallet()).rejects.toThrow("Ekstensi Phantom tidak ditemukan");
  });
});

describe("sendDevnetTransfer", () => {
  it("sets the fee payer and recent blockhash before asking Phantom to sign", async () => {
    const senderAddress = "11111111111111111111111111111111";
    const recipientAddress = "11111111111111111111111111111111";
    const latestBlockhash = "11111111111111111111111111111111";
    const signAndSendTransaction = vi.fn().mockImplementation(async (transaction) => {
      expect(transaction.feePayer?.toBase58()).toBe(senderAddress);
      expect(transaction.recentBlockhash).toBe(latestBlockhash);
      return { signature: "signature" };
    });
    window.solana = {
      isPhantom: true,
      publicKey: { toString: () => senderAddress },
      connect: vi.fn(),
      signAndSendTransaction,
    };
    const web3 = await import("@solana/web3.js");
    const transferInstruction = new web3.TransactionInstruction({
      keys: [],
      programId: web3.SystemProgram.programId,
    });
    vi.spyOn(web3.SystemProgram, "transfer").mockReturnValue(transferInstruction);
    const connection = await getDevnetConnection();
    vi.spyOn(connection, "getLatestBlockhash").mockResolvedValue({
      blockhash: latestBlockhash,
      lastValidBlockHeight: 1,
    });

    await expect(sendDevnetTransfer(senderAddress, recipientAddress, 0.1)).resolves.toBe(
      "signature",
    );
    expect(signAndSendTransaction).toHaveBeenCalledOnce();
  });
});
