'use client';

// Sự kiện đang chạy, do layout (server) đọc từ Firestore rồi đưa xuống. Client dùng
// đúng giá trị server đã dùng để dựng trang, nên không lệch giữa hai bên.

import { createContext, useContext } from 'react';

const EventContext = createContext(null);

export function EventProvider({ event, children }) {
  return <EventContext.Provider value={event ?? null}>{children}</EventContext.Provider>;
}

/** Id sự kiện đang chạy, hoặc null khi không có. */
export const useActiveEvent = () => useContext(EventContext);
