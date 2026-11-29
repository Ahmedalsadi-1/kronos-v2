// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

const DigitNames = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
const KeyNames: Record<string, string> = {
    Enter: "RET",
    NumpadEnter: "NUMPAD_ENTER",
    Escape: "ESC",
    Space: "SPACE",
    Tab: "TAB",
    Backspace: "BACK_SPACE",
    Delete: "DEL",
    ArrowLeft: "LEFT_ARROW",
    ArrowRight: "RIGHT_ARROW",
    ArrowUp: "UP_ARROW",
    ArrowDown: "DOWN_ARROW",
    Home: "HOME",
    End: "END",
    PageUp: "PAGE_UP",
    PageDown: "PAGE_DOWN",
    Minus: "MINUS",
    Equal: "EQUAL",
    BracketLeft: "LEFT_BRACKET",
    BracketRight: "RIGHT_BRACKET",
    Backslash: "BACK_SLASH",
    Semicolon: "SEMI_COLON",
    Quote: "QUOTE",
    Comma: "COMMA",
    Period: "PERIOD",
    Slash: "SLASH",
    Backquote: "ACCENT_GRAVE",
    ShiftLeft: "LEFT_SHIFT",
    ShiftRight: "RIGHT_SHIFT",
    ControlLeft: "LEFT_CTRL",
    ControlRight: "RIGHT_CTRL",
    AltLeft: "LEFT_ALT",
    AltRight: "RIGHT_ALT",
    MetaLeft: "OSKEY",
    MetaRight: "OSKEY",
    NumpadAdd: "NUMPAD_PLUS",
    NumpadSubtract: "NUMPAD_MINUS",
    NumpadMultiply: "NUMPAD_ASTERIX",
    NumpadDivide: "NUMPAD_SLASH",
    NumpadDecimal: "NUMPAD_PERIOD",
};

export function blenderKey(code: string): string {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return DigitNames[Number(code.slice(5))];
    if (/^Numpad\d$/.test(code)) return `NUMPAD_${code.slice(6)}`;
    if (/^F([1-9]|1\d|2[0-4])$/.test(code)) return code;
    return KeyNames[code];
}

export function blenderPointer(
    clientX: number,
    clientY: number,
    rect: Pick<DOMRect, "left" | "top" | "width" | "height">
) {
    if (rect.width <= 0 || rect.height <= 0) throw new Error("The Blender editor is not visible.");
    return {
        x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
}
