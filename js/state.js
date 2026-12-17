/**
 * 前端狀態
 * - shared：題庫與打勾紀錄（來自 data/db.json）
 * - isEditor：是否已以主辦人身分登入（可編輯）
 * - player：已登入的玩家名稱（只可預覽：我的任務、積分排行榜）
 * - ui：僅存在本機的畫面狀態（篩選、拆封狀態等）
 */

export const state = {
  /** @type {{ updatedAt: string, collections: Record<string, any[]>, checks: Record<string, {timestamp: string, by?: string|string[]}>, dice?: Record<string, number[]>, issues?: Record<string, {timestamp: string, to: string}> } | null} */
  shared: null,
  isEditor: false,
  /** @type {string|null} */
  player: null,
  /** 特殊帳號（秘密頁面）登入中 */
  secret: false,

  ui: {
    activeTab: 'props',
    filters: { props: 'ALL', electronic: 'ALL', challenges: 'ALL' },
    revealedSecrets: new Set(),
    allSecretsRevealed: false,
    /** 抽題框目前顯示的 30 秒挑戰題 id */
    drawnChallenge: null,
    /** 尚未儲存的骰子點數（玩家 → 3 個點數字串），重新渲染時保留 */
    diceDraft: {},
  },
};

export function items(collection) {
  return state.shared?.collections[collection] ?? [];
}

export function checkOf(itemId) {
  return state.shared?.checks[itemId] ?? null;
}

/** 秘密任務的發放紀錄 */
export function issueOf(itemId) {
  return state.shared?.issues?.[itemId] ?? null;
}

export function diceOf(player) {
  return state.shared?.dice?.[player] ?? null;
}

export function findItem(collection, itemId) {
  return items(collection).find(item => item.id === itemId) ?? null;
}
