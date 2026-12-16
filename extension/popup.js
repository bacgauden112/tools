import { translate, engineLabel } from './lib/translate.js';
import { getPrefs } from './lib/settings.js';

const $ = (s) => document.getElementById(s);
const LAST = 'popup:last';

// Link tìm kiếm. 1688 nhận từ khoá UTF-8 khi có charset=utf8; Taobao nhận UTF-8 sẵn; Tmall dùng trang tìm của Taobao, lọc Tmall.
const links = (q) => ({
  l1688: `https://s.1688.com/selloffer/offer_search.htm?charset=utf8&keywords=${encodeURIComponent(q)}`,
  ltb: `https://s.taobao.com/search?q=${encodeURIComponent(q)}`,
  ltm: `https://s.taobao.com/search?tab=mall&q=${encodeURIComponent(q)}`,
});

function show(zh, note = '') {
  $('zh').textContent = zh;
  $('zh').contentEditable = zh ? 'plaintext-only' : 'false';
  $('links').hidden = !zh;
  if (zh) for (const [id, url] of Object.entries(links(zh))) $(id).href = url;
  $('status').textContent = note;
}

// Người dùng sửa chữ Trung thì cập nhật link theo
$('zh').addEventListener('input', () => { const q = $('zh').textContent.trim(); for (const [id, url] of Object.entries(links(q))) $(id).href = url; });

$('f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const vi = $('vi').value.trim();
  if (!vi) return;
  $('go').disabled = true;
  try {
    const prefs = await getPrefs();
    const { texts, engine } = await translate([vi], { from: 'vi', to: 'zh', mode: prefs.translate, onStatus: (s) => ($('status').textContent = s) });
    show(texts[0], `Dịch bằng ${engineLabel(engine)}.`);
    chrome.storage.local.set({ [LAST]: { vi, zh: texts[0] } });
  } catch (err) {
    show('', err.message);
  } finally {
    $('go').disabled = false;
  }
});
$('vi').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('f').requestSubmit(); } });
$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('zh').textContent.trim());
  $('status').textContent = 'Đã chép.';
});

chrome.storage.local.get(LAST).then((r) => { if (r[LAST]) { $('vi').value = r[LAST].vi; show(r[LAST].zh); } });
$('vi').focus();
