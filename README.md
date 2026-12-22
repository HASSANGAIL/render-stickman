# render-stickman

Render template and workflow for the stick-man story Shorts (1080×1920, 30 fps): a stick figure ("Pip") with 21 poses, flat props, a yellow headline, word captions, and a "PART n/m" badge for series. Rendering makes no AI calls.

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

Checks: `cd remotion && npm run typecheck`.

## Publish the approved copy
`.github/publish/` sends YouTube only the exact files the owner approved. `approved.json` holds the sha256 of each approved file and of its title and caption (`cards.json`). The upload is private, on the channel in `settings.json`, and publishes by itself on its day. It stops on another file, changed words, another channel, or a time that has passed, and it refuses while the channel or the start date is empty. Nothing starts it but a person: the `upload-private` workflow, or `node .github/publish/upload-approved.mjs upload <folder>` where the private copies are kept. Tests: `node --test .github/publish/upload-approved.test.mjs`.

## Layout
- `remotion/src/stick/`: the composition (`StickStory`), figure, poses, props
- `remotion/src/shared/`: captions, fonts, theme and timing types (copied from the Vox template, kept separate here)
- `remotion/render-stick.mjs`: data in, MP4 or stills out
- `.github/workflows/render-stick.yml`: the render workflow

## Licences
Code: MIT. Fonts: SIL OFL (`remotion/public/fonts/OFL-*.txt`). Sound effects: MIT (`remotion/public/sfx/LICENSE-sfx-MIT`).
