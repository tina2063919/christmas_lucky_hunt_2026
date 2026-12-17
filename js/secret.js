/**
 * 秘密頁面（特殊帳號）
 * ------------------------------------------------------------
 * 輸入 config.js secretRoom 的密碼後：不顯示任何任務與排行榜，
 * 登入兩秒後整個頁面轉為像素風，再以打字機效果顯示訊息。
 * 訊息以密碼加密存放，只有輸入正確密碼才解得開。
 * 登入狀態不保存，重新整理後需再輸入一次。
 */

import { SITE_CONFIG } from './config.js';
import { decryptToken } from './crypto.js';

const PIXEL_DELAY_MS = 2000;   // 登入後幾毫秒轉為像素風
const GLITCH_MS = 700;         // 轉場動畫長度
const CHAR_MS = 75;            // 每個字的打字間隔

let runId = 0; // 登出或重新進入時，讓還在跑的動畫停下

async function sha256(text) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** 密碼正確時回傳解密後的訊息，否則回傳 null */
export async function unlockSecret(password) {
  const room = SITE_CONFIG.secretRoom;
  if (!room || (await sha256(password)) !== room.passwordHash) return null;
  return decryptToken(room.message, password);
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** 標點後多停一下，讀起來像在說話 */
function pauseAfter(ch) {
  if (ch === '\n') return 420;
  if ('。？！'.includes(ch)) return 380;
  if ('，、'.includes(ch)) return 220;
  if (ch === '—') return 140;
  return 0;
}

/** 進入秘密頁面：兩秒後像素化，接著打字機顯示訊息 */
export async function playSecret(message) {
  const id = ++runId;
  const alive = () => id === runId;
  const textEl = document.getElementById('secret-text');
  const caret = document.getElementById('secret-caret');
  textEl.textContent = '';
  caret.classList.add('is-typing');
  document.body.classList.remove('is-pixel', 'is-pixelating');

  await sleep(PIXEL_DELAY_MS);
  if (!alive()) return;
  document.body.classList.add('is-pixelating');
  await sleep(GLITCH_MS / 2);
  if (!alive()) return;
  document.body.classList.add('is-pixel');
  await sleep(GLITCH_MS / 2);
  if (!alive()) return;
  document.body.classList.remove('is-pixelating');
  await sleep(500);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    if (alive()) textEl.textContent = message;
  } else {
    for (const ch of message) {
      if (!alive()) return;
      textEl.textContent += ch;
      await sleep(CHAR_MS + pauseAfter(ch));
    }
  }
  if (alive()) caret.classList.remove('is-typing');
}

/** 離開秘密頁面時停止動畫並還原畫面 */
export function stopSecret() {
  runId++;
  document.body.classList.remove('is-secret', 'is-pixel', 'is-pixelating');
  const textEl = document.getElementById('secret-text');
  if (textEl) textEl.textContent = '';
}
