// Lưu cài đặt của extension trong chrome.storage.
//   - Phí chung (tỷ giá, phí đặt hàng hộ, cước, phí sàn…): chrome.storage.sync, đồng bộ theo tài khoản Chrome.
//   - Số riêng từng sản phẩm (giá bán, cân nặng, số lượng…) và bản dịch: chrome.storage.local, chỉ trên máy này.
import { DEFAULTS } from './tinh-lai-calc.js';

export const FEE_KEYS = ['rate', 'orderFee', 'mode', 'divisor', 'perKg', 'perM3', 'platform', 'ads', 'pack', 'reserve', 'target'];
export const ITEM_KEYS = ['cny', 'qty', 'shipCn', 'weight', 'dimL', 'dimW', 'dimH', 'otherLot', 'price'];

export const PREF_DEFAULTS = {
  translate: 'auto', // 'auto': Chrome dịch trên máy, không được thì Google Dịch | 'local': chỉ trên máy | 'online': luôn Google Dịch
  autoTranslate: true, // tự dịch tên sản phẩm khi mở trang
  showPanel: true, // hiện khung trên trang sản phẩm
};

const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

export async function getFees() {
  const { fees } = await chrome.storage.sync.get('fees');
  return pick({ ...DEFAULTS, ...(fees || {}) }, FEE_KEYS);
}
export async function setFees(fees) {
  await chrome.storage.sync.set({ fees: pick({ ...DEFAULTS, ...fees }, FEE_KEYS) });
}
export async function resetFees() {
  await chrome.storage.sync.remove('fees');
}

export async function getPrefs() {
  const { prefs } = await chrome.storage.sync.get('prefs');
  return { ...PREF_DEFAULTS, ...(prefs || {}) };
}
export async function setPrefs(p) {
  await chrome.storage.sync.set({ prefs: { ...(await getPrefs()), ...p } });
}

/** Dữ liệu đã lưu của 1 sản phẩm: { values: số người dùng tự sửa, tr: bản dịch đã có }. */
export async function getProduct(key) {
  const k = 'p:' + key;
  const r = await chrome.storage.local.get(k);
  return r[k] || { values: {}, tr: {} };
}
export async function setProduct(key, data) {
  await chrome.storage.local.set({ ['p:' + key]: { ...data, at: Date.now() } });
}

/** Số mặc định cho phần riêng của sản phẩm, lấy từ DEFAULTS của trang tính lãi. */
export function itemDefaults() {
  return pick(DEFAULTS, ITEM_KEYS);
}
