import type { PointColor } from "../types";

export const POINT_COLORS: Record<
  PointColor,
  { name: string; hex: string; ring: string }
> = {
  blue: { name: "Blue", hex: "#3B82F6", ring: "ring-blue-400/40" },
  emerald: { name: "Emerald", hex: "#10B981", ring: "ring-emerald-400/40" },
  amber: { name: "Amber", hex: "#F59E0B", ring: "ring-amber-400/40" },
  rose: { name: "Rose", hex: "#F43F5E", ring: "ring-rose-400/40" },
  violet: { name: "Violet", hex: "#8B5CF6", ring: "ring-violet-400/40" },
  slate: { name: "Slate", hex: "#94A3B8", ring: "ring-slate-300/30" }
};

