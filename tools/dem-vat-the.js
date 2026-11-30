// Đếm vật thể: đếm viên thuốc, ốc vít, hạt… bằng camera (xử lý ảnh thuần JS, không AI).
// Phần camera là trang riêng /dem-vat-the/ (cần quyền camera); tool này chỉ giới thiệu và mở trang đó.
import { SITE_URL } from '../assets/config.js';

const LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
const PAGE = '/dem-vat-the/';

export default async function mount(root, { loadScript, copy }) {
  const url = SITE_URL + PAGE;
  root.innerHTML = `
    <div class="grid2">
      <div class="panel stack">
        <p style="margin:0">Đếm số lượng vật thể giống nhau (viên thuốc con nhộng, ốc vít, hạt…) bằng camera hoặc ảnh có sẵn.
          Xem số đếm trực tiếp, chụp lại để soát từng viên đã đánh số, sửa tay bằng <b>＋1 / －1</b>.</p>
        <p class="note">Rải vật trên nền trơn, khác màu rõ (thuốc trắng → nền tối), chụp thẳng từ trên xuống.
          Viên dính nhau được ước theo diện tích; viên chồng lên nhau sẽ bị đếm thiếu. Ảnh được xử lý ngay trên máy, không tải lên đâu.</p>
        <div class="row">
          <a class="btn" href="${PAGE}">Mở Đếm vật thể</a>
          <button id="dv-copy" class="ghost" type="button">Chép link</button>
        </div>
      </div>
      <div class="panel stack" style="align-items:center">
        <div class="note">Đang ở máy tính? Quét mã này bằng điện thoại:</div>
        <div id="dv-qr" style="width:180px;background:#fff;padding:8px;border-radius:8px"></div>
        <div class="mono note" style="word-break:break-all;text-align:center">${url}</div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  $('#dv-copy').addEventListener('click', () => copy(url));

  try {
    await loadScript(LIB);
    const qr = window.qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    $('#dv-qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch (e) {
    $('#dv-qr').style.display = 'none';
  }
}
