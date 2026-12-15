import express from "express";
import Groq from "groq-sdk";
import { jalankanAgent } from "./agent.mjs";
import { cariCatatan, susunKonteks } from "./rag.mjs";

const app = express();
const groq = new Groq();
const MODEL = "openai/gpt-oss-20b";
const host = "127.0.0.1";
const port = 3001;

app.use(express.json({ limit: "20kb" }));

app.post("/api/tanya", async (req, res) => {
  const pertanyaan = req.body?.pertanyaan;

  if (typeof pertanyaan !== "string" || pertanyaan.trim().length === 0 || pertanyaan.length > 500) {
    return res.status(400).json({
      error: "Pertanyaan wajib diisi, maksimal 500 karakter.",
    });
  }

  try {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content:
            "Kamu asisten aplikasi transparansi penyaluran bantuan sosial Aid Trace. Jawab singkat dalam bahasa Indonesia, tanpa format markdown. Kalau tidak tahu, bilang tidak tahu.",
        },
        { role: "user", content: pertanyaan },
      ],
      temperature: 0.3,
      max_completion_tokens: 1024,
      reasoning_effort: "low",
    });
    const jawaban = completion.choices[0]?.message?.content;

    if (typeof jawaban !== "string") {
      throw new Error("Groq tidak mengembalikan jawaban teks.");
    }

    return res.json({ jawaban });
  } catch (error) {
    return kirimError(error, res);
  }
});

app.post("/api/tanya-rag", async (req, res) => {
  const pertanyaan = req.body?.pertanyaan;

  if (typeof pertanyaan !== "string" || pertanyaan.trim().length === 0 || pertanyaan.length > 500) {
    return res.status(400).json({
      error: "Pertanyaan wajib diisi, maksimal 500 karakter.",
    });
  }

  try {
    const catatan = cariCatatan(pertanyaan);
    if (catatan.length === 0) {
      return res.json({
        jawaban: "Belum ada catatan pedoman yang cocok dengan pertanyaan itu.",
        sumber: [],
      });
    }

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `Kamu asisten audit penyaluran bantuan sosial Aid Trace. Jawab HANYA berdasarkan catatan di bawah dan sebut id catatan yang kamu pakai, misalnya [AT-01]. Jawab singkat tanpa format markdown. Kalau catatannya tidak cukup, bilang datanya belum ada. Jangan menyimpulkan penyaluran pasti sah atau pasti palsu.\n\nCATATAN:\n${susunKonteks(catatan)}`,
        },
        { role: "user", content: pertanyaan },
      ],
      temperature: 0.2,
      max_completion_tokens: 1024,
      reasoning_effort: "low",
    });
    const jawaban = completion.choices[0]?.message?.content;

    if (typeof jawaban !== "string") {
      throw new Error("Groq tidak mengembalikan jawaban teks.");
    }

    return res.json({
      jawaban,
      sumber: catatan.map(({ id, judul }) => ({ id, judul })),
    });
  } catch (error) {
    return kirimError(error, res);
  }
});

app.post("/api/agent", async (req, res) => {
  const pertanyaan = req.body?.pertanyaan;
  const hashInput = req.body?.hashHex;

  if (typeof pertanyaan !== "string" || pertanyaan.trim().length === 0 || pertanyaan.length > 500) {
    return res.status(400).json({
      error: "Pertanyaan wajib diisi, maksimal 500 karakter.",
    });
  }

  if (
    hashInput !== undefined &&
    hashInput !== "" &&
    (typeof hashInput !== "string" || !/^[a-f0-9]{64}$/i.test(hashInput.toLowerCase()))
  ) {
    return res.status(400).json({
      error: "Hash harus 64 karakter heksadesimal.",
    });
  }

  const hashHex = typeof hashInput === "string" ? hashInput.toLowerCase() : "";
  try {
    return res.json(await jalankanAgent(groq, MODEL, pertanyaan, hashHex));
  } catch (error) {
    return kirimError(error, res);
  }
});

app.use((error, req, res, next) => {
  return kirimError(error, res);
});

function kirimError(error, res) {
  console.error(error);

  if (error instanceof Groq.RateLimitError) {
    return res
      .status(429)
      .json({ error: "Kena batas pemakaian Groq. Tunggu sebentar lalu coba lagi." });
  }

  if (error instanceof Groq.AuthenticationError) {
    return res.status(500).json({ error: "API key Groq salah atau belum diisi di server/.env." });
  }

  if (error instanceof Groq.APIConnectionError) {
    return res.status(502).json({ error: "Server nggak bisa menghubungi Groq. Cek internet." });
  }

  if (error instanceof Groq.APIError) {
    return res.status(502).json({ error: `Groq menolak permintaan: ${error.message}` });
  }

  return res.status(500).json({ error: "Server AI error. Cek terminal server." });
}

const server = app.listen(port, host, () => {
  console.log("Server AI jalan di http://127.0.0.1:3001");
});

server.on("error", (error) => {
  console.error(`Server gagal jalan: ${error.message}`);
  process.exit(1);
});
