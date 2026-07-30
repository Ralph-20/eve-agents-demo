import { ImageResponse } from "next/og";

export const alt = "eve — build a durable agent with one folder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#050505",
          padding: "72px",
          color: "#fafafa",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {/* An inline svg with explicit dimensions. The zero-size-div-plus-
              borders triangle trick renders as a filled square here, because
              Satori does not resolve borders on a box with no width or height. */}
          <svg width="34" height="29" viewBox="0 0 20 18">
            <path d="M10 0 20 18H0Z" fill="#fafafa" />
          </svg>
          <div style={{ fontSize: 34, letterSpacing: "-0.01em" }}>eve</div>
          <div style={{ fontSize: 22, color: "#737373" }}>beta</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div
            style={{
              fontSize: 76,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              maxWidth: 900,
            }}
          >
            Build a durable agent with one folder
          </div>
          <div style={{ fontSize: 30, color: "#a3a3a3", maxWidth: 940 }}>
            Typed tools, human approvals, durable sessions, a sandbox for
            model-written code, subagents.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            fontSize: 22,
            color: "#737373",
          }}
        >
          <span style={{ color: "#60a5fa" }}>agent/</span>
          <span>·</span>
          <span>eve.dev</span>
        </div>
      </div>
    ),
    size,
  );
}
