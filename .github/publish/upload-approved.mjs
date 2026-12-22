#!/usr/bin/env node
// Sends to YouTube only the exact files the owner approved: private, on the right channel, with their own title and
// caption, set to publish by themselves on their day. Runs by hand only (.github/workflows/upload-private.yml).
//
//   node upload-approved.mjs approve <video-id> <full-file.mp4> [artifact-id]
//        after his yes: writes the fingerprints of the file and of its title and caption into approved.json
//        (commit it; uploads nothing)
//   node upload-approved.mjs plan                  prints what an upload would send; uploads nothing
//   node upload-approved.mjs upload [folder]       uploads (needs N8N_UPLOAD_URL and N8N_UPLOAD_TOKEN)
//        folder: where the private copies are, <video-id>.mp4 each. Without it, the GitHub artifact named in the
//        approval, which lasts one day.
//
// The approved file is known by its sha256, so it does not matter where the copy was kept. The run stops at the first
// thing that differs from what was approved: another file, a changed title or caption, another channel, a publish time
// that has passed. It never deletes a file.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdtempSync, openAsBlob, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const sha256 = (x) => createHash('sha256').update(x).digest('hex');
const need = (ok, why) => { if (!ok) throw new Error(why); };
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');

export const cardHash = (card) => sha256(card.title + '\n' + card.description);

/** Day N at `hour` on the wall clock of `zone`, in UTC. */
export const publishAt = ({start_date, hour, zone}, day) => {
  const [y, m, d] = start_date.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d + day - 1, hour);
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'}).formatToParts(wall).map((p) => [p.type, Number(p.value)]));
  return iso(wall + (wall - Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute)));
};

export const plan = ({settings, cards, approved, now, onChannel = []}) => {
  for (const k of ['channel_handle', 'start_date']) need(settings[k], `settings.json: ${k} is empty`);
  const there = new Set(onChannel);
  return Object.entries(approved)
    .map(([id, a]) => {
      const card = cards[id];
      need(card, `${id}: no title and caption in cards.json`);
      need(cardHash(card) === a.card, `${id}: title or caption changed after it was approved`);
      return {id, ...card, publish_at: publishAt(settings, card.day), artifact: a.artifact, sha256: a.sha256};
    })
    .filter((v) => !there.has(v.title))
    .sort((a, b) => a.day - b.day)
    .slice(0, settings.max_per_run)
    .map((v) => {
      need(new Date(v.publish_at) - now > 3600e3, `${v.id}: publish time ${v.publish_at} is past or less than an hour away`);
      return v;
    });
};

export const checkFile = (v, sha) => need(sha === v.sha256, `${v.id}: this is not the approved file`);

/** The private copy when there is a folder of them, else the GitHub artifact. */
export const findFile = async (v, {dir, artifact}) => {
  const file = dir ? join(dir, v.id + '.mp4') : await artifact(v);
  need(existsSync(file), `${v.id}: no private copy at ${file}`);
  return {file, sha: sha256(readFileSync(file))};
};

/** Titles already on the channel, without the test uploads listed in settings.json. */
export const titlesOn = ({test_videos = []}, videos = []) => videos.filter((v) => !test_videos.includes(v.id)).map((v) => v.title);

export const checkChannel = (settings, list) => {
  need((list.handle || '').toLowerCase() === settings.channel_handle.toLowerCase(), `wrong channel: ${list.handle || 'unknown'}, expected ${settings.channel_handle}`);
};

export const checkAnswer = (v, r) => {
  need(r.id, `${v.id}: no video id in the answer`);
  need(r.privacy === 'private', `${v.id}: ${r.id} is not private`);
  need(r.publish_at && +new Date(r.publish_at) === +new Date(v.publish_at), `${v.id}: ${r.id} has another publish time`);
};

export const makeApproval = ({card, sha256: sha, artifact, on}) => {
  need(card, 'no title and caption in cards.json');
  need(/^[0-9a-f]{64}$/.test(sha), 'the file has no sha256');
  return {sha256: sha, artifact, card: cardHash(card), approved: on};
};

export const uploadOne = async (v, io) => {
  const {sha, file} = await io.fetch(v);
  checkFile(v, sha);
  const r = await io.send(v, file);
  checkAnswer(v, r);
  return r.id;
};

const main = async ([cmd, ...args]) => {
  const here = dirname(fileURLToPath(import.meta.url));
  const read = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'));
  const settings = read('settings.json'), cards = read('cards.json'), approved = read('approved.json');

  if (cmd === 'approve') {
    const [id, file, artifact] = args;
    need(id && file, 'usage: approve <video-id> <full-file.mp4> [artifact-id]');
    approved[id] = makeApproval({card: cards[id], sha256: sha256(readFileSync(file)), artifact: artifact ? Number(artifact) : undefined, on: new Date().toISOString().slice(0, 10)});
    writeFileSync(join(here, 'approved.json'), JSON.stringify(approved, null, 1) + '\n');
    return console.log(`approved ${id}: "${cards[id].title}", ${approved[id].sha256}`);
  }
  if (cmd === 'plan') {
    const vs = plan({settings, cards, approved, now: new Date()});
    return console.log(vs.map((v) => `day ${v.day} ${v.publish_at} ${v.id} "${v.title}"`).join('\n') || 'nothing is approved');
  }
  need(cmd === 'upload', 'usage: approve <video-id> <full-file.mp4> [artifact-id] | plan | upload [folder]');
  if (!plan({settings, cards, approved, now: new Date(0)}).length) return console.log('nothing is approved');
  const {N8N_UPLOAD_URL: url, N8N_UPLOAD_TOKEN: token} = process.env;
  need(url && token, 'secrets N8N_UPLOAD_URL / N8N_UPLOAD_TOKEN missing');
  const post = async (fields, file) => {
    const form = new FormData();
    for (const [k, x] of Object.entries(fields)) form.append(k, x);
    if (file) form.append('video', await openAsBlob(file, {type: 'video/mp4'}), 'video.mp4');
    const res = await fetch(url, {method: 'POST', headers: {Authorization: `Bearer ${token}`}, body: form, signal: AbortSignal.timeout(900e3)});
    need(res.ok, `n8n answered ${res.status}`);
    return res.json();
  };
  const list = await post({action: 'list'});
  checkChannel(settings, list);
  const repo = process.env.GITHUB_REPOSITORY || 'HASSANGAIL/render-stickman';
  const fromArtifact = (v) => {
    need(v.artifact, `${v.id}: no artifact in the approval, give the folder with the private copy`);
    const tmp = mkdtempSync(join(tmpdir(), 'up-'));
    writeFileSync(join(tmp, 'a.zip'), execFileSync('gh', ['api', `repos/${repo}/actions/artifacts/${v.artifact}/zip`], {maxBuffer: 2 ** 31 - 1}));
    execFileSync('unzip', ['-q', join(tmp, 'a.zip'), '-d', tmp]);
    const mp4 = readdirSync(tmp).filter((f) => f.endsWith('.mp4'));
    need(mp4.length === 1, `${v.id}: ${mp4.length} videos in the artifact, expected 1`);
    return join(tmp, mp4[0]);
  };
  const io = {
    fetch: (v) => findFile(v, {dir: args[0], artifact: fromArtifact}),
    send: (v, file) => post({action: 'schedule', privacy: 'private', channel: settings.channel_handle, title: v.title, description: v.description, publish_at: v.publish_at}, file),
  };
  const todo = plan({settings, cards, approved, now: new Date(), onChannel: titlesOn(settings, list.videos)});
  if (!todo.length) console.log('every approved video is already on the channel');
  for (const v of todo) {
    console.log(`SCHEDULED day ${v.day} ${v.publish_at} https://youtu.be/${await uploadOne(v, io)} ${v.title}`);
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch((e) => { console.error('STOPPED: ' + e.message); process.exit(1); });
