import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../features/lesson/schema.js';
import { translate } from '../features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();

const read = (name) => JSON.parse(readFileSync(`content/day-26/${name}.json`, 'utf8'));
const day = assemble('day-26', { day: read('day'), theory: read('theory'), vocabulary: read('vocabulary'), listening: read('listening'), exercises: read('exercises') });

assert.equal(day.no, 25); assert.equal(day.phase, 3); assert.equal(day.sourceDay, 17);
assert.deepEqual(day.collections, ['theory', 'vocabulary', 'listening', 'exercises']);

// Class web homework (2023 Test 9 Part 3/4), Drive's Test 8 Part 1/2 and Test 1/2 Part 4, then the Part 4 lecture.
assert.deepEqual(day.listening.map((s) => [s.code, s.part, s.questions.length]),
  [['hw-2023-test-9-p3', 3, 39], ['hw-2023-test-9-p4', 4, 30], ['t8-p1', 1, 6], ['t8-p2', 2, 25],
    ['t1-p4', 4, 30], ['t2-p4', 4, 30], ['lecture', 4, 24]]);
const ids = day.listening.flatMap((s) => s.questions.map((q) => q.id));
assert.equal(new Set(ids).size, ids.length);
for (const set of day.listening) {
  for (const q of set.questions) {
    assert.ok(hasMedia(q.audio), q.audio);
    if (q.image) assert.ok(hasMedia(q.image), q.image);
    assert.ok(set.choices.includes(q.answer), q.id);
    assert.equal(q.source.answer, set.code.startsWith('hw-') ? 'ai' : 'drive', q.id);
    if (set.part === 1) assert.ok(q.image, q.id);
    if (set.part >= 3) for (const letter of set.choices) assert.ok(q.options[letter], q.id);
  }
}
for (const code of ['hw-2023-test-9-p3', 'hw-2023-test-9-p4']) {
  for (const q of day.listening.find((s) => s.code === code).questions) assert.equal(Boolean(q.image), /graphic/i.test(q.question), q.id);
}
const answers = (code) => day.listening.find((s) => s.code === code).questions.map((q) => q.answer).join('');
assert.equal(answers('hw-2023-test-9-p3').slice(30), 'BCABCDBCC');
assert.equal(answers('hw-2023-test-9-p4').slice(-4), 'ACAC');
// Lecture: the class key in CHAPTER 1.docx and Key.txt, eight talks cut from one recording.
assert.equal(answers('lecture'), 'BCABDCBCABADCABBABADCDBA');
const lecture = day.listening.find((s) => s.code === 'lecture').questions;
assert.equal(new Set(lecture.map((q) => q.audio)).size, 8);
assert.ok(lecture.every((q) => q.transcript && q.source.transcript === 'drive'));
// Drive homework: the DAY 18 Key homework folder is the class key (Test 2 Part 4 corrected 95 and 96)
// and holds the official Part 4 transcripts, except Test 1 talk 92-94, which stays whisper.
assert.equal(answers('t8-p1') + answers('t8-p2'), 'CCADBB' + 'CCBACABBAACABACABCCACACBA');
assert.equal(answers('t1-p4'), 'BCDABCCADDCADBBCBADABADDDABBCA');
assert.equal(answers('t2-p4'), 'CCBBADDCCBBCCABACBCDACABBABBAC');
for (const code of ['t1-p4', 't2-p4']) {
  for (const q of day.listening.find((s) => s.code === code).questions) {
    assert.equal(q.source.transcript, code === 't1-p4' && q.no >= 92 && q.no <= 94 ? 'whisper' : 'drive', q.id);
  }
}

const sets = day.exercises.map((s) => [s.code, s.part, s.questions.length]);
assert.deepEqual(sets, [['web5', 5, 30], ['web6', 6, 16], ['nadj1', 5, 20], ['nadj2', 5, 20],
  ['read1', 7, 2], ['read2', 7, 5], ['read3', 7, 5], ['read4', 7, 5], ['read5', 7, 5], ['read6', 7, 5], ['read7', 7, 5], ['read8', 7, 5]]);
const exercise = (code) => day.exercises.find((s) => s.code === code).questions;
for (const q of day.exercises.flatMap((s) => s.questions)) {
  assert.ok(Object.keys(q.options).includes(q.answer), q.id); assert.ok(q.vi && q.explain, q.id);
}
assert.equal(exercise('web5').map((q) => q.answer).join(''), 'BBCAADACDCCADAADACBCABCDBDABDA');
assert.equal(exercise('web6').map((q) => q.answer).join(''), 'ACDAABCDCBBAABCD');
assert.ok(exercise('web6').every((q) => q.passage.text.includes(`(${q.no})`)), 'Part 6 passage shows its blank');
// Grammar key: the bold option in GRAMMAR KEY N ADJ ADV.docx.
assert.equal([...exercise('nadj1'), ...exercise('nadj2')].map((q) => q.answer).join(''), 'BDACABCBBBCAAABCADBDBDDBBBDCCDACBBACCDDB');
assert.ok([...exercise('nadj1'), ...exercise('nadj2')].every((q) => q.source.answer === 'drive'));
// Part 7 Unit 2: the highlighted key PDF in Key homework.
assert.equal(day.exercises.filter((s) => s.part === 7).flatMap((s) => s.questions).map((q) => q.answer).join(''),
  'ABACDCBBDBCAABCDCDBDACDBDCDBCBADCABAB');
assert.ok(day.exercises.filter((s) => s.part === 7).flatMap((s) => s.questions).every((q) => q.source.answer === 'drive' && q.passage.text));

assert.equal(day.vocabulary.length, 24);
assert.ok(day.vocabulary.every((w) => w.group === 'Topic 09 — Real Estate & Banking' && w.voice?.us && w.voice?.uk && w.meaningVi));
for (const w of day.vocabulary) { assert.ok(hasMedia(w.voice.us), w.id); assert.ok(hasMedia(w.voice.uk), w.id); }

for (const label of ['Day 17 — homework', '2023 Test 9 — Part 4', 'Topic 09 — Real Estate & Banking']) {
  for (const locale of ['vi', 'zh', 'ko']) assert.notEqual(translate(locale, label), label, `${locale}: ${label}`);
}

console.log(`✓ Day 26: ${ids.length} listening questions (69 web homework, 91 Drive homework, 24 lecture with the class key), ` +
  `${day.exercises.reduce((n, s) => n + s.questions.length, 0)} reading questions (Part 5–6 web, 40 grammar, 37 Part 7 with the class key), ` +
  `${day.vocabulary.length} real-estate words with both voices`);
