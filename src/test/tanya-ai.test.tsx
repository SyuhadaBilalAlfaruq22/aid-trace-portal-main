import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("TanyaAI", () => {
  it("prefers supported text models and excludes audio and restricted models", async () => {
    vi.stubEnv("VITE_GROQ_API_KEY", "test-groq-key");
    vi.resetModules();
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              { id: "canopylabs/orpheus-v1-english" },
              { id: "whisper-large-v3" },
              { id: "meta-llama/llama-guard-4-12b" },
              { id: "playai-tts" },
              { id: "llama-3.3-70b-versatile" },
              { id: "openai/gpt-oss-120b" },
              { id: "llama-3.1-8b-instant" },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ choices: [{ message: { content: "Jawaban Groq" } }] }), {
          status: 200,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const { TanyaAI } = await import("@/components/TanyaAI");

    render(<TanyaAI />);
    fireEvent.change(screen.getByPlaceholderText(/Bagaimana penyaluran/), {
      target: { value: "Bagaimana bantuan disalurkan?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Tanya" }));

    await waitFor(() => expect(screen.getByText("Jawaban Groq")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenNthCalledWith(1, "https://api.groq.com/openai/v1/models", {
      headers: { Authorization: "Bearer test-groq-key" },
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "system" }, { role: "user", content: "Bagaimana bantuan disalurkan?" }],
    });
  });

  it("uses the default chat model when no preferred model is listed", async () => {
    vi.stubEnv("VITE_GROQ_API_KEY", "test-groq-key");
    vi.resetModules();
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [{ id: "openai/gpt-oss-120b" }] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ choices: [{ message: { content: "Jawaban Groq" } }] }), {
          status: 200,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const { TanyaAI } = await import("@/components/TanyaAI");

    render(<TanyaAI />);
    fireEvent.change(screen.getByPlaceholderText(/Bagaimana penyaluran/), {
      target: { value: "Bagaimana bantuan disalurkan?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Tanya" }));

    await waitFor(() => expect(screen.getByText("Jawaban Groq")).toBeInTheDocument());
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({
      model: "llama-3.1-8b-instant",
    });
  });
});
