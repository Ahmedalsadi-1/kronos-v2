import { Keyboard } from "lucide-react";
import { useEffect, useRef } from "react";

export function RemoteTrackpad({
    onMove,
    onClick,
    onDoubleClick,
    onRightClick,
    onKeyboard,
    onInteract,
    disabled = false,
    keyboardOpen = false,
}: {
    onMove: (dx: number, dy: number) => void;
    onClick: () => void;
    onDoubleClick: () => void;
    onRightClick: () => void;
    onKeyboard: () => void;
    onInteract?: () => void;
    disabled?: boolean;
    keyboardOpen?: boolean;
}) {
    const pointers = useRef(new Map<number, { x: number; y: number; originX: number; originY: number }>());
    const moved = useRef(false);
    const multiple = useRef(false);
    const tap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(tap.current), []);
    useEffect(() => {
        if (disabled) {
            clearTimeout(tap.current);
            tap.current = undefined;
            pointers.current.clear();
        }
    }, [disabled]);
    const click = () => {
        if (disabled) return;
        if (tap.current) {
            clearTimeout(tap.current);
            tap.current = undefined;
            onDoubleClick();
        } else
            tap.current = setTimeout(() => {
                tap.current = undefined;
                onClick();
            }, 260);
    };
    return (
        <div
            className="remote-trackpad"
            role="group"
            aria-label="Desktop touch trackpad"
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={(event) => {
                if (disabled || (event.target as HTMLElement).closest("button")) return;
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClick();
                }
                if (event.key === "F10" && event.shiftKey) {
                    event.preventDefault();
                    onRightClick();
                }
            }}
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={(event) => {
                if (disabled || (event.target as HTMLElement).closest("button")) return;
                event.preventDefault();
                onInteract?.();
                event.currentTarget.setPointerCapture?.(event.pointerId);
                if (!pointers.current.size) {
                    moved.current = false;
                    multiple.current = false;
                }
                pointers.current.set(event.pointerId, {
                    x: event.clientX,
                    y: event.clientY,
                    originX: event.clientX,
                    originY: event.clientY,
                });
                if (pointers.current.size > 1) {
                    multiple.current = true;
                    clearTimeout(tap.current);
                    tap.current = undefined;
                }
            }}
            onPointerMove={(event) => {
                const previous = pointers.current.get(event.pointerId);
                if (disabled || !previous) return;
                const dx = event.clientX - previous.x,
                    dy = event.clientY - previous.y;
                if (Math.hypot(event.clientX - previous.originX, event.clientY - previous.originY) > 4)
                    moved.current = true;
                pointers.current.set(event.pointerId, { ...previous, x: event.clientX, y: event.clientY });
                if (moved.current && !multiple.current) {
                    clearTimeout(tap.current);
                    tap.current = undefined;
                    onMove(dx, dy);
                }
            }}
            onPointerUp={(event) => {
                if (!pointers.current.delete(event.pointerId) || disabled || pointers.current.size) return;
                if (!moved.current) {
                    if (multiple.current) onRightClick();
                    else click();
                }
            }}
            onPointerCancel={() => {
                pointers.current.clear();
                clearTimeout(tap.current);
                tap.current = undefined;
            }}
        >
            <span className="remote-trackpad-hint">Tap to click · Double-tap to open · Two-finger right-click</span>
            <button
                type="button"
                className="remote-trackpad-keyboard"
                data-trackpad-keyboard=""
                aria-label={keyboardOpen ? "Hide keyboard" : "Show keyboard"}
                aria-pressed={keyboardOpen}
                disabled={disabled}
                onClick={onKeyboard}
            >
                <Keyboard />
            </button>
        </div>
    );
}
