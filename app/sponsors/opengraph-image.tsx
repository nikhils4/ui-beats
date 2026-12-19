import { ImageResponse } from "next/og";
import { getRegistry } from "@/lib/registry";
import { OG_CONTENT_TYPE, OG_SIZE, og } from "@/lib/og";
import { OgCard } from "@/lib/og-card";

export const alt = "Back UI Beats";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Sponsors card, so a link sent to a company does not unfurl as the homepage. */
export default function OpengraphImage() {
  const count = getRegistry().length;

  return new ImageResponse(
    <OgCard
      eyebrow="/ Sponsors"
      title="Back UI Beats"
      body="Back an open source library of animated React components, and put your name in front of the people building with it."
      footerLeft={
        <div style={{ color: og.brand, fontWeight: 600 }}>
          {`${count} open source components`}
        </div>
      }
      footerRight="uibeats.com/sponsors"
    />,
    size,
  );
}
