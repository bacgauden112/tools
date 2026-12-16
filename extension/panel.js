// Cửa sổ tính lãi tách riêng khỏi trang. Lấy dữ liệu sản phẩm từ khung trên tab (content/app.js) qua tin nhắn,
// tính và dịch ngay trong cửa sổ này. Số sửa được lưu chung nên khung trên trang và cửa sổ này luôn khớp nhau.
import { mountPanel, PANEL_CSS } from './lib/panel.js';
import { SITE_NAME } from './content/extract.js';

const tabId = Number(new URLSearchParams(location.search).get('tab'));
const box = document.getElementById('box');
document.getElementById('panel-css').textContent = PANEL_CSS;

let panel = null;
let current = '';
let loading = null;

const ask = (type) => chrome.tabs.sendMessage(tabId, { type }).catch(() => null);
const actions = `<button class="btn" id="attach" title="Đóng cửa sổ này, hiện lại khung nổi trên trang">Gắn vào trang</button>`;

async function load(info) {
  if (!info?.key) {
    if (!panel) box.innerHTML = '<p class="wait">Không lấy được dữ liệu. Trang sản phẩm có thể đã đóng, đang tải lại, hoặc không phải trang 1688, Taobao, Tmall.</p>';
    return;
  }
  if (loading) await loading;
  if (panel && current === info.key) { panel.setProduct(info.product); return; }
  loading = (async () => {
    panel?.destroy();
    current = info.key;
    panel = await mountPanel(document, box, {
      site: info.site,
      key: info.key,
      url: info.url,
      reread: async () => (await ask('reread'))?.product,
      actions,
    });
    document.getElementById('attach').addEventListener('click', () => window.close());
    document.title = `Tính lãi · ${SITE_NAME[info.site] || ''}`;
    panel.setProduct(info.product);
  })();
  await loading;
  loading = null;
}

// Trang tự đọc lại (thêm thông số, chuyển sang sản phẩm khác) thì gửi dữ liệu mới sang đây
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'product' && sender.tab?.id === tabId) load(msg);
});

load(await ask('get-product'));
