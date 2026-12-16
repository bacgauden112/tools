// Đọc thông tin sản phẩm trên trang 1688, Taobao, Tmall.
// Hàm thuần, không gọi chrome.*: chạy được cả trong extension và trong Node (test với jsdom).
//
// Ba nguồn, dùng nguồn nào có trước:
//   1. JSON mà trang để sẵn trong biến JavaScript (page-data.js chuyển sang) hoặc trong thẻ <script>.
//   2. Chữ hiện trên trang (đã bán, 回头率…), đọc bằng biểu thức chính quy.
//   3. Phần tử HTML (tiêu đề, giá, bảng thông số), đoán theo tên class.
// Các sàn hay đổi giao diện, nên mọi số đọc được chỉ là gợi ý: người dùng sửa được giá trong khung tính lãi.

/* ---------- Nhận diện trang ---------- */
export function detectSite(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const h = u.hostname;
  if (h.endsWith('1688.com')) return '1688';
  if (h.endsWith('tmall.com') || h.endsWith('tmall.hk')) return 'tmall';
  if (h.endsWith('taobao.com')) return 'taobao';
  return null;
}

export function productId(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const m = u.pathname.match(/\/offer\/(\d+)\.html/);
  if (m) return m[1];
  return u.searchParams.get('id') || u.searchParams.get('itemId') || u.searchParams.get('offerId') || null;
}

export const SITE_NAME = { '1688': '1688', taobao: 'Taobao', tmall: 'Tmall' };

/* ---------- Số ---------- */
const CJK = /[㐀-鿿]/;

/** "1.2万+" → 12000, "3000+" → 3000, "10w+" → 100000. */
export function parseCount(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  const m = String(s ?? '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(万|w|W|千|k|K)?/);
  if (!m) return null;
  const mul = { 万: 1e4, w: 1e4, W: 1e4, 千: 1e3, k: 1e3, K: 1e3 }[m[2]] || 1;
  return Math.round(parseFloat(m[1]) * mul);
}

/** 45 / "45%" / 0.45 → 0.45 */
export function parseRate(v) {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace('%', ''));
  if (!Number.isFinite(n) || n < 0) return null;
  const r = typeof v === 'string' && v.includes('%') ? n / 100 : n > 1 ? n / 100 : n;
  return r <= 1 ? r : null;
}

const price = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n < 1e6 ? n : null;
};

/* ---------- 1. JSON ---------- */
const TITLE_KEYS = ['offerTitle', 'subject', 'itemTitle', 'title'];
const SALES_KEYS = ['saledCount', 'saleCount', 'soldCount', 'sellCount', 'soldQuantity', 'totalSoldQuantity', 'vagueSellCount', 'salesCount', 'sales'];
const RATE_KEY = /re-?purchase|huitou|repeat.?(buy|rate)|backBuy/i;
const ATTR_PARENT = /attr|prop|feature|param|spec/i;

function walk(root, visit, budget = 400000) {
  const stack = [[root, '', 0]];
  let n = 0;
  while (stack.length && n++ < budget) {
    const [node, key, depth] = stack.pop();
    if (!node || typeof node !== 'object' || depth > 40) continue;
    visit(node, key);
    const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v]) : Object.entries(node);
    for (let i = entries.length - 1; i >= 0; i--) {
      const [k, v] = entries[i];
      if (v && typeof v === 'object') stack.push([v, Array.isArray(node) ? key : k, depth + 1]);
    }
  }
}

function pairFrom(o) {
  const name = o.name ?? o.attributeName ?? o.attrName ?? o.propName ?? o.key ?? o.label;
  let value = o.value ?? o.values ?? o.attributeValue ?? o.attrValue ?? o.propValue ?? o.text;
  if (Array.isArray(value)) value = value.map((x) => (typeof x === 'object' ? x?.name ?? x?.value ?? '' : x)).filter(Boolean).join(', ');
  if (typeof name !== 'string' || (typeof value !== 'string' && typeof value !== 'number')) return null;
  const k = name.trim();
  const v = String(value).trim();
  if (!k || !v || k.length > 40 || v.length > 200) return null;
  return [k, v];
}

/** Tìm thông tin sản phẩm trong các object JSON (đã parse). */
export function fromData(objects) {
  const found = { title: {}, sales: {}, tiers: null, attrs: null, rate: null, price: null };
  for (const obj of objects) {
    walk(obj, (node, parentKey) => {
      if (Array.isArray(node)) {
        // Bậc giá theo số lượng: [{beginAmount: 2, price: "15.00"}, …] hoặc [[2, 15], [100, 13.5]]
        if (!found.tiers && node.length && node.length <= 10) {
          const t = node.map((x) =>
            Array.isArray(x) && x.length === 2 ? { min: +x[0], price: price(x[1]) }
              : x && typeof x === 'object' && ('beginAmount' in x || 'startQuantity' in x) ? { min: +(x.beginAmount ?? x.startQuantity), price: price(x.price) } : null);
          if (t.every((x) => x && Number.isFinite(x.min) && x.price) && (parentKey.match(/price/i) || node[0] && !Array.isArray(node[0]))) found.tiers = t;
        }
        // Thuộc tính: mảng các {name, value} nằm dưới khoá có chữ attr/prop/feature/param/spec
        if (ATTR_PARENT.test(parentKey) && node.length >= 2 && node.length <= 80) {
          const pairs = node.map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? pairFrom(x) : null)).filter(Boolean);
          if (pairs.length >= Math.max(2, node.length * 0.6) && pairs.length > (found.attrs?.length || 0)) found.attrs = pairs;
        }
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (TITLE_KEYS.includes(k) && typeof v === 'string' && CJK.test(v) && v.length >= 4 && v.length <= 300 && !(k in found.title)) found.title[k] = v.trim();
        if (SALES_KEYS.includes(k) && (typeof v === 'number' || typeof v === 'string') && !(k in found.sales)) {
          const c = parseCount(v);
          if (c != null && c >= 0) found.sales[k] = { count: c, text: String(v) };
        }
        if (RATE_KEY.test(k) && found.rate == null) found.rate = parseRate(v);
        if (!found.price && /^(priceDisplay|minPrice|discountPrice|price)$/.test(k) && (typeof v === 'string' || typeof v === 'number')) {
          const p = price(String(v).split(/[-~]/)[0]);
          if (p) found.price = p;
        }
      }
    });
  }
  const title = TITLE_KEYS.map((k) => found.title[k]).find(Boolean) || null;
  const sk = SALES_KEYS.find((k) => k in found.sales);
  return {
    title,
    sales: sk ? { count: found.sales[sk].count, text: found.sales[sk].text, label: sk } : null,
    tiers: found.tiers,
    attrs: found.attrs,
    repeatRate: found.rate,
    price: found.tiers?.[0]?.price ?? found.price ?? null,
  };
}

/** Đọc các cặp "khoá":giá trị đơn giản trong thẻ <script> (dùng khi không có page-data). */
export function fromScripts(doc) {
  const objs = [];
  for (const s of doc.querySelectorAll('script:not([src])')) {
    const t = s.textContent || '';
    if (t.length < 50 || t.length > 5e6) continue;
    // Trang hay viết window.__INIT_DATA = {...}; thử bóc object JSON ở sau dấu =
    for (const m of t.matchAll(/(?:window\.)?[\w$.]+\s*=\s*(\{)/g)) {
      const json = balanced(t, m.index + m[0].length - 1);
      if (!json || json.length < 50) continue;
      try { objs.push(JSON.parse(json)); } catch {}
      if (objs.length > 20) break;
    }
    try { if (s.type === 'application/json' || s.type === 'application/ld+json') objs.push(JSON.parse(t)); } catch {}
  }
  return objs;
}

function balanced(text, start) {
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length && i - start < 5e6; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/* ---------- 2. Chữ trên trang ---------- */
// Theo thứ tự ưu tiên. Không lấy "评价" (đánh giá) vì đó là số lượt đánh giá, không phải số đã bán.
const SALES_PATTERNS = [
  ['已售', /(?:\d+天内)?已售\s*[:：]?\s*([\d.,]+\s*(?:万|w|W)?\+?)/],
  ['月销', /月销(?:量)?\s*[:：]?\s*([\d.,]+\s*(?:万|w|W)?\+?)/],
  ['销量', /销量\s*[:：]?\s*([\d.,]+\s*(?:万|w|W)?\+?)/],
  ['成交', /成交\s*[:：]?\s*([\d.,]+\s*(?:万|w|W)?\+?)/],
];

export function fromText(text) {
  const t = String(text || '').replace(/\s+/g, ' ');
  let sales = null;
  for (const [label, re] of SALES_PATTERNS) {
    const m = t.match(re);
    if (m) { sales = { count: parseCount(m[1]), text: `${label} ${m[1].trim()}`, label }; break; }
  }
  const r = t.match(/(回头率|复购率)\s*[:：]?\s*([\d.]+)\s*%/);
  const tiers = [];
  // 1688: "≥2件 ¥15.00" hoặc "¥15.00 ≥2件" / "2-99件 ¥15.00"
  for (const m of t.matchAll(/(?:≥|>=)\s*(\d+)\s*(?:件|个|套|条|双|只|张|把|台|箱|包|PCS|pcs)?\s*[¥￥]\s*(\d+(?:\.\d+)?)/g)) tiers.push({ min: +m[1], price: +m[2] });
  if (!tiers.length) for (const m of t.matchAll(/[¥￥]\s*(\d+(?:\.\d+)?)\s*(?:≥|>=)\s*(\d+)\s*(?:件|个|套|条|双|只|张|把|台|箱|包)/g)) tiers.push({ min: +m[2], price: +m[1] });
  return {
    sales,
    repeatRate: r ? parseRate(r[2] + '%') : null,
    repeatLabel: r ? r[1] : null,
    tiers: tiers.length ? tiers.slice(0, 6) : null,
  };
}

/* ---------- 3. Phần tử HTML ---------- */
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

export function titleFromDom(doc) {
  const sels = ['[class*="mainTitle" i]', '[class*="ItemTitle" i] h1', '[class*="title-text" i]', '.d-title', '[class*="offer-title" i]', 'h1'];
  for (const s of sels) {
    for (const el of doc.querySelectorAll(s)) {
      const t = clean(el.textContent);
      if (t.length >= 4 && t.length <= 300 && CJK.test(t)) return t;
    }
  }
  const og = doc.querySelector('meta[property="og:title"]')?.content;
  if (og && CJK.test(og)) return clean(og);
  const dt = clean(doc.title).replace(/\s*[-_|–]\s*(阿里巴巴|1688|淘宝网?|天猫|tmall\.com天猫|Tmall).*$/i, '');
  return CJK.test(dt) ? dt : null;
}

const NOT_PRICE = /orig|old|del|line-?through|before|market|cost|coupon|quan|freight|postage|ship/i;

export function priceFromDom(doc) {
  for (const el of doc.querySelectorAll('[class*="price" i]')) {
    const cls = String(el.className?.baseVal ?? el.className ?? '');
    if (NOT_PRICE.test(cls) || el.closest('del, s, [class*="orig" i], [class*="line-through" i]')) continue;
    if (el.querySelector('[class*="price" i]')) continue; // chỉ lấy phần tử trong cùng, tránh khối bọc nhiều giá
    const t = clean(el.textContent);
    if (!t || t.length > 30 || /券|运费|邮费|起/.test(t)) continue;
    const m = t.match(/(\d+(?:\.\d+)?)/);
    const p = m && price(m[1]);
    if (p) return p;
  }
  return null;
}

/** Bảng thông số: tr (th/td hoặc td/td), dl (dt/dd), hoặc khối có 2 con (tên, giá trị) trong vùng attr/param/prop/spec. */
export function attrsFromDom(doc) {
  const pairs = [];
  const seen = new Set();
  const add = (k, v) => {
    k = clean(k).replace(/[:：]$/, '');
    v = clean(v);
    if (!k || !v || k.length > 30 || v.length > 200 || k === v) return;
    if (!CJK.test(k + v) && !/\d/.test(v)) return;
    if (seen.has(k)) return;
    seen.add(k);
    pairs.push([k, v]);
  };
  const zones = [...doc.querySelectorAll('[class*="attr" i], [class*="param" i], [class*="prop" i], [class*="spec" i], [class*="feature" i], table')]
    .filter((z) => !z.parentElement?.closest('[class*="attr" i], [class*="param" i], [class*="prop" i], [class*="spec" i], [class*="feature" i], table'));
  for (const zone of zones) {
    for (const tr of zone.querySelectorAll('tr')) {
      const cells = [...tr.children].filter((c) => /^(TD|TH)$/.test(c.tagName));
      for (let i = 0; i + 1 < cells.length; i += 2) add(cells[i].textContent, cells[i + 1].textContent);
    }
    for (const dt of zone.querySelectorAll('dt')) if (dt.nextElementSibling?.tagName === 'DD') add(dt.textContent, dt.nextElementSibling.textContent);
    for (const el of [zone, ...zone.querySelectorAll('div, li, span')]) {
      const kids = [...el.children];
      if (kids.length === 2 && !kids[0].children.length && kids[1].children.length <= 2) add(kids[0].textContent, kids[1].textContent);
      else if (!kids.length) {
        const m = clean(el.textContent).match(/^([^:：]{1,20})[:：]\s*(.{1,120})$/);
        if (m) add(m[1], m[2]);
      }
    }
    if (pairs.length >= 60) break;
  }
  return pairs.slice(0, 60);
}

/* ---------- Gộp ---------- */
/**
 * Gộp 3 nguồn thành 1 sản phẩm.
 * @param {Document} doc
 * @param {object[]} dataObjects  object JSON từ page-data.js (có thể rỗng)
 * @param {string} [bodyText]     chữ trên trang (innerText); bỏ trống thì dùng textContent
 */
export function extractProduct(doc, dataObjects = [], bodyText) {
  const url = doc.location?.href || doc.URL;
  const site = detectSite(url);
  const data = fromData([...dataObjects, ...fromScripts(doc)]);
  const text = fromText(bodyText ?? doc.body?.textContent ?? '');
  const domTitle = titleFromDom(doc);
  const domPrice = priceFromDom(doc);
  const domAttrs = attrsFromDom(doc);
  const tiers = data.tiers || text.tiers;
  const attrs = (data.attrs?.length || 0) >= domAttrs.length ? data.attrs || [] : domAttrs;

  // 1688 bán sỉ theo bậc: giá bậc đầu là giá chính. Taobao, Tmall: giá đang hiện trên trang (đã trừ khuyến mãi nếu có).
  const tierFirst = site === '1688' && tiers?.[0]?.price;
  const priceCny = tierFirst || domPrice || tiers?.[0]?.price || data.price || null;
  return {
    site,
    id: productId(url),
    url,
    title: data.title || domTitle,
    priceCny,
    priceSource: tierFirst ? 'giá bậc đầu' : domPrice ? 'giá hiện trên trang' : tiers ? 'giá bậc đầu' : data.price ? 'dữ liệu trang' : null,
    tiers: tiers || null,
    sales: text.sales || data.sales,
    repeatRate: text.repeatRate ?? data.repeatRate,
    repeatLabel: text.repeatLabel || (data.repeatRate != null ? '回头率' : null),
    attrs,
  };
}

/** Gợi ý cân nặng (kg) từ thông số, ví dụ 重量: 300g / 毛重: 0.5kg. */
export function weightFromAttrs(attrs) {
  for (const [k, v] of attrs || []) {
    if (!/重量|毛重|净重|重/.test(k)) continue;
    const m = String(v).match(/(\d+(?:\.\d+)?)\s*(kg|KG|千克|公斤|g|G|克)/);
    if (m) return /kg|千克|公斤/i.test(m[2]) ? +m[1] : +m[1] / 1000;
  }
  return null;
}
