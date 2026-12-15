import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ConnectWallet,
  Footer,
  SecurityNotice,
  TopBar,
  StatCard,
  BarChart,
} from "@/components/aid/ui";
import { TanyaAI } from "@/components/TanyaAI";
import { MONTHLY, rupiah, short, stats, useAid } from "@/lib/aid";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aid Trace — Transparansi Bansos Rakyat" },
      {
        name: "description",
        content:
          "Pantau penyaluran bantuan sosial keluarga prasejahtera secara transparan dengan bukti transaksi Solana Devnet.",
      },
      { property: "og:title", content: "Aid Trace — Transparansi Bansos Rakyat" },
      {
        property: "og:description",
        content: "Penyaluran bantuan sosial tercatat dan dapat diaudit. Prototype simulasi.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { recipients, wallet } = useAid();
  const s = stats(recipients);
  return (
    <div className="min-h-screen">
      <TopBar />
      <header className="relative overflow-hidden">
        <div className="bg-hero-glow pointer-events-none absolute inset-0" />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-24 pt-28 sm:pt-32 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rise">
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 font-mono text-[11px] uppercase tracking-[.18em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-accent" />
              Penyaluran Bansos yang Transparan
            </span>
            <h1 className="mt-6 text-balance font-display text-5xl font-bold leading-[1.02] tracking-tight md:text-6xl">
              Bantuan untuk keluarga,{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                tercatat &amp; dapat diaudit.
              </span>
            </h1>
            <p className="mt-5 max-w-[46ch] leading-relaxed text-muted-foreground">
              Pantau Bantuan Langsung Tunai, sembako, rumah layak huni, modal usaha mikro, dan
              bantuan kesehatan keluarga dalam satu jejak penyaluran yang transparan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ConnectWallet />
              <Link
                to="/audit"
                className="rounded-2xl border border-border bg-card px-5 py-2.5 font-display text-sm font-semibold transition hover:bg-secondary"
              >
                Cari Jejak Audit
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-2 text-xs">
              {["Admin Program Bansos", "Keluarga Penerima", "Publik / Auditor"].map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-border bg-card px-4 py-2 font-semibold text-muted-foreground"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <div className="glass relative overflow-hidden p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 size-32 rounded-full bg-primary/10 blur-3xl" />
              <div className="label-mono flex justify-between">
                <span>Wallet Phantom</span>
                <span className="flex items-center gap-1 text-accent">
                  <span className="size-1 rounded-full bg-accent" />
                  {wallet ? "Terhubung" : "Belum terhubung"}
                </span>
              </div>
              <div className="mt-4 grid h-40 place-items-center rounded-2xl border border-border bg-secondary">
                <span className="font-mono text-sm font-bold">
                  {wallet ? `${short(wallet)} · Devnet` : "Hubungkan Phantom · Devnet"}
                </span>
              </div>
              {!wallet && (
                <div className="mt-4 flex justify-center">
                  <ConnectWallet label="Hubungkan wallet" variant="light" />
                </div>
              )}
              <SecurityNotice className="mt-4" />
            </div>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-7xl space-y-6 px-5 pb-24">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Bansos Tersalurkan"
            value={rupiah(s.total)}
            sub={`${recipients.length} keluarga terdaftar`}
          />
          <StatCard
            label="Tingkat Keberhasilan"
            value={`${s.rate}%`}
            sub="Status transaksi penyaluran"
            tone="primary"
          />
          <StatCard
            label="Menunggu Verifikasi"
            value={String(s.pending)}
            sub={`${s.rejected} ditolak`}
            tone="warning"
          />
        </div>
        <TanyaAI
          context={[
            `Total bantuan tersalurkan: ${rupiah(s.total)}.`,
            `Keluarga terdaftar: ${recipients.length}.`,
            `Tingkat keberhasilan transaksi: ${s.rate}%.`,
            `Menunggu verifikasi: ${s.pending}; ditolak: ${s.rejected}.`,
            `Data penyaluran bulanan (simulasi, juta rupiah): ${MONTHLY.map(({ m, v }) => `${m} ${v}`).join(", ")}.`,
          ].join("\n")}
        />
        <BarChart data={MONTHLY} title="Penyaluran Bansos per Bulan (juta Rp, simulasi)" />
      </section>
      <Footer />
    </div>
  );
}
