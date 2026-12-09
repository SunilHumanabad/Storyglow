// The creator's QR code to download and print: SVG by default, PNG with ?format=png. Only for their own experiences.

import type { NextRequest } from "next/server";
import { getMyExperience } from "@/lib/experiences/store";
import { qrPng, qrSvg } from "@/lib/experiences/qr";

export async function GET(request: NextRequest, ctx: RouteContext<"/studio/[id]/qr">) {
  const experience = await getMyExperience((await ctx.params).id);
  if (!experience) return new Response("Not found", { status: 404 });
  const { code } = experience;
  const { frame } = experience.published ?? experience.draft; // the print page's rule
  const png = request.nextUrl.searchParams.get("format") === "png";
  const headers = {
    "Content-Type": png ? "image/png" : "image/svg+xml",
    "Content-Disposition": `attachment; filename="storyglow-${code}.${png ? "png" : "svg"}"`,
    "Cache-Control": "private, no-store",
  };
  return new Response(png ? new Uint8Array(await qrPng(code, frame)) : qrSvg(code, frame), { headers });
}
