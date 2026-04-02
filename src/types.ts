export type PointColor =
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "slate";

export type MarkerShape = "triangle" | "star" | "pin";

export type LabelPlacement = "right" | "aboveRight" | "above";

export type PhotoPoint = {
  id: string;
  name: string;
  color: PointColor;
  lat: number;
  lng: number;
  fileName: string;
  thumbnailUrl: string;
  markerShape: MarkerShape;
  labelPlacement: LabelPlacement;
  group: string;
};

export type PinGroup = {
  id: string;
  label: string;
  color: PointColor;
  markerShape: MarkerShape;
};

export type CropRect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type MapViewState = {
  lat: number;
  lng: number;
  zoom: number;
};

