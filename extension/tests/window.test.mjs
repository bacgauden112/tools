// Mở panel.html (cửa sổ tách riêng) trong jsdom, giả tab sản phẩm trả dữ liệu, kiểm tra cửa sổ hiện và tính đúng.
// Chạy: cd <thư mục có jsdom> && node .../extension/tests/window.test.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { page1688 } from './fixtures.mjs';

const { JSDOM } = createRequire(process.cwd() + '/')('jsdom');
// Dữ liệu sản phẩm như khung trên trang đọc được
const pageDom = new JSDOM(page1688.html, { url: page1688.url });
const { extractProduct } = await import('../content/extract.js');
const product = extractProduct(pageDom.window.document, [], pageDom.window.document.body.textContent);
const info = { site: '1688', key: '1688:712345678901', url: page1688.url, product };

const html = readFileSync(new URL('../panel.html', import.meta.url), 'utf8').replace(/<script[^>]*><\/script>/, '');
const dom = new JSDOM(html, { url: 'chrome-extension://ext/panel.html?tab=7', pretendToBeVisual: true });
const w = dom.window;
const mem = { sync: {}, local: {} };
const area = (a) => ({
  get: async (k) => (typeof k === 'string' ? (k in mem[a] ? { [k]: mem[a][k] } : {}) : { ...mem[a] }),
  set: async (o) => { Object.assign(mem[a], structuredClone(o)); },
  remove: async (k) => { delete mem[a][k]; },
});
const tabMsgs = [];
const listeners = [];
let closed = false;
globalThis.chrome = {
  storage: { sync: area('sync'), local: area('local'), onChanged: { addListener() {}, removeListener() {} } },
  runtime: {
    id: 'ext',
    onMessage: { addListener: (f) => listeners.push(f) },
    sendMessage: async (m) => (m.type === 'translate-online' ? { ok: true, texts: m.texts.map((t) => '[vi] ' + t) } : undefined),
  },
  tabs: { sendMessage: async (tab, m) => { tabMsgs.push([tab, m.type]); return info; } },
};
for (const k of ['document', 'location']) globalThis[k] = w[k];
globalThis.window = { close: () => { closed = true; } };
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });

await import('../panel.js');
await new Promise((r) => setTimeout(r, 50));
const $ = (id) => w.document.getElementById(id);
const text = (id) => $(id).textContent.replace(/\s+/g, ' ').trim();

assert.deepEqual(tabMsgs[0], [7, 'get-product'], 'hỏi đúng tab sản phẩm');
assert.equal(w.document.querySelector('input[data-k="cny"]').value, '15');
assert.match(text('prod'), /\[vi\] 女士帆布包/, 'tự dịch trong cửa sổ riêng');
assert.match(w.document.title, /1688/);
console.log('ok cửa sổ riêng lấy dữ liệu từ tab, hiện giá 15 tệ, tự dịch');

const price = w.document.querySelector('input[data-k="price"]');
price.value = '199.000';
price.dispatchEvent(new w.Event('input'));
assert.equal(mem.local['p:1688:712345678901'].values.price, 199000, 'số sửa ở cửa sổ lưu chung với khung trên trang');
assert.match(text('sum'), /Lãi76\.182đ · 38,3%/);
console.log('ok sửa giá bán trong cửa sổ thì tính lại và lưu chung:', text('sum'));

// Trang gửi dữ liệu mới (thêm thông số cân nặng)
listeners[0]({ type: 'product', ...info, product: { ...product, attrs: [...product.attrs, ['毛重', '1.2kg']] } }, { id: 'ext', tab: { id: 7 } });
// Tin của tab khác thì bỏ qua
listeners[0]({ type: 'product', ...info, key: '1688:1', product: { ...product, title: 'khác' } }, { id: 'ext', tab: { id: 8 } });
await new Promise((r) => setTimeout(r, 30));
assert.equal(w.document.querySelector('input[data-k="weight"]').value, '1,2', 'nhận dữ liệu mới từ trang');
console.log('ok trang đọc thêm thông số thì cửa sổ cập nhật, bỏ qua tin của tab khác');

$('reread').click();
await new Promise((r) => setTimeout(r, 10));
assert.deepEqual(tabMsgs.at(-1), [7, 'reread'], 'Đọc lại trang nhờ tab đọc lại');
$('attach').click();
assert.ok(closed, 'Gắn vào trang thì đóng cửa sổ');
console.log('ok nút Đọc lại trang và Gắn vào trang');
process.exit(0);
