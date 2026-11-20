import { afterEach, expect, it, vi } from "vitest";

const faces: Array<{ family: string; load: ReturnType<typeof vi.fn> }> = [];

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    faces.length = 0;
});

it("registers and starts each font face once across repeated renderer initialization", async () => {
    const add = vi.fn();
    vi.stubGlobal("document", { fonts: { add } });
    vi.stubGlobal(
        "FontFace",
        class {
            load = vi.fn(async () => this);
            constructor(public family: string) {
                faces.push(this);
            }
        }
    );
    const { loadFonts } = await import("./fontutil");
    for (let attempt = 0; attempt < 10; attempt++) loadFonts();

    expect(faces).toHaveLength(8);
    expect(add).toHaveBeenCalledTimes(8);
    expect(faces.filter(({ family }) => family === "Hack")).toHaveLength(4);
    for (const face of faces) expect(face.load).toHaveBeenCalledOnce();
});
