// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { Button } from "@/app/element/button";
import { IconButton, ToggleIconButton } from "@/element/iconbutton";
import { MagnifyIcon } from "@/element/magnify";
import { MenuButton } from "@/element/menubutton";
import * as util from "@/util/util";
import clsx from "clsx";
import * as React from "react";
import { resolveBlockView } from "./retired-chat-view";

export const colorRegex = /^((#[0-9a-f]{6,8})|([a-z]+))$/;
export const NumActiveConnColors = 8;

const ViewIconMap: Record<string, string> = {
    "plugin:kronterm.openhuman-workflow/canvas": "diagram-project",
    "plugin:kronterm.tapflow/devices": "mobile-screen",
    workflowcanvas: "diagram-project",
    bots: "robot",
    workbench: "layer-group",
    aifilediff: "file-lines",
    appstream: "desktop",
    computers: "desktop",
    "linux-vms": "desktop",
    review: "code-compare",
    cpuplot: "chart-line",
    videostudio: "film",
    audiostudio: "headphones",
    documentstudio: "file-lines",
    datastudio: "table",
    blenderproject: "cube",
    medialibrary: "folder-open",
    imagestudio: "image",
    rendercomparison: "images",
    gamestudio: "gamepad",
    "floating-island": "gamepad",
    personal: "list-check",
    help: "circle-question",
    hermes: "robot",
    installedapps: "desktop",
    kronoscanvas: "diagram-project",
    kronsettings: "sliders",
    launcher: "shapes",
    preview: "file",
    sandbox: "desktop",
    sysinfo: "chart-line",
    term: "terminal",
    tips: "lightbulb",
    tsunami: "cube",
    vdom: "bolt",
    waveai: "sparkles",
    waveconfig: "gear",
    web: "globe",
};

export function blockViewToIcon(view: string): string {
    return ViewIconMap[resolveBlockView(view)] ?? "square";
}

export function resolveBlockIcon(view: string, meta?: Record<string, any>): string {
    const metaIcon = meta?.["frame:icon"] ?? meta?.icon;
    return typeof metaIcon === "string" && !util.isBlank(metaIcon) ? metaIcon : blockViewToIcon(view);
}

export function blockViewToName(view: string): string {
    view = resolveBlockView(view);
    if (util.isBlank(view)) {
        return "(No View)";
    }
    if (view == "plugin:kronterm.tapflow/devices") return "Tapflow Mobile Labs";
    if (view == "plugin:kronterm.openhuman-workflow/canvas" || view == "workflowcanvas") return "Workflow Canvas";
    if (view == "bots") return "Bots";
    if (view == "workbench") return "Workspace apps";
    if (view == "videostudio") return "Video Studio";
    if (view == "audiostudio") return "Audio Studio";
    if (view == "documentstudio") return "Document Studio";
    if (view == "datastudio") return "Data Studio";
    if (view == "blenderproject") return "Blender Project";
    if (view == "medialibrary") return "Files";
    if (view == "imagestudio") return "Image Studio";
    if (view == "rendercomparison") return "KronRender Variants";
    if (view == "gamestudio") return "Game Studio";
    if (view == "floating-island") return "Floating Island";
    if (view == "personal") return "Tasks & Focus";
    if (view == "term") {
        return "Terminal";
    }
    if (view == "preview") {
        return "Preview";
    }
    if (view == "web") {
        return "Web";
    }
    if (view == "waveai") {
        return "KronOS Agent";
    }
    if (view == "help") {
        return "Help";
    }
    if (view == "hermes") {
        return "KronOS Agent";
    }
    if (view == "tips") {
        return "Tips";
    }
    if (view == "installedapps") {
        return "Installed Apps";
    }
    if (view == "review") {
        return "Review";
    }
    if (view == "sandbox") return "Computer";
    if (view == "linux-vms") {
        return "Devices";
    }
    if (view == "computers") {
        return "Computers & Devices";
    }
    if (view == "kronsettings") {
        return "Settings";
    }
    if (view == "kronoscanvas") {
        return "Canvas";
    }
    if (view == "os") {
        return "OS Mode";
    }
    return view;
}

export function processTitleString(titleString: string): React.ReactNode[] {
    if (titleString == null) {
        return null;
    }
    const tagRegex = /<(\/)?([a-z]+)(?::([#a-z0-9@-]+))?>/g;
    let lastIdx = 0;
    let match;
    const partsStack = [[]];
    while ((match = tagRegex.exec(titleString)) != null) {
        const lastPart = partsStack[partsStack.length - 1];
        const before = titleString.substring(lastIdx, match.index);
        lastPart.push(before);
        lastIdx = match.index + match[0].length;
        const [_, isClosing, tagName, tagParam] = match;
        if (tagName == "icon" && !isClosing) {
            if (tagParam == null) {
                continue;
            }
            const iconClass = util.makeIconClass(tagParam, false);
            if (iconClass == null) {
                continue;
            }
            lastPart.push(<i key={match.index} className={iconClass} />);
            continue;
        }
        if (tagName == "c" || tagName == "color") {
            if (isClosing) {
                if (partsStack.length <= 1) {
                    continue;
                }
                partsStack.pop();
                continue;
            }
            if (tagParam == null) {
                continue;
            }
            if (!tagParam.match(colorRegex)) {
                continue;
            }
            const children = [];
            const rtag = React.createElement("span", { key: match.index, style: { color: tagParam } }, children);
            lastPart.push(rtag);
            partsStack.push(children);
            continue;
        }
        if (tagName == "i" || tagName == "b") {
            if (isClosing) {
                if (partsStack.length <= 1) {
                    continue;
                }
                partsStack.pop();
                continue;
            }
            const children = [];
            const rtag = React.createElement(tagName, { key: match.index }, children);
            lastPart.push(rtag);
            partsStack.push(children);
            continue;
        }
    }
    partsStack[partsStack.length - 1].push(titleString.substring(lastIdx));
    return partsStack[0];
}

export function getBlockHeaderIcon(blockIcon: string, overrideIconColor?: string): React.ReactNode {
    let blockIconElem: React.ReactNode = null;
    if (util.isBlank(blockIcon)) {
        blockIcon = "square";
    }
    let iconColor = overrideIconColor;
    if (iconColor && !iconColor.match(colorRegex)) {
        iconColor = null;
    }
    let iconStyle = null;
    if (!util.isBlank(iconColor)) {
        iconStyle = { color: iconColor };
    }
    const iconClass = util.makeIconClass(blockIcon, true);
    if (iconClass != null) {
        blockIconElem = <i key="icon" style={iconStyle} className={clsx(`block-frame-icon`, iconClass)} />;
    }
    return blockIconElem;
}

export function getViewIconElem(
    viewIconUnion: string | IconButtonDecl,
    overrideIconColor?: string
): React.ReactElement {
    if (viewIconUnion == null || typeof viewIconUnion === "string") {
        const viewIcon = viewIconUnion as string;
        return <div className="block-frame-view-icon">{getBlockHeaderIcon(viewIcon, overrideIconColor)}</div>;
    } else {
        return <IconButton decl={viewIconUnion} className="block-frame-view-icon" />;
    }
}

export const Input = React.memo(
    ({ decl, className, preview }: { decl: HeaderInput; className: string; preview: boolean }) => {
        const { value, ref, isDisabled, onChange, onKeyDown, onFocus, onBlur } = decl;
        return (
            <div className="input-wrapper">
                <input
                    ref={
                        !preview
                            ? ref
                            : undefined /* don't wire up the input field if the preview block is being rendered */
                    }
                    disabled={isDisabled}
                    className={className}
                    value={value}
                    onChange={(e) => onChange(e)}
                    onKeyDown={(e) => onKeyDown(e)}
                    onFocus={(e) => onFocus(e)}
                    onBlur={(e) => onBlur(e)}
                    onDragStart={(e) => e.preventDefault()}
                />
            </div>
        );
    }
);

export const OptMagnifyButton = React.memo(
    ({ magnified, toggleMagnify, disabled }: { magnified: boolean; toggleMagnify: () => void; disabled: boolean }) => {
        const magnifyDecl: IconButtonDecl = {
            elemtype: "iconbutton",
            icon: <MagnifyIcon enabled={magnified} />,
            title: magnified ? "Minimize" : "Magnify",
            click: toggleMagnify,
            disabled,
        };
        return <IconButton key="magnify" decl={magnifyDecl} className="block-frame-magnify" />;
    }
);

export const HeaderTextElem = React.memo(({ elem, preview }: { elem: HeaderElem; preview: boolean }) => {
    if (elem.elemtype == "iconbutton") {
        return <IconButton decl={elem} className={clsx("block-frame-header-iconbutton", elem.className)} />;
    } else if (elem.elemtype == "toggleiconbutton") {
        return <ToggleIconButton decl={elem} className={clsx("block-frame-header-iconbutton", elem.className)} />;
    } else if (elem.elemtype == "input") {
        return <Input decl={elem} className={clsx("block-frame-input", elem.className)} preview={preview} />;
    } else if (elem.elemtype == "text") {
        return (
            <div className={clsx("block-frame-text ellipsis", elem.className, { "flex-nogrow": elem.noGrow })}>
                <span ref={preview ? null : elem.ref} onClick={(e) => elem?.onClick(e)}>
                    &lrm;{elem.text}
                </span>
            </div>
        );
    } else if (elem.elemtype == "textbutton") {
        return (
            <Button className={elem.className} onClick={(e) => elem.onClick(e)} title={elem.title}>
                {elem.text}
            </Button>
        );
    } else if (elem.elemtype == "div") {
        return (
            <div
                className={clsx("block-frame-div", elem.className)}
                onMouseOver={elem.onMouseOver}
                onMouseOut={elem.onMouseOut}
            >
                {elem.children.map((child, childIdx) => (
                    <HeaderTextElem elem={child} key={childIdx} preview={preview} />
                ))}
            </div>
        );
    } else if (elem.elemtype == "menubutton") {
        return <MenuButton className="block-frame-menubutton" {...(elem as MenuButtonProps)} />;
    }
    return null;
});

export function renderHeaderElements(headerTextUnion: HeaderElem[], preview: boolean): React.ReactElement[] {
    const headerTextElems: React.ReactElement[] = [];
    for (let idx = 0; idx < headerTextUnion.length; idx++) {
        const elem = headerTextUnion[idx];
        const renderedElement = <HeaderTextElem elem={elem} key={idx} preview={preview} />;
        if (renderedElement) {
            headerTextElems.push(renderedElement);
        }
    }
    return headerTextElems;
}

export function computeConnColorNum(connStatus: ConnStatus): number {
    const connColorNum = (connStatus?.activeconnnum ?? 1) % NumActiveConnColors;
    if (connColorNum == 0) {
        return NumActiveConnColors;
    }
    return connColorNum;
}
