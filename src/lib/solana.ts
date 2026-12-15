export async function validateSolanaAddress(address: string): Promise<string> {
  const { PublicKey } = await import("@solana/web3.js");
  try {
    return new PublicKey(address.trim()).toBase58();
  } catch {
    throw new Error("Alamat wallet Solana tidak valid.");
  }
}

type ConnectionType = import("@solana/web3.js").Connection;
let devnetConnection: Promise<ConnectionType> | null = null;

export async function getDevnetConnection(): Promise<ConnectionType> {
  if (!devnetConnection) {
    devnetConnection = (async () => {
      const { Connection } = await import("@solana/web3.js");
      const rpcUrl = import.meta.env["VITE_SOLANA_RPC_URL"] || "https://api.devnet.solana.com";
      return new Connection(rpcUrl, "confirmed");
    })();
  }
  return devnetConnection;
}

export async function getDevnetBalance(address: string): Promise<number> {
  const web3 = await import("@solana/web3.js");
  const connection = await getDevnetConnection();
  return connection.getBalance(new web3.PublicKey(address));
}

export function solToLamports(solAmount: number): number {
  if (!Number.isFinite(solAmount) || solAmount <= 0) {
    throw new Error("Nominal transfer SOL harus lebih dari 0.");
  }

  const lamports = Math.round(solAmount * 1_000_000_000);
  if (!Number.isSafeInteger(lamports) || lamports <= 0) {
    throw new Error("Nominal transfer SOL tidak valid.");
  }

  return lamports;
}

export async function confirmDevnetTransaction(signature: string): Promise<boolean> {
  const connection = await getDevnetConnection();
  const result = await connection.confirmTransaction(signature, "confirmed");
  return result.value.err === null;
}

export function lamportsToSol(balance: number | bigint | null | undefined): number | null {
  if (balance == null) return null;

  const sol = Number(balance) / 1_000_000_000;
  if (!Number.isFinite(sol)) {
    throw new Error("Nilai saldo wallet tidak valid.");
  }

  return sol;
}
