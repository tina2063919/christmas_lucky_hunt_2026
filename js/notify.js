/**
 * 新秘密任務的手機通知
 * ------------------------------------------------------------
 * 網站放在 GitHub Pages，沒有推播伺服器，所以做法是：
 * 玩家開著網站時（包含切到背景），每次重新讀取資料就檢查有沒有新發給自己的秘密任務，
 * 有的話跳出系統通知。網站完全關閉、或手機把瀏覽器暫停時收不到。
 *
 * - Android：用 Chrome 開啟即可
 * - iPhone：需先用 Safari「加入主畫面」，再從主畫面的圖示開啟（iOS 16.4 以上）
 */

const SEEN_KEY_PREFIX = 'xmas_lucky_hunt_2026_seen_issues:';
const SEEN_PRIZES_KEY_PREFIX = 'xmas_lucky_hunt_2026_seen_prizes:';

let registration = null;

/** 註冊 Service Worker（Android 的 Chrome 需要它才能跳通知） */
export async function initNotifications() {
  if (!('serviceWorker' in navigator)) return;
  try {
    registration = await navigator.serviceWorker.register('sw.js');
  } catch {
    registration = null;
  }
}

/**
 * 目前的通知狀態
 * @returns {'granted'|'denied'|'default'|'ios-install'|'unsupported'}
 */
export function notifyStatus() {
  if ('Notification' in window) return Notification.permission;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return isIOS && !navigator.standalone ? 'ios-install' : 'unsupported';
}

/** 請求通知權限（需由使用者點擊觸發） */
export async function requestNotifyPermission() {
  if (!('Notification' in window)) return notifyStatus();
  return Notification.requestPermission();
}

// ---------- 已看過的任務（存在這台裝置） ----------

function loadSeen(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key)) ?? []);
  } catch {
    return new Set();
  }
}

/**
 * 找出新發給玩家、還沒通知過的任務，並記錄為已通知
 * （只記錄目前仍發給玩家的任務：若被取消發放後再次發放，會再通知一次）
 * @param {string} player
 * @param {{ id: string }[]} issued  目前發給這位玩家的任務
 */
export function takeNewMissions(player, issued) {
  return takeNew(SEEN_KEY_PREFIX + player, issued);
}

/** 找出新分發給玩家、還沒通知過的一番賞獎品（規則同秘密任務） */
export function takeNewPrizes(player, prizes) {
  return takeNew(SEEN_PRIZES_KEY_PREFIX + player, prizes);
}

function takeNew(key, list) {
  const seen = loadSeen(key);
  const fresh = list.filter(item => !seen.has(item.id));
  localStorage.setItem(key, JSON.stringify(list.map(item => item.id)));
  return fresh;
}

/** 跳出系統通知；沒有權限或不支援時回傳 false */
export async function showSystemNotification(title, body, tag = 'secret-mission') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const options = {
    body,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag,
    renotify: true,
    vibrate: [200, 100, 200],
  };
  try {
    if (registration) {
      await registration.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
