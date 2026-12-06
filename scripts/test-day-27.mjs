import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../features/lesson/schema.js';
import { translate } from '../features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();

const read = (name) => JSON.parse(readFileSync(`content/day-27/${name}.json`, 'utf8'));
const day = assemble('day-27', { day: read('day'), theory: read('theory'), vocabulary: read('vocabulary'), listening: read('listening'), exercises: read('exercises') });

assert.equal(day.no, 26); assert.equal(day.phase, 3); assert.equal(day.sourceDay, 18);
assert.deepEqual(day.collections, ['theory', 'vocabulary', 'listening', 'exercises']);

// Class web homework (2020 Test 2 Part 3/4, WORD - DAY 8 dictation), then Drive's Full Test 4 and Test 2 Part 4.
assert.deepEqual(day.listening.map((s) => [s.code, s.part, s.questions.length]),
  [['hw-2020-test-2-p3', 3, 39], ['hw-2020-test-2-p4', 4, 30], ['words', 1, 50],
    ['t4-p1', 1, 6], ['t4-p2', 2, 25], ['t4-p3', 3, 39], ['t4-p4', 4, 30], ['t2-p4', 4, 30]]);
const ids = day.listening.flatMap((s) => s.questions.map((q) => q.id));
assert.equal(new Set(ids).size, ids.length);
for (const set of day.listening) {
  for (const q of set.questions) {
    assert.ok(hasMedia(q.audio), q.audio);
    if (q.image) assert.ok(hasMedia(q.image), q.image);
    if (set.mode === 'dictation') { assert.ok(q.transcript && q.transcriptVi, q.id); continue; }
    assert.ok(set.choices.includes(q.answer), q.id);
    assert.equal(q.source.answer, 'ai', q.id);
    if (set.part === 1) assert.ok(q.image, q.id);
    if (set.part >= 3) for (const letter of set.choices) assert.ok(q.options[letter], q.id);
  }
}
const answers = (code) => day.listening.find((s) => s.code === code).questions.map((q) => q.answer).join('');
// 2020 Test 2 Part 3 is the same web test as Day 24's; the AI answers agree on all 39.
assert.equal(answers('hw-2020-test-2-p3'), 'BABABDDBCCDCADAACACADBCDDACBCDBCABBDBDA');
assert.equal(answers('hw-2020-test-2-p4'), 'BDABCABAADACAACCADBDCAABBBDACB');
assert.equal(answers('t4-p1') + answers('t4-p2'), 'BCBADB' + 'CCCABBAABCBBBCBBABCACBBAB');
// Three words whisper misheard are fixed from the site's Vietnamese meaning.
const words = day.listening.find((s) => s.code === 'words').questions;
assert.deepEqual([31, 34, 49].map((no) => words[no - 1].transcript), ['patron', 'proceed', 'tune']);
// Full Test 4 is cut into one clip per Part 1–2 question and one per Part 3–4 conversation or talk.
const test4 = day.listening.filter((s) => s.code.startsWith('t4-')).flatMap((s) => s.questions);
assert.equal(new Set(test4.map((q) => q.audio)).size, 6 + 25 + 13 + 10);

const sets = day.exercises.map((s) => [s.code, s.part, s.questions.length]);
assert.deepEqual(sets, [['web6', 6, 16], ['read1', 7, 2], ['read2', 7, 5], ['read3', 7, 5], ['read4', 7, 5],
  ['read5', 7, 5], ['read6', 7, 5], ['read7', 7, 5], ['read8', 7, 5]]);
for (const q of day.exercises.flatMap((s) => s.questions)) {
  assert.ok(Object.keys(q.options).includes(q.answer), q.id); assert.ok(q.vi && q.explain && q.passage?.text, q.id);
  assert.equal(q.source.answer, 'ai', q.id);
}
const web6 = day.exercises.find((s) => s.code === 'web6').questions;
assert.equal(web6.map((q) => q.answer).join(''), 'ADBBDCACCBABDCDA');
assert.ok(web6.every((q) => q.passage.text.includes(`(${q.no})`)), 'Part 6 passage shows its blank');

assert.equal(day.vocabulary.length, 26);
assert.ok(day.vocabulary.every((w) => w.group === 'Topic 09 — Real Estate & Banking' && w.voice?.us && w.voice?.uk && w.meaningVi));
for (const w of day.vocabulary) { assert.ok(hasMedia(w.voice.us), w.id); assert.ok(hasMedia(w.voice.uk), w.id); }

for (const label of ['Day 18 — homework', '2020 Test 2 — Part 3', '2020 Test 2 — Part 6', 'Grammar']) {
  for (const locale of ['vi', 'zh', 'ko']) assert.notEqual(translate(locale, label), label, `${locale}: ${label}`);
}

console.log(`✓ Day 27: ${ids.length} listening questions (69 web homework, 50 dictation words, 160 Drive homework), ` +
  `${day.exercises.reduce((n, s) => n + s.questions.length, 0)} reading questions (16 Part 6 web, 37 Part 7), ` +
  `${day.vocabulary.length} real-estate and banking words with both voices`);
