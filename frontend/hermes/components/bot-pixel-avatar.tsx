// Copyright 2026, KronOS.
import type { CSSProperties } from "react";

const Colors = [
    "rgba(0,96,226,.78)",
    "rgba(166,81,240,.85)",
    "rgba(20,179,240,.8)",
    "rgba(242,138,46,.82)",
    "rgba(95,200,138,.8)",
    "rgba(238,62,158,.78)",
];
const Delays = [0, 120, 240, 120, 240, 360, 240, 360, 480];

export function botPixelIdentity(id: string) {
    let hash = 0;
    for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    const color = Colors[hash % Colors.length];
    for (let attempt = 0; attempt < 64; attempt++) {
        const bits = (hash >> (attempt % 26)) & 63;
        const pixels = [0, 1, 2].flatMap((row) => {
            const edge = (bits >> (row * 2)) & 1;
            return [edge, (bits >> (row * 2 + 1)) & 1, edge];
        });
        if (pixels.filter(Boolean).length >= 5) return { color, pixels };
        hash = (hash * 1103515245 + 12345) >>> 0;
    }
    return { color, pixels: [1, 0, 1, 0, 1, 0, 1, 0, 1] };
}

export function BotPixelAvatar({ id, size = 16, busy = false }: { id: string; size?: number; busy?: boolean }) {
    const { color, pixels } = botPixelIdentity(id);
    const unit = size / 16;
    return (
        <span
            className="ui-crs__mark"
            data-bot-pixel={id}
            data-busy={busy ? "" : undefined}
            aria-hidden="true"
            style={
                {
                    display: "grid",
                    flex: "none",
                    gridTemplateColumns: `repeat(3, ${3 * unit}px)`,
                    gridAutoRows: `${3 * unit}px`,
                    gap: 1.5 * unit,
                    placeContent: "center",
                    width: size,
                    height: size,
                    "--ui-crs-c": color,
                } as CSSProperties
            }
        >
            {pixels.map((on, index) => (
                <i
                    key={index}
                    data-on={on ? "" : undefined}
                    style={{
                        borderRadius: 0.75 * unit,
                        background: color,
                        opacity: on ? 1 : 0,
                        animationDelay: `${Delays[index]}ms`,
                    }}
                />
            ))}
        </span>
    );
}
