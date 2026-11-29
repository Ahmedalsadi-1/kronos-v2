import { appViewForPath, isOverlayView } from "@hermes/app/routes";
import { useStore } from "@nanostores/react";
import { computed } from "nanostores";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { TitlebarIcon } from "@hermes/app/shell/titlebar-icon";
import { Button } from "@hermes/components/ui/button";
import { Tip } from "@hermes/components/ui/tooltip";
import { useI18n } from "@hermes/i18n";
import { chatMessageText } from "@hermes/lib/chat-messages";
import { useHermesShellMode } from "@hermes/lib/kronterm-host";
import { $hudComposerPosition, resolveHudComposerEdge } from "@hermes/store/composer-position";
import { closeHud } from "@hermes/store/hud";
import { $activeSessionAwaitingInput } from "@hermes/store/prompts";
import { $busy, $messages } from "@hermes/store/session";

import { RICH_INPUT_SLOT } from "../chat/composer/rich-editor";
import { WiredPane } from "../contrib/wiring";
import { titlebarButtonClass } from "../shell/titlebar";

import { useHudClickThrough } from "./click-through";
import { useHudGlass } from "./glass";
import { useHudGoto, useReportHudSession } from "./handoff";
import { hudTranscriptHeight } from "./layout";
import { observeHudLayout } from "./observe-layout";
import { useHudResizeHandle } from "./resize-handle";
import { useHudThreadFocus } from "./thread-focus";

/** How long the transcript lingers at its glanceable opacity — after a turn
 *  lands, or after you let go of the composer — before it goes. This is the ONLY
 *  hold: the CSS carries no transition-delay, because two stacked holds read as
 *  a third fade state that nobody asked for. Focus keeps it open past this. */
const HUD_RECENT_HOLD_MS = 1100;

/** Band visibility timings, published to CSS as custom properties so this
 *  module and the stylesheet cannot drift apart. Reveal is quick — it is an
 *  answer to the user; the fade lingers, then goes slowly. */
const HUD_REVEAL_MS = 110;
const HUD_FADE_MS = 180;

/** The step DOWN to the glanceable opacity when you let go. Deliberately slower
 *  than the fade that follows it — easing off is a softer gesture than leaving,
 *  and matching them made the two read as one long dissolve. */
const HUD_DIM_MS = Math.round(HUD_FADE_MS * 1.5);

/** The sheet rolling shut. Shorter than the fade so the panel is already gone
 *  while the last of the text is still going — it reads as the transcript being
 *  drawn down into the bar rather than the two dissolving in lockstep. */
const HUD_COLLAPSE_MS = Math.round(HUD_FADE_MS * 0.66);

/** Breathing room the sheet keeps above the first row, so the fade has
 *  somewhere to land. Folded into the measured height rather than added in CSS,
 *  so an empty transcript measures a true zero instead of a 12px strip. */
const HUD_SHEET_OVERHANG_PX = 12;

const $hasUserMessage = computed($messages, (messages) => messages.some((message) => message.role === "user"));

const composerHasFocus = () => document.activeElement?.closest(`[data-slot="${RICH_INPUT_SLOT}"]`) != null;

/**
 * True for a hold window after any conversation activity (a message landing,
 * a stream flushing, a turn starting or ending). The CSS uses it — alongside
 * :focus-within — to decide whether the thread is visible; idle HUD mode is
 * just the Spotlight bar.
 *
 * $messages replaces ~30×/s mid-stream, so a FOCUSED composer restarts the
 * timer on every flush and the thread stays up for the whole reply, without a
 * per-flush re-render (state only changes on the false↔true edges).
 *
 * Unfocused, activity buys one hold window and no more. Re-arming there kept
 * the band up for the entire length of a reply on a HUD nobody was looking at
 * — the thing it exists to avoid. A turn landing still flashes it; watching
 * one write is what focus is for.
 */
function useRecentActivity(): [boolean, () => void] {
    const [recent, setRecent] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const bumpRef = useRef(() => {});

    // eslint-disable-next-line no-restricted-syntax -- timer handle, not an atom mirror
    useEffect(() => {
        let signature = "";

        // `letGo` is the deliberate gesture — clicking away from the composer —
        // and always buys the full window. Ambient activity does not, unless the
        // composer has focus: whatever is left of the current hold is what a HUD
        // nobody is looking at gets.
        const bump = (letGo = false) => {
            if (timerRef.current) {
                if (!letGo && !composerHasFocus()) {
                    return;
                }

                clearTimeout(timerRef.current);
            }

            setRecent(true);
            timerRef.current = setTimeout(() => setRecent(false), HUD_RECENT_HOLD_MS);
        };

        // Gated on the transcript actually CHANGING, not on the atom being written.
        // $messages is republished for plenty of reasons that aren't new content
        // (session sync, re-renders, relative timestamps), and re-arming the hold on
        // every one of those latched the band open permanently — the fade simply
        // never got to start.
        const onMessages = () => {
            const messages = $messages.get();
            const last = messages[messages.length - 1];
            const next = `${messages.length}:${last?.id ?? ""}:${last ? chatMessageText(last).length : 0}`;

            if (next === signature) {
                return;
            }

            signature = next;
            bump();
        };

        bumpRef.current = () => bump(true);

        // subscribe() fires immediately, so a HUD opened onto an existing
        // conversation starts with the thread showing, then fades.
        const offMessages = $messages.subscribe(onMessages);
        const offBusy = $busy.subscribe((busy) => busy && bump());

        return () => {
            offMessages();
            offBusy();

            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, []);

    // Stable, so callers can hang listeners off it.
    const holdBand = useCallback(() => bumpRef.current(), []);

    return [recent, holdBand];
}

/**
 * True while the HUD must stay up regardless of the hold timer.
 *
 * Only a question: a clarify/approval/sudo/secret prompt is something the agent
 * cannot continue without, and letting it fade hands you a surface you cannot
 * use — zero opacity, and the window goes mouse-transparent under it, so the
 * prompt is neither readable nor clickable.
 *
 * A merely BUSY session is not that. Pinning the band for the length of a turn
 * meant a HUD you had walked away from sat open across the screen for as long
 * as the agent worked; the answer arriving flashes it anyway.
 */
function useHudHeld(): boolean {
    return useStore($activeSessionAwaitingInput);
}

/**
 * HUD mode's shell — the chrome-free floating chat.
 *
 * Deliberately almost nothing: it mounts the SAME wired chat surface the
 * workspace pane does, so the composer here IS the app's composer (slash
 * commands, `@` refs, attachments, queue, voice, model pill) and the transcript
 * is the app's transcript, rendered by the app's renderer. Only the frame
 * changes — no titlebar, no statusbar, no pane tree, no sidebars.
 *
 * The shape is macOS Spotlight: at rest, the centered composer bar is the
 * whole interface. The thread renders as bare text above it and is
 * visibility-gated like a game chat frame — shown while a turn is recent or the
 * composer has focus, faded out otherwise (see the `[data-hud-shell]` CSS and
 * `useRecentActivity`).
 */
export function HudShell() {
    const nativeNotch = new URLSearchParams(window.location.search).get("nativeNotch") === "1";
    const location = useLocation();
    const view = appViewForPath(location.pathname);
    const pageOpen = view !== "chat" && !isOverlayView(view);
    const { embedded, dockedChat } = useHermesShellMode();
    const composerPosition = useStore($hudComposerPosition);
    const { t } = useI18n();
    const [recent, holdBand] = useRecentActivity();
    const hasUserMessage = useStore($hasUserMessage);
    const held = useHudHeld();

    // Clicking away to another APP is the most common way the HUD is let go of,
    // and it fires no focusout: the composer stays document.activeElement while
    // the window is inactive. Chrome stops matching `:focus` on an unfocused
    // window all the same, so the band lost its focus state with no hold running
    // and snapped shut instead of stepping down to the glanceable stage.
    useEffect(() => {
        window.addEventListener("blur", holdBand);

        return () => window.removeEventListener("blur", holdBand);
    }, [holdBand]);

    // Main holds the session id on this window's behalf, so leaving HUD mode can
    // hand the app window back whatever conversation ended up here.
    useReportHudSession();
    useHudGoto(useNavigate());

    const [edge, setEdge] = useState<"bottom" | "top">("top");
    const rootRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const measure = () => setEdge(root.closest('[data-chat-placement="bottom"]') ? "bottom" : "top");
        const observer = new MutationObserver(measure);
        // Placement belongs to the host and can change without remounting the conversation.
        for (let element: HTMLElement = root; element; element = element.parentElement) {
            observer.observe(element, { attributes: true, attributeFilter: ["data-chat-placement"] });
        }
        measure();
        return () => observer.disconnect();
    }, []);

    // Whether bar + band actually cover the window. Gates the frost, which is
    // native vibrancy and therefore the WINDOW's content view — it fills the whole
    // rectangle and nothing in the page can clip it to the sheet. Whenever the
    // sheet is shorter than the window, the difference is frost over empty space:
    // a grey slab hanging under the bar with nothing in it. Now that the band is
    // capped it almost never covers the window, so this is almost always false —
    // which is correct, and asking anything looser paints the slab back.
    const [filled, setFilled] = useState(false);

    useEffect(() => {
        const root = rootRef.current;

        if (!root) {
            return;
        }

        const measure = () => {
            const el = root.querySelector<HTMLElement>('[data-slot="aui_thread-viewport"]');

            // How tall the band actually needs to be — the tight bbox of the message
            // rows only. Measuring to the viewport edge counted the full-window scroll
            // container (min-height: 100%) as transcript and painted a empty slab almost
            // the size of the HUD.
            const rows = el?.querySelectorAll<HTMLElement>('[data-slot="aui_thread-content"] > *:not([data-slot])');

            // Zero-height rows are not a transcript. A fresh thread still renders
            // scaffolding inside the content box (clearance, empty state), so
            // counting rows alone paid the overhang for nothing and left a sliver of
            // sheet hanging under the bar with no text in it.
            const text = !rows?.length
                ? 0
                : Math.max(
                      0,
                      rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top
                  );

            const contentSpan = text < 1 ? 0 : text + HUD_SHEET_OVERHANG_PX;
            const viewportHeight = root.getBoundingClientRect().height || window.innerHeight;
            root.style.setProperty("--hud-available-height", `${Math.round(viewportHeight)}px`);

            // Once the HUD has a transcript, a resize must buy readable scrollback.
            // The old glance-band ceiling froze this at 152px and turned every extra
            // pixel of native window height into empty transparent chrome.
            const visible = hudTranscriptHeight({
                barHeight:
                    root.querySelector<HTMLElement>('[data-slot="composer-dock"]')?.getBoundingClientRect().height ?? 0,
                contentHeight: contentSpan,
                viewportHeight,
            });

            root.style.setProperty("--hud-band-height", `${visible}px`);

            // …and the bar's real height, which is what the thread has to clear.
            // --composer-measured-height would be the obvious source, but it is a
            // surface var that never lands here, so the clearance silently fell back
            // to the root estimate and reserved ~20px more than the bar occupies —
            // a visible hole under the last message.
            const bar = root.querySelector<HTMLElement>('[data-slot="composer-dock"]');
            const barHeight = bar?.getBoundingClientRect().height ?? 0;

            if (bar) {
                root.style.setProperty("--hud-bar-height", `${Math.round(barHeight)}px`);
            }

            setFilled(barHeight + visible >= viewportHeight - 1);
        };

        return observeHudLayout(root, measure);
    }, []);

    useHudGlass(rootRef, recent || held, filled);
    useHudClickThrough(rootRef);
    useHudThreadFocus(rootRef);

    // Corner resize handle. The window is created non-resizable so dragging can
    // never be misread as a resize gesture (the Windows transparent-frameless
    // growth bug); the handle is the one sanctioned way to change size, driving
    // the same flip-resizable-for-the-call pattern the pet overlay uses.
    const { resizing: hudResizing, onPointerDown: onHudResizePointerDown } = useHudResizeHandle(rootRef);

    // Force the HOST layers transparent. index.html's pre-paint script writes an
    // opaque themed background onto <html> as an INLINE style (the anti-white-
    // flash trick), and an inline style beats any stylesheet rule — so without
    // this the window is a solid slab and every translucent panel below is just
    // glass over a white wall. A style tag with `!important` is what the pet
    // overlay and quick entry already do; they get it at mount because they are
    // bespoke roots, and the HUD needs the same because it is not.
    useEffect(() => {
        if (embedded) {
            return;
        }
        const style = document.createElement("style");
        style.textContent = "html,body,#root{background:transparent !important;}";
        document.head.appendChild(style);

        return () => style.remove();
    }, [embedded]);

    return (
        <div
            className="relative flex h-full min-h-0 w-full flex-col overflow-hidden"
            data-hud-embedded={embedded ? "" : undefined}
            data-hud-edge={resolveHudComposerEdge(edge, embedded, Boolean(dockedChat), composerPosition)}
            data-hud-recent={recent || held ? "" : undefined}
            data-hud-shell={dockedChat ? undefined : ""}
            data-kronterm-side-chat={dockedChat ? "" : undefined}
            data-hud-has-user-message={hasUserMessage ? "" : undefined}
            data-hud-native-notch={nativeNotch ? "" : undefined}
            data-hud-page={pageOpen ? "" : undefined}
            // Letting go of the composer re-arms the hold, so the transcript steps
            // down to its glanceable opacity and lingers there instead of jumping
            // straight from full to gone.
            onBlur={holdBand}
            ref={rootRef}
            style={
                {
                    "--hud-fade": `${HUD_FADE_MS}ms`,
                    "--hud-collapse": `${HUD_COLLAPSE_MS}ms`,
                    "--hud-dim": `${HUD_DIM_MS}ms`,
                    "--hud-reveal": `${HUD_REVEAL_MS}ms`,
                } as CSSProperties
            }
        >
            {/* The band's sheet, on a layer of its own so it can carry the fade
          without the app's chat surface having to know about it. FIRST child so
          it paints behind the transcript. */}
            {!dockedChat && <div aria-hidden data-hud-glass />}

            <WiredPane part="chatRoutes" />

            {/* The way back — without it the only exits are ⌘⇧H and ⌘W, both
          invisible. Placed and revealed entirely from styles.css. */}
            {!nativeNotch && !dockedChat && (
                <>
                    <Tip label={t.titlebar.exitHud}>
                        <Button
                            aria-label={t.titlebar.exitHud}
                            className={`${titlebarButtonClass} absolute z-20`}
                            data-hud-exit=""
                            onClick={closeHud}
                            size="icon-titlebar"
                            type="button"
                            variant="ghost"
                        >
                            <TitlebarIcon name="screen-normal" />
                        </Button>
                    </Tip>

                    {embedded ? (
                        <Tip label="Dismiss KronOS Agent HUD">
                            <Button
                                aria-label="Dismiss KronOS Agent HUD"
                                className={`${titlebarButtonClass} absolute z-20`}
                                data-hud-dismiss=""
                                onClick={() => void window.hermesDesktop?.hud?.dismiss?.()}
                                size="icon-titlebar"
                                type="button"
                                variant="ghost"
                            >
                                <TitlebarIcon name="close" />
                            </Button>
                        </Tip>
                    ) : null}

                    {/* The resize handle: bottom-right corner, the one sanctioned way to
          change the HUD's size. Invisible chrome — a hot corner, not a
          button — so it never reads as part of the surface. `data-hud-grabbing`
          is the same flag the composer drag raises: a gesture in progress owns
          the window, so click-through can't hand the mouse away mid-resize
          when the growing edge outruns the cursor. */}
                    <div
                        aria-hidden
                        className="absolute bottom-0 right-0 z-20"
                        data-hud-grabbing={hudResizing ? "" : undefined}
                        data-hud-resize=""
                        onPointerDown={onHudResizePointerDown}
                    />
                </>
            )}
        </div>
    );
}
