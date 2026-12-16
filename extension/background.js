// Service worker: dịch qua Google Dịch (khi Chrome không dịch được trên máy) và mở trang cài đặt.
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

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg?.type === 'translate-online') {
    translateMany(msg.texts || [], msg.from, msg.to)
      .then((texts) => reply({ ok: true, texts }))
      .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
    return true;
  }
  if (msg?.type === 'open-options') chrome.runtime.openOptionsPage();
});
