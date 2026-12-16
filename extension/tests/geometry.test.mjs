// Kiểm tra tính vị trí, kích thước khung nổi. Chạy: node extension/tests/geometry.test.mjs
import assert from 'node:assert/strict';
import { clampRect, moveRect, resizeRect, MIN_W, MIN_H } from '../lib/geometry.js';

const s = { left: 500, top: 200, width: 380, height: 500 };
assert.deepEqual(moveRect(s, 100, 50, 1366, 768), { left: 600, top: 250, width: 380, height: 500 });
assert.deepEqual(moveRect(s, 5000, 5000, 1366, 768), { left: 986, top: 268, width: 380, height: 500 }, 'không kéo ra ngoài màn hình');
assert.equal(moveRect({ ...s, height: null }, 0, 5000, 1366, 768).top, 768 - 44, 'cao tự động: vẫn để lộ thanh tiêu đề');
assert.deepEqual(resizeRect(s, 'se', 100, 100, 1366, 768), { left: 500, top: 200, width: 480, height: 568 }, 'giãn đến đáy màn hình thì dừng');
assert.deepEqual(resizeRect(s, 'nw', -100, -50, 1366, 768), { left: 400, top: 150, width: 480, height: 550 }, 'kéo góc trên trái giữ nguyên cạnh phải, dưới');
assert.equal(resizeRect(s, 'w', 300, 0, 1366, 768).width, MIN_W, 'không nhỏ hơn bề rộng tối thiểu');
assert.equal(resizeRect(s, 'n', 0, 999, 1366, 768).height, MIN_H);
assert.equal(resizeRect(s, 's', 0, 999, 1366, 768).height, 768 - 200, 'không giãn quá đáy màn hình');
assert.deepEqual(clampRect({ left: 2000, top: -10, width: 3000, height: 200 }, 1366, 768), { left: 0, top: 0, width: 1366, height: 200 });
console.log('ok tính vị trí, co giãn khung');
