// Soạn đoạn văn bản để dán sang Claude (Claude Desktop hoặc claude.ai) cho Claude phân tích sản phẩm và viết báo cáo.
// Module thuần, không đụng DOM, không gửi gì ra ngoài: trang tính lãi và extension 1688/Taobao dùng chung.
// Không phải một tool, nên không đăng ký trong registry.js.
//
// buildClaudePrompt(products, opts?) → string
//   products: [{ name, link, note, inputs, result }]
//     name   – tên sản phẩm (tuỳ chọn)
//     link   – link 1688/Taobao/Tmall (tuỳ chọn)
//     note   – ghi chú người dùng: đã bán, tỷ lệ khách quay lại, số sao, đối thủ trên Shopee… (tuỳ chọn)
//     inputs – các số nhập của trang tính lãi (DEFAULTS trong tinh-lai.js)
//     result – kết quả calc(inputs)
//     extra  – (tuỳ chọn) object số liệu khác extension đọc được, ví dụ { 'Đã bán 30 ngày': '1.200', 'Tỷ lệ khách quay lại': '38%' }
//   opts.goal – (tuỳ chọn) mục tiêu người dùng ghi thêm, ví dụ "vốn 20 triệu, bán trên Shopee"

const vnd = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('vi-VN') + 'đ' : 'không tính được');
const num = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: d }) : 'không rõ');
const pct = (n) => (Number.isFinite(n) ? (n * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%' : 'không tính được');
const clean = (s) => String(s ?? '').trim();

function productBlock(p, i) {
  const v = p.inputs || {};
  const r = p.result || {};
  const lines = [`## Sản phẩm ${i + 1}: ${clean(p.name) || '(chưa đặt tên)'}`];
  if (clean(p.link)) lines.push(`- Link: ${clean(p.link)}`);
  if (clean(p.note)) lines.push(`- Ghi chú của tôi: ${clean(p.note).replace(/\s*\n\s*/g, '; ')}`);
  if (p.extra && typeof p.extra === 'object') {
    for (const [k, val] of Object.entries(p.extra)) if (clean(val)) lines.push(`- ${k}: ${clean(val)}`);
  }
  const ship = v.mode === 'm3'
    ? `theo khối, ${vnd(v.perM3)}/m³ (1 sản phẩm ${num(r.m3, 5)} m³)`
    : `theo kg, ${vnd(v.perKg)}/kg (cân thật ${num(v.weight, 3)} kg, cân quy đổi ${num(r.volKg, 3)} kg, tính phí ${num(r.chargeKg, 3)} kg)`;
  lines.push(
    `- Giá nhập: ${num(v.cny)} tệ/cái, tỷ giá ${vnd(v.rate)}/tệ, số lượng định nhập ${num(r.qty, 0)} cái`,
    `- Kích thước đã đóng gói: ${num(v.dimL)} × ${num(v.dimW)} × ${num(v.dimH)} cm. Cước về Việt Nam ${ship}`,
    `- Ship nội địa Trung Quốc cả lô ${num(v.shipCn)} tệ, phí đặt hàng hộ ${num(v.orderFee)}% tiền hàng, phí khác cả lô ${vnd(v.otherLot)}`,
    `- Giá vốn về tay: ${vnd(r.landed)}/cái (tiền hàng ${vnd(r.goods)}, ship nội địa ${vnd(r.shipCn)}, đặt hàng hộ ${vnd(r.orderFee)}, cước về VN ${vnd(r.intl)}${r.other ? `, phí khác ${vnd(r.other)}` : ''})`,
    `- Giá bán dự kiến: ${vnd(v.price)}. Phí sàn ${num(v.platform)}%, quảng cáo ${vnd(v.ads)}/đơn, đóng gói ${vnd(v.pack)}/đơn, dự phòng lỗi và hoàn ${num(v.reserve)}% giá vốn`,
    `- Lãi: ${vnd(r.profit)}/cái, biên lãi ${pct(r.margin)}, lãi trên vốn ${pct(r.roi)}`,
    `- Giá hoà vốn: ${vnd(r.breakEven)}. Giá bán để đạt biên ${num(v.target, 1)}%: ${vnd(r.targetPrice)}`,
    `- Vốn cả lô: ${vnd(r.lotCost)}. Lãi cả lô nếu bán hết: ${vnd(r.lotProfit)}`,
  );
  return lines.join('\n');
}

export function buildClaudePrompt(products, opts = {}) {
  const list = (products || []).filter(Boolean);
  const many = list.length > 1;
  const goal = clean(opts.goal);

  return [
    `Tôi nhập hàng từ 1688, Taobao, Tmall qua đơn vị đặt hàng hộ, về bán ở Việt Nam trên Shopee và TikTok Shop. Tôi đang cân nhắc ${many ? `${list.length} sản phẩm dưới đây` : 'sản phẩm dưới đây'} và cần bạn phân tích cùng tôi xem ${many ? 'món nào' : 'món này'} có đáng nhập không.`,
    goal ? `Hoàn cảnh của tôi: ${goal}` : '',
    'Số liệu chi phí do tôi tự nhập vào trang tính lãi, một số là số ước lượng. Ghi chú là tôi tự ghi khi xem trang sản phẩm.',
    '',
    '# Số liệu',
    '',
    list.map(productBlock).join('\n\n'),
    '',
    '# Bạn làm giúp tôi',
    '',
    '1. Nếu bạn tìm được trên web: kiểm nhu cầu ở Việt Nam cho từng món. Xem trên Shopee, TikTok Shop, Lazada có ai bán chưa, giá bán phổ biến, số đã bán, và có đang theo mùa không. Ghi rõ nguồn. Nếu không tìm hoặc không mở được, nói rõ là chưa kiểm được và đưa cho tôi 3 đến 5 từ khoá tiếng Việt để tôi tự tìm. Đừng tự bịa số liệu.',
    '2. Với từng món: chấm điểm từ 1 đến 10 cho mức đáng nhập, kèm 2 đến 3 lý do chính.',
    '3. Chỉ ra rủi ro của từng món: dễ vỡ, cồng kềnh làm cước cao, hàng nhái hoặc dính thương hiệu, cần giấy tờ hay chứng nhận khi nhập về Việt Nam, đổi trả nhiều, cạnh tranh giá gắt, hàng theo mùa.',
    '4. Soát số liệu chi phí của tôi: có chỗ nào bất thường hoặc có vẻ sai không (ví dụ cân quy đổi lớn hơn cân thật, biên lãi dưới 15%, giá bán cao hơn mặt bằng trên sàn). Gợi ý giá bán hợp lý dựa trên giá hoà vốn và mặt bằng giá trên sàn.',
    many
      ? '5. So sánh và xếp hạng các món. Nói rõ món nào nên đặt thử trước, đặt thử bao nhiêu cái, và món nào nên bỏ.'
      : '5. Kết luận nên đặt thử hay bỏ, và nếu đặt thử thì bao nhiêu cái.',
    '6. Liệt kê những việc tôi nên hỏi người bán hoặc kiểm tra trước khi xuống tiền, ví dụ đặt mẫu, hỏi chất liệu, xin video thật.',
    '',
    '# Cách trình bày',
    '',
    '- Viết báo cáo bằng tiếng Việt. Nếu bạn tạo được tài liệu (artifact), hãy viết báo cáo vào đó.',
    `- Mở đầu bằng kết luận ngắn 2 đến 3 câu${many ? ', rồi một bảng xếp hạng gồm: tên, điểm, biên lãi, rủi ro lớn nhất, nên làm gì' : ''}.`,
    '- Sau đó đến phần chi tiết từng món.',
    '- Tách rõ đâu là số liệu tôi đưa, đâu là số bạn tìm được (có nguồn), đâu là phỏng đoán của bạn.',
    '- Cuối báo cáo, hỏi tôi 1 đến 2 câu nếu cần thêm thông tin để kết luận chắc hơn.',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n').replace(/\n{3,}/g, '\n\n');
}
