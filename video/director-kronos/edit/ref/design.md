# Reference study — proposal, not style approval

Closest shipped director showcase: `motion-showvideo` in `/Users/albsheralsadi/.codex/skills/director/library/playbooks/showcase/`.

Why it fits: it connects recognizable software elements through one persistent carrier, transitions between real UI worlds, and ends in the actual tool. KronOS also needs continuity between agent, project and visible tools.

Measured/authored playbook facts: 1920×1080, 30 fps, final 20.07s. Notification → search → player → card/control → lens → calendar → search → composer → dock → final destination. These are source-playbook measurements, not measurements of a video supplied by this user.

Candidate reusable mechanisms, still subject to design selection:

- `motion-showvideo-swipe-exp-cut-at-peak`: outgoing motion over 13 frames, approximately 208 px at 1920px width; incoming approximately 300 px, decaying by ×0.83/frame. Preserve peak motion at the seam and cover image edges. Do not reinterpret this as a full-frame wipe.
- `motion-showvideo-icon-dive-rings`: authored camera zoom ×1→2.8 over 0.35s with easeInCubic, followed by carrier opening. Rings/phone are not automatically appropriate for KronOS; only use a selected mechanism if the scene gives it a product meaning.
- Persistent carrier and motion continuity are the main transferable ideas. Private reference fonts, app icons, photos, SFX and footage do not transfer.

Project-owned reference inspected: `video/out/launch-v2/contact-sheet.jpg` and `video/launch-v2/storyboard.md`. Contact sheet visually confirms charcoal/warm-paper worlds, large sans typography, real UI crops, restrained window shadows, and a request→browser-result spine. Its 46s/30fps timing is documented in its storyboard, not newly measured here. The existing restaurant outcome is discovery, not a booking.

The current development UI was also viewed directly: dark start page, current KronOS mark, centered project prompt/composer, current shortcut cards. Older promo typography, retired agent labels and old shell chrome need replacement.

No new film look has been locked. After concept selection, derive two real scene designs using current project captures and locally loaded font files. Offer the same design board in Figma. Inspect actual rendered frames and approved/shareable transition data before building motion.
