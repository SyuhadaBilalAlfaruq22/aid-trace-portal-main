import { useCallback, useEffect, useRef, useState } from "react";
import { LogOut, RefreshCw, WalletCards } from "lucide-react";
import { NETWORK, useAid } from "@/lib/aid";
import { getDevnetBalance, lamportsToSol } from "@/lib/solana";

function shortAddress(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function PhantomBalance({ onDisconnect }: { onDisconnect: () => void }) {
  const { wallet } = useAid();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const refreshBalance = useCallback(async (walletAddress: string) => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    setBalance(null);

    try {
      const lamports = await getDevnetBalance(walletAddress);
      const solBalance = lamportsToSol(lamports);
      if (solBalance === null) {
        throw new Error("Saldo wallet belum tersedia.");
      }
      if (currentRequestId === requestId.current) setBalance(solBalance);
    } catch (cause) {
      if (currentRequestId === requestId.current) {
        setError(cause instanceof Error ? cause.message : "Gagal mengambil saldo Phantom.");
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (wallet) {
      void refreshBalance(wallet);
    } else {
      requestId.current += 1;
      setBalance(null);
      setLoading(false);
      setError(null);
    }

    return () => {
      requestId.current += 1;
    };
  }, [wallet, refreshBalance]);

  if (!wallet) return null;

  return (
    <section className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white shadow-inner">
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold text-teal-50">
          <WalletCards aria-hidden="true" className="size-4" />
          Wallet Phantom
        </p>
        <p className="mt-3 font-display text-2xl font-bold tracking-tight">
          {loading ? "Memuat saldo…" : balance == null ? "— SOL" : `${balance.toFixed(4)} SOL`}
        </p>
        <p className="mt-1 font-mono text-[11px] text-teal-100">
          {shortAddress(wallet)} · {NETWORK}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-xs text-rose-100">
            {error}
          </p>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void refreshBalance(wallet)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2 py-2 text-[11px] font-semibold transition hover:bg-white/25 disabled:opacity-60"
        >
          <RefreshCw aria-hidden="true" className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Perbarui saldo
        </button>
        <button
          type="button"
          onClick={onDisconnect}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-2 py-2 text-[11px] font-semibold text-teal-50 transition hover:bg-white/10"
        >
          <LogOut aria-hidden="true" className="size-3.5" />
          Putuskan
        </button>
      </div>
    </section>
  );
}
