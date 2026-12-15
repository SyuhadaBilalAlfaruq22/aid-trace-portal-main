import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BarChart3, CircleDollarSign, CircleX, Clock3, Plus } from "lucide-react";
import {
  BarChart,
  DashboardShell,
  HashLine,
  Panel,
  RoleGate,
  StatCard,
  StatusBadge,
  SuccessDonut,
} from "@/components/aid/ui";
import {
  MONTHLY,
  NETWORK,
  PROGRAMS,
  rupiah,
  short,
  stats,
  useAid,
  type Recipient,
  type Status,
} from "@/lib/aid";
import { confirmDevnetTransaction, validateSolanaAddress } from "@/lib/solana";
import { connectPhantomWallet, sendDevnetTransfer } from "@/lib/phantom";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin Bansos — Aid Trace" },
      {
        name: "description",
        content:
          "Kelola penyaluran bantuan sosial dan kirim transfer SOL melalui Phantom di Solana Devnet.",
      },
      { property: "og:title", content: "Dashboard Admin Bansos — Aid Trace" },
      {
        property: "og:description",
        content: "Manajemen keluarga penerima bansos dan transfer SOL Devnet melalui Phantom.",
      },
    ],
  }),
  component: () => (
    <DashboardShell active="admin">
      <RoleGate need="admin">
        <Admin />
      </RoleGate>
    </DashboardShell>
  ),
});

const empty = (): Recipient => ({
  id: "",
  name: "",
  program: PROGRAMS[0],
  amount: 1000000,
  transferSol: 0,
  wallet: "",
  walletIsDemo: true,
  status: "Pending",
  hash: null,
  date: new Date().toISOString().slice(0, 10),
});

function Admin() {
  const { recipients, upsert, remove, distribute, wallet } = useAid();
  const s = stats(recipients);
  const [form, setForm] = useState<Recipient | null>(null);
  const [original, setOriginal] = useState<Recipient | null>(null);
  const [q, setQ] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [transferErrors, setTransferErrors] = useState<Record<string, string>>({});
  const [rejectionTarget, setRejectionTarget] = useState<Recipient | null>(null);
  const [rejectionChoice, setRejectionChoice] = useState("");
  const [rejectionManual, setRejectionManual] = useState("");
  const [successProof, setSuccessProof] = useState<{
    recipient: Recipient;
    transactionAt: string;
  } | null>(null);
  const list = recipients.filter((r) =>
    (r.name + r.id + r.program).toLowerCase().includes(q.toLowerCase()),
  );
  const addRecipient = () => {
    setForm(empty());
    setOriginal(null);
    setFormError(null);
  };

  const save = async () => {
    if (!form) return;
    setFormError(null);
    if (
      !form.name.trim() ||
      !form.program.trim() ||
      !Number.isFinite(form.amount) ||
      form.amount <= 0 ||
      !Number.isFinite(form.transferSol) ||
      form.transferSol < 0
    ) {
      setFormError("Nama, program, nominal Rupiah positif, dan nominal SOL valid wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      const wallet = await validateSolanaAddress(form.wallet);
      const transferChanged =
        original !== null &&
        (original.wallet !== wallet || original.transferSol !== form.transferSol);
      const status = transferChanged ? "Pending" : form.status;
      const clearHash = transferChanged || (status === "Pending" && original?.status !== "Pending");
      upsert({
        ...form,
        id: form.id || `AT-${String(Math.floor(Math.random() * 9000) + 1000)}`,
        name: form.name.trim(),
        program: form.program.trim(),
        wallet,
        walletIsDemo: false,
        status,
        hash: clearHash ? null : form.hash,
        transactionAt: status === "Valid" ? form.transactionAt : undefined,
        rejectionReason: status === "Rejected" ? form.rejectionReason : undefined,
        rejectedAt: status === "Rejected" ? form.rejectedAt : undefined,
      });
      setForm(null);
      setOriginal(null);
      setFormError(null);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Alamat wallet Solana tidak valid.");
    } finally {
      setSaving(false);
    }
  };

  const markTransferValid = (recipient: Recipient, signature: string) => {
    const transactionAt = new Date().toISOString();
    distribute(recipient.id, "Valid", signature, { transactionAt });
    setSuccessProof({
      recipient: { ...recipient, hash: signature, transactionAt },
      transactionAt,
    });
  };

  const rejectRecipient = () => {
    if (!rejectionTarget) return;
    const reason = rejectionChoice === "Lainnya" ? rejectionManual.trim() : rejectionChoice.trim();
    if (!reason) return;
    distribute(rejectionTarget.id, "Rejected", undefined, { rejectionReason: reason });
    setRejectionTarget(null);
    setRejectionChoice("");
    setRejectionManual("");
  };

  const sendTransfer = async (recipient: Recipient) => {
    setTransferErrors((errors) => ({ ...errors, [recipient.id]: "" }));
    if (recipient.walletIsDemo) {
      setTransferErrors((errors) => ({
        ...errors,
        [recipient.id]:
          "Wallet penerima masih demo. Edit dan simpan alamat Devnet yang valid sebelum mengirim.",
      }));
      return;
    }
    if (!Number.isFinite(recipient.transferSol) || recipient.transferSol <= 0) {
      setTransferErrors((errors) => ({
        ...errors,
        [recipient.id]: "Atur nominal transfer SOL lebih dari 0 melalui tombol Edit.",
      }));
      return;
    }
    if (!wallet) {
      setTransferErrors((errors) => ({
        ...errors,
        [recipient.id]: "Hubungkan wallet Admin Phantom terlebih dahulu.",
      }));
      return;
    }

    setSendingId(recipient.id);
    try {
      const senderAddress = await connectPhantomWallet();
      if (senderAddress !== wallet) {
        throw new Error("Akun Phantom aktif berubah. Hubungkan kembali wallet Admin.");
      }

      if (recipient.hash) {
        const confirmed = await confirmDevnetTransaction(recipient.hash);
        if (!confirmed) {
          distribute(recipient.id, "Pending", null);
          setTransferErrors((errors) => ({
            ...errors,
            [recipient.id]:
              "Transaksi gagal di Devnet; biaya transaksi mungkin tetap dipotong. Hash dihapus, periksa nominal sebelum mencoba lagi.",
          }));
          return;
        }
        markTransferValid(recipient, recipient.hash);
        return;
      }

      const signature = await sendDevnetTransfer(
        senderAddress,
        recipient.wallet,
        recipient.transferSol,
      );
      distribute(recipient.id, "Pending", signature);
      try {
        const confirmed = await confirmDevnetTransaction(signature);
        if (!confirmed) {
          distribute(recipient.id, "Pending", null);
          setTransferErrors((errors) => ({
            ...errors,
            [recipient.id]:
              "Transaksi gagal di Devnet; biaya transaksi mungkin tetap dipotong. Hash dihapus, periksa nominal sebelum mencoba lagi.",
          }));
          return;
        }
      } catch (cause) {
        const detail =
          cause instanceof Error ? cause.message : "Konfirmasi transaksi belum tersedia.";
        setTransferErrors((errors) => ({
          ...errors,
          [recipient.id]: `${detail} Signature tersimpan; tekan Verifikasi Tx sebelum mencoba kirim ulang.`,
        }));
        return;
      }
      markTransferValid(recipient, signature);
    } catch (cause) {
      console.error("Gagal mengirim transaksi Solana Devnet:", cause);
      if (
        typeof cause === "object" &&
        cause !== null &&
        "logs" in cause &&
        Array.isArray(cause.logs)
      ) {
        console.error("Log simulasi transaksi Solana:", cause.logs);
      }
      setTransferErrors((errors) => ({
        ...errors,
        [recipient.id]: cause instanceof Error ? cause.message : "Transaksi Devnet gagal dikirim.",
      }));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-500 px-6 py-7 text-white shadow-xl shadow-teal-900/15 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full border-[32px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-1/4 size-60 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-teal-100">
              Ringkasan program · Solana Devnet
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Dashboard Penyaluran
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-teal-50/85 sm:text-base">
              Pantau distribusi bantuan sosial keluarga, kelola data penerima, dan verifikasi bukti
              penyaluran dari satu tempat.
            </p>
          </div>
          <button
            type="button"
            onClick={addRecipient}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-display text-sm font-bold text-teal-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-50 hover:shadow-xl"
          >
            <Plus aria-hidden="true" className="size-5" />
            Tambah Penerima
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Bansos Tersalurkan"
          value={rupiah(s.total)}
          sub={`${recipients.length} keluarga`}
          tone="primary"
          icon={CircleDollarSign}
        />
        <StatCard
          label="Tingkat Keberhasilan"
          value={`${s.rate}%`}
          tone="indigo"
          sub="Valid / (Valid + Rejected)"
          icon={BarChart3}
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={String(s.pending)}
          tone="warning"
          sub="menunggu verifikasi"
          icon={Clock3}
        />
        <StatCard
          label="Ditolak"
          value={String(s.rejected)}
          tone="destructive"
          sub="butuh tindak lanjut"
          icon={CircleX}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <BarChart data={MONTHLY} title="Penyaluran Bansos per Bulan (juta Rp)" />
        <SuccessDonut valid={s.valid} pending={s.pending} rejected={s.rejected} />
      </div>

      <Panel id="penerima" className="scroll-mt-24 overflow-hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5 pb-3 sm:flex sm:flex-wrap">
          <p className="font-display font-semibold">Keluarga Penerima Bansos</p>
          <span className="label-mono hidden sm:inline">Data simulasi · off-chain</span>
          <div className="col-span-2 flex gap-2 sm:ml-auto">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari keluarga / ID…"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="label-mono border-y border-border/60">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Keluarga Penerima</th>
                <th className="px-3 py-3 text-left font-medium">Nominal Rp</th>
                <th className="px-3 py-3 text-left font-medium">Transfer SOL</th>
                <th className="px-3 py-3 text-left font-medium">Wallet Devnet</th>
                <th className="px-3 py-3 text-left font-medium">Bukti Hash</th>
                <th className="px-3 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-border/40 transition-colors hover:bg-teal-50/70"
                >
                  <td className="px-5 py-3">
                    <p className="font-medium">{r.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {r.id} · {r.program}
                    </p>
                  </td>
                  <td className="px-3 py-3 font-mono text-[13px]">{rupiah(r.amount)}</td>
                  <td className="px-3 py-3 font-mono text-xs">
                    {r.transferSol > 0 ? `${r.transferSol} SOL` : "Belum diatur"}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-mono text-xs" title={r.wallet}>
                      {short(r.wallet)}
                    </p>
                    {r.walletIsDemo && <p className="text-[11px] text-warning">Wallet demo</p>}
                  </td>
                  <td className="px-3 py-3">
                    <HashLine
                      hash={r.hash}
                      status={r.status}
                      transactionAt={r.transactionAt}
                      rejectionReason={r.rejectionReason}
                      rejectedAt={r.rejectedAt}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1 text-xs">
                      {r.status === "Pending" && (
                        <>
                          <button
                            onClick={() => sendTransfer(r)}
                            disabled={sendingId !== null}
                            className="rounded-md border border-primary/30 px-2 py-1 text-primary disabled:opacity-60"
                          >
                            {sendingId === r.id
                              ? "Mengirim…"
                              : r.hash
                                ? "Verifikasi Tx"
                                : "Kirim SOL Devnet"}
                          </button>
                          {!r.hash && (
                            <button
                              onClick={() => {
                                setRejectionTarget(r);
                                setRejectionChoice("");
                                setRejectionManual("");
                              }}
                              disabled={sendingId !== null}
                              className="rounded-md border border-destructive/30 px-2 py-1 text-destructive disabled:opacity-60"
                            >
                              Tolak
                            </button>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => {
                          setForm({ ...r });
                          setOriginal({ ...r });
                          setFormError(null);
                        }}
                        disabled={sendingId !== null || (r.status === "Pending" && !!r.hash)}
                        className="rounded-md border border-border px-2 py-1 disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => confirm(`Hapus ${r.name}?`) && remove(r.id)}
                        disabled={sendingId !== null || (r.status === "Pending" && !!r.hash)}
                        className="rounded-md border border-border px-2 py-1 text-muted-foreground disabled:opacity-60"
                      >
                        Hapus
                      </button>
                    </div>
                    {transferErrors[r.id] && (
                      <p
                        role="alert"
                        className="mt-2 max-w-56 text-right text-[11px] text-destructive"
                      >
                        {transferErrors[r.id]}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted-foreground">
                    Tidak ada data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="label-mono px-5 py-3">Bukti transaksi tercatat di {NETWORK}</p>
      </Panel>

      {form && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur"
          onClick={() => {
            setForm(null);
            setOriginal(null);
          }}
        >
          <div
            className="glass w-full max-w-md space-y-3 bg-popover p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-semibold">
              {form.id ? "Edit" : "Tambah"} Keluarga Penerima
            </h2>
            <p className="text-xs text-muted-foreground">
              Gunakan data keluarga fiktif. Alamat wallet divalidasi sebagai PublicKey Solana dan
              data disimpan off-chain.
            </p>
            {(
              [
                ["name", "Nama Kepala Keluarga (fiktif)", "text"],
                ["amount", "Nominal (Rp)", "number"],
              ] as const
            ).map(([k, l, t]) => (
              <label key={k} className="block text-sm">
                <span className="label-mono">{l}</span>
                <input
                  type={t}
                  value={form[k]}
                  maxLength={80}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      [k]: t === "number" ? Number(e.target.value) : e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2 focus:border-primary/60 focus:outline-none"
                />
              </label>
            ))}
            <label className="block text-sm">
              <span className="label-mono">Kategori Bantuan Sosial</span>
              <select
                value={form.program}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2"
              >
                {PROGRAMS.map((program) => (
                  <option key={program}>{program}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="label-mono">Nominal Transfer (SOL)</span>
              <input
                type="number"
                min="0"
                step="0.000000001"
                value={form.transferSol}
                onChange={(e) => setForm({ ...form, transferSol: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2 focus:border-primary/60 focus:outline-none"
              />
            </label>
            <label className="block text-sm">
              <span className="label-mono">Alamat Wallet Solana (PublicKey)</span>
              <input
                type="text"
                value={form.wallet}
                onChange={(e) => setForm({ ...form, wallet: e.target.value })}
                placeholder="Alamat public key Base58"
                maxLength={44}
                autoComplete="off"
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2 font-mono text-xs focus:border-primary/60 focus:outline-none"
              />
            </label>
            <label className="block text-sm">
              <span className="label-mono">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2"
              >
                {form.status === "Valid" && (
                  <option value="Valid" disabled>
                    Valid · transaksi terkonfirmasi
                  </option>
                )}
                <option>Pending</option>
                <option>Rejected</option>
              </select>
            </label>
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setForm(null);
                  setOriginal(null);
                }}
                className="rounded-xl border border-border px-4 py-2 text-sm"
              >
                Batal
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {saving ? "Memvalidasi…" : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectionTarget && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur"
          onClick={() => setRejectionTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rejection-title"
            className="glass w-full max-w-md space-y-4 bg-popover p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="label-mono text-destructive">Penolakan pengajuan</p>
              <h2 id="rejection-title" className="mt-1 font-display text-lg font-semibold">
                Tolak {rejectionTarget.name}?
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Alasan dan waktu penolakan akan tersimpan dan terlihat di Audit Publik.
              </p>
            </div>
            <label className="block text-sm">
              <span className="label-mono">Alasan Penolakan</span>
              <select
                value={rejectionChoice}
                onChange={(e) => setRejectionChoice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2"
              >
                <option value="">Pilih alasan…</option>
                <option>Data NIK/KK tidak sesuai</option>
                <option>Sudah menerima bantuan serupa</option>
                <option>Alamat wallet tidak valid</option>
                <option value="Lainnya">Alasan lainnya</option>
              </select>
            </label>
            {rejectionChoice === "Lainnya" && (
              <label className="block text-sm">
                <span className="label-mono">Tuliskan alasan</span>
                <textarea
                  value={rejectionManual}
                  onChange={(e) => setRejectionManual(e.target.value)}
                  maxLength={300}
                  rows={3}
                  className="mt-1 w-full resize-y rounded-xl border border-border bg-background/60 px-3 py-2"
                  placeholder="Jelaskan alasan penolakan…"
                />
              </label>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRejectionTarget(null)}
                className="rounded-xl border border-border px-4 py-2 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={rejectRecipient}
                disabled={
                  !rejectionChoice || (rejectionChoice === "Lainnya" && !rejectionManual.trim())
                }
                className="rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}

      {successProof && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur"
          onClick={() => setSuccessProof(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="proof-title"
            className="glass w-full max-w-lg space-y-4 bg-popover p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="label-mono text-primary">Transaksi terkonfirmasi · Solana Devnet</p>
              <h2 id="proof-title" className="mt-1 font-display text-xl font-semibold">
                Bukti Transaksi Berhasil
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Dicatat {new Date(successProof.transactionAt).toLocaleString("id-ID")}
              </p>
            </div>
            <dl className="space-y-3 rounded-xl border border-border/70 bg-background/60 p-4 text-sm">
              <div>
                <dt className="label-mono">Nama Penerima</dt>
                <dd className="mt-1 font-medium">{successProof.recipient.name}</dd>
              </div>
              <div>
                <dt className="label-mono">Nominal SOL</dt>
                <dd className="mt-1 font-mono">{successProof.recipient.transferSol} SOL</dd>
              </div>
              <div>
                <dt className="label-mono">Alamat Tujuan</dt>
                <dd className="mt-1 break-all font-mono text-xs">
                  {successProof.recipient.wallet}
                </dd>
              </div>
              <div>
                <dt className="label-mono">Signature Hash</dt>
                <dd className="mt-1 break-all font-mono text-xs">{successProof.recipient.hash}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuccessProof(null)}
                className="rounded-xl border border-border px-4 py-2 text-sm"
              >
                Tutup
              </button>
              <a
                href={`https://explorer.solana.com/tx/${encodeURIComponent(successProof.recipient.hash ?? "")}?cluster=devnet`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Buka Solana Explorer ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
