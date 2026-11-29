// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import React, { useEffect, useState } from "react";
import {
    AbsoluteFill, Audio, Composition, Img, OffthreadVideo, Sequence, cancelRender,
    continueRender, delayRender, registerRoot, staticFile, useCurrentFrame,
} from "remotion";
import { clamp, pushResidual, shutterTs, spring, swipeInX, swipeOutScale, swipeOutX } from "./motion";

type Shot = {
    start: number; end: number; file: string; width: number; height: number;
    crop: [number, number, number, number]; video?: boolean; offset?: number;
    lead: string; detail: string; eyebrow?: string; final?: boolean;
};

const Shots: Shot[] = [
    { start: 0, end: 180, file: "workspace.png", width: 1868, height: 1239, crop: [60, 90, 1750, 984.375], lead: "One workspace.", detail: "For your tools. And your agent.", eyebrow: "KronOS" },
    { start: 180, end: 420, file: "canvas.mp4", width: 3456, height: 2160, crop: [450, 270, 2600, 1462.5], video: true, offset: 60, lead: "Make room.", detail: "Arrange live tools around the work." },
    { start: 420, end: 630, file: "terminal.mp4", width: 1920, height: 1200, crop: [330, 290, 890, 500.625], video: true, offset: 21, lead: "Keep working.", detail: "Terminal and project context, close at hand." },
    { start: 630, end: 780, file: "request.png", width: 1756, height: 1127, crop: [470, 100, 900, 506.25], lead: "Start with a request.", detail: "An actual request to find a restaurant in New York." },
    { start: 780, end: 951, file: "browser-task.mp4", width: 1732, height: 1042, crop: [28, 54, 1670, 939.375], video: true, lead: "Watch the work.", detail: "Recorded browser activity in KronOS." },
    { start: 951, end: 1140, file: "result.png", width: 1756, height: 1127, crop: [530, 156, 1120, 630], lead: "See the result.", detail: "A restaurant found in the browser." },
    { start: 1140, end: 1350, file: "blend.jpg", width: 1899, height: 1271, crop: [16, 60, 1870, 1051.875], lead: "Keep creating.", detail: "Blend · Development integration · Setup required" },
    { start: 1350, end: 1560, file: "designer-reference.png", width: 1740, height: 1120, crop: [16, 60, 1700, 956.25], lead: "Give ideas space.", detail: "Designer · Development integration · Setup required" },
    { start: 1560, end: 1800, file: "canvas.mp4", width: 3456, height: 2160, crop: [420, 210, 2650, 1490.625], video: true, offset: 210, lead: "Your work, together.", detail: "KronOS · Private beta", final: true },
];

function useInter() {
    const [handle] = useState(() => delayRender("Load local Inter"));
    useEffect(() => {
        const font = new FontFace("KronOS Film Inter", `url(${staticFile("inter.woff2")})`, { weight: "100 900" });
        font.load().then((loaded) => { document.fonts.add(loaded); continueRender(handle); }).catch(cancelRender);
    }, [handle]);
}

function ShotPicture({ shot, frame, index }: { shot: Shot; frame: number; index: number }) {
    const length = shot.end - shot.start;
    const camera = pushResidual(frame, -12, length, 0.6, 10);
    const zoom = 1.045 + camera * (shot.file === "request.png" ? 0.055 : 0.095);
    const x = index > 0 && frame < 35 ? swipeInX(frame, 0) : swipeOutX(frame, length);
    const seamScale = index > 0 && frame < 35 ? 1 + (2 * Math.abs(x)) / 1920 : swipeOutScale(frame, length);
    const [cx, cy, cw] = shot.crop;
    const scale = 1920 / cw;
    const enter = spring(frame, 4, 14, 1);
    const leave = clamp((length - frame) / 13);
    const titleOpacity = enter * leave;
    const isFinalLockup = shot.final && frame > 92;
    const close = shot.final ? spring(frame, 92, 8, 1) : 0;
    return (
        <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${seamScale})`, overflow: "hidden", background: "#17171a" }}>
            <AbsoluteFill style={{ transform: `scale(${zoom}) translateX(${-camera * 14}px)`, transformOrigin: "50% 44%" }}>
                {shot.video ? (
                    <OffthreadVideo muted src={staticFile(shot.file)} startFrom={shot.offset ?? 0} style={{ position: "absolute", width: shot.width * scale, height: shot.height * scale, maxWidth: "none", left: -cx * scale, top: -cy * scale }} />
                ) : (
                    <Img src={staticFile(shot.file)} style={{ position: "absolute", width: shot.width * scale, height: shot.height * scale, maxWidth: "none", left: -cx * scale, top: -cy * scale }} />
                )}
            </AbsoluteFill>
            <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,.15) 0%, transparent 35%, rgba(0,0,0,${0.35 + close * 0.35}) 69%, rgba(0,0,0,.86) 100%)` }} />
            {shot.final && <AbsoluteFill style={{ background: `rgba(12,12,14,${close * 0.48})` }} />}
            {!isFinalLockup && (
                <div style={{ position: "absolute", left: 92, bottom: 96, right: 80, opacity: titleOpacity, transform: `translateY(${(1 - enter) * 34}px)` }}>
                    {shot.eyebrow && <div style={{ fontSize: 24, letterSpacing: 3, marginBottom: 20 }}>{shot.eyebrow.toUpperCase()}</div>}
                    <div style={{ fontSize: index === 0 ? 116 : 94, letterSpacing: -5.2, fontWeight: 570, lineHeight: 1.03 }}>{shot.lead}</div>
                    <div style={{ fontSize: 27, marginTop: 22, color: "#e0dbd4", letterSpacing: -0.4 }}>{shot.detail}</div>
                </div>
            )}
            {shot.final && (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: close }}>
                    <Img src={staticFile("mark.svg")} style={{ width: 150, height: 150, filter: "invert(1)", marginBottom: 24 }} />
                    <div style={{ fontSize: 132, fontWeight: 570, letterSpacing: -7 }}>KronOS</div>
                    <div style={{ fontSize: 34, color: "#ebe5dd", marginTop: 22 }}>Your tools. Your agent. Your workspace.</div>
                    <div style={{ fontSize: 22, color: "#d1b898", marginTop: 34, letterSpacing: 2 }}>PRIVATE BETA</div>
                </div>
            )}
            <div style={{ position: "absolute", right: 54, top: 36, fontSize: 16, letterSpacing: 1.8, color: "#f1e5d5", textShadow: "0 1px 10px #000" }}>KRONOS / PRIVATE-BETA DEVELOPMENT</div>
            <div style={{ position: "absolute", left: 54, bottom: 30, fontSize: 15, letterSpacing: 1, color: "#d9d3cb", textShadow: "0 1px 10px #000" }}>RECORDED DEVELOPMENT FOOTAGE · EDITED SEQUENCE</div>
        </AbsoluteFill>
    );
}

function ShotScene({ shot, index }: { shot: Shot; index: number }) {
    const frame = useCurrentFrame();
    const length = shot.end - shot.start;
    const samples = (index > 0 && frame < 24) || frame > length - 14 ? shutterTs(frame, 6, 0.4) : [frame];
    return <AbsoluteFill>{samples.map((sample, i) => <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1) }}><ShotPicture shot={shot} frame={sample} index={index} /></AbsoluteFill>)}</AbsoluteFill>;
}

export function KronOSLaunch() {
    useInter();
    return (
        <AbsoluteFill style={{ fontFamily: "KronOS Film Inter", color: "#f7f2eb", background: "#17171a" }}>
            <Audio src={staticFile("music.wav")} />
            {Shots.map((shot, i) => <Sequence key={shot.start} from={shot.start} durationInFrames={shot.end - shot.start}><ShotScene shot={shot} index={i} /></Sequence>)}
        </AbsoluteFill>
    );
}

export function LaunchRoot() {
    return <Composition id="KronOSLaunch" component={KronOSLaunch} durationInFrames={1800} fps={30} width={1920} height={1080} />;
}

registerRoot(LaunchRoot);
