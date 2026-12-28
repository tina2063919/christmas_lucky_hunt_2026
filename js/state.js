/**
 * 前端狀態
 * - shared：題庫與打勾紀錄（來自 data/db.json）
 * - isEditor：是否已以主辦人身分登入（可編輯）
 * - player：已登入的玩家名稱（只可預覽：我的任務、積分排行榜）
 * - ui：僅存在本機的畫面狀態（篩選、拆封狀態等）
 */

import { PLAYERS, ISSUE_ALL, THEMES, themeListOf, diceEntries, completersOf } from './catalog.js';

export const state = {
  /** @type {{ updatedAt: string, collections: Record<string, any[]>, checks: Record<string, {timestamp: string, by?: string|string[]}>, dice?: Record<string, {id: string, rolls: number[], note: string, timestamp: string}[]>, issues?: Record<string, {timestamp: string, to: string}> } | null} */
  shared: null,
  isEditor: false,
  /** @type {string|null} */
  player: null,
  /** 特殊帳號（秘密頁面）登入中 */
  secret: false,
  /** 玩家帳號有寫入 Token，可以自己撕一番賞的籤 */
  canWrite: false,

  ui: {
    activeTab: 'props',
    filters: { props: 'ALL', electronic: 'ALL', challenges: 'ALL' },
    revealedSecrets: new Set(),
    /** 「我的任務」中已展開的已完成區塊（collection 名稱），預設收合 */
    expandedDone: new Set(),
    /** 抽題框目前顯示的 30 秒挑戰題 id */
    drawnChallenge: null,
    /** 尚未記錄的骰子點數與備註（玩家 → { rolls: string[], note: string }），重新渲染時保留 */
    diceDraft: {},
    /** 一番賞：已撕開、正在存到 GitHub 的籤（獎品 id → 抽獎人），存好前也算已開出 */
    kujiPending: new Map(),
  },
};

const EMPTY_KUJI = { prizes: [], tickets: [], draws: {}, awards: {}, quota: {} };

/**
 * 一番賞資料（data.kuji）
 * - prizes：獎品 { id, tier, name }
 * - tickets：籤紙順序（獎品 id 陣列，第 i 張籤 = 籤號 i+1）
 * - draws：開獎紀錄 獎品 id → { timestamp, by }（by：抽獎人）
 * - awards：分發紀錄 獎品 id → { timestamp, to }（主辦人分發給哪位玩家）
 * - quota：玩家 → 抽數（主辦人設定，沒設定為 0 抽）
 */
export function kuji() {
  return { ...EMPTY_KUJI, ...(state.shared?.kuji ?? {}) };
}

export function kujiPrize(prizeId) {
  return kuji().prizes.find(p => p.id === prizeId) ?? null;
}

/** 開獎紀錄（存檔中的籤也算，抽獎人為正在記錄的玩家） */
export function kujiDrawOf(prizeId) {
  const pending = state.ui.kujiPending.get(prizeId);
  if (pending) return { by: pending, timestamp: '', pending: true };
  return kuji().draws[prizeId] ?? null;
}

export function kujiAwardOf(prizeId) {
  return kuji().awards[prizeId] ?? null;
}

/** 籤號（兩位數），依籤紙目前的位置 */
export function kujiTicketNo(prizeId) {
  const index = kuji().tickets.indexOf(prizeId);
  return index < 0 ? '--' : String(index + 1).padStart(2, '0');
}

export function items(collection) {
  return state.shared?.collections[collection] ?? [];
}

/** Electronic Hunt 主題清單 */
export const themes = () => themeListOf(state.shared);

/** 主題的中文說明與樣式 */
export function themeOf(name) {
  const theme = themes().find(t => t.name === name);
  const style = THEMES[theme?.style] ?? { icon: 'fa-star', accentClass: 'bg-forest-800' };
  return { zh: theme?.zh ?? '', icon: style.icon, accentClass: style.accentClass };
}

export function checkOf(itemId) {
  return state.shared?.checks[itemId] ?? null;
}

/** 秘密任務的發放紀錄 */
export function issueOf(itemId) {
  return state.shared?.issues?.[itemId] ?? null;
}

/** 秘密任務是否已全部完成（發放給全員時，要每位玩家都完成才算） */
export function isMissionDone(itemId) {
  const record = checkOf(itemId);
  if (issueOf(itemId)?.to !== ISSUE_ALL) return Boolean(record);
  const names = completersOf(record);
  return PLAYERS.every(player => names.includes(player));
}

/** 拿到秘密任務的玩家是否已完成（發放給全員時，看玩家自己有沒有完成） */
export function isMissionDoneBy(itemId, player) {
  const record = checkOf(itemId);
  return issueOf(itemId)?.to === ISSUE_ALL ? completersOf(record).includes(player) : Boolean(record);
}

/** 分數調配紀錄（依時間先後） */
export function adjustmentsOf(player) {
  return state.shared?.adjustments?.[player] ?? [];
}

/** 分數調配合計 */
export function adjustmentTotal(player) {
  return adjustmentsOf(player).reduce((sum, e) => sum + e.points, 0);
}

/** 玩家的擲骰紀錄（依時間先後） */
export function diceOf(player) {
  return diceEntries(state.shared?.dice?.[player]);
}

export function findItem(collection, itemId) {
  return items(collection).find(item => item.id === itemId) ?? null;
}
