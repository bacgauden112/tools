// Tính vị trí, kích thước khung nổi khi kéo đi hoặc kéo giãn. Hàm thuần, không đụng DOM.
export const MIN_W = 300;
export const MIN_H = 160;
const HEAD = 44; // luôn để lộ thanh tiêu đề trong màn hình để còn kéo lại được

const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), Math.max(lo, hi));

/** Giữ khung trong màn hình. height null = cao tự động theo nội dung. */
export function clampRect(r, vw, vh) {
  const width = clamp(r.width, MIN_W, vw);
  const height = r.height == null ? null : clamp(r.height, MIN_H, vh);
  return {
    left: clamp(r.left, 0, vw - width),
    top: clamp(r.top, 0, vh - (height ?? HEAD)),
    width,
    height,
  };
}

/** Kéo khung đi một đoạn dx, dy. */
export function moveRect(s, dx, dy, vw, vh) {
  return clampRect({ ...s, left: s.left + dx, top: s.top + dy }, vw, vh);
}

/** Kéo giãn từ cạnh hoặc góc dir ('n','s','e','w','ne','nw','se','sw'). s.height phải là số. */
export function resizeRect(s, dir, dx, dy, vw, vh) {
  let { left, top, width, height } = s;
  if (dir.includes('e')) width = clamp(s.width + dx, MIN_W, vw - s.left);
  if (dir.includes('s')) height = clamp(s.height + dy, MIN_H, vh - s.top);
  if (dir.includes('w')) {
    left = clamp(s.left + dx, 0, s.left + s.width - MIN_W);
    width = s.width + (s.left - left);
  }
  if (dir.includes('n')) {
    top = clamp(s.top + dy, 0, s.top + s.height - MIN_H);
    height = s.height + (s.top - top);
  }
  return { left, top, width, height };
}
