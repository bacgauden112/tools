// Công thức tính lãi hàng nhập từ Trung Quốc, dùng chung cho 2 nơi:
//   - trang Hộp Đồ Nghề: tools/tinh-lai.js
//   - extension Chrome: extension/lib/tinh-lai-calc.js (bản copy y nguyên file này)
// Sửa công thức ở file này, rồi chạy: node extension/scripts/sync-calc.mjs
// Không dùng DOM, không có side effect khi import.

// Số ví dụ, chưa phải báo giá thật của đơn vị nào.
export const DEFAULTS = {
  cny: 15,          // giá 1 sản phẩm (tệ)
  qty: 50,          // số lượng nhập
  shipCn: 28,       // ship nội địa Trung Quốc cho cả lô (tệ)
  weight: 0.3,      // cân thật 1 sản phẩm đã đóng gói (kg)
  dimL: 20, dimW: 15, dimH: 5, // kích thước 1 sản phẩm đã đóng gói (cm)
  divisor: 5000,    // hệ số quy đổi cân nặng thể tích
  mode: 'kg',       // 'kg' | 'm3'
  rate: 3600,       // tỷ giá (đ/tệ)
  orderFee: 3,      // phí đặt hàng hộ (% tiền hàng)
  perKg: 30000,     // cước về Việt Nam (đ/kg)
  perM3: 1500000,   // cước về Việt Nam (đ/m³)
  otherLot: 0,      // phí khác cho cả lô: kiểm đếm, đóng gỗ, bảo hiểm (đ)
  price: 149000,    // giá bán (đ)
  platform: 15,     // phí sàn (% giá bán)
  ads: 20000,       // quảng cáo cho 1 đơn (đ)
  pack: 3000,       // đóng gói (đ)
  reserve: 5,       // dự phòng hàng lỗi, hoàn (% giá vốn)
  target: 20,       // biên lãi mong muốn (%)
};

/** Tính toàn bộ, theo công thức trong tài liệu tìm sản phẩm win. Mọi tiền tính bằng đồng, cho 1 sản phẩm. */
export function calc(v) {
  const qty = Math.max(1, Math.floor(v.qty) || 1);
  const goods = v.cny * v.rate;
  const shipCn = (v.shipCn * v.rate) / qty;
  const orderFee = (goods * v.orderFee) / 100;
  const volKg = (v.dimL * v.dimW * v.dimH) / (v.divisor || 5000);
  const chargeKg = Math.max(v.weight, volKg);
  const m3 = (v.dimL * v.dimW * v.dimH) / 1e6;
  const intl = v.mode === 'm3' ? m3 * v.perM3 : chargeKg * v.perKg;
  const other = v.otherLot / qty;
  const landed = goods + shipCn + orderFee + intl + other;

  const platform = (v.price * v.platform) / 100;
  const reserve = (landed * v.reserve) / 100;
  const profit = v.price - landed - platform - v.ads - v.pack - reserve;
  const margin = v.price > 0 ? profit / v.price : NaN;

  // Giá bán p để biên lãi = m: p·(1 − phí sàn − m) = giá vốn·(1 + dự phòng) + quảng cáo + đóng gói
  const fixed = landed * (1 + v.reserve / 100) + v.ads + v.pack;
  const priceFor = (m) => { const d = 1 - v.platform / 100 - m; return d > 0 ? fixed / d : NaN; };

  return {
    qty, goods, shipCn, orderFee, volKg, chargeKg, m3, intl, other, landed,
    platform, reserve, profit, margin,
    breakEven: priceFor(0),
    targetPrice: priceFor(v.target / 100),
    lotCost: landed * qty,
    lotProfit: profit * qty,
    roi: landed > 0 ? profit / landed : NaN,
  };
}
