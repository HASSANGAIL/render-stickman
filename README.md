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

## Private upload
`upload-private` is started by hand and hands the named films to the owner's n8n, always private and with no publish time. This repo is public, so a film's words are sent with the start and are not kept here:
```
gh workflow run upload-private.yml -f runs="<run id>" -f ids="film-a" -f posts="$(cat /path/outside/this/repo/posts.json)"
```
```json
{"film-a": {"title": "A title", "description": "Two or three sentences.", "hashtags": ["one", "two", "three"]}}
```
The hashtags go on their own line under the description. If a title, description or hashtag list is missing or empty for one film, a title is over 100 characters, or a film is not in the runs, it says which and uploads nothing. A film that n8n refuses is marked FAILED and its file stays. If n8n answers that a film is not private, or has a publish time, the run stops there and says CHECK BY HAND.

Tests: `python3 -I tools/upload/test_upload.py`

## Layout
- `remotion/src/stick/`: the composition (`StickStory`), figure, poses, props
- `remotion/src/shared/`: captions, fonts, theme and timing types (copied from the Vox template, kept separate here)
- `remotion/render-stick.mjs`: data in, MP4 or stills out
- `.github/workflows/render-stick.yml`: the render workflow
- `.github/workflows/upload-private.yml`, `tools/upload/`: the private upload and its tests

## Licences
Code: MIT. Fonts: SIL OFL (`remotion/public/fonts/OFL-*.txt`). Sound effects: MIT (`remotion/public/sfx/LICENSE-sfx-MIT`).
