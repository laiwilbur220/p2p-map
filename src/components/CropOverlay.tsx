import { useEffect, useRef, useState } from "react";
import { clamp } from "../lib/geo";
import type { CropRect } from "../types";

type DragMode =
  | { type: "move"; startX: number; startY: number; startRect: CropRect }
  | {
      type: "resize";
      corner: "nw" | "ne" | "sw" | "se";
      startX: number;
      startY: number;
      startRect: CropRect;
    }
  | null;

type Props = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  rect: CropRect;
  onRectChange: (next: CropRect) => void;
};

const MIN_W = 220;
const MIN_H = 160;
const EDGE_PADDING = 20;
const MAX_RATIO = 0.9;

function normRect(r: CropRect, maxW: number, maxH: number): CropRect {
  const safeW = Math.max(1, maxW - EDGE_PADDING * 2);
  const safeH = Math.max(1, maxH - EDGE_PADDING * 2);
  const maxCropW = Math.max(MIN_W, safeW * MAX_RATIO);
  const maxCropH = Math.max(MIN_H, safeH * MAX_RATIO);

  const w = clamp(r.w, MIN_W, Math.max(MIN_W, maxCropW));
  const h = clamp(r.h, MIN_H, Math.max(MIN_H, maxCropH));
  const x = clamp(r.x, EDGE_PADDING, Math.max(EDGE_PADDING, maxW - EDGE_PADDING - w));
  const y = clamp(r.y, EDGE_PADDING, Math.max(EDGE_PADDING, maxH - EDGE_PADDING - h));
  return { x, y, w, h };
}

export function CropOverlay({ containerRef, rect, onRectChange }: Props) {
  const [drag, setDrag] = useState<DragMode>(null);
  const rafRef = useRef<number | null>(null);

  const [bounds, setBounds] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const b = el.getBoundingClientRect();
      setBounds({ w: b.width, h: b.height });
    };
    update();

    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [containerRef]);

  // Initialize to a centered rect when we first mount / when container size is known.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) return;
    const init = normRect(
      {
        x: b.width * 0.15,
        y: b.height * 0.15,
        w: b.width * 0.7,
        h: b.height * 0.7
      },
      b.width,
      b.height
    );
    onRectChange(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const el = containerRef.current;
      if (!el) return;
      const b = el.getBoundingClientRect();

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      let next: CropRect = drag.startRect;

      if (drag.type === "move") {
        next = {
          ...next,
          x: drag.startRect.x + dx,
          y: drag.startRect.y + dy
        };
      } else {
        const r = drag.startRect;
        if (drag.corner === "nw") {
          next = { x: r.x + dx, y: r.y + dy, w: r.w - dx, h: r.h - dy };
        } else if (drag.corner === "ne") {
          next = { x: r.x, y: r.y + dy, w: r.w + dx, h: r.h - dy };
        } else if (drag.corner === "sw") {
          next = { x: r.x + dx, y: r.y, w: r.w - dx, h: r.h + dy };
        } else {
          next = { x: r.x, y: r.y, w: r.w + dx, h: r.h + dy };
        }
      }

      const normalized = normRect(next, b.width, b.height);

      // Avoid flooding React with pointermove events.
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => onRectChange(normalized));
    };

    const onUp = () => setDrag(null);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [containerRef, drag, onRectChange]);

  const maskStyle = (side: "top" | "left" | "right" | "bottom") => {
    const r = rect;
    switch (side) {
      case "top":
        return { left: 0, top: 0, width: "100%", height: r.y };
      case "bottom":
        return {
          left: 0,
          top: r.y + r.h,
          width: "100%",
          height: Math.max(0, bounds.h - (r.y + r.h))
        };
      case "left":
        return { left: 0, top: r.y, width: r.x, height: r.h };
      case "right":
        return {
          left: r.x + r.w,
          top: r.y,
          width: Math.max(0, bounds.w - (r.x + r.w)),
          height: r.h
        };
    }
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-[600]">
      {/* Mask (ignored by html2canvas anyway; the export crops pixels) */}
      <div
        className="absolute inset-0"
        data-html2canvas-ignore="true"
        aria-hidden
      >
        {(["top", "left", "right", "bottom"] as const).map((side) => (
          <div
            key={side}
            className="absolute bg-black/55"
            style={maskStyle(side)}
          />
        ))}
      </div>

      {/* Crop box */}
      <div
        className="absolute rounded-2xl ring-2 ring-blue-400/70 shadow-soft"
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        data-html2canvas-ignore="true"
      >
        <div className="absolute inset-0 rounded-2xl bg-white/0" />

        <div
          className="pointer-events-auto absolute inset-x-0 top-0 flex h-10 items-center justify-between rounded-t-2xl bg-slate-950/60 px-3 text-xs font-semibold text-slate-100 backdrop-blur"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag({
              type: "move",
              startX: e.clientX,
              startY: e.clientY,
              startRect: rect
            });
          }}
        >
          <div className="truncate">Crop area</div>
          <div className="text-[11px] text-slate-300">
            {Math.round(rect.w)}×{Math.round(rect.h)}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/20" />

        {/* Grid */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/3 top-0 h-full w-px bg-white/15" />
          <div className="absolute left-2/3 top-0 h-full w-px bg-white/15" />
          <div className="absolute top-1/3 left-0 h-px w-full bg-white/15" />
          <div className="absolute top-2/3 left-0 h-px w-full bg-white/15" />
        </div>

        {/* Corner handles */}
        {(
          [
            ["nw", "left-0 top-0 cursor-nwse-resize"],
            ["ne", "right-0 top-0 cursor-nesw-resize"],
            ["sw", "left-0 bottom-0 cursor-nesw-resize"],
            ["se", "right-0 bottom-0 cursor-nwse-resize"]
          ] as const
        ).map(([corner, cls]) => (
          <button
            key={corner}
            className={[
              "pointer-events-auto absolute -m-2 h-6 w-6 rounded-full bg-slate-50/90 ring-2 ring-slate-950/70 transition hover:scale-105",
              cls
            ].join(" ")}
            style={
              {
                transform: "translate(var(--tx), var(--ty))",
                ["--tx" as any]:
                  corner === "ne" || corner === "se" ? "50%" : "-50%",
                ["--ty" as any]:
                  corner === "sw" || corner === "se" ? "50%" : "-50%"
              } as React.CSSProperties
            }
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag({
                type: "resize",
                corner,
                startX: e.clientX,
                startY: e.clientY,
                startRect: rect
              });
            }}
            aria-label={`Resize ${corner}`}
          />
        ))}
      </div>
    </div>
  );
}

