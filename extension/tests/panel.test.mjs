// Dựng khung tính lãi trên trang 1688 giả lập (jsdom + chrome.* giả) để kiểm tra khung hiện đúng số và tính lại khi sửa.
// Chạy giống extract.test.mjs: cd <thư mục có jsdom> && node .../extension/tests/panel.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { page1688 } from './fixtures.mjs';

const { JSDOM } = createRequire(process.cwd() + '/')('jsdom');
const dom = new JSDOM(page1688.html, { url: page1688.url, pretendToBeVisual: true });
const w = dom.window;

// chrome.* giả: lưu trong bộ nhớ, Google Dịch giả trả về "[vi] …"
const mem = { sync: {}, local: {} };
const area = (a) => ({
  get: async (k) => (typeof k === 'string' ? (k in mem[a] ? { [k]: mem[a][k] } : {}) : { ...mem[a] }),
  set: async (o) => { Object.assign(mem[a], structuredClone(o)); },
  remove: async (k) => { delete mem[a][k]; },
});
const sent = [];
const listeners = [];
globalThis.chrome = {
  storage: { sync: area('sync'), local: area('local'), onChanged: { addListener() {}, removeListener() {} } },
  runtime: {
    id: 'ext',
    onMessage: { addListener: (f) => listeners.push(f) },
    sendMessage: async (m) => {
      sent.push(m);
      if (m.type === 'translate-online') return { ok: true, texts: m.texts.map((t) => '[vi] ' + t) };
      if (m.type === 'detach') return { ok: true };
      return undefined;
    },
  },
};
const tell = (msg) => new Promise((res) => { const r = listeners[0](msg, { id: 'ext' }, res); if (r !== true) setTimeout(() => res(undefined), 0); });
for (const k of ['document', 'location', 'sessionStorage', 'CustomEvent', 'HTMLElement', 'Event', 'MutationObserver']) globalThis[k] = w[k];
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });
w.document.body.innerText = undefined; // jsdom không có innerText: app.js dùng textContent

const { start } = await import('../content/app.js');
await start();
await new Promise((r) => setTimeout(r, 1200));

const shadow = w.document.getElementById('tl-tinh-lai-host').shadowRoot;
const text = (id) => shadow.getElementById(id).textContent.replace(/\s+/g, ' ').trim();
const input = (k) => shadow.querySelector(`input[data-k="${k}"]`);

assert.equal(input('cny').value, '15', 'giá nhập lấy từ trang');
assert.equal(input('weight').value, '0,28', 'cân nặng gợi ý từ thông số 280g');
assert.match(text('prod'), /12\.000/, 'đã bán');
assert.match(text('prod'), /45%/, 'tỷ lệ mua lại');
assert.match(text('prod'), /\[vi\] 女士帆布包/, 'tự dịch tên qua Google Dịch');
assert.equal(shadow.querySelector('#prod .title-zh'), null, 'đã dịch thì không hiện tên gốc');
assert.equal(shadow.querySelectorAll('#prod table small').length, 0, 'thông số đã dịch không kèm chữ gốc');
assert.ok(shadow.querySelectorAll('#prod table td').length > 0 && [...shadow.querySelectorAll('#prod table td')].every((td) => td.textContent.startsWith('[vi]')), 'thông số chỉ hiện bản dịch');
console.log('ok khung đọc đúng giá, đã bán, mua lại, cân nặng; tự dịch, chỉ hiện bản tiếng Việt');
console.log('   ', text('out').slice(0, 160));

assert.equal(input('price').value, '', 'giá bán để trống, không dùng số ví dụ');
assert.match(text('sum'), /^Vốn /, 'chưa có giá bán thì chỉ hiện vốn');
assert.ok(input('dimL').classList.contains('example'), 'kích thước đang là số ví dụ thì viền vàng');
const before = text('sum');
input('price').value = '199.000';
input('price').dispatchEvent(new w.Event('input'));
assert.notEqual(text('sum'), before, 'sửa giá bán thì tính lại');
assert.equal(mem.local['p:1688:712345678901'].values.price, 199000, 'nhớ giá bán riêng cho sản phẩm');
console.log('ok sửa giá bán thì tính lại và nhớ cho sản phẩm:', text('sum'));

// So với công thức dùng chung
const { calc, DEFAULTS } = await import('../lib/tinh-lai-calc.js');
const r = calc({ ...DEFAULTS, cny: 15, weight: 0.28, price: 199000 });
assert.match(text('sum'), new RegExp(Math.round(r.profit).toLocaleString('vi-VN').replace('.', '\\.')));
console.log('ok số trong khung khớp công thức trang Hộp Đồ Nghề');
// Trang tải thêm thông số sau (giống khi bấm tab 参数信息): khung tự đọc lại
const extra = w.document.createElement('table');
extra.className = 'param-table';
extra.innerHTML = '<tr><th>毛重</th><td>1.2kg</td></tr><tr><th>包装尺寸</th><td>40*30*10cm</td></tr>';
w.document.body.append(extra);
await new Promise((r) => setTimeout(r, 2500));
assert.equal(input('weight').value, '1,2', 'đọc lại khi trang thêm thông số');
assert.equal(input('dimL').value, '40');
console.log('ok trang thêm thông số thì khung tự đọc lại (cân 1,2 kg, kích thước 40×30×10)');

// Kéo đi, kéo giãn, nháy đúp về chỗ cũ (jsdom không đo được kích thước nên khung bắt đầu từ 0,0)
const box = shadow.querySelector('.box');
const head = shadow.getElementById('head');
const ptr = (el, type, x, y) => el.dispatchEvent(new w.MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }));
ptr(head, 'pointerdown', 100, 100); ptr(head, 'pointermove', 150, 130); ptr(head, 'pointerup', 150, 130);
assert.equal(box.style.left, '50px'); assert.equal(box.style.top, '30px');
await new Promise((r) => setTimeout(r, 10));
assert.equal(mem.local['ui:float'].left, 50, 'nhớ vị trí khung');
const se = shadow.querySelector('.rz.se');
ptr(se, 'pointerdown', 0, 0); ptr(se, 'pointermove', 420, 500); ptr(se, 'pointerup', 420, 500);
assert.equal(box.style.width, '420px'); assert.equal(box.style.height, '500px');
console.log('ok kéo thanh tiêu đề để di chuyển, kéo góc để co giãn, nhớ vị trí và kích thước');
head.dispatchEvent(new w.MouseEvent('dblclick', { bubbles: true }));
assert.equal(box.style.left, ''); assert.equal(box.style.width, '');
await new Promise((r) => setTimeout(r, 10));
assert.equal(mem.local['ui:float'], undefined, 'nháy đúp thì về góc phải dưới');
console.log('ok nháy đúp thanh tiêu đề thì khung về chỗ cũ');

// Tách ra cửa sổ riêng rồi gắn lại
shadow.getElementById('detach').click();
await new Promise((r) => setTimeout(r, 10));
assert.ok(sent.some((m) => m.type === 'detach'), 'xin mở cửa sổ riêng');
assert.ok(box.classList.contains('detached'), 'khung trên trang thu lại khi đã tách');
assert.ok(sent.some((m) => m.type === 'product' && m.key === '1688:712345678901'), 'gửi dữ liệu trang sang cửa sổ riêng');
const info = await tell({ type: 'get-product' });
assert.equal(info.key, '1688:712345678901'); assert.equal(info.product.priceCny, 15);
const again = await tell({ type: 'reread' });
assert.equal(again.product.attrs.length, info.product.attrs.length);
await tell({ type: 'attach' });
assert.ok(!box.classList.contains('detached'), 'đóng cửa sổ riêng thì khung hiện lại');
console.log('ok tách ra cửa sổ riêng, cửa sổ lấy được dữ liệu trang, đóng thì gắn lại');
console.log('\nmessages gửi đi:', sent.map((m) => m.type).join(', '));
process.exit(0);
