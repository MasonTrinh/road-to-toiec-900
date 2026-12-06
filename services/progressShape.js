// HÌNH DẠNG tiến độ trên Firestore ⇄ hình dạng một buổi mà app dùng để render.
// Không import gì — cố ý, để `node` chạy thẳng trong scripts/test-progress-shape.mjs.
//
// App vẫn nhìn tiến độ theo từng buổi (localStorage và useProgress):
//
//   { vocab: {id: 'known'|'unknown'|null}, star: {id: bool}, listen: {qid: {...}},
//     dictation: {id: [...]}, exams: {attemptId: {...}}, updatedAt }
//
// Nhưng trên Firestore mỗi MỤC là một document phẳng để truy vấn xuyên buổi được:
//
//   progress/{uid}/vocabulary/{wordId} { day, star?, status?, updatedAt }
//   progress/{uid}/answers/{qid}       { day, set, picked, correct, tries, updatedAt }
//   progress/{uid}/exams/{attemptId}   { day, startedAt, attempt, updatedAt }
//   progress/{uid}/days/{slug}         { dictation, updatedAt }   (thứ chỉ dùng trong buổi đó)
//
// Hỏi được ngay: vocabulary where star == true · vocabulary where status == 'unknown' ·
// answers where correct == false · answers where set == 'd1-hw1' · exams orderBy startedAt.
//
// Không xoá doc bao giờ: bỏ sao là `star: false`, "học lại" là `status: null` — bia mộ
// vẫn là một giá trị, nên gộp giữa các máy vẫn đúng (xem features/progress/merge.js).

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Mã bộ câu từ mã câu: "d1-hw1-03" → "d1-hw1". */
export const setOfQuestion = (qid) => String(qid).replace(/-\d+$/, '');

/**
 * Những doc cần ghi để đưa Firestore từ `prev` (bản cloud đang có) lên `next`.
 * Chỉ trả phần KHÁC NHAU: bấm một sao là ghi đúng một doc nhỏ, không phải cả buổi.
 *
 * @returns {{ vocabulary: Object, answers: Object, exams: Object, day: Object|null }}
 *   vocabulary/answers/exams: id → các trường cần ghi (setDoc merge). day: doc buổi hoặc null.
 */
export function diffDay(slug, next = {}, prev = {}) {
  const stamp = next.updatedAt || new Date().toISOString();
  const out = { vocabulary: {}, answers: {}, exams: {}, day: null };

  for (const id of Object.keys(next.vocab || {})) {
    if (!same(next.vocab[id], prev.vocab?.[id]) || !(id in (prev.vocab || {}))) {
      out.vocabulary[id] = { ...out.vocabulary[id], day: slug, status: next.vocab[id] ?? null, updatedAt: stamp };
    }
  }
  for (const id of Object.keys(next.star || {})) {
    if (next.star[id] !== prev.star?.[id]) {
      out.vocabulary[id] = { ...out.vocabulary[id], day: slug, star: Boolean(next.star[id]), updatedAt: stamp };
    }
  }

  for (const [qid, value] of Object.entries(next.listen || {})) {
    if (value && !same(value, prev.listen?.[qid])) {
      out.answers[qid] = {
        day: slug,
        set: setOfQuestion(qid),
        picked: value.picked ?? null,
        correct: Boolean(value.correct),
        tries: value.tries || 0,
        updatedAt: stamp,
      };
    }
  }

  for (const [id, attempt] of Object.entries(next.exams || {})) {
    if (attempt && !same(attempt, prev.exams?.[id])) {
      out.exams[id] = { day: slug, startedAt: attempt.id || id, attempt, updatedAt: stamp };
    }
  }

  if (!same(next.dictation || {}, prev.dictation || {})) {
    out.day = { dictation: next.dictation || {}, updatedAt: stamp };
  }
  return out;
}

/**
 * Dựng lại một buổi từ các doc đọc được. `vocabulary`, `answers`, `exams` là mảng
 * `{ id, ...data }`; `dayDoc` là data của doc buổi hoặc null. Trả null nếu chẳng có gì.
 */
export function assembleDay({ vocabulary = [], answers = [], exams = [], dayDoc = null } = {}) {
  if (!vocabulary.length && !answers.length && !exams.length && !dayDoc) return null;

  const day = { vocab: {}, star: {}, listen: {}, dictation: {}, exams: {} };
  let newest = dayDoc?.updatedAt || '';
  const seen = (stamp) => { if (stamp && stamp > newest) newest = stamp; };

  for (const w of vocabulary) {
    if ('status' in w) day.vocab[w.id] = w.status;
    if ('star' in w) day.star[w.id] = w.star;
    seen(w.updatedAt);
  }
  for (const a of answers) {
    day.listen[a.id] = { picked: a.picked, correct: a.correct, tries: a.tries };
    seen(a.updatedAt);
  }
  for (const e of exams) {
    day.exams[e.attempt?.id || e.id] = e.attempt;
    seen(e.updatedAt);
  }
  if (dayDoc?.dictation) day.dictation = dayDoc.dictation;

  day.updatedAt = newest || new Date().toISOString();
  return day;
}

/** Có doc nào cần ghi không. */
export const isEmptyDiff = (d) =>
  !Object.keys(d.vocabulary).length && !Object.keys(d.answers).length && !Object.keys(d.exams).length && !d.day;
