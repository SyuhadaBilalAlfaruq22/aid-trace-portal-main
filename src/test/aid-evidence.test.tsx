import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HashLine } from "@/components/aid/ui";

describe("recipient transaction evidence", () => {
  it("copies the full signature and links to the Devnet explorer", async () => {
    const signature = "4p66abcdefghijklmnopqrstuvwxyz1234567890yyr9";
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<HashLine hash={signature} status="Valid" transactionAt="2026-12-10T08:30:00.000Z" />);

    expect(screen.getByRole("link", { name: /Lihat di Explorer/ })).toHaveAttribute(
      "href",
      `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    );
    expect(screen.getByText(/Dicatat:/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Salin hash transaksi" }));
    await waitFor(() => expect(screen.getByText("Tersalin!")).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith(signature);
  });

  it("shows a rejection reason and recorded time instead of a transaction hash", () => {
    render(
      <HashLine
        hash={null}
        status="Rejected"
        rejectionReason="Alamat wallet tidak valid"
        rejectedAt="2026-12-10T08:30:00.000Z"
      />,
    );

    expect(screen.getByText("Alamat wallet tidak valid")).toBeInTheDocument();
    expect(screen.getByText(/Ditolak:/)).toBeInTheDocument();
  });
});
