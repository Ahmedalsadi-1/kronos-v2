# KronOS design milestone — two looks, three scenes

Prepared 2026-11-28. Visual directions remain unapproved. These are static design studies using existing source captures, not evidence of a newly executed sample-project workflow. No motion preview or final film is delivered here.

Look A uses a charcoal background, warm-white type, a close headline at the left and a large source plate at the right. Look B uses warm paper, dark type, an editorial heading across the top, source notes at the left and a lower product plate. Both use the same three exact source crops for a fair comparison.

## Files

- Isolated Remotion entry: `index.tsx`; six `Still` compositions, `LookAScene01` through `LookBScene03`.
- Current full-size renders: `stills/look-a-scene-01.png` through `stills/look-a-scene-03.png`, and `stills/look-b-scene-01-v02.png` through `stills/look-b-scene-03-v02.png`, all 1920×1080. Original B stills are retained unchanged.
- Current comparison: `design-comparison-v02.jpg`; each row is one scene, A left and B right. Original `design-comparison.jpg` is retained unchanged.
- Public rendering assets: `video/public/director-kronos-design/`.

No existing video entry, application component, package, Settings implementation or native canvas control was edited. No software, browser, model or font was downloaded. The six stills rendered with the existing Remotion 4.0.475 runtime and cached Chrome headless shell. Only static stills were rendered; no audio or motion claims apply.

## Source provenance and crops

| Scene | Original source | Source dimensions | Identical crop in both looks | Treatment |
| --- | --- | --- | --- | --- |
| 01 Workspace | `output/opening-screen-preview/current-app.png` | 1868×1239 | x=60, y=90, width=1750, height=984.375 | Excludes the account/email row near the bottom and the top overlay. Shows actual existing workspace navigation. The composer is only partially visible; this is a navigation design study, not a submission shot. |
| 02 Context | `video/public/launch-v2/browser.png` | 1756×1127 | x=55, y=50, width=1690, height=950.625 | Shows the actual captured browser/computer split. It is an older source capture, labeled as such; it establishes no new navigation, agent action or current web fact. |
| 03 Create | `output/blender-sections/canvas-controls-final.jpg` | 1899×1271 | x=16, y=60, width=1870, height=1051.875 | Excludes the account/email top bar. Retains native scene/transform controls. Explicit development/setup label accompanies the image. |

The crop is an overflow viewport in Remotion; source pixels, labels and geometry are not repainted or synthesized. The original images are copied into the dedicated public asset directory. The render does not replace any source text with a fabricated project name or a fabricated success state. The images are for creative review and must be replaced by approved campaign footage where needed before release.

Current mark: `assets/onboarding/aside-demo/states/kronos-logo.svg`, copied as `kronos-logo.svg`. The same actual vector is inverted for the dark background. Font: `assets/onboarding/aside-demo/states/inter-variable.woff2`, copied as `inter-variable.woff2`; loaded through `FontFace`, with rendering blocked until loaded. No system font fallback is relied on.

## Static inspection

All six final stills were opened individually at full resolution. Checks passed: headline and source note remain in frame; paper source plates end above the footer; no account email is visible; current mark is present; source plates use identical crop values across looks; native UI proportions remain intact; no Field Notes request, file change, agent action or workflow outcome is fabricated. Headline colors and labels remain readable against both background colors. These checks do not certify motion, sound, release availability or completeness of the product demonstration.

The initial paper-frame position was corrected before the delivered stills: its source plate formerly approached the footer. Final plate bounds are x=442..1662, y=304..990.25. Dark source plate bounds are x=600..1830, y=218..909.875. Disclosure footer is below both.

### Contrast correction v02

The parent review measured the original warm accent `#86684b` against paper `#f1eee8` at 4.428:1, below the 4.5:1 target for the 20px normal-weight labels. The accent is now `#806248`, measured by the WCAG relative-luminance formula at 4.825:1. Only the B stills were rerendered, to fresh `-v02` filenames; A and all original review files remain unchanged. The comparison v02 uses original A images and B v02 images. This correction changes only the warm accent; it introduces no layout, source-crop, font or timing changes.

## Reproduce a still

From `video/`, use the existing installed executable and cached browser:

```bash
./node_modules/.bin/remotion still director-kronos/design/index.tsx LookAScene01 director-kronos/design/stills/look-a-scene-01.png --browser-executable=node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell --log=error
```

Change the composition ID and output filename for another still. Preserve review versions before rerendering anything the user has seen. This milestone intentionally uses no motion/transition implementation; the coordinator retains ownership of the design choice, motion lock, storyboard, asset manifest and approval records.
