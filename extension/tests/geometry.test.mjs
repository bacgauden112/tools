// Kiểm tra chiều cao khung ghim đáy màn hình. Chạy: node extension/tests/geometry.test.mjs
import assert from 'node:assert/strict';
import { clampHeight, dragHeight, maxHeight, DOCK_MIN, DOCK_DEFAULT } from '../lib/geometry.js';

assert.equal(clampHeight(undefined, 900), DOCK_DEFAULT, 'chưa chỉnh thì cao mặc định');
assert.equal(dragHeight(340, -100, 900), 440, 'kéo mép trên lên thì cao thêm');
assert.equal(dragHeight(340, 100, 900), 240, 'kéo xuống thì thấp lại');
assert.equal(dragHeight(340, 1000, 900), DOCK_MIN, 'không thấp hơn mức tối thiểu');
assert.equal(dragHeight(340, -2000, 900), 860, 'không cao quá màn hình, chừa khoảng trên cùng');
assert.equal(maxHeight(768), 728);
assert.equal(clampHeight(900, 600), 560, 'màn hình nhỏ lại thì khung thấp theo');
console.log('ok chiều cao khung ghim đáy: kéo lên, kéo xuống, giới hạn theo màn hình');
