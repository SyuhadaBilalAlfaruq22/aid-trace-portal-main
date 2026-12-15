import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  Blocks,
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UsersRound,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { NETWORK, short, useAid, type Role, type Status } from "@/lib/aid";
import { connectPhantomWallet } from "@/lib/phantom";
import { PhantomBalance } from "./phantom-balance";

const statusCls: Record<Status, string> = {
  Valid: "bg-primary/15 text-primary border-primary/30",
  Pending: "bg-warning/15 text-warning border-warning/30",
  Rejected: "bg-destructive/15 text-destructive border-destructive/30",
};
export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusCls[status]}`}
    >
      {status}
    </span>
  );
}

export function Panel({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} className={`glass rise ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone = "default",
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "primary" | "indigo" | "warning" | "destructive";
  icon?: LucideIcon;
}) {
  const styles = {
    default: {
      value: "text-foreground",
      border: "border-slate-300",
      icon: "bg-slate-100 text-slate-600",
    },
    primary: {
      value: "text-primary",
      border: "border-primary",
      icon: "bg-primary/10 text-primary",
    },
    indigo: {
      value: "text-indigo-600",
      border: "border-indigo-500",
      icon: "bg-indigo-50 text-indigo-600",
    },
    warning: {
      value: "text-amber-600",
      border: "border-amber-500",
      icon: "bg-amber-50 text-amber-600",
    },
    destructive: {
      value: "text-rose-600",
      border: "border-rose-500",
      icon: "bg-rose-50 text-rose-600",
    },
  }[tone];
  const Icon = icon;
  return (
    <Panel
      className={`group border-l-4 ${styles.border} p-5 hover:-translate-y-0.5 hover:shadow-lg`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label-mono">{label}</p>
          <p className={`mt-2 font-display text-2xl font-bold ${styles.value}`}>{value}</p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        {Icon && (
          <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${styles.icon}`}>
            <Icon aria-hidden="true" className="size-5" />
          </span>
        )}
      </div>
    </Panel>
  );
}

export function BarChart({ data, title }: { data: { m: string; v: number }[]; title: string }) {
  const max = Math.max(...data.map((d) => d.v));
  return (
    <Panel className="p-6">
      <p className="label-mono mb-4">{title}</p>
      <div className="flex h-36 items-end gap-3">
        {data.map((d, i) => (
          <div key={d.m} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className="font-mono text-[10px] text-muted-foreground">{d.v.toFixed(1)}</span>
            <div
              className="w-full rounded-t-xl bg-gradient-to-t from-teal-700 to-emerald-400"
              style={{
                height: `${(d.v / max) * 100}%`,
                opacity: 0.3 + (0.7 * (i + 1)) / data.length,
              }}
            />
            <span className="font-mono text-[10px] text-muted-foreground">{d.m}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function SuccessDonut({
  valid,
  pending,
  rejected,
}: {
  valid: number;
  pending: number;
  rejected: number;
}) {
  const total = valid + pending + rejected || 1;
  const a = (valid / total) * 360,
    b = a + (pending / total) * 360;
  return (
    <Panel className="p-6">
      <p className="label-mono mb-4">Status Penyaluran Bansos</p>
      <div className="flex items-center gap-6">
        <div
          className="relative size-28 shrink-0 rounded-full"
          style={{
            background: `conic-gradient(var(--primary) 0 ${a}deg, var(--warning) ${a}deg ${b}deg, var(--destructive) ${b}deg 360deg)`,
          }}
        >
          <div className="absolute inset-3 grid place-items-center rounded-full bg-background font-display text-lg font-bold">
            {Math.round((valid / total) * 100)}%
          </div>
        </div>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            Valid · {valid}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-warning" />
            Pending · {pending}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-destructive" />
            Rejected · {rejected}
          </li>
        </ul>
      </div>
    </Panel>
  );
}

export function SecurityNotice({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-[12px] text-warning ${className}`}
    >
      <span aria-hidden>⚠</span>
      <span>
        Jangan pernah bagikan private key atau seed phrase. Pastikan Phantom memakai Devnet; setiap
        transfer memerlukan persetujuan Phantom sebelum dikirim.
      </span>
    </div>
  );
}

export function HashLine({
  hash,
  status,
  transactionAt,
  rejectionReason,
  rejectedAt,
}: {
  hash: string | null;
  status?: Status;
  transactionAt?: string | undefined;
  rejectionReason?: string | undefined;
  rejectedAt?: string | undefined;
}) {
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  if (status === "Rejected")
    return (
      <div className="space-y-1">
        <p className="inline-flex max-w-64 rounded-lg border border-destructive/20 bg-destructive/10 px-2 py-1 text-xs leading-relaxed text-destructive">
          {rejectionReason || "Alasan penolakan belum dicatat"}
        </p>
        {rejectedAt && (
          <p className="text-[10px] text-muted-foreground">
            Ditolak: {new Date(rejectedAt).toLocaleString("id-ID")}
          </p>
        )}
      </div>
    );

  if (!hash)
    return <span className="font-mono text-xs text-muted-foreground">— belum tercatat</span>;

  const explorerUrl = `https://explorer.solana.com/tx/${encodeURIComponent(hash)}?cluster=devnet`;
  const copyHash = async () => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
    } catch {
      setCopyError("Gagal menyalin hash.");
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-xs text-muted-foreground" title={hash}>
          {short(hash)}
        </span>
        <button
          type="button"
          onClick={copyHash}
          aria-label="Salin hash transaksi"
          title={copiedHash === hash ? "Tersalin!" : "Salin Hash"}
          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
        >
          {copiedHash === hash ? (
            <Check aria-hidden="true" className="size-3" />
          ) : (
            <Copy aria-hidden="true" className="size-3" />
          )}
          {copiedHash === hash ? "Tersalin!" : "Salin Hash"}
        </button>
        <a
          href={explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
        >
          Lihat di Explorer <ExternalLink aria-hidden="true" className="size-3" />
        </a>
      </div>
      {transactionAt && (
        <p className="text-[10px] text-muted-foreground">
          Dicatat: {new Date(transactionAt).toLocaleString("id-ID")}
        </p>
      )}
      {copyError && (
        <p role="alert" className="text-[10px] text-destructive">
          {copyError}
        </p>
      )}
    </div>
  );
}

export function TopBar() {
  const { role, wallet, disconnect } = useAid();
  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5">
        <Link to="/" className="font-display font-semibold">
          BansosChain
        </Link>
        <span className="hidden font-mono text-[10px] uppercase tracking-[.2em] text-primary md:inline">
          Network: {NETWORK}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <Link to="/audit" className="text-sm text-muted-foreground hover:text-foreground">
            Audit Publik
          </Link>
          {wallet && (
            <button
              onClick={disconnect}
              className="rounded-lg border border-border bg-panel/40 px-3 py-1.5 font-mono text-[11px]"
              title="Putuskan wallet Phantom"
            >
              {role} · {short(wallet)} ✕
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export function ConnectWallet({
  label = "Hubungkan Phantom",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "light";
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { connect } = useAid();
  const nav = useNavigate();
  const pick = async (r: Role) => {
    if (r === "publik") {
      nav({ to: "/audit" });
      setOpen(false);
      return;
    }

    setBusy(r);
    setError(null);
    try {
      const wallet = await connectPhantomWallet();
      connect(r, wallet);
      nav({ to: r === "admin" ? "/admin" : "/mahasiswa" });
      setOpen(false);
    } catch (cause) {
      console.error("Gagal menghubungkan wallet Phantom:", cause);
      setError(cause instanceof Error ? cause.message : "Gagal menghubungkan Phantom.");
    } finally {
      setBusy(null);
    }
  };
  const roles: { r: Role; t: string; d: string }[] = [
    { r: "admin", t: "Admin Program Bansos", d: "Kelola keluarga & catat penyaluran" },
    { r: "penerima", t: "Keluarga Penerima", d: "Pantau status bantuan sosial" },
    { r: "publik", t: "Publik / Auditor", d: "Telusuri jejak audit tanpa login" },
  ];
  const buttonClass =
    variant === "light"
      ? "rounded-xl bg-white px-4 py-2.5 font-display text-xs font-bold text-teal-800 shadow-md transition hover:bg-teal-50"
      : "rounded-2xl bg-primary px-5 py-2.5 font-display text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110";
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
        {label}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass w-full max-w-md bg-popover p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Pilih peran"
          >
            <p className="label-mono">Hubungkan Phantom · {NETWORK}</p>
            <h2 className="mt-2 font-display text-xl font-semibold">Pilih peran Anda</h2>
            <div className="mt-4 space-y-2">
              {roles.map((x) => (
                <button
                  key={x.r}
                  type="button"
                  disabled={!!busy}
                  onClick={() => pick(x.r)}
                  className="w-full rounded-xl border border-border bg-panel/50 p-4 text-left transition hover:border-primary/60 disabled:opacity-60"
                >
                  <span className="block text-sm font-medium">{x.t}</span>
                  <span className="block text-xs text-muted-foreground">
                    {busy === x.r ? "Menghubungkan Phantom…" : x.d}
                  </span>
                </button>
              ))}
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <SecurityNotice className="mt-4" />
          </div>
        </div>
      )}
    </>
  );
}

export function DashboardShell({
  active,
  children,
}: {
  active: "admin" | "mahasiswa" | "audit";
  children: ReactNode;
}) {
  const { wallet, disconnect } = useAid();
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentClass = "bg-white/15 text-white shadow-inner";
  const inactiveClass = "text-teal-50/80 hover:bg-white/10 hover:text-white";

  const closeMenu = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-background">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup menu navigasi"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={closeMenu}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-gradient-to-b from-teal-800 via-teal-700 to-emerald-600 text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-5">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/15 shadow-inner">
              <Blocks aria-hidden="true" className="size-6" />
            </span>
            <span>
              <span className="block font-display text-lg font-bold tracking-tight">
                BansosChain
              </span>
              <span className="mt-1 inline-flex rounded-full border border-emerald-200/30 bg-emerald-200/15 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[.14em] text-emerald-50">
                SOLANA DEVNET
              </span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={closeMenu}
            className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 lg:hidden"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="space-y-1 px-3 py-5">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[.18em] text-teal-100/60">
            Menu utama
          </p>
          <Link
            to="/admin"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${active === "admin" ? currentClass : inactiveClass}`}
          >
            <LayoutDashboard aria-hidden="true" className="size-5" />
            Dashboard Penyaluran
          </Link>
          <a
            href="/admin#penerima"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${inactiveClass}`}
          >
            <UsersRound aria-hidden="true" className="size-5" />
            Data Penerima
          </a>
          <Link
            to="/audit"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${active === "audit" ? currentClass : inactiveClass}`}
          >
            <ShieldCheck aria-hidden="true" className="size-5" />
            Audit Publik
          </Link>
          <Link
            to="/mahasiswa"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${active === "mahasiswa" ? currentClass : inactiveClass}`}
          >
            <WalletCards aria-hidden="true" className="size-5" />
            Status Bantuan
          </Link>
        </nav>

        <div className="mt-auto space-y-4 p-4">
          <div className="h-px bg-white/15" />
          {wallet ? (
            <PhantomBalance onDisconnect={disconnect} />
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <WalletCards aria-hidden="true" className="size-4" />
                Wallet Phantom
              </p>
              <p className="mt-2 text-xs leading-relaxed text-teal-50/75">
                Hubungkan wallet untuk melihat saldo SOL Devnet.
              </p>
              <div className="mt-4">
                <ConnectWallet label="Hubungkan wallet" variant="light" />
              </div>
            </div>
          )}
          <p className="px-1 text-[10px] leading-relaxed text-teal-100/55">
            Data penerima disimpan off-chain. Jangan bagikan private key atau seed phrase.
          </p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[280px]">
        <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-xl">
          <div className="flex h-[68px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-border bg-white p-2 text-foreground shadow-sm transition hover:border-primary/40 hover:text-primary lg:hidden"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
              <span className="font-display font-bold text-foreground lg:hidden">BansosChain</span>
              <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
                <span className="size-2 rounded-full bg-emerald-500" />
                Jaringan aktif
                <span className="font-mono text-xs text-primary">{NETWORK}</span>
              </div>
            </div>
            <span className="hidden items-center gap-2 rounded-full border border-teal-100 bg-white/80 px-3 py-1.5 font-mono text-[10px] font-semibold text-teal-700 shadow-sm sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              DATA SIMULASI
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
          <Footer />
        </main>
      </div>
    </div>
  );
}

export function RoleGate({ need, children }: { need: Role; children: ReactNode }) {
  const { role } = useAid();
  if (role === need) return <>{children}</>;
  return (
    <Panel className="p-8 text-center">
      <p className="label-mono">Akses dibatasi</p>
      <h2 className="mt-2 font-display text-xl font-semibold">
        Halaman ini khusus peran {need === "admin" ? "Admin Bansos" : "Keluarga Penerima"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Hubungkan wallet Phantom dengan peran yang sesuai untuk melanjutkan.
      </p>
      <div className="mt-5 flex justify-center">
        <ConnectWallet />
      </div>
    </Panel>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <span className="font-display font-semibold text-foreground">BansosChain</span>
        <span className="font-mono">Bansos · Phantom Devnet · Data simulasi off-chain</span>
      </div>
    </footer>
  );
}
