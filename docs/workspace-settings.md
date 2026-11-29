# Workspace settings

Settings keeps the existing KronOS frame and groups controls into General, Browser, Workspace, Agent, Integrations and Account.

## Mail

Workspace → Mail uses the existing Google connection for Gmail and Calendar. Minimalist and Classic change the actual inbox rows immediately. The default signature is plain text and is added when creating a new draft or reply; changing it leaves existing drafts intact. A Google draft cannot be sent through a different account after reconnecting.

## Calendar

Workspace → Calendar saves visibility, colors and availability preferences for each connected account and calendar. Hidden calendars stay out of the calendar view. Booking checks every calendar selected to block booking times, including hidden calendars, and fails closed when the availability data cannot be fully read.

The next-meeting countdown and default view apply to the live Calendar. Meeting reminders use the same toggle as Notifications; the lead time is configured in Calendar settings. Local reminders follow the current workspace, and Google reminders follow the visible account calendars.

## Notifications

General → Notifications retains the existing agent alerts and completion sounds. Mail, Calendar and mention/reference alerts have separate toggles. Quiet hours use the computer's local time and silence sounds without deleting items or suppressing the notification feed. Volume applies to the actual completion cue; zero also mutes explicit sound previews.

Monitors run while KronOS is running. Mail polls the connected unread inbox once per minute, calendar reminders check upcoming events, and reference alerts watch new bot messages containing workspace references. Initial history is used as a baseline rather than replayed as new alerts. Notifications share event deduplication across windows. Operating-system banners use existing permissions; no permission prompt is opened by these background monitors.

## Appearance and shortcuts

General → Appearance includes monochrome app icons and hover hints. These preferences apply to the desktop and embedded workspace, persist on this device and synchronize across windows. Hiding hints preserves accessible control labels.

General → Keyboard Shortcuts includes a visual keyboard that reads the actual saved bindings. Hover or focus a shortcut to highlight its keys. Existing rebinding, conflict checks, search and reset behavior remain available.

Settings launched from a browser opens Browser, from the canvas opens KronCanvas, and from Mail or Calendar opens the corresponding workspace preferences.
