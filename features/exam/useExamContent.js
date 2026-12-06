'use client';

// Nạp các đề của phòng thi từ Firestore.

import { useEffect, useState } from 'react';
import { fetchExamForms } from './examContent';

export function useExamContent() {
  const [forms, setForms] = useState([]);
  const [source, setSource] = useState('loading');

  useEffect(() => {
    let alive = true;
    fetchExamForms()
      .then((f) => {
        if (!alive) return;
        setForms(f);
        setSource('firestore');
      })
      .catch(() => {
        // Đọc hỏng thì giữ danh sách rỗng.
      });
    return () => {
      alive = false;
    };
  }, []);

  return { forms, source };
}
