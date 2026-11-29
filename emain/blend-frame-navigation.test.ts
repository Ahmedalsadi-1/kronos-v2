import { expect, it } from "vitest";
import { isBlendEditorFrameNavigation as allows } from "./blend-frame-navigation";
const parent = {
    url: "http://localhost:9124/blend-editor/index.html?surface=canvas",
    name: "kronos-blend-editor",
    parentUrl: "http://localhost:9124/index.html",
    parentName: "",
    topUrl: "http://localhost:9124/index.html",
    parentIsTop: true,
};
it("allows only the bundled scene editor and its engine", () => {
    expect(allows(parent)).toBe(true);
    expect(allows({ ...parent, name: "kronos-blend-inspector" })).toBe(true);
    const child = {
        ...parent,
        url: "http://localhost:9124/blend-editor/native.html",
        name: "",
        parentUrl: parent.url,
        parentName: parent.name,
        parentIsTop: false,
    };
    expect(allows(child)).toBe(true);
    for (const input of [
        { ...parent, name: "untrusted" },
        { ...parent, url: "https://localhost:9124/blend-editor/index.html" },
        { ...parent, url: "http://localhost:9124/blend-editor/other.html" },
        { ...child, parentName: "untrusted" },
        { ...child, parentUrl: "http://localhost:9124/elsewhere.html" },
        { ...child, url: "https://kimi.com" },
    ])
        expect(allows(input)).toBe(false);
});
it("keeps packaged file access within the two bundled pages", () => {
    const topUrl = "file:///app/dist/frontend/index.html";
    expect(allows({ ...parent, topUrl, url: "file:///app/dist/frontend/blend-editor/index.html" })).toBe(true);
    expect(allows({ ...parent, topUrl, url: "file:///etc/passwd" })).toBe(false);
});
