import type { HostProfile, Surface } from "../types";

export interface DesktopWorkspace {
    tabid: string;
    presentation: string;
    viewport?: { x: number; y: number; width: number; height: number };
    blocks: Array<{
        id: string;
        title: string;
        view: string;
        visible: boolean;
        bounds?: { x: number; y: number; width: number; height: number };
        worldbounds?: { x: number; y: number; width: number; height: number };
    }>;
}

export function desktopSurfaces(host: HostProfile, workspace: DesktopWorkspace): Surface[] {
    return workspace.blocks.map((block) => ({
        id: `${host.id}:desktop:${block.id}`,
        desktopBlockId: block.id,
        worldBounds: block.worldbounds,
        hostId: host.id,
        hostLabel: host.label,
        hostColor: host.color,
        kind:
            block.view === "web"
                ? "browser"
                : block.view === "term"
                  ? "terminal"
                  : block.view === "preview"
                    ? "preview"
                    : "app",
        title: block.title,
        subtitle: `${block.view} · ${host.label}`,
        status: "live",
        attention: "none",
        updatedAt: Date.now(),
        capabilities: ["focus", "input", "screenshot"],
    }));
}

export async function workspacePreviews(
    workspace: DesktopWorkspace,
    frame: string,
    host: HostProfile
): Promise<Record<string, string>> {
    const viewport = workspace.viewport;
    if (!viewport || viewport.width <= 0 || viewport.height <= 0 || !frame.startsWith("data:image/")) return {};
    const image = new Image();
    image.src = frame;
    await image.decode();
    const scale = image.naturalWidth / viewport.width;
    const previews: Record<string, string> = {};
    for (const block of workspace.blocks) {
        const bounds = block.bounds;
        if (!block.visible || !bounds || bounds.width <= 0 || bounds.height <= 0) continue;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.min(600, Math.round(bounds.width)));
        canvas.height = Math.max(1, Math.round((canvas.width * bounds.height) / bounds.width));
        canvas
            .getContext("2d")
            ?.drawImage(
                image,
                (bounds.x - viewport.x) * scale,
                (bounds.y - viewport.y) * scale,
                bounds.width * scale,
                bounds.height * scale,
                0,
                0,
                canvas.width,
                canvas.height
            );
        previews[`${host.id}:desktop:${block.id}`] = canvas.toDataURL("image/webp", 0.75);
    }
    return previews;
}
