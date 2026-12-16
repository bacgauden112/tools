// Nội dung khung "Tính lãi": dùng chung cho khung nổi trên trang (content/app.js) và cửa sổ riêng (panel.html).
// Đọc dữ liệu sản phẩm được đưa vào qua setProduct, dịch sang tiếng Việt, và tính lãi bằng công thức của trang Hộp Đồ Nghề.
import { calc } from './tinh-lai-calc.js';
import { getFees, getPrefs, getProduct, setProduct as saveProduct, itemDefaults } from './settings.js';
import { translate, engineLabel } from './translate.js';
import { vnd, num, pct, esc, readInput, showInput } from './format.js';
import { weightFromAttrs, dimsFromAttrs, SITE_NAME } from '../content/extract.js';

const TOOLS_URL = 'https://tools.anhdq1102.workers.dev/#tinh-lai';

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

export const PANEL_CSS = `
* { box-sizing: border-box; }
.box { display: flex; flex-direction: column; font: 13px/1.45 "Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--fg); background: var(--panel);
  --panel: #fff; --sunk: #eef1f6; --line: #d9dfe8; --fg: #15202d; --muted: #5b6878; --accent: #1f4fd1; --accent-fg: #fff;
  --accent-soft: #e3eaff; --ok: #17803d; --warn: #a35b00; --bad: #c42b2b; }
@media (prefers-color-scheme: dark) {
  .box { --panel: #161d26; --sunk: #1d2531; --line: #2a3442; --fg: #e6ebf2; --muted: #93a0b2; --accent: #7c9cff; --accent-fg: #0b1220;
    --accent-soft: #1d2a4d; --ok: #4fc27a; --warn: #f0a443; --bad: #ff7a7a; }
}
.head { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 12px; border-bottom: 1px solid var(--line); user-select: none; flex: none; }
.head .ttl { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.head b { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.head .sum { font-family: "JetBrains Mono", ui-monospace, Consolas, monospace; font-size: 12px; color: var(--muted); white-space: nowrap; }
.acts { display: flex; gap: 2px; flex: none; }
.body { flex: 1; min-height: 0; overflow: auto; padding: 10px 12px 12px; container-type: inline-size; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
@container (min-width: 620px) {
  .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
  .col + .col { border-left: 1px solid var(--line); padding-left: 12px; }
}
button { font: inherit; color: inherit; cursor: pointer; }
.icon { border: 0; background: none; width: 28px; height: 28px; border-radius: 6px; font-size: 15px; line-height: 1; color: var(--muted);
  display: inline-grid; place-items: center; }
.icon:hover { background: var(--sunk); color: var(--fg); }
.icon:focus-visible, .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.btn { border: 1px solid var(--line); background: var(--panel); padding: 5px 10px; border-radius: 8px; font-size: 12px; }
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn.primary { background: var(--accent); color: var(--accent-fg); border-color: var(--accent); }
.row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.title-zh { color: var(--muted); font-size: 13px; }
.title-vi { font-weight: 600; font-size: 15px; line-height: 1.35; }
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
.note { font-size: 11px; color: var(--muted); margin: 0; }
.status { font-size: 12px; color: var(--muted); min-height: 1em; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
.sec { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 0; }
`;

function inp(k) {
  const [label, unit, type] = F[k];
  const ph = k === 'price' ? ' placeholder="Nhập giá bán"' : '';
  return `<label>${label} (${unit})<input data-k="${k}" data-t="${type}" inputmode="${type === 'dec' ? 'decimal' : 'numeric'}" autocomplete="off"${ph}></label>`;
}

/**
 * Dựng khung vào phần tử box.
 * root: Document hoặc ShadowRoot chứa box (để tìm theo id và biết ô nào đang được gõ).
 * ctx: { site, key, url, reread: async () => product, actions: HTML các nút ở thanh tiêu đề }
 * Trả về { setProduct(product), getProduct(), getSummary(), destroy() }.
 */
export async function mountPanel(root, box, ctx) {
  const { site, key } = ctx;
  let fees = await getFees();
  const prefs = await getPrefs();
  let saved = await getProduct(key); // { values, tr }
  // Bản dịch cũ bằng bộ dịch có sẵn của Chrome thì dịch lại bằng Google Dịch
  if (saved.tr?.engine && saved.tr.engine !== 'online') saved.tr = {};
  let product = null;
  let summary = '';
  let firstProduct = true;

  box.innerHTML = `
    <div class="head" id="head">
      <div class="ttl"><b>Tính lãi · ${SITE_NAME[site] || ''}</b><span class="sum" id="sum"></span></div>
      <div class="acts">${ctx.actions || ''}</div>
    </div>
    <div class="body"><div class="cols">
      <section class="col"><div id="prod"></div><div class="status" id="status" role="status"></div></section>
      <section class="col">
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
      </section>
    </div></div>`;

  const $ = (s) => root.getElementById(s);
  const inputs = [...box.querySelectorAll('input[data-k]')];
  const status = (s) => { $('status').textContent = s || ''; };

  // Giá trị đang dùng: số mặc định ← số đọc từ trang ← số người dùng đã sửa cho sản phẩm này.
  // Giá bán không lấy số ví dụ: mỗi sản phẩm một giá.
  function pageValues() {
    const fromPage = {};
    if (product?.priceCny) fromPage.cny = product.priceCny;
    const w = weightFromAttrs(product?.attrs);
    if (w) fromPage.weight = w;
    const d = dimsFromAttrs(product?.attrs);
    if (d) [fromPage.dimL, fromPage.dimW, fromPage.dimH] = d;
    return fromPage;
  }
  const values = () => ({ ...itemDefaults(), price: 0, ...pageValues(), ...saved.values });
  // Ô nào đang dùng số ví dụ (chưa đọc được từ trang, chưa sửa)
  function exampleKeys() {
    const page = pageValues();
    return ['weight', 'dimL', 'dimW', 'dimH', 'shipCn'].filter((k) => !(k in page) && !(k in saved.values));
  }

  function fill() {
    const v = values();
    const ex = exampleKeys();
    for (const el of inputs) {
      if (root.activeElement === el) continue;
      el.value = el.dataset.k === 'price' && !v.price ? '' : showInput(v[el.dataset.k], el.dataset.t);
      el.classList.toggle('edited', el.dataset.k in saved.values);
      el.classList.toggle('example', ex.includes(el.dataset.k));
    }
  }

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
    $('sum').innerHTML = hasPrice ? `<span class="${cls}">Lãi ${vnd(r.profit)} · ${pct(r.margin)}</span>` : `Vốn ${vnd(r.landed)}`;
    $('fees').innerHTML = `Phí đang dùng: tỷ giá ${vnd(v.rate)}/tệ, đặt hộ ${num(v.orderFee)}%, cước ${v.mode === 'm3' ? vnd(v.perM3) + '/m³' : vnd(v.perKg) + '/kg'}, sàn ${num(v.platform)}%, quảng cáo ${vnd(v.ads)}, đóng gói ${vnd(v.pack)}.
      <a href="#" id="editfees">Sửa phí</a> · <a href="${TOOLS_URL}" target="_blank" rel="noopener">Trang tính lãi</a>`;
    $('editfees').addEventListener('click', (e) => { e.preventDefault(); chrome.runtime.sendMessage({ type: 'open-options' }); });

    summary = [
      `${SITE_NAME[site]}: ${product?.title || ''}`,
      saved.tr?.title ? `Tên tiếng Việt: ${saved.tr.title}` : '',
      ctx.url,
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
      ${tr.title ? `<div class="title-vi">${esc(tr.title)}</div>` : `<div class="title-zh">${esc(p.title || 'Chưa đọc được tên sản phẩm')}</div>`}
      <div class="facts" style="margin-top:8px">
        <div><span class="label">Giá</span><b class="mono" title="${esc(p.priceSource || '')}">${p.priceCny ? '¥' + num(p.priceCny) : '–'}</b></div>
        <div><span class="label">Đã bán</span><b class="mono" title="${esc(p.sales?.text || '')}">${sales}</b></div>
        <div><span class="label">Tỷ lệ mua lại</span><b class="mono" title="${esc(p.repeatLabel || '')}">${p.repeatRate != null ? pct(p.repeatRate) : '–'}</b></div>
      </div>
      ${tiers ? `<div class="tiers" style="margin-top:6px">Giá theo số lượng: ${esc(tiers)}</div>` : ''}
      ${attrs.length ? `<details style="margin-top:8px"><summary>Thông số (${attrs.length})</summary><table>
        ${attrs.map(([k, v], i) => `<tr><td>${esc(tr.attrs?.[i]?.[0] || k)}</td><td>${esc(tr.attrs?.[i]?.[1] || v)}</td></tr>`).join('')}
      </table></details>` : '<div class="tiers" style="margin-top:6px">Chưa đọc được thông số. Cuộn xuống phần thông số trên trang (hoặc bấm tab 参数信息) rồi bấm Đọc lại trang.</div>'}
      <div class="row" style="margin-top:8px">
        <button class="btn primary" id="tr">${tr.title ? 'Dịch lại' : 'Dịch sang tiếng Việt'}</button>
        ${vnQuery ? `<a href="https://shopee.vn/search?keyword=${encodeURIComponent(vnQuery)}" target="_blank" rel="noopener">Giá trên Shopee</a>
          <a href="https://www.lazada.vn/catalog/?q=${encodeURIComponent(vnQuery)}" target="_blank" rel="noopener">Lazada</a>` : ''}
      </div>
      ${tr.engine ? `<div class="note" style="margin-top:6px">Bản dịch: ${esc(engineLabel(tr.engine))}</div>` : ''}`;
    $('tr').addEventListener('click', () => doTranslate(true));
  }

  async function doTranslate(byUser) {
    if (!product?.title) { status('Chưa đọc được tên sản phẩm để dịch.'); return; }
    const attrs = product.attrs || [];
    const texts = [product.title, ...attrs.flatMap(([k, v]) => [k, v])];
    try {
      status('Đang dịch…');
      const { texts: out, engine } = await translate(texts, { from: 'zh', to: 'vi', onStatus: status });
      saved.tr = { title: out[0], attrs: attrs.map((_, i) => [out[1 + i * 2], out[2 + i * 2]]), engine, src: product.title };
      await saveProduct(key, saved);
      status('');
      renderProduct();
      render();
    } catch (e) {
      status(byUser ? e.message : '');
    }
  }

  /** Nhận dữ liệu sản phẩm mới đọc từ trang. */
  function setProduct(next) {
    if (!next) return;
    const titleChanged = next.title !== product?.title;
    const attrsGrew = (next.attrs?.length || 0) > (product?.attrs?.length || 0);
    product = next;
    // Bản dịch cũ không còn khớp nếu tên sản phẩm đổi
    if (titleChanged && saved.tr?.src && saved.tr.src !== product.title) saved.tr = {};
    status(product.title ? '' : 'Chưa thấy tên sản phẩm. Trang có thể còn đang tải, hoặc sàn đã đổi giao diện.');
    renderProduct(); fill(); render();
    if (!prefs.autoTranslate || !product.title) { firstProduct = false; return; }
    // Lần đầu có tên thì tự dịch; có thêm thông số sau khi đã dịch thì dịch nốt
    if ((firstProduct && !saved.tr?.title) || (attrsGrew && saved.tr?.title) || (titleChanged && !saved.tr?.title)) doTranslate(false);
    firstProduct = false;
  }

  inputs.forEach((el) => {
    el.addEventListener('input', () => {
      saved.values[el.dataset.k] = readInput(el.value, el.dataset.t);
      el.classList.add('edited');
      saveProduct(key, saved);
      render();
    });
    el.addEventListener('blur', () => { const x = values()[el.dataset.k]; el.value = el.dataset.k === 'price' && !x ? '' : showInput(x, el.dataset.t); });
    el.addEventListener('focus', () => setTimeout(() => el.select(), 0));
    // Không để phím tắt của trang (ví dụ phím tìm kiếm) bắt phím gõ trong ô
    el.addEventListener('keydown', (e) => e.stopPropagation());
  });
  $('reread').addEventListener('click', async () => {
    status('Đang đọc trang…');
    const p = await ctx.reread();
    if (p) setProduct(p);
    else status('Không đọc được trang. Trang sản phẩm có thể đã đóng hoặc chuyển sang trang khác.');
  });
  $('reset').addEventListener('click', async () => { saved.values = {}; await saveProduct(key, saved); fill(); render(); });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(summary); status('Đã chép kết quả.'); } catch { status('Trình duyệt chặn sao chép.'); }
    setTimeout(() => status(''), 1500);
  });

  // Phí sửa ở trang cài đặt, hoặc số sửa ở cửa sổ kia (khung nổi / cửa sổ riêng) thì cập nhật theo
  const same = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});
  const onChanged = async (changes, area) => {
    if (area === 'sync' && (changes.fees || changes.prefs)) {
      fees = await getFees();
      Object.assign(prefs, await getPrefs());
      render();
    }
    const c = changes['p:' + key];
    if (area === 'local' && c?.newValue && (!same(c.newValue.values, saved.values) || !same(c.newValue.tr, saved.tr))) {
      saved = { values: c.newValue.values || {}, tr: c.newValue.tr || {} };
      renderProduct(); fill(); render();
    }
  };
  chrome.storage.onChanged.addListener(onChanged);

  renderProduct();
  fill();
  render();

  return {
    setProduct,
    getProduct: () => product,
    getSummary: () => summary,
    destroy() { chrome.storage.onChanged.removeListener?.(onChanged); box.innerHTML = ''; },
  };
}
