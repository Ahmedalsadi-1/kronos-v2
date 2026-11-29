// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { $interfaceAppearance, bindInterfacePreferences, setInterfaceAppearance } from "./interface-appearance";

afterEach(() => {
    setInterfaceAppearance({ monochromeIcons: false, showTooltips: true });
});

it("persists interface preferences while preserving font and button style", () => {
    const previous = $interfaceAppearance.get();
    setInterfaceAppearance({ monochromeIcons: true, showTooltips: false });
    expect($interfaceAppearance.get()).toEqual({ ...previous, monochromeIcons: true, showTooltips: false });
    const stored = JSON.parse(localStorage.getItem("hermes.desktop.interfaceAppearance"));
    expect(stored.monochromeIcons).toBe("true");
    expect(stored.showTooltips).toBe("false");
});

it("updates embedded documents, suppresses new native titles, and restores hints without losing accessible names", async () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<button title="Helpful hint" aria-label="Accessible action">Action</button>';
    const button = doc.querySelector("button");
    const stop = bindInterfacePreferences(doc);
    try {
        setInterfaceAppearance({ monochromeIcons: true, showTooltips: false });
        expect(doc.documentElement.dataset.kronMonochromeIcons).toBe("true");
        expect(button.hasAttribute("title")).toBe(false);
        expect(button.getAttribute("aria-label")).toBe("Accessible action");
        button.title = "Updated hint";
        await Promise.resolve();
        expect(button.hasAttribute("title")).toBe(false);
        setInterfaceAppearance({ showTooltips: true });
        expect(button.title).toBe("Updated hint");
    } finally {
        stop();
    }
    expect(doc.documentElement.hasAttribute("data-kron-monochrome-icons")).toBe(false);
});

it("restores the latest settings after a cross-window storage event", () => {
    localStorage.setItem(
        "hermes.desktop.interfaceAppearance",
        JSON.stringify({ font: "mono", buttonStyle: "flat", monochromeIcons: "true", showTooltips: "false" })
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "hermes.desktop.interfaceAppearance" }));
    expect($interfaceAppearance.get()).toMatchObject({
        font: "mono",
        buttonStyle: "flat",
        monochromeIcons: true,
        showTooltips: false,
    });
});
