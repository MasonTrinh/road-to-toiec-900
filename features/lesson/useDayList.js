'use client';

// Nội dung đầy đủ của các buổi được hỏi — trang chủ chỉ truyền slug của Phase đang
// mở (tối đa 10 buổi), không tải cả khoá. Buổi đã tải thì nhớ lại, đổi qua lại giữa
// các Phase không tải lần hai.
// Tách khỏi DayProvider vì đây là chuyện của trang chủ, không phải của một buổi.

import { useEffect, useRef, useState } from 'react';
import { fetchDay } from './api';

export function useDayList(slugs) {
  const cache = useRef(new Map());
  const [, refresh] = useState(0);
  const key = slugs ? slugs.join(',') : '';

  useEffect(() => {
    if (!slugs) return undefined;
    const missing = slugs.filter((slug) => !cache.current.has(slug));
    if (!missing.length) return undefined;

    let alive = true;
    Promise.all(missing.map(async (slug) => [slug, await fetchDay(slug)])).then((loaded) => {
      if (!alive) return;
      for (const [slug, day] of loaded) cache.current.set(slug, day);
      refresh((n) => n + 1);
    });
    return () => {
      alive = false;
    };
    // `slugs` đổi danh tính mỗi lần vẽ; `key` mới là thứ nói "đổi sang Phase khác".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const ready = Boolean(slugs) && slugs.every((slug) => cache.current.has(slug));
  const days = ready ? slugs.map((slug) => cache.current.get(slug)).filter(Boolean) : [];
  return { days, loading: !ready };
}
