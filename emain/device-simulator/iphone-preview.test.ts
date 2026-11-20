import { afterEach, expect, it, vi } from "vitest";
import { ensureIPhonePreview, readIPhonePreview } from "./iphone-preview";

const Target = vi.hoisted(() => ({
    id: "2E94D601-8CDE-4069-9482-A40744CA8A3A",
    kind: "ios-simulator",
    name: "iPhone 17 Pro",
    status: "booted",
}));
vi.mock("electron", () => ({ app: { once: vi.fn(), removeListener: vi.fn() } }));
vi.mock("../computer-targets-runtime", () => ({ getComputerTargetsRuntime: () => ({ list: async () => [Target] }) }));
afterEach(() => vi.unstubAllGlobals());

it("rejects invalid requested device IDs before reading or starting a helper", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(ensureIPhonePreview("not-a-device")).rejects.toThrow("Invalid iPhone simulator ID");
    expect(fetch).not.toHaveBeenCalled();
});

it("reads the current serve-sim API instead of requiring device metadata in HTML", async () => {
    const fetch = vi.fn(async (_url: string) => Response.json({ device: Target.id }));
    vi.stubGlobal("fetch", fetch);
    expect(await readIPhonePreview()).toEqual(Target);
    expect(fetch.mock.calls[0][0]).toBe("http://localhost:3200/api");
});

it("finds a running iPhone when the preview's default device has stopped", async () => {
    vi.stubGlobal(
        "fetch",
        vi
            .fn()
            .mockResolvedValueOnce(Response.json(null))
            .mockResolvedValueOnce(
                Response.json({
                    devices: [
                        { device: "other", name: "iPhone 16e", state: "Shutdown", helper: null },
                        { device: Target.id, name: Target.name, state: "Booted", helper: { port: 3100 } },
                    ],
                })
            )
    );
    expect(await readIPhonePreview()).toEqual(Target);
});

it("pins an explicit device and does not silently choose another simulator", async () => {
    const fetch = vi.fn(async (_url: string) => Response.json(null));
    vi.stubGlobal("fetch", fetch);
    await expect(readIPhonePreview(Target.id)).rejects.toThrow("Start an iPhone simulator");
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][0]).toBe(`http://localhost:3200/api?device=${Target.id}`);
});

it("retains compatibility with older serve-sim HTML metadata", async () => {
    vi.stubGlobal(
        "fetch",
        vi
            .fn()
            .mockResolvedValueOnce(new Response("", { status: 404 }))
            .mockResolvedValueOnce(new Response(`<script>window.__SIM_PREVIEW__={"device":"${Target.id}"}</script>`))
    );
    expect(await readIPhonePreview()).toEqual(Target);
});
