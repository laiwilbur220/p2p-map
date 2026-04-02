import L from "leaflet";
import { POINT_COLORS } from "../lib/colors";
import type { PhotoPoint } from "../types";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#039;";
      default:
        return c;
    }
  });
}

export function makePointIcon(
  point: Pick<
    PhotoPoint,
    "name" | "color" | "markerShape" | "labelPlacement"
  >
) {
  const { hex } = POINT_COLORS[point.color];
  const label = escapeHtml(point.name);

  const markerShape = point.markerShape ?? "triangle";
  const labelPlacement = point.labelPlacement ?? "right";

  const svg = (() => {
    if (markerShape === "star") {
      return `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 10px 18px rgba(0,0,0,0.55));">
          <path d="M12 2.7l2.88 6.1 6.7.58-5.07 4.4 1.52 6.54L12 17.1 5.97 20.32l1.52-6.54L2.42 9.38l6.7-.58L12 2.7z" fill="${hex}" fill-opacity="0.98" />
          <path d="M12 2.7l2.88 6.1 6.7.58-5.07 4.4 1.52 6.54L12 17.1 5.97 20.32l1.52-6.54L2.42 9.38l6.7-.58L12 2.7z" stroke="rgba(2,6,23,0.7)" stroke-width="1.1" />
          <path d="M12 2.7l2.88 6.1 6.7.58-5.07 4.4 1.52 6.54L12 17.1 5.97 20.32l1.52-6.54L2.42 9.38l6.7-.58L12 2.7z" stroke="rgba(255,255,255,0.22)" stroke-width="0.85" />
        </svg>
      `;
    }

    if (markerShape === "pin") {
      return `
        <svg width="22" height="28" viewBox="0 0 48 56" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 12px 20px rgba(0,0,0,0.55));">
          <path d="M24 55C24 55 40 39.5 40 24C40 12.9543 32.8366 4 24 4C15.1634 4 8 12.9543 8 24C8 39.5 24 55 24 55Z" fill="${hex}" fill-opacity="0.95"/>
          <path d="M24 55C24 55 40 39.5 40 24C40 12.9543 32.8366 4 24 4C15.1634 4 8 12.9543 8 24C8 39.5 24 55 24 55Z" stroke="rgba(2,6,23,0.65)" stroke-width="1.6"/>
          <circle cx="24" cy="22" r="8.5" fill="rgba(2,6,23,0.55)" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>
        </svg>
      `;
    }

    // triangle default
    return `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 10px 18px rgba(0,0,0,0.55));">
        <path d="M12 3L22 21H2L12 3Z" fill="${hex}" fill-opacity="0.98" />
        <path d="M12 3L22 21H2L12 3Z" stroke="rgba(2,6,23,0.7)" stroke-width="1.25" />
        <path d="M12 3L22 21H2L12 3Z" stroke="rgba(255,255,255,0.22)" stroke-width="0.9" />
      </svg>
    `;
  })();

  const labelStyle = (() => {
    // offsets are relative to icon box (top-left of divIcon)
    // icon tip is at bottom-center of iconAnchor; we keep label in safe visible area.
    if (labelPlacement === "aboveRight") return "left: 18px; top: -26px;";
    if (labelPlacement === "above") return "left: -2px; top: -30px;";
    return "left: 30px; top: -2px;";
  })();

  const html = `
    <div class="p2p-marker" style="position:relative; width:200px; height:70px;">
      <div style="position:absolute; left:0; top:0;">
        ${svg}
      </div>
      <div style="
        position:absolute;
        ${labelStyle}
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
        font-weight: 900;
        font-size: 22px;
        letter-spacing: 0.6px;
        line-height: 1;
        color: ${hex};
        text-shadow:
          0 2px 0 rgba(2,6,23,0.85),
          0 6px 18px rgba(0,0,0,0.65);
        user-select: none;
        white-space: nowrap;
      ">${label}</div>
    </div>
  `;

  const iconSize: [number, number] = [200, 70];
  const iconAnchor: [number, number] =
    markerShape === "pin" ? [11, 28] : [11, 22];

  return L.divIcon({
    className: "p2p-marker-root",
    html,
    iconSize,
    iconAnchor
  });
}

