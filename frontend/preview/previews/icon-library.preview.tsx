import { KronosIcon } from "@/app/components/kronos-icon";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { ViewIcon, ViewIconNames } from "@/app/components/view-icons";
import { BotAvatar, BotAvatarShapes } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { icons } from "lucide-react";
import { useState } from "react";
import custom from "../../../public/fontawesome/css/custom-icons.min.css?raw";
import fontawesome from "../../../public/fontawesome/css/fontawesome.min.css?raw";
import solid from "../../../public/fontawesome/css/solid.min.css?raw";

const Assets = import.meta.glob(
    ["../../app/asset/*.svg", "../../../assets/**/*icon*.svg", "../../../assets/**/*logo*.svg"],
    { eager: true, query: "?url", import: "default" }
) as Record<string, string>;
const FontIcons = [
    ...new Set(
        [...`${solid}\n${custom}\n${fontawesome}`.matchAll(/\.fa-([a-z0-9-]+)(?=\{--fa:)/g)].map((match) => match[1])
    ),
].sort();
const CoreIcons = import.meta.glob("../../app/asset/kronos-icons/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
}) as Record<string, string>;
const CoreNames = Object.fromEntries(
    Object.entries(CoreIcons).map(([path, svg]) => [
        path.split("/").at(-1).replace(".svg", ""),
        `data:image/svg+xml,${encodeURIComponent(svg)}`,
    ])
);
const AppRedraws = {
    term: "terminal",
    web: "browser",
    preview: "files",
    hermes: "bots",
    appstream: "computer",
    computers: "computer",
    sysinfo: "settings",
    kronoscanvas: "design",
};
const Groups = ["KronOS", "Bots", "App icons", "Interface", "Font Awesome", "Assets"];
const Bots = BotAvatarShapes;
export function IconLibraryPreview() {
    const [group, setGroup] = useState("KronOS");
    const [themed, setThemed] = useState(true);
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(96);
    const [selected, setSelected] = useState("");
    const [message, setMessage] = useState("");
    const names =
        group === "KronOS"
            ? Object.keys(CoreNames)
            : group === "Bots"
              ? Bots
              : group === "App icons"
                ? ViewIconNames
                : group === "Interface"
                  ? Object.keys(icons)
                  : group === "Font Awesome"
                    ? FontIcons
                    : Object.keys(Assets);
    const filtered = names.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
    return (
        <main className="icon-library">
            <style>{`
            .icon-library { min-height:100vh; background:#1b1b1e; color:#ededf0; padding:48px; font:14px -apple-system,BlinkMacSystemFont,sans-serif; }
            .icon-library h1 { font-size:30px; margin:0 0 12px; letter-spacing:-.8px; }
            .icon-library p { color:#b4b3bd; } .icon-library header { max-width:1300px; margin:auto; }
            .icon-library nav { display:flex; gap:8px; flex-wrap:wrap; margin:28px 0 18px; }
            .icon-library button { cursor:pointer; color:inherit; background:#29292e; border:1px solid #424248; border-radius:12px; padding:10px 16px; }
            .icon-library button[aria-pressed=true] { background:#c4b6e6; color:#201b2b; border-color:#c4b6e6; }
            .icon-library button:focus-visible,.icon-library input:focus-visible { outline:2px solid #c4b6e6; outline-offset:3px; }
            .icon-library input { width:100%; box-sizing:border-box; background:#242429; border:1px solid #45454d; border-radius:12px; padding:14px; color:inherit; font:inherit; }
            .icon-library .catalog { max-width:1300px; margin:24px auto; display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:12px; }
            .icon-library .catalog button { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; min-height:112px; overflow-wrap:anywhere; font:inherit; }
            .icon-library .catalog svg { width:32px; height:32px; } .icon-library .catalog img { width:40px; height:40px; object-fit:contain; }
            .icon-library [data-kronos-icon] img { width:44px; height:44px; }
            .icon-library [data-kronos-icon] svg { width:40px; height:40px; stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
            .icon-library [data-kronos-icon] svg rect, .icon-library [data-kronos-icon] svg circle, .icon-library [data-kronos-icon] svg ellipse, .icon-library [data-kronos-icon] svg polygon, .icon-library [data-kronos-icon] svg path[d$="Z"], .icon-library [data-kronos-icon] svg path[d$="z"] { fill:currentColor; stroke:currentColor; }
            .icon-library [data-kronos-icon] i { -webkit-text-stroke:1px currentColor; paint-order:stroke fill; }
            .icon-library .kt-view-icon { width:36px; height:36px; display:inline-flex; }
            .icon-library footer { max-width:1300px; margin:auto; display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
            @media(max-width:600px) { .icon-library { padding:24px; } }
        `}</style>
            <link rel="stylesheet" href="/fontawesome/css/fontawesome.min.css" />
            <link rel="stylesheet" href="/fontawesome/css/solid.min.css" />
            <link rel="stylesheet" href="/fontawesome/css/custom-icons.min.css" />
            <header>
                <h1>KronOS icon library</h1>
                <div aria-label="Icon style" style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                    <button aria-pressed={themed} onClick={() => setThemed(true)}>
                        KronOS style
                    </button>
                    <button aria-pressed={!themed} onClick={() => setThemed(false)}>
                        Original
                    </button>
                </div>
                <p>
                    Original bot-style silhouettes, adapted interface symbols, and source artwork. Select an icon to
                    copy its identifier.
                </p>
                <nav aria-label="Icon categories">
                    {Groups.map((name) => (
                        <button
                            key={name}
                            aria-pressed={group === name}
                            onClick={() => {
                                setGroup(name);
                                setLimit(96);
                                setSelected("");
                            }}
                        >
                            {name}
                        </button>
                    ))}
                </nav>
                <input
                    aria-label="Search icons"
                    placeholder="Search icons…"
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setLimit(96);
                    }}
                />
                <p>
                    {filtered.length} icons ·{" "}
                    {group === "Bots"
                        ? "Generated bot avatars use the same component as channel buttons."
                        : group === "KronOS" || group === "App icons"
                          ? "Original glyph redraws · filled silhouettes and bot details."
                          : "Stock symbols adapted with fuller strokes and filled geometry; source artwork stays original."}
                </p>
            </header>
            <section className="catalog" aria-label={`${group} icons`}>
                {filtered.slice(0, limit).map((name) => {
                    const Icon = icons[name];
                    return (
                        <button
                            key={name}
                            aria-pressed={selected === name}
                            onClick={() => {
                                setSelected(name);
                                setMessage("");
                            }}
                        >
                            {themed && group !== "Bots" && group !== "Assets" ? (
                                <KronosIcon name={name} size={52}>
                                    {group === "KronOS" ? (
                                        <img src={CoreNames[name]} alt="" />
                                    ) : group === "App icons" ? (
                                        <img src={CoreNames[AppRedraws[name]]} alt="" />
                                    ) : group === "Interface" ? (
                                        <Icon strokeWidth={1.8} aria-hidden="true" />
                                    ) : group === "Font Awesome" ? (
                                        <i
                                            aria-hidden="true"
                                            className={`fa-solid fa-${name}`}
                                            style={{ fontSize: 26 }}
                                        />
                                    ) : (
                                        <img src={Assets[name]} alt="" />
                                    )}
                                </KronosIcon>
                            ) : group === "KronOS" ? (
                                <img src={CoreNames[name]} alt="" />
                            ) : group === "Bots" ? (
                                <BotAvatar name={name} shape={name} size={36} />
                            ) : group === "App icons" ? (
                                <ViewIcon view={name} />
                            ) : group === "Interface" ? (
                                <Icon aria-hidden="true" />
                            ) : group === "Font Awesome" ? (
                                <i aria-hidden="true" className={`fa-solid fa-${name}`} style={{ fontSize: 30 }} />
                            ) : (
                                <img src={Assets[name]} alt="" />
                            )}
                            <span>{group === "Assets" ? name.split("/").at(-1) : name}</span>
                        </button>
                    );
                })}
            </section>
            <footer>
                {filtered.length > limit && <button onClick={() => setLimit(limit + 96)}>Show more</button>}
                {selected && (
                    <>
                        <code>{group === "App icons" ? `view:${selected}` : selected}</code>
                        <button
                            onClick={async () => {
                                try {
                                    await navigator.clipboard.writeText(
                                        group === "App icons" ? `view:${selected}` : selected
                                    );
                                    setMessage("Copied");
                                } catch {
                                    setMessage("Select the identifier to copy it manually.");
                                }
                            }}
                        >
                            Copy identifier
                        </button>
                    </>
                )}
                <span role="status">{message}</span>
            </footer>
        </main>
    );
}
