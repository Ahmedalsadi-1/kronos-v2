import { IS_MAC } from "@hermes/lib/keybinds/combo";

export function keyboardTokens(combos: readonly string[]): Set<string> {
    return new Set(
        combos.flatMap((combo) =>
            combo
                .toLowerCase()
                .split("+")
                .map((key) => (key === "mod" ? (IS_MAC ? "meta" : "ctrl") : key))
        )
    );
}

const Rows = [
    ["escape", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "backspace"],
    ["tab", "q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "[", "]", "\\"],
    ["ctrl", "a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'", "enter"],
    ["shift", "z", "x", "c", "v", "b", "n", "m", ",", ".", "/", "up"],
    ["meta", "alt", "space", "left", "down", "right"],
];
const Labels = {
    escape: "esc",
    backspace: "⌫",
    tab: "tab",
    ctrl: "ctrl",
    meta: IS_MAC ? "⌘" : "win",
    alt: IS_MAC ? "⌥" : "alt",
    enter: "↵",
    shift: "⇧",
    space: "space",
    up: "↑",
    down: "↓",
    left: "←",
    right: "→",
};

export function ShortcutKeyboard({ combos }: { combos: readonly string[] }) {
    const highlighted = keyboardTokens(combos);
    return (
        <div aria-label="Keyboard binding preview" className="my-3 rounded-lg border border-border bg-muted/30 p-3">
            {Rows.map((row, index) => (
                <div key={index} className="my-1 flex justify-center gap-1">
                    {row.map((key) => (
                        <kbd
                            key={key}
                            data-highlighted={highlighted.has(key) || undefined}
                            className={`flex h-7 min-w-0 flex-1 items-center justify-center rounded border text-[10px] ${highlighted.has(key) ? "border-foreground bg-foreground text-background" : "border-border bg-background text-muted-foreground"} ${key === "space" ? "grow-[5]" : ""}`}
                        >
                            {Labels[key] || key.toUpperCase()}
                        </kbd>
                    ))}
                </div>
            ))}
        </div>
    );
}
