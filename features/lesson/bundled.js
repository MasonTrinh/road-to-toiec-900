// Bộ nội dung BUNDLE SẴN trong repo — nguồn dự phòng khi chưa cấu hình Firestore,
// hoặc khi Firestore đọc lỗi. Nguồn chính xem features/lesson/api.js.
//
// Thêm buổi mới thì đẩy lên Firestore bằng `npm run push-content`; chỉ thêm import
// tĩnh ở đây khi muốn buổi đó chạy được cả lúc offline.

import daysIndex from '@/content/days.json';

import d1day from '@/content/day-1/day.json';
import d1grammar from '@/content/day-1/grammar.json';
import d1theory from '@/content/day-1/theory.json';
import d1vocabulary from '@/content/day-1/vocabulary.json';
import d1translation from '@/content/day-1/translation.json';
import d1listening from '@/content/day-1/listening.json';
import d1pictures from '@/content/day-1/pictures.json';
import d1quiz from '@/content/day-1/quiz.json';

import d2day from '@/content/day-2/day.json';
import d2grammar from '@/content/day-2/grammar.json';
import d2theory from '@/content/day-2/theory.json';
import d2vocabulary from '@/content/day-2/vocabulary.json';
import d2translation from '@/content/day-2/translation.json';
import d2listening from '@/content/day-2/listening.json';

import d3day from '@/content/day-3/day.json';
import d3vocabulary from '@/content/day-3/vocabulary.json';
import d3translation from '@/content/day-3/translation.json';
import d3listening from '@/content/day-3/listening.json';

import d4day from '@/content/day-4/day.json';
import d4vocabulary from '@/content/day-4/vocabulary.json';
import d4theory from '@/content/day-4/theory.json';
import d4exercises from '@/content/day-4/exercises.json';
import d4listening from '@/content/day-4/listening.json';

import d5day from '@/content/day-5/day.json';
import d5vocabulary from '@/content/day-5/vocabulary.json';
import d5theory from '@/content/day-5/theory.json';
import d5listening from '@/content/day-5/listening.json';

import d6day from '@/content/day-6/day.json';
import d6vocabulary from '@/content/day-6/vocabulary.json';
import d6theory from '@/content/day-6/theory.json';
import d6translation from '@/content/day-6/translation.json';
import d6listening from '@/content/day-6/listening.json';

import d7day from '@/content/day-7/day.json';
import d7vocabulary from '@/content/day-7/vocabulary.json';
import d7theory from '@/content/day-7/theory.json';
import d7translation from '@/content/day-7/translation.json';
import d7listening from '@/content/day-7/listening.json';

import d8day from '@/content/day-8/day.json';
import d8vocabulary from '@/content/day-8/vocabulary.json';
import d8theory from '@/content/day-8/theory.json';
import d8listening from '@/content/day-8/listening.json';
import d8exercises from '@/content/day-8/exercises.json';

import d9day from '@/content/day-9/day.json';
import d9vocabulary from '@/content/day-9/vocabulary.json';
import d9theory from '@/content/day-9/theory.json';
import d9exercises from '@/content/day-9/exercises.json';
import d9listening from '@/content/day-9/listening.json';

import { assemble } from './schema';
import d10day from '@/content/day-10/day.json';
import d10vocabulary from '@/content/day-10/vocabulary.json';
import d10theory from '@/content/day-10/theory.json';
import d10exercises from '@/content/day-10/exercises.json';
import d10listening from '@/content/day-10/listening.json';

import d11day from '@/content/day-11/day.json';
import d11vocabulary from '@/content/day-11/vocabulary.json';
import d11theory from '@/content/day-11/theory.json';
import d11exercises from '@/content/day-11/exercises.json';
import d11listening from '@/content/day-11/listening.json';

import d12day from '@/content/day-12/day.json';
import d12vocabulary from '@/content/day-12/vocabulary.json';
import d12theory from '@/content/day-12/theory.json';
import d12exercises from '@/content/day-12/exercises.json';
import d12listening from '@/content/day-12/listening.json';

import d13day from '@/content/day-13/day.json';
import d13vocabulary from '@/content/day-13/vocabulary.json';
import d13theory from '@/content/day-13/theory.json';
import d13exercises from '@/content/day-13/exercises.json';
import d13listening from '@/content/day-13/listening.json';

import d14day from '@/content/day-14/day.json';
import d14vocabulary from '@/content/day-14/vocabulary.json';
import d14theory from '@/content/day-14/theory.json';
import d14exercises from '@/content/day-14/exercises.json';
import d14listening from '@/content/day-14/listening.json';

import d15day from '@/content/day-15/day.json';
import d15vocabulary from '@/content/day-15/vocabulary.json';
import d15theory from '@/content/day-15/theory.json';
import d15exercises from '@/content/day-15/exercises.json';
import d15listening from '@/content/day-15/listening.json';

import d16day from '@/content/day-16/day.json';
import d16vocabulary from '@/content/day-16/vocabulary.json';
import d16theory from '@/content/day-16/theory.json';
import d16exercises from '@/content/day-16/exercises.json';
import d16listening from '@/content/day-16/listening.json';

import d17day from '@/content/day-17/day.json';
import d17vocabulary from '@/content/day-17/vocabulary.json';
import d17theory from '@/content/day-17/theory.json';
import d17listening from '@/content/day-17/listening.json';
import d17exercises from '@/content/day-17/exercises.json';
import d18day from '@/content/day-18/day.json';
import d18vocabulary from '@/content/day-18/vocabulary.json';
import d18theory from '@/content/day-18/theory.json';
import d18listening from '@/content/day-18/listening.json';
import d18exercises from '@/content/day-18/exercises.json';
import d19day from '@/content/day-19/day.json';
import d19vocabulary from '@/content/day-19/vocabulary.json';
import d19theory from '@/content/day-19/theory.json';
import d19listening from '@/content/day-19/listening.json';
import d19exercises from '@/content/day-19/exercises.json';
import d20day from '@/content/day-20/day.json';
import d20vocabulary from '@/content/day-20/vocabulary.json';
import d20theory from '@/content/day-20/theory.json';
import d20listening from '@/content/day-20/listening.json';
import d20exercises from '@/content/day-20/exercises.json';
import d21day from '@/content/day-21/day.json';
import d21vocabulary from '@/content/day-21/vocabulary.json';
import d21theory from '@/content/day-21/theory.json';
import d21listening from '@/content/day-21/listening.json';
import d21exercises from '@/content/day-21/exercises.json';
import d22day from '@/content/day-22/day.json';
import d22vocabulary from '@/content/day-22/vocabulary.json';
import d22theory from '@/content/day-22/theory.json';
import d22listening from '@/content/day-22/listening.json';
import d22exercises from '@/content/day-22/exercises.json';
import d23day from '@/content/day-23/day.json';
import d23vocabulary from '@/content/day-23/vocabulary.json';
import d23theory from '@/content/day-23/theory.json';
import d23listening from '@/content/day-23/listening.json';
import d23exercises from '@/content/day-23/exercises.json';
import d25day from '@/content/day-25/day.json';
import d25vocabulary from '@/content/day-25/vocabulary.json';
import d25theory from '@/content/day-25/theory.json';
import d25listening from '@/content/day-25/listening.json';
import d25exercises from '@/content/day-25/exercises.json';
import d26day from '@/content/day-26/day.json';
import d26vocabulary from '@/content/day-26/vocabulary.json';
import d26theory from '@/content/day-26/theory.json';
import d26listening from '@/content/day-26/listening.json';
import d26exercises from '@/content/day-26/exercises.json';
import d27day from '@/content/day-27/day.json';
import d27vocabulary from '@/content/day-27/vocabulary.json';
import d27theory from '@/content/day-27/theory.json';
import d27listening from '@/content/day-27/listening.json';
import d27exercises from '@/content/day-27/exercises.json';
import d28day from '@/content/day-28/day.json';
import d28vocabulary from '@/content/day-28/vocabulary.json';
import d28theory from '@/content/day-28/theory.json';
import d28listening from '@/content/day-28/listening.json';
import d28exercises from '@/content/day-28/exercises.json';

const REGISTRY = {
  'day-28': { day: d28day, vocabulary: d28vocabulary, theory: d28theory, listening: d28listening, exercises: d28exercises },
  'day-27': { day: d27day, vocabulary: d27vocabulary, theory: d27theory, listening: d27listening, exercises: d27exercises },
  'day-26': { day: d26day, vocabulary: d26vocabulary, theory: d26theory, listening: d26listening, exercises: d26exercises },
  'day-25': { day: d25day, vocabulary: d25vocabulary, theory: d25theory, listening: d25listening, exercises: d25exercises },
  'day-23': { day: d23day, vocabulary: d23vocabulary, theory: d23theory, listening: d23listening, exercises: d23exercises },
  'day-21': { day: d21day, vocabulary: d21vocabulary, theory: d21theory, listening: d21listening, exercises: d21exercises },
  'day-22': { day: d22day, vocabulary: d22vocabulary, theory: d22theory, listening: d22listening, exercises: d22exercises },
  'day-20': { day: d20day, vocabulary: d20vocabulary, theory: d20theory, listening: d20listening, exercises: d20exercises },
  'day-19': { day: d19day, vocabulary: d19vocabulary, theory: d19theory, listening: d19listening, exercises: d19exercises },
  'day-18': { day: d18day, vocabulary: d18vocabulary, theory: d18theory, listening: d18listening, exercises: d18exercises },
  'day-17': { day: d17day, vocabulary: d17vocabulary, theory: d17theory, listening: d17listening, exercises: d17exercises },
  'day-16': {
    day: d16day,
    vocabulary: d16vocabulary,
    theory: d16theory,
    exercises: d16exercises,
    listening: d16listening,
  },
  'day-15': {
    day: d15day,
    vocabulary: d15vocabulary,
    theory: d15theory,
    exercises: d15exercises,
    listening: d15listening,
  },
  'day-14': {
    day: d14day,
    vocabulary: d14vocabulary,
    theory: d14theory,
    exercises: d14exercises,
    listening: d14listening,
  },
  'day-13': {
    day: d13day,
    vocabulary: d13vocabulary,
    theory: d13theory,
    exercises: d13exercises,
    listening: d13listening,
  },
  'day-12': {
    day: d12day,
    vocabulary: d12vocabulary,
    theory: d12theory,
    exercises: d12exercises,
    listening: d12listening,
  },
  'day-11': {
    day: d11day,
    vocabulary: d11vocabulary,
    theory: d11theory,
    exercises: d11exercises,
    listening: d11listening,
  },
  'day-10': {
    day: d10day,
    vocabulary: d10vocabulary,
    theory: d10theory,
    exercises: d10exercises,
    listening: d10listening,
  },
  'day-1': {
    day: d1day,
    grammar: d1grammar,
    theory: d1theory,
    vocabulary: d1vocabulary,
    translation: d1translation,
    listening: d1listening,
    pictures: d1pictures,
    quiz: d1quiz,
  },
  'day-2': {
    day: d2day,
    grammar: d2grammar,
    theory: d2theory,
    vocabulary: d2vocabulary,
    translation: d2translation,
    listening: d2listening,
  },
  'day-3': {
    day: d3day,
    vocabulary: d3vocabulary,
    translation: d3translation,
    listening: d3listening,
  },
  'day-4': {
    day: d4day,
    vocabulary: d4vocabulary,
    theory: d4theory,
    exercises: d4exercises,
    listening: d4listening,
  },
  'day-5': {
    day: d5day,
    vocabulary: d5vocabulary,
    theory: d5theory,
    listening: d5listening,
  },
  'day-6': {
    day: d6day,
    vocabulary: d6vocabulary,
    theory: d6theory,
    translation: d6translation,
    listening: d6listening,
  },
  'day-7': {
    day: d7day,
    vocabulary: d7vocabulary,
    theory: d7theory,
    translation: d7translation,
    listening: d7listening,
  },
  'day-8': {
    day: d8day,
    vocabulary: d8vocabulary,
    theory: d8theory,
    listening: d8listening,
    exercises: d8exercises,
  },
  'day-9': {
    day: d9day,
    vocabulary: d9vocabulary,
    theory: d9theory,
    exercises: d9exercises,
    listening: d9listening,
  },
};

export const bundledDays = daysIndex.days
  .map((slug) => assemble(slug, REGISTRY[slug]))
  .filter(Boolean);

export const getBundledDay = (slug) => bundledDays.find((d) => d.slug === slug);
export const getBundledFiles = (slug) => REGISTRY[slug];
