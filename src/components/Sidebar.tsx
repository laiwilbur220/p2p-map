import { useRef, useMemo, useState } from "react";
import {
  MapPin,
  Download,
  Upload,
  Save,
  Scissors,
  Trash2,
  Pencil,
  ChevronDown,
  Triangle,
  Star,
  Pin,
  GripVertical
} from "lucide-react";
import type { LabelPlacement, MarkerShape, PhotoPoint, PointColor } from "../types";
import { POINT_COLORS } from "../lib/colors";
import { DEFAULT_GROUPS } from "../lib/groups";
import { UploadZone } from "./UploadZone";

type Props = {
  points: PhotoPoint[];
  selectedPointId: string | null;
  activeGroupId: string;
  cropMode: boolean;
  busy: boolean;
  onFiles: (files: File[]) => Promise<void>;
  onSelectPoint: (id: string) => void;
  onSetActiveGroup: (id: string) => void;
  onUpdatePoint: (
    id: string,
    patch: Partial<
      Pick<PhotoPoint, "name" | "color" | "markerShape" | "labelPlacement">
    >
  ) => void;
  onRemovePoint: (id: string) => void;
  onReorderGroup: (groupId: string, newOrder: string[]) => void;
  onClearAll: () => void;
  onEnterCrop: () => void;
  onExitCrop: () => void;
  onDownload: () => void;
  onSaveCropData: () => void;
  onUploadCropData: (file: File) => Promise<void>;
};

const SWATCHES: PointColor[] = ["blue", "emerald", "amber", "rose", "violet", "slate"];
const SHAPES: Array<{ id: MarkerShape; label: string; Icon: any }> = [
  { id: "triangle", label: "Triangle", Icon: Triangle },
  { id: "star", label: "Star", Icon: Star },
  { id: "pin", label: "Pin", Icon: Pin }
];

const PLACEMENTS: Array<{ id: LabelPlacement; label: string }> = [
  { id: "right", label: "Right" },
  { id: "aboveRight", label: "Above-right" },
  { id: "above", label: "Above" }
];

export function Sidebar({
  points,
  selectedPointId,
  activeGroupId,
  cropMode,
  busy,
  onFiles,
  onSelectPoint,
  onSetActiveGroup,
  onUpdatePoint,
  onRemovePoint,
  onReorderGroup,
  onClearAll,
  onEnterCrop,
  onExitCrop,
  onDownload,
  onSaveCropData,
  onUploadCropData
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const cropFileInputRef = useRef<HTMLInputElement | null>(null);

  // Drag-to-reorder state
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Group points by group id, preserving insertion order
  const groupedPoints = useMemo(() => {
    const map = new Map<string, PhotoPoint[]>();
    for (const p of points) {
      const list = map.get(p.group) ?? [];
      list.push(p);
      map.set(p.group, list);
    }
    return map;
  }, [points]);

  // Groups that actually have points (for display)
  const activeGroups = useMemo(() => {
    return DEFAULT_GROUPS.filter((g) => groupedPoints.has(g.id));
  }, [groupedPoints]);

  return (
    <div className="flex h-full min-h-0 flex-col border-r border-slate-800/70 bg-slate-950/50">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-50">P2P Map</div>
            <div className="mt-0.5 text-xs text-slate-400">
              Upload geotagged photos → edit pins → export a cropped map.
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/60 px-2 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-slate-800/70">
            {points.length} pin{points.length === 1 ? "" : "s"}
          </div>
        </div>

        {/* Group selector */}
        {!cropMode && (
          <div className="mt-4">
            <div className="text-[11px] font-semibold text-slate-300">
              Upload Group
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEFAULT_GROUPS.map((g) => {
                const meta = POINT_COLORS[g.color];
                const isActive = g.id === activeGroupId;
                const count = groupedPoints.get(g.id)?.length ?? 0;
                return (
                  <button
                    key={g.id}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ring-1 transition",
                      isActive
                        ? "bg-blue-500/15 text-blue-100 ring-blue-400/40"
                        : "bg-slate-900/60 text-slate-300 ring-slate-800/70 hover:bg-slate-900/80 hover:text-slate-100"
                    ].join(" ")}
                    onClick={() => onSetActiveGroup(g.id)}
                    disabled={busy}
                    title={`${g.label} — ${meta.name}, ${g.markerShape}`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: meta.hex }}
                    />
                    {g.id}
                    {count > 0 && (
                      <span className="text-[10px] text-slate-400">({count})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-4">
          <UploadZone disabled={busy || cropMode} onFiles={onFiles} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {!cropMode ? (
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500/90 px-3 py-2.5 text-xs font-semibold text-white shadow-soft transition hover:bg-blue-500 disabled:opacity-50"
              onClick={onEnterCrop}
              disabled={busy || points.length === 0}
              title={points.length === 0 ? "Import photos first" : "Crop & export map"}
            >
              <Scissors className="h-4 w-4" />
              Export Map
            </button>
          ) : (
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500/90 px-3 py-2.5 text-xs font-semibold text-white shadow-soft transition hover:bg-emerald-500 disabled:opacity-50"
              onClick={onDownload}
              disabled={busy}
              title="Download JPG"
            >
              <Download className="h-4 w-4" />
              Download JPG
            </button>
          )}

          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900/60 px-3 py-2.5 text-xs font-semibold text-slate-100 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80 disabled:opacity-50"
            onClick={cropMode ? onExitCrop : onClearAll}
            disabled={busy || (cropMode ? false : points.length === 0)}
            title={cropMode ? "Exit crop mode" : "Remove all points"}
          >
            <Trash2 className="h-4 w-4" />
            {cropMode ? "Cancel" : "Clear"}
          </button>
        </div>

        {cropMode && (
          <div className="mt-3 space-y-3">
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-xs text-blue-100">
              Drag/resize the crop box on the map, then click <b>Download JPG</b>.
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900/60 px-3 py-2.5 text-xs font-semibold text-slate-100 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80 disabled:opacity-50"
                onClick={onSaveCropData}
                disabled={busy}
                title="Save current crop rectangle + map view as CSV"
              >
                <Save className="h-4 w-4" />
                Save Crop Data
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900/60 px-3 py-2.5 text-xs font-semibold text-slate-100 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80 disabled:opacity-50"
                onClick={() => cropFileInputRef.current?.click()}
                disabled={busy}
                title="Load crop rectangle + map view from a saved CSV file"
              >
                <Upload className="h-4 w-4" />
                Upload Crop Data
              </button>
              <input
                ref={cropFileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  if (file) {
                    onUploadCropData(file);
                    e.currentTarget.value = "";
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="sticky top-0 z-10 -mx-5 border-y border-slate-800/70 bg-slate-950/60 px-5 py-2 backdrop-blur">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <MapPin className="h-4 w-4 text-slate-300" />
            Points
          </div>
        </div>

        {points.length === 0 ? (
          <div className="mt-3 rounded-xl border border-slate-800/70 bg-slate-950/40 p-4 text-xs text-slate-400">
            No pins yet. Upload geotagged JPEGs to populate the map.
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {activeGroups.map((group) => {
              const meta = POINT_COLORS[group.color];
              const groupPoints = groupedPoints.get(group.id) ?? [];
              return (
                <div key={group.id}>
                  {/* Group header */}
                  <div className="mb-2 flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <span className="text-xs font-semibold text-slate-200">
                      {group.label}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {groupPoints.length} pin{groupPoints.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    {groupPoints.map((p) => {
                      const isSelected = p.id === selectedPointId;
                      const isEditing = editingId === p.id;
                      const isDragging = dragId === p.id;
                      const isDropTarget = dragOverId === p.id && dragId !== p.id;
                      return (
                        <div
                          key={p.id}
                          draggable={!cropMode && !busy}
                          onDragStart={(e) => {
                            setDragId(p.id);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", p.id);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            setDragOverId(p.id);
                          }}
                          onDragLeave={() => {
                            setDragOverId((cur) => (cur === p.id ? null : cur));
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const fromId = e.dataTransfer.getData("text/plain");
                            if (fromId && fromId !== p.id) {
                              // Build new order: move fromId before p.id
                              const ids = groupPoints.map((pt) => pt.id);
                              const fromIdx = ids.indexOf(fromId);
                              if (fromIdx >= 0) {
                                ids.splice(fromIdx, 1);
                                const toIdx = ids.indexOf(p.id);
                                ids.splice(toIdx, 0, fromId);
                                onReorderGroup(group.id, ids);
                              }
                            }
                            setDragId(null);
                            setDragOverId(null);
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setDragOverId(null);
                          }}
                          className={[
                            "rounded-xl border bg-slate-950/40 p-3 transition",
                            isSelected
                              ? "border-blue-400/40 ring-2 ring-blue-400/20"
                              : "border-slate-800/70 hover:border-slate-700/80",
                            isDragging ? "opacity-40" : "",
                            isDropTarget ? "border-t-2 border-t-blue-400" : ""
                          ].join(" ")}
                          style={{ cursor: cropMode ? "default" : "grab" }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            {/* Drag grip */}
                            <div className="mt-2 flex-none text-slate-500" title="Drag to reorder">
                              <GripVertical className="h-4 w-4" />
                            </div>

                            <button
                              className="group flex min-w-0 flex-1 items-start gap-3 text-left"
                              onClick={() => onSelectPoint(p.id)}
                              disabled={cropMode}
                              title={cropMode ? "Exit crop mode to navigate pins" : "Fly to pin"}
                            >
                              <img
                                src={p.thumbnailUrl}
                                alt={p.name}
                                className="mt-0.5 h-10 w-10 flex-none rounded-lg object-cover ring-1 ring-white/10"
                                loading="lazy"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-slate-50">
                                  {p.name}
                                </div>
                                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                                  {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
                                </div>
                              </div>
                            </button>

                            <div className="flex flex-none items-center gap-2">
                              <button
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-900/60 px-2.5 py-2 text-[11px] font-semibold text-slate-200 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80 disabled:opacity-50"
                                onClick={() => setEditingId((cur) => (cur === p.id ? null : p.id))}
                                disabled={busy || cropMode}
                                title={isEditing ? "Hide edit controls" : "Edit point"}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                                <ChevronDown
                                  className={[
                                    "ml-0.5 h-3.5 w-3.5 transition",
                                    isEditing ? "rotate-180" : ""
                                  ].join(" ")}
                                />
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="mt-3 grid grid-cols-1 gap-2">
                              <label className="text-[11px] font-semibold text-slate-300">
                                Name
                                <input
                                  className="mt-1 w-full rounded-lg border border-slate-800/70 bg-slate-950/60 px-2.5 py-2 text-xs text-slate-100 outline-none ring-0 transition focus:border-blue-400/50"
                                  value={p.name}
                                  onChange={(e) =>
                                    onUpdatePoint(p.id, { name: e.currentTarget.value })
                                  }
                                  disabled={busy || cropMode}
                                />
                              </label>

                              <div>
                                <div className="text-[11px] font-semibold text-slate-300">
                                  Marker
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {SHAPES.map(({ id, label, Icon }) => {
                                    const active = id === p.markerShape;
                                    return (
                                      <button
                                        key={id}
                                        className={[
                                          "inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-semibold ring-1 transition",
                                          active
                                            ? "bg-blue-500/15 text-blue-100 ring-blue-400/30"
                                            : "bg-slate-900/60 text-slate-200 ring-slate-800/70 hover:bg-slate-900/80"
                                        ].join(" ")}
                                        onClick={() => onUpdatePoint(p.id, { markerShape: id })}
                                        disabled={busy || cropMode}
                                        title={label}
                                      >
                                        <Icon className="h-4 w-4" />
                                        {label}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="mt-3 text-[11px] font-semibold text-slate-300">
                                  Label placement
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {PLACEMENTS.map(({ id, label }) => {
                                    const active = id === p.labelPlacement;
                                    return (
                                      <button
                                        key={id}
                                        className={[
                                          "rounded-lg px-2.5 py-2 text-[11px] font-semibold ring-1 transition",
                                          active
                                            ? "bg-blue-500/15 text-blue-100 ring-blue-400/30"
                                            : "bg-slate-900/60 text-slate-200 ring-slate-800/70 hover:bg-slate-900/80"
                                        ].join(" ")}
                                        onClick={() =>
                                          onUpdatePoint(p.id, { labelPlacement: id })
                                        }
                                        disabled={busy || cropMode}
                                      >
                                        {label}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="text-[11px] font-semibold text-slate-300">
                                  Color
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {SWATCHES.map((c) => {
                                    const colorMeta = POINT_COLORS[c];
                                    const active = c === p.color;
                                    return (
                                      <button
                                        key={c}
                                        className={[
                                          "h-7 w-7 rounded-lg ring-1 ring-white/10 transition",
                                          active
                                            ? "outline outline-2 outline-blue-400/60"
                                            : "hover:scale-[1.03]"
                                        ].join(" ")}
                                        style={{ background: colorMeta.hex }}
                                        onClick={() => onUpdatePoint(p.id, { color: c })}
                                        disabled={busy || cropMode}
                                        title={colorMeta.name}
                                      />
                                    );
                                  })}

                                  <button
                                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-slate-900/60 px-2.5 py-2 text-[11px] font-semibold text-slate-200 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80 disabled:opacity-50"
                                    onClick={() => onRemovePoint(p.id)}
                                    disabled={busy || cropMode}
                                    title="Remove point"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Remove
                                  </button>
                                </div>

                                <div className="mt-2 truncate text-[11px] text-slate-500">
                                  Source: {p.fileName}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
