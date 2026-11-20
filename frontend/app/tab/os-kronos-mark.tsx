// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import ExpandedArtwork from "@/app/asset/logo-expanded.svg?raw";
import CompactArtwork from "@/app/asset/logo.svg?raw";
import type { MouseEvent } from "react";
import { revealChromeFromClick } from "./os-chrome-reveal";
import "./os-kronos-mark.css";
import markStyles from "./os-kronos-mark.css?inline";

function themedArtwork(source: string, purple: boolean) {
    return `data:image/svg+xml,${encodeURIComponent(
        source.replace(
            /<style>[\s\S]*?<\/style>/,
            `<style>[class$="-art-light"]{display:${purple ? "inline" : "none"}}[class$="-art-dark"]{display:${purple ? "none" : "inline"}}</style>`
        )
    )}`;
}

export const KronosPurpleLogo = themedArtwork(CompactArtwork, true);
export const KronosGraphiteLogo = themedArtwork(CompactArtwork, false);
const ExpandedPurpleLogo = themedArtwork(ExpandedArtwork, true);
const ExpandedGraphiteLogo = themedArtwork(ExpandedArtwork, false);
export const KronosMarkStyles = markStyles;

export function setKronosMarkOrigin(event: MouseEvent<HTMLElement>, purple: boolean) {
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = event.detail ? ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100 : 50;
    const y = event.detail ? ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100 : 50;
    button.style.setProperty("--kronos-mark-x", `${Math.max(0, Math.min(100, x))}%`);
    button.style.setProperty("--kronos-mark-y", `${Math.max(0, Math.min(100, y))}%`);
    revealChromeFromClick(
        button,
        event.detail ? event.clientX : rect.left + rect.width / 2,
        event.detail ? event.clientY : rect.top + rect.height / 2,
        purple
    );
}

export function KronosSidebarMark({ expanded }: { expanded: boolean }) {
    return (
        <span className="os-kronos-mark" data-expanded={expanded} aria-hidden="true">
            <img src={expanded ? ExpandedGraphiteLogo : KronosGraphiteLogo} alt="" draggable={false} />
            <img
                className="os-kronos-mark-purple"
                src={expanded ? ExpandedPurpleLogo : KronosPurpleLogo}
                alt=""
                draggable={false}
            />
        </span>
    );
}
