'use client';

// Tuỳ chọn gắn với NGƯỜI HỌC chứ không gắn với trình duyệt: Phase đang học, ngôn
// ngữ, bảng màu. Người đã đăng nhập thì lưu ở `customer/{uid}`, nên đổi máy vẫn thấy
// đúng như cũ.
//
// CHƯA ĐĂNG NHẬP (phiên ẩn danh) thì CHỈ lưu ở máy, không chạm Firestore: mỗi trình
// duyệt đẻ một uid ẩn danh riêng nên doc ghi lên chỉ là rác không ai dùng lại. Đăng nhập
// xong mới đẩy tuỳ chọn đang có ở máy lên tài khoản (xem effect nạp doc bên dưới).
//
// Bản ở máy (localStorage / cookie) luôn giữ làm BỘ ĐỆM: server cần cookie để dựng
// trang đúng ngôn ngữ và màu ngay lần vẽ đầu, và trang chủ cần biết Phase ngay mà
// không đợi mạng. Cloud là nguồn đúng — khi doc về thì nó thắng bản ở máy.
//
// GHI RẤT ÍT, và chỉ ở đúng chỗ người học ra quyết định, không ở effect nào cả:
//   · Phase — `setLastPhase`, gọi khi bấm tab Phase, và chỉ ghi khi giá trị đổi
//   · ngôn ngữ, bảng màu — `savePreference`, gọi từ hộp Cài đặt khi chọn
// Bấm vào một buổi KHÔNG ghi gì: buổi nào cũng nằm trong Phase đang mở, đã được
// lưu từ lúc chọn tab.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLanguage } from '@/features/language/LanguageProvider';
import { validLanguage } from '@/features/language/translate';
import { applyPalette, currentPalette, paletteOf, PALETTES } from '@/features/appearance/palettes';
import { getCustomer, saveCustomer } from '@/services/customerService';

const CACHE_KEY = 'toeic900:customer';
const CustomerContext = createContext(null);

const validPhase = (n) => Number.isInteger(n) && n >= 1 && n <= 99;
const validPalette = (id) => PALETTES.some((p) => p.id === id);

function readCache() {
  try {
    const phase = JSON.parse(window.localStorage.getItem(CACHE_KEY) || '{}').lastPhase;
    return validPhase(phase) ? phase : null;
  } catch {
    return null;
  }
}
function writeCache(phase) {
  try {
    if (phase) window.localStorage.setItem(CACHE_KEY, JSON.stringify({ lastPhase: phase }));
    else window.localStorage.removeItem(CACHE_KEY);
  } catch { /* Chỉ là bộ đệm — mất cũng không sao. */ }
}

export function CustomerProvider({ children }) {
  const { uid, anonymous, ready: authReady, cloud } = useAuth();
  const { locale, setLocale } = useLanguage();

  const [lastPhase, setLastPhaseState] = useState(null);
  const [cacheRead, setCacheRead] = useState(false);

  // Giá trị mới nhất cho closure bất đồng bộ, không phải dựng lại effect.
  const phaseRef = useRef(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  // Người học đã tự chọn Phase ở lượt mở này: doc cloud về muộn thì không được đè lên.
  const touched = useRef(false);
  const lastUid = useRef(null);

  useEffect(() => {
    const cached = readCache();
    phaseRef.current = cached;
    setLastPhaseState(cached);
    setCacheRead(true);
  }, []);

  const forgetPhase = useCallback(() => {
    phaseRef.current = null;
    touched.current = false;
    setLastPhaseState(null);
    writeCache(null);
  }, []);

  // Nạp doc của người học khi biết là ai và đã đăng nhập thật. Đổi người hoặc đăng
  // xuất thì bỏ Phase của người cũ trước.
  useEffect(() => {
    if (!cloud || !authReady || !uid) return undefined;

    if (anonymous) {
      if (lastUid.current) forgetPhase(); // vừa đăng xuất
      lastUid.current = null;
      return undefined;
    }

    if (lastUid.current && lastUid.current !== uid) forgetPhase();
    lastUid.current = uid;

    let alive = true;
    getCustomer(uid)
      .then((doc) => {
        if (!alive) return;
        const seed = {};

        if (doc && validLanguage(doc.locale)) {
          if (doc.locale !== localeRef.current) setLocale(doc.locale);
        } else {
          seed.locale = localeRef.current;
        }

        if (doc && validPalette(doc.palette)) applyPalette(doc.palette);
        else seed.palette = paletteOf(currentPalette());

        if (doc && validPhase(doc.lastPhase)) {
          if (!touched.current) {
            phaseRef.current = doc.lastPhase;
            setLastPhaseState(doc.lastPhase);
            writeCache(doc.lastPhase);
          }
        } else if (phaseRef.current) {
          seed.lastPhase = phaseRef.current;
        }

        // Người học mới (hoặc doc cũ chưa có tuỳ chọn): đẩy bản ở máy lên MỘT lần.
        if (Object.keys(seed).length) saveCustomer(uid, seed).catch(() => {});
      })
      .catch((e) => console.warn('[customer] không đọc được tuỳ chọn:', e.message));

    return () => {
      alive = false;
    };
  }, [cloud, authReady, uid, anonymous, setLocale, forgetPhase]);

  const savePreference = useCallback((patch) => {
    if (!cloud || !uid || anonymous) return; // chưa đăng nhập: chỉ lưu ở máy
    saveCustomer(uid, patch).catch((e) => console.warn('[customer] không ghi được tuỳ chọn:', e.message));
  }, [cloud, uid, anonymous]);

  const setLastPhase = useCallback((phase) => {
    if (!validPhase(phase)) return;
    touched.current = true;
    if (phase === phaseRef.current) return; // không đổi thì không ghi
    phaseRef.current = phase;
    setLastPhaseState(phase);
    writeCache(phase);
    savePreference({ lastPhase: phase });
  }, [savePreference]);

  const value = useMemo(
    () => ({ lastPhase, ready: cacheRead, setLastPhase, savePreference }),
    [lastPhase, cacheRead, setLastPhase, savePreference],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer phải nằm trong <CustomerProvider>');
  return ctx;
}
