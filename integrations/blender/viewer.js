// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

let capability = "";
let generation = 0;
const status = document.querySelector("#status");
const sections = document.querySelector("#sections");
async function request(operation, payload = {}) {
    const response = await fetch("/api", {
        method: "POST",
        headers: { Authorization: `Bearer ${capability}`, "Content-Type": "application/json" },
        body: JSON.stringify({ operation, payload }),
    });
    if (!response.ok)
        throw new Error((await response.json().catch(() => ({}))).error || `Connection returned ${response.status}`);
    return response.json();
}
const keys = {
    Enter: "RET",
    Escape: "ESC",
    Space: "SPACE",
    Tab: "TAB",
    Backspace: "BACK_SPACE",
    Delete: "DEL",
    ArrowLeft: "LEFT_ARROW",
    ArrowRight: "RIGHT_ARROW",
    ArrowUp: "UP_ARROW",
    ArrowDown: "DOWN_ARROW",
    Period: "PERIOD",
    Minus: "MINUS",
};
function key(code) {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code))
        return ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"][Number(code.slice(5))];
    if (/^Numpad\d$/.test(code)) return `NUMPAD_${code.slice(6)}`;
    return keys[code];
}
async function refresh() {
    const current = ++generation;
    try {
        const state = await request("state");
        status.textContent = `Blender ${state.version} · ${state.windows.length} native window(s) · ${state.editors.length} editor categories · one shared project`;
        sections.replaceChildren();
        for (const window of state.windows) {
            const sorted = [...window.areas].sort(
                (a, b) => Number(b.type === "VIEW_3D") - Number(a.type === "VIEW_3D")
            );
            for (const area of sorted) {
                const article = document.createElement("article");
                const heading = document.createElement("h2");
                heading.textContent = `${area.uiType} · ${window.workspace} / ${window.scene}`;
                const surface = document.createElement("section");
                surface.tabIndex = 0;
                surface.setAttribute("role", "application");
                surface.setAttribute("aria-label", `Blender ${area.uiType}`);
                const image = document.createElement("img");
                image.alt = `Actual Blender ${area.uiType} pixels`;
                image.draggable = false;
                surface.append(image);
                article.append(heading, surface);
                sections.append(article);
                let point = { x: 0.5, y: 0.5 };
                let queue = Promise.resolve();
                let moving = 0;
                const held = new Set();
                const send = (event) => {
                    const payload = { windowId: window.id, areaId: area.id, ...point, ...event };
                    queue = queue
                        .catch(() => {})
                        .then(() => request("input", payload))
                        .catch((error) => {
                            status.textContent = error.message;
                        });
                };
                const update = (event) => {
                    const rect = image.getBoundingClientRect();
                    point = {
                        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
                        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
                    };
                    return { shift: event.shiftKey, ctrl: event.ctrlKey, alt: event.altKey, oskey: event.metaKey };
                };
                surface.addEventListener("contextmenu", (e) => e.preventDefault());
                surface.addEventListener("pointerdown", (e) => {
                    if (e.button > 2) return;
                    e.preventDefault();
                    surface.focus({ preventScroll: true });
                    surface.setPointerCapture(e.pointerId);
                    const flags = update(e);
                    send({ type: "MOUSEMOVE", value: "NOTHING", ...flags });
                    held.add(e.button);
                    send({ type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][e.button], value: "PRESS", ...flags });
                });
                surface.addEventListener("pointermove", (e) => {
                    if (performance.now() - moving < 50) return;
                    moving = performance.now();
                    send({ type: "MOUSEMOVE", value: "NOTHING", ...update(e) });
                });
                surface.addEventListener("pointerup", (e) => {
                    if (!held.delete(e.button)) return;
                    send({
                        type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][e.button],
                        value: "RELEASE",
                        ...update(e),
                    });
                    surface.releasePointerCapture(e.pointerId);
                });
                surface.addEventListener("blur", () => {
                    for (const button of held)
                        send({ type: ["LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"][button], value: "RELEASE" });
                    held.clear();
                });
                surface.addEventListener(
                    "wheel",
                    (e) => {
                        e.preventDefault();
                        send({ type: e.deltaY < 0 ? "WHEELUPMOUSE" : "WHEELDOWNMOUSE", value: "PRESS", ...update(e) });
                    },
                    { passive: false }
                );
                for (const name of ["keydown", "keyup"])
                    surface.addEventListener(name, (e) => {
                        const type = key(e.code);
                        if (!type || e.isComposing) return;
                        e.preventDefault();
                        send({
                            type,
                            value: name === "keydown" ? "PRESS" : "RELEASE",
                            unicode: name === "keydown" && e.key.length === 1 && !e.metaKey && !e.ctrlKey ? e.key : "",
                            shift: e.shiftKey,
                            ctrl: e.ctrlKey,
                            alt: e.altKey,
                            oskey: e.metaKey,
                        });
                    });
                const capture = async () => {
                    if (current !== generation || !article.isConnected) return;
                    try {
                        if (!document.hidden) {
                            const frame = await request("frame", { windowId: window.id, areaId: area.id });
                            image.src = frame.dataUrl;
                        }
                    } catch (error) {
                        heading.textContent = `${area.uiType}: ${error.message}`;
                    }
                    if (current === generation) setTimeout(capture, 700);
                };
                void capture();
            }
        }
    } catch (error) {
        status.textContent = error.message;
    }
}
document.querySelector("#connect").addEventListener("submit", (event) => {
    event.preventDefault();
    capability = document.querySelector("#token").value;
    document.querySelector("#connect").hidden = true;
    document.querySelector("#refresh").hidden = false;
    void refresh();
});
document.querySelector("#refresh").addEventListener("click", () => void refresh());
