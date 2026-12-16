// Chiều cao khung ghim ở đáy màn hình. Hàm thuần, không đụng DOM.
export const DOCK_MIN = 140; // thấp hơn thì coi như thu nhỏ
export const DOCK_DEFAULT = 340;
export const HEAD_H = 44; // chiều cao thanh tiêu đề khi thu nhỏ
const TOP_GAP = 40; // phóng to vẫn chừa một khoảng trên cùng để thấy trang

/** Giữ chiều cao khung trong khoảng cho phép theo chiều cao cửa sổ vh. */
export function clampHeight(h, vh) {
  const max = Math.max(DOCK_MIN, vh - TOP_GAP);
  return Math.round(Math.min(Math.max(Number(h) || DOCK_DEFAULT, DOCK_MIN), max));
}

/** Chiều cao tối đa khi phóng to. */
export const maxHeight = (vh) => Math.max(DOCK_MIN, vh - TOP_GAP);

/** Kéo mép trên khung lên (dy âm) hoặc xuống (dy dương) từ chiều cao h0. */
export function dragHeight(h0, dy, vh) {
  return clampHeight(h0 - dy, vh);
}
