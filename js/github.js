/**
 * GitHub 資料讀寫
 * ------------------------------------------------------------
 * - loadPublicData：訪客讀取網站上的 data/db.json（不需登入）
 * - 以 Token 登入後，透過 GitHub Contents API 讀取最新內容並提交修改
 *
 * - 玩家帳號若有設定 playerTokens（config.js），登入時解開的寫入 Token 另存一份，只用來撕一番賞的籤
 *
 * Token 只存在登入者自己的瀏覽器（localStorage），不會上傳到其他地方。
 */

import { SITE_CONFIG } from './config.js';

const TOKEN_STORAGE_KEY = 'xmas_lucky_hunt_2026_github_token';
const PLAYER_TOKEN_STORAGE_KEY = 'xmas_lucky_hunt_2026_player_token';
const API_ROOT = 'https://api.github.com';
const { owner, repo, branch, dataPath } = SITE_CONFIG;

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- Token ----------

export function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function clearToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

/** 玩家的寫入 Token（只用來撕一番賞的籤；不會讓玩家進入主辦人模式） */
export function getPlayerToken() {
  return localStorage.getItem(PLAYER_TOKEN_STORAGE_KEY) || '';
}

export function setPlayerToken(token) {
  localStorage.setItem(PLAYER_TOKEN_STORAGE_KEY, token);
}

export function clearPlayerToken() {
  localStorage.removeItem(PLAYER_TOKEN_STORAGE_KEY);
}

/** 目前可用來寫入的 Token：主辦人優先，其次玩家 */
const writeToken = () => getToken() || getPlayerToken();

async function githubRequest(path, { method = 'GET', body, token = writeToken() } = {}) {
  let res;
  try {
    res = await fetch(`${API_ROOT}${path}`, {
      method,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new GitHubError(0, '無法連線到 GitHub，請檢查網路');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const messages = {
      401: 'GitHub Token 無效或已過期，請用 tools/encrypt-token.html 更新',
      403: 'Token 沒有寫入此倉庫的權限',
      404: '找不到倉庫或資料檔，請確認 Token 已授權此倉庫',
      409: '資料剛被更新，請再試一次',
    };
    throw new GitHubError(res.status, messages[res.status] || data.message || `GitHub 回應錯誤（${res.status}）`);
  }
  return data;
}

/** 驗證 Token 是否可寫入此倉庫，成功後存在本機瀏覽器（下次開啟免重新解鎖） */
export async function login(token) {
  const info = await githubRequest(`/repos/${owner}/${repo}`, { token });
  if (!info.permissions?.push) {
    throw new GitHubError(403, '此 Token 沒有寫入倉庫的權限（需要 Contents: Read and write）');
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

// ---------- UTF-8 ⇄ Base64（GitHub API 以 Base64 傳輸檔案內容） ----------

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function decodeBase64(base64) {
  const binary = atob(base64.replace(/\n/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, ch => ch.charCodeAt(0)));
}

// ---------- 讀寫資料 ----------

/** 訪客：讀取網站上發布的資料（加上時間參數避開瀏覽器快取） */
export async function loadPublicData() {
  const res = await fetch(`${dataPath}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new GitHubError(res.status, '讀取資料失敗');
  return res.json();
}

/** 主辦人：從倉庫讀取最新資料與檔案版本（sha） */
export async function loadRepoData() {
  const file = await githubRequest(
    `/repos/${owner}/${repo}/contents/${dataPath}?ref=${branch}&t=${Date.now()}`,
  );
  return { data: JSON.parse(decodeBase64(file.content)), sha: file.sha };
}

/** 主辦人：提交新的資料內容 */
export async function saveRepoData(data, sha, message) {
  const result = await githubRequest(`/repos/${owner}/${repo}/contents/${dataPath}`, {
    method: 'PUT',
    body: {
      message,
      branch,
      sha,
      content: encodeBase64(`${JSON.stringify(data, null, 2)}\n`),
    },
  });
  return result.content.sha;
}
