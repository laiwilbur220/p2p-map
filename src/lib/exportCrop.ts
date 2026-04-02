import html2canvas from "html2canvas";
import type { CropRect } from "../types";
import { clamp } from "./geo";
import { downloadFile } from "./download";

function canvasCrop(source: HTMLCanvasElement, rect: CropRect) {
  const sx = clamp(Math.round(rect.x), 0, source.width);
  const sy = clamp(Math.round(rect.y), 0, source.height);
  const sw = clamp(Math.round(rect.w), 1, source.width - sx);
  const sh = clamp(Math.round(rect.h), 1, source.height - sy);

  const out = document.createElement("canvas");
  out.width = sw;
  out.height = sh;

  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  return out;
}

export async function exportCroppedJpg(
  containerEl: HTMLElement,
  cropRectPx: CropRect,
  opts?: { filename?: string; scale?: number; quality?: number }
) {
  const scale = opts?.scale ?? Math.min(2, window.devicePixelRatio || 1);
  const quality = opts?.quality ?? 0.92;
  const filename = opts?.filename ?? "map-export.jpg";

  const canvas = await html2canvas(containerEl, {
    backgroundColor: null,
    useCORS: true,
    allowTaint: false,
    scale,
    logging: false
  });

  // html2canvas output is in CSS px * scale
  const scaledRect: CropRect = {
    x: cropRectPx.x * scale,
    y: cropRectPx.y * scale,
    w: cropRectPx.w * scale,
    h: cropRectPx.h * scale
  };

  const cropped = canvasCrop(canvas, scaledRect);

  const blob: Blob | null = await new Promise((resolve) =>
    cropped.toBlob((b) => resolve(b), "image/jpeg", quality)
  );
  if (!blob) throw new Error("Failed to encode JPG");
  await downloadFile(blob, filename);
}


