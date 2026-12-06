// A printable test sheet for one experience: a placeholder photo in a dark frame border, with the QR code where the
// experience's frame setup puts it, all at real size in millimetres.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import QRCode from "qrcode";
import { qrBox } from "@/lib/ar/frame";
import { findExperience } from "@/lib/experiences";
import { qrPayload } from "@/lib/experiences/codes";

export const metadata: Metadata = { title: "Storyglow test sheet", robots: { index: false } };

const BORDER = 10; // mm of dark frame around the photo
const mm = (n: number) => `${n}mm`;
const printColours = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;

export default function PrintPage({ params }: PageProps<"/print/[code]">) {
  return (
    <Suspense>
      <PrintSheet params={params} />
    </Suspense>
  );
}

async function PrintSheet({ params }: { params: Promise<{ code: string }> }) {
  const found = await findExperience((await params).code);
  if (found?.state !== "published") notFound();
  const exp = found.experience;
  const { photo, qr, quiet } = exp.frame;
  const payload = qrPayload(exp.code);
  const symbol = QRCode.create(payload, { errorCorrectionLevel: "M" });
  const n = symbol.modules.size;
  let path = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (symbol.modules.get(r, c)) path += `M${c} ${r}h1v1h-1z`;

  // Everything is placed on the photo's plane; shift it so the frame and the QR code both land on the sheet.
  const box = qrBox(exp.frame);
  const left = Math.min(-BORDER, box.x0);
  const top = Math.min(-BORDER, box.y0);
  const right = Math.max(photo.w + BORDER, box.x1);
  const bottom = Math.max(photo.h + BORDER, box.y1);
  const at = (x: number, y: number, w: number, h: number) =>
    ({ position: "absolute", left: mm(x - left), top: mm(y - top), width: mm(w), height: mm(h) }) as const;

  return (
    <main className="flex-1 bg-white p-6 text-neutral-900 print:p-0">
      <style>{`@page { size: A4 landscape; margin: 10mm } @media print { .no-print { display: none } }`}</style>

      <div className="no-print mb-6 max-w-2xl space-y-2 text-sm">
        <h1 className="text-lg font-semibold">Storyglow test sheet</h1>
        <p>Print at 100% scale on A4 landscape, then scan the QR code with a phone&apos;s camera app.</p>
        <p>
          Photo {photo.w} × {photo.h} mm, QR code {qr.size} mm (version {symbol.version}, error correction M). It opens{" "}
          <Link className="break-all underline" href={`/x/${exp.code}`}>
            {payload}
          </Link>
          .
        </p>
      </div>

      <div data-sheet className="relative" style={{ width: mm(right - left), height: mm(bottom - top), ...printColours }}>
        <div style={{ ...at(-BORDER, -BORDER, photo.w + 2 * BORDER, photo.h + 2 * BORDER), background: "#3b2a1e" }} />
        <div
          data-photo
          className="overflow-hidden"
          style={{
            ...at(0, 0, photo.w, photo.h),
            background:
              "radial-gradient(circle at 30% 35%, #ffd9a0 0 12%, transparent 13%), linear-gradient(#f6a86b, #c45a6a 55%, #3d3b6e)",
          }}
        >
          <div
            className="absolute"
            style={{ left: "8mm", bottom: "8mm", width: "60mm", height: "30mm", background: "#2b2440", borderRadius: "40mm 40mm 0 0" }}
          />
        </div>
        <div className="bg-white" style={{ ...at(box.x0, box.y0, qr.size + 2 * quiet, qr.size + 2 * quiet), padding: mm(quiet) }}>
          <svg viewBox={`0 0 ${n} ${n}`} width={mm(qr.size)} height={mm(qr.size)} shapeRendering="crispEdges" aria-label={`QR code: ${payload}`}>
            <path d={path} fill="#000" />
          </svg>
        </div>
      </div>
    </main>
  );
}
