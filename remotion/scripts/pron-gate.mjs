// The render's pronunciation gate (step 10.5): a video renders only with a clean pron.json for this exact voice file.
// pron.json is written by stickman/tools/listen.py in shorts-studio. Pure check, no speech model here.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const letters = (s) => s.replace(/\s+/g, ' ').trim();
/** Years, decades and money must reach the voice as words, or it reads 1953 as "nineteen hundred fifty-three". */
export const DIGITS = /[$€£]\s?\d|\b1[1-9]\d\d(?:s|\b)|\b20\d\d(?:s|\b)/;

export const pronProblems = (video, pron, voice) => {
  if (!pron) return ['no pron.json: run stickman/tools/listen.py on this video first'];
  const bad = [];
  if (createHash('sha256').update(voice).digest('hex') !== pron.voice_sha256) bad.push('pron.json belongs to another voice.wav: run listen.py again');
  if (pron.lines.length !== video.lines.length) return [...bad, 'pron.json has another number of lines'];
  pron.lines.forEach((q, i) => {
    const n = 's' + String(i + 1).padStart(2, '0');
    if (letters(q.text) !== letters(video.lines[i].text)) bad.push(`${n} the script changed after the pronunciation check`);
    if (DIGITS.test(q.spoken.replace(/(\d),(?=\d{3}\b)/g, '$1,'))) bad.push(`${n} a year or an amount goes to the voice in digits: ${q.spoken}`);
    if (!q.same && !(q.why ?? '').trim()) bad.push(`${n} heard "${q.heard}" and nobody has looked at it`);
  });
  return bad;
};

export const pronGate = (dir) => {
  const f = join(dir, 'pron.json');
  return pronProblems(JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')), existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null, readFileSync(join(dir, 'voice.wav')));
};
