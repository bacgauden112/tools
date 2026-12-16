// Dịch chữ giữa tiếng Trung và tiếng Việt bằng Google Dịch (qua service worker).
// Chỉ tên, thông số sản phẩm và từ khoá người dùng gõ được gửi đi.

const cache = new Map();
export const engineLabel = () => 'Google Dịch';

async function viaGoogle(texts, from, to) {
  const r = await chrome.runtime.sendMessage({ type: 'translate-online', texts, from, to });
  if (!r?.ok) throw new Error(r?.error || 'Không dịch được qua Google Dịch');
  return r.texts;
}

/** Dịch một danh sách chữ. Trả về { texts, engine: 'online' }. */
export async function translate(texts, { from = 'zh', to = 'vi', onStatus } = {}) {
  const list = texts.map((t) => String(t || '').trim());
  const need = [...new Set(list.filter((t) => t && !cache.has(`${from}>${to}:${t}`)))];
  if (need.length) {
    onStatus?.('Đang dịch qua Google Dịch…');
    const res = await viaGoogle(need, from, to);
    need.forEach((t, i) => cache.set(`${from}>${to}:${t}`, res[i]));
  }
  return { texts: list.map((t) => (t ? cache.get(`${from}>${to}:${t}`) ?? '' : '')), engine: 'online' };
}
