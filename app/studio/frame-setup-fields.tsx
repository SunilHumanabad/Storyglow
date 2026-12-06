import { PRINT_SIZES, QR_POSITIONS, type FrameSetup } from "@/lib/experiences/frame-setup";

const select = "w-full rounded-lg border border-white/20 bg-neutral-900 px-3 py-3 text-white";

/** The frame setup as three quick choices. Used by the new-experience form and the editor's frame panel. */
export function FrameSetupFields({ value, onChange }: { value?: FrameSetup; onChange?: (setup: FrameSetup) => void }) {
  const set = (patch: Partial<FrameSetup>) => value && onChange?.({ ...value, ...patch });
  return (
    <>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Print size</span>
        <select name="size" className={select} defaultValue={value ? undefined : "15x10"} value={value?.size} onChange={(e) => set({ size: e.target.value as FrameSetup["size"] })}>
          {Object.entries(PRINT_SIZES).map(([id, s]) => (
            <option key={id} value={id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Orientation</span>
        <select name="orientation" className={select} defaultValue={value ? undefined : "landscape"} value={value?.orientation} onChange={(e) => set({ orientation: e.target.value as FrameSetup["orientation"] })}>
          <option value="landscape">Landscape (wider than tall)</option>
          <option value="portrait">Portrait (taller than wide)</option>
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Where the QR code goes</span>
        <select name="qr" className={select} defaultValue={value ? undefined : "bottom-right"} value={value?.qr} onChange={(e) => set({ qr: e.target.value as FrameSetup["qr"] })}>
          {Object.entries(QR_POSITIONS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
