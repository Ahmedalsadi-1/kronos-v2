// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef } from "react";
import { LiquidChromeFragmentShader, LiquidChromeVertexShader } from "../../util/liquid-chrome-shader";
import type { ChromeReveal } from "./os-chrome-reveal";

export function makeChromeVariation() {
    return { purple: Math.random() < 0.35, seed: Math.floor(Math.random() * 1000) };
}

export function ChromeBackground({
    variation,
    reveal,
}: {
    variation: ReturnType<typeof makeChromeVariation>;
    reveal?: ChromeReveal;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const paletteRef = useRef({ purple: variation.purple, reveal });
    paletteRef.current = { purple: variation.purple, reveal };
    const redrawRef = useRef<() => void>(undefined);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof window.matchMedia !== "function") return;
        const doc = canvas.ownerDocument;
        const view = doc.defaultView;
        const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
        if (!gl) return;
        const shaders: WebGLShader[] = [];
        const compile = (type: number, source: string) => {
            const shader = gl.createShader(type);
            if (!shader) return null;
            shaders.push(shader);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
        };
        const vertex = compile(gl.VERTEX_SHADER, LiquidChromeVertexShader);
        const fragment = compile(gl.FRAGMENT_SHADER, LiquidChromeFragmentShader);
        const program = gl.createProgram();
        if (!vertex || !fragment || !program) {
            shaders.forEach((shader) => gl.deleteShader(shader));
            if (program) gl.deleteProgram(program);
            return;
        }
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            shaders.forEach((shader) => gl.deleteShader(shader));
            gl.deleteProgram(program);
            return;
        }
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, "position");
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        const resolution = gl.getUniformLocation(program, "resolution");
        const time = gl.getUniformLocation(program, "time");
        const dark = gl.getUniformLocation(program, "dark");
        const revealActive = gl.getUniformLocation(program, "revealActive");
        const revealFromDark = gl.getUniformLocation(program, "revealFromDark");
        const revealOrigin = gl.getUniformLocation(program, "revealOrigin");
        const revealRadius = gl.getUniformLocation(program, "revealRadius");
        const motion = view.matchMedia("(prefers-reduced-motion: reduce)");
        let visible = false;
        let frame = 0;
        let lastFrame = 0;
        let elapsed = variation.seed / 20;
        let targetPurple = paletteRef.current.purple;
        let fromPurple = targetPurple;
        let sequence = paletteRef.current.reveal?.sequence;
        let started = -Infinity;
        const draw = () => {
            if (gl.isContextLost()) return;
            const palette = paletteRef.current;
            const now = view.performance.now();
            if (palette.reveal?.sequence !== sequence) {
                fromPurple = targetPurple;
                started = now;
                sequence = palette.reveal?.sequence;
            }
            targetPurple = palette.purple;
            const reduced = motion.matches || Boolean(canvas.closest('[data-reduced-motion="true"]'));
            const progress = reduced ? 1 : Math.min(1, (now - started) / 650);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(resolution, canvas.width, canvas.height);
            gl.uniform1f(time, elapsed);
            gl.uniform1f(dark, targetPurple ? 0 : 1);
            gl.uniform1f(revealActive, palette.reveal && progress < 1 ? 1 : 0);
            gl.uniform1f(revealFromDark, fromPurple ? 0 : 1);
            if (palette.reveal && progress < 1) {
                const bounds = canvas.getBoundingClientRect();
                const x = palette.reveal.x - bounds.left;
                const y = palette.reveal.y - bounds.top;
                const height = Math.max(1, bounds.height);
                const radius = Math.hypot(
                    Math.max(Math.abs(x), Math.abs(bounds.width - x)),
                    Math.max(Math.abs(y), Math.abs(bounds.height - y))
                );
                gl.uniform2f(revealOrigin, x / Math.max(1, bounds.width), 1 - y / height);
                gl.uniform1f(revealRadius, ((radius + height * 0.02) / height) * (1 - Math.pow(1 - progress, 3)));
            }
            gl.drawArrays(gl.TRIANGLES, 0, 6);
        };
        const tick = (now: number) => {
            frame = 0;
            if (gl.isContextLost()) return;
            if (now - lastFrame >= 1000 / 24) {
                elapsed += Math.min((now - lastFrame) / 1000, 0.08);
                lastFrame = now;
                draw();
            }
            frame = view.requestAnimationFrame(tick);
        };
        const sync = () => {
            view.cancelAnimationFrame(frame);
            frame = 0;
            if (!visible || doc.hidden) return;
            draw();
            if (!motion.matches && !canvas.closest('[data-reduced-motion="true"]') && !gl.isContextLost()) {
                lastFrame = view.performance.now();
                frame = view.requestAnimationFrame(tick);
            }
        };
        redrawRef.current = sync;
        const resize = new ResizeObserver(() => {
            canvas.width = Math.max(1, Math.min(1100, Math.round(canvas.clientWidth * 0.8)));
            canvas.height = Math.max(
                1,
                Math.round((canvas.width * canvas.clientHeight) / Math.max(1, canvas.clientWidth))
            );
            sync();
        });
        resize.observe(canvas);
        const intersection = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        });
        intersection.observe(canvas);
        const preferences = new MutationObserver(sync);
        for (let element: HTMLElement = canvas; element; element = element.parentElement) {
            preferences.observe(element, { attributes: true, attributeFilter: ["data-reduced-motion"] });
        }
        motion.addEventListener("change", sync);
        doc.addEventListener("visibilitychange", sync);
        return () => {
            view.cancelAnimationFrame(frame);
            preferences.disconnect();
            resize.disconnect();
            intersection.disconnect();
            motion.removeEventListener("change", sync);
            doc.removeEventListener("visibilitychange", sync);
            gl.deleteBuffer(buffer);
            shaders.forEach((shader) => gl.deleteShader(shader));
            gl.deleteProgram(program);
            redrawRef.current = undefined;
        };
    }, [variation.seed]);
    useEffect(() => {
        redrawRef.current?.();
    }, [variation.purple, reveal]);
    return <canvas ref={canvasRef} className="concept-chrome-background" aria-hidden="true" />;
}
