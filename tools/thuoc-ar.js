// Thước AR: đo khoảng cách bằng camera (WebXR + ARCore).
// Phần AR là trang riêng /thuoc-ar/ vì cần toàn màn hình; tool này chỉ giới thiệu và mở trang đó.
import { SITE_URL } from '../assets/config.js';

const LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
const PAGE = '/thuoc-ar/';

export default async function mount(root, { loadScript, copy }) {
  const url = SITE_URL + PAGE;
  root.innerHTML = `
    <div class="grid2">
      <div class="panel stack">
        <p style="margin:0">Đo khoảng cách thật bằng camera điện thoại: ngắm điểm đầu, bấm <b>+</b>, ngắm điểm cuối, bấm <b>+</b>.
          Có chế độ đo nối tiếp để tính tổng chiều dài, đổi cm / inch.</p>
        <p class="note">Cần điện thoại Android hỗ trợ ARCore (có “Google Play Services for AR”) và mở bằng Chrome.
          Sai số thường khoảng 1–2 cm ở cự ly 1–2 m; đo ở chỗ đủ sáng, bề mặt có vân sẽ chuẩn hơn.</p>
        <p id="ar-status" class="note"></p>
        <div class="row">
          <a class="btn" href="${PAGE}">Mở Thước AR</a>
          <button id="ar-copy" class="ghost" type="button">Chép link</button>
        </div>
      </div>
      <div class="panel stack" style="align-items:center">
        <div class="note">Đang ở máy tính? Quét mã này bằng điện thoại:</div>
        <div id="ar-qr" style="width:180px;background:#fff;padding:8px;border-radius:8px"></div>
        <div class="mono note" style="word-break:break-all;text-align:center">${url}</div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  $('#ar-copy').addEventListener('click', () => copy(url));

  // Báo trước máy này có chạy được AR không
  const status = $('#ar-status');
  if (!navigator.xr) status.textContent = 'Trình duyệt này chưa hỗ trợ WebXR, hãy mở trên Chrome Android.';
  else navigator.xr.isSessionSupported('immersive-ar').then((ok) => {
    status.textContent = ok ? '✓ Máy này hỗ trợ AR, bấm “Mở Thước AR” để đo.' : 'Máy/trình duyệt này không hỗ trợ AR, hãy mở trên điện thoại.';
    status.className = ok ? 'note ok' : 'note';
  }).catch(() => {});

  try {
    await loadScript(LIB);
    const qr = window.qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    $('#ar-qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch (e) {
    $('#ar-qr').style.display = 'none';
  }
}
