'use client';

// Cảnh Hà Giang — theme theo chủ đề du lịch, không gắn ngày lễ nào.
//
// Hai nguồn hình, mỗi nguồn làm đúng việc của nó:
//   - Núi đá, đường đèo, ruộng bậc thang, hoa tam giác mạch: SVG vẽ ở đây. Đó là
//     những mảng bóng, không phải nhân vật, và trên lottiefiles.com không có núi
//     đá tai mèo — chỉ có núi tuyết kiểu Alps, đặt vào là sai chỗ.
//   - Cô gái chạy xe máy, mây, đàn chim: Lottie do hoạ sĩ vẽ, đã qua
//     `node scripts/prep-lottie.mjs ha-giang` để đổi màu.
//
// MỘT tầng duy nhất ở z-index -1, nằm SAU mọi nội dung, như 20/10.
// Trang trí thuần: không đọc tiến độ, không biết TOEIC là gì — nên nó ở `shared/`.

import { MEDIA_BASE } from '@/shared/lib/media';
import { LottiePiece } from '@/shared/ui/molecules/LottiePiece';

const A = `${MEDIA_BASE}event/ha-giang`;

/**
 * Mây sương trôi ngang nửa trên.
 *
 * [y vh, rộng px, thời lượng s, độ trễ s, độ mờ]
 *
 * Tất cả đứng yên ở một khung Lottie: file gốc chỉ phập phồng tại chỗ, còn việc
 * trôi giao cho CSS. `--delay` âm để ngay khung đầu trời đã có mây ở đủ mọi chỗ.
 */
const CLOUDS = [
  [3, 220, 150, -20, 0.95],
  [11, 150, 190, -95, 0.75],
  [19, 260, 170, -140, 0.9],
  [7, 120, 210, -60, 0.6],
  [24, 180, 160, -10, 0.7],
];

// Ba lớp núi, xa đến gần: [tâm x, độ cao đỉnh y, nửa bề ngang chân núi].
// Toạ độ trong viewBox 1440 × 320, gốc ở trên. Núi đá Hà Giang là những khối
// chóp tròn dốc đứng đứng sát nhau, nên chân núi hẹp và đỉnh cao.
const FAR = [[40, 92, 120], [210, 60, 130], [380, 104, 110], [540, 52, 140], [720, 96, 120], [880, 70, 130], [1060, 40, 150], [1230, 88, 120], [1400, 58, 130]];
const MID = [[110, 150, 120], [300, 118, 140], [520, 160, 110], [690, 128, 130], [900, 150, 120], [1090, 112, 140], [1290, 146, 120], [1460, 130, 120]];
const BASE = 320;

/** Nối các chóp núi thành một đường viền kín. Đỉnh tròn, sườn dốc — hai điểm
 *  điều khiển kéo sườn lên gần thẳng đứng rồi mới bo ở đỉnh. */
function ridge(peaks, base) {
  let d = `M-40 ${base} L${peaks[0][0] - peaks[0][2]} ${base}`;
  for (const [x, top, half] of peaks) {
    d += ` C${x - half * 0.45} ${base} ${x - half * 0.42} ${top} ${x} ${top}`;
    d += ` C${x + half * 0.42} ${top} ${x + half * 0.45} ${base} ${x + half} ${base}`;
  }
  return `${d} L1480 ${base} Z`;
}

/** Số giả ngẫu nhiên có hạt giống cố định: server và trình duyệt rải hoa y hệt
 *  nhau, không lệch khi hydrate. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Hoa tam giác mạch (hồng) và cải (vàng) rải trên đồi gần. */
const FLOWERS = (() => {
  const rnd = seeded(42);
  return Array.from({ length: 150 }, () => {
    const x = rnd() * 1440;
    // Dày ở chân đồi, thưa dần lên sườn.
    const y = 262 + Math.pow(rnd(), 0.7) * 56;
    return { x: Math.round(x), y: Math.round(y), r: 1.6 + rnd() * 2.2, yellow: rnd() < 0.22 };
  });
})();

const FAR_D = ridge(FAR, BASE);
const MID_D = ridge(MID, BASE);

export function HaGiangScene() {
  return (
    <div className="event-overlay" aria-hidden="true">
      {CLOUDS.map(([y, w, dur, delay, op], i) => (
        <LottiePiece
          key={i}
          src={`${A}/cloud.json`}
          className="ev-hg-cloud"
          style={{ '--y': `${y}vh`, '--w': `${w}px`, '--dur': `${dur}s`, '--delay': `${delay}s`, '--op': op }}
          still
          rest={0.3 + (i % 3) * 0.2}
        />
      ))}

      <LottiePiece src={`${A}/birds.json`} className="ev-hg-birds" speed={0.6} />

      {/* Màn che đặt TRƯỚC núi: nó làm mờ mây với chim ở chỗ có chữ, còn dãy núi
          vẽ sau nên giữ nguyên màu. Núi đã pha rất nhạt nên chữ trên nó vẫn đọc
          được. */}
      <div className="ev-veil" />

      <svg className="ev-hg-mountains" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice">
        <path d={FAR_D} className="ev-hg-far" />
        <path d={MID_D} className="ev-hg-mid" />
        {/* Đèo Mã Pì Lèng: một đường uốn lượn vắt qua sườn núi giữa. */}
        <path
          className="ev-hg-road"
          d="M-20 250 C120 230 180 270 300 236 S470 196 560 228 S760 262 860 220 S1060 196 1160 232 S1360 250 1460 222"
        />
        {/* Đồi gần với ruộng bậc thang. */}
        <path
          className="ev-hg-near"
          d="M-40 320 L-40 270 C160 252 300 286 480 266 S820 248 1000 270 S1300 256 1480 266 L1480 320 Z"
        />
        <g className="ev-hg-terraces">
          <path d="M-40 284 C160 268 300 300 480 282 S820 266 1000 286 S1300 272 1480 282" />
          <path d="M-40 298 C160 284 300 312 480 296 S820 282 1000 300 S1300 288 1480 296" />
          <path d="M-40 311 C160 298 300 322 480 309 S820 296 1000 312 S1300 302 1480 309" />
        </g>
        <g className="ev-hg-flowers">
          {FLOWERS.map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={f.r} className={f.yellow ? 'is-yellow' : null} />
          ))}
        </g>
      </svg>

      {/* Cô gái chạy xe máy dọc chân núi. Lottie chạy (bánh xe, tóc bay), còn
          việc đi ngang màn giao cho CSS. */}
      <LottiePiece src={`${A}/scooter.json`} className="ev-hg-scooter" speed={0.8} />
    </div>
  );
}
