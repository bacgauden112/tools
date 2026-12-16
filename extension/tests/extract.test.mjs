// Chạy: cd <thư mục có jsdom> && node /đường/dẫn/extension/tests/extract.test.mjs
// (jsdom được tìm từ thư mục hiện tại, vì repo không có package.json)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { extractProduct, parseCount, parseRate, weightFromAttrs, dimsFromAttrs, fromText, productId, detectSite } from '../content/extract.js';
import { page1688, pageTaobao, pageTmallTable, pageTmallNew } from './fixtures.mjs';
import * as ext from '../lib/tinh-lai-calc.js';
import * as site from '../../tools/tinh-lai-calc.js';

const { JSDOM } = createRequire(process.cwd() + '/')('jsdom');
const load = (p) => new JSDOM(p.html, { url: p.url }).window.document;
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('parseCount', () => {
  assert.equal(parseCount('1.2万+'), 12000);
  assert.equal(parseCount('3000+'), 3000);
  assert.equal(parseCount('10w+'), 100000);
  assert.equal(parseCount(''), null);
});
t('parseRate', () => {
  assert.equal(parseRate('45%'), 0.45);
  assert.equal(parseRate(45), 0.45);
  assert.equal(parseRate(0.3), 0.3);
});
t('url', () => {
  assert.equal(productId(page1688.url), '712345678901');
  assert.equal(productId(pageTaobao.url), '81234567890');
  assert.equal(detectSite(pageTmallTable.url), 'tmall');
  assert.equal(detectSite('https://example.com'), null);
});
t('1688 từ JSON trong <script> + chữ trên trang', () => {
  const p = extractProduct(load(page1688));
  assert.equal(p.site, '1688');
  assert.equal(p.title, '女士帆布包大容量托特包 简约单肩包');
  assert.equal(p.priceCny, 15); // bỏ qua giá gạch (price-original-sku), lấy giá bậc đầu
  assert.deepEqual(p.tiers.map((x) => x.min), [2, 100, 500]);
  assert.equal(p.sales.count, 12000);
  assert.equal(p.repeatRate, 0.45);
  assert.ok(p.attrs.length >= 3);
  assert.equal(weightFromAttrs(p.attrs), 0.28);
});
t('1688 khi không có JSON: chỉ từ HTML', () => {
  const html = page1688.html.replace(/<script>[\s\S]*?<\/script>/, '');
  const p = extractProduct(load({ ...page1688, html }));
  assert.equal(p.title, '女士帆布包大容量托特包 简约单肩包');
  assert.equal(p.priceCny, 15);
  assert.deepEqual(p.tiers.map((x) => x.price), [15, 13.5, 12]);
  assert.deepEqual(p.attrs.find(([k]) => k === '材质'), ['材质', '帆布']);
});
t('1688 dữ liệu từ page-data (biến window) khi HTML chưa có gì', () => {
  const html = '<!doctype html><html><head><title></title></head><body></body></html>';
  const data = { result: { data: { Root: { fields: { dataJson: { tempModel: { offerTitle: '测试商品标题', saledCount: 88 } } } } } } };
  const p = extractProduct(load({ ...page1688, html }), [data], 'no text');
  assert.equal(p.title, '测试商品标题');
  assert.equal(p.sales.count, 88);
});
t('Taobao giao diện mới', () => {
  const p = extractProduct(load(pageTaobao));
  assert.equal(p.site, 'taobao');
  assert.equal(p.title, '夏季冰丝阔腿裤女 高腰垂感');
  assert.equal(p.priceCny, 39.9);
  assert.equal(p.sales.count, 3000);
  assert.equal(p.repeatRate, null);
  assert.deepEqual(p.attrs.map(([k]) => k), ['面料', '尺码', '颜色分类']);
});
t('Tmall bảng thông số', () => {
  const p = extractProduct(load(pageTmallTable));
  assert.equal(p.priceCny, 129);
  assert.equal(p.sales.count, 25000);
  assert.equal(weightFromAttrs(p.attrs), 0.45);
});
t('Tmall giao diện mới (theo ảnh anh gửi)', () => {
  const p = extractProduct(load(pageTmallNew));
  assert.equal(p.title, '睿游folio7户外可骑行便携折叠野营营地车', 'tên lấy đúng, không phải 宝贝描述, không dính nhãn 超值优选');
  assert.equal(p.priceCny, 1998, 'giá sau ưu đãi');
  assert.match(p.priceSource, /店铺优惠后/);
  assert.equal(p.sales.count, 200);
  assert.deepEqual(p.attrs.find(([k]) => k === '品牌'), ['品牌', '睿游']);
  assert.equal(weightFromAttrs(p.attrs), 23, 'lấy 产品重量, bỏ 承重');
  assert.deepEqual(dimsFromAttrs(p.attrs), [90, 55, 30]);
});
t('Tmall: không có JSON thì vẫn ra tên và giá sau ưu đãi', () => {
  const html = pageTmallNew.html.replace(/<script>[\s\S]*?<\/script>/, '');
  const p = extractProduct(load({ ...pageTmallNew, html }));
  assert.equal(p.title, '睿游folio7户外可骑行便携折叠野营营地车');
  assert.equal(p.priceCny, 1998);
});
t('cân nặng: g, 斤, bỏ 承重', () => {
  assert.equal(weightFromAttrs([['承重', '150kg'], ['毛重', '500g']]), 0.5);
  assert.equal(weightFromAttrs([['重量', '2斤']]), 1);
  assert.equal(weightFromAttrs([['最大载重', '100kg']]), null);
});
t('không lấy số đánh giá làm số đã bán', () => {
  assert.equal(fromText('评价 356 收藏').sales, null);
});
t('công thức hai nơi là một', () => {
  assert.deepEqual(ext.DEFAULTS, site.DEFAULTS);
  for (let i = 0; i < 200; i++) {
    const v = { ...site.DEFAULTS, cny: Math.random() * 100, qty: 1 + Math.floor(Math.random() * 500), weight: Math.random() * 3, price: Math.random() * 5e5, mode: i % 2 ? 'kg' : 'm3' };
    assert.deepEqual(ext.calc(v), site.calc(v));
  }
  const r = ext.calc(ext.DEFAULTS);
  console.log('   ví dụ mặc định: vốn', Math.round(r.landed), 'lãi', Math.round(r.profit));
});
console.log(`\n${n} bài kiểm tra đạt`);

// ---- Phân loại SKU ----
{
  const { pageTmallSku, page1688Sku } = await import('./fixtures.mjs');
  const { JSDOM } = (await import('node:module')).createRequire(process.cwd() + '/')('jsdom');
  const t = extractProduct(new JSDOM(pageTmallSku.html, { url: pageTmallSku.url }).window.document, []);
  assert.equal(t.skus.list.length, 4, 'Tmall: 4 phân loại');
  assert.deepEqual(t.skus.props.map((p) => p.name), ['颜色分类', '尺码']);
  assert.deepEqual(t.skus.list[0], { id: '4367694716639', names: ['黑色', '均码'], price: 3.8, stock: 999 }, 'giá sau ưu đãi của phân loại');
  assert.equal(t.skus.list[1].price, 5.5);
  assert.equal(t.skus.selectedId, '4367694716639', 'chọn sẵn phân loại theo skuId trên link');
  assert.ok(!t.attrs.some(([k]) => k === '颜色分类' || k === 'pid'), 'phân loại không lẫn vào thông số');
  assert.equal(t.attrs.length, 3);
  console.log('ok Tmall nhiều phân loại: 4 SKU, giá từng SKU, chọn sẵn theo link');

  const a = extractProduct(new JSDOM(page1688Sku.html, { url: page1688Sku.url }).window.document, []);
  assert.equal(a.skus.list.length, 3);
  assert.deepEqual(a.skus.list[0].names, ['粉色', '350ml']);
  assert.equal(a.skus.list[0].price, null, '1688: phân loại không ghi giá thì dùng giá bậc');
  assert.equal(a.skus.list[2].price, 6.1, '1688: giá giảm của phân loại');
  assert.equal(a.skus.list[2].stock, 0);
  assert.equal(a.priceCny, 6.5);
  console.log('ok 1688 nhiều phân loại: 3 SKU, giá riêng nếu có');

  const n = extractProduct(new JSDOM(pageTmallSku.html.replace(/<script>[\s\S]*<\/script>/, ''), { url: 'https://detail.tmall.com/item.htm?id=1' }).window.document, []);
  assert.deepEqual(n.skus.props.map((p) => [p.name, p.values.map((v) => v.name)]), [['颜色分类', ['黑色', '白色']], ['尺码', ['均码', '加大码']]], 'không có JSON thì đọc nút phân loại trên trang');
  console.log('ok không có JSON thì vẫn đọc tên phân loại từ trang');
}
