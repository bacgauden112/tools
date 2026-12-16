import { getFees, setFees, resetFees, getPrefs, setPrefs } from './lib/settings.js';
import { readInput, showInput } from './lib/format.js';

const fields = [...document.querySelectorAll('#fees [data-k]')];
const say = (s) => { document.getElementById('saved').textContent = s; setTimeout(() => (document.getElementById('saved').textContent = ''), 2000); };

async function load() {
  const f = await getFees();
  for (const el of fields) {
    const { k, t } = el.dataset;
    el.value = el.tagName === 'SELECT' ? String(f[k]) : showInput(f[k], t);
  }
  const p = await getPrefs();
  const radio = document.querySelector(`#prefs [name="translate"][value="${p.translate}"]`);
  if (radio) radio.checked = true;
  document.querySelector('#prefs [name="autoTranslate"]').checked = p.autoTranslate;
  document.querySelector('#prefs [name="showPanel"]').checked = p.showPanel;
}

document.getElementById('fees').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = {};
  for (const el of fields) {
    const { k, t } = el.dataset;
    f[k] = t === 'text' ? el.value : t === 'int' ? +el.value : readInput(el.value, t);
  }
  await setFees(f);
  await load();
  say('Đã lưu. Các trang sản phẩm đang mở tự tính lại.');
});
document.getElementById('reset').addEventListener('click', async () => { await resetFees(); await load(); say('Đã về số ví dụ.'); });
document.getElementById('prefs').addEventListener('change', async () => {
  await setPrefs({
    translate: document.querySelector('#prefs [name="translate"]:checked')?.value || 'auto',
    autoTranslate: document.querySelector('#prefs [name="autoTranslate"]').checked,
    showPanel: document.querySelector('#prefs [name="showPanel"]').checked,
  });
  say('Đã lưu.');
});
load();
