import { atom } from "nanostores";

import { persistStringRecord, storedStringRecord } from "@hermes/lib/storage";

const KEY = "hermes.desktop.interfaceAppearance";

export type InterfaceFont = "default" | "system" | "inter" | "mono";
export type ButtonStyle = "default" | "flat" | "outlined";

interface InterfaceAppearance {
    font: InterfaceFont;
    buttonStyle: ButtonStyle;
    monochromeIcons: boolean;
    showTooltips: boolean;
}

function readAppearance(): InterfaceAppearance {
    const { font, buttonStyle, monochromeIcons, showTooltips } = storedStringRecord(KEY);

    return {
        font: font === "system" || font === "inter" || font === "mono" ? font : "default",
        buttonStyle: buttonStyle === "flat" || buttonStyle === "outlined" ? buttonStyle : "default",
        monochromeIcons: monochromeIcons === "true",
        showTooltips: showTooltips !== "false",
    };
}

export const $interfaceAppearance = atom(readAppearance());

export function setInterfaceAppearance(update: Partial<InterfaceAppearance>) {
    const next = { ...$interfaceAppearance.get(), ...update };
    persistStringRecord(KEY, {
        font: next.font,
        buttonStyle: next.buttonStyle,
        monochromeIcons: String(next.monochromeIcons),
        showTooltips: String(next.showTooltips),
    });
    $interfaceAppearance.set(next);
}

export function bindInterfacePreferences(target: Document): () => void {
    if (!target?.documentElement) return () => {};
    const titles = new Map<HTMLElement, string>();
    const style = target.createElement("style");
    style.textContent = `
    :root[data-kron-monochrome-icons="true"] :is([data-kronos-app-icon], .kt-view-icon, [data-kronos-chat-tabs] img) { filter: grayscale(1); }
    :root[data-kron-show-tooltips="false"] :is([role="tooltip"], [data-slot="tooltip-content"]) { display: none !important; }
  `;
    target.head.append(style);
    const hideTitles = () => {
        if ($interfaceAppearance.get().showTooltips) return;
        for (const [element, title] of titles) {
            if (element.isConnected) continue;
            if (!element.hasAttribute("title")) element.setAttribute("title", title);
            titles.delete(element);
        }
        for (const element of target.querySelectorAll<HTMLElement>("[title]")) {
            titles.set(element, element.getAttribute("title") ?? "");
            element.removeAttribute("title");
        }
    };
    const observer = new MutationObserver(hideTitles);
    observer.observe(target.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["title"],
    });
    const unsubscribe = $interfaceAppearance.subscribe(({ monochromeIcons, showTooltips }) => {
        target.documentElement.dataset.kronMonochromeIcons = String(monochromeIcons);
        target.documentElement.dataset.kronShowTooltips = String(showTooltips);
        if (!showTooltips) {
            hideTitles();
            return;
        }
        for (const [element, title] of titles) if (!element.hasAttribute("title")) element.setAttribute("title", title);
        titles.clear();
    });
    return () => {
        unsubscribe();
        observer.disconnect();
        for (const [element, title] of titles) if (!element.hasAttribute("title")) element.setAttribute("title", title);
        style.remove();
        delete target.documentElement.dataset.kronMonochromeIcons;
        delete target.documentElement.dataset.kronShowTooltips;
    };
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
    $interfaceAppearance.subscribe(({ font, buttonStyle }) => {
        document.documentElement.dataset.kronInterfaceFont = font;
        document.documentElement.dataset.kronButtonStyle = buttonStyle;
    });

    window.addEventListener("storage", (event) => {
        if (event.key === KEY || event.key === null) $interfaceAppearance.set(readAppearance());
    });
}
