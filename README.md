# Aid Trace — Penyaluran Bansos

Prototype responsif untuk membantu admin program bantuan sosial mengelola data simulasi keluarga penerima serta memudahkan publik menelusuri bukti penyaluran.

## Pengguna dan halaman

- Admin program bansos: mengelola data penerima, melihat saldo Phantom, dan mengirim SOL di Solana Devnet.
- Keluarga penerima: melihat status bantuan dan riwayat penyaluran melalui wallet.
- Publik atau auditor: menelusuri riwayat bantuan dan bukti transaksi tanpa login.

## Kategori bantuan contoh

- Bantuan Langsung Tunai (BLT)
- Bantuan Sembako & Pangan
- Subsidi Rumah Layak Huni
- Bantuan Modal Usaha Mikro
- Bantuan Kesehatan Keluarga

Nama, wallet, nominal, dan riwayat penerima bawaan adalah data simulasi. Jangan gunakan data pribadi atau KTP nyata. Nominal contoh berkisar Rp300.000–Rp1.500.000 dan bukan keputusan kelayakan atau instruksi pencairan nyata.

## Fitur dan batasan

- Koneksi Phantom dan saldo live dari Solana Devnet.
- Transfer SOL Devnet melalui Phantom; nominal SOL transaksi terpisah dari nominal bantuan Rupiah.
- Manajemen penerima off-chain dengan validasi alamat Solana PublicKey.
- Hash transaksi yang terkonfirmasi dapat disalin dan dibuka di Solana Explorer Devnet; ringkasan bukti menampilkan penerima, nominal, wallet tujuan, dan waktu konfirmasi.
- Penolakan menyimpan alasan dan waktu keputusan, lalu menampilkannya pada tabel Admin dan Audit Publik.
- Status penyaluran meliputi Valid, Pending, dan Rejected.
- Statistik, grafik, dan pencarian jejak audit publik.
- Tidak menggunakan smart contract atau transaksi Mainnet.
- Jangan pernah meminta atau membagikan private key maupun seed phrase.

## Teknologi

React, TypeScript, Vite, dan Solana Web3.js.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f48bc119-30d7-42cb-89a7-c60d890282cf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

Vite membaca endpoint RPC dari `VITE_SOLANA_RPC_URL` pada `.env` di root proyek. Gunakan
endpoint Solana Devnet (`https://api.devnet.solana.com`); nilai bawaan tersedia pada `.env.example`.
