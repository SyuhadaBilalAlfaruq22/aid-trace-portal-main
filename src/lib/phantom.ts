import type { Transaction } from "@solana/web3.js";
import { getDevnetConnection, solToLamports } from "@/lib/solana";

interface SolanaPublicKey {
  toString: () => string;
}

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: SolanaPublicKey | null;
  connect: () => Promise<{ publicKey?: SolanaPublicKey | null }>;
  signAndSendTransaction?: (transaction: Transaction) => Promise<{ signature: string }>;
}

declare global {
  interface Window {
    solana?: PhantomProvider;
    phantom?: { solana?: PhantomProvider };
  }
}

function getPhantomProvider(): PhantomProvider | undefined {
  const legacyProvider = window.solana;
  return window.phantom?.solana ?? (legacyProvider?.isPhantom ? legacyProvider : undefined);
}

export async function connectPhantomWallet(): Promise<string> {
  const provider = getPhantomProvider();
  if (!provider) {
    throw new Error("Ekstensi Phantom tidak ditemukan. Pasang Phantom lalu coba lagi.");
  }

  let connection: Awaited<ReturnType<PhantomProvider["connect"]>>;
  try {
    connection = await provider.connect();
  } catch (cause) {
    const detail = cause instanceof Error ? ` Detail: ${cause.message}` : "";
    throw new Error(
      `Phantom gagal tersambung. Pastikan ekstensi aktif, wallet tidak terkunci, lalu setujui permintaan koneksi.${detail}`,
    );
  }

  const publicKey = connection.publicKey ?? provider.publicKey;
  if (!publicKey) {
    throw new Error("Phantom tidak memberikan alamat wallet.");
  }

  return publicKey.toString();
}

export async function sendDevnetTransfer(
  senderAddress: string,
  recipientAddress: string,
  solAmount: number,
): Promise<string> {
  const provider = getPhantomProvider();
  if (!provider?.signAndSendTransaction) {
    throw new Error("Phantom tidak tersedia untuk menandatangani transaksi.");
  }
  if (provider.publicKey?.toString() !== senderAddress) {
    throw new Error("Akun Phantom aktif berubah. Hubungkan kembali wallet Admin.");
  }

  const { PublicKey, SystemProgram, Transaction } = await import("@solana/web3.js");
  const connection = await getDevnetConnection();
  const sender = new PublicKey(senderAddress);
  const recipient = new PublicKey(recipientAddress);
  const latestBlockhash = await connection.getLatestBlockhash("confirmed");
  const transaction = new Transaction({
    feePayer: sender,
    recentBlockhash: latestBlockhash.blockhash,
  }).add(
    SystemProgram.transfer({
      fromPubkey: sender,
      toPubkey: recipient,
      lamports: solToLamports(solAmount),
    }),
  );

  const submission = await provider.signAndSendTransaction(transaction);
  if (!submission.signature) {
    throw new Error("Phantom tidak mengembalikan signature transaksi.");
  }
  return submission.signature;
}
