// Khung trên trang Tmall có nhiều phân loại: hiện danh sách phân loại đã dịch, chọn sẵn theo link, bấm để tính theo giá phân loại.
// Chạy: cd <thư mục có jsdom> && node .../extension/tests/sku.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { pageTmallSku } from './fixtures.mjs';

const { JSDOM } = createRequire(process.cwd() + '/')('jsdom');
const dom = new JSDOM(pageTmallSku.html, { url: pageTmallSku.url, pretendToBeVisual: true });
const w = dom.window;
const mem = { sync: {}, local: {} };
const area = (a) => ({
  get: async (k) => (typeof k === 'string' ? (k in mem[a] ? { [k]: mem[a][k] } : {}) : { ...mem[a] }),
  set: async (o) => { Object.assign(mem[a], structuredClone(o)); },
  remove: async (k) => { delete mem[a][k]; },
});
globalThis.chrome = {
  storage: { sync: area('sync'), local: area('local'), onChanged: { addListener() {}, removeListener() {} } },
  runtime: {
    id: 'ext',
    onMessage: { addListener() {} },
    sendMessage: async (m) => (m.type === 'translate-online' ? { ok: true, texts: m.texts.map((t) => '[vi] ' + t) } : undefined),
  },
};
for (const k of ['document', 'location', 'sessionStorage', 'CustomEvent', 'HTMLElement', 'Event', 'MutationObserver']) globalThis[k] = w[k];
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });

const { start } = await import('../content/app.js');
await start();
await new Promise((r) => setTimeout(r, 1200));
const shadow = w.document.getElementById('tl-tinh-lai-host').shadowRoot;
const input = (k) => shadow.querySelector(`input[data-k="${k}"]`);
const rows = () => [...shadow.querySelectorAll('.sku')];
const t = (el) => el.textContent.replace(/\s+/g, ' ').trim();

assert.equal(rows().length, 5, '4 phân loại và dòng "theo giá trên trang"');
assert.match(t(shadow.getElementById('prod')), /Phân loại \(4\) ?¥3,8 – ¥5,5/, 'khoảng giá các phân loại');
assert.match(t(rows()[1]), /\[vi\] 黑色 \/ \[vi\] 均码 ?¥3,8 ?còn 999/, 'tên phân loại đã dịch, giá, còn hàng');
assert.ok(rows()[1].classList.contains('on'), 'chọn sẵn phân loại theo skuId trên link');
assert.match(t(rows()[3]), /hết hàng/);
assert.equal(input('cny').value, '3,8');
rows()[2].click();
await new Promise((r) => setTimeout(r, 20));
assert.equal(input('cny').value, '5,5', 'bấm phân loại khác thì giá nhập theo phân loại đó');
assert.match(t(shadow.getElementById('out')), /Đang tính cho phân loại: \[vi\] 黑色 \/ \[vi\] 加大码/);
assert.equal(mem.local['p:tmall:589353667049'].sku, '4367694716640', 'nhớ phân loại đã chọn');
rows()[0].click();
await new Promise((r) => setTimeout(r, 20));
assert.equal(input('cny').value, '3,8', 'về giá đang hiện trên trang');
console.log('ok nhiều phân loại: hiện 4 phân loại đã dịch, giá, tồn kho; chọn sẵn theo link; bấm để đổi giá nhập');
process.exit(0);
