/**
 * 玩家登入（只可預覽）
 * ------------------------------------------------------------
 * 玩家輸入自己的密碼後，畫面只顯示「我的任務」與「積分排行榜」。
 * 密碼以 SHA-256 比對 config.js 的 playerAccounts，登入狀態存在這台裝置的瀏覽器。
 * 註：這只是畫面上的區隔，data/db.json 本身是公開的。
 */

import { SITE_CONFIG } from './config.js';

const PLAYER_STORAGE_KEY = 'xmas_lucky_hunt_2026_player';

async function sha256(text) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** 目前登入的玩家名稱（未登入為 null） */
export function getPlayer() {
  const name = localStorage.getItem(PLAYER_STORAGE_KEY);
  return SITE_CONFIG.playerAccounts.some(a => a.name === name) ? name : null;
}

/** 密碼正確時登入並回傳玩家名稱，錯誤回傳 null */
export async function loginPlayer(password) {
  const hash = await sha256(password);
  const account = SITE_CONFIG.playerAccounts.find(a => a.passwordHash === hash);
  if (!account) return null;
  localStorage.setItem(PLAYER_STORAGE_KEY, account.name);
  return account.name;
}

export function logoutPlayer() {
  localStorage.removeItem(PLAYER_STORAGE_KEY);
}
