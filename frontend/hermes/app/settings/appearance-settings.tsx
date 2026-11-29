import { useStore } from "@nanostores/react";

import { LanguageSwitcher } from "@hermes/components/language-switcher";
import { Button } from "@hermes/components/ui/button";
import { SegmentedControl } from "@hermes/components/ui/segmented-control";
import { useI18n } from "@hermes/i18n";
import { triggerHaptic } from "@hermes/lib/haptics";
import { Palette, SlidersHorizontal } from "@hermes/lib/icons";
import { $backdrop, setBackdrop } from "@hermes/store/backdrop";
import { $composerPopoutGesturesEnabled, setComposerPopoutGesturesEnabled } from "@hermes/store/composer-popout";
import {
    $embedAllowed,
    $embedMode,
    clearEmbedAllowed,
    type EmbedMode,
    setEmbedMode,
} from "@hermes/store/embed-consent";
import { $interfaceAppearance, setInterfaceAppearance } from "@hermes/store/interface-appearance";
import { $reactionsEnabled, setReactionsEnabled } from "@hermes/store/reactions-enabled";
import { $reasoningCollapsedByDefault, setReasoningCollapsedByDefault } from "@hermes/store/reasoning-disclosure";
import {
    $sessionListDensity,
    type SessionListDensity,
    setSessionListDensity,
} from "@hermes/store/session-list-density";
import { $toolViewMode, setToolViewMode } from "@hermes/store/tool-view";
import { $translucency, setTranslucency } from "@hermes/store/translucency";
import { $zoomPercent, setZoomPercent } from "@hermes/store/zoom";
import { useTheme } from "@hermes/themes/context";

import { MODE_OPTIONS } from "./constants";
import { useKronTermSettingsHost } from "./kronterm-settings-host";
import { ListRow, SectionHeading, SettingsContent, ToggleRow } from "./primitives";
import { TerminalFontSetting } from "./terminal-font-setting";

// UI scale presets, as zoom percentages. 100 is Chromium's actual-size
// baseline; the shipped default is the 90% preset. Ids double as the percent
// values sent to the main process. A Cmd/Ctrl +/- step landing between
// presets highlights nothing, and the row description keeps showing the
// exact current percent.
const UI_SCALE_PRESETS = ["90", "100", "110", "125", "150", "175"] as const;

type UiScalePreset = (typeof UI_SCALE_PRESETS)[number];

function matchUiScalePreset(percent: number): UiScalePreset | null {
    return UI_SCALE_PRESETS.find((preset) => Number(preset) === percent) ?? null;
}

export function AppearanceSettings() {
    const { t, isSavingLocale } = useI18n();
    const { mode, setMode } = useTheme();
    const kronTermSettings = useKronTermSettingsHost();
    const { font, buttonStyle, monochromeIcons, showTooltips } = useStore($interfaceAppearance);
    const toolViewMode = useStore($toolViewMode);
    const reasoningCollapsedByDefault = useStore($reasoningCollapsedByDefault);
    const sessionListDensity = useStore($sessionListDensity);
    const zoomPercent = useStore($zoomPercent);
    const embedMode = useStore($embedMode);
    const embedAllowed = useStore($embedAllowed);
    const composerPopoutGesturesEnabled = useStore($composerPopoutGesturesEnabled);
    const translucency = useStore($translucency);
    const reactionsEnabled = useStore($reactionsEnabled);
    const backdrop = useStore($backdrop);
    const a = t.settings.appearance;

    const modeOptions = MODE_OPTIONS.map(({ id, icon }) => ({ icon, id, label: t.settings.modeOptions[id].label }));

    const toolOptions = [
        { id: "product", label: a.product },
        { id: "technical", label: a.technical },
    ] as const;

    const sessionDensityOptions = [
        { id: "compact", label: a.sessionDensityCompact },
        { id: "comfortable", label: a.sessionDensityComfortable },
        { id: "detailed", label: a.sessionDensityDetailed },
    ] as const satisfies readonly { id: SessionListDensity; label: string }[];

    const embedOptions = [
        { id: "ask", label: a.embedsAsk },
        { id: "always", label: a.embedsAlways },
        { id: "off", label: a.embedsOff },
    ] as const satisfies readonly { id: EmbedMode; label: string }[];

    const uiScaleOptions = UI_SCALE_PRESETS.map((preset) => ({ id: preset, label: `${preset}%` }));

    const matchedScalePreset = matchUiScalePreset(zoomPercent);

    return (
        <SettingsContent>
            <div>
                <SectionHeading icon={Palette} title={a.title} />
                <p className="max-w-2xl text-[length:var(--conversation-caption-font-size)] leading-(--conversation-caption-line-height) text-(--ui-text-tertiary)">
                    {a.intro}
                </p>

                <div className="mt-2">
                    {kronTermSettings?.renderStartupView?.()}
                    <ListRow
                        action={<LanguageSwitcher />}
                        description={isSavingLocale ? t.language.saving : t.language.description}
                        title={t.language.label}
                    />

                    <div className="mt-4">
                        <SectionHeading icon={SlidersHorizontal} title={a.workspaceAppearanceTitle} />
                    </div>

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => setInterfaceAppearance({ font: id })}
                                options={[
                                    { id: "default", label: a.controlDefault },
                                    { id: "system", label: a.interfaceFontSystem },
                                    { id: "inter", label: "Inter" },
                                    { id: "mono", label: a.interfaceFontMono },
                                ]}
                                value={font}
                            />
                        }
                        description={a.interfaceFontDesc}
                        title={a.interfaceFontTitle}
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => setInterfaceAppearance({ buttonStyle: id })}
                                options={[
                                    { id: "default", label: a.controlDefault },
                                    { id: "flat", label: a.buttonStyleFlat },
                                    { id: "outlined", label: a.buttonStyleOutlined },
                                ]}
                                value={buttonStyle}
                            />
                        }
                        description={a.buttonStyleDesc}
                        title={a.buttonStyleTitle}
                    />

                    {kronTermSettings?.renderAppearance?.()}

                    <ToggleRow
                        label="Monochrome icons"
                        description="Use single-color app icons in the workspace."
                        checked={monochromeIcons}
                        onChange={(checked) => setInterfaceAppearance({ monochromeIcons: checked })}
                    />
                    <ToggleRow
                        label="Show tooltips"
                        description="Show hover hints on workspace buttons and controls."
                        checked={showTooltips}
                        onChange={(checked) => setInterfaceAppearance({ showTooltips: checked })}
                    />

                    <ListRow
                        title="Color mode"
                        description="Choose Light, Dark, or follow your system appearance."
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("crisp");
                                    setMode(id);
                                }}
                                options={modeOptions}
                                value={mode}
                            />
                        }
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setZoomPercent(Number(id));
                                }}
                                options={uiScaleOptions}
                                value={matchedScalePreset ?? ("" as UiScalePreset)}
                            />
                        }
                        description={a.uiScaleDesc(zoomPercent)}
                        title={a.uiScaleTitle}
                    />

                    <TerminalFontSetting />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setSessionListDensity(id);
                                }}
                                options={sessionDensityOptions}
                                value={sessionListDensity}
                            />
                        }
                        description={a.sessionDensityDesc}
                        title={a.sessionDensityTitle}
                    />

                    {kronTermSettings?.renderWindowFrame?.()}

                    <ListRow
                        action={
                            <div className="flex items-center gap-3">
                                <input
                                    aria-label={a.translucencyTitle}
                                    className="h-1 w-40 cursor-pointer appearance-none rounded-full bg-(--ui-stroke-tertiary)"
                                    max={100}
                                    min={0}
                                    onChange={(event) => {
                                        triggerHaptic("selection");
                                        setTranslucency(Number(event.target.value));
                                    }}
                                    step={5}
                                    style={{ accentColor: "var(--dt-primary)" }}
                                    type="range"
                                    value={translucency}
                                />
                                <span className="w-9 text-right text-[length:var(--conversation-caption-font-size)] tabular-nums text-(--ui-text-tertiary)">
                                    {translucency}%
                                </span>
                            </div>
                        }
                        description={a.translucencyDesc}
                        title={a.translucencyTitle}
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setBackdrop(id === "on");
                                }}
                                options={[
                                    { id: "off", label: t.common.off },
                                    { id: "on", label: t.common.on },
                                ]}
                                value={backdrop ? "on" : "off"}
                            />
                        }
                        description={a.backdropDesc}
                        title={a.backdropTitle}
                    />

                    <ToggleRow
                        checked={composerPopoutGesturesEnabled}
                        description={a.composerPopoutDesc}
                        label={a.composerPopoutTitle}
                        onChange={setComposerPopoutGesturesEnabled}
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setReactionsEnabled(id === "on");
                                }}
                                options={[
                                    { id: "off", label: t.common.off },
                                    { id: "on", label: t.common.on },
                                ]}
                                value={reactionsEnabled ? "on" : "off"}
                            />
                        }
                        description={a.reactionsDesc}
                        title={a.reactionsTitle}
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setToolViewMode(id);
                                }}
                                options={toolOptions}
                                value={toolViewMode}
                            />
                        }
                        description={a.toolViewDesc}
                        title={a.toolViewTitle}
                    />

                    <ListRow
                        action={
                            <SegmentedControl
                                onChange={(id) => {
                                    triggerHaptic("selection");
                                    setReasoningCollapsedByDefault(id === "on");
                                }}
                                options={[
                                    { id: "off", label: t.common.off },
                                    { id: "on", label: t.common.on },
                                ]}
                                value={reasoningCollapsedByDefault ? "on" : "off"}
                            />
                        }
                        description={a.reasoningCollapsedDesc}
                        title={a.reasoningCollapsedTitle}
                    />

                    <ListRow
                        action={
                            <div className="flex flex-col items-end gap-1.5">
                                <SegmentedControl
                                    onChange={(id) => {
                                        triggerHaptic("selection");
                                        setEmbedMode(id);
                                    }}
                                    options={embedOptions}
                                    value={embedMode}
                                />
                                {embedAllowed.length > 0 && (
                                    <Button
                                        onClick={() => {
                                            triggerHaptic("selection");
                                            clearEmbedAllowed();
                                        }}
                                        size="inline"
                                        variant="text"
                                    >
                                        {a.embedsReset(embedAllowed.length)}
                                    </Button>
                                )}
                            </div>
                        }
                        description={a.embedsDesc}
                        title={a.embedsTitle}
                    />
                </div>
            </div>

            <div className="mt-6"></div>
        </SettingsContent>
    );
}
