import type { PinGroup, PhotoPoint } from "../types";

/**
 * Default group presets — each group has a distinct color + marker shape.
 * Users select a group before uploading, and photos inherit these settings.
 */
export const DEFAULT_GROUPS: PinGroup[] = [
    { id: "A", label: "Group A", color: "blue", markerShape: "triangle" },
    { id: "B", label: "Group B", color: "emerald", markerShape: "star" },
    { id: "C", label: "Group C", color: "amber", markerShape: "pin" },
    { id: "D", label: "Group D", color: "rose", markerShape: "triangle" },
    { id: "E", label: "Group E", color: "violet", markerShape: "star" },
    { id: "F", label: "Group F", color: "slate", markerShape: "pin" },
];

/**
 * Get the group preset by id. Falls back to the first group.
 */
export function getGroup(groupId: string): PinGroup {
    return DEFAULT_GROUPS.find((g) => g.id === groupId) ?? DEFAULT_GROUPS[0];
}

/**
 * Generate the next label for a group based on existing points.
 * e.g. if group "A" already has 3 points → returns "A4".
 */
export function nextGroupLabel(groupId: string, existingPoints: PhotoPoint[]): string {
    const count = existingPoints.filter((p) => p.group === groupId).length;
    return `${groupId}${count + 1}`;
}
