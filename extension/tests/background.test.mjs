// Kiểm tra background.js với chrome.* giả. Chạy: node extension/tests/background.test.mjs
// background.js với chrome.* giả: tách cửa sổ, mở lại thì focus, đóng thì báo tab gắn lại
const store = { session: {}, local: {} };
const area = (a) => ({ get: async (k) => (k in store[a] ? { [k]: store[a][k] } : {}), set: async (o) => Object.assign(store[a], structuredClone(o)) });
const L = {}; const on = (n) => ({ addListener: (f) => (L[n] = f) });
const created = [], focused = [], removed = [], toTab = [];
globalThis.chrome = {
  runtime: { id: 'ext', onMessage: on('msg'), getURL: (p) => 'chrome-extension://ext/' + p, openOptionsPage() {} },
  storage: { session: area('session'), local: area('local') },
  windows: { create: async (o) => { created.push(o); return { id: 99 }; }, update: async (id, o) => focused.push(id), remove: async (id) => { removed.push(id); await L.wrem(id); },
    onRemoved: on('wrem'), onBoundsChanged: on('wb') },
  tabs: { sendMessage: async (t, m) => toTab.push([t, m.type]), onRemoved: on('trem') },
};
await import('../background.js');
const send = (m, tab = 5) => new Promise((res) => { const r = L.msg(m, { id: 'ext', tab: { id: tab } }, res); if (r !== true) setTimeout(() => res(undefined), 5); });
const assert = (await import('node:assert/strict')).default;
assert.deepEqual(await send({ type: 'panel-state' }), { detached: false });
assert.deepEqual(await send({ type: 'detach' }), { ok: true });
assert.equal(created[0].url, 'chrome-extension://ext/panel.html?tab=5'); assert.equal(created[0].type, 'popup');
assert.deepEqual(await send({ type: 'panel-state' }), { detached: true });
await send({ type: 'detach' }); assert.equal(created.length, 1); assert.deepEqual(focused, [99]);
await L.wb({ id: 99, left: 10, top: 20, width: 500, height: 700 });
await new Promise((r) => setTimeout(r, 5));
assert.deepEqual(store.local['ui:window'], { left: 10, top: 20, width: 500, height: 700 });
await send({ type: 'close-window' }); await new Promise((r) => setTimeout(r, 5));
assert.deepEqual(removed, [99]); assert.deepEqual(toTab, [[5, 'attach']]);
assert.deepEqual(await send({ type: 'panel-state' }), { detached: false });
await send({ type: 'detach' }); assert.equal(created[1].width, 500, 'mở lại đúng kích thước đã kéo');
console.log('ok background: tách cửa sổ, mở lại thì focus, nhớ kích thước, đóng thì gắn lại');
