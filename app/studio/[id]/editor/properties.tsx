"use client";

// Controls for the selected element: its wording and style, or a tap box's label and hidden message, plus layering,
// hiding and deleting.

import { isReveal, type Element } from "@/lib/editor/geometry";
import { LIMITS, type Reveal, type TextElement } from "@/lib/experiences/types";

type Props = {
  element: Element;
  onChange: (element: Element) => void;
  onLayer: (direction: -1 | 1) => void;
  onDelete: () => void;
  onClose: () => void;
};

const field = "w-full rounded-lg border border-white/20 bg-neutral-900 px-3 py-2 text-white";

function NumberField({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm text-neutral-300">{label}</span>
      <input
        type="number"
        className={field}
        value={Math.round(value * 10) / 10}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (e.target.value !== "" && v >= min && v <= max) onChange(v);
        }}
      />
    </label>
  );
}

export function Properties({ element, onChange, onLayer, onDelete, onClose }: Props) {
  const button = "rounded-lg border border-white/30 px-3 py-2 text-sm";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{isReveal(element) ? "Tap box" : "Text"}</h2>
        <button type="button" className={button} onClick={onClose}>
          Done
        </button>
      </div>
      {isReveal(element) ? <RevealFields reveal={element} onChange={onChange} /> : <TextFields text={element} onChange={onChange} />}
      <NumberField label="Rotation (degrees)" value={element.rotation ?? 0} min={-LIMITS.degrees} max={LIMITS.degrees} onChange={(rotation) => onChange({ ...element, rotation })} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => onLayer(1)}>
          Bring forward
        </button>
        <button type="button" className={button} onClick={() => onLayer(-1)}>
          Send back
        </button>
        <button type="button" className={button} onClick={() => onChange({ ...element, hidden: !element.hidden })}>
          {element.hidden ? "Show" : "Hide"}
        </button>
        <button type="button" className={`${button} border-red-400/60 text-red-300`} onClick={onDelete}>
          Delete
        </button>
      </div>
      {element.hidden && <p className="text-sm text-neutral-300">Hidden: kept here, but visitors don&apos;t see it.</p>}
    </div>
  );
}

function TextFields({ text, onChange }: { text: TextElement; onChange: (t: TextElement) => void }) {
  return (
    <>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Wording</span>
        <input className={field} value={text.text} maxLength={LIMITS.wording} onChange={(e) => e.target.value && onChange({ ...text, text: e.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-sm text-neutral-300">Font</span>
          <select className={field} value={text.font ?? "sans"} onChange={(e) => onChange({ ...text, font: e.target.value as TextElement["font"] })}>
            <option value="sans">Sans</option>
            <option value="serif">Serif</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-neutral-300">Colour</span>
          <input type="color" className="h-10 w-full rounded-lg border border-white/20 bg-neutral-900" value={text.color} onChange={(e) => onChange({ ...text, color: e.target.value })} />
        </label>
        <NumberField label="Size (mm)" value={text.size} min={LIMITS.textSize[0]} max={LIMITS.textSize[1]} onChange={(size) => onChange({ ...text, size })} />
        <NumberField label="Depth (mm)" value={text.depth} min={LIMITS.depth[0]} max={LIMITS.depth[1]} onChange={(depth) => onChange({ ...text, depth })} />
      </div>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Alignment</span>
        <select className={field} value={text.align} onChange={(e) => onChange({ ...text, align: e.target.value as TextElement["align"] })}>
          <option value="left">Left</option>
          <option value="center">Centre</option>
          <option value="right">Right</option>
        </select>
      </label>
    </>
  );
}

function RevealFields({ reveal, onChange }: { reveal: Reveal; onChange: (r: Reveal) => void }) {
  return (
    <>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Label (before it is tapped)</span>
        <input className={field} value={reveal.label ?? "Tap"} maxLength={LIMITS.label} onChange={(e) => onChange({ ...reveal, label: e.target.value || undefined })} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Hidden message</span>
        <textarea className={field} rows={3} value={reveal.message} maxLength={LIMITS.message} onChange={(e) => e.target.value && onChange({ ...reveal, message: e.target.value })} />
      </label>
    </>
  );
}
