"use client";

// The scene editor: the canvas, the selected element's controls (beside the canvas on wide screens, a bottom sheet on
// narrow ones), the frame and video panel, and the save state. Every edit saves itself as a draft.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { bounds, measureText, settle, type Element, type Measure, type Typeface } from "@/lib/editor/geometry";
import type { ExperienceBody } from "@/lib/experiences/schema";
import type { ExperienceStatus } from "@/lib/experiences/store";
import { FONTS, type FontId, type Reveal, type TextElement } from "@/lib/experiences/types";
import { Canvas, type Selection } from "./canvas";
import { FramePanel } from "./frame-panel";
import { Preview } from "./preview";
import { Properties } from "./properties";
import { useAutosave } from "./use-autosave";

type Props = { id: string; name: string; draft: ExperienceBody; version: number; status: ExperienceStatus };

const MAX = { text: 20, reveal: 10 };
const STATUS_TEXT = { saved: "Saved", saving: "Saving…", "not-saved": "Not saved yet", conflict: "Not saved: changed on another device" };

export function SceneEditor({ id, name, draft: initialDraft, version, status }: Props) {
  const { draft, setDraft, status: saveStatus, conflict, resolveConflict, localCopy } = useAutosave(id, { draft: initialDraft, version });
  const [selection, setSelection] = useState<Selection | null>(null);
  const [preview, setPreview] = useState(false);
  const [typefaces, setTypefaces] = useState<Partial<Record<FontId, Typeface>>>({});
  const { w, h } = draft.frame.photo;

  useEffect(() => {
    for (const [font, url] of Object.entries(FONTS) as [FontId, string][])
      void fetch(url)
        .then((r) => r.json())
        .then((data: Typeface) => setTypefaces((t) => ({ ...t, [font]: data })));
  }, []);

  // Until a typeface arrives, a rough width keeps boxes usable; the measurement replaces it as soon as it loads.
  const measure: Measure = useMemo(
    () => (t) => {
      const face = typefaces[t.font ?? "sans"];
      return face ? measureText(t.text, t.size, face) : t.text.length * t.size * 0.6;
    },
    [typefaces],
  );

  const all = (body: ExperienceBody): Element[] => [...body.texts, ...body.reveals];
  const selected = selection && (selection.kind === "text" ? draft.texts[selection.index] : draft.reveals[selection.index]);

  /** Replaces one element, settled off the photo and inside the safe boundary. */
  function commit(sel: Selection, element: Element) {
    const placed = settle(element, draft.frame.photo, measure);
    setDraft(
      sel.kind === "text"
        ? { ...draft, texts: draft.texts.map((t, i) => (i === sel.index ? (placed as TextElement) : t)) }
        : { ...draft, reveals: draft.reveals.map((r, i) => (i === sel.index ? (placed as Reveal) : r)) },
    );
  }

  /** A new element starts just above the photo, or below it when that band is taken. */
  function add(kind: Selection["kind"]) {
    const above: Element =
      kind === "text"
        ? { text: "Your text", x: w / 2, y: -6, size: 10, color: "#ffffff", depth: 3, align: "center", rotation: 0 }
        : { trigger: { x: w / 2 - 18, y: -30, w: 36, h: 24 }, message: "Your hidden message", label: "Tap" };
    const below: Element = "trigger" in above ? { ...above, trigger: { ...above.trigger, y: h + 6 } } : { ...above, y: h + 16 };
    const clash = (e: Element) => {
      const b = bounds(e, measure);
      return all(draft).some((o) => {
        const ob = bounds(o, measure);
        return b.x < ob.x + ob.w && ob.x < b.x + b.w && b.y < ob.y + ob.h && ob.y < b.y + b.h;
      });
    };
    const element = settle(clash(above) ? below : above, draft.frame.photo, measure);
    if (kind === "text") {
      setDraft({ ...draft, texts: [...draft.texts, element as TextElement] });
      setSelection({ kind, index: draft.texts.length });
    } else {
      setDraft({ ...draft, reveals: [...draft.reveals, element as Reveal] });
      setSelection({ kind, index: draft.reveals.length });
    }
  }

  function layer(direction: -1 | 1) {
    if (!selection) return;
    const key = selection.kind === "text" ? "texts" : "reveals";
    const list = [...draft[key]] as Element[];
    const to = selection.index + direction;
    if (to < 0 || to >= list.length) return;
    [list[selection.index], list[to]] = [list[to], list[selection.index]];
    setDraft({ ...draft, [key]: list });
    setSelection({ ...selection, index: to });
  }

  function remove() {
    if (!selection) return;
    const key = selection.kind === "text" ? "texts" : "reveals";
    setDraft({ ...draft, [key]: (draft[key] as Element[]).filter((_, i) => i !== selection.index) });
    setSelection(null);
  }

  const button = "rounded-lg border border-white/30 px-3 py-2 text-sm disabled:opacity-50";
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-semibold">{name}</h1>
          <p className="text-sm text-neutral-300" aria-live="polite">
            {STATUS_TEXT[saveStatus]}
          </p>
        </div>
        {conflict && (
          <div role="alert" className="space-y-2 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-100">
            <p>This experience was changed on another device. Saving is paused so neither version is lost.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} onClick={() => resolveConflict("theirs")}>
                Load the other version
              </button>
              <button
                type="button"
                className={button}
                onClick={() => window.confirm("Replace the other device's changes with yours?") && resolveConflict("mine")}
              >
                Keep my version
              </button>
            </div>
          </div>
        )}
        {localCopy && (
          <p className="rounded-lg bg-white/10 p-3 text-sm">
            Showing the other device&apos;s version.{" "}
            <button type="button" className="underline" onClick={() => setDraft(localCopy)}>
              Put my version back
            </button>
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} disabled={draft.texts.length >= MAX.text} onClick={() => add("text")}>
            Add text
          </button>
          <button type="button" className={button} disabled={draft.reveals.length >= MAX.reveal} onClick={() => add("reveal")}>
            Add tap box
          </button>
          <button type="button" className={button} aria-pressed={preview} onClick={() => setPreview(!preview)}>
            {preview ? "Back to editing" : "Preview in 3D"}
          </button>
          <Link href={`/studio/${id}/try`} className={button}>
            Try in AR
          </Link>
        </div>
        {preview ? (
          <Preview draft={draft} typefaces={typefaces} />
        ) : (
          <Canvas draft={draft} selection={selection} measure={measure} onSelect={setSelection} onChange={commit} />
        )}
        <p className="text-sm text-neutral-300">
          {preview
            ? "The scene as a visitor sees it, at an angle. Try in AR shows this draft on your printed frame."
            : "Drag text and tap boxes around the photo. They can't sit on the photo: the video covers it."}
        </p>
      </div>
      <aside className="space-y-6 lg:w-80">
        {selected && selection ? (
          <div className="fixed inset-x-0 bottom-0 z-10 max-h-[55vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-neutral-950 p-4 lg:static lg:max-h-none lg:rounded-none lg:border-0 lg:p-0">
            <Properties element={selected} onChange={(e) => commit(selection, e)} onLayer={layer} onDelete={remove} onClose={() => setSelection(null)} />
          </div>
        ) : (
          <FramePanel draft={draft} status={status} measure={measure} onChange={setDraft} />
        )}
      </aside>
    </div>
  );
}
