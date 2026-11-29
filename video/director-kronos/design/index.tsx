// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, Still, cancelRender, continueRender, delayRender, registerRoot, staticFile } from "remotion";

type Look = "a" | "b";
type DesignProps = { look: Look; scene: number };
type Source = {
    file: string;
    width: number;
    height: number;
    crop: { x: number; y: number; width: number; height: number };
    title: string;
    heading: string;
    body: string;
    note: string;
};

const Sources: Source[] = [
    {
        file: "workspace-capture.png",
        width: 1868,
        height: 1239,
        crop: { x: 60, y: 90, width: 1750, height: 984.375 },
        title: "Workspace",
        heading: "Your work,\nwithin reach.",
        body: "Conversations, projects and tools share a place to work.",
        note: "Existing development capture · workspace navigation",
    },
    {
        file: "browser-capture.png",
        width: 1756,
        height: 1127,
        crop: { x: 55, y: 50, width: 1690, height: 950.625 },
        title: "Context",
        heading: "Keep context\nin view.",
        body: "A browser and a computer surface, side by side.",
        note: "Existing development capture · configured computer and browser",
    },
    {
        file: "blend-capture.jpg",
        width: 1899,
        height: 1271,
        crop: { x: 16, y: 60, width: 1870, height: 1051.875 },
        title: "Create",
        heading: "Room to\ncreate.",
        body: "A native Blender scene, inside the workspace.",
        note: "Existing development capture · Blend integration · setup required",
    },
];

const asset = (file: string) => staticFile(`director-kronos-design/${file}`);

function useInter() {
    const [handle] = useState(() => delayRender("Loading local Inter font"));
    useEffect(() => {
        const font = new FontFace("KronOS Design Inter", `url(${asset("inter-variable.woff2")})`, {
            weight: "100 900",
        });
        font.load().then((loaded) => {
            document.fonts.add(loaded);
            continueRender(handle);
        }).catch(cancelRender);
    }, [handle]);
}

const Mark = ({ dark }: { dark: boolean }) => (
    <Img
        src={asset("kronos-logo.svg")}
        style={{ width: 49, height: 49, filter: dark ? "invert(1)" : undefined }}
    />
);

function Capture({ source, width, dark }: { source: Source; width: number; dark: boolean }) {
    const scale = width / source.crop.width;
    return (
        <div
            style={{
                position: "relative",
                width,
                height: (width * 9) / 16,
                borderRadius: dark ? 17 : 10,
                overflow: "hidden",
                background: "#1c1c1e",
                border: `1px solid ${dark ? "#ffffff2e" : "#29231e38"}`,
                boxShadow: dark ? "0 40px 110px #00000090" : "0 22px 48px #44332028, 0 3px 6px #44332018",
            }}
        >
            <Img
                src={asset(source.file)}
                style={{
                    position: "absolute",
                    width: source.width * scale,
                    height: source.height * scale,
                    maxWidth: "none",
                    left: -source.crop.x * scale,
                    top: -source.crop.y * scale,
                }}
            />
        </div>
    );
}

export function KronOSDesignStill({ look, scene }: DesignProps) {
    useInter();
    const source = Sources[scene];
    const dark = look === "a";
    const ink = dark ? "#f6f2eb" : "#24211e";
    const secondary = dark ? "#b6b1ac" : "#726b62";
    const accent = dark ? "#d8bf9e" : "#806248";
    return (
        <AbsoluteFill
            style={{
                background: dark ? "#17171a" : "#f1eee8",
                color: ink,
                fontFamily: "KronOS Design Inter",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    position: "absolute",
                    left: 88,
                    right: 88,
                    top: 43,
                    height: 54,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 17 }}>
                    <Mark dark={dark} />
                    <span style={{ fontSize: 28, fontWeight: 620, letterSpacing: -1 }}>KronOS</span>
                </div>
                <span style={{ color: secondary, fontSize: 17, letterSpacing: 1.8 }}>
                    DESIGN STUDY {look.toUpperCase()} / {String(scene + 1).padStart(2, "0")}
                </span>
            </div>

            {dark ? (
                <>
                    <div style={{ position: "absolute", left: 90, top: 239, width: 465 }}>
                        <div style={{ fontSize: 19, letterSpacing: 2, color: accent, marginBottom: 35 }}>
                            {String(scene + 1).padStart(2, "0")} — {source.title.toUpperCase()}
                        </div>
                        <div style={{ fontSize: 79, fontWeight: 570, lineHeight: 1.03, letterSpacing: -4.5, whiteSpace: "pre-line" }}>
                            {source.heading}
                        </div>
                        <div style={{ fontSize: 26, lineHeight: 1.45, color: secondary, marginTop: 38, width: 390 }}>
                            {source.body}
                        </div>
                    </div>
                    <div style={{ position: "absolute", left: 600, top: 218 }}>
                        <Capture source={source} width={1230} dark />
                    </div>
                    <div style={{ position: "absolute", left: 602, top: 945, fontSize: 20, color: secondary }}>
                        {source.note}
                    </div>
                    <div style={{ position: "absolute", left: 90, bottom: 59, color: secondary, fontSize: 18 }}>
                        Follow the project.
                    </div>
                </>
            ) : (
                <>
                    <div style={{ position: "absolute", left: 104, top: 153, right: 104, display: "flex", alignItems: "flex-start", gap: 74 }}>
                        <div style={{ width: 260, paddingTop: 16 }}>
                            <div style={{ color: accent, fontSize: 20, letterSpacing: 2 }}>
                                {String(scene + 1).padStart(2, "0")} / {source.title.toUpperCase()}
                            </div>
                            <div style={{ color: secondary, fontSize: 22, lineHeight: 1.45, marginTop: 29 }}>
                                {source.body}
                            </div>
                        </div>
                        <div style={{ fontSize: 83, fontWeight: 560, lineHeight: 1.04, letterSpacing: -4.8, whiteSpace: "pre-line" }}>
                            {source.heading.replace("\n", " ")}
                        </div>
                    </div>
                    <div style={{ position: "absolute", left: 442, top: 304 }}>
                        <Capture source={source} width={1220} dark={false} />
                    </div>
                    <div style={{ position: "absolute", left: 104, top: 378, width: 250 }}>
                        <div style={{ width: 72, height: 1, background: "#a69a8d", marginBottom: 22 }} />
                        <div style={{ color: secondary, fontSize: 18, lineHeight: 1.6 }}>
                            {source.note}
                        </div>
                    </div>
                </>
            )}
            <div style={{ position: "absolute", left: 90, right: 90, bottom: 20, display: "flex", justifyContent: "space-between", color: secondary, fontSize: 14, letterSpacing: 1.1 }}>
                <span>UNAPPROVED VISUAL DIRECTION · EXISTING SOURCE CAPTURES</span>
                <span>PRIVATE-BETA DEVELOPMENT</span>
            </div>
        </AbsoluteFill>
    );
}

export function KronOSDesignRoot() {
    return (
        <>
            {(["a", "b"] as Look[]).flatMap((look) => Sources.map((_source, scene) => (
                <Still
                    key={`${look}-${scene}`}
                    id={`Look${look.toUpperCase()}Scene${String(scene + 1).padStart(2, "0")}`}
                    component={KronOSDesignStill}
                    width={1920}
                    height={1080}
                    defaultProps={{ look, scene }}
                />
            )))}
        </>
    );
}

registerRoot(KronOSDesignRoot);
