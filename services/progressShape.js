// HÌNH DẠNG tiến độ trên Firestore ⇄ kho tiến độ phẳng mà app dùng để render.
// Không import gì — cố ý, để `node` chạy thẳng trong scripts/test-progress-shape.mjs.
//
// Mỗi MỤC là một document riêng của người học, khoá theo id của item — KHÔNG theo buổi, nên
// chuyển item sang buổi khác không mất tiến độ:
//
//   progress/{uid}/vocabulary/{wordId}  { status?, statusAt?, star?, starAt?, updatedAt, syncedAt }
//   progress/{uid}/answers/{questionId} { picked, correct, tries, updatedAt, syncedAt }
//   progress/{uid}/dictation/{id}       { lines, updatedAt, syncedAt }
//   progress/{uid}/exams/{attemptId}    { startedAt, attempt, updatedAt, syncedAt }
//
// `updatedAt` là giờ máy lúc sửa (để gộp), `syncedAt` là giờ SERVER lúc ghi (để máy khác chỉ kéo
// phần mới: `where syncedAt > cursor`). Không xoá doc bao giờ: bỏ sao là `star: false`, "học lại"
// là `status: null` — bia mộ vẫn là một giá trị, nên gộp giữa các máy vẫn đúng.
//
// Hỏi được ngay: vocabulary where star == true · vocabulary where status == 'unknown' ·
// answers where correct == false · exams orderBy startedAt.

/** Bucket của kho phẳng → collection trên Firestore. `vocab` và `star` cùng nằm trong doc từ. */
export const COLLECTION_OF = { vocab: 'vocabulary', star: 'vocabulary', listen: 'answers', dictation: 'dictation', exams: 'exams' };
export const COLLECTIONS = ['vocabulary', 'answers', 'dictation', 'exams'];

const split = (key) => {
  const i = key.indexOf('/');
  return [key.slice(0, i), key.slice(i + 1)];
};
const later = (a, b) => (a && b ? (a > b ? a : b) : a || b || '');

/** Mọi khoá của một kho tiến độ: ["vocab/d1-v01", "star/d1-v01", …]. */
export function allKeys(state) {
  return ['vocab', 'star', 'listen', 'dictation', 'exams'].flatMap((bucket) => Object.keys(state[bucket] || {}).map((id) => `${bucket}/${id}`));
}

/**
 * Các doc cần ghi cho những khoá đã sửa: [{ collection, id, data }]. Hai khoá `vocab/x` và `star/x`
 * cùng đi vào MỘT doc từ. Chưa kèm `syncedAt` — service tự thêm giờ server.
 */
export function docsFor(state, keys) {
  const docs = new Map();
  const doc = (collection, id) => {
    const k = `${collection}/${id}`;
    if (!docs.has(k)) docs.set(k, { collection, id, data: {} });
    return docs.get(k).data;
  };

  for (const key of keys) {
    const [bucket, id] = split(key);
    const value = state[bucket]?.[id];
    const at = state.at?.[key] || state.updatedAt || new Date().toISOString();
    if (value === undefined) continue;

    if (bucket === 'vocab') {
      const d = doc('vocabulary', id);
      Object.assign(d, { status: value ?? null, statusAt: at, updatedAt: later(d.updatedAt, at) });
    } else if (bucket === 'star') {
      const d = doc('vocabulary', id);
      Object.assign(d, { star: Boolean(value), starAt: at, updatedAt: later(d.updatedAt, at) });
    } else if (bucket === 'listen') {
      if (!value) continue;
      Object.assign(doc('answers', id), { picked: value.picked ?? null, correct: Boolean(value.correct), tries: value.tries || 0, updatedAt: at });
    } else if (bucket === 'dictation') {
      Object.assign(doc('dictation', id), { lines: value || [], updatedAt: at });
    } else if (bucket === 'exams') {
      if (!value) continue;
      Object.assign(doc('exams', id), { startedAt: value.id || id, attempt: value, updatedAt: at });
    }
  }
  return [...docs.values()];
}

/**
 * Dựng một kho tiến độ (từng phần) từ các doc đọc được: `{ vocabulary: [{id,…}], answers, dictation, exams }`.
 * Mỗi mục mang mốc `at` riêng để gộp đúng khi hai máy sửa hai thứ khác nhau.
 */
export function stateFromDocs({ vocabulary = [], answers = [], dictation = [], exams = [] } = {}) {
  const state = { vocab: {}, star: {}, listen: {}, dictation: {}, exams: {}, at: {}, updatedAt: '' };
  const seen = (stamp) => { state.updatedAt = later(state.updatedAt, stamp); };

  for (const d of vocabulary) {
    if ('status' in d) { state.vocab[d.id] = d.status; state.at[`vocab/${d.id}`] = d.statusAt || d.updatedAt; }
    if ('star' in d) { state.star[d.id] = d.star; state.at[`star/${d.id}`] = d.starAt || d.updatedAt; }
    seen(d.updatedAt);
  }
  for (const d of answers) {
    state.listen[d.id] = { picked: d.picked, correct: d.correct, tries: d.tries };
    state.at[`listen/${d.id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  for (const d of dictation) {
    state.dictation[d.id] = d.lines || [];
    state.at[`dictation/${d.id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  for (const d of exams) {
    const id = d.attempt?.id || d.id;
    state.exams[id] = d.attempt;
    state.at[`exams/${id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  return state;
}

/**
 * Trong số các khoá ứng viên, những khoá THẬT SỰ cần ghi: cloud chưa có, hoặc bản ở máy sửa sau.
 * `local` là kho đã gộp; `remote` là phần vừa kéo về.
 */
export function planPush(local, remote, candidates) {
  return candidates.filter((key) => {
    const [bucket, id] = split(key);
    if (local[bucket]?.[id] === undefined) return false;
    if (remote[bucket]?.[id] === undefined) return true;
    return (local.at?.[key] || '') > (remote.at?.[key] || '');
  });
}
