// Chạy trong "thế giới" của trang (world: MAIN) để đọc dữ liệu sản phẩm mà trang 1688 / Taobao / Tmall
// để sẵn trong biến JavaScript (ví dụ window.__INIT_DATA, window.context). Script này không gửi gì ra ngoài:
// nó chỉ chuyển bản JSON của các biến đó cho phần extension (content/app.js) qua một sự kiện trên document.
(() => {
  if (window.__tlPageData) return;
  window.__tlPageData = true;

  const NAME = /data|context|config|state|detail|offer|item|sku|init|global|page|model|props/i;
  const PER_OBJECT = 4e6; // ký tự
  const TOTAL = 8e6;

  function stringify(value) {
    const seen = new WeakSet();
    try {
      const s = JSON.stringify(value, (k, x) => {
        if (typeof x === 'function' || typeof x === 'symbol') return undefined;
        if (x && typeof x === 'object') {
          if (x === window || x === document || typeof x.nodeType === 'number') return undefined;
          if (seen.has(x)) return undefined;
          seen.add(x);
        }
        return x;
      });
      return s && s.length <= PER_OBJECT ? s : null;
    } catch {
      return null;
    }
  }

  function collect() {
    const out = {};
    let total = 0;
    for (const name of Object.keys(window)) {
      if (!NAME.test(name) || name.startsWith('webkit') || name === '__tlPageData') continue;
      let v;
      try { v = window[name]; } catch { continue; }
      if (!v || typeof v !== 'object' || typeof v.nodeType === 'number' || v === window) continue;
      const s = stringify(v);
      if (!s || s.length < 50) continue;
      if (total + s.length > TOTAL) break;
      out[name] = s;
      total += s.length;
    }
    return out;
  }

  document.addEventListener('tl:req', () => {
    let detail = '{}';
    try { detail = JSON.stringify(collect()); } catch {}
    document.dispatchEvent(new CustomEvent('tl:res', { detail }));
  });
})();
