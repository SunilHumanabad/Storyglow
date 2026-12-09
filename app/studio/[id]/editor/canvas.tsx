"use client";

// The frame seen from the front, at true proportions, showing the safe boundary around the photo. Elements move by
// drag and drop, resize from their corners and turn from the handle above them, with mouse, finger or pen.

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { qrBox } from "@/lib/ar/frame";
import type { Pt } from "@/lib/ar/homography";
import { isReveal, moveBy, resizeFrom, rotateTowards, snapMove, type Element, type Measure } from "@/lib/editor/geometry";
import type { ExperienceBody } from "@/lib/experiences/schema";

export type Selection = { kind: "text" | "reveal"; index: number };
type Drag = { mode: "move" | "rotate" | Pt; start: Pt; element: Element; selection: Selection };
type Live = { selection: Selection; element: Element; guides: { x?: number; y?: number } };

type Props = {
  draft: ExperienceBody;
  selection: Selection | null;
  measure: Measure;
  onSelect: (selection: Selection | null) => void;
  /** A finished drag, resize or turn; the editor settles and saves it. */
  onChange: (selection: Selection, element: Element) => void;
};

const HANDLE = 44; // CSS px: the touch target of every handle
const INSET = 8; // CSS px of a corner handle's target that lies over the element
const CORNERS: Pt[] = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
];

export function Canvas({ draft, selection, measure, onSelect, onChange }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const { w, h } = draft.frame.photo;

  useEffect(() => {
    const el = root.current!;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scale = width / (2 * w); // px per mm; the view spans half the photo's size beyond each edge
  const X = (mm: number) => (mm + w / 2) * scale;
  const Y = (mm: number) => (mm + h / 2) * scale;
  const toMm = (e: { clientX: number; clientY: number }): Pt => {
    const r = root.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale - w / 2, y: (e.clientY - r.top) / scale - h / 2 };
  };

  const elements: { selection: Selection; element: Element }[] = [
    ...draft.texts.map((element, index) => ({ selection: { kind: "text" as const, index }, element })),
    ...draft.reveals.map((element, index) => ({ selection: { kind: "reveal" as const, index }, element })),
  ];
  const same = (a: Selection | null, b: Selection | null) => !!a && !!b && a.kind === b.kind && a.index === b.index;

  function begin(e: ReactPointerEvent, sel: Selection, element: Element, mode: Drag["mode"]) {
    e.stopPropagation();
    root.current!.setPointerCapture(e.pointerId);
    onSelect(sel);
    setDrag({ mode, start: toMm(e), element, selection: sel });
  }

  function move(e: ReactPointerEvent) {
    if (!drag) return;
    const p = toMm(e);
    const others = elements.filter((o) => !same(o.selection, drag.selection)).map((o) => o.element);
    if (drag.mode === "move") {
      const { element, guides } = snapMove(moveBy(drag.element, p.x - drag.start.x, p.y - drag.start.y), measure, { w, h }, others);
      setLive({ selection: drag.selection, element, guides });
    } else if (drag.mode === "rotate") setLive({ selection: drag.selection, element: rotateTowards(drag.element, p), guides: {} });
    else setLive({ selection: drag.selection, element: resizeFrom(drag.element, drag.mode, p, measure), guides: {} });
  }

  function end() {
    if (drag && live) onChange(live.selection, live.element);
    setDrag(null);
    setLive(null);
  }

  const qr = qrBox(draft.frame);
  return (
    <div
      ref={root}
      onPointerDown={() => onSelect(null)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="relative w-full touch-none overflow-hidden rounded-lg bg-neutral-900 select-none"
      style={{ aspectRatio: `${2 * w} / ${2 * h}` }}
      aria-label="Scene editor: drag the text and tap boxes around the photo"
    >
      {scale > 0 && (
        <>
          <div
            className="absolute flex items-end justify-center bg-neutral-700 bg-cover bg-center p-1 text-xs text-white/80"
            style={{
              left: X(0),
              top: Y(0),
              width: w * scale,
              height: h * scale,
              backgroundImage: `url(https://i.ytimg.com/vi/${draft.video.youtubeId}/hqdefault.jpg)`,
            }}
          >
            The video covers the photo
          </div>
          <div
            className="absolute flex items-center justify-center border-2 border-dashed border-white/60 text-xs text-white/80"
            style={{ left: X(qr.x0), top: Y(qr.y0), width: (qr.x1 - qr.x0) * scale, height: (qr.y1 - qr.y0) * scale }}
          >
            QR
          </div>
          {elements.map(({ selection: sel, element: stored }) => {
            const element = live && same(live.selection, sel) ? live.element : stored;
            return (
              <Item
                key={`${sel.kind}${sel.index}`}
                element={element}
                selected={same(selection, sel)}
                measure={measure}
                scale={scale}
                at={{ x: X(0), y: Y(0) }}
                onBegin={(e, mode) => begin(e, sel, stored, mode)}
              />
            );
          })}
          {live?.guides.x !== undefined && <div className="pointer-events-none absolute inset-y-0 w-px bg-sky-400" style={{ left: X(live.guides.x) }} />}
          {live?.guides.y !== undefined && <div className="pointer-events-none absolute inset-x-0 h-px bg-sky-400" style={{ top: Y(live.guides.y) }} />}
        </>
      )}
    </div>
  );
}

type ItemProps = {
  element: Element;
  selected: boolean;
  measure: Measure;
  scale: number;
  /** Where the photo's top-left corner is on the canvas, in px. */
  at: Pt;
  onBegin: (e: ReactPointerEvent, mode: Drag["mode"]) => void;
};

/** One element, drawn in its own rotated box, with handles when selected. */
function Item({ element, selected, measure, scale, at, onBegin }: ItemProps) {
  let box: { x: number; y: number; w: number; h: number; origin: string };
  let rotation: number;
  let content;
  if (isReveal(element)) {
    const { trigger: r } = element;
    box = { ...r, origin: "center" };
    rotation = element.rotation ?? 0;
    content = (
      <span className="flex size-full items-center justify-center rounded-lg border-2 border-dashed border-white bg-white/20 text-sm font-semibold text-white">
        {element.label ?? "Tap"}
      </span>
    );
  } else {
    const width = measure(element);
    const share = element.align === "left" ? 0 : element.align === "center" ? 0.5 : 1;
    box = { x: element.x - share * width, y: element.y - element.size, w: width, h: element.size, origin: `${share * width * scale}px ${element.size * scale}px` };
    rotation = element.rotation;
    content = (
      <span
        className="block font-bold whitespace-nowrap"
        style={{
          fontSize: element.size * scale,
          lineHeight: 1,
          color: element.color,
          textAlign: element.align,
          fontFamily: element.font === "serif" ? "Georgia, serif" : "Arial, sans-serif",
        }}
      >
        {element.text}
      </span>
    );
  }
  const W = box.w * scale;
  const H = box.h * scale;
  return (
    <div
      onPointerDown={(e) => onBegin(e, "move")}
      className={`absolute cursor-move ${element.hidden ? "opacity-35" : ""} ${selected ? "outline-2 outline-offset-2 outline-sky-400" : ""}`}
      style={{
        left: at.x + box.x * scale,
        top: at.y + box.y * scale,
        width: W,
        height: H,
        transform: `rotate(${rotation}deg)`,
        transformOrigin: box.origin,
      }}
    >
      {content}
      {selected && (
        <>
          {CORNERS.map((c) => (
            <Handle key={`${c.x}${c.y}`} at={{ x: c.x < 0 ? 0 : W, y: c.y < 0 ? 0 : H }} out={c} label="Resize" onPointerDown={(e) => onBegin(e, c)} />
          ))}
          <Handle at={{ x: W / 2, y: -28 }} out={{ x: 0, y: 0 }} label="Turn" round onPointerDown={(e) => onBegin(e, "rotate")} />
        </>
      )}
    </div>
  );
}

/**
 * A 44 px touch target with its dot on the point `at`. A corner handle's target reaches outwards (`out`), overlapping
 * the element by only INSET px, so a finger on a small element still moves it.
 */
function Handle({ at, out, label, round, onPointerDown }: { at: Pt; out: Pt; label: string; round?: boolean; onPointerDown: (e: ReactPointerEvent) => void }) {
  const offset = (dir: number) => (dir < 0 ? -(HANDLE - INSET) : dir > 0 ? -INSET : -HANDLE / 2);
  const dx = offset(out.x);
  const dy = offset(out.y);
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      className="absolute"
      style={{ left: at.x + dx, top: at.y + dy, width: HANDLE, height: HANDLE }}
    >
      <span className={`absolute block size-3.5 border-2 border-sky-400 bg-white ${round ? "rounded-full" : ""}`} style={{ left: -dx - 7, top: -dy - 7 }} />
    </button>
  );
}
