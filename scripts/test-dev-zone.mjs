// Đăng nhập Dev zone và danh sách sự kiện.
//   npm run test:dev-zone
import assert from 'node:assert/strict';
import { DEV_COOKIE, SESSION_SECONDS, issueToken, passwordMatches, verifyToken } from '../features/dev/token.js';
import { DEFAULT_EVENT, EVENTS, eventFromKey, eventKey, isEventId, themeColorOf } from '../shared/lib/event.js';

const SECRET = 'correct horse battery staple';
const now = Date.UTC(2026, 11, 6, 12, 0, 0);

// Mật khẩu
assert.equal(passwordMatches(SECRET, SECRET), true);
assert.equal(passwordMatches(SECRET, 'wrong'), false);
assert.equal(passwordMatches(SECRET, ''), false);
assert.equal(passwordMatches(SECRET, undefined), false);
assert.equal(passwordMatches('', ''), false, 'chưa đặt mật khẩu thì đóng cửa, kể cả khi gửi rỗng');
assert.equal(passwordMatches(undefined, 'anything'), false);
console.log('✓ mật khẩu: đúng mới qua, chưa cấu hình thì không ai vào được');

// Phiên
const token = issueToken(SECRET, now);
assert.equal(verifyToken(SECRET, token, now), true);
assert.equal(verifyToken(SECRET, token, now + (SESSION_SECONDS - 1) * 1000), true);
assert.equal(verifyToken(SECRET, token, now + (SESSION_SECONDS + 1) * 1000), false, 'hết hạn');
assert.equal(verifyToken('another password', token, now), false, 'đổi mật khẩu thì phiên cũ vô hiệu');
assert.equal(verifyToken('', token, now), false);
const [exp, sig] = token.split('.');
assert.equal(verifyToken(SECRET, `${Number(exp) + 9999}.${sig}`, now), false, 'sửa giờ hết hạn thì chữ ký hỏng');
for (const bad of [undefined, null, '', 'abc', '123', '.', `${exp}.`, `x.${sig}`, `${exp}.${sig}00`]) {
  assert.equal(verifyToken(SECRET, bad, now), false, String(bad));
}
assert.equal(DEV_COOKIE, 'toeic900-dev');
console.log('✓ phiên: ký bằng HMAC, hết hạn, đổi mật khẩu là vô hiệu, token rác bị từ chối');

// Sự kiện
assert.deepEqual(EVENTS.map((e) => e.id), [null, 'women-day', 'ha-giang', 'mid-autumn']);
for (const id of [null, 'women-day', 'ha-giang', 'mid-autumn']) assert.equal(isEventId(id), true, String(id));
for (const id of [undefined, '', 'tet', 'HA-GIANG', 0, {}]) assert.equal(isEventId(id), false, String(id));
assert.equal(isEventId(DEFAULT_EVENT), true);
// Tên trong đường dẫn xem thử: đi và về đều khớp, tên lạ thì không có.
for (const e of EVENTS) assert.equal(eventFromKey(eventKey(e.id)).id, e.id, String(e.id));
assert.equal(eventKey(null), 'none');
for (const bad of ['', 'null', 'tet', 'HA-GIANG', '__proto__']) assert.equal(eventFromKey(bad), undefined, bad);
assert.equal(SESSION_SECONDS, 30 * 24 * 60 * 60, 'phiên nhớ 30 ngày');
for (const e of EVENTS) assert.ok(themeColorOf(e.id).light, `màu thanh địa chỉ cho ${e.id}`);
console.log('✓ sự kiện: chỉ nhận id có trong danh sách, ai cũng có màu thanh địa chỉ');
