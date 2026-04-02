import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, Map as LeafletMap } from "leaflet";
import L from "leaflet";
import type { PhotoPoint } from "../types";
import { makePointIcon } from "./MarkerIcon";

type Props = {
  points: PhotoPoint[];
  selectedPointId: string | null;
  cropMode: boolean;
  onSelectPoint: (id: string) => void;
  mapContainerRef: React.Ref<HTMLDivElement>;
  mapInstanceRef: React.MutableRefObject<LeafletMap | null>;
};

/** Exposes the Leaflet map instance to a parent-provided ref and ensures tiles render. */
function MapRef({ mapRef }: { mapRef: React.MutableRefObject<LeafletMap | null> }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;

    // Leaflet may initialize before the container has its final size (CSS grid),
    // causing black/missing tiles. Invalidate after a frame so tiles re-render.
    const frame = requestAnimationFrame(() => map.invalidateSize());

    // Also watch for container resize changes.
    const container = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mapRef.current = null;
    };
  }, [map, mapRef]);
  return null;
}

function FitAndFlyController({
  points,
  selectedPointId
}: Pick<Props, "points" | "selectedPointId">) {
  const map = useMap();

  const coordinateKey = useMemo(
    () => points.map((p) => `${p.id}:${p.lat.toFixed(7)},${p.lng.toFixed(7)}`).join("|"),
    [points]
  );

  const bounds = useMemo(() => {
    if (!points.length) return null;
    const latLngs = points.map((p) => L.latLng(p.lat, p.lng));
    return L.latLngBounds(latLngs);
  }, [coordinateKey]);

  useEffect(() => {
    if (!bounds) {
      // No points — reset to world view.
      map.setView([20, 0], 2, { animate: false });
      // Force a full tile recalculation.
      requestAnimationFrame(() => {
        map.invalidateSize();
        map.setZoom(map.getZoom(), { animate: false });
      });
      return;
    }
    map.fitBounds(bounds as LatLngBoundsExpression, { padding: [40, 40], animate: false });
    // Force Leaflet to fully recalculate tile positions by nudging the zoom.
    requestAnimationFrame(() => {
      map.invalidateSize();
      map.setZoom(map.getZoom(), { animate: false });
    });
  }, [bounds, coordinateKey, map]);

  useEffect(() => {
    if (!selectedPointId) return;
    const p = points.find((x) => x.id === selectedPointId);
    if (!p) return;
    map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 18), {
      duration: 0.8
    });
    // After the fly animation, force a tile recalculation.
    const timer = setTimeout(() => {
      map.invalidateSize();
      map.setZoom(map.getZoom(), { animate: false });
    }, 900);
    return () => clearTimeout(timer);
  }, [map, points, selectedPointId]);

  return null;
}

export function MapView({
  points,
  selectedPointId,
  cropMode,
  onSelectPoint,
  mapContainerRef,
  mapInstanceRef
}: Props) {
  const worldBounds: LatLngBoundsExpression = [
    [-85, -180],
    [85, 180]
  ];

  return (
    <div ref={mapContainerRef} className="relative h-full w-full">
      <MapContainer
        className="h-full w-full"
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        maxZoom={19}
        zoomControl
        preferCanvas={false}
        maxBounds={worldBounds}
        maxBoundsViscosity={1}
        dragging={!cropMode}
        scrollWheelZoom={!cropMode}
        doubleClickZoom={!cropMode}
        boxZoom={!cropMode}
        keyboard={!cropMode}
      >
        <TileLayer
          // Esri World Imagery (satellite)
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution='Tiles &copy; Esri'
          crossOrigin="anonymous"
          noWrap
        />

        <FitAndFlyController points={points} selectedPointId={selectedPointId} />
        <MapRef mapRef={mapInstanceRef} />

        {points.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat, p.lng]}
            icon={makePointIcon(p)}
            eventHandlers={{
              click: () => onSelectPoint(p.id)
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}

