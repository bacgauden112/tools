// Content script thường không import được module, nên chỉ nạp content/app.js (ES module) của extension.
(async () => {
  try {
    const { start } = await import(chrome.runtime.getURL('content/app.js'));
    start();
  } catch (e) {
    console.warn('[Tính lãi] Không khởi động được:', e);
  }
})();
