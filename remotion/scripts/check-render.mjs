#!/usr/bin/env node
// node scripts/check-render.mjs <file.mp4> <videos/id>   Checks a finished render and exits 1 when something is wrong:
// size, frame rate, length against timing.json, black frames, a frozen picture, silence, loudness, and that the voice
// starts and stops where timing.json says. Numbers only: nobody has looked at or listened to the video because of this.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const [file, dir] = process.argv.slice(2);
const video = JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')), timing = JSON.parse(readFileSync(join(dir, 'timing.json'), 'utf8'));
const run = (cmd, args) => { const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 1 << 28}); return r.stdout + r.stderr; };
const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], {encoding: 'utf8'}).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video'), a = probe.streams.find((s) => s.codec_type === 'audio');
const rows = [];
const row = (what, ok, got) => rows.push([ok, what, got]);
const [n, d] = v.r_frame_rate.split('/').map(Number), dur = Number(probe.format.duration);
row('9:16, at least 1080x1920', v.width >= 1080 && Math.abs(v.width / v.height - 9 / 16) < 0.001, `${v.width}x${v.height}`);
row(`${video.fps} fps`, Math.abs(n / d - video.fps) < 0.01, (n / d).toFixed(2));
row('length matches the voice', Math.abs(dur - timing.duration) < 0.25, `${dur.toFixed(2)} s, voice ${timing.duration} s`);
row('has sound', !!a, a ? `${a.codec_name} ${a.sample_rate} Hz` : 'none');
const small = 'fps=10,scale=270:-2';
const pic = run('ffmpeg', ['-v', 'info', '-i', file, '-an', '-vf', `${small},blackdetect=d=0.1:pix_th=0.10,freezedetect=n=0.0003:d=2.5`, '-f', 'null', '-']);
const black = [...pic.matchAll(/black_start:([\d.]+)/g)].map((m) => m[1]);
row('no black frames', !black.length, black.length ? 'at ' + black.join(', ') : 'none');
const starts = [...pic.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1])), ends = [...pic.matchAll(/freeze_duration: ([\d.]+)/g)].map((m) => Number(m[1]));
row('picture never still for 2.5 s', !starts.length, starts.length ? starts.map((s, i) => `${s.toFixed(1)} s for ${(ends[i] ?? dur - s).toFixed(1)}`).join(', ') : 'none');
const snd = run('ffmpeg', ['-v', 'info', '-i', file, '-vn', '-af', 'silencedetect=n=-45dB:d=0.12,ebur128=framelog=quiet:peak=true', '-f', 'null', '-']);
const lufs = Number([...snd.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]), peak = Number([...snd.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].at(-1)?.[1]);
row('loudness -24 to -13 LUFS', lufs > -24 && lufs < -13, `${lufs} LUFS, true peak ${peak} dBFS`);
const quiet = [...snd.matchAll(/silence_start: (-?[\d.]+)/g)].map((m, i) => [Number(m[1]), Number([...snd.matchAll(/silence_end: ([\d.]+)/g)][i]?.[1] ?? dur)]);
row('no silence over 1.5 s', quiet.every(([s, e]) => e - s < 1.5), quiet.length ? `longest ${Math.max(...quiet.map(([s, e]) => e - s)).toFixed(2)} s` : 'none');
// each line's own sound must be there: the middle of a line is never silent for more than half of it
const dead = timing.lines.filter((l) => quiet.reduce((t, [s, e]) => t + Math.max(0, Math.min(e, l.end) - Math.max(s, l.start)), 0) > (l.end - l.start) / 2).map((l) => l.i + 1);
row('every line is heard', !dead.length, dead.length ? 'silent: ' + dead.join(', ') : `${timing.lines.length} lines`);
for (const [ok, what, got] of rows) console.log(`${ok ? 'PASS' : 'FAIL'} | ${what} | ${got}`);
process.exitCode = rows.some((r) => !r[0]) ? 1 : 0;
