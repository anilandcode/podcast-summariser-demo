import { ImageResponse } from "next/og";

export const runtime = "edge";

function clamp(value: string | null, fallback: string, max: number) {
  const text = (value || fallback).replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 3).trim()}...` : text;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const text = clamp(searchParams.get("text"), "A quote worth sharing.", 260);
  const speaker = clamp(searchParams.get("speaker"), "Speaker", 80);
  const podcast = clamp(searchParams.get("podcast"), "Podcast Summariser", 100);
  const download = searchParams.get("download") === "1";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          color: "#171717",
          background: "linear-gradient(135deg, #fff7ed 0%, #f7efe5 40%, #ff5a3c 100%)",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 0, textTransform: "uppercase" }}>
            Podcast Summariser
          </div>
          <div style={{ width: 48, height: 48, background: "#171717" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.04, maxWidth: 980, fontWeight: 700 }}>
            {`"${text}"`}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ width: 72, height: 2, background: "#171717" }} />
            <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>{speaker}</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 24, maxWidth: 780 }}>{podcast}</div>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 0, textTransform: "uppercase" }}>
            anilpervaiz.com
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: download
        ? {
            "Content-Disposition": "attachment; filename=\"podcast-quote-card.png\"",
          }
        : undefined,
    },
  );
}
