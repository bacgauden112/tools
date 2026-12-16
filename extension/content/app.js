// Khung "Tính lãi" nổi trên trang sản phẩm 1688 / Taobao / Tmall.
// Kéo thanh tiêu đề để di chuyển, kéo cạnh hoặc góc để co giãn, nháy đúp thanh tiêu đề để về chỗ cũ.
// Nút ⧉ tách khung ra cửa sổ riêng (panel.html); đóng cửa sổ đó hoặc bấm "Gắn lại" thì khung nổi lại trên trang.
import { getPrefs } from '../lib/settings.js';
import { mountPanel, PANEL_CSS } from '../lib/panel.js';
import { clampRect, moveRect, resizeRect } from '../lib/geometry.js';
import { extractProduct, detectSite, productId } from './extract.js';

const GEO_KEY = 'ui:float';
const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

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

const SHELL_CSS = `
:host { all: initial; }
.box.float { position: fixed; right: 16px; bottom: 16px; z-index: 2147483646; width: 380px; max-height: calc(100vh - 32px);
  border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 12px 32px rgba(15, 25, 40, .22); }
.box.float .head { cursor: move; border-radius: 12px 12px 0 0; }
.box.float.min .body, .box.float.detached .body { display: none; }
.box.float.min, .box.float.detached { height: auto !important; width: auto !important; min-width: 260px; max-width: 380px; }
.box.float.min .head, .box.float.detached .head { border-bottom: 0; }
.box.min .rz, .box.detached .rz { display: none; }
.box:not(.detached) .when-detached, .box.detached .when-attached { display: none; }
.box.detached .sum::after { content: " · đang mở ở cửa sổ riêng"; }
.box.moving { user-select: none; box-shadow: 0 16px 40px rgba(15, 25, 40, .3); }
.rz { position: absolute; z-index: 1; }
.rz.n, .rz.s { left: 10px; right: 10px; height: 8px; cursor: ns-resize; }
.rz.e, .rz.w { top: 10px; bottom: 10px; width: 8px; cursor: ew-resize; }
.rz.n { top: -4px; } .rz.s { bottom: -4px; } .rz.e { right: -4px; } .rz.w { left: -4px; }
.rz.ne, .rz.nw, .rz.se, .rz.sw { width: 14px; height: 14px; }
.rz.ne { top: -4px; right: -4px; cursor: nesw-resize; } .rz.sw { bottom: -4px; left: -4px; cursor: nesw-resize; }
.rz.nw { top: -4px; left: -4px; cursor: nwse-resize; } .rz.se { bottom: -4px; right: -4px; cursor: nwse-resize; }
.rz.se::after { content: ""; position: absolute; right: 6px; bottom: 6px; width: 8px; height: 8px;
  border-right: 2px solid var(--muted); border-bottom: 2px solid var(--muted); opacity: .5; border-radius: 0 0 3px 0; }
`;

export async function start() {
  const site = detectSite(location.href);
  const id = productId(location.href);
  if (!site || !id) return;
  const prefs = await getPrefs();
  if (!prefs.showPanel) return;
  if (document.getElementById('tl-tinh-lai-host')) return;

  const key = `${site}:${id}`;
  const win = document.defaultView || globalThis;
  let product = null;
  let minimized = false;
  try { minimized = sessionStorage.getItem('tl:min') === '1'; } catch {}
  const state = await chrome.runtime.sendMessage({ type: 'panel-state' }).catch(() => null);
  let detached = !!state?.detached;

  const host = document.createElement('div');
  host.id = 'tl-tinh-lai-host';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${PANEL_CSS}${SHELL_CSS}</style><div class="box float" role="complementary" aria-label="Tính lãi"></div>`;
  document.documentElement.append(host);
  const box = shadow.querySelector('.box');

  const actions = `
    <button class="icon when-attached" id="detach" title="Tách ra cửa sổ riêng" aria-label="Tách ra cửa sổ riêng">⧉</button>
    <button class="icon when-attached" id="min" title="Thu gọn / mở rộng" aria-label="Thu gọn hoặc mở rộng">▾</button>
    <button class="btn when-detached" id="focuswin" title="Mở cửa sổ tính lãi">Mở</button>
    <button class="btn when-detached" id="attach" title="Đóng cửa sổ riêng, hiện lại khung trên trang">Gắn lại</button>
    <button class="icon" id="close" title="Ẩn trên trang này" aria-label="Ẩn">×</button>`;
  const panel = await mountPanel(shadow, box, { site, key, url: location.href, reread: readAndPush, actions });
  const $ = (s) => shadow.getElementById(s);

  // ---- Vị trí, kích thước ----
  box.insertAdjacentHTML('beforeend', DIRS.map((d) => `<div class="rz ${d}" data-dir="${d}" aria-hidden="true"></div>`).join(''));
  let geo = (await chrome.storage.local.get(GEO_KEY))[GEO_KEY] || null; // { left, top, width, height|null } hoặc null = góc phải dưới
  const vw = () => win.innerWidth || document.documentElement.clientWidth;
  const vh = () => win.innerHeight || document.documentElement.clientHeight;
  function applyGeo() {
    const s = box.style;
    if (!geo) { s.left = s.top = s.width = s.height = s.maxHeight = ''; s.right = s.bottom = ''; return; }
    geo = clampRect(geo, vw(), vh());
    Object.assign(s, { left: geo.left + 'px', top: geo.top + 'px', right: 'auto', bottom: 'auto', width: geo.width + 'px',
      height: geo.height == null ? '' : geo.height + 'px', maxHeight: geo.height == null ? `${Math.max(160, vh() - geo.top - 8)}px` : 'none' });
  }
  const saveGeo = () => (geo ? chrome.storage.local.set({ [GEO_KEY]: geo }) : chrome.storage.local.remove(GEO_KEY));
  const current = () => { const r = box.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };

  function drag(e, onMove) {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    box.classList.add('moving');
    const move = (ev) => { onMove(ev.clientX - sx, ev.clientY - sy); applyGeo(); };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      box.classList.remove('moving');
      saveGeo();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  $('head').addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input')) return;
    const s = current();
    const keepH = geo?.height ?? null;
    drag(e, (dx, dy) => { geo = moveRect({ ...s, height: keepH }, dx, dy, vw(), vh()); });
  });
  $('head').addEventListener('dblclick', (e) => {
    if (e.target.closest('button, a, input')) return;
    geo = null; applyGeo(); saveGeo();
  });
  box.querySelectorAll('.rz').forEach((h) => h.addEventListener('pointerdown', (e) => {
    const s = current();
    drag(e, (dx, dy) => { geo = resizeRect(s, h.dataset.dir, dx, dy, vw(), vh()); });
  }));
  win.addEventListener?.('resize', () => { if (geo) applyGeo(); });
  applyGeo();

  // ---- Thu gọn, ẩn, tách cửa sổ ----
  function setMin(on) {
    minimized = on;
    box.classList.toggle('min', on);
    $('min').textContent = on ? '▴' : '▾';
    try { sessionStorage.setItem('tl:min', on ? '1' : '0'); } catch {}
  }
  function setDetached(on) {
    detached = on;
    box.classList.toggle('detached', on);
    if (on) push();
  }
  setMin(minimized);
  setDetached(detached);
  $('min').addEventListener('click', () => setMin(!minimized));
  $('close').addEventListener('click', () => { if (detached) chrome.runtime.sendMessage({ type: 'close-window' }); host.remove(); });
  $('detach').addEventListener('click', async () => {
    const r = await chrome.runtime.sendMessage({ type: 'detach' }).catch(() => null);
    if (r?.ok) setDetached(true);
  });
  $('focuswin').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'focus-window' }));
  $('attach').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'close-window' }));

  // Gửi dữ liệu trang sang cửa sổ riêng (nếu đang tách)
  const info = () => ({ site, key, url: location.href, product });
  function push() { if (detached && product) chrome.runtime.sendMessage({ type: 'product', ...info() }).catch(() => {}); }
  async function readAndPush() {
    product = await readProduct();
    panel.setProduct(product);
    push();
    return product;
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (msg?.type === 'get-product') { reply(info()); return; }
    if (msg?.type === 'reread') { readAndPush().then(() => reply(info())); return true; }
    if (msg?.type === 'attach') setDetached(false);
  });

  await readAndPush();
  // Trang tải dần (thông số, giá ưu đãi hiện sau, hoặc chỉ hiện khi bấm tab 参数信息), nên đọc lại khi trang thay đổi.
  // Giới hạn số lần đọc lại cho đỡ nặng máy.
  let rereads = 0;
  let timer = null;
  const refresh = async () => {
    if (rereads++ >= 8) { mo.disconnect(); return; }
    const next = await readProduct();
    if (JSON.stringify(next) === JSON.stringify(product) || (!next.title && product?.title)) return;
    product = next;
    panel.setProduct(product);
    push();
  };
  const mo = new MutationObserver((list) => {
    if (list.every((m) => host.contains(m.target) || m.target === host)) return;
    clearTimeout(timer);
    timer = setTimeout(refresh, 1500);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 90000);
}
