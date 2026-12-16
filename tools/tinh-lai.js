// Tính lãi hàng nhập từ Trung Quốc (1688, Taobao, Tmall) về bán ở Việt Nam.
// Ra giá vốn về tay 1 sản phẩm, lãi, biên lãi, giá hoà vốn và giá bán để đạt biên mong muốn.
// Số điền sẵn chỉ là ví dụ. Số người dùng nhập được nhớ trong trình duyệt (localStorage).

const STORE = 'tinh-lai:v1';

// Số ví dụ, chưa phải báo giá thật của đơn vị nào.
export const DEFAULTS = {
  cny: 15,          // giá 1 sản phẩm (tệ)
  qty: 50,          // số lượng nhập
  shipCn: 28,       // ship nội địa Trung Quốc cho cả lô (tệ)
  weight: 0.3,      // cân thật 1 sản phẩm đã đóng gói (kg)
  dimL: 20, dimW: 15, dimH: 5, // kích thước 1 sản phẩm đã đóng gói (cm)
  divisor: 5000,    // hệ số quy đổi cân nặng thể tích
  mode: 'kg',       // 'kg' | 'm3'
  rate: 3600,       // tỷ giá (đ/tệ)
  orderFee: 3,      // phí đặt hàng hộ (% tiền hàng)
  perKg: 30000,     // cước về Việt Nam (đ/kg)
  perM3: 1500000,   // cước về Việt Nam (đ/m³)
  otherLot: 0,      // phí khác cho cả lô: kiểm đếm, đóng gỗ, bảo hiểm (đ)
  price: 149000,    // giá bán (đ)
  platform: 15,     // phí sàn (% giá bán)
  ads: 20000,       // quảng cáo cho 1 đơn (đ)
  pack: 3000,       // đóng gói (đ)
  reserve: 5,       // dự phòng hàng lỗi, hoàn (% giá vốn)
  target: 20,       // biên lãi mong muốn (%)
};

/** Tính toàn bộ, theo công thức trong tài liệu tìm sản phẩm win. Mọi tiền tính bằng đồng, cho 1 sản phẩm. */
export function calc(v) {
  const qty = Math.max(1, Math.floor(v.qty) || 1);
  const goods = v.cny * v.rate;
  const shipCn = (v.shipCn * v.rate) / qty;
  const orderFee = (goods * v.orderFee) / 100;
  const volKg = (v.dimL * v.dimW * v.dimH) / (v.divisor || 5000);
  const chargeKg = Math.max(v.weight, volKg);
  const m3 = (v.dimL * v.dimW * v.dimH) / 1e6;
  const intl = v.mode === 'm3' ? m3 * v.perM3 : chargeKg * v.perKg;
  const other = v.otherLot / qty;
  const landed = goods + shipCn + orderFee + intl + other;

  const platform = (v.price * v.platform) / 100;
  const reserve = (landed * v.reserve) / 100;
  const profit = v.price - landed - platform - v.ads - v.pack - reserve;
  const margin = v.price > 0 ? profit / v.price : NaN;

  // Giá bán p để biên lãi = m: p·(1 − phí sàn − m) = giá vốn·(1 + dự phòng) + quảng cáo + đóng gói
  const fixed = landed * (1 + v.reserve / 100) + v.ads + v.pack;
  const priceFor = (m) => { const d = 1 - v.platform / 100 - m; return d > 0 ? fixed / d : NaN; };

  return {
    qty, goods, shipCn, orderFee, volKg, chargeKg, m3, intl, other, landed,
    platform, reserve, profit, margin,
    breakEven: priceFor(0),
    targetPrice: priceFor(v.target / 100),
    lotCost: landed * qty,
    lotProfit: profit * qty,
    roi: landed > 0 ? profit / landed : NaN,
  };
}

/* ---------- Đọc / ghi số ---------- */
// Tiền đồng: bỏ mọi thứ không phải chữ số (gõ 149.000 hay 149000 đều được).
const parseMoney = (s) => { const d = String(s).replace(/[^\d]/g, ''); return d ? +d : 0; };
// Số thập phân: nhận cả dấu phẩy và dấu chấm.
const parseDec = (s) => { const n = parseFloat(String(s).trim().replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const vnd = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('vi-VN') + 'đ' : '–');
const num = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: d }) : '–');
const pct = (n) => (Number.isFinite(n) ? (n * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%' : '–');
const showMoney = (n) => (n ? Math.round(n).toLocaleString('vi-VN') : '0');
const showDec = (n) => String(n).replace('.', ',');

// [key, nhãn, đơn vị, kiểu, ghi chú]
const F = {
  cny: ['Giá 1 sản phẩm', 'tệ', 'dec'],
  qty: ['Số lượng nhập', 'cái', 'int'],
  shipCn: ['Ship nội địa Trung Quốc cả lô', 'tệ', 'dec'],
  weight: ['Cân thật 1 sản phẩm', 'kg', 'dec'],
  dimL: ['Dài', 'cm', 'dec'],
  dimW: ['Rộng', 'cm', 'dec'],
  dimH: ['Cao', 'cm', 'dec'],
  rate: ['Tỷ giá', 'đ/tệ', 'money'],
  orderFee: ['Phí đặt hàng hộ', '% tiền hàng', 'dec'],
  perKg: ['Cước về Việt Nam', 'đ/kg', 'money'],
  perM3: ['Cước về Việt Nam', 'đ/m³', 'money'],
  otherLot: ['Phí khác cả lô', 'đ', 'money'],
  price: ['Giá bán', 'đ', 'money'],
  platform: ['Phí sàn', '% giá bán', 'dec'],
  ads: ['Quảng cáo cho 1 đơn', 'đ', 'money'],
  pack: ['Đóng gói 1 đơn', 'đ', 'money'],
  reserve: ['Dự phòng lỗi, hoàn', '% giá vốn', 'dec'],
  target: ['Biên lãi mong muốn', '%', 'dec'],
};

function field(key, hint = '') {
  const [label, unit, type] = F[key];
  const mode = type === 'dec' ? 'decimal' : 'numeric';
  return `<label class="field"><span>${label} <span class="tl-unit">(${unit})</span></span>
    <input class="input mono" data-k="${key}" data-t="${type}" inputmode="${mode}" autocomplete="off" enterkeyhint="next">
    ${hint ? `<small class="note">${hint}</small>` : ''}</label>`;
}

export default function mount(root, { copy, toast }) {
  let v = { ...DEFAULTS };
  try { Object.assign(v, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch {}

  root.innerHTML = `
    <style>
      .tl-unit { font-weight: 400; }
      .tl-dims { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .tl-sec { margin: 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
      .tl-side { position: sticky; top: 16px; }
      .tl-big { display: flex; flex-direction: column; gap: 2px; }
      .tl-big b { font-size: 26px; line-height: 1.2; letter-spacing: -0.01em; }
      .tl-kpi { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .tl-kpi > div { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 8px; background: var(--sunk); }
      .tl-kpi b { font-size: 17px; }
      .tl-table { width: 100%; border-collapse: collapse; font-size: 14px; }
      .tl-table td { padding: 6px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
      .tl-table td:last-child { text-align: right; white-space: nowrap; padding-left: 10px; }
      .tl-table tr.tl-sum td { font-weight: 700; border-bottom: 0; }
      .tl-table small { display: block; color: var(--muted); font-size: 12px; }
      .tl-warn { color: var(--warn); }
      .tl-bad { color: var(--bad); }
      .tl-banner { padding: 10px 12px; border-radius: 8px; background: var(--accent-soft); font-size: 13px; }
      @media (max-width: 820px) {
        .tl-side { position: static; }
        .tl-sticky { position: sticky; bottom: 0; z-index: 5; margin: 0 -16px; padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
          background: var(--panel); border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
        .tl-sticky b { font-size: 16px; }
      }
      @media (min-width: 821px) { .tl-sticky { display: none; } }
    </style>
    <div class="split">
      <div class="stack">
        <p class="tl-banner">Số điền sẵn chỉ là <b>ví dụ</b>, chưa phải báo giá thật. Hãy thay tỷ giá, phí đặt hàng hộ và cước bằng số mà đơn vị đặt hàng hộ báo cho bạn. Số bạn nhập được nhớ trên máy này.</p>

        <div class="panel stack">
          <h2 class="tl-sec">Hàng trên 1688, Taobao, Tmall</h2>
          <div class="grid2">${field('cny')}${field('qty')}</div>
          ${field('shipCn', 'Phí người bán ship tới kho ở Trung Quốc, chia đều cho cả lô.')}
        </div>

        <div class="panel stack">
          <h2 class="tl-sec">Cân nặng và kích thước 1 sản phẩm đã đóng gói</h2>
          ${field('weight')}
          <div class="tl-dims">${field('dimL')}${field('dimW')}${field('dimH')}</div>
          <label class="field"><span>Hệ số quy đổi thể tích</span>
            <select class="select" data-k="divisor" data-t="int">
              <option value="5000">D×R×C ÷ 5000 (phổ biến)</option>
              <option value="6000">D×R×C ÷ 6000</option>
            </select></label>
          <p class="note" id="tl-kg"></p>
        </div>

        <div class="panel stack">
          <h2 class="tl-sec">Phí đặt hàng hộ và vận chuyển</h2>
          <div class="grid2">${field('rate')}${field('orderFee')}</div>
          <div class="field"><span>Cách tính cước về Việt Nam</span>
            <div class="seg" role="group" aria-label="Cách tính cước">
              <button type="button" data-mode="kg">Theo kg</button>
              <button type="button" data-mode="m3">Theo khối (m³)</button>
            </div></div>
          <div id="tl-perkg">${field('perKg', 'Tham khảo blog GHN: đường bộ khoảng 5.000 đến 35.000đ/kg tuỳ đơn vị và chính ngạch hay tiểu ngạch.')}</div>
          <div id="tl-perm3">${field('perM3', 'Tham khảo blog GHN: đường biển khoảng 1 đến 1,8 triệu đồng/m³. Hàng nặng mà nhỏ thường tính theo kg, hàng nhẹ mà cồng kềnh hay tính theo khối.')}</div>
          ${field('otherLot', 'Kiểm đếm, đóng gỗ, bảo hiểm… cho cả lô, chia đều theo số lượng.')}
        </div>

        <div class="panel stack">
          <h2 class="tl-sec">Bán ở Việt Nam</h2>
          <div class="grid2">${field('price')}${field('platform', 'Shopee, TikTok Shop, Lazada mỗi ngành hàng một mức. Xem lại trong trang người bán.')}</div>
          <div class="grid2">${field('ads')}${field('pack')}</div>
          <div class="grid2">${field('reserve')}${field('target')}</div>
        </div>

        <div class="row">
          <button id="tl-copy" class="btn" type="button">Chép kết quả</button>
          <button id="tl-reset" class="ghost" type="button">Về số ví dụ</button>
        </div>
      </div>

      <div class="panel stack tl-side" id="tl-out"></div>
    </div>
    <div class="tl-sticky" id="tl-sticky"></div>`;

  const $ = (s) => root.querySelector(s);
  const inputs = [...root.querySelectorAll('[data-k]')];

  function fill() {
    inputs.forEach((el) => {
      const k = el.dataset.k;
      if (el.tagName === 'SELECT') el.value = String(v[k]);
      else el.value = el.dataset.t === 'money' ? showMoney(v[k]) : showDec(v[k]);
    });
    root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === v.mode)));
  }

  function save() { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch {} }

  let summary = '';
  function render() {
    $('#tl-perkg').hidden = v.mode !== 'kg';
    $('#tl-perm3').hidden = v.mode !== 'm3';
    const r = calc(v);

    const volHeavier = r.volKg > v.weight;
    $('#tl-kg').innerHTML = v.mode === 'kg'
      ? `Cân quy đổi: <b class="mono">${num(r.volKg, 3)} kg</b>. Kg tính phí: <b class="mono">${num(r.chargeKg, 3)} kg</b>${volHeavier ? ' <span class="tl-warn">(tính theo thể tích, vì hàng cồng kềnh hơn nặng)</span>' : ' (theo cân thật)'}.`
      : `Thể tích 1 sản phẩm: <b class="mono">${num(r.m3, 5)} m³</b>, cả lô ${num(r.m3 * r.qty, 3)} m³.`;

    const mCls = !Number.isFinite(r.margin) || r.margin < 0 ? 'tl-bad' : r.margin < 0.1 ? 'tl-warn' : 'ok';
    const intlNote = v.mode === 'm3' ? `${num(r.m3, 5)} m³ × ${vnd(v.perM3)}` : `${num(r.chargeKg, 3)} kg × ${vnd(v.perKg)}`;
    const row = (a, b, note = '') => `<tr><td>${a}${note ? `<small>${note}</small>` : ''}</td><td class="mono">${b}</td></tr>`;

    $('#tl-out').innerHTML = `
      <div class="tl-big"><span class="label">Giá vốn về tay / 1 sản phẩm</span><b class="mono">${vnd(r.landed)}</b></div>
      <div class="tl-kpi">
        <div><span class="label">Lãi / 1 sản phẩm</span><b class="mono ${mCls}">${vnd(r.profit)}</b></div>
        <div><span class="label">Biên lãi</span><b class="mono ${mCls}">${pct(r.margin)}</b></div>
        <div><span class="label">Giá hoà vốn</span><b class="mono">${vnd(r.breakEven)}</b></div>
        <div><span class="label">Giá để lãi ${num(v.target, 1)}%</span><b class="mono">${vnd(r.targetPrice)}</b></div>
      </div>
      <table class="tl-table">
        ${row('Tiền hàng', vnd(r.goods), `${num(v.cny)} tệ × ${vnd(v.rate)}`)}
        ${row('Ship nội địa Trung Quốc', vnd(r.shipCn), `${num(v.shipCn)} tệ chia ${r.qty} cái`)}
        ${row('Phí đặt hàng hộ', vnd(r.orderFee), `${num(v.orderFee)}% tiền hàng`)}
        ${row('Cước về Việt Nam', vnd(r.intl), intlNote)}
        ${r.other ? row('Phí khác', vnd(r.other), `${vnd(v.otherLot)} chia ${r.qty} cái`) : ''}
        <tr class="tl-sum"><td>Giá vốn về tay</td><td class="mono">${vnd(r.landed)}</td></tr>
        ${row('Giá bán', vnd(v.price))}
        ${row('Phí sàn', '−' + vnd(r.platform), `${num(v.platform)}% giá bán`)}
        ${row('Quảng cáo', '−' + vnd(v.ads))}
        ${row('Đóng gói', '−' + vnd(v.pack))}
        ${row('Dự phòng lỗi, hoàn', '−' + vnd(r.reserve), `${num(v.reserve)}% giá vốn`)}
        <tr class="tl-sum"><td>Lãi</td><td class="mono ${mCls}">${vnd(r.profit)}</td></tr>
      </table>
      <div class="tl-kpi">
        <div><span class="label">Vốn cả lô (${r.qty} cái)</span><b class="mono">${vnd(r.lotCost)}</b></div>
        <div><span class="label">Lãi cả lô nếu bán hết</span><b class="mono ${mCls}">${vnd(r.lotProfit)}</b></div>
      </div>
      <p class="note">Lãi trên vốn: ${pct(r.roi)}. Vốn cả lô chưa gồm quảng cáo và phí sàn, vì các khoản đó trả khi bán.</p>`;

    $('#tl-sticky').innerHTML = `<span>Vốn <b class="mono">${vnd(r.landed)}</b></span><span>Lãi <b class="mono ${mCls}">${vnd(r.profit)} · ${pct(r.margin)}</b></span>`;

    summary = [
      `Giá 1688: ${num(v.cny)} tệ, tỷ giá ${vnd(v.rate)}, ${r.qty} cái`,
      `Giá vốn về tay: ${vnd(r.landed)}/cái`,
      `  Tiền hàng ${vnd(r.goods)}, ship nội địa ${vnd(r.shipCn)}, đặt hàng hộ ${vnd(r.orderFee)}, cước về VN ${vnd(r.intl)}${r.other ? `, phí khác ${vnd(r.other)}` : ''}`,
      `Giá bán: ${vnd(v.price)}, phí sàn ${num(v.platform)}%, quảng cáo ${vnd(v.ads)}, đóng gói ${vnd(v.pack)}, dự phòng ${num(v.reserve)}%`,
      `Lãi: ${vnd(r.profit)}/cái (biên ${pct(r.margin)}), cả lô ${vnd(r.lotProfit)}`,
      `Giá hoà vốn: ${vnd(r.breakEven)}. Giá để lãi ${num(v.target, 1)}%: ${vnd(r.targetPrice)}`,
    ].join('\n');
  }

  inputs.forEach((el) => {
    const k = el.dataset.k;
    const t = el.dataset.t;
    const read = () => {
      v[k] = el.tagName === 'SELECT' ? +el.value : t === 'money' ? parseMoney(el.value) : t === 'int' ? Math.floor(parseDec(el.value)) : parseDec(el.value);
      save();
      render();
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', read);
    // Gõ xong thì định dạng lại tiền cho dễ đọc (149000 → 149.000).
    if (t === 'money') el.addEventListener('blur', () => { el.value = showMoney(v[k]); });
    el.addEventListener('focus', () => { if (el.select) setTimeout(() => el.select(), 0); });
  });
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    v.mode = b.dataset.mode;
    fill(); save(); render();
  }));
  $('#tl-copy').addEventListener('click', () => copy(summary));
  $('#tl-reset').addEventListener('click', () => {
    v = { ...DEFAULTS };
    try { localStorage.removeItem(STORE); } catch {}
    fill(); render();
    toast('Đã về số ví dụ');
  });

  fill();
  render();
}
