import { ImageResponse } from "next/og";

export const alt = "BioSpace — Everything you are, in one link";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#07080C",
          backgroundImage:
            "radial-gradient(circle at 80% 15%, rgba(16, 185, 129, 0.25), transparent 55%), radial-gradient(circle at 15% 85%, rgba(6, 182, 212, 0.18), transparent 50%)",
          padding: "64px 72px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #34d399 0%, #14b8a6 55%, #06b6d4 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#052e16",
              fontSize: "28px",
              fontWeight: 900,
            }}
          >
            B
          </div>
          <div style={{ display: "flex", fontSize: "34px", fontWeight: 800, letterSpacing: "-0.03em" }}>
            <span>Bio</span>
            <span style={{ color: "#34d399" }}>Space</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "920px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
            }}
          >
            Everything you are, in one bio link.
          </div>
          <div style={{ fontSize: "28px", color: "#A1A1AA", lineHeight: 1.4 }}>
            Creator profiles, links, 24h stories, digital store &amp; bookings on biospace.site
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#34d399",
            fontWeight: 700,
          }}
        >
          <span>biospace.site</span>
          <span style={{ color: "#A1A1AA", fontWeight: 500 }}>
            Link-in-Bio · Analytics · Store
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
