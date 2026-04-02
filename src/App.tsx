import { useCallback, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { Sidebar } from "./components/Sidebar";
import { MapView } from "./components/MapView";
import { CropOverlay } from "./components/CropOverlay";
import type { CropRect, LabelPlacement, PhotoPoint } from "./types";
import { extractGpsFromJpeg } from "./lib/exif";
import { exportCroppedJpg } from "./lib/exportCrop";
import { saveCropData, loadCropData } from "./lib/cropData";
import { getGroup, nextGroupLabel } from "./lib/groups";

function uid() {
  return (crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).toString();
}

function defaultLabelPlacement(): LabelPlacement {
  return "aboveRight";
}

function revokeThumbnail(point: Pick<PhotoPoint, "thumbnailUrl">) {
  URL.revokeObjectURL(point.thumbnailUrl);
}

export default function App() {
  const [points, setPoints] = useState<PhotoPoint[]>([]);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState("A");
  const [cropMode, setCropMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [cropRect, setCropRect] = useState<CropRect>({ x: 80, y: 80, w: 640, h: 420 });

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);

  const sortedPoints = useMemo(() => points, [points]);

  const onFiles = useCallback(async (files: File[]) => {
    setBusy(true);
    setStatus(`Reading EXIF from ${files.length} file${files.length === 1 ? "" : "s"}…`);
    try {
      const group = getGroup(activeGroupId);
      const additions: PhotoPoint[] = [];
      for (const file of files) {
        const gps = await extractGpsFromJpeg(file);
        if (!gps) {
          console.warn("[EXIF] No GPS tags found for", file.name);
          continue;
        }

        console.log("[EXIF] extracted", file.name, gps);

        // Build the current list (existing + already-queued additions) for label counting
        const allSoFar = [...points, ...additions];
        additions.push({
          id: uid(),
          name: nextGroupLabel(activeGroupId, allSoFar),
          color: group.color,
          lat: gps.lat,
          lng: gps.lng,
          fileName: file.name,
          thumbnailUrl: URL.createObjectURL(file),
          markerShape: group.markerShape,
          labelPlacement: defaultLabelPlacement(),
          group: activeGroupId,
        });
      }

      if (!additions.length) {
        setStatus("No geotagged photos found (missing GPS EXIF).");
        return;
      }

      setPoints((prev) => [...prev, ...additions]);
      setSelectedPointId((prev) => prev ?? additions[0]?.id ?? null);
      setStatus(`Imported ${additions.length} photo${additions.length === 1 ? "" : "s"} into Group ${activeGroupId}.`);
    } finally {
      setBusy(false);
      setTimeout(() => setStatus(null), 2500);
    }
  }, [points, activeGroupId]);

  const onUpdatePoint = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<PhotoPoint, "name" | "color" | "markerShape" | "labelPlacement">
      >
    ) => {
      setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    []
  );

  const onRemovePoint = useCallback((id: string) => {
    setPoints((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) revokeThumbnail(target);
      return prev.filter((p) => p.id !== id);
    });
    setSelectedPointId((prev) => (prev === id ? null : prev));
  }, []);

  /** Reorder points within a group. newOrder is an array of point IDs in the desired sequence. */
  const onReorderGroup = useCallback((groupId: string, newOrder: string[]) => {
    setPoints((prev) => {
      // Split into group members and others, preserving other order
      const others = prev.filter((p) => p.group !== groupId);
      const groupMembers = prev.filter((p) => p.group === groupId);

      // Reorder group members by the newOrder ID list
      const ordered = newOrder
        .map((id) => groupMembers.find((p) => p.id === id))
        .filter(Boolean) as typeof groupMembers;

      // Auto-rename: A1, A2, A3...
      const renamed = ordered.map((p, i) => ({ ...p, name: `${groupId}${i + 1}` }));

      // Reconstruct full list: find where the group members appeared and splice them back
      const result: typeof prev = [];
      let groupInserted = false;
      for (const p of prev) {
        if (p.group === groupId) {
          if (!groupInserted) {
            result.push(...renamed);
            groupInserted = true;
          }
        } else {
          result.push(p);
        }
      }
      if (!groupInserted) result.push(...renamed);
      return result;
    });
  }, []);

  const onClearAll = useCallback(() => {
    setPoints((prev) => {
      prev.forEach(revokeThumbnail);
      return [];
    });
    setSelectedPointId(null);
  }, []);

  const onEnterCrop = useCallback(() => setCropMode(true), []);
  const onExitCrop = useCallback(() => setCropMode(false), []);

  const onSaveCropData = useCallback(async () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const center = map.getCenter();
    await saveCropData({
      rect: cropRect,
      mapView: { lat: center.lat, lng: center.lng, zoom: map.getZoom() }
    });
    setStatus("Saved crop-specs.csv");
    setTimeout(() => setStatus(null), 2500);
  }, [cropRect]);

  const onUploadCropData = useCallback(async (file: File) => {
    try {
      const specs = await loadCropData(file);
      setCropRect(specs.rect);
      const map = mapInstanceRef.current;
      if (map) {
        map.setView([specs.mapView.lat, specs.mapView.lng], specs.mapView.zoom, { animate: false });
        requestAnimationFrame(() => {
          map.invalidateSize();
          map.setZoom(map.getZoom(), { animate: false });
        });
      }
      setStatus("Loaded crop data from file.");
    } catch (e: any) {
      console.error(e);
      setStatus(e?.message ?? "Failed to load crop data.");
    } finally {
      setTimeout(() => setStatus(null), 2500);
    }
  }, []);

  const onDownload = useCallback(async () => {
    const el = mapContainerRef.current;
    if (!el) return;
    setBusy(true);
    setStatus("Rendering high-res export…");
    try {
      await exportCroppedJpg(el, cropRect, {
        filename: "map-export.jpg",
        scale: 2,
        quality: 0.92
      });
      setStatus("Downloaded map-export.jpg");
      setCropMode(false);
    } catch (e) {
      console.error(e);
      setStatus("Export failed (tile CORS can block some basemaps).");
    } finally {
      setBusy(false);
      setTimeout(() => setStatus(null), 3000);
    }
  }, [cropRect]);

  return (
    <div className="h-dvh w-dvw overflow-hidden bg-slate-950 text-slate-100">
      <div className="grid h-full grid-cols-[420px_1fr]">
        <Sidebar
          points={sortedPoints}
          selectedPointId={selectedPointId}
          activeGroupId={activeGroupId}
          cropMode={cropMode}
          busy={busy}
          onFiles={onFiles}
          onSelectPoint={setSelectedPointId}
          onSetActiveGroup={setActiveGroupId}
          onUpdatePoint={onUpdatePoint}
          onRemovePoint={onRemovePoint}
          onReorderGroup={onReorderGroup}
          onClearAll={onClearAll}
          onEnterCrop={onEnterCrop}
          onExitCrop={onExitCrop}
          onDownload={onDownload}
          onSaveCropData={onSaveCropData}
          onUploadCropData={onUploadCropData}
        />

        <div className="relative h-full">
          <MapView
            points={sortedPoints}
            selectedPointId={selectedPointId}
            cropMode={cropMode}
            onSelectPoint={setSelectedPointId}
            mapContainerRef={mapContainerRef}
            mapInstanceRef={mapInstanceRef}
          />

          {cropMode && (
            <CropOverlay
              containerRef={mapContainerRef}
              rect={cropRect}
              onRectChange={setCropRect}
            />
          )}

          {status && (
            <div className="pointer-events-none absolute left-4 top-4 z-[700] rounded-xl border border-slate-800/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-200 shadow-soft backdrop-blur">
              {status}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


