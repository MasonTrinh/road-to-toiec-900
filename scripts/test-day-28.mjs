import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../features/lesson/schema.js';
import { translate } from '../features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();

const read = (name) => JSON.parse(readFileSync(`content/day-28/${name}.json`, 'utf8'));
const day = assemble('day-28', { day: read('day'), theory: read('theory'), vocabulary: read('vocabulary'), listening: read('listening'), exercises: read('exercises') });

assert.equal(day.no, 27); assert.equal(day.phase, 3); assert.equal(day.sourceDay, 19);
assert.deepEqual(day.collections, ['theory', 'vocabulary', 'listening', 'exercises']);

// Class web full test (2022 Test 10), Drive's Full Test 10 and Test 4 Part 4, then the Chapter 5 lecture talks.
assert.deepEqual(day.listening.map((s) => [s.code, s.part, s.questions.length]),
  [['hw-2022-test-10-p1', 1, 6], ['hw-2022-test-10-p2', 2, 25], ['hw-2022-test-10-p3', 3, 39], ['hw-2022-test-10-p4', 4, 30],
    ['t10-p1', 1, 6], ['t10-p2', 2, 25], ['t10-p3', 3, 39], ['t10-p4', 4, 30], ['t4-p4', 4, 30], ['ch5', 4, 8]]);
const ids = day.listening.flatMap((s) => s.questions.map((q) => q.id));
assert.equal(new Set(ids).size, ids.length);
for (const set of day.listening) {
  for (const q of set.questions) {
    assert.ok(hasMedia(q.audio), q.audio);
    if (q.image) assert.ok(hasMedia(q.image), q.image);
    if (set.mode === 'dictation') { assert.ok(q.transcript, q.id); continue; }
    assert.ok(set.choices.includes(q.answer), q.id);
    // Full Test 10 and Test 4 Part 4 carry the official key from the next day's KEY HW folder; web sets stay AI-answered.
    assert.equal(q.source.answer, /^(?:t10-|t4-p4)/.test(set.code) ? 'drive' : 'ai', q.id);
    assert.ok(q.transcript, q.id);
    if (set.part === 1) assert.ok(q.image, q.id);
    if (set.part >= 3) for (const letter of set.choices) assert.ok(q.options[letter], q.id);
  }
}
const answers = (code) => day.listening.find((s) => s.code === code).questions.map((q) => q.answer).join('');
const web = ['p1', 'p2', 'p3', 'p4'].map((p) => answers(`hw-2022-test-10-${p}`)).join('');
assert.equal(web, 'BACBAD' + 'CABCCBAAABACBBCAAACCBACAC'
  + 'DAAADBABCDABCACBCCADCBACADCBDCCDBDBABBA' + 'BCCCBAADCBDABDCABCDBCBABCCBABB');
const drive = ['p1', 'p2', 'p3', 'p4'].map((p) => answers(`t10-${p}`)).join('');
assert.equal(drive, 'CADCCD' + 'ABACCBABCBCCBCCBAABABACAA'
  + 'AABACADBBBDCCCAACACDBABBCBBADBACABACBAC' + 'CADBACDBAACAADBDDBCBCDBCADBDCC');
assert.equal(answers('t4-p4'), 'CDBDDBBCCDACACCDBBCCBDABCBBDCA');
// Full Test 10 is cut into one clip per Part 1–2 question and one per Part 3–4 conversation or talk.
const test10 = day.listening.filter((s) => s.code.startsWith('t10-')).flatMap((s) => s.questions);
assert.equal(new Set(test10.map((q) => q.audio)).size, 6 + 25 + 13 + 10);
// Part 3–4 transcripts keep only the talk: the read-out questions are cut off.
for (const q of day.listening.filter((s) => s.part >= 3 && s.mode === 'choice').flatMap((s) => s.questions)) {
  assert.ok(!/\b(?:number|#)\s*\d{2,3}\b|refer to the following/i.test(q.transcript), q.id);
}
// The lecture key has transcripts but no question texts, so the talks are dictation only.
assert.ok(day.listening.find((s) => s.code === 'ch5').questions.every((q) => q.source.transcript === 'drive'));

const sets = day.exercises.map((s) => [s.code, s.part, s.questions.length]);
assert.deepEqual(sets, [['read1', 7, 2], ['read2', 7, 5], ['read3', 7, 5], ['read4', 7, 5],
  ['read5', 7, 5], ['read6', 7, 5], ['read7', 7, 5], ['read8', 7, 5]]);
for (const q of day.exercises.flatMap((s) => s.questions)) {
  assert.ok(Object.keys(q.options).includes(q.answer), q.id); assert.ok(q.vi && q.explain && q.passage?.text, q.id);
  assert.equal(q.source.answer, 'ai', q.id);
}

assert.equal(day.vocabulary.length, 26);
assert.ok(day.vocabulary.every((w) => w.group === 'Topic 10 — Cuisine & Leisure' && w.voice?.us && w.voice?.uk && w.meaningVi));
for (const w of day.vocabulary) { assert.ok(hasMedia(w.voice.us), w.id); assert.ok(hasMedia(w.voice.uk), w.id); }

for (const label of ['Day 19 — homework', '2022 Test 10 — Part 3', 'Full Test 10 — Part 1', 'Class listening — Chapter 5 talks',
  'Topic 10 — Cuisine & Leisure', 'Self-practice listening']) {
  for (const locale of ['vi', 'zh', 'ko']) assert.notEqual(translate(locale, label), label, `${locale}: ${label}`);
}

console.log(`✓ Day 28: ${ids.length} listening questions (100 web full test, 130 Drive homework, 8 lecture talks), ` +
  `${day.exercises.reduce((n, s) => n + s.questions.length, 0)} Part 7 reading questions, ` +
  `${day.vocabulary.length} cuisine and leisure words with both voices`);
