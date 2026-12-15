import { createFileRoute } from "@tanstack/react-router";
import {
  DashboardShell,
  HashLine,
  Panel,
  RoleGate,
  SecurityNotice,
  StatCard,
  StatusBadge,
} from "@/components/aid/ui";
import { NETWORK, rupiah, short, useAid } from "@/lib/aid";

export const Route = createFileRoute("/mahasiswa")({
  head: () => ({
    meta: [
      { title: "Status Bantuan Keluarga — Aid Trace" },
      {
        name: "description",
        content: "Lihat riwayat bantuan sosial keluarga dan bukti penyaluran di Solana Devnet.",
      },
      { property: "og:title", content: "Status Bantuan Keluarga — Aid Trace" },
      { property: "og:description", content: "Status bansos keluarga dan bukti penyaluran." },
    ],
  }),
  component: () => (
    <DashboardShell active="mahasiswa">
      <RoleGate need="penerima">
        <Beneficiary />
      </RoleGate>
    </DashboardShell>
  ),
});

function Beneficiary() {
  const { wallet, recipients } = useAid();
  const mine = recipients.filter((r) => r.wallet === wallet);
  const me = mine[0];
  const received = mine.filter((r) => r.status === "Valid").reduce((a, b) => a + b.amount, 0);
  return (
    <>
      <Panel className="bg-hero-glow p-6">
        <p className="label-mono">Wallet Phantom terhubung · {NETWORK}</p>
        <h1 className="mt-2 font-display text-2xl font-bold">
          {me ? me.name : "Keluarga Penerima"}
        </h1>
        <p className="mt-1 font-mono text-sm text-muted-foreground">{wallet && short(wallet)}</p>
        <SecurityNotice className="mt-4" />
      </Panel>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Bansos Diterima" value={rupiah(received)} tone="primary" />
        <StatCard label="Program Bantuan" value={String(mine.length)} />
        <StatCard
          label="Status Terakhir"
          value={me?.status ?? "—"}
          tone={
            me?.status === "Valid"
              ? "primary"
              : me?.status === "Rejected"
                ? "destructive"
                : "warning"
          }
        />
      </div>
      <Panel className="p-6">
        <p className="font-display font-semibold">Riwayat Bantuan Sosial</p>
        <ol className="mt-4 space-y-3">
          {mine.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/40 p-4"
            >
              <div className="min-w-0">
                <p className="font-medium">{r.program}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {r.id} · {r.date} · <HashLine hash={r.hash} />
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm">{rupiah(r.amount)}</span>
                <StatusBadge status={r.status} />
              </div>
            </li>
          ))}
          {mine.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Belum ada riwayat bansos untuk wallet ini.
            </p>
          )}
        </ol>
      </Panel>
    </>
  );
}
