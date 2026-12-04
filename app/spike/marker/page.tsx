import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { PHOTO, QR, QR_ORIGIN, QR_PAYLOAD } from "../lib/sheet";

export const metadata: Metadata = { title: "Spike: test sheet" };

const FRAME_MM = 10; // the dark "frame" border around the photo

export default function TestSheet() {
  const qr = QRCode.create(QR_PAYLOAD, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  let path = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) path += `M${c} ${r}h1v1h-1z`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6 text-neutral-900 print:p-0">
      <style>{`@page { size: A4 landscape; margin: 10mm } @media print { .no-print { display: none } }`}</style>

      <div className="no-print space-y-2 text-sm">
        <h1 className="text-lg font-semibold">Spike test sheet</h1>
        <p>
          Print this page at 100% scale (A4 landscape), or show it on another screen. Then open the{" "}
          <Link className="underline" href="/spike/qr-anchor">QR anchor prototype</Link> and point the camera at it.
        </p>
        <p>
          Photo {PHOTO.w} × {PHOTO.h} mm, QR code {QR.size} mm, version {qr.version}, error correction M.
        </p>
      </div>

      <div
        className="self-start"
        style={{ padding: `${FRAME_MM}mm`, background: "#3b2a1e", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        <div
          className="relative overflow-hidden"
          style={{
            width: `${PHOTO.w}mm`,
            height: `${PHOTO.h}mm`,
            background:
              "radial-gradient(circle at 30% 35%, #ffd9a0 0 12%, transparent 13%), linear-gradient(#f6a86b, #c45a6a 55%, #3d3b6e)",
          }}
        >
          <div
            className="absolute"
            style={{ left: "8mm", bottom: "8mm", width: "60mm", height: "30mm", background: "#2b2440", borderRadius: "40mm 40mm 0 0" }}
          />
          <div
            className="absolute bg-white"
            style={{
              left: `${QR_ORIGIN.x - QR.quiet}mm`,
              top: `${QR_ORIGIN.y - QR.quiet}mm`,
              padding: `${QR.quiet}mm`,
              lineHeight: 0,
            }}
          >
            <svg viewBox={`0 0 ${n} ${n}`} width={`${QR.size}mm`} height={`${QR.size}mm`} shapeRendering="crispEdges">
              <path d={path} fill="#000" />
            </svg>
          </div>
        </div>
      </div>
    </main>
  );
}
