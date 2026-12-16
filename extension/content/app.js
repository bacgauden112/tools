// Khung "Tính lãi" ghim ở đáy màn hình trên trang sản phẩm 1688 / Taobao / Tmall, rộng hết bề ngang trang.
// Kéo mép trên để đổi chiều cao; nút — thu nhỏ còn thanh tiêu đề, nút ▢ phóng to gần hết màn hình, nháy đúp thanh tiêu đề để phóng to / trả lại.
// Nút ⧉ tách khung ra cửa sổ riêng (panel.html); đóng cửa sổ đó hoặc bấm "Gắn lại" thì khung ghim lại ở đáy trang.
import { getPrefs } from '../lib/settings.js';
import { mountPanel, PANEL_CSS } from '../lib/panel.js';
import { clampHeight, dragHeight, maxHeight, HEAD_H } from '../lib/geometry.js';
import { extractProduct, detectSite, productId } from './extract.js';

const DOCK_KEY = 'ui:dock'; // { height, state: 'normal' | 'min' | 'max' }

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
.box.dock { position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147483646; height: 340px;
  border-top: 1px solid var(--line); box-shadow: 0 -8px 28px rgba(15, 25, 40, .18); }
.box.dock.min, .box.dock.detached { height: auto !important; }
.box.dock.min .body, .box.dock.detached .body { display: none; }
.box.dock.min .head, .box.dock.detached .head { border-bottom: 0; }
.box:not(.detached) .when-detached, .box.detached .when-attached { display: none; }
.box.detached .pname::after { content: " · đang mở ở cửa sổ riêng"; color: var(--muted); font-weight: 400; }
.grip { position: absolute; left: 0; right: 0; top: -5px; height: 10px; cursor: ns-resize; z-index: 1; }
.grip::after { content: ""; position: absolute; left: 50%; top: 3px; width: 44px; height: 4px; margin-left: -22px; border-radius: 4px; background: var(--line); }
.grip:hover::after, .box.sizing .grip::after { background: var(--accent); }
.box.min .grip, .box.detached .grip { display: none; }
.box.sizing { user-select: none; }
.head { cursor: default; }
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
  const state = await chrome.runtime.sendMessage({ type: 'panel-state' }).catch(() => null);
  let detached = !!state?.detached;
  let dock = { height: undefined, state: 'normal', ...((await chrome.storage.local.get(DOCK_KEY))[DOCK_KEY] || {}) };

  const host = document.createElement('div');
  host.id = 'tl-tinh-lai-host';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${PANEL_CSS}${SHELL_CSS}</style><div class="box dock" role="complementary" aria-label="Tính lãi"></div>`;
  document.documentElement.append(host);
  // Khoảng trống cuối trang bằng chiều cao khung, để khung không che mất phần cuối trang
  const spacer = document.createElement('div');
  spacer.id = 'tl-tinh-lai-spacer';
  spacer.setAttribute('aria-hidden', 'true');
  document.body.append(spacer);
  const box = shadow.querySelector('.box');

  const actions = `
    <button class="icon when-attached" id="detach" title="Tách ra cửa sổ riêng" aria-label="Tách ra cửa sổ riêng">⧉</button>
    <button class="icon when-attached" id="min" title="Thu nhỏ" aria-label="Thu nhỏ">—</button>
    <button class="icon when-attached" id="max" title="Phóng to" aria-label="Phóng to">▢</button>
    <button class="btn when-detached" id="focuswin" title="Mở cửa sổ tính lãi">Mở</button>
    <button class="btn when-detached" id="attach" title="Đóng cửa sổ riêng, ghim lại khung ở đáy trang">Gắn lại</button>
    <button class="icon" id="close" title="Ẩn trên trang này" aria-label="Ẩn">×</button>`;
  const panel = await mountPanel(shadow, box, { site, key, url: location.href, reread: readAndPush, actions });
  const $ = (s) => shadow.getElementById(s);

  // ---- Chiều cao, thu nhỏ, phóng to ----
  box.insertAdjacentHTML('afterbegin', '<div class="grip" id="grip" title="Kéo lên, kéo xuống để đổi chiều cao" aria-hidden="true"></div>');
  const vh = () => win.innerHeight || document.documentElement.clientHeight;
  function layout() {
    const s = dock.state;
    const h = s === 'max' ? maxHeight(vh()) : clampHeight(dock.height, vh());
    box.classList.toggle('min', s === 'min');
    box.style.height = s === 'min' ? '' : h + 'px';
    spacer.style.height = (detached || s === 'min' ? HEAD_H : h) + 'px';
    $('min').textContent = s === 'min' ? '▴' : '—';
    $('min').title = s === 'min' ? 'Mở lại' : 'Thu nhỏ';
    $('min').setAttribute('aria-label', $('min').title);
    $('max').textContent = s === 'max' ? '❐' : '▢';
    $('max').title = s === 'max' ? 'Trả về chiều cao cũ' : 'Phóng to';
    $('max').setAttribute('aria-label', $('max').title);
  }
  const saveDock = () => chrome.storage.local.set({ [DOCK_KEY]: dock });
  function setState(st) { dock.state = st; layout(); saveDock(); }

  $('grip').addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sy = e.clientY;
    const h0 = box.getBoundingClientRect().height || clampHeight(dock.height, vh());
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    box.classList.add('sizing');
    const move = (ev) => { dock.height = dragHeight(h0, ev.clientY - sy, vh()); dock.state = 'normal'; layout(); };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      box.classList.remove('sizing');
      saveDock();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
  $('min').addEventListener('click', () => setState(dock.state === 'min' ? 'normal' : 'min'));
  $('max').addEventListener('click', () => setState(dock.state === 'max' ? 'normal' : 'max'));
  $('head').addEventListener('dblclick', (e) => {
    if (e.target.closest('button, a, input') || detached) return;
    setState(dock.state === 'max' ? 'normal' : 'max');
  });
  win.addEventListener?.('resize', layout);

  // ---- Ẩn, tách cửa sổ ----
  function setDetached(on) {
    detached = on;
    box.classList.toggle('detached', on);
    layout();
    if (on) push();
  }
  setDetached(detached);
  $('close').addEventListener('click', () => { if (detached) chrome.runtime.sendMessage({ type: 'close-window' }); host.remove(); spacer.remove(); });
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
    if (list.every((m) => host.contains(m.target) || m.target === host || m.target === spacer || [...m.addedNodes].every((n) => n === spacer))) return;
    clearTimeout(timer);
    timer = setTimeout(refresh, 1500);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 90000);
}
