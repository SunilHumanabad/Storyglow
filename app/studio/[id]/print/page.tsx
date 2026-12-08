// The creator's QR code at its real size, with where it goes for their frame setup: the published setup, or the
// draft's before the first publish, since the printed code must match what visitors' phones expect.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { qrBox, type FrameGeometry } from "@/lib/ar/frame";
import { experienceUrl } from "@/lib/experiences/codes";
import { PRINT_SIZES, QR_POSITIONS, type FrameSetup } from "@/lib/experiences/frame-setup";
import { qrSvg } from "@/lib/experiences/qr";
import { getMyExperience } from "@/lib/experiences/store";

export const metadata: Metadata = { title: "Print the QR code · Storyglow" };

export default function PrintQrPage({ params }: PageProps<"/studio/[id]/print">) {
  return (
    <Suspense fallback={<p className="p-4 text-neutral-300">Loading…</p>}>
      <PrintQr params={params} />
    </Suspense>
  );
}

/** Where to stick the code, in the frame geometry's own numbers. */
function placement(setup: FrameSetup, { photo }: FrameGeometry, box: ReturnType<typeof qrBox>) {
  if (setup.qr === "mat") return `on the mat, centred below the photo, with the white square's top edge ${box.y0 - photo.h} mm below the photo`;
  if (setup.qr === "beside")
    return `beside the frame on the right, level with the middle of the photo, with the white square's left edge ${box.x0 - photo.w} mm from the photo's right edge`;
  const [v, h] = setup.qr.split("-");
  return `on the photo's ${v}-${h} corner, with the white square ${Math.min(box.x0, photo.w - box.x1)} mm in from the photo's ${v} and ${h} edges`;
}

async function PrintQr({ params }: { params: Promise<{ id: string }> }) {
  const experience = await getMyExperience((await params).id);
  if (!experience) notFound();
  const { id, code, name, draft, published } = experience;
  const { setup, frame } = published ?? draft;
  const { photo } = frame;
  const box = qrBox(frame);
  const newerSetup = published && JSON.stringify(published.setup) !== JSON.stringify(draft.setup);
  const [left, top] = [Math.min(0, box.x0), Math.min(0, box.y0)];
  const [right, bottom] = [Math.max(photo.w, box.x1), Math.max(photo.h, box.y1)];

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-4 print:max-w-none print:bg-white print:p-0 print:text-black">
      <style>{`@page { size: A4 portrait; margin: 15mm }`}</style>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold">QR code for {name}</h1>
        <p className="text-sm text-neutral-300 print:text-neutral-700">
          It opens {experienceUrl(code)}, now and after every edit.
        </p>
      </div>
      {!published && (
        <p className="rounded-lg bg-amber-500/15 p-3 text-sm text-amber-100 print:hidden">
          Not published yet. Until you publish, this code opens a &ldquo;not ready yet&rdquo; page.
        </p>
      )}
      {newerSetup && (
        <p className="rounded-lg bg-amber-500/15 p-3 text-sm text-amber-100 print:hidden">
          Your draft has a new frame setup that isn&apos;t published yet. This sheet follows the published setup; publish first to print for the
          new one.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-6">
        {/* the cut line sits outside the white margin, so cutting along it keeps the whole margin */}
        <div className="border border-dashed border-neutral-400 bg-white p-[2mm]" dangerouslySetInnerHTML={{ __html: qrSvg(code, frame) }} />
        <svg
          viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
          className="w-56 max-w-full"
          role="img"
          aria-label={`Where the code goes: ${QR_POSITIONS[setup.qr]}`}
        >
          <rect width={photo.w} height={photo.h} fill="#d4d4d4" />
          <text x={photo.w / 2} y={photo.h / 2} fontSize={photo.h / 8} textAnchor="middle" dominantBaseline="middle" fill="#525252">
            Photo
          </text>
          <rect x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} fill="#000" />
        </svg>
      </div>

      <div className="space-y-2 text-sm">
        <h2 className="font-semibold">
          {PRINT_SIZES[setup.size].label}, {setup.orientation}: {QR_POSITIONS[setup.qr].toLowerCase()}
        </h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Print this page at 100% (actual size), not &ldquo;fit to page&rdquo;. The white square should measure {box.x1 - box.x0} mm across.
          </li>
          <li>Cut along the dashed line. Keep the white margin: phones need it to read the code.</li>
          <li>Stick it {placement(setup, frame, box)}.</li>
          <li>Phones follow the photo by its edges, so use a frame or mat whose colour stands out clearly from the photo&apos;s edges.</li>
          <li>Scan it with your phone&apos;s camera to check it opens your memory.</li>
        </ol>
      </div>

      <div className="flex flex-wrap gap-2 text-sm print:hidden">
        <a href={`/studio/${id}/qr`} download className="rounded-lg border border-white/30 px-3 py-2">
          Download SVG
        </a>
        <a href={`/studio/${id}/qr?format=png`} download className="rounded-lg border border-white/30 px-3 py-2">
          Download PNG
        </a>
        <Link href={`/studio/${id}`} className="rounded-lg border border-white/30 px-3 py-2">
          Back to the editor
        </Link>
      </div>
    </main>
  );
}
