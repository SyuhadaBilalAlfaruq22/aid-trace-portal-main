import { readFileSync } from "node:fs";

const catatanLokal = JSON.parse(
  readFileSync(new URL("./data/pengetahuan-lokal.json", import.meta.url), "utf8"),
);
const kataUmum = new Set([
  "yang",
  "dan",
  "dari",
  "ini",
  "itu",
  "apa",
  "apakah",
  "gimana",
  "bagaimana",
  "dengan",
  "untuk",
  "atau",
  "nggak",
  "tidak",
  "kalau",
  "ada",
  "adalah",
  "saya",
  "aku",
  "kamu",
  "bisa",
  "bantuan",
  "bansos",
  "prasejahtera",
  "dana",
  "aid",
  "trace",
]);

function tokenisasi(teks) {
  return teks
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((kata) => kata.length >= 3 && !kataUmum.has(kata));
}

function kataCocok(a, b) {
  return a === b || (a.length >= 4 && b.startsWith(a)) || (b.length >= 4 && a.startsWith(b));
}

export function cariCatatan(pertanyaan, maks = 3) {
  const kataPertanyaan = tokenisasi(pertanyaan);
  const jumlahMaks = Math.max(0, Math.min(3, Math.floor(maks)));

  return catatanLokal
    .map((catatan) => {
      const kataCatatan = tokenisasi(
        `${catatan.judul} ${catatan.kata_kunci.join(" ")} ${catatan.isi}`,
      );
      const skor = kataPertanyaan.reduce(
        (total, kata) => total + (kataCatatan.some((isi) => kataCocok(kata, isi)) ? 1 : 0),
        0,
      );
      return { catatan, skor };
    })
    .filter(({ skor }) => skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, jumlahMaks)
    .map(({ catatan }) => catatan);
}

export function susunKonteks(daftar) {
  return daftar
    .map(
      ({ id, judul, jenis, sumber, isi }) =>
        `[${id}] ${judul} (${jenis}; sumber: ${sumber})\n${isi}`,
    )
    .join("\n\n");
}
