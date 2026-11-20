# Calendar source and runtime boundary

The React presentation adapts Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`, specifically `apps/marketing/src/features/marketing/components/workspace/WorkspaceCalendar.tsx` and the `.sample-calendar-*` / `.sample-time-labels` rules in `workspace/dummy-workspace.css`.

The original week/day header, 48-pixel time gutter, 96-pixel minimum day columns, 64-pixel hour geometry, local event colors and event detail interaction are retained. The grid extends the source's working-day range to all 24 hours. The fixture controller and sample events are replaced with real local records and the desktop Google provider. Source-derived presentation rules retain their upstream notices and licensing; they are not relicensed as Apache integration code.

`calendar-model.ts` and `calendar-google.ts` are KronOS integration code. Local events persist under `calendar-events` in the workspace record store. Google events are listed with pagination, edited and deleted through the typed main-process provider; tokens never enter this component. Google calendars and local calendars remain explicit separate sources. Account/range changes invalidate stale reads. Read-only Google calendars disable edits. All-day dates retain Google's exclusive end date, while timed events use actual ISO instants and display in the device time zone. Multi-day events appear on every affected day. Agenda and ICS export provide access to all event times.

The standalone frontend preview does not supply Google credentials or simulate a successful provider connection. Connecting and testing an actual account must be performed in the desktop app.
