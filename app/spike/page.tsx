import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Spike: AR feasibility" };

// Temporary routes for the M1 AR feasibility spike. Delete app/spike/ when the spike ends.
export default function SpikeIndex() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6 text-sm leading-6">
      <h1 className="text-lg font-semibold">M1 AR feasibility spike</h1>
      <p>Throwaway prototypes. Plan and results: <code>.claude/plan/plans/2026-12-04-m1-ar-feasibility-spike.md</code>.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          <Link className="underline" href="/spike/marker">Test sheet</Link>: a photo in a frame with a QR code. Print it, or show it on
          another screen.
        </li>
        <li>
          <Link className="underline" href="/spike/qr-anchor">Prototypes A and A2: QR anchor with photo-edge snapping</Link>: point the camera at the sheet. A cyan outline
          should sit on the photo edge, a magenta one on the QR code, with the video and 3D text attached.
        </li>
      </ol>
    </main>
  );
}
