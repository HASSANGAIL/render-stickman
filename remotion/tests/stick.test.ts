// Each test is a mistake that really happened in the daily videos, so it can't come back.
import {evenWidth} from '../src/shared/captions.ts';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pronProblems} from '../scripts/pron-gate.mjs';
import test from 'node:test';
import {realignWords} from '../src/shared/captions.ts';
import type {TimingData, TimingWord} from '../src/shared/types.ts';
import {LAND_FRAMES, cueFrame, fmtNum, land, manyCols, wordFrame} from '../src/stick/cue.ts';
import {ICONS} from '../src/stick/icons-data.ts';
import {lintStick, numbersIn} from '../src/stick/lint.ts';
import type {StickLine, StickVideo} from '../src/stick/types.ts';

const say = (text: string, start = 0): TimingWord[] => text.split(/\s+/).map((w, i) => ({w, start: start + i * 0.4, end: start + i * 0.4 + 0.3}));

test('a number lands at once and settles softly', () => {
  assert.equal(land(0), 0);
  assert.equal(land(3 + LAND_FRAMES), 1);
  assert.ok(land(3 + LAND_FRAMES / 4) > 0.65, 'most of the way in the first quarter');
  const last = land(3 + LAND_FRAMES) - land(LAND_FRAMES);
  const first = land(6) - land(3);
  assert.ok(last < first / 50, 'no hard stop');
  for (let f = 1; f < 40; f++) assert.ok(land(f) >= land(f - 1));
});

test('thousands get a comma, calendar years do not', () => {
  assert.equal(fmtNum(20112), '20,112');
  assert.equal(fmtNum(1838, true), '1838');
});

test('drawings come on the word that names them', () => {
  const w = say('They had two machine guns and the birds had the speed', 10);
  assert.equal(Math.round(wordFrame(w, 10, 'machine guns')), Math.round(3 * 0.4 * 30 - 4));
  assert.equal(wordFrame(w, 10, 'tank'), -1);
  assert.ok(wordFrame(w, 10, 'the#2') > wordFrame(w, 10, 'the'));
  assert.equal(cueFrame(w, 10, 100, 0.5, 0), 50);
  assert.equal(cueFrame(w, 10, 100, 'tank', 7), 7);
  assert.ok(cueFrame(w, 10, 30, 'speed', 0) <= 20, 'never after the line is over');
});

test('groups never leave one lonely drawing on the last row', () => {
  assert.deepEqual([2, 4, 7, 9, 10, 16].map(manyCols), [2, 2, 4, 3, 5, 4]);
  for (let n = 4; n <= 40; n++) assert.notEqual(n % manyCols(n), 1, `n=${n}`);
});

test('captions get the spelling and punctuation of the script back', () => {
  const got = (text: string, spoken: string) => realignWords(text, say(spoken)).map((w) => w.w).join(' ');
  assert.equal(got('Step one: seatbelt off.', 'Step one seat belt off'), 'Step one: seatbelt off.');
  assert.equal(got("It's a back-burn. And it's dangerous.", "It's a back burn And it's dangerous"), "It's a back-burn. And it's dangerous.");
  assert.equal(got('One escape-hatch window', 'One escape hatch window'), 'One escape-hatch window');
  assert.equal(got('ten birds', 'ten words'), 'ten words', 'other words: left alone');
  const t = realignWords('a seatbelt off', say('a seat belt off'));
  assert.equal(t[1].start, 0.4);
  assert.ok(Math.abs(t[1].end - 1.1) < 1e-9);
});

test('numbers are read from words and digits', () => {
  assert.ok(numbersIn('about eleven hundred men').has(1100));
  assert.ok(numbersIn('three hundred and eighteen million bricks').has(318e6));
  assert.ok(numbersIn('six hundred and sixty thousand dollars').has(660000));
  assert.ok(numbersIn('after 3,057 flights').has(3057));
  assert.ok(!numbersIn('fifty dollars').has(50000));
});

test('every drawing has valid path data', () => {
  for (const [name, d] of Object.entries(ICONS)) for (const part of d.split('|')) assert.match(part, /^([a-z]:[Mm][-\d.\sA-Za-z]+|t:[-\d.]+,[-\d.]+,[\d.]+,.+)$/, name);
});

const GOOD: StickLine[] = [
  {text: 'Twenty thousand emus arrived.', pose: 'point', label: '1932 · AUSTRALIA', prop: {kind: 'num', to: 20000, icon: 'emu', on: 'Twenty'}},
  {text: 'The army brought machine guns.', pose: 'explain', prop: {kind: 'pic', items: [{icon: 'soldier'}, {icon: 'machinegun', on: 'machine'}]}},
];
const check = (edit: (v: StickVideo, t: TimingData) => void = () => {}, facts = ['1932 · AUSTRALIA']) => {
  const lines = structuredClone(GOOD);
  let at = 0;
  const timing = {duration: 6, lines: lines.map((l) => { const words = say(l.text, at); const start = at; at = words[words.length - 1].end + 0.3; return {start, end: at, words}; })} as unknown as TimingData;
  const video = {id: 'x', kind: 'stick', title: 'x', fps: 60, lines} as unknown as StickVideo;
  edit(video, timing);
  return lintStick(video, timing, facts).bad;
};

test('clean data passes', () => assert.deepEqual(check(), []));

const faults: [string, RegExp, (v: StickVideo, t: TimingData) => void][] = [
  ['30 fps', /fps is 30/, (v) => { v.fps = 30; }],
  ['a line without a picture', /no picture/, (v) => { delete v.lines[1].prop; }],
  ['nobody on screen', /nobody/, (v) => { delete v.lines[1].pose; }],
  ['a drawing that does not exist', /no drawing/, (v) => { v.lines[1].prop = {kind: 'pic', items: [{icon: 'unicorn' as never}]}; }],
  ['a drawing tied to a word nobody says', /is not said/, (v) => { v.lines[1].prop = {kind: 'pic', items: [{icon: 'soldier'}, {icon: 'tank', on: 'tanks'}]}; }],
  ['a second drawing with no word', /not tied to a word/, (v) => { v.lines[1].prop = {kind: 'pic', items: [{icon: 'soldier'}, {icon: 'machinegun'}]}; }],
  ['a figure the voice never says', /not in the narration/, (v) => { v.lines[0].prop = {kind: 'num', to: 25000, icon: 'emu'}; }],
  ['a clock that shows another number', /timer shows 30/, (v) => { v.lines[0].prop = {kind: 'timer', from: 0, to: 30}; }],
  ['the headline repeated in the stamp', /written twice/, (v) => { v.lines[1].label = 'SECRET'; v.lines[1].prop = {kind: 'stamp', text: 'Secret'}; }],
  ['a stamp longer than its box', /stamp too long/, (v) => { v.lines[1].prop = {kind: 'stamp', text: 'PYROCUMULONIMBUS'}; }],
  ['headline casing', /casing/, (v) => { v.lines[0].label = '1932 · Australia'; }],
  ['the same picture twice in a row', /same picture/, (v) => { v.lines[1].prop = {kind: 'icon', name: 'plane'}; v.lines[0].prop = {kind: 'icon', name: 'plane'}; }],
  ['a line that opens on nothing', /empty for/, (v, t) => { const w = t.lines[1].words!; w.forEach((x, i) => { if (i > 0) { x.start += 3; x.end += 3; } }); t.lines[1].end += 3; v.lines[1].prop = {kind: 'pic', items: [{icon: 'soldier', on: String(w[w.length - 1].w)}]}; }],
  ['two step ones', /step 1 is shown twice/, (v) => { v.lines[0].prop = {kind: 'step', n: 1, text: 'STAY'}; v.lines[1].prop = {kind: 'step', n: 1, text: 'GO'}; }],
  ['captions from another script', /captions would not match/, (v) => { v.lines[1].text = 'The army brought two machine guns.'; }],
  ['a lost timing line', /another number of lines/, (_, t) => { t.lines.pop(); }],
];
for (const [name, want, edit] of faults) test(`the linter catches: ${name}`, () => assert.match(check(edit).join('\n'), want));

test('a long line changes its picture on a word, and only with words it has', () => {
  const swap = (on: string) => (v: StickVideo) => { v.lines[1].then = [{on, prop: {kind: 'pic', items: [{icon: 'cannon'}]}}]; };
  assert.deepEqual(check(swap('machine')), []);
  assert.match(check(swap('cannon')).join('\n'), /is not said/);
});

test('the linter catches: over five seconds with nothing new', () => {
  assert.match(check((v, t) => { t.lines[1].end += 6; t.duration += 6; }).join('\n'), /nothing new on screen/);
});

test('the pronunciation gate', () => {
  const voice = Buffer.from('voice'), voice_sha256 = createHash('sha256').update(voice).digest('hex');
  const video = {lines: [{text: 'In 1953, he paid $150,000.'}]};
  const line = {text: video.lines[0].text, spoken: 'In nineteen fifty-three, he paid one hundred fifty thousand dollars.', heard: 'x', same: true};
  const run = (q: object, sha = voice_sha256) => pronProblems(video, {voice_sha256: sha, lines: [{...line, ...q}]}, voice).join('\n');
  assert.equal(run({}), '');
  assert.equal(run({same: false, why: 'same sound'}), '');
  assert.match(run({same: false}), /nobody has looked/);
  assert.match(run({spoken: 'In 1953, he paid a lot.'}), /in digits/);
  assert.match(run({spoken: 'he paid $150,000'}), /in digits/);
  assert.match(run({text: 'other'}), /script changed/);
  assert.match(run({}, 'old'), /another voice/);
  assert.match(pronProblems(video, null, voice).join(), /no pron.json/);
});

test('a sourced fact may be on screen though the voice does not say it', () => {
  assert.match(check(() => {}, []).join('\n'), /1932 is not in the narration/);
});

test('a caption that needs two rows splits evenly, no word alone on the second', () => {
  assert.equal(evenWidth([100, 100, 100], 900), 900);
  assert.equal(evenWidth([300, 300, 300, 100], 920), 600);
});
