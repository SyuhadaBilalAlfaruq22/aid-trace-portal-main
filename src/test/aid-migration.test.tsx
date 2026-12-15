import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AidProvider, useAid } from "@/lib/aid";

function RecipientSnapshot() {
  const { recipients } = useAid();
  return <pre data-testid="recipients">{JSON.stringify(recipients)}</pre>;
}

function AidControls() {
  const { recipients, distribute } = useAid();
  const recipient = recipients.find(({ id }) => id === "AT-0001");
  return (
    <>
      <pre data-testid="recipient">{JSON.stringify(recipient)}</pre>
      <button
        onClick={() =>
          distribute("AT-0001", "Rejected", undefined, {
            rejectionReason: "Data NIK/KK tidak sesuai",
          })
        }
      >
        Tolak
      </button>
      <button
        onClick={() =>
          distribute("AT-0001", "Valid", "signature-hash", {
            transactionAt: "2026-12-10T08:30:00.000Z",
          })
        }
      >
        Validasi
      </button>
    </>
  );
}

describe("legacy recipient migration", () => {
  it("replaces seeded dummy education data with the matching social aid sample", async () => {
    localStorage.setItem(
      "aidtrace",
      JSON.stringify({
        recipients: [
          {
            id: "AT-0002",
            name: "Bayu Nugroho (dummy)",
            program: "Beasiswa Prestasi",
            amount: 3000000,
            transferSol: 0,
            wallet: "9xBr4TqWm2LkP7sHd3NfYc8ZaE5uJgVq1RtX6a07F",
            walletIsDemo: true,
            status: "Pending",
            hash: null,
            date: "2026-06-02",
          },
        ],
      }),
    );

    render(
      <AidProvider>
        <RecipientSnapshot />
      </AidProvider>,
    );

    await waitFor(() => {
      const recipients = JSON.parse(screen.getByTestId("recipients").textContent ?? "[]");
      expect(recipients[0]).toMatchObject({
        name: "Keluarga Penerima 02 (dummy)",
        program: "Bantuan Sembako & Pangan",
        amount: 450000,
      });
    });
  });

  it("persists rejection evidence and transaction confirmation time", async () => {
    localStorage.clear();
    render(
      <AidProvider>
        <AidControls />
      </AidProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tolak" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("aidtrace") ?? "{}");
      expect(saved.recipients[0]).toMatchObject({
        status: "Rejected",
        rejectionReason: "Data NIK/KK tidak sesuai",
      });
      expect(saved.recipients[0].rejectedAt).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Validasi" }));
    await waitFor(() => {
      const recipient = JSON.parse(screen.getByTestId("recipient").textContent ?? "{}");
      expect(recipient).toMatchObject({
        status: "Valid",
        hash: "signature-hash",
        transactionAt: "2026-12-10T08:30:00.000Z",
      });
      expect(recipient.rejectionReason).toBeUndefined();
    });
  });
});
