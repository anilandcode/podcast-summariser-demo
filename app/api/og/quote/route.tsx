import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const runtime = "nodejs";

function clamp(value: string | null, fallback: string, max: number) {
  const text = (value || fallback).replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 3).trim()}...` : text;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const text = clamp(searchParams.get("text"), "A quote worth sharing.", 230);
  const speaker = clamp(searchParams.get("speaker"), "Speaker", 80);
  const podcast = clamp(searchParams.get("podcast"), "Podcast Summariser", 96);
  const download = searchParams.get("download") === "1";
  const texture = readFileSync(join(process.cwd(), "public/generated/quote-card-texture.png")).toString("base64");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          display: "flex",
          overflow: "hidden",
          color: "#050505",
          background: "#b7b8b2",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <img
          src={`data:image/png;base64,${texture}`}
          alt=""
          width={1731}
          height={909}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.56,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 34,
            display: "flex",
            border: "3px solid rgba(5,5,5,0.88)",
            borderRadius: 42,
            background: "rgba(238,239,232,0.84)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 72,
            top: 72,
            width: 190,
            height: 190,
            display: "flex",
            borderRadius: 999,
            background: "#ff5538",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 118,
            top: 118,
            width: 98,
            height: 98,
            display: "flex",
            borderRadius: 999,
            background: "#050505",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 74,
            bottom: 72,
            width: 152,
            height: 152,
            display: "flex",
            borderRadius: 28,
            background: "#f4fb48",
            transform: "rotate(-8deg)",
          }}
        />
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 72,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 900, textTransform: "uppercase" }}>
              Podcast Summariser
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ display: "flex", width: 22, height: 22, borderRadius: 999, background: "#187c36" }} />
              <div style={{ display: "flex", width: 22, height: 22, borderRadius: 999, background: "#b866ff" }} />
              <div style={{ display: "flex", width: 22, height: 22, borderRadius: 999, background: "#050505" }} />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 930 }}>
            <div style={{ display: "flex", fontSize: 74, lineHeight: 0.98, fontWeight: 900 }}>
              {`"${text}"`}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ display: "flex", width: 86, height: 5, borderRadius: 999, background: "#050505" }} />
              <div style={{ display: "flex", fontSize: 32, fontWeight: 900 }}>{speaker}</div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
            <div style={{ display: "flex", maxWidth: 780, fontSize: 24, fontWeight: 700 }}>{podcast}</div>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 900, textTransform: "uppercase" }}>
              anilpervaiz.com
            </div>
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
