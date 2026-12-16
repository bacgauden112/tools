// Đọc và hiện số kiểu Việt Nam, giống trang tính lãi trên Hộp Đồ Nghề.
export const parseMoney = (s) => { const d = String(s).replace(/[^\d]/g, ''); return d ? +d : 0; };
export const parseDec = (s) => { const n = parseFloat(String(s).trim().replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
export const vnd = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('vi-VN') + 'đ' : '–');
export const num = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: d }) : '–');
export const pct = (n) => (Number.isFinite(n) ? (n * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%' : '–');
export const showMoney = (n) => (n ? Math.round(n).toLocaleString('vi-VN') : '0');
export const showDec = (n) => String(n ?? '').replace('.', ',');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Đọc ô nhập theo kiểu: 'money' (đồng), 'int', 'dec'. */
export function readInput(value, type) {
  if (type === 'money') return parseMoney(value);
  if (type === 'int') return Math.max(0, Math.floor(parseDec(value)));
  return parseDec(value);
}
export function showInput(value, type) {
  return type === 'money' ? showMoney(value) : showDec(value);
}
