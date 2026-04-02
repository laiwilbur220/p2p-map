import { gpsToDecimal } from "./geo";

type ExifGps = {
  lat: number;
  lng: number;
};

function rationalToNumber(v: unknown): number {
  // exif-js sometimes returns { numerator, denominator }
  if (typeof v === "number") return v;
  if (
    v &&
    typeof v === "object" &&
    "numerator" in v &&
    "denominator" in v &&
    typeof (v as any).numerator === "number" &&
    typeof (v as any).denominator === "number"
  ) {
    return (v as any).numerator / (v as any).denominator;
  }
  return Number(v);
}

function parseDms(dms: unknown): [number, number, number] | null {
  if (!Array.isArray(dms) || dms.length < 3) return null;
  const d = rationalToNumber(dms[0]);
  const m = rationalToNumber(dms[1]);
  const s = rationalToNumber(dms[2]);
  if (![d, m, s].every((n) => Number.isFinite(n))) return null;
  return [d, m, s];
}

export async function extractGpsFromJpeg(file: File): Promise<ExifGps | null> {
  const EXIF = (window as any).EXIF as any | undefined;
  if (!EXIF) {
    console.error(
      "[EXIF] exif-js not loaded. Ensure index.html includes the exif.js script."
    );
    return null;
  }

  // Browser-friendly path: let exif-js read the File via FileReader internally.
  // This is more reliable across cameras/encoders than readFromBinaryFile(ArrayBuffer).
  const data = await new Promise<any>((resolve) => {
    try {
      (EXIF as any).getData(file, () => {
        resolve(file);
      });
    } catch {
      resolve(null);
    }
  });
  if (!data) return null;

  // exif-js stores GPS tags nested: file.exifdata.gps.{GPSLatitude,...}
  const exifData = (file as any).exifdata as any | undefined;
  const gps = exifData?.gps ?? undefined;

  const latDms = parseDms(
    gps?.GPSLatitude ?? (EXIF as any).getTag(data, "GPSLatitude")
  );
  const lngDms = parseDms(
    gps?.GPSLongitude ?? (EXIF as any).getTag(data, "GPSLongitude")
  );
  const latRef = (gps?.GPSLatitudeRef ??
    (EXIF as any).getTag(data, "GPSLatitudeRef")) as string | undefined;
  const lngRef = (gps?.GPSLongitudeRef ??
    (EXIF as any).getTag(data, "GPSLongitudeRef")) as string | undefined;
  if (!latDms || !lngDms) return null;

  const lat = gpsToDecimal(latDms, latRef);
  const lng = gpsToDecimal(lngDms, lngRef);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  return { lat, lng };
}

