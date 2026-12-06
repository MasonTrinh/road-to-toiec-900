'use client';

// Sổ từ vựng XUYÊN BUỔI: từ có sao, từ cần ôn, hoặc mọi từ của một Phase.
//
// Không tải nội dung từng buổi. Hai nguồn nhỏ:
//   - progress/{uid}/vocabulary: MỘT truy vấn (`star == true`, `status == 'unknown'`) trả đúng
//     những từ cần, kèm buổi chứa chúng. Khách thì quét localStorage.
//   - meta/vocabulary-{phase}: chỉ mục từ cả Phase, một lần đọc, chỉ tải Phase nào có từ cần.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { fetchDayIndex } from '@/features/lesson/api';
import { phaseOf } from '@/features/lesson/phases';
import { readAll, readDay, writeDay } from '@/features/progress/localStore';
import { listVocabularyWhere, saveVocabularyFields } from '@/services/progressService';
import { getVocabularyIndex } from '@/services/vocabularyIndexService';

export const STARRED = 'starred';
export const REVIEW = 'review';

/** Dựng lại bản đồ sao / trạng thái nhớ và buổi của từng từ, từ cloud (nếu có) rồi ghi đè bằng bản ở máy. */
async function loadProgress({ uid, online }) {
  const star = {};
  const vocab = {};
  const dayOf = {};

  if (online) {
    const [starred, unknown] = await Promise.all([
      listVocabularyWhere(uid, 'star', true),
      listVocabularyWhere(uid, 'status', 'unknown'),
    ]);
    for (const d of starred) { star[d.id] = true; dayOf[d.id] = d.day; }
    for (const d of unknown) { vocab[d.id] = 'unknown'; dayOf[d.id] = d.day; }
  }

  // Bản ở máy là bản đang hiển thị ở mọi màn khác, nên nó thắng khi hai bên khác nhau.
  for (const [slug, day] of Object.entries(readAll())) {
    for (const [id, on] of Object.entries(day.star || {})) { star[id] = Boolean(on); dayOf[id] = slug; }
    for (const [id, status] of Object.entries(day.vocab || {})) { vocab[id] = status; dayOf[id] = slug; }
  }
  return { star, vocab, dayOf };
}

export function useVocabularyBook(source) {
  const { uid, anonymous, cloud } = useAuth();
  const online = Boolean(cloud && uid && !anonymous);

  const [state, setState] = useState({ ready: false, error: null, words: [], phases: [] });
  const [progress, setProgress] = useState({ star: {}, vocab: {} });
  const dayOfRef = useRef({});

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, ready: false, error: null }));

    (async () => {
      try {
        const days = await fetchDayIndex();
        const phaseOfDay = Object.fromEntries(days.map((d) => [d.slug, phaseOf(d)]));
        const phases = [...new Set(Object.values(phaseOfDay))].sort((a, b) => a - b);

        const loaded = await loadProgress({ uid, online });
        dayOfRef.current = loaded.dayOf;
        if (!alive) return;
        setProgress({ star: loaded.star, vocab: loaded.vocab });

        let wanted; // các Phase cần tải
        let keep; // điều kiện giữ từ
        if (source === STARRED || source === REVIEW) {
          const pick = source === STARRED ? (id) => loaded.star[id] === true : (id) => loaded.vocab[id] === 'unknown';
          const ids = Object.keys(loaded.dayOf).filter(pick);
          wanted = [...new Set(ids.map((id) => phaseOfDay[loaded.dayOf[id]]).filter(Boolean))];
          const set = new Set(ids);
          keep = (w) => set.has(w.id);
        } else {
          wanted = [source];
          keep = () => true;
        }

        const lists = await Promise.all(wanted.map((phase) => getVocabularyIndex(phase)));
        if (!alive) return;
        const words = lists.flat().filter(keep).sort((a, b) => (a.day === b.day ? a.no - b.no : String(a.day).localeCompare(String(b.day), undefined, { numeric: true })));
        for (const w of words) dayOfRef.current[w.id] = w.day;
        setState({ ready: true, error: null, words, phases });
      } catch (e) {
        if (alive) setState((s) => ({ ...s, ready: true, error: e.message || 'error' }));
      }
    })();

    return () => { alive = false; };
  }, [source, uid, online]);

  /** Ghi một thay đổi vào buổi chứa từ đó: máy trước, rồi cloud (khách thì chỉ máy). */
  const write = useCallback((id, field, value) => {
    const slug = dayOfRef.current[id];
    if (!slug) return;
    const key = field === 'star' ? 'star' : 'vocab';
    const day = readDay(slug);
    writeDay(slug, { ...day, [key]: { ...day[key], [id]: value }, updatedAt: new Date().toISOString() });
    setProgress((p) => ({ ...p, [key]: { ...p[key], [id]: value } }));
    if (online) saveVocabularyFields(uid, slug, id, { [field]: value }).catch((e) => console.warn('[vocabulary] không ghi được lên Firestore:', e.message));
  }, [online, uid]);

  const setStar = useCallback((id, on) => write(id, 'star', Boolean(on)), [write]);
  const setVocab = useCallback((id, status) => write(id, 'status', status), [write]);

  return useMemo(() => ({ ...state, progress, setStar, setVocab }), [state, progress, setStar, setVocab]);
}
