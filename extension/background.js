// Service worker: dịch qua Google Dịch, mở trang cài đặt, và quản lý cửa sổ tính lãi tách riêng khỏi trang.
// Chỉ gửi chữ cần dịch (tên, thông số sản phẩm, từ khoá) tới translate.googleapis.com, không gửi gì khác.

const GTX = 'https://translate.googleapis.com/translate_a/single';
const CODE = { zh: 'zh-CN', vi: 'vi' };
const MAX_CHUNK = 1500;

async function gtx(text, from, to) {
  const url = `${GTX}?client=gtx&sl=${CODE[from] || from}&tl=${CODE[to] || to}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Dịch trả lỗi ${res.status}`);
  const data = await res.json();
  return (data?.[0] || []).map((seg) => seg?.[0] || '').join('');
}

/** Dịch nhiều đoạn: gộp lại bằng xuống dòng cho ít request, nếu số dòng trả về lệch thì dịch từng đoạn. */
async function translateMany(texts, from, to) {
  const clean = texts.map((t) => String(t).replace(/\s*\n\s*/g, ' ').trim());
  const out = new Array(clean.length);
  let i = 0;
  while (i < clean.length) {
    const start = i;
    let len = 0;
    while (i < clean.length && (i === start || len + clean[i].length + 1 <= MAX_CHUNK)) { len += clean[i].length + 1; i++; }
    const part = clean.slice(start, i);
    const lines = (await gtx(part.join('\n'), from, to)).split('\n');
    if (lines.length === part.length) lines.forEach((l, j) => (out[start + j] = l.trim()));
    else for (let j = 0; j < part.length; j++) out[start + j] = (await gtx(part[j], from, to)).trim();
  }
  return out;
}

// ---- Cửa sổ riêng: mỗi tab sản phẩm có tối đa 1 cửa sổ panel.html?tab=<id> ----
// Ghi nhớ tab nào đang tách ở chrome.storage.session (mất khi đóng Chrome), kích thước cửa sổ ở chrome.storage.local.
const WIN_KEY = 'ui:window';
async function windows() { return (await chrome.storage.session.get('detached')).detached || {}; } // { tabId: windowId }
async function saveWindows(map) { await chrome.storage.session.set({ detached: map }); }

async function openWindow(tabId) {
  const map = await windows();
  if (map[tabId]) {
    try { await chrome.windows.update(map[tabId], { focused: true }); return; } catch { delete map[tabId]; }
  }
  const b = (await chrome.storage.local.get(WIN_KEY))[WIN_KEY] || {};
  const w = await chrome.windows.create({
    url: chrome.runtime.getURL(`panel.html?tab=${tabId}`),
    type: 'popup',
    width: b.width || 460,
    height: b.height || 780,
    ...(b.left != null ? { left: b.left, top: b.top } : {}),
  });
  map[tabId] = w.id;
  await saveWindows(map);
}

async function closeWindow(tabId) {
  const map = await windows();
  if (map[tabId]) await chrome.windows.remove(map[tabId]).catch(() => {});
}

chrome.windows.onRemoved.addListener(async (windowId) => {
  const map = await windows();
  const tabId = Object.keys(map).find((t) => map[t] === windowId);
  if (!tabId) return;
  delete map[tabId];
  await saveWindows(map);
  chrome.tabs.sendMessage(+tabId, { type: 'attach' }).catch(() => {});
});
chrome.windows.onBoundsChanged?.addListener(async (w) => {
  const map = await windows();
  if (Object.values(map).includes(w.id)) chrome.storage.local.set({ [WIN_KEY]: { left: w.left, top: w.top, width: w.width, height: w.height } });
});
chrome.tabs.onRemoved.addListener((tabId) => closeWindow(tabId));

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg?.type === 'translate-online') {
    translateMany(msg.texts || [], msg.from, msg.to)
      .then((texts) => reply({ ok: true, texts }))
      .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
    return true;
  }
  if (msg?.type === 'open-options') chrome.runtime.openOptionsPage();
  const tabId = sender.tab?.id;
  if (tabId == null) return;
  if (msg?.type === 'panel-state') { windows().then((m) => reply({ detached: !!m[tabId] })); return true; }
  if (msg?.type === 'detach') { openWindow(tabId).then(() => reply({ ok: true }), (e) => reply({ ok: false, error: String(e?.message || e) })); return true; }
  if (msg?.type === 'focus-window') openWindow(tabId);
  if (msg?.type === 'close-window') closeWindow(tabId);
});
