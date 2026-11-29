import { ArrowUpRight, Monitor } from "lucide-react";
import type { Surface } from "../types";
import { selectDockSurface } from "./composer-widget-dock";

export function KronosTaskPreview({
    surfaces,
    onOpen,
    lastUsedId,
    agentSurfaceId,
}: {
    surfaces: Surface[];
    onOpen: (surface: Surface) => void;
    lastUsedId?: string;
    agentSurfaceId?: string;
}) {
    const id = selectDockSurface(surfaces, lastUsedId, agentSurfaceId);
    const surface = surfaces.find((item) => item.id === id);
    if (!surface) return null;
    const status =
        surface.attention === "approval"
            ? "Needs your approval"
            : surface.status === "working"
              ? "Working"
              : surface.status === "failed"
                ? "Could not continue"
                : surface.status === "suspended"
                  ? "Paused"
                  : "Ready to open";
    return (
        <button type="button" className="mobile-task-preview" onClick={() => onOpen(surface)}>
            <span className="mobile-task-heading">
                <Monitor />
                <strong>{surface.title}</strong>
                <ArrowUpRight />
            </span>
            {surface.previewUrl ? (
                <img src={surface.previewUrl} alt="" />
            ) : (
                <span className="mobile-task-empty">
                    <Monitor />
                    <span>{surface.subtitle || "Open live view"}</span>
                </span>
            )}
            <span className={`mobile-task-status status-${surface.status}`}>
                {status}
                <span>Open live view</span>
            </span>
        </button>
    );
}
