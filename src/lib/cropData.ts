import type { CropRect, MapViewState } from "../types";
import { downloadFile } from "./download";

export type CropSpecs = {
  rect: CropRect;
  mapView: MapViewState;
};

/**
 * Download the current crop specs (crop rectangle + map view) as a CSV file.
 * Format: header row + one data row with 7 fields.
 * Easy to open and edit in Excel, Google Sheets, or any text editor.
 */
export async function saveCropData(specs: CropSpecs, filename = "crop-specs.csv") {
  const header = "x,y,w,h,map_lat,map_lng,map_zoom";
  const { rect: r, mapView: m } = specs;
  const row = `${r.x},${r.y},${r.w},${r.h},${m.lat},${m.lng},${m.zoom}`;
  const csv = `${header}\n${row}\n`;
  const blob = new Blob([csv], { type: "text/csv" });
  await downloadFile(blob, filename);
}

/**
 * Read a previously saved crop-specs CSV file and return the CropSpecs.
 * Expects header: x,y,w,h,map_lat,map_lng,map_zoom
 * Throws if the file content is invalid.
 */
export async function loadCropData(file: File): Promise<CropSpecs> {
  const text = (await file.text()).trim();
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error("Invalid CSV: expected a header row and at least one data row.");
  }

  // Validate header
  const header = lines[0].toLowerCase().replace(/\s/g, "");
  if (header !== "x,y,w,h,map_lat,map_lng,map_zoom") {
    throw new Error("Invalid CSV header. Expected: x,y,w,h,map_lat,map_lng,map_zoom");
  }

  // Parse data row
  const values = lines[1].split(",").map((v) => Number(v.trim()));
  if (values.length !== 7 || values.some((v) => !Number.isFinite(v))) {
    throw new Error("Invalid CSV data row. Expected 7 numeric values.");
  }

  const [x, y, w, h, lat, lng, zoom] = values;
  return {
    rect: { x, y, w, h },
    mapView: { lat, lng, zoom }
  };
}

