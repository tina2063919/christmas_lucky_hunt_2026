/**
 * Service Worker：只用來顯示系統通知（Android 的 Chrome 必須透過 Service Worker 才能跳通知）
 * 不做離線快取，網站內容一律從網路讀取。
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// 點通知：切回已開啟的網站，沒有的話開新視窗
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const client = list[0];
      return client ? client.focus() : self.clients.openWindow('./');
    }),
  );
});
