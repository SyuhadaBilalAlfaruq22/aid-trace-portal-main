import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Status = "Valid" | "Pending" | "Rejected";
export type Role = "admin" | "penerima" | "publik";

export interface Recipient {
  id: string;
  name: string;
  program: string;
  amount: number;
  transferSol: number;
  wallet: string;
  walletIsDemo: boolean;
  status: Status;
  hash: string | null;
  date: string;
  transactionAt?: string | undefined;
  rejectionReason?: string | undefined;
  rejectedAt?: string | undefined;
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export const randB58 = (n: number) =>
  Array.from({ length: n }, () => B58[Math.floor(Math.random() * B58.length)]).join("");
export const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;
export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export const NETWORK = "Solana Devnet";
export const PROGRAMS = [
  "Bantuan Langsung Tunai (BLT)",
  "Bantuan Sembako & Pangan",
  "Subsidi Rumah Layak Huni",
  "Bantuan Modal Usaha Mikro",
  "Bantuan Kesehatan Keluarga",
] as const;

const LEGACY_SAMPLE_WALLET = "7kQ2fH8sLmVd9pXc3RtYw1NbZ4aE6uJgKqP5mVd9";
const SAMPLE_RECIPIENT_WALLET = "AjJdhLqCytZv6Zeafk9JV3YyhXyGCPqGUNVBDLNHjwW8";
const LEGACY_SAMPLE_SIGNATURE = "5vQ9tPz3Ka8mWnR2xYcL7dHf4Gb6JsE1qUoV9kR7e";
const SEED: Recipient[] = [
  {
    id: "AT-0001",
    name: "Keluarga Penerima 01 (dummy)",
    program: PROGRAMS[0],
    amount: 600000,
    transferSol: 0,
    wallet: SAMPLE_RECIPIENT_WALLET,
    walletIsDemo: false,
    status: "Pending",
    hash: null,
    date: "2026-05-14",
  },
  {
    id: "AT-0002",
    name: "Keluarga Penerima 02 (dummy)",
    program: PROGRAMS[1],
    amount: 450000,
    transferSol: 0,
    wallet: "9xBr4TqWm2LkP7sHd3NfYc8ZaE5uJgVq1RtX6a07F",
    walletIsDemo: true,
    status: "Pending",
    hash: null,
    date: "2026-06-02",
  },
  {
    id: "AT-0003",
    name: "Keluarga Penerima 03 (dummy)",
    program: PROGRAMS[2],
    amount: 1500000,
    transferSol: 0,
    wallet: "3dC1pLmQ8sNfYc2ZaE5uJgVq7RtX4kH9wB6e3eB4",
    walletIsDemo: true,
    status: "Rejected",
    hash: null,
    date: "2026-06-09",
    rejectionReason: "Data NIK/KK tidak sesuai",
    rejectedAt: "2026-06-09T09:00:00.000Z",
  },
  {
    id: "AT-0004",
    name: "Keluarga Penerima 04 (dummy)",
    program: PROGRAMS[3],
    amount: 1200000,
    transferSol: 0,
    wallet: "bR5qTz8mWnL2xYcK7dHf4Gb6JsE1qUoV3pA9tY2v",
    walletIsDemo: true,
    status: "Pending",
    hash: null,
    date: "2026-06-12",
  },
  {
    id: "AT-0005",
    name: "Keluarga Penerima 05 (dummy)",
    program: PROGRAMS[4],
    amount: 750000,
    transferSol: 0,
    wallet: "dF8sKq2Lm7ZsNf4YcA9uJgVq1RtX6kH3wB5aK1x",
    walletIsDemo: true,
    status: "Pending",
    hash: null,
    date: "2026-06-20",
  },
  {
    id: "AT-0006",
    name: "Keluarga Penerima 06 (dummy)",
    program: PROGRAMS[1],
    amount: 900000,
    transferSol: 0,
    wallet: "aB2fTq9Wm2LkP7sHd3NfYc8ZaE5uJgVq1Rt7Lp1",
    walletIsDemo: true,
    status: "Pending",
    hash: null,
    date: "2026-07-01",
  },
];

export const MONTHLY = [
  { m: "Jan", v: 3.6 },
  { m: "Feb", v: 4.2 },
  { m: "Mar", v: 5.1 },
  { m: "Apr", v: 6.4 },
  { m: "Mei", v: 7.8 },
  { m: "Jun", v: 6.9 },
];

interface Ctx {
  role: Role | null;
  wallet: string | null;
  connect: (r: Role, wallet: string) => void;
  disconnect: () => void;
  recipients: Recipient[];
  upsert: (r: Recipient) => void;
  remove: (id: string) => void;
  distribute: (
    id: string,
    status: Status,
    hash?: string | null,
    details?: { rejectionReason?: string; transactionAt?: string },
  ) => void;
}
const AidCtx = createContext<Ctx | null>(null);

export function AidProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [wallet, setWallet] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>(SEED);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("aidtrace") || "null");
      if (s) {
        if (s.walletType === "phantom" && typeof s.wallet === "string" && s.wallet) {
          setRole(s.role);
          setWallet(s.wallet);
        }
        if (Array.isArray(s.recipients)) {
          setRecipients(
            s.recipients.map((recipient: Recipient) => {
              const isLegacySampleWallet =
                recipient.id === "AT-0001" && recipient.wallet === LEGACY_SAMPLE_WALLET;
              const isLegacySampleRecord =
                recipient.id === "AT-0001" &&
                (isLegacySampleWallet ||
                  (recipient.wallet === SAMPLE_RECIPIENT_WALLET &&
                    recipient.hash === LEGACY_SAMPLE_SIGNATURE));
              const sample = SEED.find(({ id }) => id === recipient.id);
              const isSeededDummy =
                sample !== undefined &&
                typeof recipient.name === "string" &&
                recipient.name.endsWith("(dummy)");
              const isDemoWallet = recipient.walletIsDemo !== false && !isLegacySampleRecord;
              return {
                ...recipient,
                ...(isSeededDummy && sample
                  ? {
                      name: sample.name,
                      program: sample.program,
                      amount: recipient.hash ? recipient.amount : sample.amount,
                    }
                  : {}),
                wallet: isLegacySampleWallet ? SAMPLE_RECIPIENT_WALLET : recipient.wallet,
                status:
                  isLegacySampleRecord || (isDemoWallet && recipient.status === "Valid")
                    ? "Pending"
                    : recipient.status,
                hash: isDemoWallet || isLegacySampleRecord ? null : recipient.hash,
                transferSol:
                  isDemoWallet || isLegacySampleRecord
                    ? 0
                    : Number.isFinite(recipient.transferSol)
                      ? recipient.transferSol
                      : 0,
                walletIsDemo: isLegacySampleRecord ? false : isDemoWallet,
              };
            }),
          );
        }
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      localStorage.setItem(
        "aidtrace",
        JSON.stringify({ role, wallet, walletType: "phantom", recipients }),
      );
  }, [role, wallet, recipients, loaded]);

  const value: Ctx = {
    role,
    wallet,
    recipients,
    connect: (r, address) => {
      setRole(r);
      setWallet(address);
    },
    disconnect: () => {
      setRole(null);
      setWallet(null);
    },
    upsert: (r) =>
      setRecipients((xs) =>
        xs.some((x) => x.id === r.id) ? xs.map((x) => (x.id === r.id ? r : x)) : [r, ...xs],
      ),
    remove: (id) => setRecipients((xs) => xs.filter((x) => x.id !== id)),
    distribute: (id, status, hash, details) =>
      setRecipients((xs) =>
        xs.map((x) =>
          x.id === id
            ? {
                ...x,
                status,
                hash: hash === undefined ? x.hash : hash,
                date: new Date().toISOString().slice(0, 10),
                transactionAt:
                  status === "Valid"
                    ? (details?.transactionAt ?? new Date().toISOString())
                    : undefined,
                rejectionReason: status === "Rejected" ? details?.rejectionReason : undefined,
                rejectedAt: status === "Rejected" ? new Date().toISOString() : undefined,
              }
            : x,
        ),
      ),
  };
  return <AidCtx.Provider value={value}>{children}</AidCtx.Provider>;
}

export function useAid() {
  const c = useContext(AidCtx);
  if (!c) throw new Error("useAid outside provider");
  return c;
}

export function stats(xs: Recipient[]) {
  const total = xs.filter((x) => x.status === "Valid").reduce((a, b) => a + b.amount, 0);
  const valid = xs.filter((x) => x.status === "Valid").length;
  const pending = xs.filter((x) => x.status === "Pending").length;
  const rejected = xs.filter((x) => x.status === "Rejected").length;
  const decided = valid + rejected;
  return {
    total,
    valid,
    pending,
    rejected,
    rate: decided ? Math.round((valid / decided) * 1000) / 10 : 0,
  };
}
