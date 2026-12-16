// Dịch chữ giữa tiếng Trung và tiếng Việt.
// Ưu tiên bộ dịch có sẵn trong Chrome (Translator API, chạy trên máy, không gửi chữ ra ngoài).
// Nếu Chrome trên máy chưa có cặp ngôn ngữ đó, và cài đặt cho phép, thì nhờ service worker gọi Google Dịch.

const cache = new Map();
const LABEL = { local: 'Chrome dịch trên máy', online: 'Google Dịch' };
export const engineLabel = (e) => LABEL[e] || '';

async function viaChrome(texts, from, to, onStatus) {
  const T = globalThis.Translator;
  if (!T) return null;
  const opts = { sourceLanguage: from, targetLanguage: to };
  const av = await T.availability(opts);
  if (av === 'unavailable') return null;
  if (av !== 'available') onStatus?.('Chrome đang tải gói dịch lần đầu…');
  const tr = await T.create({
    ...opts,
    monitor(m) {
      m.addEventListener('downloadprogress', (e) => onStatus?.(`Chrome đang tải gói dịch ${Math.round((e.loaded || 0) * 100)}%`));
    },
  });
  const out = [];
  for (const t of texts) out.push((await tr.translate(t)).trim());
  tr.destroy?.();
  return out;
}

async function viaGoogle(texts, from, to) {
  const r = await chrome.runtime.sendMessage({ type: 'translate-online', texts, from, to });
  if (!r?.ok) throw new Error(r?.error || 'Không dịch được qua Google Dịch');
  return r.texts;
}

/**
 * Dịch một danh sách chữ. mode: 'auto' | 'local' | 'online'.
 * Trả về { texts, engine } với engine là 'local' hoặc 'online'.
 */
export async function translate(texts, { from = 'zh', to = 'vi', mode = 'auto', onStatus } = {}) {
  const list = texts.map((t) => String(t || '').trim());
  const need = [...new Set(list.filter((t) => t && !cache.has(`${from}>${to}:${t}`)))];
  let engine = 'local';
  if (need.length) {
    let res = null;
    let localError = null;
    if (mode !== 'online') {
      try { res = await viaChrome(need, from, to, onStatus); } catch (e) { localError = e; }
    }
    if (!res) {
      if (mode === 'local') {
        throw new Error(localError ? `Chrome không dịch được: ${localError.message}` : 'Chrome trên máy này chưa dịch được tiếng Trung sang tiếng Việt. Có thể bật Google Dịch trong Cài đặt.');
      }
      onStatus?.('Đang dịch qua Google Dịch…');
      res = await viaGoogle(need, from, to);
      engine = 'online';
    }
    need.forEach((t, i) => cache.set(`${from}>${to}:${t}`, { text: res[i], engine }));
  } else if (list.some(Boolean)) {
    engine = cache.get(`${from}>${to}:${list.find(Boolean)}`)?.engine || 'local';
  }
  return { texts: list.map((t) => (t ? cache.get(`${from}>${to}:${t}`)?.text ?? '' : '')), engine };
}
