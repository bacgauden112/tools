// Khung "Tính lãi" gắn ở góc phải trang sản phẩm 1688 / Taobao / Tmall.
// Đọc dữ liệu sản phẩm, dịch sang tiếng Việt, và tính lãi bằng đúng công thức của trang Hộp Đồ Nghề.
import { calc } from '../lib/tinh-lai-calc.js';
import { getFees, getPrefs, getProduct, setProduct, itemDefaults } from '../lib/settings.js';
import { translate, engineLabel } from '../lib/translate.js';
import { vnd, num, pct, esc, readInput, showInput } from '../lib/format.js';
import { extractProduct, detectSite, productId, weightFromAttrs, dimsFromAttrs, SITE_NAME } from './extract.js';

const TOOLS_URL = 'https://tools.anhdq1102.workers.dev/#tinh-lai';

/** Lấy JSON của các biến trên trang qua page-data.js (chạy ở world MAIN). */
function pageData(timeout = 800) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (objs) => { if (!done) { done = true; document.removeEventListener('tl:res', on); resolve(objs); } };
    const on = (e) => {
      try {
        const map = JSON.parse(e.detail || '{}');
        finish(Object.values(map).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean));
      } catch { finish([]); }
    };
    document.addEventListener('tl:res', on);
    document.dispatchEvent(new CustomEvent('tl:req'));
    setTimeout(() => finish([]), timeout);
  });
}

async function readProduct() {
  const objs = await pageData();
  return extractProduct(document, objs, document.body?.innerText || document.body?.textContent || '');
}

// [nhãn, đơn vị, kiểu]
const F = {
  cny: ['Giá nhập 1 sản phẩm', 'tệ', 'dec'],
  qty: ['Số lượng nhập', 'cái', 'int'],
  shipCn: ['Ship nội địa TQ cả lô', 'tệ', 'dec'],
  weight: ['Cân 1 sản phẩm đã gói', 'kg', 'dec'],
  dimL: ['Dài', 'cm', 'dec'],
  dimW: ['Rộng', 'cm', 'dec'],
  dimH: ['Cao', 'cm', 'dec'],
  otherLot: ['Phí khác cả lô', 'đ', 'money'],
  price: ['Giá bán ở Việt Nam', 'đ', 'money'],
};

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.box { position: fixed; right: 16px; bottom: 16px; z-index: 2147483646; width: 360px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column; font: 13px/1.45 "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--fg); background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 12px 32px rgba(15, 25, 40, .22);
  --panel: #fff; --sunk: #eaeef4; --line: #d9dfe8; --fg: #15202d; --muted: #5b6878; --accent: #1f4fd1; --accent-fg: #fff;
  --accent-soft: #e3eaff; --ok: #17803d; --warn: #a35b00; --bad: #c42b2b; }
@media (prefers-color-scheme: dark) {
  .box { --panel: #161d26; --sunk: #1c2430; --line: #2a3442; --fg: #e6ebf2; --muted: #93a0b2; --accent: #7c9cff; --accent-fg: #0b1220;
    --accent-soft: #1d2a4d; --ok: #4fc27a; --warn: #f0a443; --bad: #ff7a7a; }
}
.head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--line); cursor: default; }
.head b { flex: 1; font-size: 14px; }
.head .sum { font-family: "JetBrains Mono", ui-monospace, Consolas, monospace; font-size: 12px; color: var(--muted); }
.body { overflow: auto; padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 10px; }
.box.min .body { display: none; }
.box.min { width: auto; max-width: 360px; }
.box.min .head { border-bottom: 0; }
button { font: inherit; color: inherit; cursor: pointer; }
.icon { border: 0; background: none; width: 26px; height: 26px; border-radius: 6px; font-size: 16px; line-height: 1; color: var(--muted); }
.icon:hover { background: var(--sunk); color: var(--fg); }
.btn { border: 1px solid var(--line); background: var(--panel); padding: 5px 10px; border-radius: 8px; font-size: 12px; }
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn.primary { background: var(--accent); color: var(--accent-fg); border-color: var(--accent); }
.row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.title-zh { color: var(--muted); font-size: 12px; }
.title-vi { font-weight: 600; font-size: 14px; }
.facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.facts > div { background: var(--sunk); border-radius: 8px; padding: 6px 8px; display: flex; flex-direction: column; min-width: 0; }
.label { font-size: 11px; color: var(--muted); }
.mono { font-family: "JetBrains Mono", ui-monospace, Consolas, monospace; }
.facts b { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tiers { font-size: 12px; color: var(--muted); }
details { border: 1px solid var(--line); border-radius: 8px; padding: 6px 8px; }
summary { cursor: pointer; font-weight: 600; }
table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 6px; }
td { padding: 4px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
td + td { padding-left: 8px; }
td small { display: block; color: var(--muted); }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
label { display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: var(--muted); }
input { font: 13px "JetBrains Mono", ui-monospace, Consolas, monospace; color: var(--fg); background: var(--panel); border: 1px solid var(--line);
  border-radius: 7px; padding: 5px 7px; width: 100%; }
input:focus { outline: 2px solid var(--accent-soft); border-color: var(--accent); }
input.edited { border-color: var(--accent); }
input.example { border-color: var(--warn); border-style: dashed; }
.out { background: var(--sunk); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.big { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.big b { font-size: 20px; }
.kpi { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.kpi > div { display: flex; flex-direction: column; }
.kpi b { font-size: 15px; }
.ok { color: var(--ok); } .warn { color: var(--warn); } .bad { color: var(--bad); }
.note { font-size: 11px; color: var(--muted); }
.status { font-size: 12px; color: var(--muted); min-height: 1em; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
.sec { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0; }
`;

export async function start() {
  const site = detectSite(location.href);
  const id = productId(location.href);
  if (!site || !id) return;
  const prefs = await getPrefs();
  if (!prefs.showPanel) return;
  if (document.getElementById('tl-tinh-lai-host')) return;

  const key = `${site}:${id}`;
  let fees = await getFees();
  let saved = await getProduct(key); // { values, tr }
  let product = null;
  let trEngine = '';
  let minimized = false;
  try { minimized = sessionStorage.getItem('tl:min') === '1'; } catch {}

  const host = document.createElement('div');
  host.id = 'tl-tinh-lai-host';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${CSS}</style><div class="box${minimized ? ' min' : ''}" role="complementary" aria-label="Tính lãi">
    <div class="head"><b>Tính lãi · ${SITE_NAME[site]}</b><span class="sum" id="sum"></span>
      <button class="icon" id="min" title="Thu gọn / mở rộng" aria-label="Thu gọn hoặc mở rộng">${minimized ? '▴' : '▾'}</button>
      <button class="icon" id="close" title="Ẩn trên trang này" aria-label="Ẩn">×</button></div>
    <div class="body">
      <div id="prod"></div>
      <div class="status" id="status" role="status"></div>
      <p class="sec">Tính lãi</p>
      <div class="grid">${inp('cny')}${inp('qty')}</div>
      <div class="grid">${inp('shipCn')}${inp('weight')}</div>
      <div class="grid3">${inp('dimL')}${inp('dimW')}${inp('dimH')}</div>
      <div class="grid">${inp('price')}${inp('otherLot')}</div>
      <div class="out" id="out"></div>
      <p class="note" id="fees"></p>
      <div class="row">
        <button class="btn" id="reread">Đọc lại trang</button>
        <button class="btn" id="reset">Bỏ số đã sửa</button>
        <button class="btn" id="copy">Chép kết quả</button>
      </div>
    </div></div>`;
  document.documentElement.append(host);

  const $ = (s) => shadow.getElementById(s);
  const inputs = [...shadow.querySelectorAll('input[data-k]')];

  function inp(k) {
    const [label, unit, type] = F[k];
    const ph = k === 'price' ? ' placeholder="Nhập giá bán"' : '';
    return `<label>${label} (${unit})<input data-k="${k}" data-t="${type}" inputmode="${type === 'dec' ? 'decimal' : 'numeric'}" autocomplete="off"${ph}></label>`;
  }

  // Giá trị đang dùng: số mặc định ← số đọc từ trang ← số người dùng đã sửa cho sản phẩm này
  // Giá bán không lấy số ví dụ: mỗi sản phẩm một giá, số ví dụ 149.000đ dễ làm lãi sai lệch rất xa.
  function pageValues() {
    const fromPage = {};
    if (product?.priceCny) fromPage.cny = product.priceCny;
    const w = weightFromAttrs(product?.attrs);
    if (w) fromPage.weight = w;
    const d = dimsFromAttrs(product?.attrs);
    if (d) [fromPage.dimL, fromPage.dimW, fromPage.dimH] = d;
    return fromPage;
  }
  function values() {
    return { ...itemDefaults(), price: 0, ...pageValues(), ...saved.values };
  }
  // Ô nào đang dùng số ví dụ (chưa đọc được từ trang, chưa sửa)
  function exampleKeys() {
    const page = pageValues();
    return ['weight', 'dimL', 'dimW', 'dimH', 'shipCn'].filter((k) => !(k in page) && !(k in saved.values));
  }

  function fill() {
    const v = values();
    for (const el of inputs) {
      if (shadow.activeElement === el) continue;
      el.value = el.dataset.k === 'price' && !v.price ? '' : showInput(v[el.dataset.k], el.dataset.t);
      el.classList.toggle('edited', el.dataset.k in saved.values);
      el.classList.toggle('example', exampleKeys().includes(el.dataset.k));
    }
  }

  let summary = '';
  function render() {
    const v = { ...values(), ...fees };
    const r = calc(v);
    const hasPrice = v.price > 0;
    const cls = !hasPrice ? '' : !Number.isFinite(r.margin) || r.margin < 0 ? 'bad' : r.margin < 0.1 ? 'warn' : 'ok';
    const ex = exampleKeys();
    const exNames = [ex.includes('weight') && 'cân nặng', ex.some((k) => k.startsWith('dim')) && 'kích thước', ex.includes('shipCn') && 'ship nội địa'].filter(Boolean);
    const intl = v.mode === 'm3' ? `${num(r.m3, 5)} m³ × ${vnd(v.perM3)}` : `${num(r.chargeKg, 3)} kg × ${vnd(v.perKg)}${r.volKg > v.weight ? ' (theo thể tích)' : ''}`;
    $('out').innerHTML = `
      <div class="big"><span class="label">Giá vốn về tay / 1 sản phẩm</span><b class="mono">${vnd(r.landed)}</b></div>
      <div class="kpi">
        <div><span class="label">Lãi / 1 sản phẩm</span><b class="mono ${cls}">${hasPrice ? vnd(r.profit) : '–'}</b></div>
        <div><span class="label">Biên lãi</span><b class="mono ${cls}">${hasPrice ? pct(r.margin) : '–'}</b></div>
        <div><span class="label">Giá hoà vốn</span><b class="mono">${vnd(r.breakEven)}</b></div>
        <div><span class="label">Giá để lãi ${num(v.target, 1)}%</span><b class="mono">${vnd(r.targetPrice)}</b></div>
      </div>
      ${hasPrice ? '' : '<div class="note warn">Nhập giá bán ở Việt Nam để ra lãi. Giá hoà vốn và giá để đạt biên lãi ở trên đã tính sẵn.</div>'}
      ${exNames.length ? `<div class="note warn">${exNames.join(', ')} đang là số ví dụ vì trang không ghi. Sửa ô viền vàng cho đúng sản phẩm, nhất là hàng to, nặng.</div>` : ''}
      <details><summary>Chi tiết</summary><table>
        <tr><td>Tiền hàng<small>${num(v.cny)} tệ × ${vnd(v.rate)}</small></td><td class="mono">${vnd(r.goods)}</td></tr>
        <tr><td>Ship nội địa TQ<small>${num(v.shipCn)} tệ chia ${r.qty} cái</small></td><td class="mono">${vnd(r.shipCn)}</td></tr>
        <tr><td>Phí đặt hàng hộ<small>${num(v.orderFee)}% tiền hàng</small></td><td class="mono">${vnd(r.orderFee)}</td></tr>
        <tr><td>Cước về Việt Nam<small>${intl}</small></td><td class="mono">${vnd(r.intl)}</td></tr>
        ${r.other ? `<tr><td>Phí khác</td><td class="mono">${vnd(r.other)}</td></tr>` : ''}
        <tr><td>Phí sàn ${num(v.platform)}%, quảng cáo, đóng gói, dự phòng ${num(v.reserve)}%</td><td class="mono">−${vnd(r.platform + v.ads + v.pack + r.reserve)}</td></tr>
        <tr><td>Vốn cả lô ${r.qty} cái${hasPrice ? ' / lãi cả lô nếu bán hết' : ''}</td><td class="mono">${vnd(r.lotCost)}${hasPrice ? '<br>' + vnd(r.lotProfit) : ''}</td></tr>
      </table></details>`;
    $('sum').innerHTML = hasPrice ? `<span class="${cls}">${vnd(r.profit)} · ${pct(r.margin)}</span>` : `Vốn ${vnd(r.landed)}`;
    $('fees').innerHTML = `Phí đang dùng: tỷ giá ${vnd(v.rate)}/tệ, đặt hộ ${num(v.orderFee)}%, cước ${v.mode === 'm3' ? vnd(v.perM3) + '/m³' : vnd(v.perKg) + '/kg'}, sàn ${num(v.platform)}%, quảng cáo ${vnd(v.ads)}, đóng gói ${vnd(v.pack)}.
      <a href="#" id="editfees">Sửa phí</a> · <a href="${TOOLS_URL}" target="_blank" rel="noopener">Trang tính lãi</a>`;
    $('editfees').addEventListener('click', (e) => { e.preventDefault(); chrome.runtime.sendMessage({ type: 'open-options' }); });

    summary = [
      `${SITE_NAME[site]}: ${product?.title || ''}`,
      saved.tr?.title ? `Tên tiếng Việt: ${saved.tr.title}` : '',
      location.href,
      `Giá nhập ${num(v.cny)} tệ, tỷ giá ${vnd(v.rate)}, ${r.qty} cái`,
      `Giá vốn về tay: ${vnd(r.landed)}/cái`,
      hasPrice ? `Giá bán ${vnd(v.price)} → lãi ${vnd(r.profit)}/cái (biên ${pct(r.margin)})` : 'Chưa nhập giá bán',
      `Giá hoà vốn ${vnd(r.breakEven)}, giá để lãi ${num(v.target, 1)}%: ${vnd(r.targetPrice)}`,
    ].filter(Boolean).join('\n');
  }

  function renderProduct() {
    const p = product;
    if (!p) { $('prod').innerHTML = '<p class="status">Đang đọc trang…</p>'; return; }
    const tr = saved.tr || {};
    const attrs = p.attrs || [];
    const sales = p.sales ? `${p.sales.count != null ? num(p.sales.count, 0) : '?'}` : '–';
    const tiers = p.tiers?.length > 1 ? p.tiers.map((t) => `≥${t.min}: ¥${num(t.price)}`).join(' · ') : '';
    const vnQuery = (tr.title || '').split(/\s+/).slice(0, 8).join(' ');
    $('prod').innerHTML = `
      ${tr.title ? `<div class="title-vi">${esc(tr.title)}</div>` : ''}
      <div class="title-zh">${esc(p.title || 'Chưa đọc được tên sản phẩm')}</div>
      <div class="facts" style="margin-top:8px">
        <div><span class="label">Giá</span><b class="mono" title="${esc(p.priceSource || '')}">${p.priceCny ? '¥' + num(p.priceCny) : '–'}</b></div>
        <div><span class="label">Đã bán</span><b class="mono" title="${esc(p.sales?.text || '')}">${sales}</b></div>
        <div><span class="label">Tỷ lệ mua lại</span><b class="mono" title="${esc(p.repeatLabel || '')}">${p.repeatRate != null ? pct(p.repeatRate) : '–'}</b></div>
      </div>
      ${p.sales?.text ? `<div class="tiers">Đã bán đọc từ: “${esc(p.sales.text)}”</div>` : ''}
      ${tiers ? `<div class="tiers">Giá theo số lượng: ${esc(tiers)}</div>` : ''}
      ${attrs.length ? `<details style="margin-top:8px"><summary>Thông số (${attrs.length})</summary><table>
        ${attrs.map(([k, v], i) => `<tr><td>${esc(tr.attrs?.[i]?.[0] || k)}${tr.attrs?.[i] ? `<small>${esc(k)}</small>` : ''}</td><td>${esc(tr.attrs?.[i]?.[1] || v)}${tr.attrs?.[i] ? `<small>${esc(v)}</small>` : ''}</td></tr>`).join('')}
      </table></details>` : '<div class="tiers">Chưa đọc được thông số. Cuộn xuống phần thông số rồi bấm Đọc lại trang.</div>'}
      <div class="row" style="margin-top:8px">
        <button class="btn primary" id="tr">${tr.title ? 'Dịch lại' : 'Dịch sang tiếng Việt'}</button>
        ${vnQuery ? `<a href="https://shopee.vn/search?keyword=${encodeURIComponent(vnQuery)}" target="_blank" rel="noopener">Giá trên Shopee</a>
          <a href="https://www.lazada.vn/catalog/?q=${encodeURIComponent(vnQuery)}" target="_blank" rel="noopener">Lazada</a>` : ''}
      </div>
      ${trEngine || tr.engine ? `<div class="note">Bản dịch: ${esc(engineLabel(trEngine || tr.engine))}</div>` : ''}`;
    $('tr').addEventListener('click', () => doTranslate(true));
  }

  const status = (s) => { $('status').textContent = s || ''; };

  async function doTranslate(byUser) {
    if (!product?.title) { status('Chưa đọc được tên sản phẩm để dịch.'); return; }
    const attrs = product.attrs || [];
    const texts = [product.title, ...attrs.flatMap(([k, v]) => [k, v])];
    try {
      status('Đang dịch…');
      const { texts: out, engine } = await translate(texts, { from: 'zh', to: 'vi', mode: prefs.translate, onStatus: status });
      trEngine = engine;
      saved.tr = { title: out[0], attrs: attrs.map((_, i) => [out[1 + i * 2], out[2 + i * 2]]), engine, src: product.title };
      await setProduct(key, saved);
      status('');
      renderProduct();
      render();
    } catch (e) {
      status(byUser ? e.message : '');
    }
  }

  async function reread() {
    status('Đang đọc trang…');
    product = await readProduct();
    // Bản dịch cũ không còn khớp nếu tên sản phẩm đổi
    if (saved.tr?.src && saved.tr.src !== product.title) saved.tr = {};
    status(product.title ? '' : 'Chưa thấy tên sản phẩm. Trang có thể còn đang tải, hoặc sàn đã đổi giao diện.');
    renderProduct();
    fill();
    render();
  }

  inputs.forEach((el) => {
    el.addEventListener('input', () => {
      saved.values[el.dataset.k] = readInput(el.value, el.dataset.t);
      el.classList.add('edited');
      setProduct(key, saved);
      render();
    });
    el.addEventListener('blur', () => { const x = values()[el.dataset.k]; el.value = el.dataset.k === 'price' && !x ? '' : showInput(x, el.dataset.t); });
    el.addEventListener('focus', () => setTimeout(() => el.select(), 0));
    // Không để phím tắt của trang (ví dụ phím tìm kiếm) bắt phím gõ trong ô
    el.addEventListener('keydown', (e) => e.stopPropagation());
  });
  $('min').addEventListener('click', () => {
    minimized = !minimized;
    shadow.querySelector('.box').classList.toggle('min', minimized);
    $('min').textContent = minimized ? '▴' : '▾';
    try { sessionStorage.setItem('tl:min', minimized ? '1' : '0'); } catch {}
  });
  $('close').addEventListener('click', () => host.remove());
  $('reread').addEventListener('click', reread);
  $('reset').addEventListener('click', async () => { saved.values = {}; await setProduct(key, saved); fill(); render(); });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(summary); status('Đã chép kết quả.'); } catch { status('Trình duyệt chặn sao chép.'); }
    setTimeout(() => status(''), 1500);
  });

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === 'sync' && (changes.fees || changes.prefs)) {
      fees = await getFees();
      Object.assign(prefs, await getPrefs());
      render();
    }
  });

  renderProduct();
  fill();
  render();
  await reread();
  // Trang tải dần (thông số, giá ưu đãi hiện sau, hoặc chỉ hiện khi bấm tab 参数信息), nên đọc lại khi trang thay đổi.
  // Giới hạn số lần đọc lại cho đỡ nặng máy.
  let rereads = 0;
  let timer = null;
  const refresh = async () => {
    if (rereads++ >= 8) { mo.disconnect(); return; }
    const before = JSON.stringify(product);
    const next = await readProduct();
    if (JSON.stringify(next) === before || (!next.title && product?.title)) return;
    const titleChanged = next.title !== product?.title;
    const attrsGrew = (next.attrs?.length || 0) > (product?.attrs?.length || 0);
    product = next;
    if (titleChanged && saved.tr?.src && saved.tr.src !== product.title) saved.tr = {};
    renderProduct(); fill(); render();
    // Có thêm thông số mà đã dịch tên rồi thì dịch nốt
    if (attrsGrew && saved.tr?.title && (prefs.autoTranslate || trEngine)) doTranslate(false);
  };
  const mo = new MutationObserver((list) => {
    if (list.every((m) => host.contains(m.target) || m.target === host)) return;
    clearTimeout(timer);
    timer = setTimeout(refresh, 1500);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 90000);

  // Tự dịch nếu cài đặt cho phép. Nếu Chrome cần tải gói dịch lần đầu (cần một cú bấm), người dùng bấm nút Dịch.
  if (prefs.autoTranslate && !saved.tr?.title) {
    const state = await chromeTranslatorState();
    // 'available': dịch ngay trên máy. Chưa có gói dịch mà cần tải: chờ người dùng bấm nút (Chrome đòi một cú bấm).
    const ready = prefs.translate === 'online' || state === 'available' || (prefs.translate === 'auto' && state === 'unavailable');
    if (ready) doTranslate(false);
  } else if (saved.tr?.engine) {
    trEngine = saved.tr.engine;
  }
}

async function chromeTranslatorState() {
  try {
    if (!globalThis.Translator) return 'unavailable';
    return await globalThis.Translator.availability({ sourceLanguage: 'zh', targetLanguage: 'vi' });
  } catch {
    return 'unavailable';
  }
}
