import { useState, type FormEvent } from "react";
import { Panel } from "@/components/aid/ui";

type TanyaAIProps = {
  context?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const groqApiKey = import.meta.env.VITE_GROQ_API_KEY?.trim() ?? "";
const groqModelsEndpoint = "https://api.groq.com/openai/v1/models";
const groqEndpoint = "https://api.groq.com/openai/v1/chat/completions";
const fallbackChatModel = "llama-3.1-8b-instant";
const preferredModelPatterns = [
  /llama-3\.1-8b-instant/i,
  /llama-3\.3/i,
  /llama3/i,
  /qwen/i,
  /gemma/i,
];
const excludedModelPattern =
  /(orpheus|canopylabs|whisper|guard|tts|audio|compound|embed|speech|transcription)/i;

function getGroqErrorMessage(payload: unknown, response: Response): string {
  const data = isRecord(payload) ? payload : {};
  const apiError = data["error"];
  const apiMessage =
    isRecord(apiError) && typeof apiError["message"] === "string"
      ? apiError["message"]
      : typeof apiError === "string"
        ? apiError
        : "Groq tidak menyertakan pesan error pada respons JSON.";
  return `Groq API gagal (HTTP ${response.status} ${response.statusText}): ${apiMessage}`;
}

async function readGroqResponse(response: Response): Promise<unknown> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(
      `Groq API mengembalikan respons bukan JSON (HTTP ${response.status} ${response.statusText}).`,
    );
  }

  if (!response.ok) {
    throw new Error(getGroqErrorMessage(payload, response));
  }
  return payload;
}

async function getAvailableChatModel(): Promise<string> {
  const response = await fetch(groqModelsEndpoint, {
    headers: { Authorization: `Bearer ${groqApiKey}` },
  });
  const payload = await readGroqResponse(response);
  const data = isRecord(payload) ? payload : {};
  const models = data["data"];
  if (!Array.isArray(models)) {
    throw new Error("Respons daftar model Groq tidak memiliki daftar model yang valid.");
  }

  const eligibleModels: string[] = [];
  for (const model of models) {
    if (!isRecord(model) || model["active"] === false || typeof model["id"] !== "string") {
      continue;
    }
    if (!excludedModelPattern.test(model["id"])) {
      eligibleModels.push(model["id"]);
    }
  }

  for (const pattern of preferredModelPatterns) {
    const preferredModel = eligibleModels.find((modelId) => pattern.test(modelId));
    if (preferredModel) return preferredModel;
  }

  return fallbackChatModel;
}

export function TanyaAI({ context }: TanyaAIProps) {
  const [pertanyaan, setPertanyaan] = useState("");
  const [jawaban, setJawaban] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pertanyaan.trim() || loading) return;

    setLoading(true);
    setJawaban(null);
    setError(null);

    try {
      if (!groqApiKey) {
        throw new Error("VITE_GROQ_API_KEY belum ditambahkan di file .env.");
      }

      const systemMessage = [
        "Kamu adalah Asisten Virtual BansosChain. Jawab dalam bahasa Indonesia yang singkat, jelas, dan informatif.",
        "Bantu pengguna memahami penyaluran bantuan sosial berbasis Blockchain Solana Devnet, cara mengecek Bukti Hash transaksi, serta statistik yang tampil pada halaman ini.",
        "Gunakan konteks statistik yang diberikan dan jangan mengarang angka atau menyatakan transaksi terverifikasi tanpa bukti.",
        context ? `Konteks statistik halaman:\n${context}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const model = await getAvailableChatModel();
      const response = await fetch(groqEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqApiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: pertanyaan.trim() },
          ],
        }),
      });

      const payload = await readGroqResponse(response);
      const data = isRecord(payload) ? payload : {};

      const choices = data["choices"];
      const firstChoice = Array.isArray(choices) ? choices[0] : undefined;
      const message = isRecord(firstChoice) ? firstChoice["message"] : undefined;
      const answer = isRecord(message) ? message["content"] : undefined;
      if (typeof answer !== "string") {
        throw new Error("Respons Groq tidak berisi teks jawaban yang valid.");
      }

      setJawaban(answer);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Terjadi kesalahan yang tidak diketahui saat menghubungi Groq API.";
      console.error("Gagal meminta jawaban dari Groq API:", requestError);
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel className="p-6">
      <p className="font-display text-xl font-semibold">Tanya AI</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Tanyakan informasi seputar program dan penyaluran bantuan sosial.
      </p>
      {!groqApiKey && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          VITE_GROQ_API_KEY belum ditambahkan di file .env. Tambahkan API key Groq agar fitur Tanya
          AI dapat digunakan.
        </p>
      )}
      <form className="space-y-3" onSubmit={handleSubmit}>
        <textarea
          value={pertanyaan}
          onChange={(event) => setPertanyaan(event.target.value)}
          maxLength={500}
          placeholder="Contoh: Bagaimana penyaluran Bantuan Sembako & Pangan dicatat?"
          className="min-h-24 w-full resize-y rounded-xl border border-border bg-background/60 px-4 py-3 text-sm placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!pertanyaan.trim() || loading || !groqApiKey}
          className="rounded-xl border border-border bg-panel/60 px-5 py-2.5 font-display text-sm font-semibold hover:bg-panel/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Mikir dulu..." : "Tanya"}
        </button>
      </form>
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {jawaban !== null && (
        <div className="mt-4">
          <p className="whitespace-pre-wrap break-words text-sm">{jawaban}</p>
        </div>
      )}
    </Panel>
  );
}
