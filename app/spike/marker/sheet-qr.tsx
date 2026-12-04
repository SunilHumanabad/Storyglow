"use client";

import QRCode from "qrcode";
import { useSyncExternalStore } from "react";
import { QR, QR_PAYLOAD } from "../lib/sheet";

const noSubscribe = () => () => {};

/** The sheet's QR code opens the AR prototype on whichever server is showing the sheet. */
function useSheetUrl() {
  return useSyncExternalStore(noSubscribe, () => `${location.origin}/spike/qr-anchor`, () => QR_PAYLOAD);
}

export function SheetQr() {
  const qr = QRCode.create(useSheetUrl(), { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  let path = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) path += `M${c} ${r}h1v1h-1z`;
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={`${QR.size}mm`} height={`${QR.size}mm`} shapeRendering="crispEdges">
      <path d={path} fill="#000" />
    </svg>
  );
}

export function SheetUrl() {
  const url = useSheetUrl();
  const { version } = QRCode.create(url, { errorCorrectionLevel: "M" });
  return (
    <>
      The QR code opens <code className="break-all">{url}</code> (QR version {version}).
    </>
  );
}
