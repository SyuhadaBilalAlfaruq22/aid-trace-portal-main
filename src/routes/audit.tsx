import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, BarChart3, CircleDollarSign, Search, ShieldCheck } from "lucide-react";
import { DashboardShell, HashLine, Panel, StatCard, StatusBadge } from "@/components/aid/ui";
import { CekKeaslianAI } from "@/components/CekKeaslianAI";
import { TanyaAI } from "@/components/TanyaAI";
import { NETWORK, rupiah, short, stats, useAid } from "@/lib/aid";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit Publik Bansos — Aid Trace" },
      {
        name: "description",
        content:
          "Telusuri jejak penyaluran bantuan sosial keluarga prasejahtera secara transparan tanpa login.",
      },
      { property: "og:title", content: "Audit Publik Bansos — Aid Trace" },
      { property: "og:description", content: "Verifikasi hash transaksi di Solana Devnet." },
    ],
  }),
  component: Audit,
});

const mask = (n: string) =>
  n
    .replace(" (dummy)", "")
    .split(" ")
    .map((w) => w[0] + "***")
    .join(" ");

function Audit() {
  const { recipients } = useAid();
  const [searchQuery, setSearchQuery] = useState("");
  const s = stats(recipients);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRecipients = recipients.filter((recipient) => {
    if (!normalizedQuery) return true;
    return [
      recipient.id,
      recipient.name,
      recipient.program,
      recipient.hash ?? "",
      recipient.wallet,
      recipient.rejectionReason ?? "",
    ].some((value) => value.toLowerCase().includes(normalizedQuery));
  });
  return (
    <DashboardShell active="audit">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-500 px-6 py-7 text-white shadow-xl shadow-teal-900/15 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full border-[32px] border-white/10" />
        <div className="relative flex items-start gap-4">
          <span className="hidden size-14 shrink-0 place-items-center rounded-2xl bg-white/15 sm:grid">
            <ShieldCheck aria-hidden="true" className="size-7" />
          </span>
          <div className="max-w-3xl">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-teal-100">
              Transparan · Terbuka · Dapat ditelusuri
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Audit Publik Bansos
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-teal-50/85 sm:text-base">
              Telusuri riwayat bantuan keluarga melalui ID, hash transaksi, atau kategori program.
              Informasi pribadi penerima disamarkan.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Transaksi Tercatat"
          value={String(recipients.filter((r) => r.hash).length)}
          tone="primary"
          icon={BadgeCheck}
        />
        <StatCard
          label="Tingkat Keberhasilan"
          value={`${s.rate}%`}
          tone="indigo"
          icon={BarChart3}
        />
        <StatCard
          label="Total Bansos Tersalurkan"
          value={rupiah(s.total)}
          tone="primary"
          icon={CircleDollarSign}
        />
      </div>

      <Panel className="p-5 sm:p-6">
        <div className="mb-4">
          <p className="font-display text-lg font-semibold">Cari Jejak Penyaluran</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Pencarian publik tidak memerlukan login.
          </p>
        </div>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            setSearchQuery((query) => query.trim());
          }}
        >
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            maxLength={100}
            placeholder="Cari ID, nama, kategori, hash transaksi, atau wallet…"
            aria-label="Cari ID, nama, kategori, hash transaksi, atau wallet"
            className="min-w-0 flex-1 rounded-2xl border border-input bg-white px-4 py-3 text-sm shadow-inner shadow-slate-900/[0.02] placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 hover:brightness-105"
          >
            <Search aria-hidden="true" className="size-4" />
            Telusuri
          </button>
        </form>
        <section
          aria-live="polite"
          aria-label="Ringkasan Hasil Pencarian"
          className="mt-5 border-t border-border/70 pt-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold">Ringkasan Hasil Pencarian</p>
            {normalizedQuery && (
              <span className="text-xs text-muted-foreground">
                {filteredRecipients.length} hasil cocok
              </span>
            )}
          </div>
          {!normalizedQuery ? (
            <p className="text-sm text-muted-foreground">
              Masukkan kata kunci untuk melihat ringkasan penyaluran.
            </p>
          ) : filteredRecipients.length === 0 ? (
            <div className="rounded-xl border border-border/70 bg-background/50 p-4">
              <p className="text-sm text-muted-foreground">
                Data penyaluran tidak ditemukan untuk kata kunci tersebut
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 rounded-lg border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/5"
              >
                Reset Pencarian
              </button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredRecipients.map((recipient) => (
                <article
                  key={recipient.id}
                  className="rounded-xl border border-border/70 bg-background/50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{mask(recipient.name)}</p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {recipient.id} · {recipient.program}
                      </p>
                    </div>
                    <StatusBadge status={recipient.status} />
                  </div>
                  <p className="mt-3 font-mono text-sm">{rupiah(recipient.amount)}</p>
                  {recipient.status === "Valid" && recipient.hash && (
                    <a
                      href={`https://explorer.solana.com/tx/${encodeURIComponent(recipient.hash)}?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Lihat transaksi di Solana Explorer ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <TanyaAI
          context={[
            `Transaksi tercatat dengan hash: ${recipients.filter((r) => r.hash).length}.`,
            `Tingkat keberhasilan: ${s.rate}%.`,
            `Total bansos tersalurkan: ${rupiah(s.total)}.`,
            `Jumlah penerima terdaftar: ${recipients.length}; menunggu verifikasi: ${s.pending}; ditolak: ${s.rejected}.`,
          ].join("\n")}
        />
        <CekKeaslianAI />
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
          <div>
            <p className="font-display font-semibold">Riwayat Penyaluran</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {filteredRecipients.length} hasil · Bukti di {NETWORK}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 font-mono text-[10px] font-semibold text-teal-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Solana Devnet
          </span>
        </div>
        <ol className="relative space-y-4 border-l border-border/60 pl-5">
          {filteredRecipients.map((r) => (
            <li
              key={r.id}
              className="relative rounded-2xl border border-border/60 bg-white/75 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md"
            >
              <span
                className={`absolute -left-[26px] top-6 size-2.5 rounded-full ring-4 ring-background ${r.status === "Valid" ? "bg-primary" : r.status === "Pending" ? "bg-warning" : "bg-destructive"}`}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {r.id} · {mask(r.name)} · {r.program}
                  </p>
                  <HashLine
                    hash={r.hash}
                    status={r.status}
                    transactionAt={r.transactionAt}
                    rejectionReason={r.rejectionReason}
                    rejectedAt={r.rejectedAt}
                  />
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    Tanggal pengajuan: {r.date}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    wallet {short(r.wallet)}
                    {r.walletIsDemo ? " · data demo" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm">{rupiah(r.amount)}</span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
            </li>
          ))}
          {filteredRecipients.length === 0 && (
            <p className="p-6 text-sm text-muted-foreground">
              Tidak ada riwayat bantuan yang cocok dengan kata kunci pencarian.
            </p>
          )}
        </ol>
      </Panel>
    </DashboardShell>
  );
}
