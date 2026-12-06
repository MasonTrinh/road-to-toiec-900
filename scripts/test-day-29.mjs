import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../features/lesson/schema.js';
import { translate } from '../features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();

const read = (name) => JSON.parse(readFileSync(`content/day-29/${name}.json`, 'utf8'));
const day = assemble('day-29', { day: read('day'), theory: read('theory'), vocabulary: read('vocabulary'), listening: read('listening'), exercises: read('exercises') });

assert.equal(day.no, 28); assert.equal(day.phase, 3); assert.equal(day.sourceDay, 20);
assert.deepEqual(day.collections, ['theory', 'vocabulary', 'listening', 'exercises']);

// Class web 2023 Test 6 (Parts 1–3 reused from days 22–23, Part 4 new), Drive Full Test 1, Test 5 Part 4, Chapter 6 lecture.
assert.deepEqual(day.listening.map((s) => [s.code, s.part, s.questions.length]),
  [['hw-2023-test-6-p1', 1, 6], ['hw-2023-test-6-p2', 2, 25], ['hw-2023-test-6-p3', 3, 39], ['hw-2023-test-6-p4', 4, 30],
    ['t1-p1', 1, 6], ['t1-p2', 2, 25], ['t1-p3', 3, 39], ['t1-p4', 4, 30], ['t5-p4', 4, 30], ['ch6', 4, 8]]);
const ids = day.listening.flatMap((s) => s.questions.map((q) => q.id));
assert.equal(new Set(ids).size, ids.length);
assert.ok(ids.every((id) => id.startsWith('d29-')));
for (const set of day.listening) {
  for (const q of set.questions) {
    assert.ok(hasMedia(q.audio), q.audio);
    if (q.image) assert.ok(hasMedia(q.image), q.image);
    if (set.mode === 'dictation') { assert.ok(q.transcript, q.id); continue; }
    assert.ok(set.choices.includes(q.answer), q.id);
    assert.equal(q.source.answer, 'ai', q.id);
    if (set.part === 1) assert.ok(q.image, q.id);
    if (set.part >= 3) for (const letter of set.choices) assert.ok(q.options[letter], q.id);
    if (set.part >= 3 && set.code !== 'hw-2023-test-6-p3') assert.ok(q.transcript, q.id);
  }
}
const answers = (code) => day.listening.find((s) => s.code === code).questions.map((q) => q.answer).join('');
assert.equal(answers('hw-2023-test-6-p4'), 'DBCACDCBACDDDBABADCACDBAADDBAB');
assert.equal(answers('t1-p1'), 'BDBCAA');
assert.equal(answers('t1-p2'), 'ACBACABBCCBCABCBCCBBAACAA');
assert.equal(answers('t1-p3'), 'DADBADABBCBDCBBBDCDCDADDBDADCCCBCBDAACB');
assert.equal(answers('t1-p4'), 'ABDBDDDCAAADCBABCBCBDDCCACCAAC');
assert.equal(answers('t5-p4'), 'ABBABDDBCDCBDDBDCBBBBDBACDACAA');
// The class web full test has graphics on Q97–98; Test 1 on Q64, 66, 69, 96, 99; Test 5 on Q96, 99.
const withImage = (code) => day.listening.find((s) => s.code === code).questions.filter((q) => q.image).map((q) => q.no);
assert.deepEqual(withImage('hw-2023-test-6-p4'), [97, 98]);
assert.deepEqual([...withImage('t1-p3'), ...withImage('t1-p4')], [64, 66, 69, 96, 99]);
assert.deepEqual(withImage('t5-p4'), [96, 99]);
// Full Test 1 is cut into one clip per Part 1–2 question and one per Part 3–4 conversation or talk.
const test1 = day.listening.filter((s) => s.code.startsWith('t1-')).flatMap((s) => s.questions);
assert.equal(new Set(test1.map((q) => q.audio)).size, 6 + 25 + 13 + 10);
// Part 3–4 transcripts keep only the talk: the read-out questions are cut off.
for (const q of day.listening.filter((s) => s.part >= 3 && s.mode === 'choice').flatMap((s) => s.questions)) {
  if (typeof q.transcript !== 'string') continue;
  assert.ok(!/\b(?:number|#)\s*\d{2,3}\b|refer to the following/i.test(q.transcript), q.id);
}
// The lecture key has transcripts but no question texts, so the talks are dictation only.
const ch6 = day.listening.find((s) => s.code === 'ch6');
assert.ok(ch6.questions.every((q) => q.source.transcript === 'drive'));
assert.ok(!/\b(?:M-Au|W-Br|M-Cn|W-Am)\b/.test(ch6.questions.map((q) => q.transcript).join(' ')));

const sets = day.exercises.map((s) => [s.code, s.part, s.questions.length]);
assert.deepEqual(sets, [['adj1', 5, 20], ['adj2', 5, 20], ['read1', 7, 2], ['read2', 7, 5], ['read3', 7, 5], ['read4', 7, 5],
  ['read5', 7, 5], ['read6', 7, 5], ['read7', 7, 5], ['read8', 7, 5]]);
for (const q of day.exercises.flatMap((s) => s.questions)) {
  assert.ok(Object.keys(q.options).includes(q.answer), q.id); assert.ok(q.vi && q.explain, q.id);
  assert.equal(q.source.answer, 'ai', q.id);
}
for (const q of day.exercises.filter((s) => s.part === 7).flatMap((s) => s.questions)) assert.ok(q.passage?.text, q.id);

assert.equal(day.vocabulary.length, 25);
assert.ok(day.vocabulary.every((w) => w.group === 'Hard words — Part 7 Unit 5 and listening' && w.voice?.us && w.voice?.uk && w.meaningVi));
for (const w of day.vocabulary) { assert.ok(hasMedia(w.voice.us), w.id); assert.ok(hasMedia(w.voice.uk), w.id); }

for (const label of ['Day 20 — homework', '2023 Test 6 — Part 4', 'Full Test 1 — Part 1', 'Test 5 — Part 4',
  'Class listening — Chapter 6 talks', 'Hard words — Part 7 Unit 5 and listening', 'Part 5 — Adjectives and word forms 1–20']) {
  for (const locale of ['vi', 'zh', 'ko']) assert.notEqual(translate(locale, label), label, `${locale}: ${label}`);
}

console.log(`✓ Day 29: ${ids.length} listening questions (100 web full test, 100 Drive Test 1, 30 Drive Test 5 Part 4, 8 lecture talks), ` +
  `${day.exercises.reduce((n, s) => n + s.questions.length, 0)} Part 5 and Part 7 questions, ` +
  `${day.vocabulary.length} hard words with both voices`);
