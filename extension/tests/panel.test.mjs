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
globalThis.chrome = {
  storage: { sync: area('sync'), local: area('local'), onChanged: { addListener() {} } },
  runtime: {
    sendMessage: async (m) => { sent.push(m); return m.type === 'translate-online' ? { ok: true, texts: m.texts.map((t) => '[vi] ' + t) } : undefined; },
  },
};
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
console.log('\nmessages gửi đi:', sent.map((m) => m.type).join(', '));
process.exit(0);
