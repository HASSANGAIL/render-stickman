# render-stickman

Render template and workflow for the stick-man story Shorts (1080×1920, 60 fps; motion is authored in 30ths): a stick figure ("Pip") with 21 poses, flat props, a yellow headline, word captions, and a "PART n/m" badge for series. Rendering makes no AI calls.

This repo holds only the template and the workflow. Scripts, voice and research live in the private studio repo; a video's data is pushed here only on a short-lived render branch.

The Vox paper-map videos have their own repo: [render-vox-maps](https://github.com/HASSANGAIL/render-vox-maps).

## Data
`videos/<id>/video.json` (`"kind": "stick"`, lines with `text`, `pose`, `prop`, `label`), `timing.json` (line and word times) and `voice.wav` (narration).

## Render
- Locally: `cd remotion && npm ci && node render-stick.mjs <id>` (`--still 45,400`, `--no-voice`, `--scale 0.5`, `--out file`).
- On Actions: push a branch `render-stick/<name>` holding one or more `videos/<id>/` folders. Each video renders in its own job and uploads three one-day artifacts, never committed:
  - `review-<id>`: 720p review copy (crf 26, maxrate 2200k, under 25 MB)
  - `check-<id>`: frame check sheet (one frame every 4 s)
  - `<id>`: full-quality MP4
- Delete the branch after the artifacts are collected.

Checks: `cd remotion && npm run typecheck && npm test`. Data: `npm run lint -- <videos-dir> [id ...]`.

## What is drawn while a line is said
- `pic`: 1-4 ink drawings (`icons-data.ts`, `icons-extra.ts`), each with `on`, the spoken word it appears on; `cross` strikes it out on `crossOn`; `arrow` makes the first lead to the second.
- `num`: one big number that lands at once. `many`: a group (`hot` picked out in red, or green with `good`). `split`, `bars`: `red` says which side is the bad one (`a`, `b`, `none`).
- Numbers, clocks and bars use `land()`: they reach their value in 0.8 s and settle softly.
- Figures on screen must be said in the narration, or listed with their source in `videos/<id>/facts.json` (`[{"on_screen": "...", "source": "..."}]`).

## Layout
- `remotion/src/stick/`: the composition (`StickStory`), figure, poses, props
- `remotion/src/shared/`: captions, fonts, theme and timing types (copied from the Vox template, kept separate here)
- `remotion/render-stick.mjs`: data in, MP4 or stills out
- `.github/workflows/render-stick.yml`: the render workflow

## Licences
Code: MIT. Fonts: SIL OFL (`remotion/public/fonts/OFL-*.txt`). Sound effects: MIT (`remotion/public/sfx/LICENSE-sfx-MIT`).
