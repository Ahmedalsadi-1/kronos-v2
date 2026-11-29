import { useStore } from "@nanostores/react";
import type { ReactNode } from "react";

import { Button } from "@hermes/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@hermes/components/ui/select";
import { useI18n } from "@hermes/i18n";
import { COMPLETION_SOUND_VARIANTS, previewCompletionSound } from "@hermes/lib/completion-sound";
import { triggerHaptic } from "@hermes/lib/haptics";
import { Bell, Play } from "@hermes/lib/icons";
import { cn } from "@hermes/lib/utils";
import { $completionSoundVariantId, setCompletionSoundVariantId } from "@hermes/store/completion-sound";
import {
    $nativeNotifyPrefs,
    NATIVE_NOTIFICATION_KINDS,
    sendTestNativeNotification,
    setNativeNotifyEnabled,
    setNativeNotifyKind,
} from "@hermes/store/native-notifications";
import {
    $notificationDeliveryPrefs,
    setNotificationVolume,
    setQuietHours,
    setWorkspaceNotificationEnabled,
} from "@hermes/store/notification-delivery";
import { notify } from "@hermes/store/notifications";

import { CONTROL_TEXT } from "./constants";
import { ListRow, SectionHeading, SettingsContent, ToggleRow } from "./primitives";

const CAPTION = "text-[length:var(--conversation-caption-font-size)] text-(--ui-text-tertiary)";

function Caption({ children, className }: { children: ReactNode; className?: string }) {
    return <p className={cn(CAPTION, className)}>{children}</p>;
}

export function NotificationsSettings() {
    const { t } = useI18n();
    const prefs = useStore($nativeNotifyPrefs);
    const completionSoundVariantId = useStore($completionSoundVariantId);
    const delivery = useStore($notificationDeliveryPrefs);
    const copy = t.settings.notifications;

    const runTest = async () => {
        triggerHaptic("open");
        const ok = await sendTestNativeNotification(copy.testTitle, copy.testBody);
        notify({ kind: ok ? "info" : "error", message: ok ? copy.testSent : copy.testUnsupported });
    };

    return (
        <SettingsContent>
            <SectionHeading icon={Bell} title={copy.title} />
            <Caption className="mb-2 leading-(--conversation-caption-line-height)">{copy.intro}</Caption>

            <ToggleRow
                checked={prefs.enabled}
                description={copy.enableAllDesc}
                label={copy.enableAll}
                onChange={setNativeNotifyEnabled}
            />

            {NATIVE_NOTIFICATION_KINDS.map((kind) => (
                <ToggleRow
                    checked={prefs.enabled && prefs.kinds[kind]}
                    description={copy.kinds[kind].description}
                    disabled={!prefs.enabled}
                    key={kind}
                    label={copy.kinds[kind].label}
                    onChange={(on) => setNativeNotifyKind(kind, on)}
                />
            ))}

            <ToggleRow
                checked={prefs.enabled && delivery.workspace.mail}
                disabled={!prefs.enabled}
                label="Mail notifications"
                description="New unread Gmail messages received during inbox sync. Existing mail is not replayed."
                onChange={(on) => setWorkspaceNotificationEnabled("mail", on)}
            />
            <ToggleRow
                checked={prefs.enabled && delivery.workspace.calendar}
                disabled={!prefs.enabled}
                label="Calendar notifications"
                description="Upcoming events while KronOS is running. Choose reminder timing in Calendar settings."
                onChange={(on) => setWorkspaceNotificationEnabled("calendar", on)}
            />
            <ToggleRow
                checked={prefs.enabled && delivery.workspace.mentions}
                disabled={!prefs.enabled}
                label="Mention & reference notifications"
                description="New bot messages that reference workspace records while KronOS is running."
                onChange={(on) => setWorkspaceNotificationEnabled("mentions", on)}
            />

            <ToggleRow
                checked={delivery.quietHours.enabled}
                label="Quiet hours"
                description="Silence notification and completion sounds during these hours. Banners and saved workspace items remain available."
                onChange={(enabled) => setQuietHours({ enabled })}
            />
            <ListRow
                title="Quiet hours schedule"
                description="Uses this device's local time. Matching start and end times silence sounds all day."
                action={
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <input
                            type="time"
                            aria-label="Quiet hours start"
                            value={delivery.quietHours.start}
                            disabled={!delivery.quietHours.enabled}
                            onChange={(event) => event.target.value && setQuietHours({ start: event.target.value })}
                            className={cn(
                                "cursor-pointer rounded border border-(--ui-stroke-secondary) bg-(--ui-surface-background) px-2 py-1.5",
                                CONTROL_TEXT
                            )}
                        />
                        <span className={CAPTION}>to</span>
                        <input
                            type="time"
                            aria-label="Quiet hours end"
                            value={delivery.quietHours.end}
                            disabled={!delivery.quietHours.enabled}
                            onChange={(event) => event.target.value && setQuietHours({ end: event.target.value })}
                            className={cn(
                                "cursor-pointer rounded border border-(--ui-stroke-secondary) bg-(--ui-surface-background) px-2 py-1.5",
                                CONTROL_TEXT
                            )}
                        />
                    </div>
                }
            />
            <ListRow
                title="Notification volume"
                description="Controls the selected notification and completion cue. Zero mutes sound without hiding banners."
                action={
                    <div className="flex items-center justify-end gap-3">
                        <input
                            type="range"
                            aria-label="Notification volume"
                            aria-valuetext={`${delivery.volume}%`}
                            min="0"
                            max="100"
                            step="5"
                            value={delivery.volume}
                            onChange={(event) => setNotificationVolume(Number(event.target.value))}
                            className="w-36 cursor-pointer accent-(--primary)"
                        />
                        <output className={cn(CAPTION, "w-10 text-right tabular-nums")}>{delivery.volume}%</output>
                    </div>
                }
            />

            <ListRow
                action={
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <Select
                            onValueChange={(value) => {
                                const variantId = Number.parseInt(value, 10);

                                setCompletionSoundVariantId(variantId);
                                previewCompletionSound(variantId);
                                triggerHaptic("selection");
                            }}
                            value={String(completionSoundVariantId)}
                        >
                            <SelectTrigger className={cn("min-w-56", CONTROL_TEXT)}>
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent>
                                {COMPLETION_SOUND_VARIANTS.map((variant) => (
                                    <SelectItem key={variant.id} value={String(variant.id)}>
                                        {variant.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Button
                            className="gap-1.5"
                            onClick={() => {
                                previewCompletionSound();
                                triggerHaptic("crisp");
                            }}
                            size="sm"
                            type="button"
                            variant="outline"
                        >
                            <Play className="size-3.5" />
                            {copy.completionSoundPreview}
                        </Button>
                    </div>
                }
                description={copy.completionSoundDesc}
                title={copy.completionSoundTitle}
            />

            <div className="mt-4 flex flex-col gap-2">
                <Button className="self-start" onClick={() => void runTest()} size="sm" type="button" variant="outline">
                    <Bell />
                    {copy.test}
                </Button>
                <Caption>{copy.focusedHint}</Caption>
            </div>
        </SettingsContent>
    );
}
