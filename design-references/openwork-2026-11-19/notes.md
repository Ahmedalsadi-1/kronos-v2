# OpenWork visual reference

Reviewed November 19, 2026. Installed app: OpenWork 0.18.71. Read-only visual inspection using Computer. No preference values changed and no tasks submitted.

## Primary direction: the outside frame

The user's priority is the continuous outside frame: left sidebar, top toolbar, right utility rail, and bottom lip. Treat these as one connected shell surrounding the inset chat UI.

- Sampled visible shell color: RGB(70,70,70), #464646. The same exact visible color occurs on the left, top, right, and bottom in 31-frame-expanded.png.
- Sampled chat surface: RGB(18,18,20), #121214. It has a tiny cool tint against the neutral gray frame.
- These are screenshot pixel colors, not source design tokens or measured material opacity.
- The shell looks matte, quiet, and visually solid. No background detail is visible through it in these captures. Actual transparency/alpha and native blur were NOT established: a composited screenshot over a single background cannot determine opacity. Do not invent a transparency percentage.
- The outer perimeter has a fine lighter edge and rounded corners. The inner chat surface has its own rounded corners, so the gray shell remains visible around it.
- At the captured 1180 x 820 image size: sidebar about 228 px; top bar about 48 px; right rail about 40 px; bottom lip about 8 px. These are image-coordinate estimates, not verified CSS dimensions.
- Inner corner radius looks about 14-16 px; outer radius about 16-18 px. Estimates only.
- The left sidebar is the broad side of the frame. It shares the toolbar/rail color instead of looking like a separate floating card.
- The top bar carries compact navigation, session title, subdued workspace context, and sign-in. Its background connects directly to the sidebar and rail.
- The right rail is deliberately narrow, with subdued line icons. It balances the broad sidebar without competing with the content.
- The bottom edge is only a thin uninterrupted gray lip, exposing the inner panel's rounded bottom corners. There is no large footer.
- The premium impression comes from the relationship between these surfaces: a single neutral chassis, a deep dark inset work area, controlled radii, and restrained separation. The design needs very little shadow or decoration.

## Chat and responsive behavior

- Chat content is a centered, width-constrained column with substantial empty space. The composer is about 592 px wide in the expanded-sidebar capture.
- The composer has a subtle hairline outline, roughly 18 px corner rounding, generous text padding, and a low visual weight toolbar.
- Prompt suggestions use a two-column grid, quiet outlines, and smaller radii than the composer.
- Sidebar collapse expands the inset chat surface toward the left while retaining an approximately 8 px gray lip. The top, right, and bottom frame remain coherent.
- Opening the side panel creates two inset surfaces separated by a slim gray gutter. The chat narrows; text wraps; the composer toolbar reflows to accommodate the reduced width. Compare 31, 33, and 34.
- Navigation, disclosures, and panel changes responded during inspection. Some screenshots immediately after actions caught the prior visual state before the transition settled (32 in particular); use 33 as the settled side-panel reference.
- No measured animation timings, frame rates, narrow-window breakpoints, or mobile responsiveness are claimed.

## Settings visual system

- Settings use a wider sidebar (about 255 px in these captures) with Workspace, Global, and Cloud groups. Small line icons and a softly lighter rounded selection row keep navigation understated.
- Persistent header around 48 px tall; content begins around x=334, with an approximately 768 px main column at this window size.
- Settings background is lighter than the chat inset (visually near charcoal), while overview cards and provider lists use deeper dark surfaces.
- Overview cards form a two-column grid with rounded outlines, small icon tiles, title/subtitle pairs, and right arrows. Category labels are small uppercase text with tracking.
- Detail pages rely on spacing and alignment: title plus muted subtitle, section headings, explanatory text, then controls aligned to the right.
- Switches are compact blue/gray pills; dropdowns are dark rounded capsules; primary buttons are off-white with dark text; secondary buttons use subtle outlines.
- Dialogs are centered dark rounded panels with a fine border, dimmed backdrop, clear title, comfortable field spacing, close icon, and footer actions. See 21 and 25.
- Appearance uses three large preview swatches for System/Light/Dark. System was selected. Language was English; Hide titlebar was off. No theme was changed during review.
- Typography is modest and compact: approximately 13-14 px body text, 16 px section headings, 20 px page headings by visual estimate. The exact font family was not verified.
- Much of the premium feel comes from restraint and repetition: consistent inset margins, control sizes, icon treatment, and radii. Muted helper text is sometimes very low contrast.

## Settings coverage

| Section | Captures / observations |
| --- | --- |
| Settings overview | 02, 35; use 35 for a clean overview |
| Preferences | 03-04; reasoning, compaction, follow-ups, notifications, keep awake, browser, privacy |
| Permissions | 05; authorized folders, load-error state |
| Library | 06-09; all, expanded advanced controls, skills, plugins; connectors visible in all view |
| Import | 10-11; Claude sessions/export, expanded help, Cowork limitation |
| Advanced | 12-18; server endpoints, runtime cards, diagnostics, config sources, engine/details, run mode, developer, workspace config, cache, containers, agent permissions summary |
| AI Providers | 19-21; provider list, organization empty state, connection dialog |
| Appearance | 22; theme previews, language, titlebar |
| Keyboard shortcuts | 23; saved-model shortcut area and chat shortcuts |
| Environment | 24-25; empty state and add-variable dialog, no values entered |
| Computer use | 26; macOS permission setup and explanatory copy |
| Updates | 27; version, release channel, automatic checks/downloads |
| Account | 36; signed-out account view |
| Usage | 37; signed-out gate |
| Devices | 38; organization gate and disabled remote-access choices |

## Limits and observed faults

The active workspace repeatedly reported workspace_not_found. Authorized folders and provider refresh could not load; import displayed placeholder rows; several advanced controls were unavailable. Cloud pages were inspected in their signed-out state, so authenticated settings were not visible. Computer permissions were not enabled. A Computer tool timeout interrupted the first cloud inspection; reconnecting allowed all three cloud sections to be captured. These faults are recorded states, not part of the desired visual direction.

## Carry-forward preference

Prioritize the user's chosen frame when applying this reference to KronOS: continuous neutral gray outer shell, darker inset content with rounded corners, integrated sidebar/topbar/right rail, thin bottom lip, quiet borders, and stable framing while panels reflow. Preserve the distinction between observed colors and unverified transparency. This review does not implement changes in KronOS.
