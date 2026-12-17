/**
 * 前端狀態
 * - shared：由伺服器推送的共享資料（題庫、打勾紀錄、動態）
 * - ui：僅存在本機的畫面狀態（篩選、拆封狀態等）
 */

const NAME_STORAGE_KEY = 'xmas_lucky_hunt_2026_user_name';

export const state = {
  /** @type {{ collections: Record<string, any[]>, checks: Record<string, {timestamp: string, by: string}>, activity: any[] } | null} */
  shared: null,
  unlockPassword: '',
  userName: localStorage.getItem(NAME_STORAGE_KEY) || '',

  ui: {
    activeTab: 'props',
    filters: { props: 'ALL', electronic: 'ALL', challenges: 'ALL' },
    revealedSecrets: new Set(),
    allSecretsRevealed: false,
  },
};

export function setUserName(name) {
  state.userName = name;
  localStorage.setItem(NAME_STORAGE_KEY, name);
}

export function items(collection) {
  return state.shared?.collections[collection] ?? [];
}

export function checkOf(itemId) {
  return state.shared?.checks[itemId] ?? null;
}

export function findItem(collection, itemId) {
  return items(collection).find(item => item.id === itemId) ?? null;
}
