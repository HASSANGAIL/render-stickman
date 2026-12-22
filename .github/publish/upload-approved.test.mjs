// node --test .github/publish/
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {cardHash, checkAnswer, checkChannel, checkFile, findFile, makeApproval, plan, publishAt, titlesOn, uploadOne} from './upload-approved.mjs';

const settings = {channel_handle: '@example', start_date: '2027-03-08', hour: 18, zone: 'America/New_York', max_per_run: 10};
const cards = {
  'stick-a': {day: 1, title: 'A', description: 'About A. #a'},
  'stick-b': {day: 2, title: 'B', description: 'About B. #b'},
};
const A = 'a'.repeat(64), B = 'b'.repeat(64);
const ok = (id) => makeApproval({card: cards[id], sha256: A, artifact: 11, on: '2027-03-01'});
const now = new Date('2027-03-02T00:00:00Z');

test('publish time is 18:00 New York each day, also after the clocks change', () => {
  assert.equal(publishAt(settings, 1), '2027-03-08T23:00:00Z');
  assert.equal(publishAt(settings, 6), '2027-03-13T23:00:00Z');
  assert.equal(publishAt(settings, 7), '2027-03-14T22:00:00Z');
});

test('an approved video gets its own title, caption, file and time', () => {
  assert.deepEqual(plan({settings, cards, approved: {'stick-a': ok('stick-a')}, now}), [
    {id: 'stick-a', day: 1, title: 'A', description: 'About A. #a', publish_at: '2027-03-08T23:00:00Z', artifact: 11, sha256: A},
  ]);
});

test('a video without an approval is never planned', () => {
  assert.deepEqual(plan({settings, cards, approved: {}, now}), []);
});

test('nothing is planned while the channel or the start date is empty', () => {
  const approved = {'stick-a': ok('stick-a')};
  assert.throws(() => plan({settings: {...settings, channel_handle: ''}, cards, approved, now}), /channel_handle is empty/);
  assert.throws(() => plan({settings: {...settings, start_date: ''}, cards, approved, now}), /start_date is empty/);
});

test('a caption changed after the approval stops the run', () => {
  const changed = {...cards, 'stick-a': {...cards['stick-a'], description: 'New words'}};
  assert.throws(() => plan({settings, cards: changed, approved: {'stick-a': ok('stick-a')}, now}), /stick-a: title or caption changed/);
});

test('an approved id with no card stops the run', () => {
  assert.throws(() => plan({settings, cards, approved: {'stick-z': ok('stick-a')}, now}), /stick-z: no title and caption/);
});

test('a publish time that is past or too near stops the run, because YouTube would publish at once', () => {
  const approved = {'stick-a': ok('stick-a')};
  assert.throws(() => plan({settings, cards, approved, now: new Date('2027-03-09T00:00:00Z')}), /stick-a: publish time/);
  assert.throws(() => plan({settings, cards, approved, now: new Date('2027-03-08T22:30:00Z')}), /stick-a: publish time/);
});

test('a video already on the channel is skipped, and at most max_per_run are planned, in day order', () => {
  const approved = {'stick-b': ok('stick-b'), 'stick-a': ok('stick-a')};
  assert.deepEqual(plan({settings, cards, approved, now, onChannel: ['A']}).map((v) => v.id), ['stick-b']);
  assert.deepEqual(plan({settings: {...settings, max_per_run: 1}, cards, approved, now}).map((v) => v.id), ['stick-a']);
});

test('a test upload with the same title does not count as already on the channel', () => {
  const videos = [{id: 'test1', title: 'A'}, {id: 'real1', title: 'B'}];
  assert.deepEqual(titlesOn({...settings, test_videos: ['test1']}, videos), ['B']);
  assert.deepEqual(titlesOn(settings, undefined), []);
});

test('an already scheduled video whose day has passed does not block the next ones', () => {
  const approved = {'stick-a': ok('stick-a'), 'stick-b': ok('stick-b')};
  assert.deepEqual(plan({settings, cards, approved, now: new Date('2027-03-09T01:00:00Z'), onChannel: ['A']}).map((v) => v.id), ['stick-b']);
});

test('only the approved file passes, wherever it comes from', () => {
  const v = {id: 'stick-a', sha256: A};
  checkFile(v, A);
  assert.throws(() => checkFile(v, B), /stick-a: this is not the approved file/);
});

test('only the right channel passes', () => {
  checkChannel(settings, {handle: '@Example', videos: []});
  assert.throws(() => checkChannel(settings, {handle: '@atlastales', videos: []}), /wrong channel: @atlastales/);
  assert.throws(() => checkChannel(settings, {}), /wrong channel/);
});

test('an answer counts only when the video is private with the right time', () => {
  const v = {id: 'stick-a', publish_at: '2027-03-08T23:00:00Z'};
  checkAnswer(v, {id: 'yt1', privacy: 'private', publish_at: '2027-03-08T23:00:00Z'});
  assert.throws(() => checkAnswer(v, {id: 'yt1', privacy: 'unlisted'}), /not private/);
  assert.throws(() => checkAnswer(v, {id: 'yt1', privacy: 'private', publish_at: '2027-03-08T22:00:00Z'}), /publish time/);
  assert.throws(() => checkAnswer(v, {privacy: 'private'}), /no video id/);
});

test('an approval holds the fingerprints of the file and of the caption', () => {
  assert.deepEqual(ok('stick-a'), {sha256: A, artifact: 11, card: cardHash(cards['stick-a']), approved: '2027-03-01'});
  assert.throws(() => makeApproval({card: cards['stick-a'], sha256: 'xyz', on: 'x'}), /sha256/);
  assert.throws(() => makeApproval({card: undefined, sha256: A, on: 'x'}), /no title and caption/);
});

test('the wrong file is never sent', async () => {
  const sent = [];
  const io = {fetch: async () => ({sha: B, file: 'x.mp4'}), send: async (v) => { sent.push(v.id); return {}; }};
  await assert.rejects(uploadOne({id: 'stick-a', sha256: A}, io), /not the approved file/);
  assert.deepEqual(sent, []);
});

test('the private copy is used first, and its real fingerprint is read', async () => {
  const dir = mkdtempSync(join(tmpdir(), 't-'));
  writeFileSync(join(dir, 'stick-a.mp4'), 'video');
  const got = await findFile({id: 'stick-a', artifact: 11}, {dir, artifact: () => assert.fail('the artifact was used')});
  assert.deepEqual(got, {file: join(dir, 'stick-a.mp4'), sha: createHash('sha256').update('video').digest('hex')});
  await assert.rejects(findFile({id: 'stick-b'}, {dir}), /stick-b: no private copy/);
});
