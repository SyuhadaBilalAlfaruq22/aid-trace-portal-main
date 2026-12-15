import { useState, type ChangeEvent, type FormEvent } from "react";
import { Panel } from "@/components/aid/ui";

type Jejak = {
  tool: string;
  output: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isJejak(value: unknown): value is Jejak {
  return isRecord(value) && typeof value["tool"] === "string" && "output" in value;
}

function formatOutput(output: unknown) {
  const serialized = JSON.stringify(output) ?? "null";
  return serialized.length > 120 ? `${serialized.slice(0, 117)}...` : serialized;
}

export function CekKeaslianAI() {
  const [pertanyaan, setPertanyaan] = useState(
    "Dokumen bukti penyaluran bansos ini sudah tercatat belum? Siapa yang mencatat?",
  );
  const [hashHex, setHashHex] = useState("");
  const [jejak, setJejak] = useState<Jejak[]>([]);
  const [jawaban, setJawaban] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hashing, setHashing] = useState(false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setHashHex("");
    setJejak([]);
    setJawaban(null);
    setError(null);

    if (!file) return;

    setHashing(true);
    try {
      const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const hex = Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      setHashHex(hex);
    } catch (hashError) {
      setError(hashError instanceof Error ? hashError.message : "Gagal menghitung hash file.");
    } finally {
      setHashing(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pertanyaan.trim() || loading || hashing) return;

    setLoading(true);
    setJejak([]);
    setJawaban(null);
    setError(null);

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan, hashHex }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setError("Server AI belum jalan? Cek terminal npm run server.");
        return;
      }

      const data = isRecord(payload) ? payload : {};
      if (!response.ok) {
        const serverError = data["error"];
        setError(
          typeof serverError === "string" ? serverError : `Permintaan gagal (${response.status}).`,
        );
        return;
      }

      if (typeof data["jawaban"] !== "string") {
        setError("Respons agent tidak valid.");
        return;
      }

      setJawaban(data["jawaban"]);
      const rawJejak = data["jejak"];
      setJejak(Array.isArray(rawJejak) ? rawJejak.filter(isJejak) : []);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Server AI tidak dapat dihubungi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel className="p-6">
      <p className="font-display text-xl font-semibold">Cek Keaslian dengan AI</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        File nggak dikirim ke mana-mana. Yang dikirim cuma hash SHA-256-nya.
      </p>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <input
          type="file"
          onChange={handleFileChange}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
        />
        {hashing && <p className="text-xs text-muted-foreground">Menghitung hash SHA-256...</p>}
        {hashHex && <p className="break-all font-mono text-xs text-muted-foreground">{hashHex}</p>}
        <textarea
          value={pertanyaan}
          onChange={(event) => setPertanyaan(event.target.value)}
          maxLength={500}
          className="min-h-24 w-full resize-y rounded-xl border border-border bg-background/60 px-4 py-3 text-sm focus:border-primary/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!pertanyaan.trim() || loading || hashing}
          className="rounded-xl border border-border bg-panel/60 px-5 py-2.5 font-display text-sm font-semibold hover:bg-panel/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Agent lagi ngecek..." : "Cek"}
        </button>
      </form>
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {jejak.length > 0 && (
        <ul className="mt-4 space-y-1">
          {jejak.map(({ tool, output }, index) => (
            <li key={`${tool}-${index}`} className="break-all text-xs text-muted-foreground">
              AI memanggil {tool}: {formatOutput(output)}
            </li>
          ))}
        </ul>
      )}
      {jawaban !== null && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm">{jawaban}</p>
      )}
    </Panel>
  );
}
