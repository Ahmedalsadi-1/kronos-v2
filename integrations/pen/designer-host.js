// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
(() => {
    window.createKronosPenDesigner = (scene, document, emit, commands) => {
        const view = document.defaultView;
        const settings = new Map();
        const ratios = ["Auto", "1:1", "4:3", "3:4", "16:9", "9:16"];
        let active = false;
        let disposed = false;
        let scheduled;
        let pending = false;
        const transfers = new Map();
        const chunkSize = 128000;
        const discardTransfer = (id) => {
            const entry = transfers.get(id);
            if (entry) view.clearTimeout(entry.timer);
            transfers.delete(id);
        };
        const transfer = (id, kind) => {
            const entry = transfers.get(id);
            if (!entry || entry.kind !== kind) throw new Error("This canvas image transfer has expired.");
            return entry;
        };
        const createTransfer = (id, kind, data = "") => {
            if (transfers.size >= 4) throw new Error("Wait for the current canvas image transfers to finish.");
            const entry = { kind, data, next: 0, timer: view.setTimeout(() => discardTransfer(id), 60000) };
            transfers.set(id, entry);
            return entry;
        };
        const hasLiveWidget = (node) =>
            node.properties.resolved.metadata?.type === "kronos-live-widget" ||
            (node.children ?? []).some(hasLiveWidget);
        const nodes = (ids) => {
            const selected = [...scene.selectionManager.selectedNodes];
            if (
                ids != null &&
                (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some((id) => typeof id !== "string"))
            )
                throw new Error("Select between 1 and 100 canvas objects.");
            const result = ids ? ids.map((id) => scene.scenegraph.getNodeByPath(id)) : selected;
            if (!result.length || result.length > 100 || result.some((node) => !node || node.destroyed))
                throw new Error("The selected canvas objects are no longer available.");
            if (result.some(hasLiveWidget))
                throw new Error("Select design objects rather than live app windows to render a composition.");
            const all = new Set(result);
            return result.filter((node) => {
                for (let parent = node.parent; parent; parent = parent.parent) if (all.has(parent)) return false;
                return true;
            });
        };
        const exportSelection = async ({ nodeIds, transfer: chunked = false } = {}) => {
            const selected = nodes(nodeIds);
            if (!view.__kronosPenExport) throw new Error("Restage the canvas runtime to enable composition export.");
            scene.scenegraph.updateLayout();
            const bounds = selected.map((node) => node.getWorldBounds());
            const x = Math.min(...bounds.map((b) => b.x));
            const y = Math.min(...bounds.map((b) => b.y));
            const width = Math.max(...bounds.map((b) => b.x + b.width)) - x;
            const height = Math.max(...bounds.map((b) => b.y + b.height)) - y;
            if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0)
                throw new Error("This selection has no visible area.");
            const image = await view.__kronosPenExport(scene, selected);
            const blob = new view.Blob([image.data.slice()], { type: "image/png" });
            if (blob.size > 20_000_000) throw new Error("The composition exceeds the 20 MB image limit.");
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new view.FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error("Could not read the composition image."));
                reader.readAsDataURL(blob);
            });
            const result = {
                dataUrl,
                nodeIds: selected.map((node) => node.id),
                bounds: { x, y, width, height },
                width: image.width,
                height: image.height,
            };
            if (!chunked) return result;
            const id = view.crypto.randomUUID();
            createTransfer(id, "export", dataUrl);
            const { dataUrl: _bytes, ...metadata } = result;
            return { ...metadata, transferId: id, chunkCount: Math.ceil(dataUrl.length / chunkSize) };
        };
        const slots = () =>
            [...document.querySelectorAll("[data-kronos-pen-composer-controls]")].filter(
                (slot) => slot.getClientRects().length && slot.kronosControls?.insert && slot.kronosControls?.addFiles
            );
        const current = (slot) => {
            const id = slot.dataset.kronosPenComposerControls;
            if (!settings.has(id)) settings.set(id, { aspectRatio: "Auto", generationQuantity: 1 });
            return settings.get(id);
        };
        const toolbar = document.createElement("div");
        toolbar.dataset.kronosDesignerSelection = "";
        toolbar.setAttribute("role", "toolbar");
        toolbar.setAttribute("aria-label", "Canvas selection actions");
        toolbar.hidden = true;
        toolbar.addEventListener("pointerdown", (event) => event.stopPropagation());
        const status = document.createElement("span");
        status.setAttribute("role", "status");
        status.dataset.kronosDesignerStatus = "";
        const paths = {
            group: "M2 2h5v5H2z M9 9h5v5H9z M9 2h5v5H9 M2 9h5v5H2",
            chat: "M3 2h10v9H7l-4 3z",
            generate: "M2 2h12v12H2z M3 11l4-4 3 3 2-2 2 3 M10 5h.01",
            edit: "M3 10l7-7 3 3-7 7-4 1z M9 4l3 3",
            workflow: "M2 2h4v4H2z M10 10h4v4h-4z M4 6v6h6",
        };
        const button = (label, path, action) => {
            const button = document.createElement("button");
            button.type = "button";
            button.title = label;
            button.setAttribute("aria-label", label);
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            svg.setAttribute("viewBox", "0 0 16 16");
            svg.setAttribute("aria-hidden", "true");
            const shape = document.createElementNS(svg.namespaceURI, "path");
            shape.setAttribute("d", path);
            svg.append(shape);
            button.append(svg);
            button.addEventListener("click", () => void action());
            return button;
        };
        const stage = async (action) => {
            if (pending) return;
            pending = true;
            status.textContent = "Preparing canvas references…";
            try {
                const snapshot = await exportSelection();
                let slot = slots()[0];
                if (!slot) {
                    view.dispatchEvent(new view.CustomEvent("kronos:canvas-chat"));
                    await new Promise((resolve) =>
                        view.requestAnimationFrame(() => view.requestAnimationFrame(resolve))
                    );
                    slot = slots()[0];
                }
                if (!slot) throw new Error("Open your existing canvas chat to attach this selection.");
                const file = new view.File(
                    [await (await view.fetch(snapshot.dataUrl)).blob()],
                    "canvas-composition.png",
                    { type: "image/png" }
                );
                await slot.kronosControls.addFiles([file]);
                if (!slot.isConnected) throw new Error("The chat closed while attaching the composition.");
                const state = current(slot);
                Object.assign(state, { nodeIds: snapshot.nodeIds, action });
                slot.kronosControls.insert(
                    action === "edit"
                        ? "Edit the selected composition using these references through KronRender. "
                        : action === "generate"
                          ? "Generate assets from this selection through KronRender. Follow the drawn direction. "
                          : "Use this canvas composition as a reference. "
                );
                status.textContent = "Composition attached to your current chat.";
                refresh();
                if (action === "workflow") emit({ type: "render-library-open", library: "workflows" });
            } catch (error) {
                status.textContent = error.message;
            } finally {
                pending = false;
            }
        };
        const group = button("Group objects", paths.group, () => {
            try {
                const ungroup = [...scene.selectionManager.selectedNodes].every((node) => node.type === "group");
                commands.run({ id: ungroup ? "ungroup" : "group" });
                status.textContent = ungroup ? "Objects ungrouped." : "Objects grouped.";
            } catch (error) {
                status.textContent = error.message;
            }
            refresh();
        });
        const referenceButtons = [
            button("Add to chat", paths.chat, () => stage("reference")),
            button("Generate from selection", paths.generate, () => stage("generate")),
            button("Edit with references", paths.edit, () => stage("edit")),
            button("Use a workflow", paths.workflow, () => stage("workflow")),
        ];
        toolbar.append(
            group,
            ...referenceButtons,
            status
        );
        const menuButtons = [];
        const groups = [
            ["Drawing", ["move-tool", "scale-tool", "frame-tool", "rectangle-tool", "ellipse-tool", "polygon-tool", "pen-tool", "text-tool", "sticky-note-tool", "icon-tool", "script-tool", "import-image"]],
            ["Selection", ["group", "ungroup", "frame-selection", "duplicate", "delete"]],
            ["Alignment", ["align-left", "align-center", "align-right", "align-top", "align-middle", "align-bottom"]],
            ["Arrange", ["add-layout", "remove-layout", "bring-to-front", "bring-forward", "send-backward", "send-to-back", "flip-horizontal", "flip-vertical", "rotate-left", "rotate-right"]],
            ["View", ["zoom-to-selection", "zoom-to-fit", "select-all", "undo", "redo"]],
        ];
        const runCommand = (id) => {
            try { commands.run({ id }); status.textContent = ""; }
            catch (error) { status.textContent = error.message; }
            refresh();
        };
        const createMenu = (label, sections) => {
            const details = document.createElement("details");
            details.dataset.kronosCanvasMenu = "";
            const summary = document.createElement("summary");
            summary.textContent = label;
            summary.setAttribute("aria-label", label);
            const menu = document.createElement("div");
            menu.setAttribute("role", "menu");
            menu.setAttribute("aria-label", label);
            for (const [heading, ids] of sections) {
                const title = document.createElement("div");
                title.textContent = heading;
                title.dataset.kronosCanvasMenuHeading = "";
                menu.append(title);
                for (const id of ids) {
                    const item = document.createElement("button");
                    item.type = "button";
                    item.setAttribute("role", "menuitem");
                    item.tabIndex = -1;
                    item.dataset.command = id;
                    item.addEventListener("click", () => { runCommand(id); details.open = false; summary.focus(); });
                    menuButtons.push(item);
                    menu.append(item);
                }
            }
            details.append(summary, menu);
            details.kronosPosition = () => {
                const rect = summary.getBoundingClientRect();
                const above = Math.max(0, rect.top - 12);
                const below = Math.max(0, view.innerHeight - rect.bottom - 12);
                const upwards = label === "Arrange selection" && above > below;
                details.toggleAttribute("data-open-up", upwards);
                menu.style.maxHeight = `${Math.max(80, Math.min(560, upwards ? above : below))}px`;
            };
            details.addEventListener("pointerdown", (event) => event.stopPropagation());
            details.addEventListener("toggle", () => {
                if (!details.open) return;
                for (const other of document.querySelectorAll("[data-kronos-canvas-menu]"))
                    if (other !== details) other.open = false;
                details.kronosPosition();
            });
            details.addEventListener("keydown", (event) => {
                const items = [...menu.querySelectorAll("button:not(:disabled):not([hidden])")];
                const index = items.indexOf(document.activeElement);
                if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); details.open = false; summary.focus(); return; }
                if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) || !items.length) return;
                event.preventDefault(); event.stopPropagation(); details.open = true;
                const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : index < 0 ? (event.key === "ArrowUp" ? items.length - 1 : 0) : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
                items[next].focus();
            });
            return details;
        };
        const tools = createMenu("Canvas tools", groups);
        tools.dataset.kronosCanvasTools = "";
        const arrange = createMenu("Arrange selection", groups.slice(1, 4));
        toolbar.insertBefore(arrange, referenceButtons[0]);
        const outside = (event) => {
            for (const menu of [tools, arrange]) if (!menu.contains(event.target)) menu.open = false;
        };
        document.addEventListener("pointerdown", outside);
        document.body.append(toolbar);
        const style = document.createElement("style");
        style.textContent = `
            [data-kronos-designer-selection] { position:fixed; z-index:40; display:flex; gap:2px; padding:4px; border:1px solid var(--border); border-radius:8px; background:var(--popover, var(--background)); color:var(--popover-foreground, var(--foreground)); box-shadow:0 4px 12px #0002; }
            [data-kronos-designer-selection][hidden] { display:none; }
            [data-kronos-designer-selection] button[hidden] { display:none; }
            [data-kronos-canvas-menu] { position:relative; font-size:12px; flex:none; }
            [data-kronos-canvas-menu] summary { display:flex; align-items:center; height:32px; padding:0 8px; cursor:pointer; list-style:none; white-space:nowrap; border-radius:5px; }
            [data-kronos-canvas-menu] summary::-webkit-details-marker { display:none; }
            [data-kronos-canvas-menu] > [role="menu"] { position:absolute; top:100%; left:0; z-index:220; display:flex; flex-direction:column; min-width:210px; max-height:min(65vh,560px); overflow:auto; padding:6px; background:var(--popover,var(--background)); color:var(--popover-foreground,var(--foreground)); border:1px solid var(--border); border-radius:8px; box-shadow:0 6px 20px #0003; }
            [data-kronos-designer-selection] [role="menu"] { left:auto; right:0; }
            [data-kronos-canvas-menu][data-open-up] > [role="menu"] { top:auto; bottom:100%; }
            [data-kronos-canvas-menu]:not([open]) > [role="menu"] { display:none; }
            [data-kronos-canvas-menu] [role="menu"] button { display:block; width:100%; height:auto; min-height:28px; padding:5px 10px; text-align:left; border-radius:4px; cursor:pointer; }
            [data-kronos-canvas-menu] [role="menu"] button[hidden] { display:none; }
            [data-kronos-canvas-menu-heading] { padding:8px 10px 4px; font-size:11px; opacity:.7; }
            [data-kronos-canvas-menu] button:hover, [data-kronos-canvas-menu] summary:hover { background:var(--accent); }
            [data-kronos-canvas-menu] button:disabled { opacity:.4; }
            [data-kronos-canvas-menu] :is(button,summary):focus-visible { outline:2px solid var(--ring,currentColor); outline-offset:-2px; }
            :root[data-kronos-full-chat] [data-kronos-canvas-tools] { display:none; }
            [data-kronos-designer-selection] button { width:32px; height:32px; display:grid; place-items:center; border-radius:5px; cursor:pointer; }
            [data-kronos-designer-selection] button:hover { background:var(--accent); }
            [data-kronos-designer-selection] button:focus-visible { outline:2px solid var(--ring, currentColor); outline-offset:1px; }
            [data-kronos-designer-selection] button:disabled { opacity:.4; }
            [data-kronos-designer-selection] svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.4; stroke-linejoin:round; stroke-linecap:round; }
            [data-kronos-designer-status] { position:absolute; top:100%; right:0; margin-top:5px; max-width:280px; font-size:11px; background:var(--popover, var(--background)); color:var(--foreground); border-radius:4px; }
            [data-kronos-designer-ratio] { max-width:62px; cursor:pointer; background:transparent; color:inherit; font-size:11px; }
            [data-kronos-designer-quantity] { display:flex; align-items:center; justify-content:space-between; gap:12px; padding-top:12px; font-size:12px; }
            [data-kronos-designer-quantity] input { width:58px; background:var(--background); color:var(--foreground); border:1px solid var(--border); padding:5px; border-radius:4px; }
        `;
        document.head.append(style);
        const mounted = new Map();
        const refresh = () => {
            scheduled = undefined;
            if (disposed) return;
            const selected = [...scene.selectionManager.selectedNodes];
            const bounds = scene.selectionManager.getWorldspaceBounds();
            const liveSelection = selected.some(hasLiveWidget);
            toolbar.hidden = !bounds || !selected.length;
            for (const item of referenceButtons) item.hidden = liveSelection;
            const catalog = new Map(commands.get().commands.map((item) => [item.id, item]));
            for (const item of menuButtons) {
                const command = catalog.get(item.dataset.command);
                const unsafeForLive = liveSelection && /^(duplicate|flip-|rotate-|bring-|send-)/.test(item.dataset.command);
                const label = command?.label || item.dataset.command.replaceAll("-", " ");
                if (item.textContent !== label) item.textContent = label;
                item.hidden = !command;
                item.disabled = !command?.enabled || unsafeForLive;
            }
            const switcher = document.querySelector(".sidebar-tab-switcher");
            if (switcher && tools.parentElement !== switcher) switcher.append(tools);
            if (!toolbar.hidden) {
                const point = scene.camera.toScreen(bounds.x + bounds.width / 2, bounds.y + bounds.height);
                const rect = scene.containerBounds;
                const ungroup = selected.every((node) => node.type === "group");
                const command = commands.get().commands.find((item) => item.id === (ungroup ? "ungroup" : "group"));
                group.disabled = !command?.enabled;
                group.title = ungroup ? "Ungroup objects" : "Group objects";
                group.setAttribute("aria-label", group.title);
                const width = Math.min(view.innerWidth - 16, toolbar.offsetWidth || 240);
                toolbar.style.left = Math.max(8, Math.min(view.innerWidth - width - 8, rect.x + point.x - width / 2)) + "px";
                toolbar.style.top = Math.max(8, Math.min(view.innerHeight - 58, rect.y + point.y + 12)) + "px";
            }
            for (const menu of [tools, arrange]) if (menu.open) menu.kronosPosition();
            for (const [slot, select] of mounted)
                if (!slot.isConnected) {
                    select.remove();
                    mounted.delete(slot);
                }
            for (const slot of slots()) {
                const state = current(slot);
                let select = mounted.get(slot);
                if (!select) {
                    select = document.createElement("select");
                    select.dataset.kronosDesignerRatio = "";
                    select.setAttribute("aria-label", "Generation aspect ratio");
                    select.title = "Generation aspect ratio";
                    for (const ratio of ratios) select.add(new view.Option(ratio, ratio));
                    select.addEventListener("change", () => {
                        current(slot).aspectRatio = select.value;
                    });
                    slot.prepend(select);
                    mounted.set(slot, select);
                }
                select.value = state.aspectRatio;
                const enabled = active || Boolean(state.action);
                select.hidden = !enabled;
                const tools = slot.querySelector('[aria-label="KronOS Agent chat tools"]');
                if (tools && enabled) {
                    tools.hidden = true;
                    tools.dataset.kronosDesignerHidden = "";
                } else if (tools?.hasAttribute("data-kronos-designer-hidden")) {
                    tools.hidden = slot.dataset.kronosPenAgent === "pi";
                    delete tools.dataset.kronosDesignerHidden;
                }
            }
            for (const dialog of document.querySelectorAll('[role="dialog"]')) {
                if (
                    !/Run settings/.test(dialog.getAttribute("aria-label") || "") ||
                    dialog.querySelector("[data-kronos-designer-quantity]")
                )
                    continue;
                const slot = slots()[0];
                if (!slot || !(active || current(slot).action)) continue;
                const label = document.createElement("label");
                label.dataset.kronosDesignerQuantity = "";
                label.append("Generation quantity");
                const input = document.createElement("input");
                input.type = "number";
                input.min = "1";
                input.max = "30";
                input.step = "1";
                input.setAttribute("aria-label", "Generation quantity");
                input.value = String(current(slot).generationQuantity);
                input.addEventListener("change", () => {
                    const value = Math.max(1, Math.min(30, Number(input.value) || 1));
                    current(slot).generationQuantity = Math.round(value);
                    input.value = String(current(slot).generationQuantity);
                });
                label.append(input);
                dialog.append(label);
            }
        };
        const schedule = () => {
            if (scheduled == null && !disposed) scheduled = view.requestAnimationFrame(refresh);
        };
        const observer = new view.MutationObserver(schedule);
        observer.observe(document.body, { subtree: true, childList: true });
        scene.eventEmitter.on("selectionChange", schedule);
        scene.eventEmitter.on("actionStateChangeDebounced", schedule);
        scene.camera.on("change", schedule);
        view.addEventListener("resize", schedule);
        schedule();
        return {
            exportSelection,
            readChunk({ transferId, index }) {
                const entry = transfer(transferId, "export");
                if (!Number.isInteger(index) || index < 0 || index >= Math.ceil(entry.data.length / chunkSize))
                    throw new Error("Invalid canvas image chunk.");
                return { data: entry.data.slice(index * chunkSize, (index + 1) * chunkSize) };
            },
            writeChunk({ transferId, index, data }) {
                if (
                    typeof transferId !== "string" ||
                    !/^[a-f0-9-]{36}$/.test(transferId) ||
                    !Number.isInteger(index) ||
                    index < 0 ||
                    typeof data !== "string" ||
                    data.length > chunkSize
                )
                    throw new Error("Invalid canvas image chunk.");
                const entry = transfers.has(transferId)
                    ? transfer(transferId, "import")
                    : index === 0
                      ? createTransfer(transferId, "import")
                      : null;
                if (!entry || entry.next !== index || entry.data.length + data.length > 28000000)
                    throw new Error("Canvas image chunks must arrive in order and stay under 20 MB.");
                entry.data += data;
                entry.next++;
                return { success: true };
            },
            discardTransfer({ transferId }) {
                discardTransfer(transferId);
                return { success: true };
            },
            options(id) {
                const state = settings.get(id);
                if (!state || !(active || state.action)) return {};
                const render = { ...state };
                delete state.action;
                delete state.nodeIds;
                schedule();
                return { render };
            },
            setActive(value) {
                active = value;
                schedule();
            },
            async placeImage({ dataUrl, transferId, name = "KronRender output", x, y, width = 512, promptId }) {
                if (transferId) {
                    dataUrl = transfer(transferId, "import").data;
                    discardTransfer(transferId);
                }
                if (
                    typeof dataUrl !== "string" ||
                    dataUrl.length > 28_000_000 ||
                    !/^data:image\/(png|jpeg|webp|gif);base64,/.test(dataUrl) ||
                    /[^A-Za-z0-9+/=]/.test(dataUrl.slice(dataUrl.indexOf(",") + 1))
                )
                    throw new Error("Invalid KronRender image.");
                if (
                    !Number.isFinite(width) ||
                    width < 16 ||
                    width > 4096 ||
                    (x != null && !Number.isFinite(x)) ||
                    (y != null && !Number.isFinite(y))
                )
                    throw new Error("Invalid output placement.");
                const image = new view.Image();
                image.src = dataUrl;
                await image.decode();
                const height = Math.max(1, Math.round((width * image.naturalHeight) / image.naturalWidth));
                const bytes = await (await view.fetch(dataUrl)).arrayBuffer();
                const extension = dataUrl.match(/^data:image\/(\w+);/)[1];
                const imported = await scene.ipc.request("import-files", [
                    {
                        kind: "image",
                        fileName: `kronrender-${view.crypto.randomUUID()}.${extension}`,
                        fileContents: bytes,
                    },
                ]);
                const fileURI = imported?.[0]?.fileURI;
                if (!fileURI) throw new Error("The canvas could not store this KronRender image.");
                const position = scene.scenegraph.findEmptySpaceOnCanvas(undefined, width, height, 80, "right");
                const update = scene.scenegraph.beginUpdate();
                if (!update) throw new Error("The canvas is not ready to place this output.");
                try {
                    const node = scene.scenegraph.deserializePastedNode(
                        (value) => value,
                        (value) => value,
                        update,
                        {
                            type: "frame",
                            name: String(name).slice(0, 160),
                            x: x ?? position.x,
                            y: y ?? position.y,
                            width,
                            height,
                            layout: "none",
                            fill: { type: "image", url: fileURI, mode: "cover" },
                            metadata: { type: "kronos-render-output", promptId },
                        },
                        scene.scenegraph.getViewportNode()
                    );
                    scene.scenegraph.commitBlock(update, { undo: true });
                    return { success: true, nodeId: node.id, width, height };
                } catch (error) {
                    scene.scenegraph.rollbackBlock(update);
                    throw error;
                }
            },
            dispose() {
                disposed = true;
                if (scheduled != null) view.cancelAnimationFrame(scheduled);
                observer.disconnect();
                for (const id of transfers.keys()) discardTransfer(id);
                toolbar.remove();
                tools.remove();
                document.removeEventListener("pointerdown", outside);
                style.remove();
                for (const select of mounted.values()) select.remove();
                for (const tools of document.querySelectorAll("[data-kronos-designer-hidden]")) {
                    tools.hidden = false;
                    delete tools.dataset.kronosDesignerHidden;
                }
                scene.eventEmitter.off("selectionChange", schedule);
                scene.eventEmitter.off("actionStateChangeDebounced", schedule);
                scene.camera.off("change", schedule);
                view.removeEventListener("resize", schedule);
            },
        };
    };
})();
