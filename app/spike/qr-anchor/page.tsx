import type { Metadata } from "next";
import QrAnchor from "./qr-anchor";

export const metadata: Metadata = { title: "Spike: QR anchor" };

export default function Page() {
  return <QrAnchor />;
}
