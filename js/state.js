/**
 * 前端狀態
 * - shared：題庫與打勾紀錄（來自 data/db.json）
 * - isEditor：是否已以主辦人身分登入（可編輯）
 * - ui：僅存在本機的畫面狀態（篩選、拆封狀態等）
 */

export const state = {
  /** @type {{ updatedAt: string, collections: Record<string, any[]>, checks: Record<string, {timestamp: string}> } | null} */
  shared: null,
  isEditor: false,

  ui: {
    activeTab: 'props',
    filters: { props: 'ALL', electronic: 'ALL', challenges: 'ALL' },
    revealedSecrets: new Set(),
    allSecretsRevealed: false,
  },
};

export function items(collection) {
  return state.shared?.collections[collection] ?? [];
}

export function checkOf(itemId) {
  return state.shared?.checks[itemId] ?? null;
}

export function findItem(collection, itemId) {
  return items(collection).find(item => item.id === itemId) ?? null;
}
